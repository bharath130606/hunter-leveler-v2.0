import { validDay } from './dates.ts';

export const icons = [
  'code',
  'activity',
  'message',
  'book',
  'guitar',
  'pencil',
  'run',
  'globe',
  'flask',
  'chess',
  'camera',
  'leaf',
  'brain',
  'coffee',
  'star',
  'compass',
] as const;
export type Mark = (typeof icons)[number];
export type Skill = { id: string; name: string; icon: Mark; objective: string; archived: boolean };
export type Challenge = {
  id: string;
  skillId: string;
  prompt: string;
  direction: 'up' | 'down' | 'words';
  unit: string;
};
export type Entry = {
  id: string;
  skillId: string;
  date: string;
  minutes: number;
  note: string;
  next: string;
  breakthrough: boolean;
  challengeId: string | null;
  result: number | null;
};
export const limit = {
  name: 40,
  skill: 70,
  note: 1500,
  next: 240,
  prompt: 160,
  unit: 24,
  skills: 2000,
  entries: 250000,
  bytes: 64 * 1024 * 1024,
};
export const uid = () => crypto.randomUUID() as string;
export const empty = () => ({
  format: 'cairn-practice' as const,
  version: 1 as const,
  name: 'Bharath',
  goal: 0,
  skills: [] as Skill[],
  challenges: [] as Challenge[],
  entries: [] as Entry[],
});
export type Book = ReturnType<typeof empty>;

