import { SUPPLEMENTS } from '../data';
import {
  AVOID_IDS, DOSE_RANKS, EXTRA_TERMS, FILLERS, FORM_MATTERS, FORM_RULES, IGNORED_TERMS, LIMITS, MINERALS, NOT_INGREDIENTS,
  RED_FLAGS, STUDIED_MG,
} from '../data/label_rules';
import type { Supplement } from '../schema/supplement';
import { analyzeStack, type StackAlert } from './stack';

export const LABEL_STATUSES = ['avoid', 'better', 'weak', 'good'] as const;
export type LabelStatus = (typeof LABEL_STATUSES)[number];

export interface LabelItem {
  supplement: Supplement;
  /** The words on the label that led here. */
  text: string;
  /** Per day, or null when the label gives no usable amount. */
  mg: number | null;
  /** Listed inside a blend, so its own amount is hidden. */
  hidden: boolean;
  status: LabelStatus;
  reasons: string[];
  /** The form to look for instead, when the form is the problem. */
  better?: string;
}
export interface LabelReport {
  items: LabelItem[];
  blends: string[];
  flags: { name: string; level: 'avoid' | 'note'; why: string; url: string }[];
  alerts: StackAlert[];
  unknown: string[];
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
    .replace(/\b(b|d|k|mk|coq|p5) (\d+)\b/g, (_, a: string, b: string) => a + b)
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

const find = (text: string) => TERMS.find(({ term }) => ` ${normalize(text)} `.includes(` ${term} `));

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

const UNIT = String.raw`(mg|mcg|µg|μg|ug|grams?|g|iu|i\.u\.|billion(?:\s*cfu)?|cfu|ml|fu)(?![a-z])`;
const AMOUNT = String.raw`(?<![\d.])(\d+(?:\.\d+)?|\.\d+)\s*${UNIT}`;
const AMOUNT_G = new RegExp(AMOUNT, 'gi');
const HAS_AMOUNT = new RegExp(AMOUNT, 'i');
const AFTER = String.raw`(?:\s*(?:RAE|DFE|NE|AT)\b)?(?:\s*\([^()]*\))?(?:\s*(?:<\s*)?\d+(?:\.\d+)?\s*%(?:\s*DV)?)?[\s*†‡]*`;
const ONLY_AMOUNT = new RegExp(String.raw`^(?:${AMOUNT}|[\s()<*†‡+~%.\d-]|RAE\b|DFE\b|NE\b|DV\b|daily value\b)+$`, 'i');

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
  const outside = chunk.replace(/\([^()]*\)/g, (m) => ' '.repeat(m.length));
  const amounts = [...outside.matchAll(AMOUNT_G)];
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
}

