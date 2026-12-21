import { addDays, distance, monday } from './dates.ts';
import type { Book, Challenge, Entry } from './model.ts';

export function duration(n: number) {
  const hours = Math.floor(n / 60),
    minutes = n % 60;
  return [hours ? hours.toLocaleString('en-US') + 'h' : '', minutes || !hours ? minutes + 'm' : '']
    .filter(Boolean)
    .join(' ');
}
export function threshold(level: number) {
  const base = Math.min(50, level);
  return 15 * base * (base - 1) + Math.max(0, level - base) * 1500;
}
export function progress(minutes: number) {
  const level =
    minutes < 36750
      ? Math.floor((1 + Math.sqrt(1 + (4 * minutes) / 15)) / 2)
      : 50 + Math.floor((minutes - 36750) / 1500);
  const start = threshold(level),
    end = threshold(level + 1);
  return { level, remaining: end - minutes, ratio: (minutes - start) / (end - start), start, end };
}
export const sum = (items: Entry[]) => items.reduce((a, e) => a + e.minutes, 0);
export const number = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 4 });
// Stable sort preserves insertion order within a day, including after a correction.
export function indexBook(book: Book) {
  const list = [...book.entries].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const skills = new Map(book.skills.map((s) => [s.id, s]));
  const groups = new Map(book.skills.map((s) => [s.id, [] as Entry[]]));
  const challenges = new Map(book.challenges.map((c) => [c.id, c]));
  const attempts = new Map(book.challenges.map((c) => [c.id, [] as Entry[]]));
  const days = new Map<string, number>();
  const order = new Map<string, number>();
  let position = 0;
  for (const entry of list) {
    order.set(entry.skillId, ++position);
    groups.get(entry.skillId)!.push(entry);
    days.set(entry.date, (days.get(entry.date) ?? 0) + entry.minutes);
    if (entry.challengeId) attempts.get(entry.challengeId)!.push(entry);
  }
  const active = book.skills
    .filter((s) => !s.archived)
    .sort((a, b) => {
      return (order.get(b.id) ?? 0) - (order.get(a.id) ?? 0);
    });
  return { list, skills, groups, days, challenges, attempts, active, total: sum(list) };
}
export type Index = ReturnType<typeof indexBook>;
export function week(days: Map<string, number>, today: string) {
  return Array.from({ length: 7 }, (_, n) => {
    const date = addDays(monday(today), n);
    return { date, minutes: days.get(date) ?? 0 };
  });
}
export function compare(index: Index, challenge: Challenge, first: Entry, last: Entry) {
  const all = index.groups.get(challenge.skillId)!;
  const between = all.slice(all.indexOf(first) + 1, all.indexOf(last));
  const change =
    last.result === null || first.result === null
      ? null
      : Number((last.result - first.result).toFixed(4));
  return {
    between,
    minutes: sum(between),
    gap: distance(first.date, last.date),
    change,
    improved: change !== null && (challenge.direction === 'down' ? change < 0 : change > 0),
  };
}
export function chapter(index: Index, from: string, to: string) {
  const inside = (e: Entry) => e.date >= from && e.date <= to;
  const list = index.list.filter(inside);
  const previous = sum(index.list.filter((e) => e.date < from));
  const skills = [...index.groups]
    .map(([id, items]) => ({
      skill: index.skills.get(id)!,
      minutes: sum(items.filter(inside)),
      prior: sum(items.filter((e) => e.date < from)),
    }))
    .filter((row) => row.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes);
  return {
    list,
    skills,
    previous,
    minutes: sum(list),
    days: new Set(list.map((e) => e.date)).size,
    breakthroughs: list.filter((e) => e.breakthrough),
  };
}

// Position notes on a skill's own cumulative practice clock, up to a historical
// cut-off. There is no interpolation of results and no simulated journal text.
export type Point = { entry: Entry; at: number };
export function practiceClock(items: Entry[], end: string) {
  const notes: Point[] = [];
  let elapsed = 0;
  for (const entry of items) {
    if (entry.date > end) break;
    elapsed += entry.minutes;
    if (entry.note.trim()) notes.push({ entry, at: elapsed });
  }
  return notes;
}
export function nearestNote(notes: Point[], back: number) {
  const desired = notes.at(-1)!.at - back;
  let best = 0;
  for (let i = 1; i < notes.length - 1; i++) {
    if (Math.abs(notes[i].at - desired) < Math.abs(notes[best].at - desired)) best = i;
  }
  return best;
}
