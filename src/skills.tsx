import { useState } from 'react';
import {
  Archive,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Repeat2,
  Pencil,
  Plus,
  Search,
  Flag,
} from 'lucide-react';
import { duration, number, progress, sum, compare } from './progress.ts';
import type { Challenge, Entry, Skill } from './model.ts';
import { dateLabel } from './dates.ts';
import { Starters } from './today.tsx';
import {
  Empty,
  Entries,
  Heading,
  MarkIcon,
  Meter,
  Modal,
  NewSkill,
  SkillCard,
  useApp,
} from './ui.tsx';

export function Skills() {
  const { book, index, skillId } = useApp();
  const [filter, setFilter] = useState('');
  const [archived, setArchived] = useState(!index.active.length && !!book.skills.length);
  const [count, setCount] = useState(24);
  const skill = index.skills.get(skillId);
  if (skill) return <SkillDetail skill={skill} />;
  const inactive = book.skills.filter((s) => s.archived);
  const shown = (archived ? inactive : index.active).filter((s) =>
    s.name.toLowerCase().includes(filter.trim().toLowerCase()),
  );
  return (
    <>
      <Heading
        title="Skills"
        subtitle="Choose a skill to see its history and replay challenges."
        action={<NewSkill />}
      />
      {!book.skills.length ? (
        <Starters />
      ) : (
        <>
          <div className="filters">
            <label className="search">
              <Search size={18} />
              <input
                type="search"
                aria-label="Search skills"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Search skills"
              />
            </label>
            <button
              className="btn secondary"
              aria-pressed={archived}
              onClick={() => setArchived(!archived)}
            >
              <Archive size={17} />
              Archived ({inactive.length})
            </button>
          </div>
          {shown.length ? (
            <div className="skill-grid">
              {shown.slice(0, count).map((s) => (
                <SkillCard key={s.id} skill={s} />
              ))}
            </div>
          ) : (
            <div className="card">
              <Empty
                title="No matching skills"
                body={
                  archived
                    ? 'Turn off the archive filter to see active skills.'
                    : 'Try another search or create a new skill.'
                }
              />
            </div>
          )}
          {count < shown.length && (
            <button className="more" onClick={() => setCount(count + 24)}>
              Show more skills
            </button>
          )}
        </>
      )}
    </>
  );
}

function SkillDetail({ skill }: { skill: Skill }) {
  const { index, book, go, show } = useApp();
  const list = index.groups.get(skill.id)!;
  const total = sum(list);
  const p = progress(total);
  const challenges = book.challenges.filter((ch) => ch.skillId === skill.id).reverse();
  const last = list.at(-1);
  const [limit, setLimit] = useState(8);
  function log() {
    show({ kind: 'log', skillId: skill.id });
  }
  return (
    <>
      <button className="text-btn back" onClick={() => go('Skills')}>
        <ArrowLeft size={17} />
        All skills
      </button>
      <section className="card detail-head">
        <div className={'skill-line' + (skill.name.length > 13 ? ' lengthy' : '')}>
          <MarkIcon icon={skill.icon} />
          <h1 className="grow">{skill.name}</h1>
          <button
            className="icon-btn"
            onClick={() => show({ kind: 'skill', skill })}
            aria-label="Edit skill"
          >
            <Pencil size={18} />
          </button>
          {skill.archived ? (
            <button className="btn secondary" onClick={() => show({ kind: 'archive', skill })}>
              Unarchive
            </button>
          ) : (
            <button className="btn primary" onClick={log}>
              <Plus size={17} />
              Log
            </button>
          )}
        </div>
        {skill.objective && (
          <p className="objective">
            <Flag size={17} />
            {skill.objective}
          </p>
        )}
        <div className="detail-level">
          <strong>Level {number(p.level)}</strong> · {duration(total)} practiced{' '}
          <Meter value={p.ratio} />
          <span>
            {duration(p.remaining)} to level {number(p.level + 1)}
          </span>
        </div>
      </section>
      <div className="columns detail-cols">
        <div className="stack">
          {last?.next && (
            <section className="card return">
              <div>
                <h3>Next step</h3>
                <p>{last.next}</p>
              </div>
            </section>
          )}
          <section className="card padded">
            <h2>Practice history</h2>
            {list.length ? (
              <Entries items={list.slice().reverse()} />
            ) : (
              <Empty
                title="No sessions yet"
                body="Your minutes, results and notes will be kept together here."
              >
                {!skill.archived && (
                  <button className="btn primary" onClick={log}>
                    Log practice
                  </button>
                )}
              </Empty>
            )}
          </section>
        </div>
        <aside className="stack">
          <section className="card padded replays">
            <h2>Replay challenges</h2>
            <p>Use the same task and conditions each time to see what changes.</p>
            {challenges.slice(0, limit).map((ch) => (
              <ChallengeLink key={ch.id} challenge={ch} />
            ))}
            {challenges.length > limit && (
              <button className="more" onClick={() => setLimit(limit + 8)}>
                More challenges
              </button>
            )}
            {!skill.archived && (
              <button
                className="btn tint wide"
                onClick={() => show({ kind: 'log', skillId: skill.id, challengeId: 'new' })}
              >
                <Plus size={17} />
                New challenge
              </button>
            )}
          </section>
          <section className="card padded">
            <h2>Milestones</h2>
            <div className="milestones">
              {list[0] && (
                <p>
                  First practice <b>{dateLabel(list[0].date)}</b>
                </p>
              )}
              <p>
                Active days <b>{number(new Set(list.map((e) => e.date)).size)}</b>
              </p>
              <p>
                Sessions <b>{number(list.length)}</b>
              </p>
              <p>
                Breakthroughs <b>{number(list.filter((e) => e.breakthrough).length)}</b>
              </p>
            </div>
          </section>
        </aside>
      </div>
    </>
  );
}

