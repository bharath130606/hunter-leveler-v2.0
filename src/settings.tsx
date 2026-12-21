import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  Download,
  Upload,
  Undo2,
  ShieldCheck,
  RotateCcw,
  HardDrive,
  MountainSnow,
} from 'lucide-react';
import { changeEntry, limit, readBackup, upsertSkill } from './model.ts';
import type { Book } from './model.ts';
import { commit, copy, download, message } from './vault.ts';
import type { Snapshot } from './vault.ts';
import { number, duration, progress, sum } from './progress.ts';
import { dateLabel, localDay, addDays } from './dates.ts';
import { Actions, Modal, useApp } from './ui.tsx';
import type { Panel } from './ui.tsx';

function ImportFile({
  preview,
  report,
}: {
  preview: (book: Book) => void;
  report: (message: string) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [checking, check] = useState(false);
  async function inspect(file: File) {
    report('');
    check(true);
    try {
      if (file.size > limit.bytes) throw new Error('Backup must be 64 MiB or smaller.');
      const text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
      if (ref.current) preview(readBackup(text, addDays(localDay(), 2)));
    } catch (error) {
      if (ref.current) report(message(error));
    } finally {
      check(false);
    }
  }
  return (
    <>
      <input
        aria-label="Choose backup"
        hidden
        ref={ref}
        type="file"
        accept=".json,application/json"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void inspect(file);
          e.target.value = '';
        }}
      />
      <button
        type="button"
        className="btn secondary"
        disabled={checking}
        onClick={() => ref.current?.click()}
      >
        <Upload size={17} />
        {checking ? 'Checking…' : 'Import backup'}
      </button>
    </>
  );
}

export function Settings() {
  const { book, show, save, previous, rescue, review, exportJournal, setError, offline, busy } =
    useApp();
  const [name, setName] = useState(book.name);
  const [goal, setGoal] = useState(book.goal ? String(book.goal) : '');
  const [persisted, status] = useState('');
  const [updating, setUpdating] = useState(false);
  async function activate() {
    if (name !== book.name || Number(goal) !== book.goal) {
      setError('Save or discard your settings changes before reloading.');
      return;
    }
    setError('');
    setUpdating(true);
    const service = navigator.serviceWorker;
    const channel = new MessageChannel();
    const reload = () => location.reload();
    function cleanup() {
      channel.port1.close();
      service.removeEventListener('controllerchange', reload);
      clearTimeout(timeout);
      setUpdating(false);
    }
    const timeout = setTimeout(() => {
      cleanup();
      setError('Could not activate the update. Close all tabs and reopen Cairn.');
    }, 12000);
    try {
      const reg = await service.ready;
      if (!reg.waiting) {
        cleanup();
        setError('No waiting update. Close all tabs and reopen Cairn.');
        return;
      }
      service.addEventListener('controllerchange', reload, { once: true });
      channel.port1.onmessage = ({ data }) => {
        if (data !== 'activating') {
          cleanup();
          setError(String(data));
        }
      };
      reg.waiting.postMessage('cairn:activate', [channel.port2]);
    } catch (error) {
      cleanup();
      setError(message(error));
    }
  }
  async function persist() {
    try {
      const granted = await navigator.storage.persist();
      status(
        granted
          ? 'The browser granted persistent storage. Keep making backups.'
          : 'The browser declined persistent storage. Keep independent backups.',
      );
    } catch {
      status('Persistent storage is unavailable in this browser.');
    }
  }
  return (
    <Modal title="Settings">
      <div className="stack">
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault();
            void save(
              { ...book, name: name.trim(), goal: Number(goal) },
              { text: 'Settings saved', undo: true },
            );
          }}
        >
          <label>
            Your name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={limit.name}
            />
          </label>
          <label>
            Weekly goal in minutes <small>Optional</small>
            <input
              type="number"
              inputMode="numeric"
              placeholder="No goal"
              value={goal}
              min={0}
              max={10080}
              onChange={(e) => setGoal(e.target.value)}
            />
          </label>
          <p className="fine">
            Monday to Sunday. Leave blank for no goal. Missing a week never costs you progress.
          </p>
          <button type="submit" className="btn primary wide" disabled={busy}>
            Save settings
          </button>
        </form>
        <section className="storage">
          <h3>
            <HardDrive size={19} /> Backups &amp; recovery
          </h3>
          <p>
            Saved in this browser only. Clearing site data can erase your journal. Export regularly
            and keep the JSON file somewhere private. To switch devices, import that file on the
            other device.
          </p>
          <div className="backup-btns">
            <button className="btn secondary" onClick={exportJournal}>
              <Download size={17} />
              Export backup
            </button>
            <ImportFile
              preview={(candidate) => show({ kind: 'restore', book: candidate, source: 'backup' })}
              report={setError}
            />
          </div>
          {previous && (
            <button className="text-btn" onClick={() => review('previous')}>
              <Undo2 size={17} />
              Undo last change
            </button>
          )}
          {rescue && (
            <button className="text-btn" onClick={() => review('rescue')}>
              <RotateCcw size={17} />
              Review pre-import copy
            </button>
          )}
        </section>
        <section className="storage">
          <h3>
            <ShieldCheck size={19} /> Offline access
          </h3>
          <p>{offline.status}</p>
          {offline.canActivate && (
            <button className="btn secondary" disabled={updating || busy} onClick={activate}>
              {updating ? 'Activating…' : 'Apply update and reload'}
            </button>
          )}
          {navigator.storage && 'persist' in navigator.storage && (
            <button className="text-btn" onClick={persist}>
              Request persistent storage
            </button>
          )}
          {persisted && <p role="status">{persisted}</p>}
          <p className="fine">
            No accounts or sync. Other sites on this same origin can access browser storage. Backups
            contain all saved settings, skills, sessions and challenges in plain text.
          </p>
        </section>
        <div className="row foot">
          <button className="text-btn" onClick={() => show({ kind: 'levels' })}>
            How levels work
          </button>
          <a href="./licenses.txt" target="_blank" rel="noopener">
            Licenses
          </a>
        </div>
      </div>
    </Modal>
  );
}

