import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  ChevronDown,
  Gem,
  Repeat2,
  Plus,
  Check,
  ArrowRight,
  ArrowUpRight,
  Sparkles,
} from 'lucide-react';
import { changeEntry, icons, limit, uid, upsertSkill } from './model.ts';
import type { Skill, Challenge, Entry, Mark } from './model.ts';
import { duration, progress, sum, number } from './progress.ts';
import { Actions, MarkIcon, Modal, presets, useApp, Meter } from './ui.tsx';
import type { LogConfig, Panel } from './ui.tsx';

export function SkillForm({ skill }: { skill?: Skill }) {
  const { book, save, show } = useApp();
  const [icon, setIcon] = useState<Mark>(skill?.icon ?? 'code');
  const [name, setName] = useState(skill?.name ?? '');
  const [objective, setObjective] = useState(skill?.objective ?? '');
  function submit(e: FormEvent) {
    e.preventDefault();
    const item = {
      id: skill?.id ?? uid(),
      name: name.trim(),
      icon,
      objective: objective.trim(),
      archived: skill?.archived ?? false,
    };
    void save(
      upsertSkill(book, item),
      skill ? { text: 'Skill updated', undo: true } : { text: 'Skill created', log: item.id },
    );
  }
  return (
    <Modal title={skill ? 'Edit skill' : 'New skill'}>
      <form onSubmit={submit} className="form">
        <label>
          Skill name
          <input
            required
            placeholder="e.g. Public speaking"
            data-start
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={limit.skill}
          />
        </label>
        <fieldset>
          <legend>Icon</legend>
          <div className="icons">
            {icons.map((k) => (
              <button
                key={k}
                type="button"
                aria-label={k}
                aria-pressed={icon === k}
                onClick={() => setIcon(k)}
              >
                <MarkIcon icon={k} small />
              </button>
            ))}
          </div>
        </fieldset>
        <label>
          What do you want to be able to do? <small>Optional</small>
          <textarea
            maxLength={limit.next}
            value={objective}
            onChange={(e) => setObjective(e.target.value)}
            placeholder="Give a five-minute talk without notes"
            rows={2}
          />
        </label>
        <Actions label={skill ? 'Save changes' : 'Create skill'}>
          {skill && (
            <button
              type="button"
              className="text-btn"
              onClick={() => show({ kind: 'archive', skill })}
            >
              {skill.archived ? 'Unarchive' : 'Archive'}
            </button>
          )}
        </Actions>
      </form>
    </Modal>
  );
}

