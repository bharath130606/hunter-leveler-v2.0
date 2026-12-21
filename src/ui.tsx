import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useId,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import {
  CodeXml,
  Dumbbell,
  MessagesSquare,
  BookOpen,
  Guitar,
  PencilLine,
  Footprints,
  Languages,
  FlaskConical,
  ChessKnight,
  Camera,
  Leaf,
  Brain,
  Coffee,
  Star,
  Compass,
  X,
  ChevronRight,
  Gem,
  Flag,
  Repeat2,
  Plus,
  MoveRight,
  MountainSnow,
} from 'lucide-react';
import type { Book, Skill, Mark, Entry, Challenge } from './model.ts';
import type { Index } from './progress.ts';
import type { WriteMode } from './vault.ts';
import { duration, progress, number } from './progress.ts';
import { when } from './dates.ts';

export const presets: Pick<Skill, 'name' | 'icon'>[] = [
  { name: 'Programming', icon: 'code' },
  { name: 'Strength training', icon: 'activity' },
  { name: 'Communication', icon: 'message' },
  { name: 'Reading', icon: 'book' },
  { name: 'Guitar', icon: 'guitar' },
  { name: 'Drawing', icon: 'pencil' },
];
export const marks = {
  code: CodeXml,
  activity: Dumbbell,
  message: MessagesSquare,
  book: BookOpen,
  guitar: Guitar,
  pencil: PencilLine,
  run: Footprints,
  globe: Languages,
  flask: FlaskConical,
  chess: ChessKnight,
  camera: Camera,
  leaf: Leaf,
  brain: Brain,
  coffee: Coffee,
  star: Star,
  compass: Compass,
};
export type Page = 'Today' | 'Skills' | 'Journal' | 'Journey';
export type LogConfig = {
  kind: 'log';
  skillId?: string;
  entry?: Entry;
  challengeId?: string;
  starter?: Pick<Skill, 'name' | 'icon'>;
};
export type Panel =
  | LogConfig
  | { kind: 'skill'; skill?: Skill }
  | { kind: 'settings' | 'levels' }
  | { kind: 'entry'; entry: Entry }
  | { kind: 'delete'; entry: Entry }
  | { kind: 'archive'; skill: Skill }
  | { kind: 'replay'; challenge: Challenge }
  | { kind: 'restore'; book: Book; source: 'backup' | 'rescue' | 'previous' }
  | { kind: 'reward'; entry: Entry; before: number; beforeSkill: number; first: boolean };
export type Notice = { text: string; undo?: boolean; log?: string };
export type Controller = {
  book: Book;
  index: Index;
  today: string;
  clock: Date;
  page: Page;
  skillId: string;
  busy: boolean;
  error: string;
  show: (modal: Panel | null) => void;
  go: (page: Page, id?: string) => void;
  save: (book: Book, notice: Notice, mode?: WriteMode, reward?: Panel) => Promise<void>;
  setError: (s: string) => void;
  exportJournal: () => Promise<void>;
  previous: boolean;
  rescue: boolean;
  review: (key: 'previous' | 'rescue') => void;
  offline: { status: string; canActivate: boolean };
};
export const Context = createContext<Controller | null>(null);
export const useApp = () => useContext(Context)!;