function Summary({ book, title }: { book: Book; title: string }) {
  const total = sum(book.entries);
  const last = book.entries.reduce((latest, e) => (e.date > latest ? e.date : latest), '');
  const quantity = (n: number, noun: string) => number(n) + ' ' + noun + (n === 1 ? '' : 's');
  return (
    <div className="summary-copy">
      <b>
        {title} · {book.name}
      </b>
      <p>
        {quantity(book.skills.length, 'skill')} · {quantity(book.entries.length, 'session')} ·{' '}
        {duration(total)} · Level {number(progress(total).level)}
      </p>
      <p>
        {quantity(book.challenges.length, 'challenge')} ·{' '}
        {quantity(book.entries.filter((e) => e.breakthrough).length, 'breakthrough')}
      </p>
      <p className="fine">{last ? 'Latest session · ' + dateLabel(last) : 'No sessions yet'}</p>
    </div>
  );
}
type ConfirmPanel = Extract<Panel, { kind: 'restore' | 'delete' | 'archive' }>;
export function Confirm({ panel }: { panel: ConfirmPanel }) {
  const { book, save, index } = useApp();
  let title: string,
    label: string,
    body,
    changed: Book,
    success: string,
    mode: 'save' | 'replace' | 'undo' = 'save';
  if (panel.kind === 'archive') {
    const { skill } = panel;
    label = skill.archived ? 'Unarchive' : 'Archive';
    title = label + ' skill?';
    body = (
      <p>
        {skill.name}{' '}
        {skill.archived
          ? 'will return to your active skills.'
          : 'will be hidden from daily practice. All sessions, levels and challenges stay in your journal.'}
      </p>
    );
    changed = upsertSkill(book, { ...skill, archived: !skill.archived });
    success = skill.archived ? 'Skill restored' : 'Skill archived';
  } else if (panel.kind === 'delete') {
    const { entry: e } = panel;
    title = 'Delete this practice?';
    label = 'Delete practice';
    body = (
      <p>
        This removes {duration(e.minutes)} from {index.skills.get(e.skillId)!.name} on{' '}
        {dateLabel(e.date)} and recalculates your levels. A challenge disappears if its last attempt
        is deleted.
      </p>
    );
    changed = changeEntry(book, e.id);
    success = 'Practice deleted';
  } else {
    const undo = panel.source === 'previous';
    const source = { backup: 'Backup file', previous: 'Previous save', rescue: 'Pre-import copy' }[
      panel.source
    ];
    title = undo ? 'Undo last change?' : 'Restore backup?';
    label = undo ? 'Undo change' : 'Replace journal';
    mode = undo ? 'undo' : 'replace';
    success = undo ? 'Change undone' : 'Journal restored';
    changed = panel.book;
    body = (
      <div className="stack">
        <Summary title="Current journal" book={book} />
        <Summary title={source} book={changed} />
        <p>
          {undo
            ? 'This returns to the previous save. There is no redo.'
            : 'This replaces this device’s journal, including settings. Records won’t merge. A copy of the current journal will replace any earlier pre-import copy in Settings.'}
        </p>
      </div>
    );
  }
  function confirm(e: FormEvent) {
    e.preventDefault();
    void save(changed, { text: success, undo: mode !== 'undo' }, mode);
  }
  return (
    <Modal title={title}>
      <form onSubmit={confirm}>
        {body}
        <Actions label={label} danger={panel.kind !== 'archive'} />
      </form>
    </Modal>
  );
}
export function Levels() {
  const { index, show } = useApp();
  const p = progress(index.total);
  return (
    <Modal title="How levels work">
      <div className="stack">
        <div className="level-sample">
          <MountainSnow size={30} />
          <strong>Level {number(p.level)}</strong>
          <span>{duration(index.total)} total</span>
        </div>
        <p>
          Each minute of practice counts once toward that skill and once toward your overall level.
          Time shows effort. You decide when an ability has changed.
        </p>
        <div className="milestones">
          <p>
            Level 2 <b>30m total</b>
          </p>
          <p>
            Level 3 <b>1h 30m total</b>
          </p>
          <p>
            Level 4 <b>3h total</b>
          </p>
        </div>
        <p>
          At level N, the next level takes N × 30 more minutes, capped at 25 hours per level.
          There’s no final level or time penalty. Corrections recalculate your totals.
        </p>
        <h3>Look beyond hours</h3>
        <p>
          Mark a breakthrough when you do something new. For a replay, set a repeatable task like
          “Explain recursion without notes” and compare written or numeric results over time.
        </p>
        <button className="btn primary" onClick={() => show(null)}>
          Got it
        </button>
      </div>
    </Modal>
  );
}

