import test from 'node:test';
import assert from 'node:assert/strict';
import {
  empty,
  changeEntry,
  readBackup,
  serialize,
  validate,
  upsertSkill,
  limit,
} from '../src/model.ts';
import {
  progress,
  chapter,
  indexBook,
  sum,
  threshold,
  compare,
  duration,
  week,
} from '../src/progress.ts';
import { addDays, distance, localDay, monday, validDay, dateLabel } from '../src/dates.ts';

const skill = {
  id: 'a',
  name: 'Algorithms',
  icon: 'code',
  archived: false,
  objective: 'Reason about graphs',
};
const make = () => upsertSkill(empty(), skill);
const entry = (id, minutes, extra = {}) => ({
  id,
  minutes,
  skillId: 'a',
  date: '2024-02-29',
  note: '',
  next: '',
  breakthrough: false,
  challengeId: null,
  result: null,
  ...extra,
});
const ch = {
  id: 'run1',
  skillId: 'a',
  prompt: 'Solve the same problem set',
  direction: 'down',
  unit: 'min',
};
const log = (book, item, created) => validate(changeEntry(book, item.id, item, created));

test('empty, first minute, casual and intensive progression reach exact boundaries', () => {
  assert.deepEqual(indexBook(empty()).active, []);
  assert.equal(indexBook(empty()).total, 0);
  for (const [n, level] of [
    [0, 1],
    [1, 1],
    [29, 1],
    [30, 2],
    [89, 2],
    [90, 3],
    [180, 4],
    [36749, 49],
    [36750, 50],
    [38250, 51],
    [600000, 425],
    [6000000, 4025],
  ]) {
    assert.equal(progress(n).level, level);
  }
  assert.equal(duration(600001), '10,000h 1m');
  const cases = [
    ['casual', 15 * 3 * 52],
    ['dedicated', 4 * 60 * 365],
    ['years', 120 * 365 * 50],
  ];
  for (const [type, n] of cases) console.log(type, n, progress(n));
});

