'use strict';

const calculator = require('./calculator');
const { getConfigType } = require('./utils/typeMapper');
const stateManager = require('./stateManager');

/**
 * ImportManager handles CSV file parsing and data importing
 * for utility-monitor historical data.
 */
class ImportManager {
    /**
     * @param {object} adapter - ioBroker adapter instance
     */
    constructor(adapter) {
        this.adapter = adapter;
    }

    /**
     * Handles the 'importCSV' message from the Admin UI
     *
     * @param {Record<string, any>} obj - Message object
     */
    async handleImportCSV(obj) {
        if (!obj || !obj.message) {
            return;
        }

        // The Admin import panel sends type + meterName via the jsonConfig
        // "sendTo" button (jsonData). The (potentially multi-line) CSV content is
        // NOT sent in the message - it is read from the saved native config
        // (importCsvContent), which avoids fragile string escaping in jsonData.
        // The legacy custom component sent type / meterName / content directly,
        // which is still accepted for backward compatibility.
        const msg = obj.message;
        const cfg = this.adapter.config || {};
        const type = msg.type || msg.importType || cfg.importType;
        const meterName = (msg.meterName || msg.importMeter || cfg.importMeter || '').trim();
        const fileName = msg.fileName || msg.importFile || cfg.importFile || '';
        const format = msg.format || 'generic';

        this.adapter.log.info(
            `[Import] Starting CSV import for ${type}.${meterName} (Format: ${format}, file: ${fileName || '-'})`,
        );

        try {
            if (!type || !meterName) {
                throw new Error(
                    this.L(
                        'Please select a utility type and enter a meter name.',
                        'Bitte Verbrauchsart wählen und einen Zählernamen eintragen.',
                    ),
                );
            }

            // Resolve the CSV content. Priority:
            // 1. an uploaded file (drag & drop via the fileSelector) - no Save needed,
            // 2. content sent directly in the message (legacy custom component),
            // 3. the pasted content from the saved native config (importCsvContent).
            let content = '';
            if (fileName) {
                content = await this._readUploadedFile(fileName);
            }
            if (!content || !content.trim()) {
                content = msg.content || msg.importCsvContent || cfg.importCsvContent || '';
            }
            if (!content || !content.trim()) {
                throw new Error(
                    this.L(
                        'No CSV data. Drag a .csv file onto the upload field, or paste the data and press SAVE, then start the import.',
                        'Kein CSV-Inhalt. Ziehe eine .csv-Datei auf das Upload-Feld oder füge die Daten ein und drücke SPEICHERN, dann starte den Import.',
                    ),
                );
            }

            const result = await this.processImport(type, meterName, content, format);
            result.result = this.L(
                `✅ Import successful: ${result.count} records archived in ${result.yearsArchived} year(s) (${result.first} – ${result.last}).`,
                `✅ Import erfolgreich: ${result.count} Datensätze in ${result.yearsArchived} Jahr(en) archiviert (${result.first} – ${result.last}).`,
            );
            this.adapter.log.info(`[Import] ${result.result}`);
            await this._writeImportResult(type, meterName, result.result);

            if (obj.callback) {
                this.adapter.sendTo(obj.from, obj.command, result, obj.callback);
            }
        } catch (error) {
            this.adapter.log.error(`[Import] Failed to process CSV: ${error.message}`);
            await this._writeImportResult(type, meterName, `❌ ${error.message}`).catch(() => {});
            if (obj.callback) {
                this.adapter.sendTo(
                    obj.from,
                    obj.command,
                    { error: error.message, result: `❌ ${error.message}` },
                    obj.callback,
                );
            }
        }
    }

