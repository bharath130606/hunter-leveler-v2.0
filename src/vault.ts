import { empty, readBackup, serialize, uid } from './model.ts';
import type { Book } from './model.ts';

export const namespace = 'cairn.practice.v1:' + new URL('.', location.href).pathname;
const shelf = 'saves';
export type Snapshot = {
  revision: unknown;
  raw: unknown;
  book: Book | null;
  problem: string;
  previous: boolean;
  rescue: boolean;
};
export type WriteMode = 'save' | 'undo' | 'replace' | 'recover';
export class Stale extends Error {
  constructor() {
    super('Another tab changed this journal. Reload to see its latest save before editing again.');
  }
}
export function message(err: unknown) {
  if (err instanceof Error) {
    if (err.name === 'QuotaExceededError')
      return 'Storage is full. Nothing was saved. Export a backup and free space on this device.';
    if (err.name === 'AbortError')
      return 'Storage was interrupted. Nothing was saved. Check device space and try again.';
    return err.message;
  }
  return 'Storage unavailable. Check browser permissions and try again.';
}
export function openVault() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(namespace, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(shelf);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('Close other Cairn tabs and try again.'));
    req.onsuccess = () => {
      req.result.onversionchange = () => req.result.close();
      resolve(req.result);
    };
  });
}
export function load(db: IDBDatabase) {
  return new Promise<Snapshot>((resolve, reject) => {
    const tx = db.transaction(shelf);
    const store = tx.objectStore(shelf);
    const raw = store.get('current'),
      rev = store.get('revision'),
      previous = store.getKey('previous'),
      rescue = store.getKey('rescue');
    tx.onabort = () => reject(tx.error);
    tx.oncomplete = () => {
      let book: Book | null = null,
        problem = '';
      try {
        if (
          raw.result === undefined &&
          rev.result === undefined &&
          previous.result === undefined &&
          rescue.result === undefined
        )
          book = empty();
        else {
          if (typeof raw.result !== 'string' || typeof rev.result !== 'string')
            throw new Error('Incomplete save. Restore a valid copy.');
          book = readBackup(raw.result);
        }
      } catch (error) {
        problem = message(error);
      }
      resolve({
        book,
        problem,
        revision: rev.result,
        raw: raw.result,
        previous: !!previous.result,
        rescue: !!rescue.result,
      });
    };
  });
}
export function copy(db: IDBDatabase, key: 'previous' | 'rescue') {
  return new Promise<Book>((resolve, reject) => {
    const tx = db.transaction(shelf);
    const req = tx.objectStore(shelf).get(key);
    tx.onabort = () => reject(tx.error);
    tx.oncomplete = () => {
      try {
        resolve(readBackup(req.result));
      } catch (err) {
        reject(err);
      }
    };
  });
}
// A damaged store can contain structured values instead of the two expected
// strings. Only explicit recovery may replace them, and keeps a forensic copy.
function unchanged(a: unknown, b: unknown, mode: WriteMode) {
  if (Object.is(a, b)) return true;
  if (mode !== 'recover' || !a || !b || typeof a !== 'object' || typeof b !== 'object')
    return false;
  return JSON.stringify(a) === JSON.stringify(b);
}
// Serialize before opening a transaction. Recheck both revision and bytes inside
// the exclusive write transaction. Resolve only once IndexedDB commits all keys.
export async function commit(
  db: IDBDatabase,
  seen: Snapshot,
  book: Book,
  mode: WriteMode,
): Promise<Snapshot> {
  if (!seen.book && mode !== 'recover') throw new Error('Recovery required.');
  const raw = serialize(book),
    revision = uid();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(shelf, 'readwrite', { durability: 'strict' });
    const store = tx.objectStore(shelf);
    const current = store.get('current'),
      rev = store.get('revision');
    let failure: unknown;
    rev.onsuccess = () => {
      try {
        if (
          !unchanged(current.result, seen.raw, mode) ||
          !unchanged(rev.result, seen.revision, mode)
        )
          throw new Stale();
        if (mode === 'replace') store.put(seen.raw ?? serialize(empty()), 'rescue');
        if (mode === 'save' || mode === 'replace')
          store.put(seen.raw ?? serialize(empty()), 'previous');
        else if (mode === 'undo') store.delete('previous');
        else if (seen.raw !== undefined) store.put(seen.raw, 'damaged');
        store.put(raw, 'current');
        store.put(revision, 'revision');
      } catch (err) {
        failure = err;
        tx.abort();
      }
    };
    tx.onerror = (event) => {
      failure ??= (event.target as IDBRequest).error;
    };
    tx.onabort = () => reject(failure ?? tx.error ?? new DOMException('Interrupted', 'AbortError'));
    tx.oncomplete = () =>
      resolve({
        raw,
        revision,
        book,
        problem: '',
        previous: mode === 'recover' ? seen.previous : mode !== 'undo',
        rescue: seen.rescue || mode === 'replace',
      });
  });
}
export function download(text: string, filename: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