test('every reachable level transition is monotone and cannot drift across the cost cap', () => {
  for (let level = 1; threshold(level) <= limit.entries * 1440; level++) {
    const start = threshold(level),
      end = threshold(level + 1);
    assert.equal(end - start, Math.min(level * 30, 1500));
    assert.equal(progress(start).level, level);
    assert.equal(progress(start).ratio, 0);
    assert.equal(progress(end - 1).level, level);
    assert.equal(progress(end - 1).remaining, 1);
    assert.ok(progress(end - 1).ratio < 1);
    assert.equal(progress(end).level, level + 1);
  }
});
test('splitting a day, writing notes and marking breakthroughs never multiply progress', () => {
  const whole = log(make(), entry('whole', 60));
  const parts = Array.from({ length: 60 }, (_, i) =>
    entry('i' + i, 1, { note: 'set ' + i, breakthrough: true }),
  );
  const split = validate({ ...make(), entries: parts });
  assert.equal(indexBook(whole).total, indexBook(split).total);
  assert.equal(indexBook(split).days.size, 1);
  assert.deepEqual(progress(sum(parts)), progress(60));
  assert.throws(() => log(whole, entry('repeat', 60)), /already logged/);
  assert.throws(() => log(whole, entry('over', 1381)), /24 hours/);
});
test('rename, archive, edit, move and delete preserve identity and derive both levels again', () => {
  const second = { ...skill, id: 'b', name: 'Singing' };
  const before = log(upsertSkill(make(), second), entry('s1', 30));
  const archived = validate(
    upsertSkill(before, { ...skill, name: 'Graph algorithms', archived: true }),
  );
  assert.equal(indexBook(archived).active.length, 1);
  assert.equal(indexBook(archived).total, 30);
  const changed = log(archived, entry('s1', 10, { date: '2024-03-01', skillId: 'b' }));
  assert.equal(progress(indexBook(changed).total).level, 1);
  assert.equal(indexBook(changed).groups.get('a').length, 0);
  assert.equal(indexBook(changed).days.get('2024-03-01'), 10);
  assert.equal(indexBook(before).total, 30);
  assert.equal(indexBook(validate(changeEntry(changed, 's1'))).total, 0);
});
test('replay uses calendar and insertion order, same skill, strict interior and direction', () => {
  let b = log(
    upsertSkill(make(), { ...skill, id: 'b', name: 'Singing' }),
    entry('first', 35, { challengeId: ch.id, result: 34.125 }),
    ch,
  );
  b = log(b, entry('other', 60, { skillId: 'b' }));
  b = log(b, entry('last', 25, { date: '2024-03-02', challengeId: ch.id, result: 23.75 }));
  b = log(b, entry('middle', 10, { date: '2024-03-01', note: 'Review' }));
  b = log(b, entry('sameDay', 5));
  const index = indexBook(b);
  const [a, z] = index.attempts.get(ch.id);
  const delta = compare(index, ch, a, z);
  assert.deepEqual(
    delta.between.map((e) => e.id),
    ['sameDay', 'middle'],
  );
  assert.deepEqual(
    [delta.minutes, delta.change, delta.improved, delta.gap],
    [15, -10.375, true, 2],
  );
  assert.equal(compare(index, { ...ch, direction: 'up' }, a, z).improved, false);
  const updated = validate(changeEntry(changeEntry(b, 'first'), 'last'));
  assert.deepEqual(updated.challenges, []);
  assert.deepEqual(readBackup(serialize(b)), b);
});
test('written comparisons require evidence and never infer a score', () => {
  const task = { ...ch, direction: 'words', unit: '' };
  const attempt = entry('start', 5, { challengeId: ch.id });
  assert.throws(() => log(make(), attempt, task), /Describe/);
  const b = log(make(), { ...attempt, note: 'I needed notes' }, task);
  const next = log(b, { ...attempt, id: 'end', note: 'I spoke alone' });
  const idx = indexBook(next);
  assert.equal(compare(idx, task, ...idx.list).change, null);
});
test('strict input validation rejects corrupt, ambiguous, incompatible and dangling records', () => {
  const b = log(make(), entry('e1', 10));
  for (const minutes of [0, -10, 1.2, '2', NaN, Infinity, 1441])
    assert.throws(() => log(make(), entry('bad', minutes)));
  for (const patch of [
    { skillId: 'absent' },
    { result: 1 },
    { challengeId: 'missing' },
    { id: ' ' },
    { date: '2023-02-29' },
    { date: '2024-04-31' },
    { note: 'x'.repeat(limit.note + 1) },
    { breakthrough: true },
  ]) {
    assert.throws(() => log(make(), entry('bad', 10, patch)));
  }
  for (const result of [1.00001, Infinity, 1e10, null])
    assert.throws(() => log(make(), entry('bad', 10, { challengeId: ch.id, result }), ch));
  for (const patch of [
    { version: 2 },
    { version: '1' },
    { format: 'other' },
    { goal: -1 },
    { name: '' },
    { extra: 1 },
    { goal: 10081 },
    { skills: [] },
    { entries: [...b.entries, ...b.entries] },
    { skills: [skill, { ...skill, id: 'b', name: '  ALGORITHMS ' }] },
    { skills: [skill, skill] },
    { challenges: [ch] },
  ]) {
    assert.throws(() => readBackup(JSON.stringify({ ...b, ...patch })));
  }
  for (const text of ['null', '[]', '{', '{"__proto__":{}}', '1e700'])
    assert.throws(() => readBackup(text));
});
test('Unicode and markup survive a portable round trip as inert strings', () => {
  const b = log(
    make(),
    entry('e1', 10, { note: 'தமிழ் ಕನ್ನಡ 日本 💚\n<script>alert(0)</script>', next: 'e\u0301' }),
  );
  assert.deepEqual(readBackup(serialize(b)), b);
});
test('calendar math is independent of DST and supports local leap, month and year boundaries', () => {
  for (const day of ['2024-02-29', '2000-02-29', '2026-12-31']) assert(validDay(day));
  for (const day of ['1900-02-29', '2024-1-1', '2024-02-30', '2024-12-32', '1840-02-20'])
    assert(!validDay(day));
  assert.equal(addDays('2024-02-28', 2), '2024-03-01');
  assert.equal(addDays('2024-12-31', 1), '2025-01-01');
  assert.equal(monday('2025-01-05'), '2024-12-30');
  assert.equal(week(new Map([['2025-01-01', 15]]), '2025-01-01')[2].minutes, 15);
  const prior = process.env.TZ;
  try {
    process.env.TZ = 'Asia/Kolkata';
    const stamp = new Date('2025-12-31T18:30:00Z');
    assert.equal(localDay(stamp), '2026-01-01');
    assert.equal(localDay(new Date(+stamp - 1)), '2025-12-31');
    process.env.TZ = 'America/New_York';
    assert.equal(localDay(stamp), '2025-12-31');
    assert.equal(distance('2024-03-09', '2024-03-11'), 2);
    assert.equal(distance('2024-11-02', '2024-11-04'), 2);
    assert.equal(localDay(new Date('2024-11-03T06:30:00Z')), '2024-11-03');
    assert.equal(dateLabel('2024-03-10'), 'Mar 10, 2024');
  } finally {
    if (prior === undefined) delete process.env.TZ;
    else process.env.TZ = prior;
  }
});
test('multiple skills over forty years, an interruption, a correction and a period comparison', () => {
  const b = make();
  for (let i = 1; i < 8; i++) b.skills.push({ ...skill, id: 's' + i, name: 'Skill ' + i });
  for (let i = 0; i < 14610; i++) {
    if (i >= 5000 && i < 7000) continue;
    for (let j = 0; j < 2; j++)
      b.entries.push(
        entry('e' + i + '_' + j, 60 + j * 20, {
          date: addDays('1980-01-01', i),
          skillId: b.skills[(i + j) % 8].id,
        }),
      );
  }
  const started = performance.now();
  const raw = serialize(b);
  const index = indexBook(readBackup(raw));
  assert.equal(index.total, 12610 * 140);
  const quiet = chapter(index, addDays('1980-01-01', 5000), addDays('1980-01-01', 6999));
  assert.equal(quiet.minutes, 0);
  assert.equal(quiet.previous, 5000 * 140);
  const late = chapter(index, addDays('1980-01-01', 7000), '2025-01-01');
  assert.equal(late.minutes + late.previous, index.total);
  assert.equal(
    late.skills.reduce((n, row) => n + row.minutes + row.prior, 0),
    index.total,
  );
  assert.equal(late.skills.length, 8);
  console.log(
    'Round trip + index + two chapters',
    b.entries.length,
    'sessions',
    raw.length,
    'bytes',
    Math.round(performance.now() - started),
    'ms',
  );
  const corrected = indexBook(changeEntry(b, b.entries[0].id));
  assert.equal(corrected.total, index.total - 60);
});
test('maximum accepted session count, boundary dates and maximum daily totals', () => {
  const b = make();
  for (let i = 0; i < limit.entries; i++) {
    b.entries.push(entry('s' + i, 1440, { date: addDays('1900-01-01', i) }));
  }
  const raw = serialize(b);
  assert(raw.length < limit.bytes);
  assert.equal(progress(sum(b.entries)).level, 240025);
  assert.throws(() => validate({ ...b, entries: [...b.entries, b.entries[0]] }), /too many/);
  console.log('Capacity fixture', raw.length, 'bytes for', limit.entries, 'days');
});
test('practice rewind counts unannotated work, respects historical cutoffs and picks the nearest real note', async () => {
  const { practiceClock, nearestNote } = await import('../src/progress.ts');
  const items = [
    entry('a1', 45, { note: 'first' }),
    entry('a2', 60),
    entry('a3', 30, { note: 'second' }),
    entry('a4', 20, { date: '2030-03-01', note: 'third' }),
    entry('a5', 20, { date: '2032-03-01', note: 'future' }),
  ];
  const points = practiceClock(items, '2031-01-01');
  assert.deepEqual(
    points.map((p) => [p.entry.id, p.at]),
    [
      ['a1', 45],
      ['a3', 135],
      ['a4', 155],
    ],
  );
  assert.equal(nearestNote(points, 60), 1);
  assert.equal(nearestNote(points, 65), 0);
  assert.equal(nearestNote(points, 1), 1);
  const corrected = practiceClock(
    items.filter((e) => e.id !== 'a2'),
    '2031-01-01',
  );
  assert.equal(corrected.at(-1).at, 95);
  assert.equal(nearestNote(corrected, 60), 0);
});
test('import date guard allows timezone travel without accepting implausible future logs', () => {
  const raw = serialize(log(make(), entry('e1', 10)));
  assert.throws(() => readBackup(raw, '2024-02-28'), /future/);
  assert.equal(readBackup(raw, '2024-02-29').entries[0].date, '2024-02-29');
  assert.throws(() => validate({ ...make(), skills: [{ ...skill, id: 'new' }] }), /ID/);
});
