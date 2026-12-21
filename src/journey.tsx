import { Rewind } from './rewind.tsx';
import { useMemo, useState, useLayoutEffect, useRef } from 'react';
import {
  ArrowRight,
  ChevronRight,
  Plus,
  CalendarDays,
  Gem,
  Clock3,
  MountainSnow,
} from 'lucide-react';
import { addDays, dateLabel, monday } from './dates.ts';
import { chapter, duration, number, progress } from './progress.ts';
import { Empty, Entries, Heading, MarkIcon, Meter, useApp } from './ui.tsx';
import { ChallengeLink } from './skills.tsx';

function Calendar({ end, start }: { end: string; start: string }) {
  const { index, today, go } = useApp();
  const [picked, setSelected] = useState(end);
  const map = useRef<HTMLDivElement>(null);
  const [weeks, resize] = useState(12);
  useLayoutEffect(() => {
    const grid = map.current!;
    const observer = new ResizeObserver(([item]) => {
      const width = item.contentRect.width;
      resize(Math.max(6, Math.min(12, Math.floor((width - 18) / 28))));
    });
    observer.observe(grid);
    return () => observer.disconnect();
  }, []);
  const first = addDays(monday(end), -7 * (weeks - 1));
  const selected = picked < first ? end : picked;
  const cells = Array.from({ length: 7 * weeks }, (_, i) => {
    const date = addDays(first, i);
    const mins = index.days.get(date) ?? 0;
    return {
      date,
      mins,
      strength: mins >= 90 ? 4 : mins >= 45 ? 3 : mins >= 15 ? 2 : mins ? 1 : 0,
    };
  });
  return (
    <section className="card padded">
      <h2>Practice map</h2>
      <p className="fine">
        {weeks} weeks through {dateLabel(end)} · darker days hold more time
      </p>
      <div
        className="map"
        ref={map}
        role="group"
        aria-label="Practice days. Use arrow keys to move by day or week. Press Enter to open the journal."
        style={{ gridTemplateColumns: '16px repeat(' + weeks + ',1fr)' }}
      >
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <span key={i}>{i % 2 === 0 ? d : ''}</span>
        ))}
        {cells.map((c, i) => (
          <button
            key={c.date}
            tabIndex={c.date === selected ? 0 : -1}
            onKeyDown={(e) => {
              const offset = (
                { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 } as Record<
                  string,
                  number
                >
              )[e.key];
              if (!offset) return;
              e.preventDefault();
              const target = map.current!.querySelectorAll('button')[i + offset];
              if (target && !target.disabled) {
                setSelected(cells[i + offset].date);
                target.focus();
              }
            }}
            title={dateLabel(c.date) + ' · ' + duration(c.mins)}
            aria-label={dateLabel(c.date) + ' · ' + duration(c.mins)}
            disabled={c.date > end || c.date < start || (c.date > today && !c.mins)}
            data-strength={c.strength}
            aria-pressed={selected === c.date}
            onClick={() => (c.date === selected ? go('Journal', c.date) : setSelected(c.date))}
          />
        ))}
      </div>
      <button className="map-caption" onClick={() => go('Journal', selected)}>
        {dateLabel(selected)} · {duration(index.days.get(selected) ?? 0)}
        <ChevronRight size={17} />
      </button>
    </section>
  );
}

