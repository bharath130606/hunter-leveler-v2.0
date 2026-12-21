import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, History, ArrowUpRight } from 'lucide-react';
import { dateLabel, distance } from './dates.ts';
import { duration, number, practiceClock, nearestNote } from './progress.ts';
import type { Point } from './progress.ts';
import { useApp } from './ui.tsx';

function Excerpt({ point, label }: { point: Point; label: string }) {
  const { show } = useApp();
  return (
    <button className="note-preview" onClick={() => show({ kind: 'entry', entry: point.entry })}>
      <span className="note-head">
        <b>{label}</b>
        <span>{dateLabel(point.entry.date)}</span>
        <ArrowUpRight size={16} />
      </span>
      <span className="words">{point.entry.note}</span>
      <span className="sub">{duration(point.at)} practiced</span>
    </button>
  );
}

function Pair({ items }: { items: Point[] }) {
  const [cursor, seek] = useState(0);
  const then = items[Math.min(cursor, items.length - 2)];
  const now = items.at(-1)!;
  const gap = distance(then.entry.date, now.entry.date);
  const span = now.at - items[0].at;
  const skips = [60, 600, 6000, 60000]
    .filter((n) => span > n)
    .map((n) => ({ minutes: n, index: nearestNote(items, n) }))
    .filter(
      ({ index }, pos, list) =>
        index !== 0 && list.findIndex((item) => item.index === index) === pos,
    );
  return (
    <>
      <div className="two past-present">
        <Excerpt label="Then" point={then} />
        <Excerpt label="Later" point={now} />
      </div>
      <p className="gap" aria-live="polite">
        <b>{duration(now.at - then.at)}</b> of practice · {number(gap)} calendar{' '}
        {gap === 1 ? 'day' : 'days'} apart
      </p>
      {items.length > 2 && (
        <>
          <div className="scrub">
            <button
              className="icon-btn"
              aria-label="Previous note"
              onClick={() => seek(cursor - 1)}
              disabled={cursor === 0}
            >
              <ChevronLeft size={19} />
            </button>
            <input
              type="range"
              min={0}
              max={items.length - 2}
              value={cursor}
              onChange={(e) => seek(+e.target.value)}
              aria-label="Choose the earlier note"
              aria-valuetext={dateLabel(then.entry.date) + ' · ' + duration(then.at) + ' practiced'}
            />
            <button
              className="icon-btn"
              aria-label="Next note"
              onClick={() => seek(cursor + 1)}
              disabled={cursor === items.length - 2}
            >
              <ChevronRight size={19} />
            </button>
          </div>
          {skips.length > 0 && (
            <div className="shortcuts">
              <button onClick={() => seek(0)} aria-pressed={cursor === 0}>
                First note
              </button>
              {skips.reverse().map((s) => (
                <button
                  key={s.minutes}
                  aria-pressed={cursor === s.index}
                  onClick={() => seek(s.index)}
                >
                  ≈{duration(s.minutes)} back
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
export function Rewind({ from, to }: { from: string; to: string }) {
  const { index } = useApp();
  const [selected, select] = useState('');
  const choices = useMemo(() => {
    return [...index.groups]
      .map(([id, items]) => ({ id, notes: practiceClock(items, to) }))
      .filter(({ notes }) => notes.length >= 2 && notes.at(-1)!.entry.date >= from)
      .sort((a, b) => b.notes.at(-1)!.entry.date.localeCompare(a.notes.at(-1)!.entry.date));
  }, [index, from, to]);
  const current = choices.find((c) => c.id === selected) ?? choices[0];
  if (!current) return null;
  return (
    <section className="card padded rewind">
      <div className="rewind-head">
        <h2>
          <History size={21} /> Practice rewind
        </h2>
        <select
          aria-label="Rewind skill"
          value={current.id}
          onChange={(e) => select(e.target.value)}
        >
          {choices.map((c) => (
            <option value={c.id} key={c.id}>
              {index.skills.get(c.id)!.name}
            </option>
          ))}
        </select>
      </div>
      <p className="fine">
        Compare the last note in this period with an earlier one. The clock counts only time spent
        practicing this skill.
      </p>
      <Pair key={current.id + current.notes.length} items={current.notes} />
    </section>
  );
}
