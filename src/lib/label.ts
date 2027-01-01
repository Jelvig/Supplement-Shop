import { SUPPLEMENTS } from '../data';
import {
  AVOID_IDS, DAILY_NEED, DAILY_VALUE, DOSE_RANKS, EXTRA_TERMS, FILLERS, FORM_RULES, IGNORED_TERMS, LIMITS, METHYL, MINERALS,
  NOT_INGREDIENTS, RED_FLAGS, STUDIED_MG,
} from '../data/label_rules';
import type { Supplement } from '../schema/supplement';
import { analyzeStack, type StackAlert } from './stack';

export const LABEL_STATUSES = ['avoid', 'better', 'check', 'weak', 'good'] as const;
export type LabelStatus = (typeof LABEL_STATUSES)[number];

export type FormVerdict = 'best' | 'good' | 'sometimes' | 'weak' | 'unranked' | 'unstated';
export type DoseVerdict = 'good' | 'small' | 'low' | 'extra' | 'high' | 'over' | 'hidden' | 'missing' | 'compare';
export interface Grade<V> {
  verdict: V;
  text: string;
}

export type Match = 'order' | 'percent';

export interface LabelItem {
  supplement: Supplement;
  /** The words on the label that led here. */
  text: string;
  /** Per day, or null when the label gives no usable amount. */
  mg: number | null;
  /** Listed inside a blend, so its own amount is hidden. */
  hidden: boolean;
  status: LabelStatus;
  /** Form and dose are judged apart. Both are missing for products to avoid whatever the form or dose. */
  form?: Grade<FormVerdict>;
  dose?: Grade<DoseVerdict>;
  /** What the product is worth taking for, or why to avoid it. */
  reasons: string[];
  /** The label's layout was lost, so the amount was found by its place in the list or by its % daily value. */
  matched?: Match;
  /** The form to look for instead, when the form is the problem. */
  better?: string;
  /** For folate and B12 only: is the form on the label methylated? */
  methyl?: { state: 'yes' | 'no' | 'mixed' | 'unstated'; written: string };
}
export interface LabelReport {
  items: LabelItem[];
  blends: string[];
  flags: { name: string; level: 'avoid' | 'note'; why: string; url: string }[];
  alerts: StackAlert[];
  unknown: string[];
  /** The names and the amounts were pasted as separate columns that do not line up. */
  loose: boolean;
}

/** Lower case, no accents or punctuation, and "vitamin B-6" the same as "vitamin b6". */
export const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/β/g, 'beta')
    .replace(/α/g, 'alpha')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f'’`´®™]/g, '')
    .replace(/[^a-z0-9%.]+/g, ' ')
    .replace(/\.(?!\d)/g, ' ')
    .replace(/\bvitamin b[il](\d?)\b/g, 'vitamin b1$1')
    // "Vitamin B 6" is one name, but in "vitamin D 25 mcg" the number is the amount.
    .replace(/\b(b (?:1[0-2]|[1-9])|d [23]|k [127]|mk \d+|coq 10|p5 5)\b(?! ?(?:mg|mcg|meg|g|iu|ug|%|\.))/g, (m) => m.replace(' ', ''))
    .replace(/\bp5 p\b/g, 'p5p')
    .replace(/\s+/g, ' ')
    .trim();

const TERMS: { term: string; id: string; weight: number }[] = (() => {
  const ignored = new Set(IGNORED_TERMS);
  const found = new Map<string, { term: string; id: string; weight: number }>();
  const add = (raw: string, id: string, weight: number) => {
    const term = normalize(raw);
    if (term.length < 3 && weight < 3) return;
    if (weight < 3 && ignored.has(term)) return;
    if ((found.get(term)?.weight ?? 0) < weight) found.set(term, { term, id, weight });
  };
  for (const s of SUPPLEMENTS) {
    for (const t of EXTRA_TERMS[s.id] ?? []) add(t, s.id, 3);
    add(s.name.replace(/\(.*?\)/g, ' '), s.id, 2);
    for (const t of s.aliases) add(t, s.id, 1);
  }
  return [...found.values()].sort((a, b) => b.term.length - a.term.length || b.weight - a.weight);
})();

const find = (text: string) => {
  const words = ` ${normalize(text)} `;
  return TERMS.find(({ term }) => words.includes(` ${term} `));
};