export function readLabel(input: string): { rows: Row[]; blends: string[]; other: string } {
  const text = input.replace(/\r/g, '').replace(/[\t\u00a0]/g, ' ').replace(/(\d),(?=\d{3}\b)/g, '$1');
  const [active, ...rest] = text.split(/\b(?:other|inactive|non-?medicinal)\s+ingredients?\s*:?/i);

  const lines: string[] = [];
  for (const line of active.split('\n').map((l) => l.trim())) {
    if (!line) continue;
    const last = lines[lines.length - 1];
    const open = last !== undefined && last.lastIndexOf('(') > last.lastIndexOf(')') && line.includes(')');
    if (last !== undefined && (open || line.startsWith('(') || ONLY_AMOUNT.test(line))) lines[lines.length - 1] += ` ${line}`;
    else lines.push(line);
  }

  const rows: Row[] = [];
  const blends: string[] = [];
  for (const raw of lines) {
    // "Focus blend 500 mg (caffeine, guarana)" becomes "Focus blend 500 mg: caffeine, guarana".
    const line = raw.replace(/((?:blend|complex|matrix|proprietary)[^(:]*)\(([^()]*,[^()]*)\)/i, '$1: $2').replace(/^\s*(?:active\s+)?ingredients?\s*:/i, '');
    let hidden = false;
    for (let chunk of splitTop(line).flatMap(splitRun)) {
      const head = /^([^:]*\b(?:blend|complex|matrix|proprietary)\b[^:]*):(.*)$/i.exec(chunk);
      if (head) {
        blends.push(head[1].trim());
        hidden = true;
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
      for (const part of parts) rows.push({ text: part.replace(/\s+/g, ' ').trim(), hidden: hidden && !HAS_AMOUNT.test(part) });
    }
  }
  return { rows, blends, other: rest.join(' ') };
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
    if (/^(mcg|µg|μg|ug)$/.test(unit)) return n / 1000;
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
    const total = first(text);
    // Labels list folate as "DFE". 1 mcg of folic acid counts as 1.7 mcg DFE.
    return total && /dfe/i.test(text) ? total / 1.7 : total;
  }
  const elemental = MINERALS.includes(id) && /elemental/i.test(text) && near('elemental');
  if (elemental) return toMg(elemental);
  return first(text.replace(/\([^()]*\)/g, ' ')) ?? first(text);
}

export function formatMg(mg: number): string {
  const [n, unit] = mg >= 1000 ? [mg / 1000, 'g'] : mg >= 1 ? [mg, 'mg'] : [mg * 1000, 'mcg'];
  return `${Number(n.toFixed(n < 10 ? 1 : 0)).toLocaleString('en-US')} ${unit}`;
}

function judge(s: Supplement, rows: Row[], servings: number): LabelItem {
  const text = rows.map((r) => r.text).join('; ');
  // For fish oil, only the EPA and DHA count toward the studied dose.
  const counted = s.id === 'omega-3' ? rows.filter((r) => /\b(epa|dha|eicosa\w+|docosa\w+)\b/i.test(r.text)) : rows;
  const amounts = counted.map((r) => readAmount(r.text, s.id)).filter((x) => x !== null);
  const mg = amounts.length ? amounts.reduce((a, b) => a + b, 0) * servings : null;
  const hidden = mg === null && rows.some((r) => r.hidden);

  let status: LabelStatus = 'good';
  let better: string | undefined;
  const reasons: string[] = [];
  const say = (level: LabelStatus, reason: string) => {
    if (LABEL_STATUSES.indexOf(level) < LABEL_STATUSES.indexOf(status)) status = level;
    reasons.push(reason);
  };
  const result = (): LabelItem => ({ supplement: s, text, mg, hidden, status, reasons, better });

  if (AVOID_IDS.includes(s.id)) {
    say('avoid', s.mechanism_of_action.plain_english);
    say('avoid', `Dose: ${s.typical_dosage.range}`);
    return result();
  }

  let words = normalize(text);
  const forms: { rank: number; written: string }[] = [];
  for (const [pattern, rank] of FORM_RULES[s.id] ?? []) {
    words = words.replace(pattern, (m) => {
      forms.push({ rank, written: m });
      return ' ';
    });
  }
  for (const { rank, written } of forms) {
    const form = s.best_forms.find((f) => f.rank === rank)!;
    if (form.rating === 'Avoid / Low-Bioavailability') {
      say('better', `Low-ranked form (${written}). ${form.why}`);
      better = s.best_forms[0].form;
    } else if (form.rating === 'Situational') {
      say('good', `Form (${written}) suits some cases only. ${form.why}`);
    } else {
      say('good', `${form.rating === 'Top-Tier' ? 'Top-tier' : 'Good'} form (${written}).`);
    }
  }
  if (forms.length === 0 && FORM_MATTERS.includes(s.id) && !hidden) {
    say('better', 'The label does not name the form. Cheap forms are common here, so check before you buy.');
    better = s.best_forms[0].form;
  }

  // "Magnesium (as citrate) 200 mg" is the mineral alone. "Magnesium citrate 1,000 mg" may be the whole compound.
  const nameHasForm = MINERALS.includes(s.id) && rows.some((r) => (FORM_RULES[s.id] ?? []).some(([p]) => p.test(normalize(r.text.replace(/\([^()]*\)/g, ' ')))));
  const unclearWeight = nameHasForm && !/elemental/i.test(text);

  if (mg !== null) {
    const limit = LIMITS[s.id];
    const over = limit && !(limit.unless && limit.unless.test(normalize(text)));
    const day = `${formatMg(mg)} a day`;
    if (over && mg > limit.high.mg * 1.001) {
      const line = `${day} is over the ${limit.high.who} limit of ${formatMg(limit.high.mg)}.`;
      if (unclearWeight) say('better', `${line} It may be the weight of the whole compound, though. Look for the "elemental" amount.`);
      else if (limit.soft) say('better', line);
      else say('avoid', `${line} Only go higher if a doctor tells you to.`);
    } else if (over && limit.low && mg > limit.low.mg * 1.001) {
      say('better', `${day} is over the ${limit.low.who} limit of ${formatMg(limit.low.mg)}, but under the ${limit.high.who} limit of ${formatMg(limit.high.mg)}.`);
    } else {
      const ranked = DOSE_RANKS[s.id];
      if (ranked && mg >= ranked.from) say('better', `${day} is a high dose. ${s.best_forms.find((f) => f.rank === ranked.rank)!.why}`);
    }
    const studied = STUDIED_MG[s.id];
    if (studied) {
      const [low, high] = studied;
      const range = low === high ? formatMg(low) : `${formatMg(low)} to ${formatMg(high)}`;
      if (mg < low * 0.75) say('better', `Too little: ${day}, while studies used ${range}.`);
      else if (mg > high * 1.5) say('better', `More than studied: ${day}, while studies used ${range}.`);
      else say('good', `The dose (${day}) is in the studied range.`);
    }
  } else if (hidden) {
    say('better', 'The amount is hidden in a blend, so you cannot tell whether it is enough or too much.');
  } else if (s.id === 'omega-3') {
    say('better', 'The label text does not give EPA and DHA amounts. Those matter more than the weight of the oil.');
  }

  const best = s.proven_uses[0]?.use;
  const lowTier = s.evidence_tier.startsWith('Tier C');
  if (!best) say('weak', 'No benefit holds up in human studies so far.');
  else if (lowTier && s.categories[0] === 'vitamins') reasons.push('Your body needs it, but there is little proof that extra helps if you already get enough.');
  else if (lowTier) say('weak', `Little proof. Best case so far: ${best}.`);
  else reasons.push(`Best supported for: ${best}.`);
  return result();
}

export function checkLabel(input: string, servings = 1): LabelReport {
  const { rows, blends, other } = readLabel(input);
  const groups = new Map<Supplement, Row[]>();
  const unknown: string[] = [];
  const byId = new Map(SUPPLEMENTS.map((s) => [s.id, s]));

  for (const row of rows) {
    const words = normalize(row.text);
    if (RED_FLAGS.some((f) => f.match.test(words))) continue;
    // The name comes before the brackets: "Iodine (as potassium iodide)" is iodine.
    const plain = row.text.replace(/\([^()]*\)?/g, ' ');
    const filler = FILLERS.test(plain);
    // An amount means it may be the active ingredient after all, such as maltodextrin. Stearates never are.
    const hit = /stearate/i.test(plain) || (filler && !HAS_AMOUNT.test(row.text)) ? undefined : (find(plain) ?? find(row.text));
    const match = hit ?? (filler ? undefined : findMisspelled(row.text));
    if (match) {
      const s = byId.get(match.id)!;
      groups.set(s, [...(groups.get(s) ?? []), row]);
    } else if (!filler && row.text.length <= 90) {
      unknown.push(row.text);
    }
  }

  const everything = normalize(input);
  const items = [...groups].map(([s, r]) => judge(s, r, servings));
  items.sort((a, b) => LABEL_STATUSES.indexOf(a.status) - LABEL_STATUSES.indexOf(b.status));
  return {
    items,
    blends,
    flags: RED_FLAGS.filter((f) => f.match.test(everything) || f.match.test(normalize(other))).map(({ name, level, why, url }) => ({ name, level, why, url })),
    alerts: analyzeStack(items.map((i) => i.supplement)).alerts,
    unknown: [...new Set(unknown)],
  };
}
