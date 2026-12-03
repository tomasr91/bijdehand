// Recepten (D34): de Receptenkist als onderdeel van Bijdehand. Functionaliteit eerst; de opmaak volgt later.
// Lijst (zoeken, labels, sorteren) · detail om mee te koken (porties omrekenen, afvinken, stap-timers, scherm blijft aan)
// · bewerken in een venster (ook via het JSON-template dat Claude in de chat teruggeeft).
import { Check, ClipboardCopy, ExternalLink, Globe, Minus, Pause, Pencil, Play, Plus, RotateCcw, Search as SearchIcon, Star, StarHalf, Timer, Trash2, Undo2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AutoText, BrandHeader, BrandPanel, Empty, Section, Sheet, TopBar, TypeIcon } from '../components/ui';
import type { FieldValue, Item } from '../data/model';
import {
  fieldsFromTemplate, formatDuration, parseIngredient, parseServings, scaleAmount, stepSeconds, TAG_GROUPS, formatIngredient, firstGrapheme,
} from '../data/recipe';
import * as repo from '../data/repo';
import { formatDate, fold, localDate } from '../data/util';
import { useData, useToast } from '../ui/context';
import { tracked, useDraft } from '../ui/draft';
import { afterSheetsClosed, goBack, navigate } from '../ui/router';

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const list = (v: unknown) => (Array.isArray(v) ? (v as string[]).filter((x) => typeof x === 'string' && x.trim()) : []);
const stars = (i: Item) => (typeof i.fields.stars === 'number' ? i.fields.stars : 0);
const made = (i: Item) => (typeof i.fields.timesMade === 'number' ? i.fields.timesMade : 0);
const today = () => localDate(new Date());
const COLLECTION = '/verzameling/recipe';

type Sort = 'az' | 'nieuw' | 'sterren' | 'gemaakt';
const SORTS: { value: Sort; label: string }[] = [
  { value: 'az', label: 'A–Z' }, { value: 'nieuw', label: 'Nieuwste' }, { value: 'sterren', label: 'Sterren' }, { value: 'gemaakt', label: 'Gemaakt' },
];

/** Titel zonder emoji of leestekens vooraan, voor A–Z. */
const sortTitle = (t: string) => t.replace(/^[^\p{L}\p{N}]+/u, '');

function StarsView({ value }: { value: number }) {
  if (!value) return null;
  return (
    <span className="stars stars-sm" aria-label={`${String(value).replace('.', ',')} van 5 sterren`}>
      {Array.from({ length: 5 }, (_, n) => {
        const fill = value - n;
        return fill >= 1 ? <Star key={n} size={13} fill="currentColor" className="on" /> : fill > 0 ? <StarHalf key={n} size={13} fill="currentColor" className="on" /> : <Star key={n} size={13} className="off" />;
      })}
    </span>
  );
}

// ---------- Lijst ----------