type Direction = Challenge['direction'];
export function Practice({ config }: { config: LogConfig }) {
  const { book, index, today, save, setError, busy } = useApp();
  const { entry, starter } = config;
  const [skillId, setSkillId] = useState(
    () =>
      entry?.skillId ??
      config.skillId ??
      (starter
        ? 'new'
        : (index.list.findLast((e) => !index.skills.get(e.skillId)!.archived)?.skillId ??
          index.active[0]?.id ??
          'new')),
  );
  const isNew = skillId === 'new';
  const skill = index.skills.get(skillId);
  const [name, setName] = useState(starter?.name ?? '');
  const [date, setDate] = useState(entry?.date);
  const [minutes, setMinutes] = useState(String(entry?.minutes ?? 30));
  const [note, setNote] = useState(entry?.note ?? '');
  const [next, setNext] = useState(entry?.next ?? '');
  const [nextOpen, setNextOpen] = useState(!!entry?.next);
  const [star, setStar] = useState(entry?.breakthrough ?? false);
  const [challengeId, setChallengeId] = useState(config.challengeId ?? entry?.challengeId ?? '');
  const [prompt, setPrompt] = useState('');
  const [unit, setUnit] = useState('');
  const [direction, setDirection] = useState<Direction>('up');
  const [result, setResult] = useState(entry?.result?.toString() ?? '');
  const choices = book.challenges.filter((ch) => ch.skillId === skillId);
  const ch = index.challenges.get(challengeId);
  const words = (ch?.direction ?? direction) === 'words';
  const challengeNew = challengeId === 'new';
  const icon =
    skill?.icon ??
    presets.find((p) => p.name.toLowerCase() === name.trim().toLowerCase())?.icon ??
    'compass';
  const beforeSkill = sum(index.groups.get(skillId) ?? []);
  const carry = !entry && index.groups.get(skillId)?.at(-1)?.next;
  const needsNote = !!(star || (challengeId && words));
  const lastAttempt =
    entry?.challengeId &&
    entry.challengeId !== challengeId &&
    index.attempts.get(entry.challengeId)?.length === 1;
  const validMinutes = Number.isInteger(+minutes) && +minutes > 0 && +minutes <= 1440;
  function selectChallenge(id: string) {
    setChallengeId(id);
    setResult('');
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if ((date ?? today) > today && date !== entry?.date) {
      setError('Log a session after you practice it.');
      return;
    }
    const target = skill ?? { id: uid(), name: name.trim(), icon, archived: false, objective: '' };
    const challenge = challengeNew
      ? {
          id: uid(),
          skillId: target.id,
          prompt: prompt.trim(),
          direction,
          unit: words ? '' : unit.trim(),
        }
      : ch;
    if (challenge && !words && result === '') {
      setError('Enter your result.');
      return;
    }
    const item: Entry = {
      id: entry?.id ?? uid(),
      skillId: target.id,
      date: date ?? today,
      minutes: Number(minutes),
      note: note.trim(),
      next: next.trim(),
      breakthrough: star,
      challengeId: challenge?.id ?? null,
      result: challenge && !words ? Number(result) : null,
    };
    const updated = changeEntry(
      skill ? book : upsertSkill(book, target),
      item.id,
      item,
      challengeNew ? challenge : undefined,
    );
    const first = !index.list.length;
    const highlight =
      !entry &&
      (first ||
        star ||
        challenge ||
        [beforeSkill, index.total].some(
          (n) => progress(n).level !== progress(n + item.minutes).level,
        ));
    void save(
      updated,
      {
        text: entry ? 'Practice updated' : duration(item.minutes) + ' logged · ' + target.name,
        undo: true,
      },
      'save',
      highlight
        ? { kind: 'reward', entry: item, before: index.total, beforeSkill, first }
        : undefined,
    );
  }
  return (
    <Modal
      title={entry ? 'Edit practice' : config.challengeId ? 'Replay challenge' : 'Log practice'}
    >
      <form
        onSubmit={submit}
        className="form practice"
        onKeyDown={(event) => {
          if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
            event.preventDefault();
            event.currentTarget.requestSubmit();
          }
        }}
      >
        {index.active.length > 0 && (
          <label>
            Skill
            <span className="select-skill">
              <MarkIcon icon={icon} small />
              <select
                value={skillId}
                onChange={(e) => {
                  setSkillId(e.target.value);
                  selectChallenge('');
                }}
              >
                {index.active.map((s) => (
                  <option value={s.id} key={s.id}>
                    {s.name}
                  </option>
                ))}
                {skill?.archived && <option value={skill.id}>{skill.name} (archived)</option>}
                <option value="new">+ New skill</option>
              </select>
            </span>
          </label>
        )}
        {isNew && (
          <label>
            Skill name
            <span className="select-skill">
              <MarkIcon icon={icon} small />
              <input
                required
                data-start={!name || undefined}
                maxLength={limit.skill}
                value={name}
                placeholder="e.g. Programming"
                onChange={(e) => setName(e.target.value)}
              />
            </span>
          </label>
        )}
        {carry && (
          <div className="carry">
            <b>Last time you planned to</b>
            <p>{carry}</p>
          </div>
        )}
        <div className="two">
          <label>
            Minutes
            <input
              data-start={!!(name || skill) || undefined}
              onFocus={(e) => e.target.select()}
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              type="number"
              inputMode="numeric"
              required
              min={1}
              max={1440}
            />
          </label>
          <label>
            Date
            <input
              type="date"
              required
              value={date ?? today}
              min="1900-01-01"
              max={entry && entry.date > today ? entry.date : today}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
        </div>
        <div className="quick">
          {[10, 15, 30, 45, 60].map((n) => (
            <button
              type="button"
              key={n}
              aria-pressed={minutes === String(n)}
              onClick={() => setMinutes(String(n))}
            >
              {n}m
            </button>
          ))}
        </div>
        <label>
          Practice note {!needsNote && <small>Optional</small>}
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={limit.note}
            rows={2}
            required={needsNote}
            placeholder={
              star
                ? 'What can you do now that you couldn’t before?'
                : challengeId && words
                  ? 'What could you do on this attempt?'
                  : 'What did you work on?'
            }
          />
        </label>
        <div className="extras">
          <button
            type="button"
            className="check-btn"
            aria-pressed={star}
            onClick={() => setStar(!star)}
          >
            <Gem size={18} />
            Mark a breakthrough<span className="checkbox">{star && <Check size={15} />}</span>
          </button>
          <button
            type="button"
            className="check-btn"
            aria-expanded={nextOpen}
            onClick={() => setNextOpen(!nextOpen)}
          >
            <ArrowRight size={18} />
            {next ? 'Next step added' : 'Leave a next step'}
            <ChevronDown size={17} />
          </button>
          {nextOpen && (
            <textarea
              aria-label="Next step"
              maxLength={limit.next}
              placeholder="Where should you start next time?"
              value={next}
              onChange={(e) => setNext(e.target.value)}
              rows={2}
            />
          )}
          <button
            type="button"
            className="check-btn"
            aria-expanded={!!challengeId}
            onClick={() => selectChallenge(challengeId ? '' : (choices.at(-1)?.id ?? 'new'))}
          >
            <Repeat2 size={18} />
            {choices.length ? 'Record a challenge attempt' : 'Start a replay challenge'}
            <ChevronDown size={17} />
          </button>
          {!!challengeId && (
            <section className="challenge-form">
              <p>
                Repeat the same task over time. Cairn will compare your attempts and show the
                practice in between.
              </p>
              {choices.length > 0 && (
                <label>
                  Challenge
                  <select value={challengeId} onChange={(e) => selectChallenge(e.target.value)}>
                    {choices.map((s) => (
                      <option value={s.id} key={s.id}>
                        {s.prompt}
                      </option>
                    ))}
                    <option value="new">+ New challenge</option>
                  </select>
                </label>
              )}
              {challengeNew ? (
                <>
                  <label>
                    Repeatable task
                    <input
                      required
                      maxLength={limit.prompt}
                      placeholder="e.g. Solve a fixed set of 10 problems"
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                    />
                  </label>
                  <div className={words ? '' : 'two'}>
                    <label>
                      Compare by
                      <select
                        value={direction}
                        onChange={(e) => setDirection(e.target.value as Direction)}
                      >
                        <option value="up">Higher is better</option>
                        <option value="down">Lower is better</option>
                        <option value="words">Written notes</option>
                      </select>
                    </label>
                    {!words && (
                      <label>
                        Unit
                        <input
                          maxLength={limit.unit}
                          required
                          placeholder="e.g. minutes"
                          value={unit}
                          onChange={(e) => setUnit(e.target.value)}
                        />
                      </label>
                    )}
                  </div>
                </>
              ) : (
                <strong>{ch?.prompt}</strong>
              )}
              {!words && (
                <label>
                  Result {(ch?.unit || unit) && '(' + (ch?.unit || unit) + ')'}
                  <input
                    value={result}
                    type="number"
                    step="0.0001"
                    min="-1000000000"
                    max="1000000000"
                    required
                    onChange={(e) => setResult(e.target.value)}
                  />
                </label>
              )}
              {words && <p>Write your result in the practice note above.</p>}
            </section>
          )}
        </div>
        {lastAttempt && (
          <label className="detach">
            <input type="checkbox" required />
            Remove the last attempt and its challenge from this skill
          </label>
        )}
        <Actions
          label={
            entry ? 'Save changes' : validMinutes ? 'Log ' + duration(+minutes) : 'Log practice'
          }
        />
      </form>
    </Modal>
  );
}

