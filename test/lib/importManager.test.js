/**
 * Unit tests for ImportManager CSV import
 */

const { expect } = require('chai');
const ImportManager = require('../../lib/importManager');

function createMockAdapter(overrides = {}) {
    const states = {};
    const objects = {};
    return {
        namespace: 'utility-monitor.0',
        language: 'de',
        config: { gasBrennwert: 11.5, gasZahl: 0.95, gasPreis: 0.12, ...(overrides.config || {}) },
        states,
        objects,
        log: { debug: () => {}, info: () => {}, warn: () => {}, error: () => {} },
        async setObjectNotExistsAsync(id, obj) {
            if (!objects[id]) {
                objects[id] = obj;
            }
        },
        async setStateAsync(id, val, ack) {
            states[id] = { val, ack };
        },
        async getStateAsync(id) {
            return states[id] || null;
        },
        readFileAsync: overrides.readFileAsync || (async () => ({ file: '' })),
        sentTo: [],
        sendTo(from, command, result) {
            this.sentTo.push({ from, command, result });
        },
        ...overrides.adapter,
    };
}

const year = new Date().getFullYear();
const csv = `datum;wert\n2024-03-15;100\n2024-06-15;150\n${year}-02-10;80\n${year}-05-10;90\n`;

describe('ImportManager', () => {
    describe('processImport()', () => {
        it('aggregates per year and includes the current year', async () => {
            const adapter = createMockAdapter();
            const mgr = new ImportManager(adapter);

            const result = await mgr.processImport('gas', 'main', csv, 'generic');

            expect(result.success).to.equal(true);
            expect(result.count).to.equal(4);
            // Both the past year (2024) and the current year are archived now.
            expect(result.yearsArchived).to.equal(2);
            // History aggregates written for both years
            expect(adapter.states['gas.main.history.2024.consumption'].val).to.equal(250);
            expect(adapter.states[`gas.main.history.${year}.consumption`].val).to.equal(170);
        });

        it('throws on empty content', async () => {
            const adapter = createMockAdapter();
            const mgr = new ImportManager(adapter);
            let threw = false;
            try {
                await mgr.processImport('gas', 'main', 'onlyheader\n', 'generic');
            } catch {
                threw = true;
            }
            expect(threw).to.equal(true);
        });
    });

    describe('handleImportCSV()', () => {
        it('reads an uploaded file and writes a success result state', async () => {
            const adapter = createMockAdapter({
                readFileAsync: async (metaId, path) => {
                    if (path === 'test.csv') {
                        return { file: csv };
                    }
                    throw new Error('not found');
                },
            });
            const mgr = new ImportManager(adapter);

            await mgr.handleImportCSV({
                message: { type: 'gas', meterName: 'main', fileName: 'test.csv' },
                command: 'importCSV',
                from: 'system.adapter.admin.0',
                callback: { id: 1 },
            });

            const res = adapter.states['gas.main.lastImportResult'];
            expect(res).to.be.an('object');
            expect(res.val).to.match(/Import erfolgreich/);
            expect(adapter.sentTo).to.have.lengthOf(1);
            expect(adapter.sentTo[0].result.result).to.match(/Import erfolgreich/);
        });

        it('writes an error result when neither file nor content is available', async () => {
            const adapter = createMockAdapter();
            const mgr = new ImportManager(adapter);

            await mgr.handleImportCSV({
                message: { type: 'gas', meterName: 'main' },
                command: 'importCSV',
                from: 'system.adapter.admin.0',
                callback: { id: 2 },
            });

            const res = adapter.states['gas.main.lastImportResult'];
            expect(res.val).to.match(/❌/);
            expect(adapter.sentTo[0].result.error).to.be.a('string');
        });
    });
});