export function RecipeCollection() {
  const { liveItems } = useData();
  const [q, setQ] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>('az');
  const [creating, setCreating] = useState(false);
  const [allLabels, setAllLabels] = useState(false);
  const all = useMemo(() => liveItems.filter((i) => i.type === 'recipe'), [liveItems]);
  // Labels op aantal (meest gebruikt eerst), hoofdletterongevoelig samengevoegd.
  const labels = useMemo(() => {
    const m = new Map<string, { label: string; n: number }>();
    for (const i of all) for (const t of list(i.fields.traits)) {
      const k = fold(t);
      const e = m.get(k) ?? { label: t, n: 0 };
      e.n++;
      m.set(k, e);
    }
    return [...m.values()].sort((a, b) => b.n - a.n || a.label.localeCompare(b.label, 'nl'));
  }, [all]);
  const words = fold(q).split(/\s+/).filter(Boolean);
  const shown = all
    .filter((i) => tags.every((t) => list(i.fields.traits).some((x) => fold(x) === fold(t))))
    .filter((i) => {
      if (!words.length) return true;
      const hay = fold([i.title, ...list(i.fields.traits), ...list(i.fields.ingredients)].join(' '));
      return words.every((w) => hay.includes(w));
    })
    .sort((a, b) => {
      const az = sortTitle(a.title).localeCompare(sortTitle(b.title), 'nl');
      if (sort === 'nieuw') return b.createdAt.localeCompare(a.createdAt) || az;
      if (sort === 'sterren') return stars(b) - stars(a) || az;
      if (sort === 'gemaakt') return str(b.fields.lastMade).localeCompare(str(a.fields.lastMade)) || az;
      return az;
    });
  const toggleTag = (t: string) => setTags((cur) => (cur.some((x) => fold(x) === fold(t)) ? cur.filter((x) => fold(x) !== fold(t)) : [...cur, t]));

  return (
    <div className="screen">
      <BrandHeader
        art="recipe"
        back="/verzamelingen"
        title="Recepten"
        sub={all.length ? `${all.length} ${all.length === 1 ? 'recept' : 'recepten'}` : 'Wat ga je koken?'}
        actions={<button type="button" className="icon-btn" aria-label="Recept toevoegen" onClick={() => setCreating(true)}><Plus size={22} /></button>}
      />
      <BrandPanel sticky={all.length > 0}>
        {all.length > 0 && (
          <div className="stack">
            <form className="search-box" role="search" onSubmit={(e) => e.preventDefault()}>
              <SearchIcon size={20} aria-hidden="true" />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Zoek recept of ingrediënt" aria-label="Zoeken in recepten" enterKeyHint="search" />
              {q && <button type="button" className="icon-btn subtle" aria-label="Wissen" onClick={() => setQ('')}><X size={18} /></button>}
            </form>
            <div className="chips rc-labels" role="group" aria-label="Filter op label">
              <select className="chip rc-sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sorteren">
                {SORTS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              {(allLabels ? labels : labels.slice(0, 8)).map((l) => {
                const on = tags.some((t) => fold(t) === fold(l.label));
                return <button key={l.label} type="button" className={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => toggleTag(l.label)}>{l.label}</button>;
              })}
              {labels.length > 8 && (
                <button type="button" className="chip chip-add" aria-expanded={allLabels} onClick={() => setAllLabels(!allLabels)}>{allLabels ? 'Minder' : `+${labels.length - 8}`}</button>
              )}
            </div>
          </div>
        )}
      </BrandPanel>
      {all.length === 0 ? (
        <Empty
          icon={<TypeIcon type="recipe" size={28} />}
          title="Nog geen recepten"
          text="Zet een link naar een recept in de Inbox; Claude zet het om. Of voeg er zelf een toe."
          action={<button type="button" className="btn btn-primary" onClick={() => setCreating(true)}><Plus size={18} /> Recept toevoegen</button>}
        />
      ) : shown.length === 0 ? (
        <Empty title="Niets gevonden" action={tags.length > 0 ? <button type="button" className="btn" onClick={() => setTags([])}>Labels wissen</button> : undefined} />
      ) : (
        <div className="r-block">
          {shown.map((i) => (
            <button key={i.id} type="button" className="r-row" onClick={() => navigate(`/item/${i.id}`)}>
              <span className="rc-icon" aria-hidden="true">{str(i.fields.icon) || <TypeIcon type="recipe" size={22} />}</span>
              <span className="r-row-text">
                <span className="r-row-title">{i.title || 'Zonder titel'}</span>
                <span className="r-row-sub">
                  <StarsView value={stars(i)} />
                  {[str(i.fields.prepTime), list(i.fields.traits).slice(0, 3).join(', ')].filter(Boolean).join(' · ')}
                </span>
              </span>
            </button>
          ))}
        </div>
      )}
      <RecipeSheet item={null} open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}

// ---------- Bewerken ----------

function RecipeSheet({ item, open, onClose }: { item: Item | null; open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [icon, setIcon] = useState('');
  const [title, setTitle] = useState('');
  const [prepTime, setPrepTime] = useState('');
  const [servings, setServings] = useState('');
  const [url, setUrl] = useState('');
  const [traits, setTraits] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [ingredients, setIngredients] = useState('');
  const [steps, setSteps] = useState('');
  const [json, setJson] = useState('');
  const [titleError, setTitleError] = useState(false);

  const fill = (f: Record<string, FieldValue>, t: string) => {
    setIcon(str(f.icon));
    setTitle(t);
    setPrepTime(str(f.prepTime));
    setServings(str(f.servings));
    setUrl(str(f.url));
    setTraits(list(f.traits));
    setIngredients(list(f.ingredients).join('\n'));
    setSteps(list(f.steps).join('\n'));
  };
  useEffect(() => {
    if (!open) return;
    fill(item?.fields ?? {}, item?.title ?? '');
    setTagInput('');
    setJson('');
    setTitleError(false);
  }, [open, item]);

  const hasTag = (t: string) => traits.some((x) => fold(x) === fold(t));
  const addTag = (raw: string) => {
    const t = raw.trim().toLocaleLowerCase('nl');
    if (t && !hasTag(t)) setTraits([...traits, t]);
  };
  const toggleTag = (t: string) => (hasTag(t) ? setTraits(traits.filter((x) => fold(x) !== fold(t))) : addTag(t));

  const applyJson = () => {
    try {
      const data = JSON.parse(json) as unknown;
      if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('geen object');
      const { title: t, fields } = fieldsFromTemplate(data as Record<string, unknown>);
      // Alleen wat het template invult; wat al in het formulier stond blijft anders staan (zoals in Receptenkist).
      if (t) setTitle(t);
      if (fields.icon) setIcon(str(fields.icon));
      if (fields.prepTime) setPrepTime(str(fields.prepTime));
      if (fields.servings) setServings(str(fields.servings));
      if (fields.url) setUrl(str(fields.url));
      if (fields.traits) setTraits((cur) => [...cur, ...list(fields.traits).filter((x) => !cur.some((c) => fold(c) === fold(x)))]);
      if (fields.ingredients) setIngredients(list(fields.ingredients).join('\n'));
      if (fields.steps) setSteps(list(fields.steps).join('\n'));
      setJson('');
      toast('Formulier ingevuld vanuit het template');
    } catch {
      toast('Kon de geplakte tekst niet lezen. Is het geldige JSON?');
    }
  };

  const save = async () => {
    if (!title.trim()) { setTitleError(true); return; }
    const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
    const u = url.trim();
    const changes: Record<string, FieldValue> = {
      icon: firstGrapheme(icon) || null,
      prepTime: prepTime.trim() || null,
      servings: servings.trim() || null,
      url: u ? (/^https?:\/\//i.test(u) ? u : `https://${u}`) : null,
      traits,
      // Ingrediënten netjes per regel: "1 stuks ui" → "1 ui".
      ingredients: lines(ingredients).map((l) => formatIngredient(parseIngredient(l))),
      steps: lines(steps),
    };
    if (item) {
      await repo.updateItem(item.id, (cur) => ({ title: title.trim(), fields: { ...cur.fields, ...changes } }));
      onClose();
    } else {
      const created = await repo.createItem({ type: 'recipe', title: title.trim(), fields: changes });
      onClose();
      await afterSheetsClosed();
      navigate(`/item/${created.id}`);
    }
  };

  const remove = async () => {
    if (!item) return;
    await repo.deleteItem(item.id);
    onClose();
    await afterSheetsClosed();
    goBack(COLLECTION);
    toast('Naar prullenbak verplaatst', { action: { label: 'Ongedaan maken', run: () => void repo.restoreItem(item.id) } });
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={item ? 'Recept bewerken' : 'Nieuw recept'}
      footer={<button type="button" className="btn btn-primary btn-block" onClick={() => void save()}>Bewaren</button>}
    >
      <div className="fields">
        <details className="rc-json">
          <summary>Invullen vanuit het template (JSON van Claude)</summary>
          <AutoText value={json} onChange={(e) => setJson(e.target.value)} aria-label="Template (JSON)" minRows={3}
            placeholder={'{"title":"…","icon":"🍝","url":"…","servings":"4","prepTime":"20 min","tags":["pasta"],"ingredients":[{"amount":"200","unit":"g","name":"bloem"}],"steps":["stap 1"]}'} />
          <button type="button" className="btn btn-small" disabled={!json.trim()} onClick={applyJson}>Vul formulier in</button>
        </details>
        <div className="rc-row">
          <div className="field rc-icon-field"><label htmlFor="rc-icon">Icoon</label><input id="rc-icon" type="text" value={icon} onChange={(e) => setIcon(e.target.value)} placeholder="🍝" /></div>
          <div className="field rc-grow">
            <label htmlFor="rc-title">Titel</label>
            <input id="rc-title" type="text" value={title} aria-invalid={titleError} onChange={(e) => { setTitle(e.target.value); setTitleError(false); }} placeholder="Bijv. Boerenkoolstamppot" />
          </div>
        </div>
        {titleError && <p className="field-error" role="alert">Vul een titel in.</p>}
        <div className="rc-row">
          <div className="field rc-grow"><label htmlFor="rc-prep">Bereidingstijd</label><input id="rc-prep" type="text" value={prepTime} onChange={(e) => setPrepTime(e.target.value)} placeholder="Bijv. 20 min" /></div>
          <div className="field rc-grow"><label htmlFor="rc-serv">Porties</label><input id="rc-serv" type="text" inputMode="text" value={servings} onChange={(e) => setServings(e.target.value)} placeholder="Bijv. 4" /></div>
        </div>
        <div className="field"><label htmlFor="rc-url">Bron (link)</label><input id="rc-url" type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" /></div>
        <div className="field">
          <label htmlFor="rc-tag">Labels</label>
          {traits.length > 0 && (
            <div className="chips">
              {traits.map((t) => <button key={t} type="button" className="chip on" aria-label={`Label ${t} weghalen`} onClick={() => toggleTag(t)}>{t} <X size={14} /></button>)}
            </div>
          )}
          <input id="rc-tag" type="text" value={tagInput} onChange={(e) => setTagInput(e.target.value)} placeholder="Eigen label, Enter om toe te voegen" enterKeyHint="done"
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(tagInput); setTagInput(''); } }}
            onBlur={() => { if (tagInput.trim()) { addTag(tagInput); setTagInput(''); } }} />
          {TAG_GROUPS.map((g) => (
            <div key={g.label} className="rc-taggroup">
              <small className="hint">{g.label}</small>
              <div className="chips">
                {g.tags.map((t) => <button key={t} type="button" className={`chip ${hasTag(t) ? 'on' : ''}`} aria-pressed={hasTag(t)} onClick={() => toggleTag(t)}>{t}</button>)}
              </div>
            </div>
          ))}
        </div>
        <div className="field">
          <label htmlFor="rc-ing">Ingrediënten</label>
          <AutoText id="rc-ing" value={ingredients} onChange={(e) => setIngredients(e.target.value)} placeholder={'Eén per regel, bijv.\n200 g bloem\n1 ui\npeper en zout'} minRows={4} />
        </div>
        <div className="field">
          <label htmlFor="rc-steps">Bereidingswijze</label>
          <AutoText id="rc-steps" value={steps} onChange={(e) => setSteps(e.target.value)} placeholder={'Eén stap per regel, bijv.\nSnijd de ui fijn.\nBak 5 minuten.'} minRows={4} />
          <small className="hint">Staat er een tijd in een stap (bijv. 10 min), dan krijgt die stap een timer.</small>
        </div>
      </div>
      {item && <button type="button" className="btn btn-ghost btn-danger-text" onClick={() => void remove()}><Trash2 size={18} /> Recept verwijderen</button>}
    </Sheet>
  );
}

// ---------- Koken (detail) ----------

interface StepTimer { total: number; endsAt: number | null; left: number }

/** Houdt het scherm aan zolang het recept open staat (waar de browser het toestaat). */
function useWakeLock() {
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    let gone = false;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } };
    const get = async () => {
      if (!nav.wakeLock || document.visibilityState !== 'visible') return;
      try {
        const l = await nav.wakeLock.request('screen');
        if (gone) void l.release(); else lock = l;
      } catch { /* niet toegestaan: dan maar niet */ }
    };
    void get();
    const onVis = () => void get();
    document.addEventListener('visibilitychange', onVis);
    return () => { gone = true; document.removeEventListener('visibilitychange', onVis); void lock?.release().catch(() => undefined); };
  }, []);
}