/** One wrong letter, for hand-typed lists. Two would turn threonine into theanine. */
function findMisspelled(text: string) {
  const word = normalize(text.replace(AMOUNT_G, ' ').replace(/\(.*?\)/g, ' '));
  if (word.length < 6 || word.split(' ').length > 3) return undefined;
  return TERMS.find(({ term }) => term.length >= 6 && term[0] === word[0] && Math.abs(term.length - word.length) <= 1 && distance(term, word) <= 1);
}
function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

const UNIT = String.raw`(mg|mcg|meg|µg|μg|ug|grams?|g|iu|i\.u\.|billion(?:\s*cfu)?|cfu|ml|fu)(?![a-z])`;
const AMOUNT = String.raw`(?<![\d.])(\d+(?:\.\d+)?|\.\d+)\s*${UNIT}`;
const AMOUNT_G = new RegExp(AMOUNT, 'gi');
const HAS_AMOUNT = new RegExp(AMOUNT, 'i');
const AFTER = String.raw`(?:\s*(?:RAE|DFE|NE|AT)\b)?(?:\s*\([^()]*\))?(?:\s*(?:<\s*)?\d+(?:\.\d+)?\s*%(?:\s*(?:DV|NRV|RI|RDA)\b)?)?[\s*†‡]*`;
const ONLY_AMOUNT = new RegExp(String.raw`^(?:${AMOUNT}|[\s()<*†‡+~%.\d-]|RAE\b|DFE\b|NE\b|DV\b|NRV\b|RI\b|RDA\b|(?:mg|mcg|µg|μg|g|IU)\b|daily value\b)+$`, 'i');

/** Cut at commas, semicolons and bullets, but not inside brackets. */
function splitTop(line: string): string[] {
  const out = [''];
  let depth = 0;
  for (const c of line) {
    if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth = Math.max(0, depth - 1);
    if (depth === 0 && /[,;•|]/.test(c)) out.push('');
    else out[out.length - 1] += c;
  }
  return out;
}

