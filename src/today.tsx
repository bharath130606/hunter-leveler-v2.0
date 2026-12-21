import {
  CalendarDays,
  ChevronRight,
  Info,
  Plus,
  Target,
  ArrowRight,
  MountainSnow,
  Check,
  Clock3,
  Flag,
} from 'lucide-react';
import { addDays, dateLabel, distance, greeting, monday } from './dates.ts';
import { week, duration, number, progress } from './progress.ts';
import { MarkIcon, Meter, SkillCard, NewSkill, presets, EntryRow, useApp } from './ui.tsx';

export function Starters() {
  const { show, book } = useApp();
  const options = presets.filter(
    (p) => !book.skills.some((s) => s.name.toLowerCase() === p.name.toLowerCase()),
  );
  return (
    <section className="card starters">
      <h3>What would you like to practice?</h3>
      <p>Pick a skill to log your first session, or create your own.</p>
      <div className="choices">
        {options.map((item) => (
          <button key={item.icon} onClick={() => show({ kind: 'log', starter: item })}>
            <MarkIcon icon={item.icon} />
            <span>{item.name}</span>
            <Plus size={17} aria-hidden="true" />
          </button>
        ))}
      </div>
    </section>
  );
}

function Hero() {
  const { book, index, clock, today, show } = useApp();
  const p = progress(index.total);
  const last = index.list.at(-1);
  const returning = last && distance(last.date, today) >= 7;
  const hello = returning ? 'Welcome back' : greeting(clock.getHours());
  return (
    <section className="hero">
      <div className="date-line">
        <CalendarDays size={16} />
        {dateLabel(today, 'full')}
      </div>
      <h1 title={book.name} className={book.name.length > 14 ? 'long' : ''}>
        {hello},{' '}
        <span className="person">
          {book.name}
          <span>.</span>
        </span>
      </h1>
      <button
        className="hero-level"
        onClick={() => show({ kind: 'levels' })}
        title="How levels work"
        aria-description="How levels work"
      >
        <span className="emblem">
          <MountainSnow size={24} strokeWidth={1.65} />
        </span>
        <span className="level-lines">
          <span className="level-header">
            <strong>Level {number(p.level)}</strong>
            <span>{duration(index.total)} total</span>
            <Info size={14} />
          </span>
          <Meter value={p.ratio} />
          <span className="level-footer">
            {duration(p.remaining)} to level {number(p.level + 1)}
          </span>
        </span>
      </button>
    </section>
  );
}
function Week() {
  const { today, index, book, show, go } = useApp();
  const days = week(index.days, today);
  const total = days.reduce((n, d) => n + d.minutes, 0);
  const active = days.filter((d) => d.minutes > 0).length;
  const done = book.goal > 0 && total >= book.goal;
  const first = monday(today);
  return (
    <section className="card weekly">
      <div className="weekly-heading">
        <h2>This week</h2>
        <span>
          {dateLabel(first, 'short')} – {dateLabel(addDays(first, 6), 'short')}
        </span>
      </div>
      <div className="week-total">
        <strong>{duration(total)}</strong>
        <span>
          {active} active {active === 1 ? 'day' : 'days'}
        </span>
      </div>
      <div className="week-days">
        {days.map(({ date, minutes }, i) => (
          <button
            key={date}
            className={(date === today ? 'today ' : '') + (minutes ? 'practiced' : '')}
            aria-description={dateLabel(date, 'full') + ', ' + duration(minutes)}
            title={dateLabel(date) + ', ' + duration(minutes)}
            onClick={() => go('Journal', date)}
            disabled={date > today && !minutes}
          >
            <span>{'MTWTFSS'[i]}</span>
            <b>{minutes ? <Check strokeWidth={2.4} size={17} /> : Number(date.slice(-2))}</b>
          </button>
        ))}
      </div>
      <button className="goal" onClick={() => show({ kind: 'settings' })}>
        <span className="row">
          <Target size={19} />
          {!book.goal
            ? 'Set a weekly goal'
            : done
              ? 'Weekly goal reached'
              : duration(total) + ' of ' + duration(book.goal)}
          <ChevronRight size={16} />
        </span>
        {book.goal > 0 && <Meter value={total / book.goal} />}
      </button>
    </section>
  );
}
function ReturnCard() {
  const { show, index, today } = useApp();
  const recent = index.list.findLast((e) => !index.skills.get(e.skillId)!.archived);
  if (!recent) return null;
  const back = distance(recent.date, today) >= 7;
  const skill = index.skills.get(recent.skillId)!;
  if (!recent.next && !back) return null;
  return (
    <div className="return card">
      <div>
        <h3>{back ? 'Pick up where you left off' : 'Next up'}</h3>
        <p>
          <b>{skill.name}</b> ·{' '}
          {recent.next ||
            skill.objective ||
            'Start with a few minutes. Your previous practice is still here.'}
        </p>
      </div>
      <button
        className="btn secondary compact"
        onClick={() => show({ kind: 'log', skillId: skill.id })}
      >
        Resume
        <ArrowRight size={16} />
      </button>
    </div>
  );
}
export function Today() {
  const { index, show, book, go } = useApp();
  const count = index.active.length;
  return (
    <>
      <Hero />
      <div className="columns home">
        <div className="stack">
          <ReturnCard />
          <section>
            <div className="section-line">
              <h2>Your skills</h2>
              <NewSkill />
            </div>
            {count ? (
              <div className="stack skills">
                {index.active.slice(0, 5).map((skill) => (
                  <SkillCard key={skill.id} skill={skill} />
                ))}
                {count > 5 && (
                  <button className="more" onClick={() => go('Skills')}>
                    All {number(count)} skills
                    <ArrowRight size={16} />
                  </button>
                )}
              </div>
            ) : book.skills.length ? (
              <div className="card padded">
                <p>You’ve archived all your skills. You can bring one back any time.</p>
                <button className="text-btn" onClick={() => go('Skills')}>
                  Manage skills
                  <ArrowRight size={16} />
                </button>
              </div>
            ) : (
              <Starters />
            )}
          </section>
        </div>
        <aside className="stack">
          <Week />
          {index.list.length ? (
            <section className="card recent">
              <div className="section-line">
                <h2>Recent practice</h2>
                <button className="text-btn" onClick={() => go('Journal')}>
                  View all
                  <ChevronRight size={16} />
                </button>
              </div>
              {index.list
                .slice(-3)
                .reverse()
                .map((e) => (
                  <EntryRow key={e.id} entry={e} />
                ))}
            </section>
          ) : (
            <section className="tip">
              <div className="note-icon">{count ? <Clock3 /> : <Flag />}</div>
              <div>
                <h3>{count ? 'Your first session' : 'How it works'}</h3>
                <p>
                  {count
                    ? 'Tap Log beside a skill to record time you’ve practiced.'
                    : 'Log time to level up. Replay a challenge to see how your results change.'}
                </p>
                <button className="text-btn" onClick={() => show({ kind: 'levels' })}>
                  See how levels work
                  <ArrowRight size={15} />
                </button>
              </div>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}
