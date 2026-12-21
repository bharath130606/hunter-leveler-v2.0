import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Sun, Layers3, BookOpen, Route, Settings as SettingsIcon, Check, X } from 'lucide-react';
import { Today } from './today.tsx';
import { Skills, Replay } from './skills.tsx';
import { EntryView, Journal } from './journal.tsx';
import { Journey } from './journey.tsx';
import { Practice, Reward, SkillForm, LogButton } from './log.tsx';
import { Settings, Recovery, Confirm, Levels } from './settings.tsx';
import { Context } from './ui.tsx';
import type { Controller, Page, Panel, Notice } from './ui.tsx';
import { indexBook } from './progress.ts';
import { localDay } from './dates.ts';
import { serialize } from './model.ts';
import { load, commit, copy, openVault, message, namespace, Stale, download } from './vault.ts';
import type { Snapshot } from './vault.ts';
import './style.css';

const routes = { Today: Sun, Skills: Layers3, Journal: BookOpen, Journey: Route };
function readRoute(): [Page, string] {
  const [page, id] = location.hash.slice(1).split('/');
  const key = Object.keys(routes).find((k) => k.toLowerCase() === page) as Page | undefined;
  return [key ?? 'Today', id ?? ''];
}
function Overlay({ panel }: { panel: Panel }) {
  switch (panel.kind) {
    case 'log':
      return <Practice config={panel} />;
    case 'reward':
      return <Reward panel={panel} />;
    case 'skill':
      return <SkillForm skill={panel.skill} />;
    case 'settings':
      return <Settings />;
    case 'entry':
      return <EntryView entry={panel.entry} />;
    case 'replay':
      return <Replay ch={panel.challenge} />;
    case 'levels':
      return <Levels />;
    case 'restore':
    case 'archive':
    case 'delete':
      return <Confirm panel={panel} />;
  }
}

function useClock() {
  const [clock, tick] = useState(() => new Date());
  useEffect(() => {
    function refresh() {
      tick(new Date());
    }
    function checkHour() {
      const now = new Date();
      tick((previous) =>
        previous.getHours() !== now.getHours() || localDay(previous) !== localDay(now)
          ? now
          : previous,
      );
    }
    const timer = setInterval(checkHour, 15000);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    window.addEventListener('pageshow', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('pageshow', refresh);
    };
  }, []);
  return clock;
}
function useOffline() {
  const [status, update] = useState('Preparing this device for offline use…');
  const [canActivate, offer] = useState(false);
  useEffect(() => {
    if (!('serviceWorker' in navigator)) {
      update('Offline installation unavailable. Use HTTPS or localhost.');
      return;
    }
    const ready = 'Ready for offline use on this device.';
    const waiting = 'An update is ready. Close all Cairn tabs and reopen to use it.';
    const sw = navigator.serviceWorker;
    if (sw.controller) update(ready);
    sw.addEventListener('controllerchange', () => {
      offer(false);
      update(ready);
    });
    sw.register('./sw.js', { scope: './', updateViaCache: 'none' })
      .then((reg) => {
        function watch() {
          if (reg.waiting && sw.controller) {
            offer(true);
            update(waiting);
          } else if (reg.active && sw.controller) update(ready);
          const pending = reg.installing;
          pending?.addEventListener('statechange', () => {
            if (pending.state === 'installed' && sw.controller) {
              offer(true);
              update(waiting);
            }
            if (pending.state === 'redundant')
              update(
                sw.controller
                  ? 'Update incomplete. Your last offline version is available.'
                  : 'Offline installation failed. Reopen online to retry.',
              );
          });
        }
        watch();
        reg.addEventListener('updatefound', watch);
        window.addEventListener('online', () => {
          reg.update().catch(() => {});
        });
      })
      .catch(() => {
        if (!sw.controller) update('Offline installation failed. Reopen online to retry.');
      });
  }, []);
  return { status, canActivate };
}