    /**
     * Reads an uploaded CSV file from the adapter's meta file storage
     * (where the jsonConfig fileSelector stored it).
     *
     * @param {string} fileName - File name or path as returned by the fileSelector
     * @returns {Promise<string>} The file content as UTF-8 text
     */
    async _readUploadedFile(fileName) {
        const metaId = this.adapter.namespace; // e.g. "utility-monitor.0"
        const clean = String(fileName).replace(/^\/+/, '');

        // The fileSelector may store either a bare name or a path including the upload folder.
        const candidates = [clean];
        if (!clean.includes('/')) {
            candidates.push(`import/${clean}`);
        }

        for (const path of candidates) {
            try {
                const file = await this.adapter.readFileAsync(metaId, path);
                // js-controller returns { file, mimeType } (newer) or the raw data (older).
                const data = file && file.file !== undefined ? file.file : file;
                if (data !== undefined && data !== null && data !== '') {
                    const text = Buffer.isBuffer(data)
                        ? data.toString('utf-8')
                        : typeof data === 'string'
                          ? data
                          : Buffer.from(data).toString('utf-8');
                    this.adapter.log.info(
                        `[Import] Read uploaded file "${path}" (${text.length} chars) from ${metaId}`,
                    );
                    return text;
                }
            } catch (e) {
                this.adapter.log.debug(`[Import] Could not read "${path}" from ${metaId}: ${e.message}`);
            }
        }

        throw new Error(
            this.L(
                `Uploaded file "${fileName}" could not be read. Please re-upload the file and try again.`,
                `Hochgeladene Datei "${fileName}" konnte nicht gelesen werden. Bitte die Datei erneut hochladen und nochmal starten.`,
            ),
        );
    }

    /**
     * Writes a human-readable result of the last import into a state so the
     * outcome is visible in the object tree (Admin 8 only shows a tiny ✓/✗ on
     * the sendTo button).
     *
     * @param {string} type - Utility type
     * @param {string} meterName - Meter name
     * @param {string} text - Result/error text
     */
    async _writeImportResult(type, meterName, text) {
        if (!type || !meterName) {
            return;
        }
        const basePath = `${type}.${meterName}`;
        await this.ensureMeterObjects(type, meterName);
        await this.adapter.setStateAsync(`${basePath}.lastImportResult`, text, true);
    }

    /**
     * Picks the English or German variant based on the ioBroker system language.
     * English is the default.
     *
     * @param {string} en - English text (default)
     * @param {string} de - German text
     * @returns {string} Localized text
     */
    L(en, de) {
        return (this.adapter.language || '').toString().toLowerCase() === 'de' ? de : en;
    }

