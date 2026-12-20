/* Validate all country audits and build the speech-only correction bundle. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const countries = JSON.parse(fs.readFileSync(path.join(root, 'data/countries_database.json'), 'utf8'));
const cards = JSON.parse(fs.readFileSync(path.join(root, 'data/cartoon_cards_database.json'), 'utf8'));
const browserData = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'data/cartoon_cards_database.js'), 'utf8'), browserData);
const byId = new Map(countries.map(c => [c.id, c]));
const seen = new Set();
const maps = { vi: new Map(), en: new Map() };
const changes = [];
function strings(object, lang, out = []) {
  if (!object || typeof object !== 'object') return out;
  for (const [key, value] of Object.entries(object)) {
    if ((key === lang || key === 'greeting') && typeof value === 'string') out.push(value);
    else if (typeof value === 'object') strings(value, lang, out);
  }
  return out;
}
for (let batch = 1; batch <= 6; batch++) {
  const filename = `data/voice-country-overrides/batch-${batch}.json`;
  const data = JSON.parse(fs.readFileSync(path.join(root, filename), 'utf8'));
  for (const country of data.countries) {
    if (!byId.has(country.id) || seen.has(country.id)) throw new Error(`Unknown/duplicate audit: ${country.id}`);
    seen.add(country.id);
    for (const lang of ['vi', 'en']) {
      const source = [...strings(byId.get(country.id), lang), ...strings(cards[country.id], lang)];
      const liveSource = [...strings(byId.get(country.id), lang), ...strings(browserData.window.CARTOON_CARDS_DB[country.id], lang)];
      for (const fix of country[lang]) {
        if (!fix.from || !fix.to || fix.from === fix.to || !source.includes(fix.from)) throw new Error(`Invalid correction ${country.id}/${lang}: ${fix.from}`);
        if (!liveSource.includes(fix.from)) throw new Error(`Correction absent from browser database: ${country.id}/${lang}`);
        if (maps[lang].has(fix.from) && maps[lang].get(fix.from) !== fix.to) throw new Error(`Conflicting correction: ${fix.from}`);
        maps[lang].set(fix.from, fix.to);
        changes.push({ countryId: country.id, lang, ...fix });
      }
    }
  }
}
if (seen.size !== countries.length) throw new Error(`Coverage incomplete: ${seen.size}/${countries.length}`);
const output = { vi: [...maps.vi], en: [...maps.en] };
fs.writeFileSync(path.join(root, 'data/voice_text_overrides.js'), 'window.VOICE_TEXT_OVERRIDES = ' + JSON.stringify(output, null, 2) + ';\n');
const reportDir = path.join(root, 'scratch/voice-audit');
fs.mkdirSync(reportDir, { recursive: true });
fs.writeFileSync(path.join(reportDir, 'corrections.json'), JSON.stringify({ countries: seen.size, correctionCount: changes.length, changes }, null, 2));
console.log(JSON.stringify({ countries: seen.size, correctionCount: changes.length, uniqueCorrections: maps.vi.size + maps.en.size }));