export function ChallengeLink({ challenge: ch }: { challenge: Challenge }) {
  const { index, show } = useApp();
  const attempts = index.attempts.get(ch.id)!;
  const a = attempts[0],
    b = attempts.at(-1)!;
  return (
    <button className="challenge-link" onClick={() => show({ kind: 'replay', challenge: ch })}>
      <Repeat2 size={19} />
      <span className="grow">
        <b>{ch.prompt}</b>
        <span className="sub">
          {attempts.length === 1 ? '1 attempt' : number(attempts.length) + ' attempts'}
          {b.result !== null &&
            a.result !== null &&
            ' · ' +
              (attempts.length > 1 ? number(a.result) + ' → ' : '') +
              number(b.result) +
              ' ' +
              ch.unit}
        </span>
      </span>
      <ChevronRight size={17} />
    </button>
  );
}

export function Replay({ ch }: { ch: Challenge }) {
  const { index, show } = useApp();
  const attempts = index.attempts.get(ch.id)!;
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(attempts.length - 1);
  const [count, setCount] = useState(4);
  const a = attempts[start],
    b = attempts[end];
  const result = compare(index, ch, a, b);
  const skill = index.skills.get(ch.skillId)!;
  const notes = result.between.filter((e) => e.note);
  function attempt(e: Entry, first: boolean) {
    const value = first ? start : end;
    return (
      <section className="attempt">
        {attempts.length > 100 ? (
          <label>
            {first ? 'From' : 'To'} · #{value + 1} · {dateLabel(e.date)}
            <input
              type="range"
              min={first ? 0 : start + 1}
              max={first ? end - 1 : attempts.length - 1}
              value={value}
              aria-valuetext={dateLabel(e.date) + ' · attempt ' + (value + 1)}
              onChange={(ev) => {
                (first ? setStart : setEnd)(Number(ev.target.value));
                setCount(4);
              }}
            />
          </label>
        ) : attempts.length > 1 ? (
          <label>
            {first ? 'From' : 'To'}
            <select
              value={value}
              onChange={(ev) => {
                (first ? setStart : setEnd)(Number(ev.target.value));
                setCount(4);
              }}
            >
              {attempts.map((item, i) => (
                <option key={item.id} value={i} disabled={first ? i >= end : i <= start}>
                  #{i + 1} · {dateLabel(item.date)}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <b>{dateLabel(e.date)}</b>
        )}
        {e.result !== null && (
          <strong>
            {number(e.result)} <small>{ch.unit}</small>
          </strong>
        )}
        {e.note && <p className="preserve">{e.note}</p>}
        <button className="text-btn" onClick={() => show({ kind: 'entry', entry: e })}>
          View entry
          <ChevronRight size={14} />
        </button>
      </section>
    );
  }
  return (
    <Modal title="Challenge replay">
      <div className="stack">
        <div className="skill-line">
          <MarkIcon icon={skill.icon} />
          <div>
            <p>{skill.name}</p>
            <h3>{ch.prompt}</h3>
          </div>
        </div>
        {attempts.length === 1 ? (
          <>
            {attempt(a, true)}
            <p>This is your baseline. Repeat the same challenge to compare results.</p>
          </>
        ) : (
          <>
            <div className={ch.direction === 'words' ? 'stack' : 'two attempts'}>
              {attempt(a, true)}
              {attempt(b, false)}
            </div>
            {result.change !== null && (
              <div className="difference">
                <strong>
                  {result.change > 0 ? '+' : ''}
                  {number(result.change)} {ch.unit}
                </strong>{' '}
                ·{' '}
                {result.improved
                  ? 'Improved result'
                  : result.change === 0
                    ? 'Same result'
                    : ch.direction === 'down'
                      ? 'Lower is better'
                      : 'Higher is better'}
              </div>
            )}
            <section className="between">
              <h3>Between these attempts</h3>
              <p>
                {number(result.gap)} {result.gap === 1 ? 'day' : 'days'} apart ·{' '}
                {duration(result.minutes)} across {number(result.between.length)} other {skill.name}{' '}
                {result.between.length === 1 ? 'session' : 'sessions'}
              </p>
              {notes.slice(0, count).map((e) => (
                <blockquote key={e.id}>
                  <b>{dateLabel(e.date)}</b>
                  {e.note}
                </blockquote>
              ))}
              {notes.length > count && (
                <button className="text-btn" onClick={() => setCount(count + 6)}>
                  More notes
                </button>
              )}
              <p className="fine">
                These are your recorded results. Changes in conditions or difficulty can affect the
                comparison.
              </p>
            </section>
          </>
        )}
        {!skill.archived && (
          <button
            className="btn primary wide"
            onClick={() => show({ kind: 'log', skillId: skill.id, challengeId: ch.id })}
          >
            Log another attempt
            <ArrowRight size={17} />
          </button>
        )}
      </div>
    </Modal>
  );
}