    /**
     * Parses and processes the CSV content
     *
     * @param {string} type - gas, water, electricity
     * @param {string} meterName - technical name of the meter
     * @param {string} content - raw CSV content (base64 or string)
     * @param {string} _format - format profile (e.g. 'ehb')
     */
    async processImport(type, meterName, content, _format) {
        // Decode base64 if necessary
        let csvBody = content;
        if (content.startsWith('data:') && content.includes('base64,')) {
            const base64Data = content.split('base64,')[1];
            csvBody = Buffer.from(base64Data, 'base64').toString('utf-8');
        }

        const lines = csvBody.split(/\r?\n/).filter(line => line.trim() !== '');
        if (lines.length < 2) {
            throw new Error('The file is empty or contains too little data.');
        }

        // Detect separator by looking at the first 5 lines and picking the most frequent separator
        const possibleSeparators = [';', ',', '|', '\t'];
        let separator = ';';
        let maxTotalCols = 0;

        for (const sep of possibleSeparators) {
            let totalCols = 0;
            for (let i = 0; i < Math.min(lines.length, 5); i++) {
                totalCols += lines[i].split(sep).length;
            }
            if (totalCols > maxTotalCols) {
                maxTotalCols = totalCols;
                separator = sep;
            }
        }

        let headers = lines[0].split(separator).map(h => h.trim().toLowerCase().replace(/^"|"$/g, ''));

        // Column detection
        let dateIdx = -1;
        let valueIdx = -1;

        const dateHeaders = ['date', 'datum', 'zeit', 'timestamp', 'zeitstempel', 'day', 'tag', 'ablesedatum'];
        const valueHeaders = [
            'value',
            'wert',
            'reading',
            'zählerstand',
            'stand',
            'verbrauch',
            'amount',
            'kwh',
            'm³',
            'm3',
            'ablesewert',
            'wasserstand',
            'gasstand',
            'stromstand',
            'kaltwasser',
            'warmwasser',
            'energie',
        ];

        dateIdx = headers.findIndex(h => dateHeaders.some(dh => h.includes(dh)));
        valueIdx = headers.findIndex(h => valueHeaders.some(vh => h.includes(vh)));

        // Special case: If header is just numbers or very common terms, try searching for the specific media name
        if (valueIdx === -1) {
            const mediaTerms = { gas: 'gas', water: 'wasser', electricity: 'strom', pv: 'pv' };
            const term = mediaTerms[type];
            valueIdx = headers.findIndex(h => h.includes(term));
        }

        // Fallback to defaults if not found by header
        if (dateIdx === -1) {
            dateIdx = 0;
        }
        if (valueIdx === -1) {
            valueIdx = 1;
        }

        this.adapter.log.info(
            `[Import] Found headers: [${headers.join(' | ')}]. Selected columns: Date="${headers[dateIdx]}" (Index ${dateIdx}), Value="${headers[valueIdx]}" (Index ${valueIdx}) (Separator: "${separator}")`,
        );

        // Check if first line is actually data (contains numbers or date-like string)
        let startIndex = 1;
        const firstLineCols = lines[0].split(separator).map(c => c.trim().replace(/^"|"$/g, ''));
        const dateStrFirst = firstLineCols[dateIdx] || '';
        const isFirstLineData = !isNaN(parseFloat(firstLineCols[valueIdx])) || dateStrFirst.includes(':');

        if (isFirstLineData) {
            const hasHeaderText = headers.some(h =>
                [...dateHeaders, ...valueHeaders].some(term => h.includes(term) && h.length > 2),
            );
            if (!hasHeaderText) {
                startIndex = 0;
                this.adapter.log.info('[Import] First line appears to be data, including it.');
            }
        }

        const dataPoints = [];
        for (let i = startIndex; i < lines.length; i++) {
            const columns = lines[i].split(separator).map(c => c.trim().replace(/^"|"$/g, ''));
            if (columns.length <= Math.max(dateIdx, valueIdx)) {
                continue;
            }

            const dateStr = columns[dateIdx];
            const valueStr = columns[valueIdx];

            let timestamp = null;
            let value = calculator.ensureNumber(valueStr);

            // Robust Date Parsing
            timestamp = calculator.parseDateString(dateStr);

            if (!timestamp && !isNaN(Number(dateStr)) && dateStr.length > 10) {
                // Possibly Unix Timestamp (ms)
                timestamp = new Date(Number(dateStr));
            }

            if (timestamp && !isNaN(timestamp.getTime()) && value > 0) {
                dataPoints.push({ timestamp, value });
            }
        }

        if (dataPoints.length === 0) {
            this.adapter.log.warn(
                `[Import] No valid data found. Headers: ${headers.join('|')}, First Data Line: ${lines[1]}`,
            );
            throw new Error(
                'No valid data points found. Please make sure the file contains columns for date and value.',
            );
        }

        // Sort by timestamp
        dataPoints.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

        this.adapter.log.info(
            `[Import] Found ${dataPoints.length} valid records from ${dataPoints[0].timestamp.toLocaleDateString()} to ${dataPoints[dataPoints.length - 1].timestamp.toLocaleDateString()}`,
        );

        // Pure History Import: Aggregates only
        const basePath = `${type}.${meterName}`;

        // Ensure channel and metadata structure
        await this.ensureMeterObjects(type, meterName);

        const yearStats = {};

        let count = 0;
        for (const dp of dataPoints) {
            try {
                const year = dp.timestamp.getFullYear();

                // Group by year for history states. Past AND current year are
                // archived as aggregates so mid-year installations can import the
                // already-elapsed part of the running year as well.
                if (!yearStats[year]) {
                    yearStats[year] = { consumption: 0, volume: 0, count: 0 };
                    await stateManager.createHistoryStructure(this.adapter, type, meterName, year);
                }
                yearStats[year].consumption += dp.value;
                if (type === 'gas') {
                    const brennwert = this.adapter.config.gasBrennwert || calculator.DEFAULTS.GAS_BRENNWERT;
                    const zZahl = this.adapter.config.gasZahl || calculator.DEFAULTS.GAS_Z_ZAHL;
                    yearStats[year].volume += dp.value / (brennwert * zZahl);
                }
                yearStats[year].count++;

                // No individual writing to meterReading state needed for pure history
                count++;
            } catch (e) {
                this.adapter.log.error(`[Import] Error writing data point ${dp.timestamp.toISOString()}: ${e.message}`);
            }
        }

        // Write aggregated history states
        for (const year in yearStats) {
            const hPath = `${basePath}.history.${year}`;
            const stats = yearStats[year];
            await this.adapter.setStateAsync(
                `${hPath}.consumption`,
                calculator.roundToDecimals(stats.consumption, 2),
                true,
            );
            if (type === 'gas') {
                await this.adapter.setStateAsync(`${hPath}.volume`, calculator.roundToDecimals(stats.volume, 2), true);
            }
            // Recalculate costs for history year roughly using current price
            const configType = getConfigType(type);
            const price = this.adapter.config[`${configType}Preis`] || 0;
            await this.adapter.setStateAsync(
                `${hPath}.costs`,
                calculator.roundToDecimals(stats.consumption * price, 2),
                true,
            );
        }

        // Update metadata for pure history import
        await this.adapter.setStateAsync(`${basePath}.lastImport`, Date.now(), true);

        return {
            success: true,
            count: count,
            yearsArchived: Object.keys(yearStats).length,
            first: dataPoints[0].timestamp.toLocaleDateString(),
            last: dataPoints[dataPoints.length - 1].timestamp.toLocaleDateString(),
        };
    }

