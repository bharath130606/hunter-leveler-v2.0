import { useMemo, useState } from 'react';
import {
  SlidersHorizontal,
  Search,
  Pencil,
  Trash2,
  Gem,
  MoveRight,
  ChevronRight,
  Plus,
} from 'lucide-react';
import { dateLabel, validDay } from './dates.ts';
import { duration, sum, number } from './progress.ts';
import type { Entry } from './model.ts';
import { Heading, Empty, Entries, MarkIcon, Modal, useApp } from './ui.tsx';
import { ChallengeLink } from './skills.tsx';

export function Journal() {
  const { book, index, show, skillId, today } = useApp();
  const [query, setQuery] = useState('');
  const [type, setType] = useState('');
  const [skill, setSkill] = useState('');
  const [from, setFrom] = useState(validDay(skillId) ? skillId : '');
  const [to, setTo] = useState(from);
  const [expanded, setExpanded] = useState(!!from);
  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return index.list
      .filter((e) => {
        if ((skill && e.skillId !== skill) || (from && e.date < from) || (to && e.date > to))
          return false;
        if ((type === 'gems' && !e.breakthrough) || (type === 'tests' && !e.challengeId))
          return false;
        if (!needle) return true;
        return [
          e.note,
          e.next,
          index.skills.get(e.skillId)?.name,
          e.challengeId && index.challenges.get(e.challengeId)?.prompt,
        ].some((v) => v?.toLowerCase().includes(needle));
      })
      .reverse();
  }, [index, query, type, skill, from, to]);
  function clear() {
    setType('');
    setFrom('');
    setTo('');
    setSkill('');
    setQuery('');
  }
  const filtered = !!(from || to || skill || type || query);
  return (
    <>
      <Heading title="Journal" subtitle="Your practice, one session at a time." />
      {!book.entries.length && !filtered ? (
        <section className="card">
          <Empty
            title="Write the first entry"
            body="Each practice session becomes a page in your history. You can add notes, corrections and results here."
          >
            <button className="btn primary" onClick={() => show({ kind: 'log' })}>
              <Plus size={17} />
              Log your first session
            </button>
          </Empty>
        </section>
      ) : (
        <>
          <div className="filters">
            <label className="search">
              <Search size={18} />
              <input
                type="search"
                aria-label="Search journal"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search journal"
              />
            </label>
            <button
              className="btn secondary"
              onClick={() => setExpanded(!expanded)}
              aria-expanded={expanded}
            >
              <SlidersHorizontal size={17} />
              Filters{type || skill || from || to ? ' •' : ''}
            </button>
          </div>
          {expanded && (
            <section className="card filter-grid">
              <label>
                Skill
                <select value={skill} onChange={(e) => setSkill(e.target.value)}>
                  <option value="">All skills</option>
                  {book.skills.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Show
                <select value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="">All sessions</option>
                  <option value="gems">Breakthroughs</option>
                  <option value="tests">Challenges</option>
                </select>
              </label>
              <label>
                From
                <input
                  type="date"
                  value={from}
                  min="1900-01-01"
                  max={to || today}
                  onChange={(e) => setFrom(e.target.value)}
                />
              </label>
              <label>
                To
                <input
                  type="date"
                  value={to}
                  min={from || '1900-01-01'}
                  max={today}
                  onChange={(e) => setTo(e.target.value)}
                />
              </label>
            </section>
          )}
          <div className="result-line">
            <b>
              {number(results.length)} {results.length === 1 ? 'session' : 'sessions'} ·{' '}
              {duration(sum(results))}
            </b>
            {filtered && (
              <button className="text-btn" onClick={clear}>
                Clear filters
              </button>
            )}
          </div>
          <section className="card journal">
            {results.length ? (
              <Entries
                key={JSON.stringify([query, skill, type, from, to])}
                items={results}
                step={25}
              />
            ) : (
              <Empty
                title="No sessions found"
                body={
                  from && to && from > to
                    ? 'Choose an end date after the start.'
                    : 'Try another date or clear the filters.'
                }
              />
            )}
          </section>
        </>
      )}
    </>
  );
}

export function EntryView({ entry: e }: { entry: Entry }) {
  const { show, index, go } = useApp();
  const s = index.skills.get(e.skillId)!;
  const ch = e.challengeId ? index.challenges.get(e.challengeId) : null;
  return (
    <Modal title="Practice entry">
      <div className="stack">
        <button className="skill-link" onClick={() => go('Skills', s.id)}>
          <MarkIcon icon={s.icon} />
          <span className="grow">
            <strong>{s.name}</strong>
            <span className="sub">
              {dateLabel(e.date)} · {duration(e.minutes)}
            </span>
          </span>
          <ChevronRight size={18} />
        </button>
        {e.breakthrough && (
          <span className="special">
            <Gem size={17} />
            Breakthrough
          </span>
        )}
        {e.note && <p className="preserve dark">{e.note}</p>}
        {e.next && (
          <div className="carry">
            <b>
              <MoveRight size={16} /> Next step
            </b>
            <p>{e.next}</p>
          </div>
        )}
        {ch && (
          <div>
            {e.result !== null && (
              <p>
                Result · {number(e.result)} {ch.unit}
              </p>
            )}
            <ChallengeLink challenge={ch} />
          </div>
        )}
        <div className="actions">
          <button className="text-btn red" onClick={() => show({ kind: 'delete', entry: e })}>
            <Trash2 size={16} />
            Delete
          </button>
          <button className="btn primary" onClick={() => show({ kind: 'log', entry: e })}>
            <Pencil size={16} />
            Edit practice
          </button>
        </div>
      </div>
    </Modal>
  );
}