export function MarkIcon({ icon, small = false }: { icon: Mark; small?: boolean }) {
  const Icon = marks[icon];
  return (
    <span className={'mark ' + icon + (small ? ' small' : '')}>
      <Icon strokeWidth={1.9} aria-hidden="true" />
    </span>
  );
}
export function Meter({ value }: { value: number }) {
  return (
    <span className="meter" aria-hidden="true">
      <span style={{ width: Math.max(0, Math.min(value * 100, 100)) + '%' }} />
    </span>
  );
}
export function Backdrop({
  title,
  children,
  onClose,
  busy,
  problem,
  art = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  busy: boolean;
  problem: string;
  art?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const error = useRef<HTMLDivElement>(null);
  const id = useId();
  const closer = useRef(onClose);
  closer.current = onClose;
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const start = el.querySelector<HTMLElement>('[data-start]');
    if (start) start.focus({ preventScroll: true });
    return () => el.close();
  }, []);
  useEffect(() => {
    if (problem) error.current?.scrollIntoView({ block: 'nearest' });
  }, [problem]);
  return (
    <dialog
      ref={dialog}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) closer.current();
      }}
      onClick={(e) => {
        if (e.target === dialog.current && !busy) {
          const b = dialog.current.getBoundingClientRect();
          if (
            e.clientX < b.left ||
            e.clientX > b.right ||
            e.clientY < b.top ||
            e.clientY > b.bottom
          )
            onClose();
        }
      }}
      className={art ? 'art-dialog' : ''}
    >
      {art && <div className="art-strip" />}
      <div className="dialog-head">
        <h2 id={id}>{title}</h2>
        <button
          type="button"
          className="icon-btn"
          onClick={onClose}
          aria-label="Close"
          disabled={busy}
        >
          <X size={21} />
        </button>
      </div>
      <div className="dialog-body">
        {children}
        {problem && (
          <div role="alert" className="error" ref={error}>
            {problem}
          </div>
        )}
      </div>
    </dialog>
  );
}
export function Modal({
  title,
  children,
  art = false,
}: {
  title: string;
  children: ReactNode;
  art?: boolean;
}) {
  const { busy, show, error } = useApp();
  return (
    <Backdrop title={title} art={art} problem={error} busy={busy} onClose={() => show(null)}>
      {children}
    </Backdrop>
  );
}
export function Actions({
  label,
  danger = false,
  children,
}: {
  label: string;
  danger?: boolean;
  children?: ReactNode;
}) {
  const { busy, show } = useApp();
  return (
    <div className="actions">
      {children ?? (
        <button type="button" className="btn secondary" disabled={busy} onClick={() => show(null)}>
          Cancel
        </button>
      )}
      <button type="submit" className={'btn primary' + (danger ? ' danger' : '')} disabled={busy}>
        {busy ? 'Saving…' : label}
      </button>
    </div>
  );
}
export function Heading({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
export function NewSkill() {
  const { show } = useApp();
  return (
    <button className="btn secondary compact" onClick={() => show({ kind: 'skill' })}>
      <Plus size={17} />
      New skill
    </button>
  );
}
export function SkillCard({ skill }: { skill: Skill }) {
  const { index, show, go, today, page } = useApp();
  const items = index.groups.get(skill.id)!;
  const last = items.at(-1);
  const highlight = page === 'Today' && index.active[0] === skill;
  const next = highlight ? '' : last?.next;
  const total = items.reduce((n, e) => n + e.minutes, 0);
  const p = progress(total);
  return (
    <article className="card skill-card">
      <div className="skill-line">
        <button className="skill-link" onClick={() => go('Skills', skill.id)}>
          <MarkIcon icon={skill.icon} />
          <span className="skill-copy">
            <span className="skill-title">{skill.name}</span>
            <span className="sub">
              Level {number(p.level)}
              <i /> {duration(total)} total
            </span>
          </span>
        </button>
        {skill.archived ? (
          <button
            className="btn secondary compact"
            onClick={() => show({ kind: 'archive', skill })}
          >
            Unarchive
          </button>
        ) : (
          <button
            className="btn tint compact"
            onClick={() => show({ kind: 'log', skillId: skill.id })}
            aria-label={'Log ' + skill.name}
          >
            <Plus size={16} />
            Log
          </button>
        )}
      </div>
      <div className="skill-track">
        <Meter value={p.ratio} />
        <span>
          {duration(p.remaining)} to level {number(p.level + 1)}
        </span>
      </div>
      {(next || skill.objective || (last && !highlight)) && (
        <div className="skill-tip">
          <span className="truncate">
            {next ? (
              <>
                <MoveRight size={16} />
                {next}
              </>
            ) : skill.objective ? (
              <>
                <Flag size={15} />
                {skill.objective}
              </>
            ) : (
              <>Last practiced {when(last!.date, today)}</>
            )}
          </span>
        </div>
      )}
    </article>
  );
}
export function EntryRow({ entry: e, showDate = true }: { entry: Entry; showDate?: boolean }) {
  const { index, today, show } = useApp();
  const skill = index.skills.get(e.skillId)!;
  const challenge = e.challengeId ? index.challenges.get(e.challengeId) : undefined;
  return (
    <button className="entry" onClick={() => show({ kind: 'entry', entry: e })}>
      <MarkIcon icon={skill.icon} small />
      <span className="entry-middle">
        <span className="entry-name">{skill.name}</span>
        <span className="sub">
          {showDate && when(e.date, today)}
          {e.breakthrough && (
            <span className="special">
              <Gem size={14} />
              Breakthrough
            </span>
          )}
          {challenge && (
            <span className="green">
              <Repeat2 size={15} />
              {e.result !== null ? number(e.result) + ' ' + challenge.unit : 'Replay'}
            </span>
          )}
        </span>
        {(e.note || challenge) && <span className="excerpt">{e.note || challenge?.prompt}</span>}
      </span>
      <b>{duration(e.minutes)}</b>
      <ChevronRight size={16} className="muted" />
    </button>
  );
}
export function Entries({ items, step = 15 }: { items: Entry[]; step?: number }) {
  const [count, setCount] = useState(step);
  return (
    <div className="entries">
      {items.slice(0, count).map((e) => (
        <EntryRow key={e.id} entry={e} />
      ))}
      {count < items.length && (
        <button className="more" onClick={() => setCount(count + step)}>
          Show more ({number(items.length - count)} left)
        </button>
      )}
    </div>
  );
}
export function Empty({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <MountainSnow size={35} strokeWidth={1.4} />
      <h3>{title}</h3>
      <p>{body}</p>
      {children}
    </div>
  );
}