export function Journey() {
  const { index, today, show, go, book } = useApp();
  const [range, setRange] = useState('All time');
  const [customStart, start] = useState(addDays(today, -29));
  const [customEnd, end] = useState(today);
  const [limit, setLimit] = useState(8);
  const [replays, setReplays] = useState(6);
  const from =
    range === 'Custom'
      ? customStart
      : range === '30 days'
        ? addDays(today, -29)
        : range === 'This year'
          ? today.slice(0, 4) + '-01-01'
          : (index.list[0]?.date ?? today);
  const last = index.list.at(-1)?.date ?? today;
  const to = range === 'Custom' ? customEnd : range === 'All time' && last > today ? last : today;
  const part = useMemo(() => chapter(index, from, to), [index, from, to]);
  const challenges = useMemo(
    () =>
      [...new Set(part.list.map((e) => e.challengeId).filter((id): id is string => !!id))]
        .reverse()
        .map((id) => index.challenges.get(id)!),
    [part, index],
  );
  const before = progress(part.previous);
  const after = progress(part.previous + part.minutes);
  const earlier = from && to && from <= to;
  const hasData = !!part.list.length;
  const oldest = index.list[0]?.date ?? today;
  return (
    <>
      <Heading title="Journey" subtitle="See what you practiced and what changed along the way." />
      {!book.entries.length ? (
        <div className="card">
          <Empty
            title="A story that grows with you"
            body="Log a session to start your map. Mark a breakthrough or repeat a challenge to see your progress beyond time."
          >
            <button className="btn primary" onClick={() => show({ kind: 'log' })}>
              <Plus size={17} />
              Log your first session
            </button>
          </Empty>
        </div>
      ) : (
        <>
          <div className="period">
            <div className="segments">
              {['30 days', 'This year', 'All time', 'Custom'].map((x) => (
                <button key={x} aria-pressed={range === x} onClick={() => setRange(x)}>
                  {x}
                </button>
              ))}
            </div>
            {range !== 'Custom' && (
              <span>
                {dateLabel(from)} – {dateLabel(to)}
              </span>
            )}
          </div>
          {range === 'Custom' && (
            <div className="card two padded period-dates">
              <label>
                Start date
                <input
                  value={from}
                  type="date"
                  min="1900-01-01"
                  max={to || today}
                  onChange={(e) => start(e.target.value)}
                />
              </label>
              <label>
                End date
                <input
                  value={to}
                  type="date"
                  min={from || '1900-01-01'}
                  max={today}
                  onChange={(e) => end(e.target.value)}
                />
              </label>
            </div>
          )}
          {!earlier || (customEnd > today && range === 'Custom') || from < '1900-01-01' ? (
            <p role="alert">Choose a valid period through today.</p>
          ) : (
            <>
              <div className="summary">
                <div>
                  <span>
                    <Clock3 />
                    Practice time
                  </span>
                  <b>{duration(part.minutes)}</b>
                </div>
                <div>
                  <span>
                    <CalendarDays />
                    Active days
                  </span>
                  <b>{number(part.days)}</b>
                </div>
                <div>
                  <span>
                    <MountainSnow />
                    Overall level
                  </span>
                  <b>
                    {number(before.level)} <ArrowRight />
                    {number(after.level)}
                  </b>
                </div>
                <div>
                  <span>
                    <Gem />
                    Breakthroughs
                  </span>
                  <b>{number(part.breakthroughs.length)}</b>
                </div>
              </div>
              <div className="columns">
                <div className="stack">
                  <Rewind key={from + to} from={from} to={to} />
                  <section className="card padded">
                    <h2>Where your time went</h2>
                    {hasData ? (
                      <>
                        {part.skills.slice(0, limit).map(({ skill, minutes, prior }) => (
                          <button
                            className="share"
                            key={skill.id}
                            onClick={() => go('Skills', skill.id)}
                          >
                            <MarkIcon icon={skill.icon} small />
                            <span className="grow">
                              <span className="share-top">
                                <b>{skill.name}</b>
                                <span>{duration(minutes)}</span>
                              </span>
                              <Meter value={minutes / part.minutes} />
                              <span className="sub">
                                Level {number(progress(prior).level)} →{' '}
                                {number(progress(prior + minutes).level)}
                              </span>
                            </span>
                          </button>
                        ))}
                        {part.skills.length > limit && (
                          <button className="more" onClick={() => setLimit(limit + 8)}>
                            Show more skills
                          </button>
                        )}
                      </>
                    ) : (
                      <Empty
                        title="A quiet stretch"
                        body={
                          'No practice in this period. Your first record is from ' +
                          dateLabel(oldest) +
                          '.'
                        }
                      />
                    )}
                  </section>
                  <section className="card padded">
                    <h2>Breakthroughs</h2>
                    {part.breakthroughs.length ? (
                      <Entries items={part.breakthroughs.slice().reverse()} step={6} />
                    ) : (
                      <p>
                        When something clicks, mark it in a practice note. You’ll find those entries
                        here.
                      </p>
                    )}
                  </section>
                </div>
                <aside className="stack">
                  <Calendar
                    key={from + to}
                    end={to}
                    start={range === 'All time' ? '1900-01-01' : from}
                  />
                  <section className="card padded">
                    <h2>Challenge replays</h2>
                    <p>
                      {challenges.length
                        ? 'Compare all attempts for challenges you practiced in this period.'
                        : 'Start a replay challenge when logging a session. Repeat it later to compare results.'}
                    </p>
                    {challenges.slice(0, replays).map((ch) => (
                      <ChallengeLink key={ch.id} challenge={ch} />
                    ))}
                    {challenges.length > replays && (
                      <button className="more" onClick={() => setReplays(replays + 6)}>
                        Show more challenges
                      </button>
                    )}
                  </section>
                </aside>
              </div>
            </>
          )}
        </>
      )}
    </>
  );
}