    /**
     * Ensures that the minimal object structure for a meter exists (FLAT structure for imports)
     *
     * @param {string} type - gas, water, electricity, pv
     * @param {string} meterName - name of the meter
     */
    async ensureMeterObjects(type, meterName) {
        const basePath = `${type}.${meterName}`;
        const typeName = {
            gas: { en: 'Gas', de: 'Gas' },
            water: { en: 'Water', de: 'Wasser' },
            electricity: { en: 'Electricity', de: 'Strom' },
            pv: { en: 'PV', de: 'PV' },
        };

        // 1. Create Channel for Type (if not exists)
        await this.adapter.setObjectNotExistsAsync(type, {
            type: 'channel',
            common: { name: typeName[type] || type },
            native: {},
        });

        // 2. Create Channel for Meter
        await this.adapter.setObjectNotExistsAsync(basePath, {
            type: 'channel',
            common: { name: { en: `Meter: ${meterName}`, de: `Zähler: ${meterName}` } },
            native: { meterName },
        });

        // 3. Create metadata (last import timestamp)
        await this.adapter.setObjectNotExistsAsync(`${basePath}.lastImport`, {
            type: 'state',
            common: {
                name: { en: 'Last import', de: 'Letzter Import' },
                type: 'number',
                role: 'value.time',
                read: true,
                write: false,
                def: 0,
            },
            native: {},
        });

        // 4. Create result text of the last import (visible in the object tree,
        // since the Admin 8 sendTo button only shows a tiny ✓/✗).
        await this.adapter.setObjectNotExistsAsync(`${basePath}.lastImportResult`, {
            type: 'state',
            common: {
                name: { en: 'Last import result', de: 'Ergebnis letzter Import' },
                type: 'string',
                role: 'text',
                read: true,
                write: false,
                def: '',
            },
            native: {},
        });
    }
}

module.exports = ImportManager;
