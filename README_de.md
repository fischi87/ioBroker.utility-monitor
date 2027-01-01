![Logo](admin/utility-monitor.jpg)

# ioBroker.utility-monitor

> 🇬🇧 **English version:** [README.md](README.md)

[![NPM version](https://img.shields.io/npm/v/iobroker.utility-monitor.svg)](https://www.npmjs.com/package/iobroker.utility-monitor)
[![GitHub release](https://img.shields.io/github/v/release/fischi87/ioBroker.utility-monitor)](https://github.com/fischi87/ioBroker.utility-monitor/releases)
[![GitHub license](https://img.shields.io/github/license/fischi87/ioBroker.utility-monitor)](https://github.com/fischi87/ioBroker.utility-monitor/blob/main/LICENSE)
[![Test and Release](https://github.com/fischi87/ioBroker.utility-monitor/workflows/Test%20and%20Release/badge.svg)](https://github.com/fischi87/ioBroker.utility-monitor/actions)

## Utility Monitor Adapter for ioBroker

Monitor gas, water, and electricity consumption with automatic cost calculation, advance payment monitoring, and detailed statistics.

### ✨ Hauptfunktionen

- 📊 **Verbrauchsüberwachung** für Gas, Wasser, Strom und **PV/Einspeisung**
- 🎯 **Multi-Meter Support** - Mehrere Zähler pro Typ (z.B. Hauptzähler + Werkstatt)
- 💰 **Automatische Kostenberechnung** mit Arbeitspreis und Grundgebühr
- ☀️ **PV & Einspeisung** - Überwache deine Einspeisung und Vergütung
- 💳 **Abschlagsüberwachung** - Sehe sofort ob Nachzahlung oder Guthaben droht
- 🔄 **Flexible Sensoren** - Nutzt vorhandene Sensoren (Shelly, Tasmota, Homematic, etc.)
- ⚡ **HT/NT-Tarife** - Volle Unterstützung für Hoch- und Nebentarife (Tag/Nacht)
- 🔄 **Gas-Spezial** - Automatische Umrechnung von m³ in kWh
- 🕛 **Automatische Resets** - Täglich, wöchentlich, monatlich und jährlich (Vertragsjubiläum)
- 🔔 **Intelligente Benachrichtigungen** - Getrennte Erinnerungen für Abrechnungsende (Zählerstand) und Vertragswechsel (Tarif-Check) mit einstellbaren Vorlaufzeiten
- � **Wöchentliche Auswertung** _(NEU in 1.5.0)_ - Verfolge deinen Verbrauch auch auf Wochenbasis
- �📥 **CSV Import** _(NEU in 1.5.0)_ - Importiere historische Zählerstände einfach per Drag-and-Drop
- ⌨️ **Komma-Support** - Admin UI akzeptiert `12,50` oder `12.50` für Dezimalzahlen

---

## 💝 Support

Gefällt dir dieser Adapter? Du kannst mich gerne mit einem Kaffee unterstützen! ☕

[![Donate](https://img.shields.io/badge/Donate-PayPal-blue.svg)](https://paypal.me/bigplay87)

---

## 🚀 Schnellstart

### 1. Installation

1. Adapter über die ioBroker Admin-Oberfläche installieren
2. Instanz erstellen
3. Konfiguration öffnen

### 2. Grundkonfiguration (Beispiel: Gas)

1. ✅ **Gas-Überwachung aktivieren**
2. 🔍 **Sensor auswählen** - Deinen Gaszähler-Sensor (in m³)
3. 📝 **Zählerstand bei Vertragsbeginn** - z.B. 10250 m³ (für korrekte Jahresberechnung)
4. 📅 **Vertragsbeginn** - z.B. 01.01.2026 (für korrekten Jahresreset und Abschlagsberechnung)
5. 🔧 **Offset** _(optional)_ - Falls dein Hardware-Zähler nicht bei 0 startet
6. 🔥 **Brennwert & Z-Zahl** - Von deiner Gasrechnung (z.B. 11,5 und 0,95)
7. 💶 **Preise eintragen**:
    - Arbeitspreis: 0,1835 €/kWh
    - Grundgebühr: 15,03 €/Monat
    - Jahresgebühr: 60,00 €/Jahr (z.B. Zählermiete)
8. 💳 **Abschlag** - Monatliche Vorauszahlung (z.B. 150 €)

**Fertig!** Der Adapter berechnet nun automatisch alle Kosten! 🎉

---

## ⚠️ Breaking Changes in Version 1.4.6

**WICHTIG:** Version 1.4.6 ändert die State-Struktur grundlegend!

### Was hat sich geändert?

**Vorher (bis 1.4.5):**

```
gas.consumption.daily
gas.costs.monthly
wasser.consumption.daily
```

**Jetzt (ab 1.4.6):**

```
gas.main.consumption.daily          ← Hauptzähler mit Namen "main"
gas.main.costs.monthly
wasser.main.consumption.daily
```

### 🔧 Migration erforderlich

1. **Config öffnen**: Neue Felder "Name des Hauptzählers" für Gas/Wasser/Strom/PV
2. **Namen eingeben**: Standard ist "main" (empfohlen), oder eigener Name wie "wohnung", "haus"
3. **Skripte anpassen**: Alle Verweise auf States müssen angepasst werden

    ```javascript
    // Alt:
    getState('utility-monitor.0.gas.consumption.daily');

    // Neu:
    getState('utility-monitor.0.gas.main.consumption.daily');
    ```

4. **Visualisierungen updaten**: VIS, Grafana, etc. auf neue Pfade anpassen

### 💡 Warum diese Änderung?

- **Konsistenz**: Alle Zähler (Haupt + Zusätzlich) verwenden jetzt die gleiche Struktur
- **Flexibilität**: Hauptzähler kann jetzt frei benannt werden (z.B. "erdgeschoss", "gesamt")
- **Klarheit**: Keine Special-Case Logik mehr im Code
- **Multi-Meter**: Bessere Unterstützung für mehrere Zähler pro Typ
- **CSV Import**: Einfaches Nachpflegen von historischen Daten via Drag-and-Drop im Admin-Interface
- **Strukturierte Statistiken (v1.6.0)**: Klare Trennung von Verbrauch, Kosten und Zeitstempeln

---

## ⚠️ Breaking Changes in Version 1.6.0

**WICHTIG:** Version 1.6.0 strukturiert das Statistik-Objekt um!

### Was hat sich geändert?

**Vorher (bis 1.5.1):**

```
gas.main.statistics.lastDay
gas.main.statistics.lastMonth
gas.main.statistics.lastDayStart
```

**Jetzt (ab 1.6.0):**

```
gas.main.statistics.consumption.lastDay      ← Verbrauchswerte
gas.main.statistics.cost.lastDay             ← Kostenwerte (NEU!)
gas.main.statistics.timestamps.lastDayStart   ← Zeitstempel der Resets
```

### 🔧 Migration erforderlich

1. **Skripte/VIS anpassen**: Falls du direkt auf Statistik-Datenpunkte zugreifst, musst du die Pfade anpassen.
2. **Kostenstatistiken**: Du profitierst nun von historischen Kostenübersichten (Tag/Woche/Monat).

---

## 📥 CSV Import (v1.5.0)

Der neue Import-Tab ermöglicht es dir, historische Zählerstände bequem hochzuladen.

### Unterstützte Formate

- **Generic CSV**: Datum (DD.MM.YYYY), Zählerstand
- **EhB+ App**: Direkter Import aus der EhB+ App möglich

### So funktioniert's

1. Gehe zum Tab **Import**
2. Wähle den **Zählertyp** (Gas/Wasser/Strom) und den **Zähler** aus
3. Ziehe deine CSV-Datei in das Upload-Feld
4. Klicke auf **Daten importieren**

---

## 📊 Datenpunkte erklärt

Für jede aktivierte Verbrauchsart (Gas/Wasser/Strom/PV) werden folgende Ordner angelegt:

**Wichtig:** Seit Version 1.4.6 beinhalten alle Pfade den Zähler-Namen (z.B. `gas.main.*` statt `gas.*`)

### 🗂️ **consumption** (Verbrauch)

| Datenpunkt      | Beschreibung                                          | Beispiel         |
| --------------- | ----------------------------------------------------- | ---------------- |
| `daily`         | Verbrauch **heute** (seit 00:00 Uhr)                  | 12,02 kWh        |
| `dailyVolume`   | Verbrauch heute in m³                                 | 1,092 m³         |
| `weekly`        | Verbrauch **diese Woche** (seit Montag)               | 84,12 kWh        |
| `weeklyVolume`  | Wöchentlicher Verbrauch in m³                         | 7,65 m³          |
| `monthly`       | Verbrauch **diesen Monat** (seit 1. des Monats)       | 117,77 kWh       |
| `monthlyVolume` | Monatlicher Verbrauch in m³                           | 10,69 m³         |
| `yearly`        | Verbrauch **seit Vertragsbeginn** (this billing year) | 730,01 kWh       |
| `yearlyVolume`  | Jahresverbrauch in m³                                 | 66,82 m³         |
| `dailyHT`       | Tagesverbrauch im **Haupttarif** (HT)                 | 8,40 kWh         |
| `dailyNT`       | Tagesverbrauch im **Nebentarif** (NT)                 | 3,62 kWh         |
| `weeklyHT`      | Wochenverbrauch im HT                                 | 58,15 kWh        |
| `weeklyNT`      | Wochenverbrauch im NT                                 | 25,62 kWh        |
| `monthlyHT`     | Monatsverbrauch im HT                                 | 82,15 kWh        |
| `monthlyNT`     | Monatsverbrauch im NT                                 | 35,62 kWh        |
| `yearlyHT`      | Jahresverbrauch im HT                                 | 511,00 kWh       |
| `yearlyNT`      | Jahresverbrauch im NT                                 | 219,01 kWh       |
| `lastUpdate`    | Letzte Aktualisierung                                 | 06.01.2026 14:11 |

**💡 Tipp:** `yearly` wird automatisch als `(Aktueller Zählerstand - Offset) - Initial Reading` berechnet!

**📅 Wichtig:** Der Jahresreset erfolgt am **Vertragsbeginn-Datum** (z.B. 12. Mai), NICHT am 1. Januar!

---

### 💰 **costs** (Kosten)

| Datenpunkt    | Was ist das?                                                  | Berechnung                            | Beispiel                       |
| ------------- | ------------------------------------------------------------- | ------------------------------------- | ------------------------------ |
| `daily`       | Kosten **heute**                                              | daily × Arbeitspreis                  | 2,27 €                         |
| `monthly`     | Kosten **diesen Monat**                                       | monthly × Arbeitspreis                | 21,61 €                        |
| `yearly`      | **Verbrauchskosten** seit Vertragsbeginn                      | yearly × Arbeitspreis                 | 137,61 €                       |
| `totalYearly` | **Gesamtkosten Jahr** (Verbrauch + alle Fixkosten)            | yearly-cost + basicCharge + annualFee | 212,64 €                       |
| `basicCharge` | **Grundgebühr akkumuliert**                                   | Grundgebühr × Monate                  | 15,03 €                        |
| `annualFee`   | **Jahresgebühr** (fester Wert pro Jahr)                       | Jahresgebühr (aus Config)             | 60,00 €                        |
| `paidTotal`   | **Bezahlt** via Abschlag                                      | Abschlag × Monate                     | 150,00 €                       |
| `balance`     | **🎯 WICHTIGSTER Wert!**<br>Nachzahlung (+) oder Guthaben (-) | totalYearly - paidTotal               | **+62,64 €**<br>→ Nachzahlung! |

#### 🔍 **balance** genauer erklärt:

- **Positiv (+50 €)** → ❌ **Nachzahlung**: Du musst am Jahresende zahlen
- **Negativ (-24 €)** → ✅ **Guthaben**: Du bekommst Geld zurück
- **Null (0 €)** → ⚖️ **Ausgeglichen**: Verbrauch = Abschlag

**Beispiel:**

```
Verbrauchskosten:  137,61 € (yearly)
Grundgebühr:      + 15,03 € (basicCharge - 1 Monat × 15,03€)
Jahresgebühr:     + 60,00 € (annualFee - fester Wert)
────────────────────────────
Gesamtkosten:      212,64 € (totalYearly)

Bezahlt (Abschlag): 150,00 € (paidTotal - 1 Monat × 150€)
────────────────────────────
Balance:           +62,64 € → Nachzahlung
```

---

### ℹ️ **info** (Informationen)

| Datenpunkt           | Beschreibung                 | Beispiel         |
| -------------------- | ---------------------------- | ---------------- |
| `currentPrice`       | Aktueller Arbeitspreis       | 0,1885 €/kWh     |
| `meterReading`       | Zählerstand in kWh           | 112711,26 kWh    |
| `meterReadingVolume` | Zählerstand in m³ (nur Gas)  | 10305,03 m³      |
| `lastSync`           | Letzte Sensor-Aktualisierung | 06.01.2026 14:11 |
| `sensorActive`       | Sensor verbunden?            | ✅ true          |

---

### 📈 **statistics** (Statistiken)

Seit Version 1.6.1 sind Statistiken in drei Unterkanäle unterteilt:

#### 📊 **consumption** (Verbrauchshistorie)

| Datenpunkt       | Beschreibung                         |
| ---------------- | ------------------------------------ |
| `lastDay`        | Verbrauch **gestern** (Vortag)       |
| `lastWeek`       | Verbrauch **letzte Woche**           |
| `lastMonth`      | Verbrauch **letzter Monat**          |
| `lastYear`       | Verbrauch **letztes Jahr** (Vorjahr) |
| `averageDaily`   | Durchschnittlicher Tagesverbrauch    |
| `averageMonthly` | Durchschnittlicher Monatsverbrauch   |

#### 💰 **cost** (Kostenhistorie - NEU in 1.6.0)

| Datenpunkt       | Beschreibung                      |
| ---------------- | --------------------------------- |
| `lastDay`        | Kosten **gestern** (Vortag)       |
| `lastWeek`       | Kosten **letzte Woche**           |
| `lastMonth`      | Kosten **letzter Monat**          |
| `lastYear`       | Kosten **letztes Jahr** (Vorjahr) |
| `averageDaily`   | Durchschnittliche Tageskosten     |
| `averageMonthly` | Durchschnittliche Monatskosten    |

#### 📅 **timestamps** (Reset-Zeitstempel)

| Datenpunkt       | Beschreibung                             |
| ---------------- | ---------------------------------------- |
| `lastDayStart`   | Letzter Tages-Reset (23:59 Uhr)          |
| `lastWeekStart`  | Letzter Wochen-Reset (Sonntag 23:59)     |
| `lastMonthStart` | Letzter Monats-Reset (letzter Tag 23:59) |
| `lastYearStart`  | Vertragsbeginn / Jahresstart             |

---

### 📅 **billing** (Abrechnungszeitraum)

| Datenpunkt          | Beschreibung                             | Beispiel    |
| ------------------- | ---------------------------------------- | ----------- |
| `endReading`        | Endzählerstand (manuell eintragen)       | 10316.82 m³ |
| `closePeriod`       | Zeitraum jetzt abschließen (Button)      | true/false  |
| `periodEnd`         | Abrechnungszeitraum endet am             | 01.01.2027  |
| `daysRemaining`     | Tage bis Abrechnungsende                 | 359 Tage    |
| `newInitialReading` | Neuer Startwert (für Config übernehmen!) | 10316.82 m³ |

**💡 Workflow am Jahresende:**

1. Physischen Zähler ablesen (z.B. 10316.82 m³)
2. Wert in `endReading` eintragen
3. `closePeriod` auf `true` setzen
4. ✅ Adapter archiviert automatisch alle Daten in `history.{JAHR}.*`
5. ⚠️ **Wichtig:** Config aktualisieren mit neuem `initialReading` (siehe `newInitialReading`)

---

### 📊 **history** (Jahres-Historie)

| Datenpunkt                  | Beschreibung                            | Beispiel   |
| --------------------------- | --------------------------------------- | ---------- |
| `history.2024.yearly`       | Jahresverbrauch 2024                    | 730.01 kWh |
| `history.2024.yearlyVolume` | Jahresverbrauch 2024 in m³ (Gas/Wasser) | 66.82 m³   |
| `history.2024.totalYearly`  | Gesamtkosten 2024                       | 162.64 €   |
| `history.2024.balance`      | Bilanz 2024 (Nachzahlung/Guthaben)      | +12.64 €   |

**💡 Automatische Archivierung:**

- Wird beim Abschluss des Abrechnungszeitraums erstellt
- Speichert alle wichtigen Jahreshöchstwerte inkl. HT/NT
- Ermöglicht Jahresvergleiche

---

### 🔧 **adjustment** (Manuelle Anpassung)

Korrigiere Sensor-Abdrift durch manuelle Anpassung.

| Datenpunkt | Beschreibung                         | Beispiel  |
| ---------- | ------------------------------------ | --------- |
| `value`    | Korrekturwert (Differenz zum Zähler) | +4.2 m³   |
| `note`     | Notiz/Grund für Anpassung (optional) | "Ausfall" |
| `applied`  | Zeitstempel der letzten Anwendung    | 17035...  |

**💡 Workflow:**

1. Physischen Zähler ablesen: **10350 m³**
2. Adapter zeigt: **10346 m³**
3. Differenz in `adjustment.value` eintragen: **+4**
4. ✅ Alle Berechnungen werden automatisch korrigiert.
5. **Dank der HT/NT-Integration** werden Anpassungen bei HT/NT-Tarifen automatisch dem Haupttarif (HT) angerechnet.

---

## ⚙️ Spezialfunktionen

### ⚡ Gas: m³ → kWh Umrechnung

Gasverbrauch wird in **m³ gemessen**, aber in **kWh abgerechnet**.

**Formel:** `kWh = m³ × Brennwert × Z-Zahl`

💡 **Tipp:** Brennwert und Z-Zahl findest du auf deiner Gasrechnung!

### 🔄 Automatische Resets

Der Adapter setzt Zähler automatisch zurück:

| Zeitpunkt             | Was passiert  | Beispiel            |
| --------------------- | ------------- | ------------------- |
| **23:59 Uhr** täglich | `daily` → 0   | Neuer Tag beginnt   |
| **Sonntag 23:59**     | `weekly` → 0  | Neue Woche beginnt  |
| **Monatsende 23:59**  | `monthly` → 0 | Neuer Monat beginnt |
| **Vertragsjubiläum**  | `yearly` → 0  | Abrechnungsjahr neu |

---

## Changelog

### 1.8.0 (2027-01-01)

- **FEATURE:** ⚡ **Sensor-Einheit pro Zähler** - du kannst jetzt die Einheit des ausgewählten Datenpunkts wählen (z.B. **Wh** statt kWh oder **Liter** statt m³) für jeden Zähler. Der Wert wird automatisch in die interne Basiseinheit umgerechnet (Wh → kWh = ÷1000), sodass Datenpunkte, die in Wh zählen, keinen 1000-fach zu hohen Verbrauch mehr erzeugen. Standard bleibt die Basiseinheit → voll abwärtskompatibel.
- **FEATURE:** 💶 **Konfigurierbare Abschläge** - stelle ein, **wie viele Abschläge du pro Jahr zahlst** (z.B. 11, wenn ein Monat zahlungsfrei ist) und den **Monat des ersten Abschlags** pro Zähler. Behebt den Fall, dass ein Lieferbeginn spät im Jahr einen Abschlag zu viel zählte (Start 1. Dez., erster Abschlag im Januar → zählt jetzt korrekt).
- **FEATURE:** 📥 **CSV-Import überarbeitet** - CSV-Datei per Drag & Drop auf das neue Upload-Feld ziehen (kein Kopieren/Einfügen, kein separates Speichern nötig), das Import-Ergebnis wird nach `<typ>.<zähler>.lastImportResult` geschrieben (sichtbar auf Admin 8, wo der Button nur ein kleines ✓/✗ zeigt), und das **laufende Jahr wird jetzt mit importiert** (praktisch bei unterjähriger Installation). Das Einfügen des CSV-Texts funktioniert weiterhin als Fallback.

### 1.7.3 (2026-10-07)

- **IMPROVEMENT:** 📥 **Klarere Rückmeldung beim CSV-Import** - der Import meldet jetzt, wie viele Datensätze in wie vielen Jahren archiviert wurden. Liegen alle Zeilen im aktuellen Jahr (das nicht in die History-States archiviert wird), wird ein deutlicher Hinweis angezeigt statt einem stillen „nichts passiert".
- **FIX:** 🖼️ Logo ist jetzt ein gültiges JPEG und wird überall einheitlich als `utility-monitor.jpg` referenziert (Admin, io-package, README).
- Repository-Checker-Fixes: `@iobroker/testing` auf `^6.3.0` angehoben, Node.js 26.x zur CI-Testmatrix hinzugefügt, News-Liste auf die 7 neuesten Versionen gekürzt und weitere i18n-Übersetzungen ergänzt (es, fr, it, nl, pl, pt, ru, uk, zh-cn).

### 1.7.2 (2026-08-30)

- **FIX:** 🐛 **CSV-Import tat unter Admin 8 nichts (kein Backend-Aufruf)** - der `sendTo`-Button nutzte `useNative`, wodurch eine leere Nachricht ankam und `handleImportCSV` sofort abbrach (kein Log, nur ein verzögertes „OK"). Der Button sendet Verbrauchsart und Zählername jetzt über `jsonData`, der CSV-Inhalt wird aus der gespeicherten Config (`importCsvContent`) gelesen - das vermeidet Escaping-Probleme bei mehrzeiligem Inhalt. Ablauf: CSV einfügen → **Speichern** → **Import starten**; eine Erfolgs-/Fehlermeldung wird jetzt angezeigt.

### 1.7.1 (2026-08-30)

- **FIX:** 🐛 **CSV-Import-Button tat unter Admin 8 nichts** - das Import-Panel nutzte ungültige jsonConfig-Eigenschaften (`showProcessMessage`, `minRows`), wodurch der ganze Import-Tab schema-ungültig war. Der Klick auf „Import starten" hatte keine Wirkung und erzeugte keine Log-Ausgabe. Die ungültigen Eigenschaften wurden entfernt, der Import funktioniert wieder.

### 1.7.0 (2026-08-29)

- **FIX:** 🧩 **CSV-Import funktioniert wieder unter Admin 8 (#48, #10)** - der Import nutzte eine eigene Module-Federation-Komponente mit „GUI-API-Generation 1", die Admin 8 (Generation 2) nicht lädt. Sie wurde durch **native jsonConfig-Elemente** ersetzt (Verbrauchsart, Zählername, CSV-Textfeld, Import-Button) und funktioniert damit unter **Admin 7 und Admin 8** ohne eigene Komponente. CSV einfügen, **Speichern**, dann **Import starten**.
- **CHORE:** 🧹 **Überflüssige eigene Oberfläche entfernt** (`admin/src-admin`, `admin/custom`) samt zugehöriger Dependabot-Konfiguration. Das CSV-Backend (`importManager`) bleibt unverändert.

### 1.6.8 (2026-08-19)

- **FIX:** 🌐 **Sprachabhängige Nutzer-Nachrichten** - alle Texte an Nutzer (Testnachricht, Erinnerungen zu Abrechnung/Vertrag, Monatsreport und die Konfigurations-Popups) sind jetzt lokalisiert. **Standard ist Englisch**, Deutsch wird automatisch verwendet, wenn die ioBroker-Systemsprache Deutsch ist. Damit wird die Repository-Vorgabe erfüllt, dass Nutzer-Ausgaben Englisch oder mehrsprachig mit Englisch als Standard sein müssen.

### 1.6.7 (2026-08-14)

- **FIX:** 🌐 **Mehrsprachige Objektnamen** - Objekt- und Datenpunkt-Namen werden jetzt als `{ en, de }`-Objekte angelegt. Deutsche Nutzer behalten die deutschen Bezeichnungen, während der Repository-Checker und andere Sprachen einen englischen Namen erhalten.
- **FIX:** 🇬🇧 **Englische Log-Meldungen** - alle Log- und Fehlermeldungen sind jetzt auf Englisch, wie es für Adapter im ioBroker-Repository verlangt wird. Nutzer-Benachrichtigungen (Telegram etc.) bleiben auf Deutsch.
- **FIX:** 🔘 **`billing.closePeriod`-Button** - der Button-Datenpunkt nutzt jetzt `read: false`, wie es die Rolle `button` verlangt. Bestehende Installationen werden beim Start automatisch migriert.
- **CHORE:** 🧹 **Aufräumen** - eine überflüssige `*.adjustment.note`-Subscription, die nie verarbeitet wurde, wurde entfernt, ebenso der tote Alt-Code-Pfad `closeBillingPeriod` (der noch die Nicht-Katalog-Rolle `value.money` nutzte), die ungenutzte `createUtilityStateStructure` und ein verwaister Übersetzungs-Key.

### 1.6.6 (2026-08-07)

- **FIX:** 🛠️ **Objektstruktur korrigiert** - Die Datenpunkte bestehen jetzt den ioBroker-Objekt-Checker: Die Verbrauchsart-Ebene (Gas/Wasser/Strom/PV) wird als eigenes Objekt angelegt, Geldbeträge nutzen die zulässige Rolle `value` statt der nicht katalogisierten Rollen `value.money`/`value.price`, und beschreibbare Eingaben (`billing.endReading`, `adjustment.value`) nutzen die schreibbare Rolle `level`. Bestehende Installationen werden beim Start automatisch migriert.
- **FIX:** 🛠️ **Timer werden jetzt beim Adapter registriert** - `setInterval` und `setTimeout` liefen an der Adapter-Verwaltung vorbei und wurden vom js-controller beim Entladen nicht aufgeräumt. Jetzt über `this.setInterval()` bzw. `adapter.setTimeout()`.
- **CHORE:** ⬆️ **Node 22 als Mindestversion** - `engines.node` von `>= 20` auf `>= 22` angehoben, passend zum aktuellen js-controller.
- **CHORE:** 🔧 **CI und Dependabot** - Workflow-Vorgaben des ioBroker-Checkers umgesetzt (Node-Versionen, Job-Abhängigkeiten, Automerge-Action, Cooldown für Abhängigkeits-Updates).
- **DOCS:** 🌐 **Englische Dokumentation** - Die README liegt jetzt auf Englisch vor, diese deutsche Fassung unter `README_de.md`. Alle Konfigurationstexte sind zusätzlich auf Englisch verfügbar.
- **CHORE:** 🧹 **Ungenutzte `debounce`-Hilfsfunktion entfernt.**

### 1.6.5 (2026-08-06)

- **BREAKING:** ⚠️ **`info.monthlyInstallment` ist jetzt eine Zahl (#11)** - Der Abschlag wurde bisher als formatierter Text abgelegt (`"25.00 €"`) und war dadurch für History, Diagramme und Skripte unbrauchbar. Er ist jetzt ein numerischer Datenpunkt mit Einheit `€`. Bestehende Installationen werden beim Start automatisch umgestellt. **Skripte, die den Text ausgewertet haben, müssen angepasst werden.**
- **FIX:** 🛠️ **Info-Seite** - Der Link zum GitHub-Repository zeigte noch auf den alten Namen `ioBroker.nebenkosten-monitor` und lief ins Leere.
- **FIX:** 🛠️ **Beschreibung von `daysRemaining`** - Der Datenpunkt war als „Tage bis zum Vertragsende" beschrieben, zählt aber bis zum Ende des Abrechnungszeitraums. Diese Formulierung hatte zu Missverständnissen geführt.
- **DOCS:** 🧹 **Info-Seite entrümpelt** - Fest eingetragene Versionsnummer entfernt (Admin zeigt sie ohnehin an) und veraltete „NEU in 1.4.6"-Hinweise gestrichen.
- **CHORE:** ⬆️ **Release-Werkzeuge aktualisiert** - `@alcalzone/release-script` und Plugins auf 5.x angehoben.

### 1.6.4 (2026-08-04)

- **FIX:** 🛠️ **Falscher Abrechnungszeitraum (#9)** - `daysRemaining` und `periodEnd` wurden nur beim Adapterstart berechnet und blieben danach eingefroren. Der Countdown wird jetzt laufend aktualisiert und rollt am Vertragsjubiläum automatisch in den neuen Zeitraum weiter.
- **FIX:** 🛠️ **Tagesgenaue Berechnung** - Der Restzeitraum schwankt nicht mehr je nach Uhrzeit oder Sommer-/Winterzeit-Umstellung.
- **FIX:** 🛠️ **Schaltjahre** - Ein Vertragsbeginn am 29.02. rutscht in Nicht-Schaltjahren nicht mehr in den März.
- **FIX:** 🛠️ **Monats-Report wurde doppelt verschickt** - Die Merker-Prüfung rechnete in UTC statt in lokaler Zeit, dadurch kam der Report einmal um 00:00 und erneut um 02:00 Uhr (Sommerzeit). Es wird jetzt nur noch ein Report pro Tag versendet.
- **FIX:** 🛠️ **Darstellung im Monats-Report** - Statt eines Zeilenumbruchs erschien ein literales `\n` im Text.

### 1.6.3 (2026-02-04)

- **FIX:** 🛠️ **Daily und Monthly start Wert auf 0 setzen**

### 1.6.2 (2026-01-28)

- **FIX:** 🛠️ **Monthly reset logic for last day of month**

### 1.6.1 (2026-01-28)

- **NEU:** 📊 **Erweiterte Jahresstatistiken** - Einführung von `lastYear` Datenpunkten in den Statistiken:
    - `statistics.consumption.lastYear`: Gesamtverbrauch des Vorjahres
    - `statistics.cost.lastYear`: Gesamtkosten des Vorjahres
    - Unterstützung für HT/NT und Gas-Volumen in der Vorjahresansicht
- **NEU:** 🔄 **Automatisches Sichern** - Vorjahreswerte werden beim jährlichen Reset automatisch in die Statistik archiviert
- **FIX:** 🛠️ **Syntax & Einheiten** - Korrektur von Einheiten-Inkonsistenzen (speziell Wasser/m³) und Linter-Fehlern
- **DOCS:** 🌐 **Übersetzungen** - News-Einträge in alle unterstützten Sprachen übersetzt

### 1.6.0 (2026-01-28)

- **NEU:** 📊 **Strukturierte Statistiken** - Einführung von Unterkanälen für bessere Übersicht:
    - `statistics.consumption`: Alle historischen Verbrauchswerte
    - `statistics.cost`: Alle historischen Kostenwerte (Tag/Woche/Monat)
    - `statistics.timestamps`: Alle Reset-Zeitstempel an einem Ort
- **NEU:** 💰 **Kostenstatistiken** - Verfolge deine Kosten nun auch für gestern, letzte Woche und letzten Monat
- **REFACTORING:** 🏗️ **Modulare State-Verwaltung**:
    - `stateManager.js` wurde in spezialisierte Module aufgeteilt (`lib/state/`)
    - Verbesserte Wartbarkeit und Testbarkeit
- **CLEANUP:** 🧹 **Bereinigung** - Automatische Entfernung veralteter Statistik-Datenpunkte beim ersten Start

Ältere Versionen findest du in [CHANGELOG_OLD.md](CHANGELOG_OLD.md).

## License

MIT License

Copyright (c) 2026 fischi87 <axel.fischer@hotmail.com>