function Cairn({ db, initial }: { db: IDBDatabase; initial: Snapshot }) {
  const [state, setState] = useState(initial);
  const book = state.book!;
  const index = useMemo(() => indexBook(book), [book]);
  const clock = useClock();
  const today = localDay(clock);
  const offline = useOffline();
  const [[page, skillId], navigate] = useState(readRoute);
  const [panel, open] = useState<Panel | null>(null);
  const [toast, notice] = useState<Notice | null>(null);
  const [busy, saving] = useState(false);
  const lock = useRef(false);
  const [error, setError] = useState('');
  const [stale, conflict] = useState(false);
  const channel = useRef<BroadcastChannel | null>(null);
  const main = useRef<HTMLElement>(null);
  const show = useCallback((target: Panel | null) => {
    if (lock.current) return;
    setError('');
    notice(null);
    open(target);
  }, []);
  const changeRoute = useCallback(() => {
    if (lock.current) return;
    show(null);
    navigate(readRoute());
    requestAnimationFrame(() => {
      window.scrollTo(0, 0);
      main.current?.focus({ preventScroll: true });
    });
  }, [show]);
  function go(route: Page, id = '') {
    const next = '#' + route.toLowerCase() + (id ? '/' + id : '');
    if (location.hash !== next) location.hash = next;
    else changeRoute();
  }
  useEffect(() => {
    document.title = page + ' · Cairn';
  }, [page]);
  useEffect(() => {
    window.addEventListener('hashchange', changeRoute);
    return () => window.removeEventListener('hashchange', changeRoute);
  }, [changeRoute]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => notice(null), 6500);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    function log(e: KeyboardEvent) {
      if (
        e.key.toLowerCase() === 'l' &&
        !e.altKey &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.repeat &&
        !panel &&
        !stale &&
        !(e.target as HTMLElement).closest('input,select,textarea,button[contenteditable]')
      ) {
        e.preventDefault();
        show({
          kind: 'log',
          skillId:
            page === 'Skills' && index.active.some((s) => s.id === skillId) ? skillId : undefined,
        });
      }
    }
    document.addEventListener('keydown', log);
    return () => document.removeEventListener('keydown', log);
  }, [panel, show, stale, page, index, skillId]);
  useEffect(() => {
    if (!('BroadcastChannel' in window)) return;
    try {
      const bus = new BroadcastChannel(namespace);
      channel.current = bus;
      bus.onmessage = () => conflict(true);
      return () => bus.close();
    } catch {
      // A browser can disable the optional channel. The database checks still run.
      channel.current = null;
    }
  }, []);
  const save: Controller['save'] = async (candidate, feedback, mode = 'save', reward) => {
    if (lock.current) return;
    saving(true);
    lock.current = true;
    setError('');
    try {
      const next = await commit(db, state, candidate, mode);
      setState(next);
      open(reward ?? null);
      notice(reward ? null : feedback);
      if (mode === 'replace' || mode === 'undo') {
        history.replaceState(null, '', '#today');
        navigate(['Today', '']);
        window.scrollTo(0, 0);
      }
      // This notification is advisory. The transaction itself prevents stale writes.
      try {
        channel.current?.postMessage('saved');
      } catch {
        channel.current = null;
      }
    } catch (err) {
      if (err instanceof Stale) conflict(true);
      setError(message(err));
    } finally {
      saving(false);
      lock.current = false;
    }
  };
  async function review(key: 'previous' | 'rescue') {
    try {
      const candidate = await copy(db, key);
      show({ kind: 'restore', book: candidate, source: key });
    } catch (err) {
      setError(message(err));
    }
  }
  const value: Controller = {
    book,
    index,
    clock,
    today,
    page,
    skillId,
    show,
    go,
    error,
    save,
    busy,
    setError,
    async exportJournal() {
      setError('');
      try {
        const saved = await load(db);
        if (saved.revision !== state.revision || saved.raw !== state.raw) throw new Stale();
        download(serialize(book), 'cairn-' + today + '.json');
      } catch (error) {
        if (error instanceof Stale) conflict(true);
        setError('Backup could not be exported. ' + message(error));
      }
    },
    previous: state.previous,
    rescue: state.rescue,
    review,
    offline,
  };
  const pages = { Today, Journal, Skills, Journey };
  const Screen = pages[page];
  return (
    <Context.Provider value={value}>
      <a
        className="skip"
        href="#content"
        onClick={(e) => {
          e.preventDefault();
          main.current?.focus();
        }}
      >
        Skip to content
      </a>
      <header className="top">
        <div className="wrap top-row">
          <a className="logo" href="#today" aria-label="Cairn home">
            <img src="./cairn.svg" alt="" />
            Cairn
          </a>
          <nav aria-label="Main">
            {(Object.keys(routes) as Page[]).map((route) => {
              const Icon = routes[route];
              return (
                <a
                  href={'#' + route.toLowerCase()}
                  aria-current={page === route ? 'page' : undefined}
                  key={route}
                >
                  <Icon size={19} />
                  {route}
                </a>
              );
            })}
          </nav>
          <div className="tools">
            <LogButton />
            <button
              className="icon-btn gear"
              aria-label="Settings"
              onClick={() => show({ kind: 'settings' })}
            >
              <SettingsIcon size={22} />
            </button>
          </div>
        </div>
      </header>
      {stale && (
        <div role="alert" className="alert-bar">
          Saved in another tab. Reload before making changes.
          <button onClick={() => location.reload()}>Reload</button>
        </div>
      )}
      <main className="wrap" id="content" ref={main} tabIndex={-1}>
        {!panel && error && (
          <div role="alert" className="error">
            {error}
          </div>
        )}
        <Screen key={page + skillId} />
      </main>
      {panel && <Overlay key={panel.kind} panel={panel} />}
      {toast && (
        <div role="status" className="toast">
          <Check size={19} />
          <span>{toast.text}</span>
          {toast.undo && <button onClick={() => void review('previous')}>Undo</button>}
          {toast.log && (
            <button onClick={() => show({ kind: 'log', skillId: toast.log })}>Log practice</button>
          )}
          <button className="icon-btn" aria-label="Dismiss" onClick={() => notice(null)}>
            <X size={18} />
          </button>
        </div>
      )}
    </Context.Provider>
  );
}
const root = createRoot(document.getElementById('app')!);
async function main() {
  try {
    const db = await openVault();
    const initial = await load(db);
    root.render(
      initial.book ? <Cairn db={db} initial={initial} /> : <Recovery db={db} seen={initial} />,
    );
  } catch (error) {
    root.render(
      <main className="card rescue stack">
        <h1>Storage unavailable</h1>
        <p role="alert">{message(error)}</p>
        <p>
          Allow site storage in a regular browser window to open Cairn. Your journal has not been
          replaced.
        </p>
        <button className="btn primary" onClick={() => location.reload()}>
          Try again
        </button>
      </main>,
    );
  }
}
void main();