export function Recovery({ db, seen }: { db: IDBDatabase; seen: Snapshot }) {
  const [error, report] = useState('');
  const [candidate, preview] = useState<Book>();
  const [busy, saving] = useState(false);
  async function recover() {
    if (!candidate || busy) return;
    saving(true);
    try {
      await commit(db, seen, candidate, 'recover');
      location.reload();
    } catch (err) {
      report(message(err));
      saving(false);
    }
  }
  return (
    <main className="rescue card stack">
      <h1>Journal needs recovery</h1>
      <p role="alert">{seen.problem}</p>
      <p>
        Editing is paused to protect your data. Save the unreadable record first, then review a
        previous save or import an independent backup.
      </p>
      <button
        className="btn secondary"
        onClick={() =>
          download(
            typeof seen.raw === 'string' ? seen.raw : JSON.stringify(seen.raw ?? null),
            'cairn-unreadable.json',
          )
        }
      >
        Download unreadable record
      </button>
      {seen.previous && (
        <button
          className="text-btn"
          onClick={() =>
            copy(db, 'previous')
              .then(preview)
              .catch((e) => report(message(e)))
          }
        >
          Review previous save
        </button>
      )}
      {seen.rescue && (
        <button
          className="text-btn"
          onClick={() =>
            copy(db, 'rescue')
              .then(preview)
              .catch((e) => report(message(e)))
          }
        >
          Review pre-import copy
        </button>
      )}
      <ImportFile preview={preview} report={report} />
      {candidate && (
        <>
          <Summary title="Recovery copy" book={candidate} />
          <button className="btn primary danger" disabled={busy} onClick={recover}>
            Replace damaged journal
          </button>
        </>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </main>
  );
}