let audio: AudioContext | null = null;
function unlockAudio() {
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
  } catch { audio = null; }
}
function beep() {
  try { navigator.vibrate?.([200, 100, 200]); } catch { /* geen trilfunctie */ }
  if (!audio) return;
  for (const [at, len] of [[0, 0.15], [0.25, 0.15], [0.5, 0.3]]) {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, audio.currentTime + at);
    gain.gain.exponentialRampToValueAtTime(1, audio.currentTime + at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + at + len);
    osc.connect(gain).connect(audio.destination);
    osc.start(audio.currentTime + at);
    osc.stop(audio.currentTime + at + len + 0.05);
  }
}

function StarPicker({ item }: { item: Item }) {
  const v = stars(item);
  // Tik op een ster: hele ster → halve ster → uit.
  const pick = (n: number) => {
    const next = v === n ? n - 0.5 : v === n - 0.5 ? (n === 1 ? null : n - 1) : n;
    void tracked(repo.setField(item.id, 'stars', next || null));
  };
  return (
    <div className="rc-stars" role="group" aria-label="Waardering">
      {[1, 2, 3, 4, 5].map((n) => {
        const fill = v - (n - 1);
        return (
          <button key={n} type="button" aria-label={`${n} ${n === 1 ? 'ster' : 'sterren'}`} onClick={() => pick(n)}>
            {fill >= 1 ? <Star size={28} fill="currentColor" className="on" /> : fill > 0 ? <StarHalf size={28} fill="currentColor" className="on" /> : <Star size={28} className="off" />}
          </button>
        );
      })}
      <span className="hint">{v ? `${String(v).replace('.', ',')} / 5` : 'Nog geen waardering'}</span>
    </div>
  );
}

