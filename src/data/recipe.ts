// Recepten (D34): overgenomen uit Receptenkist. Ingrediënten en stappen zijn gewone lijstvelden (één tekstregel per
// ingrediënt of stap), zodat model, back-up en sync niet veranderen. Deze module leest de regels uit
// (hoeveelheid, eenheid, naam), rekent porties om en vindt kooktijden voor de stap-timers. Geen UI.
import type { FieldValue } from './model';

/** Eenheden die de parser herkent (Receptenkist + wat in echte recepten voorkomt). Langste vormen eerst niet nodig: we matchen op hele woorden. */
export const UNITS = [
  'g', 'gr', 'gram', 'kg', 'mg', 'ml', 'cl', 'dl', 'l', 'liter', 'tl', 'el', 'kl', 'stuks', 'stuk', 'snufje', 'snuf', 'mespunt',
  'teentje', 'teentjes', 'teen', 'tenen', 'blik', 'blikje', 'blikken', 'pak', 'pakje', 'pakken', 'zakje', 'zakjes', 'potje', 'pot',
  'bos', 'bosje', 'bosjes', 'takje', 'takjes', 'stengel', 'stengels', 'plak', 'plakken', 'plakjes', 'handje', 'handjes', 'handvol',
  'scheut', 'scheutje', 'cm', 'kopje', 'kopjes', 'beker', 'cup', 'cups', 'eetlepel', 'eetlepels', 'theelepel', 'theelepels',
];
const UNIT_SET = new Set(UNITS);

/** Labelgroepen uit Receptenkist; ook de vaste keuzelijst voor de Claude-taak (INDELEN.md). */
export const TAG_GROUPS: { label: string; tags: string[] }[] = [
  { label: 'Soort', tags: ['vlees', 'vis', 'vega', 'vegan', 'gevogelte'] },
  { label: 'Gerecht', tags: ['pasta', 'rijst', 'soep', 'salade', 'ovengerecht', 'saus', 'toetje', 'avg'] },
  { label: 'Keuken', tags: ['italiaans', 'mexicaans', 'aziatisch', 'frans', 'grieks', 'indiaas', 'marokkaans'] },
  { label: 'Eigenschap', tags: ['kindvriendelijk', 'makkelijk', 'gezond', 'comfort food', 'eenpansgerecht', 'mealprep', 'dag van tevoren te maken'] },
];
export const ALL_TAGS = TAG_GROUPS.flatMap((g) => g.tags);

export interface Ingredient {
  amount: string;
  unit: string;
  name: string;
}

// Hoeveelheid aan het begin: 200 · 0,5 · 1/2 · 1 1/2 · 2-3 · ½
const AMOUNT = /^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?(?:\s*[-–]\s*\d+(?:[.,]\d+)?)?|[½¼¾⅓⅔])(?=\s|$)/;

/** "200 g bloem" → { amount: '200', unit: 'g', name: 'bloem' }. Zonder herkenbare hoeveelheid is alles naam. */
export function parseIngredient(line: string): Ingredient {
  const s = line.trim().replace(/\s+/g, ' ');
  const m = s.match(AMOUNT);
  if (!m) return { amount: '', unit: '', name: s };
  const amount = m[1].replace(/\s*[-–]\s*/, '-');
  let rest = s.slice(m[0].length).trim();
  let unit = '';
  const first = rest.split(' ')[0];
  // Eenheid alleen als er daarna nog een naam volgt ("2 teentjes" zonder naam = de naam is "teentjes").
  if (first && UNIT_SET.has(first.toLowerCase()) && rest.length > first.length) {
    unit = first;
    rest = rest.slice(first.length).trim();
  }
  return { amount, unit, name: rest };
}

/** Terug naar één regel; "stuks" valt weg ("1 stuks ui" → "1 ui"), net als in de weergave van Receptenkist. */
export function formatIngredient(i: Ingredient): string {
  return [i.amount.trim(), i.unit === 'stuks' ? '' : i.unit.trim(), i.name.trim()].filter(Boolean).join(' ');
}

const VULGAR: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };

/** "1 1/2" → 1.5, "0,5" → 0.5, "½" → 0.5. Geen getal (bijv. "naar smaak") → null. */
export function parseAmount(raw: string): number | null {
  const s = raw.trim();
  if (!s) return null;
  if (s in VULGAR) return VULGAR[s];
  let m = s.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (m) return +m[1] + +m[2] / +m[3];
  m = s.match(/^(\d+)\/(\d+)$/);
  if (m) return +m[2] ? +m[1] / +m[2] : null;
  m = s.match(/^\d+(?:[.,]\d+)?$/);
  if (m) return parseFloat(s.replace(',', '.'));
  return null;
}