export function Reward({ panel }: { panel: Extract<Panel, { kind: 'reward' }> }) {
  const { show, index } = useApp();
  const { entry: e, before, beforeSkill, first } = panel;
  const skill = index.skills.get(e.skillId)!;
  const ch = e.challengeId ? index.challenges.get(e.challengeId) : undefined;
  const canCompare = ch && index.attempts.get(ch.id)!.length > 1;
  const p = progress(index.total);
  const ps = progress(beforeSkill + e.minutes);
  const leveled = progress(before).level !== p.level;
  const title = e.breakthrough
    ? 'Breakthrough recorded'
    : leveled
      ? 'Level ' + number(p.level) + ' reached'
      : first
        ? 'Your first session'
        : canCompare
          ? 'New attempt recorded'
          : ch
            ? 'Baseline recorded'
            : 'Skill level up';
  return (
    <Modal title={title} art>
      <div className="reward">
        <span className="award-stone" aria-hidden="true">
          {e.breakthrough ? (
            <Gem />
          ) : leveled ? (
            <b style={{ fontSize: p.level >= 10000 ? 11 : p.level > 999 ? 15 : undefined }}>
              {number(p.level)}
            </b>
          ) : ch ? (
            <Repeat2 />
          ) : (
            <Sparkles />
          )}
        </span>
        <div className="skill-line">
          <MarkIcon icon={skill.icon} />
          <div className="grow">
            <h3>{skill.name}</h3>
            <p>
              Level {number(ps.level)} · {duration(beforeSkill + e.minutes)} total
            </p>
          </div>
          <b>+{duration(e.minutes)}</b>
        </div>
        <Meter value={ps.ratio} />
        <p>
          {duration(ps.remaining)} to skill level {number(ps.level + 1)}
        </p>
        {e.breakthrough && <blockquote>{e.note}</blockquote>}
        {ch && (
          <p>
            {canCompare
              ? 'Your previous attempts are ready to compare.'
              : 'Replay “' + ch.prompt + '” from this skill to compare your results.'}
          </p>
        )}
        {!ch && first && (
          <p>
            Every minute counts toward your skill and overall levels. You keep your progress through
            breaks.
          </p>
        )}
        {leveled && title !== 'Level ' + number(p.level) + ' reached' && (
          <strong>Overall level {number(p.level)} reached</strong>
        )}
        <div className="actions">
          <button className="text-btn" onClick={() => show({ kind: 'entry', entry: e })}>
            View entry
            <ArrowUpRight size={16} />
          </button>
          {canCompare ? (
            <button className="btn primary" onClick={() => show({ kind: 'replay', challenge: ch })}>
              Compare attempts
            </button>
          ) : (
            <button className="btn primary" onClick={() => show(null)}>
              Done
              <Check size={17} />
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
export function LogButton() {
  const { show, index, page, skillId } = useApp();
  const target =
    page === 'Skills' && index.active.some((s) => s.id === skillId) ? skillId : undefined;
  return (
    <button
      className="btn primary main-log"
      onClick={() => show({ kind: 'log', skillId: target })}
      aria-keyshortcuts="l"
    >
      <Plus size={19} />
      Log practice<kbd aria-hidden="true">L</kbd>
    </button>
  );
}