/** A pasted table often arrives as one long line: "Vitamin C 90 mg 100% Zinc 11 mg 100%". */
function splitRun(chunk: string): string[] {
  const masked = chunk.replace(/\([^()]*\)/g, (m) => ' '.repeat(m.length));
  const amounts = [...masked.matchAll(AMOUNT_G)];
  if (amounts.length < 2) return [chunk];
  if (/^\s*[\d.]/.test(chunk)) {
    return amounts.map((m, i) => chunk.slice(i === 0 ? 0 : m.index, amounts[i + 1]?.index));
  }
  const parts: string[] = [];
  let start = 0;
  for (const m of amounts.slice(0, -1)) {
    const end = m.index + new RegExp('^' + AMOUNT + AFTER, 'i').exec(chunk.slice(m.index))![0].length;
    if (/^[a-z(]/i.test(chunk.slice(end)) && !/^(of|per|from|elemental|as|with|standardi[sz]ed|providing|yielding|total|each|daily|a day)\b/i.test(chunk.slice(end))) {
      parts.push(chunk.slice(start, end));
      start = end;
    }
  }
  return [...parts, chunk.slice(start)];
}

interface Row {
  text: string;
  hidden: boolean;
  matched?: Match;
}

/** The words outside brackets. */
const outside = (s: string) => s.replace(/\([^()]*\)?/g, ' ');

/** Label text in one shape: round brackets, no digit commas, and each section on its own line. */
const tidy = (input: string) =>
  input
    .replace(/\r/g, '')
    .replace(/[\t\u00a0]/g, ' ')
    .replace(/[[{]/g, '(')
    .replace(/[\]}]/g, ')')
    .replace(/(\d),(?=\d{3}(?!\d))/g, '$1')
    // Text read from a photo: "70 rcg" is mcg, "50 rg" is mg, and "las citrate" is "(as citrate".
    .replace(/(\d\s*)(?:rcg|mog|mcq|rncg|incg|nicg)\b/gi, '$1mcg')
    .replace(/(\d\s*)(?:rg|rng|mq)\b/gi, '$1mg')
    .replace(/ las (?=[a-z])/g, ' (as ')
    .replace(/\bcoenzyme ?[qo0]\w{0,3}(?!\w)/gi, 'Coenzyme Q10')
    .replace(/(\d),(?=\d{1,2}\s*(?:mg|mcg|µg|μg|g)\b)/g, '$1.')
    .replace(/(mcg|mg|µg|μg)(?=(?:RAE|DFE|NE|AT)\b)/g, '$1 ')
    .replace(/(?:supplement|nutrition) facts|amount per (?:\w+ )?(?:serving|tablet|capsule|softgel|gummy)s?|(?<!\d\s?)% ?(?:daily value|DV)\b/gi, '\n$&\n')
    .replace(/((?:other|inactive|non-?medicinal|active)\s+)?ingredients?\s*:/gi, '\n$&')
    .replace(/\bcontains? (?:less than )?\d+ ?% ?(?:or less )?(?:of )?(?:the following|each)?\s*:?/gi, '\n')
    .replace(/\b(?:directions|suggested use|warnings?|allergen(?: information)?|storage)\s*:/gi, '\n$&');

const SKIP = /^\W*(directions|suggested use|recommended use|warnings?\b|caution|allergens?|contains?:?\s+(milk|soy|fish|egg|wheat|nuts|tree)|storage|store in|keep out|manufactured|distributed|made for|disclaimer|this product|this statement|these statements|consult|do not (use|exceed)|free of|no artificial)/i;
const OTHER = /^\W*(other|inactive|non-?medicinal)\s+ingredients?\s*:?/i;
const PANEL = /^\W*((supplement|nutrition) facts|amount per|ingredients?\s*:|active ingredients?|vitamins? (and|&) minerals?\s*:)/i;
const HEADING = /^\W*(active ingredients?|ingredients?|vitamins?( (and|&) minerals?)?|minerals?|vitamin\/mineral (blend|premix)|less than \d+ ?% of)\s*:/i;

/** Sorts lines into the active part and the "other ingredients", and drops directions and warnings. */
function sections(text: string): { active: string[]; other: string[] } {
  const active: string[] = [];
  const other: string[] = [];
  let into: string[] | null = active;
  for (const raw of text.split('\n')) {
    let line = raw.trim();
    if (!line) continue;
    // The comma marks a list, so that its names do not wait for an amount.
    if (/^\W*ingredients?\s*:\s*\w/i.test(line)) line += ' ,';
    if (SKIP.test(line)) into = null;
    else if (OTHER.test(line)) {
      into = other;
      line = line.replace(OTHER, '').trim();
    } else if (into !== active && (PANEL.test(line) || (HAS_AMOUNT.test(line) && splitTop(line).length === 1 && line.length < 90))) into = active;
    if (into && line) into.push(line.replace(HEADING, '').trim());
  }
  return { active: active.filter(Boolean), other };
}

const BLEND = /\b(blend|complex|matrix|proprietary|premix)\b/i;

interface Name {
  text: string;
  /** Line number, to measure how far an amount is from a name. */
  at: number;
  id?: string;
  amount?: string;
  matched?: Match;
}
interface Amount {
  text: string;
  at: number;
  mg: number | null;
  percents: number[];
  /** The line just above, when this is the only amount there. */
  above?: Name;
  used?: boolean;
}

const count = (s: string, c: string) => s.split(c).length - 1;
const closed = (s: string) => s + ')'.repeat(Math.max(0, count(s, '(') - count(s, ')')));
const PERCENT = /(\d+(?:\.\d+)?)\s*%/g;

/** Every amount on a line. "50 mcg (2000 IU)" is one amount, written twice. */
function amountsOn(line: string, at: number): Amount[] {
  const found = [...line.replace(/\([^()]*\)?/g, (m) => ' '.repeat(m.length)).matchAll(AMOUNT_G)];
  const starts = found.filter((m, i) => i === 0 || !/^i/i.test(m[2]));
  return starts.map((m, i) => {
    const part = line.slice(m.index, starts[i + 1]?.index);
    const grams = { mg: 1, g: 1000 }[m[2].toLowerCase()] ?? (/^(mcg|meg|µg|μg|ug)$/i.test(m[2]) ? 0.001 : null);
    return {
      text: closed(part.replace(PERCENT, ' ').trim()),
      at,
      mg: grams && Number(m[1]) * grams,
      percents: [...part.matchAll(PERCENT)].map((p) => Number(p[1])),
    };
  });
}

/** Does this amount, at the percentage printed next to it, equal the official daily value of the nutrient? */
function percentFits(amount: Amount, id: string | undefined): boolean {
  const dv = id && DAILY_VALUE[id];
  const { mg, percents, text } = amount;
  // "50 mcg (2000 IU)" can only be vitamin D, because one IU weighs something different for each vitamin.
  const iu = /(\d+)\s*i\.?u\b/i.exec(text);
  if (id && mg && iu) return Math.abs((Number(iu[1]) * (iuInMg(id, '') ?? 0)) / mg - 1) < 0.03;
  if (!dv || !mg || percents.length > 2) return false;
  return percents.some((p) => p >= 5 && Math.abs(mg / (p / 100) / dv - 1) <= 0.01 + 0.6 / p);
}

/**
 * Puts each amount back on the line of its name. Tables get copied by row, by column, or (from a photo)
 * with names and amounts shuffled together. Amounts are matched first by their % daily value, then in order.
 * When names and amounts do not add up, the doubtful ones are left out instead of guessed.
 */
function joinLines(input: string[]): { lines: { text: string; matched?: Match }[]; loose: boolean } {
  const names: Name[] = [];
  const amounts: Amount[] = [];
  /** Names that should have an amount somewhere. */
  let waiting: Name[] = [];
  let inBlend = false;
  let lastWasAmount = false;

  input.forEach((line, at) => {
    const last = names.at(-1);
    if (ONLY_AMOUNT.test(line)) {
      const here = amountsOn(line, at);
      if (here.length === 0) amounts.at(-1)?.percents.push(...[...line.matchAll(PERCENT)].map((p) => Number(p[1])));
      else {
        if (inBlend && last && last.id && !waiting.includes(last)) waiting.push(last);
        if (!lastWasAmount && last && !last.amount && here.length === 1) here[0].above = last;
        amounts.push(...here);
        inBlend = Boolean(last && BLEND.test(last.text) && here[0].above);
      }
      lastWasAmount = true;
      return;
    }
    // "167% (400 mcg L-5-MTHF" and "43% riboflavin 5' phosphate)" carry on from the line before.
    const percent = /^[\s(]*(\d+(?:\.\d+)?)\s*%\s*/.exec(line);
    if (percent && last) {
      amounts.at(-1)?.percents.push(Number(percent[1]));
      line = line.slice(percent[0].length);
    }
    const about = find(line)?.id;
    if (percent && last && (!about || about === last.id)) {
      last.text += ` ${count(line, ')') > count(line, '(') || /^(\(|and\b)/.test(line) ? line : `(${line}`}`;
      return;
    }
    const closes = last && count(last.text, '(') > count(last.text, ')') && count(line, ')') > count(line, '(');
    const otherThing = percent && about !== last?.id;
    if (last && !otherThing && (closes || /^(\(|as\s|from\s)/i.test(line))) {
      last.text += ` ${line}`;
      return;
    }
    const id = find(outside(line))?.id ?? find(line)?.id;
    // "Vitamin C", then "Ascorbic acid" on the next line: one ingredient. Lutein and zeaxanthin are two.
    if (!lastWasAmount && last && id && last.id === id && FORM_RULES[id] && id !== 'omega-3' && !HAS_AMOUNT.test(last.text + line)) {
      last.text += ` (${line})`;
      return;
    }
    const name: Name = { text: line, at, id };
    names.push(name);
    const isList = splitTop(line).length > 1;
    if (HAS_AMOUNT.test(line)) inBlend = BLEND.test(line);
    else if (id && !isList && !inBlend && !NOT_INGREDIENTS.test(line)) waiting.push(name);
    lastWasAmount = false;
  });

  // "Alfalfa / 50 mg" and "Total sugars / 3 g": the amount goes with the line above, which is not in the shop.
  // That only holds while no earlier name is still waiting for its amount.
  let open = 0;
  for (const amount of amounts) {
    open = waiting.filter((n) => n.at < amount.at).length - amounts.filter((a) => a.at < amount.at && !a.used).length;
    const above = amount.above;
    if (above && !waiting.includes(above) && !(open > 0) && !/serving|amount|value|facts/i.test(above.text)) {
      above.amount = amount.text;
      amount.used = true;
    }
  }

  const free = amounts.filter((a) => !a.used);
  const give = (name: Name, amount: Amount, matched?: Match) => {
    name.amount = amount.text;
    name.matched = matched;
    amount.used = true;
    waiting = waiting.filter((n) => n !== name);
  };
  const byRow = free.length === waiting.length && free.every((a, i) => a.above === waiting[i]);
  if (byRow) free.forEach((a, i) => give(waiting[0] ?? names[i], a));
  else {
    const balanced = free.length === waiting.length;
    for (const a of free) {
      const fits = waiting.filter((n) => percentFits(a, n.id) && n.at > a.at - 12 && n.at < a.at + 6);
      fits.sort((x, y) => Math.abs(x.at - a.at) - Math.abs(y.at - a.at));
      if (fits[0]) give(fits[0], a, 'percent');
    }
    if (balanced) for (const a of free.filter((x) => !x.used)) give(waiting[0], a, 'order');
  }

  const spare = names.filter((n) => n.id).length > 0 && amounts.some((a) => !a.used);
  return {
    lines: names.map(({ text, amount, matched }) => ({ text: amount ? `${closed(text)} ${amount}` : text, matched })),
    loose: amounts.length > 0 && (waiting.length > 0 || spare),
  };
}

/** "Focus blend 500 mg (caffeine, guarana)" becomes "Focus blend 500 mg: caffeine, guarana". Then nested brackets are flattened. */
function unwrap(line: string): string {
  const start = line.indexOf('(');
  if (start > 0 && BLEND.test(line.slice(0, start)) && !line.slice(0, start).includes(':')) {
    let depth = 0;
    for (let i = start; i < line.length; i++) {
      if (line[i] === '(') depth++;
      if (line[i] === ')' && --depth === 0) {
        const inside = line.slice(start + 1, i);
        if (splitTop(inside).length > 1) line = `${line.slice(0, start)}: ${inside}${line.slice(i + 1)}`;
        break;
      }
    }
  }
  let depth = 0;
  return [...line]
    .map((c) => {
      if (c === '(') return ++depth > 1 ? ' ' : c;
      if (c === ')') return depth-- > 1 ? ' ' : c;
      return c;
    })
    .join('');
}

function toRows(lines: { text: string; matched?: Match }[]): { rows: Row[]; blends: string[] } {
  const rows: Row[] = [];
  const blends: string[] = [];
  for (const { text, matched } of lines) {
    const line = unwrap(text);
    let hidden = false;
    for (let chunk of splitTop(line).flatMap(splitRun)) {
      const head = /^([^:]*):(.*)$/.exec(chunk);
      if (head && BLEND.test(head[1])) {
        // A "vitamin blend" with no weight is only a heading. A weight with no split hides the doses.
        if (HAS_AMOUNT.test(head[1]) || !/vitamin|mineral/i.test(head[1])) {
          blends.push(head[1].trim());
          hidden = true;
        }
        chunk = head[2];
      }
      chunk = chunk.replace(/^[\s*†‡•·–-]+|[\s*†‡.:]+$/g, '').replace(/^and\s+/i, '');
      if (!/[a-z]{2}/i.test(chunk) || NOT_INGREDIENTS.test(chunk)) continue;
      if (!hidden && /\b(proprietary|blend|matrix)\b/i.test(chunk) && !find(chunk)) {
        blends.push(chunk);
        continue;
      }
      const pair = chunk.split(/\s+(?:and|&|\+|plus)\s+/i);
      const ids = pair.map((p) => find(p)?.id);
      const parts = pair.length > 1 && !chunk.includes('(') && ids.every(Boolean) && new Set(ids).size > 1 ? pair : [chunk];
      for (const part of parts) rows.push({ text: part.replace(/\s+/g, ' ').trim(), hidden: hidden && !HAS_AMOUNT.test(part), matched });
    }
  }
  return { rows, blends };
}

export function readLabel(input: string) {
  const { active, other } = sections(tidy(input));
  const { lines, loose } = joinLines(active);
  return { ...toRows(lines), other: toRows(other.map((text) => ({ text }))).rows, loose };
}

/** What one IU weighs, in mg. */
function iuInMg(id: string, text: string): number | null {
  if (id === 'vitamin-d3') return 0.000025;
  if (id === 'vitamin-a') return 0.0003;
  if (id === 'vitamin-e') return /\bdl|synthetic|all.?rac/i.test(text) ? 0.45 : 0.67;
  return null;
}

function readAmount(text: string, id: string): number | null {
  const toMg = (m: RegExpMatchArray): number | null => {
    const n = Number(m[1]);
    const unit = m[2].toLowerCase();
    if (unit === 'mg') return n;
    if (/^g/.test(unit)) return n * 1000;
    if (/^(mcg|meg|µg|μg|ug)$/.test(unit)) return n / 1000;
    if (/^i/.test(unit)) {
      const per = iuInMg(id, text);
      return per && n * per;
    }
    return null;
  };
  const first = (t: string) => {
    for (const m of t.matchAll(AMOUNT_G)) {
      const mg = toMg(m);
      if (mg !== null) return mg;
    }
    return null;
  };
  const near = (word: string) =>
    new RegExp(`${AMOUNT}\\s*(?:of\\s+)?${word}`, 'i').exec(text) ?? new RegExp(`${word}[^\\d]{0,20}${AMOUNT}`, 'i').exec(text);
  if (id === 'vitamin-b9') {
    const folic = /folic/i.test(text) && near('folic acid');
    if (folic) return toMg(folic);
    // "667 mcg DFE (400 mcg L-5-MTHF)" gives the real weight too. Use it.
    const plain = /dfe/i.test(text) && [...text.matchAll(new RegExp(`${AMOUNT}(?!\\s*DFE)`, 'gi'))][0];
    if (plain) return toMg(plain);
    const total = first(text);
    // Labels list folate as "DFE". 1 mcg of folic acid counts as 1.7 mcg DFE.
    return total && /dfe/i.test(text) ? total / 1.7 : total;
  }
  const elemental = MINERALS.includes(id) && /elemental/i.test(text) && near('elemental');
  if (elemental) return toMg(elemental);
  return first(outside(text)) ?? first(text);
}

export function formatMg(mg: number): string {
  const [n, unit] = mg >= 1000 ? [mg / 1000, 'g'] : mg >= 1 ? [mg, 'mg'] : [mg * 1000, 'mcg'];
  return `${Number(n.toFixed(n < 100 ? 1 : 0)).toLocaleString('en-US')} ${unit}`;
}

const isWeak = (f: Supplement['best_forms'][number]) => f.rating === 'Avoid / Low-Bioavailability';
const VERDICT_OF: Record<Supplement['best_forms'][number]['rating'], FormVerdict> = {
  'Top-Tier': 'best',
  Good: 'good',
  Situational: 'sometimes',
  'Avoid / Low-Bioavailability': 'weak',
};
const FORM_ORDER: FormVerdict[] = ['weak', 'sometimes', 'good', 'best'];
const plainRank = (s: Supplement, rank: number) => s.best_forms.find((f) => f.rank === rank)!;

function judgeForm(s: Supplement, text: string): Grade<FormVerdict> {
  let words = normalize(text);
  const found: { written: string; form: Supplement['best_forms'][number] }[] = [];
  for (const [pattern, rank] of FORM_RULES[s.id] ?? []) {
    words = words.replace(pattern, (m) => {
      found.push({ written: m, form: plainRank(s, rank) });
      return ' ';
    });
  }
  if (found.length === 0) {
    const stated = /\((?:as|from)\s+([^()]{4,80})/i.exec(text)?.[1].replace(/\d[\d.]*\s*(?:mg|mcg)\b.*/i, '').trim();
    if (FORM_RULES[s.id] && stated) return { verdict: 'unranked', text: `We have no ranking for “${stated}”. Best: ${s.best_forms[0].form}.` };
    const weak = s.best_forms.filter(isWeak)[0];
    const start = FORM_RULES[s.id] ? 'The label does not say which form.' : 'We could not grade the form from these words.';
    return { verdict: 'unstated', text: `${start} Best: ${s.best_forms[0].form}.${weak ? ` Weakest: ${weak.form}.` : ''}` };
  }
  found.sort((a, b) => FORM_ORDER.indexOf(VERDICT_OF[a.form.rating]) - FORM_ORDER.indexOf(VERDICT_OF[b.form.rating]));
  const verdict = VERDICT_OF[found[0].form.rating];
  const name = (w: string) => w[0].toUpperCase() + w.slice(1);
  return { verdict, text: found.map(({ written, form }) => `${name(written)}: ${form.why}`).join(' ') };
}

function judgeDose(s: Supplement, mg: number, text: string, unclearWeight: boolean): Grade<DoseVerdict> {
  const day = `${formatMg(mg)} a day`;
  const limit = LIMITS[s.id];
  if (limit && !limit.unless?.test(normalize(text))) {
    if (mg > limit.high.mg * 1.001) {
      const line = `${day} is over the ${limit.high.who} limit of ${formatMg(limit.high.mg)}.`;
      if (unclearWeight) return { verdict: 'high', text: `${line} It may be the weight of the whole compound, though. Look for the "elemental" amount.` };
      if (limit.soft) return { verdict: 'high', text: line };
      return { verdict: 'over', text: `${line} Only go higher if a doctor tells you to.` };
    }
    if (limit.low && mg > limit.low.mg * 1.001) {
      return {
        verdict: 'high',
        text: `${day} is over the ${limit.low.who} limit of ${formatMg(limit.low.mg)}, but under the ${limit.high.who} limit of ${formatMg(limit.high.mg)}.`,
      };
    }
  }
  const ranked = DOSE_RANKS[s.id];
  if (ranked && mg >= ranked.from) return { verdict: 'high', text: `${day} is a high dose. ${plainRank(s, ranked.rank).why}` };

  const studied = STUDIED_MG[s.id];
  if (studied) {
    const [low, high] = studied;
    const range = low === high ? formatMg(low) : `${formatMg(low)} to ${formatMg(high)}`;
    if (mg < low * 0.75) return { verdict: 'low', text: `${day} is too little. Studies used ${range}.` };
    if (mg > high * 1.5) return { verdict: 'high', text: `${day} is more than studies used (${range}).` };
    return { verdict: 'good', text: `${day} is in the studied range (${range}).` };
  }
  const need = DAILY_NEED[s.id];
  if (need) {
    const [low, fine] = need;
    const share = mg / low;
    const covers = `${day} is about ${share < 10 ? `${Math.round(share * 100)}% of` : `${Math.round(share)} times`} a normal daily need (${formatMg(low)}).`;
    if (share < 0.25) return { verdict: 'small', text: `${covers} It is only a top-up, so food must supply the rest.` };
    if (mg > fine * 1.001) return { verdict: 'extra', text: `${covers} That is far more than you need, with no proven gain from the extra.` };
    return { verdict: 'good', text: covers };
  }
  return { verdict: 'compare', text: `The label gives ${day}. Compare it with: ${s.typical_dosage.range}` };
}

/** Labels often hide the form of folate and B12, and the usual cheap kind is not methylated. */
function judgeMethyl(s: Supplement, text: string): LabelItem['methyl'] {
  const rule = METHYL[s.id];
  if (!rule) return undefined;
  // Taken out first, because "methyltetrahydrofolic acid" also contains "folic acid".
  const yes = rule.is.exec(normalize(text));
  const no = rule.isNot.exec(normalize(text).replace(new RegExp(rule.is, 'g'), '#'));
  const state = yes && no ? 'mixed' : yes ? 'yes' : no ? 'no' : 'unstated';
  return { state, written: (no ?? yes)?.[0] ?? '' };
}

/** "Chromium 200 mg" is over 100 times the limit, while 200 mcg is a common dose: the "c" was lost. */
function isUnitSlip(id: string, mg: number): boolean {
  const limit = LIMITS[id]?.high.mg;
  const need = DAILY_NEED[id]?.[0];
  return Boolean(limit && need && mg > limit * 100 && mg / 1000 <= limit && mg / 1000 >= need / 4);
}

function judge(s: Supplement, rows: Row[], extra: Row[], servings: number): LabelItem {
  const text = rows.map((r) => r.text).join('; ');
  /** Everything that may name the form, including the "other ingredients". */
  const formText = [...rows, ...extra].map((r) => r.text).join('; ');
  // For fish oil, only the EPA and DHA count toward the studied dose.
  const counted = s.id === 'omega-3' ? rows.filter((r) => /\b(epa|dha|eicosa\w+|docosa\w+)\b/i.test(r.text)) : rows;
  const amounts = counted.map((r) => readAmount(r.text, s.id)).filter((x) => x !== null);
  const written = amounts.length ? amounts.reduce((a, b) => a + b, 0) * servings : null;
  const slip = written !== null && isUnitSlip(s.id, written);
  const mg = slip ? written / 1000 : written;
  const hidden = mg === null && rows.some((r) => r.hidden);
  const matched = rows.find((r) => r.matched === 'order')?.matched ?? rows.find((r) => r.matched)?.matched;
  const base = { supplement: s, text: formText, mg, hidden, matched };

  if (AVOID_IDS.includes(s.id)) {
    return { ...base, status: 'avoid', reasons: [s.mechanism_of_action.plain_english, `Dose: ${s.typical_dosage.range}`] };
  }

  const form = judgeForm(s, formText);
  // "Magnesium (as citrate) 200 mg" is the mineral alone. "Magnesium citrate 1,000 mg" may be the whole compound.
  const nameHasForm = MINERALS.includes(s.id) && rows.some((r) => (FORM_RULES[s.id] ?? []).some(([p]) => p.test(normalize(outside(r.text)))));
  let dose: Grade<DoseVerdict>;
  if (mg !== null) dose = judgeDose(s, mg, formText, nameHasForm && !/elemental/i.test(text));
  else if (hidden) dose = { verdict: 'hidden', text: 'It is hidden in a blend, so you cannot tell whether it is enough or too much.' };
  else if (s.id === 'omega-3' && HAS_AMOUNT.test(text)) {
    dose = { verdict: 'hidden', text: 'The label does not give EPA and DHA amounts. Those matter more than the weight of the oil.' };
  } else dose = { verdict: 'missing', text: `Not in what you pasted. Aim for: ${s.typical_dosage.range}` };

  if (slip) {
    dose.text = `The text says ${formatMg(written)}, over 100 times the safe limit. We assumed it means ${formatMg(mg!)}, so check the bottle. ${dose.text}`;
  }

  const best = s.proven_uses[0]?.use;
  const vitamin = s.categories[0] === 'vitamins';
  const littleProof = !best || (s.evidence_tier.startsWith('Tier C') && !vitamin);
  let reason = `Best supported for: ${best}.`;
  if (!best) reason = 'No benefit holds up in human studies so far.';
  else if (littleProof) reason = `Little proof. Best case so far: ${best}.`;
  else if (s.evidence_tier.startsWith('Tier C')) reason = 'Your body needs it, but there is little proof that extra helps if you already get enough.';

  // An unnamed vitamin or mineral form only needs checking where a weak form is on the market.
  const mayBeWeak = vitamin && (FORM_RULES[s.id] ?? []).some(([, rank]) => isWeak(plainRank(s, rank)));
  const status: LabelStatus =
    dose.verdict === 'over' ? 'avoid'
    : form.verdict === 'weak' || ['low', 'high', 'hidden'].includes(dose.verdict) ? 'better'
    : form.verdict === 'unstated' && mayBeWeak ? 'check'
    : littleProof ? 'weak'
    : 'good';

  return {
    ...base,
    status,
    form,
    dose,
    reasons: [reason],
    better: form.verdict === 'weak' ? s.best_forms[0].form : undefined,
    methyl: judgeMethyl(s, formText),
  };
}

const byId = new Map(SUPPLEMENTS.map((s) => [s.id, s]));

function match(row: Row): Supplement | 'filler' | undefined {
  // The name comes before the brackets: "Iodine (as potassium iodide)" is iodine.
  const plain = outside(row.text);
  const filler = FILLERS.test(plain) || /preserv/i.test(row.text);
  // An amount means it may be the active ingredient after all, such as maltodextrin. Stearates never are.
  if (/stearate/i.test(plain) || (filler && !HAS_AMOUNT.test(row.text))) return 'filler';
  const hit = find(plain) ?? find(row.text) ?? (filler ? undefined : findMisspelled(row.text));
  return hit ? byId.get(hit.id)! : filler ? 'filler' : undefined;
}

export function checkLabel(input: string, servings = 1): LabelReport {
  const { rows, blends, other, loose } = readLabel(input);
  const groups = new Map<Supplement, Row[]>();
  const unknown: string[] = [];

  for (const row of rows) {
    if (RED_FLAGS.some((f) => f.match.test(normalize(row.text)))) continue;
    const s = match(row);
    if (typeof s === 'object') groups.set(s, [...(groups.get(s) ?? []), row]);
    else if (s === undefined && row.text.length <= 90) unknown.push(row.text);
  }
  // Some labels name the form only under "other ingredients": magnesium in the panel, magnesium oxide below it.
  const extra = new Map<Supplement, Row[]>();
  for (const row of other) {
    const s = match(row);
    if (typeof s === 'object' && groups.has(s) && judgeForm(s, groups.get(s)!.map((r) => r.text).join('; ')).verdict === 'unstated') {
      extra.set(s, [...(extra.get(s) ?? []), row]);
    }
  }

  const everything = normalize(input);
  const items = [...groups].map(([s, r]) => judge(s, r, extra.get(s) ?? [], servings));
  items.sort((a, b) => LABEL_STATUSES.indexOf(a.status) - LABEL_STATUSES.indexOf(b.status));
  return {
    items,
    blends,
    flags: RED_FLAGS.filter((f) => f.match.test(everything)).map(({ name, level, why, url }) => ({ name, level, why, url })),
    alerts: analyzeStack(items.map((i) => i.supplement)).alerts,
    unknown: [...new Set(unknown)],
    loose,
  };
}
