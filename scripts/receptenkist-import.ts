// Zet een back-up uit de oude Receptenkist (JSON-lijst met recepten) om naar een voorstellenbestand voor Bijdehand (D34).
//
//   npx tsx scripts/receptenkist-import.ts <receptenkist-backup.json> <uitvoer.json>
//
// Elk recept wordt een "nieuw"-voorstel van soort recipe. De app slaat recepten over die er al staan (zelfde titel).
// Zet het uitvoerbestand in bijdehand-data/voorstellen/ en controleer het eerst met claude-taak.ts check. Bevat geen gegevens.
import { readFileSync, writeFileSync } from 'node:fs';
import { fieldsFromTemplate } from '../src/data/recipe';

const [input, output] = process.argv.slice(2);
if (!input || !output) {
  console.error('Gebruik: <receptenkist-backup.json> <uitvoer.json>');
  process.exit(2);
}
const raw = JSON.parse(readFileSync(input, 'utf8')) as unknown;
const list = (Array.isArray(raw) ? raw : [raw]) as Record<string, unknown>[];
const now = new Date().toISOString();
const voorstellen = list.map((r, n) => {
  const { title, fields } = fieldsFromTemplate(r);
  return { id: `r${n + 1}`, actie: 'nieuw', type: 'recipe', titel: title, velden: fields, reden: 'Overgenomen uit Receptenkist' };
}).filter((v) => v.titel);
writeFileSync(output, `${JSON.stringify({ format: 'bijdehand-voorstellen', formatVersion: 1, gemaaktOp: now, gebaseerdOp: now, voorstellen }, null, 1)}\n`);
console.log(`${voorstellen.length} recepten → ${output}`);