function requireValue(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}
function fields(obj: unknown, keys: string[]) {
  requireValue(
    obj &&
      typeof obj === 'object' &&
      !Array.isArray(obj) &&
      Object.keys(obj).length === keys.length &&
      keys.every((k) => Object.hasOwn(obj, k)),
    'Missing or unexpected fields in the record.',
  );
}
function checkText(s: unknown, max: number, label: string, required = false) {
  requireValue(
    typeof s === 'string' &&
      s.length <= max &&
      !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(s) &&
      (!required || s.trim()),
    'Check ' + label + ' (up to ' + max + ' characters).',
  );
}
const identity = (name: string) => name.trim().normalize('NFKC').replace(/\s+/g, ' ').toLowerCase();
function checkId(id: string, ids: Set<string>) {
  requireValue(
    typeof id === 'string' && id !== 'new' && /^[a-zA-Z0-9_-]{1,64}$/.test(id),
    'Invalid ID.',
  );
  requireValue(!ids.has(id), 'Duplicate ID in records.');
  ids.add(id);
}
export function validate(book: Book) {
  requireValue(book?.format === 'cairn-practice', 'Choose a Cairn JSON backup.');
  requireValue(
    book.version === 1,
    'Unsupported backup version. Open this file with a compatible Cairn release.',
  );
  fields(book, Object.keys(empty()));
  checkText(book.name, limit.name, 'profile name', true);
  requireValue(
    Number.isInteger(book.goal) && book.goal >= 0 && book.goal <= 10080,
    'A weekly goal must be 0 to 10,080 whole minutes.',
  );
  requireValue(
    Array.isArray(book.skills) &&
      book.skills.length <= limit.skills &&
      Array.isArray(book.entries) &&
      book.entries.length <= limit.entries &&
      Array.isArray(book.challenges) &&
      book.challenges.length <= limit.entries,
    'Invalid collections or too many records.',
  );
  const ids = new Set<string>(),
    skillIds = new Set<string>(),
    names = new Set<string>();
  for (const s of book.skills) {
    fields(s, ['id', 'name', 'icon', 'objective', 'archived']);
    checkId(s.id, ids);
    skillIds.add(s.id);
    checkText(s.name, limit.skill, 'skill name', true);
    checkText(s.objective, limit.next, 'skill objective');
    requireValue(
      !names.has(identity(s.name)),
      'This skill already exists. Check archived skills too.',
    );
    names.add(identity(s.name));
    requireValue(
      icons.includes(s.icon) && typeof s.archived === 'boolean',
      'Invalid skill icon or status.',
    );
  }
  const challenges = new Map<string, Challenge>(),
    prompts = new Set<string>();
  for (const ch of book.challenges) {
    fields(ch, ['id', 'skillId', 'prompt', 'direction', 'unit']);
    checkId(ch.id, ids);
    challenges.set(ch.id, ch);
    requireValue(
      skillIds.has(ch.skillId) && ['up', 'down', 'words'].includes(ch.direction),
      'Invalid challenge or missing skill.',
    );
    checkText(ch.prompt, limit.prompt, 'challenge description', true);
    checkText(ch.unit, limit.unit, 'result unit', ch.direction !== 'words');
    requireValue(ch.direction !== 'words' || ch.unit === '', 'Written comparisons have no units.');
    const key = ch.skillId + ':' + identity(ch.prompt);
    requireValue(
      !prompts.has(key),
      'This challenge exists. Choose it from your list to try it again.',
    );
    prompts.add(key);
  }
  const signatures = new Set<string>(),
    totals = new Map<string, number>(),
    used = new Set<string>();
  for (const e of book.entries) {
    fields(e, [
      'id',
      'skillId',
      'date',
      'minutes',
      'note',
      'next',
      'breakthrough',
      'challengeId',
      'result',
    ]);
    checkId(e.id, ids);
    requireValue(skillIds.has(e.skillId), 'Missing skill for this practice.');
    requireValue(
      typeof e.date === 'string' && validDay(e.date),
      'Enter a real calendar date from 1900 onward.',
    );
    requireValue(
      Number.isInteger(e.minutes) && e.minutes > 0 && e.minutes <= 1440,
      'Enter 1 to 1,440 whole minutes.',
    );
    checkText(e.note, limit.note, 'practice notes');
    checkText(e.next, limit.next, 'next step');
    requireValue(typeof e.breakthrough === 'boolean', 'Invalid breakthrough flag.');
    if (e.breakthrough) requireValue(e.note.trim(), 'Describe your breakthrough in the note.');
    const ch = e.challengeId === null ? undefined : challenges.get(e.challengeId);
    requireValue(
      e.challengeId === null || (ch && ch.skillId === e.skillId),
      'Missing challenge or mismatched skill.',
    );
    if (ch) used.add(ch.id);
    if (ch && ch.direction !== 'words') {
      requireValue(
        typeof e.result === 'number' &&
          Number.isFinite(e.result) &&
          Math.abs(e.result) <= 1e9 &&
          Number(e.result.toFixed(4)) === e.result,
        'Use a number between −1 billion and 1 billion, with up to four decimal places.',
      );
    } else {
      requireValue(e.result === null, 'Unexpected numeric result.');
      if (ch)
        requireValue(e.note.trim(), 'Describe what you could do in the note for this comparison.');
    }
    const sig = JSON.stringify([
      e.skillId,
      e.date,
      e.minutes,
      identity(e.note),
      e.challengeId,
      e.result,
    ]);
    requireValue(
      !signatures.has(sig),
      'That session is already logged. Add a distinct note for a separate session.',
    );
    signatures.add(sig);
    const sum = (totals.get(e.date) ?? 0) + e.minutes;
    requireValue(sum <= 1440, 'More than 24 hours logged on this date. Check your entries.');
    totals.set(e.date, sum);
  }
  requireValue(challenges.size === used.size, 'Found a challenge without any attempts.');
  return book;
}
export function readBackup(text: string, latest?: string) {
  requireValue(new Blob([text]).size <= limit.bytes, 'The maximum backup size is 64 MiB.');
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('This file is not valid JSON. Choose an intact Cairn backup.');
  }
  const book = validate(data);
  if (latest)
    requireValue(
      !book.entries.some((e) => e.date > latest),
      'Backup contains practice dates in the future. Check the file and your device clock.',
    );
  return book;
}
export function serialize(book: Book) {
  const text = JSON.stringify(validate(book));
  requireValue(
    new Blob([text]).size <= limit.bytes,
    'This save exceeds 64 MiB. Export your records before making changes.',
  );
  return text;
}
export function upsertSkill(book: Book, skill: Skill) {
  const exists = book.skills.some((s) => s.id === skill.id);
  return {
    ...book,
    skills: exists
      ? book.skills.map((s) => (s.id === skill.id ? skill : s))
      : [...book.skills, skill],
  };
}
// The last attempt owns the challenge definition. Undo restores the entire prior book.
export function changeEntry(book: Book, id: string, entry?: Entry, created?: Challenge) {
  requireValue(!entry || entry.id === id, 'Session identity changed.');
  const exists = book.entries.some((e) => e.id === id);
  requireValue(exists || entry, 'Session no longer exists.');
  const entries = entry
    ? exists
      ? book.entries.map((e) => (e.id === id ? entry : e))
      : [...book.entries, entry]
    : book.entries.filter((e) => e.id !== id);
  const used = new Set(entries.map((e) => e.challengeId));
  const challenges = book.challenges.filter((c) => used.has(c.id));
  if (created) challenges.push(created);
  return { ...book, entries, challenges };
}