function formatNumber(n: number): string {
  if (n >= 10) return String(Math.round(n));
  if (n < 0.25) return String(Math.round(n * 100) / 100).replace('.', ',');
  // Onder 1 op kwarten, daarboven op halven: zo leest het als een recept ("1 1/2", "3/4").
  const r = n < 1 ? Math.round(n * 4) / 4 : Math.round(n * 2) / 2;
  const whole = Math.floor(r);
  const frac = { 0: '', 0.25: '1/4', 0.5: '1/2', 0.75: '3/4' }[r - whole] ?? '';
  return [whole ? String(whole) : '', frac].filter(Boolean).join(' ') || '0';
}

/** Hoeveelheid omrekenen naar een ander aantal porties. Bereik ("2-3") per kant; niet-numeriek blijft gelijk. */
export function scaleAmount(raw: string, ratio: number): string {
  if (!ratio || ratio === 1) return raw;
  const range = raw.match(/^(\d+(?:[.,]\d+)?)-(\d+(?:[.,]\d+)?)$/);
  if (range) return `${scaleAmount(range[1], ratio)}-${scaleAmount(range[2], ratio)}`;
  const n = parseAmount(raw);
  if (n === null) return raw;
  return formatNumber(n * ratio);
}

/** "4 personen" → 4, "6-8" → 6, "" → null. */
export function parseServings(s: string): number | null {
  const m = s.match(/\d+(?:[.,]\d+)?/);
  return m ? parseFloat(m[0].replace(',', '.')) : null;
}

/** Kooktijd in een stap voor de timer: "1 uur 15 min" → 4500, "5-7 minuten" → 300 (de kortste), anders null. */
export function stepSeconds(text: string): number | null {
  let m = text.match(/(\d+)\s*uur(?:\s+(?:en\s+)?(\d+)\s*min(?:uten|uut)?)?/i);
  if (m) return +m[1] * 3600 + (m[2] ? +m[2] * 60 : 0);
  m = text.match(/(\d+)(?:\s*(?:tot|[-–])\s*\d+)?\s*min(?:uten|uut)?\b/i);
  if (m) return +m[1] * 60;
  return null;
}

export function formatDuration(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

/** Eerste teken (grafeem) van een tekst, voor het icoon-emoji. */
export function firstGrapheme(s: string): string {
  const t = s.trim();
  if (!t) return '';
  try {
    const seg = new Intl.Segmenter('nl', { granularity: 'grapheme' });
    const first = seg.segment(t)[Symbol.iterator]().next();
    return first.done ? '' : first.value.segment;
  } catch {
    return Array.from(t)[0] ?? '';
  }
}

/** Halve sterren 0,5–5 (0 = geen waardering). */
export function validStars(v: unknown): v is number {
  return typeof v === 'number' && v >= 0.5 && v <= 5 && Number.isInteger(v * 2);
}

/** Een ingrediënt uit het template. Zonder hoeveelheid geen eenheid (Receptenkist zette standaard "g": "g zout"). */
function ingredientLine(i: Record<string, unknown>): string {
  const amount = str(i.amount);
  return formatIngredient({ amount, unit: amount ? str(i.unit) : '', name: str(i.name) });
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '');
const uniq = (list: string[]) => list.filter((t, n) => t && list.findIndex((x) => x.toLowerCase() === t.toLowerCase()) === n);

/** Velden uit het Receptenkist-template (JSON uit de chat of uit een back-up). Leeg/ongeldig valt weg. */
export function fieldsFromTemplate(data: Record<string, unknown>): { title: string; fields: Record<string, FieldValue> } {
  const fields: Record<string, FieldValue> = {};
  const set = (k: string, v: FieldValue) => {
    if (v !== '' && v !== null && !(Array.isArray(v) && !v.length)) fields[k] = v;
  };
  set('icon', firstGrapheme(str(data.icon)));
  set('servings', str(data.servings));
  set('prepTime', str(data.prepTime));
  const url = str(data.url);
  if (/^https?:\/\/\S+$/i.test(url)) set('url', url);
  if (Array.isArray(data.tags)) set('traits', uniq(data.tags.map((t) => str(t).toLocaleLowerCase('nl'))));
  if (Array.isArray(data.ingredients)) {
    set('ingredients', data.ingredients
      .map((i) => (typeof i === 'string' ? i.trim() : i && typeof i === 'object'
        ? ingredientLine(i as Record<string, unknown>)
        : ''))
      .filter(Boolean));
  }
  if (Array.isArray(data.steps)) set('steps', data.steps.map(str).filter(Boolean));
  if (validStars(data.rating)) set('stars', data.rating);
  if (typeof data.timesMade === 'number' && data.timesMade > 0) set('timesMade', Math.round(data.timesMade));
  if (typeof data.lastMadeAt === 'number' && data.lastMadeAt > 0) set('lastMade', new Date(data.lastMadeAt).toISOString().slice(0, 10));
  return { title: str(data.title), fields };
}