export function RecipeDetail({ item }: { item: Item }) {
  const toast = useToast();
  useWakeLock();
  const [editing, setEditing] = useState(false);
  const f = item.fields;
  const base = parseServings(str(f.servings));
  const [portions, setPortions] = useState<number | null>(base);
  const ratio = base && portions ? portions / base : 1;
  const ingredients = list(f.ingredients);
  const steps = list(f.steps);
  const [haveIng, setHaveIng] = useState<Record<number, boolean>>({});
  const [doneStep, setDoneStep] = useState<Record<number, boolean>>({});
  const [timers, setTimers] = useState<Record<number, StepTimer>>({});
  const [, tick] = useState(0);
  const [body, setBody, flushBody] = useDraft(item.body, (v: string) => repo.updateItem(item.id, { body: v }));
  const rang = useRef(new Set<number>());

  useEffect(() => { setPortions(base); }, [base]);

  // Eén klok voor alle lopende timers; tijd volgt de echte klok (ook als het scherm even weg was).
  const running = Object.values(timers).some((t) => t.endsAt !== null);
  useEffect(() => {
    if (!running) return;
    const h = setInterval(() => {
      tick((n) => n + 1);
      setTimers((cur) => {
        let changed = false;
        const next = { ...cur };
        for (const [k, t] of Object.entries(cur)) {
          if (t.endsAt !== null && t.endsAt <= Date.now()) {
            next[+k] = { ...t, endsAt: null, left: 0 };
            changed = true;
            if (!rang.current.has(+k)) { rang.current.add(+k); beep(); toast(`Timer van stap ${+k + 1} is klaar`); }
          }
        }
        return changed ? next : cur;
      });
    }, 500);
    return () => clearInterval(h);
  }, [running, toast]);

  const leftOf = (t: StepTimer) => (t.endsAt !== null ? Math.max(0, Math.ceil((t.endsAt - Date.now()) / 1000)) : t.left);
  const startTimer = (n: number, sec: number) => { unlockAudio(); rang.current.delete(n); setTimers({ ...timers, [n]: { total: sec, endsAt: Date.now() + sec * 1000, left: sec } }); };
  const toggleTimer = (n: number) => {
    const t = timers[n];
    unlockAudio();
    setTimers({ ...timers, [n]: t.endsAt !== null ? { ...t, endsAt: null, left: leftOf(t) } : { ...t, endsAt: Date.now() + t.left * 1000 } });
  };
  const resetTimer = (n: number) => { const next = { ...timers }; delete next[n]; setTimers(next); rang.current.delete(n); };

  const line = (l: string) => {
    const p = parseIngredient(l);
    return formatIngredient({ ...p, amount: scaleAmount(p.amount, ratio) });
  };
  const copyList = async () => {
    const text = ingredients.map((l) => `- ${line(l)}`).join('\n');
    try { await navigator.clipboard.writeText(text); toast('Boodschappenlijst gekopieerd'); } catch { toast('Kopiëren lukte niet'); }
  };

  const times = made(item);
  const markMade = () => void tracked(repo.updateItem(item.id, (cur) => ({ fields: { ...cur.fields, timesMade: made(cur) + 1, lastMade: today() } })));
  const unmark = () => {
    const prev = { timesMade: f.timesMade ?? null, lastMade: f.lastMade ?? null };
    void tracked(repo.updateItem(item.id, (cur) => ({ fields: { ...cur.fields, timesMade: made(cur) > 1 ? made(cur) - 1 : null, lastMade: made(cur) > 1 ? cur.fields.lastMade : null } })));
    toast('Teruggezet', { action: { label: 'Ongedaan maken', run: () => void repo.updateItem(item.id, (cur) => ({ fields: { ...cur.fields, ...prev } })) } });
  };
  const url = /^https?:\/\//i.test(str(f.url)) ? str(f.url) : '';
  const labels = list(f.traits);

  // Twee tabbladen (Ingrediënten | Bereiding), wisselen met tikken of horizontaal vegen.
  const [tab, setTab] = useState<'ing' | 'prep'>('ing');
  const [dir, setDir] = useState<'none' | 'left' | 'right'>('none');
  const go = (t: 'ing' | 'prep') => { if (t !== tab) { setDir(t === 'prep' ? 'right' : 'left'); setTab(t); } };
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
  const onTouchEnd = (e: React.TouchEvent) => {
    const t0 = touch.current;
    touch.current = null;
    if (!t0) return;
    const dx = e.changedTouches[0].clientX - t0.x;
    const dy = e.changedTouches[0].clientY - t0.y;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    go(dx < 0 ? 'prep' : 'ing');
  };
  const lefts = Object.values(timers).filter((t) => t.endsAt !== null).map(leftOf);
  const nextTimer = lefts.length ? Math.min(...lefts) : null;

  const remove = async () => {
    await repo.deleteItem(item.id);
    goBack(COLLECTION);
    toast('Naar prullenbak verplaatst', { action: { label: 'Ongedaan maken', run: () => void repo.restoreItem(item.id) } });
  };
  const sub = [str(f.prepTime), base === null && str(f.servings) ? `voor ${str(f.servings)}` : ''].filter(Boolean).join(' · ');

  return (
    <div className="screen">
      <TopBar back={COLLECTION} title="Recept" actions={<button type="button" className="icon-btn" aria-label="Recept bewerken" onClick={() => setEditing(true)}><Pencil size={20} /></button>} />
      <div className="r-head">
        <h1 className="r-title rc-title">{str(f.icon) && <span aria-hidden="true">{str(f.icon)} </span>}{item.title || 'Zonder titel'}</h1>
      </div>
      {(sub || labels.length > 0) && (
        <div className="r-info">
          {sub && <p className="r-sub">{sub}</p>}
          {labels.length > 0 && <ul className="r-tags" aria-label="Labels">{labels.map((t) => <li key={t}>{t}</li>)}</ul>}
        </div>
      )}
      <StarPicker item={item} />
      {times > 0 && (
        <p className="r-sub rc-made">
          Gemaakt{times > 1 ? ` (${times}×)` : ''}{str(f.lastMade) ? `, laatst op ${formatDate(str(f.lastMade))}` : ''}
          <button type="button" className="icon-btn" aria-label="Terugzetten naar niet gemaakt" onClick={unmark}><Undo2 size={18} /></button>
        </p>
      )}
      <div className="r-actions">
        <button type="button" className="btn" onClick={markMade}>
          {times > 0 ? <><Plus size={18} aria-hidden="true" /> Weer gemaakt</> : <><Check size={18} aria-hidden="true" /> Ik heb dit gemaakt</>}
        </button>
        {url && (
          <a className="btn" href={url} target="_blank" rel="noopener noreferrer" aria-label={`Bron ${url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]}`}>
            <Globe size={18} aria-hidden="true" /> Bron <ExternalLink size={14} aria-hidden="true" />
          </a>
        )}
      </div>

      <div className="segmented rc-tabs" role="tablist" aria-label="Recept">
        <button type="button" role="tab" id="rc-tab-ing" aria-controls="rc-panel" aria-selected={tab === 'ing'} className={tab === 'ing' ? 'on' : ''} onClick={() => go('ing')}>
          Ingrediënten
        </button>
        <button type="button" role="tab" id="rc-tab-prep" aria-controls="rc-panel" aria-selected={tab === 'prep'} className={tab === 'prep' ? 'on' : ''} onClick={() => go('prep')}>
          Bereiding{tab === 'ing' && nextTimer !== null && <span className="rc-tab-timer"><Timer size={14} aria-hidden="true" /> {formatDuration(nextTimer)}</span>}
        </button>
      </div>

      <div id="rc-panel" role="tabpanel" aria-labelledby={tab === 'ing' ? 'rc-tab-ing' : 'rc-tab-prep'} key={tab} className={`rc-panel from-${dir}`}
        onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      {tab === 'ing' ? (
      <div className="section">
        <div className="rc-ing-tools">
        {base !== null && portions !== null ? (
          <div className="rc-stepper">
            <button type="button" className="icon-btn" aria-label="Minder porties" disabled={portions <= 1} onClick={() => setPortions(Math.max(1, portions - 1))}><Minus size={18} /></button>
            <b aria-live="polite">{portions}</b>
            <button type="button" className="icon-btn" aria-label="Meer porties" onClick={() => setPortions(portions + 1)}><Plus size={18} /></button>
            <span>{portions === 1 ? 'persoon' : 'personen'}{ratio !== 1 && <span className="hint"> · aangepast</span>}</span>
          </div>
        ) : <span />}
        {ingredients.length > 0 && <button type="button" className="icon-btn" aria-label="Kopieer boodschappenlijst" onClick={() => void copyList()}><ClipboardCopy size={20} /></button>}
        </div>
        {ingredients.length === 0 ? <p className="hint">Nog geen ingrediënten.</p> : (
          <div className="checklist">
            <ul>
              {ingredients.map((l, n) => (
                <li key={n} className={`entry rc-entry ${haveIng[n] ? 'done' : ''}`}>
                  <button type="button" className="check" role="checkbox" aria-checked={!!haveIng[n]} aria-label={line(l)} onClick={() => setHaveIng({ ...haveIng, [n]: !haveIng[n] })}>
                    {haveIng[n] && <Check size={18} strokeWidth={3} />}
                  </button>
                  <span className="rc-text">{line(l)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      ) : (
      <div className="section">
        {steps.length === 0 ? <p className="hint">Nog geen stappen.</p> : (
          <div className="checklist">
            <ol className="rc-steps">
              {steps.map((s, n) => {
                const sec = stepSeconds(s);
                const t = timers[n];
                return (
                  <li key={n} className={`entry rc-entry ${doneStep[n] ? 'done' : ''}`}>
                    <button type="button" className="check rc-num" role="checkbox" aria-checked={!!doneStep[n]} aria-label={`Stap ${n + 1}`} onClick={() => setDoneStep({ ...doneStep, [n]: !doneStep[n] })}>
                      {doneStep[n] ? <Check size={18} strokeWidth={3} /> : <span>{n + 1}</span>}
                    </button>
                    <div className="rc-step-body">
                      <span className="rc-text">{s}</span>
                      {sec !== null && (
                        <div className="rc-timer">
                          {!t ? (
                            <button type="button" className="btn btn-small" onClick={() => startTimer(n, sec)}><Timer size={16} /> Timer {formatDuration(sec)}</button>
                          ) : leftOf(t) === 0 ? (
                            <>
                              <b className="rc-ready" role="status">Klaar!</b>
                              <button type="button" className="icon-btn" aria-label={`Timer stap ${n + 1} opnieuw`} onClick={() => resetTimer(n)}><RotateCcw size={18} /></button>
                            </>
                          ) : (
                            <>
                              <b className="rc-time">{formatDuration(leftOf(t))}</b>
                              <button type="button" className="icon-btn" aria-label={t.endsAt !== null ? `Timer stap ${n + 1} pauzeren` : `Timer stap ${n + 1} hervatten`} onClick={() => toggleTimer(n)}>
                                {t.endsAt !== null ? <Pause size={18} /> : <Play size={18} />}
                              </button>
                              <button type="button" className="icon-btn" aria-label={`Timer stap ${n + 1} stoppen`} onClick={() => resetTimer(n)}><RotateCcw size={18} /></button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </div>
      )}
      </div>

      <Section title="Mijn notities">
        <AutoText value={body} onChange={(e) => setBody(e.target.value)} onBlur={flushBody} placeholder="Wat pas je aan, wat viel op?" aria-label="Mijn notities" minRows={2} />
      </Section>

      <button type="button" className="btn btn-ghost btn-danger-text" onClick={() => void remove()}><Trash2 size={18} /> Recept verwijderen</button>

      <RecipeSheet item={item} open={editing} onClose={() => setEditing(false)} />
    </div>
  );
}
