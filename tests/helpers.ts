import { test as base, expect } from '@playwright/test';
import type { Page, BrowserContext } from '@playwright/test';
import { empty } from '../src/model.ts';
import type { Book, Entry, Skill } from '../src/model.ts';
import { addDays } from '../src/dates.ts';
export { expect };
export const url = '/hunter-leveler-v2.0/';
export const now = new Date('2026-03-19T03:30:00Z');
export const button = (p: Page, label: string | RegExp) =>
  p.getByRole('button', { name: label, exact: typeof label === 'string' });
export const click = async (p: Page, label: string | RegExp) => button(p, label).click();
export const field = (p: Page, name: string | RegExp) =>
  p.getByLabel(name, { exact: typeof name === 'string' });
export const dialog = (p: Page) => p.getByRole('dialog');
export const nav = async (p: Page, name: string) => {
  await p.getByRole('link', { name, exact: true }).click();
  await expect(p.locator('nav [aria-current]')).toHaveText(name);
};
export function monitor(p: Page, errors: string[]) {
  p.on('pageerror', (error) => errors.push(error.message));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  p.on('response', (res) => {
    if (res.status() >= 400) errors.push(res.status() + ' ' + res.url());
  });
  p.on('requestfailed', (req) => errors.push(req.url() + ' ' + req.failure()?.errorText));
}
export function guard(context: BrowserContext, errors: string[], origin: string) {
  context.on('request', (req) => {
    if (req.url().startsWith('blob:')) return;
    if (!req.url().startsWith(origin) || req.method() !== 'GET')
      errors.push('Unexpected request ' + req.method() + ' ' + req.url());
  });
}
export const test = base.extend<{ watch: void }>({
  watch: [
    async ({ context, page, baseURL }, use) => {
      const errors: string[] = [];
      guard(context, errors, baseURL!);
      monitor(page, errors);
      context.on('page', (p) => {
        if (p !== page) monitor(p, errors);
      });
      await use();
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});
export async function ready(p: Page) {
  await p.waitForFunction(() => !!navigator.serviceWorker?.controller);
  await p.evaluate(() => document.fonts.ready);
}
export async function launch(p: Page, when = now) {
  await p.clock.setFixedTime(when);
  await p.goto('./');
  await expect(p.locator('main h1')).toBeVisible();
  await ready(p);
}
export async function first(p: Page, mins = 30) {
  await click(p, 'Programming');
  await field(p, 'Minutes').fill(String(mins));
  await click(p, 'Log ' + mins + 'm');
  await expect(
    dialog(p).getByRole('heading', { name: /Level 2 reached|Your first session/ }),
  ).toBeVisible();
  await click(p, 'Done');
}
export async function file(p: Page, data: Book | string) {
  await p
    .locator('input[type=file]')
    .setInputFiles({
      name: 'cairn.json',
      mimeType: 'application/json',
      buffer: Buffer.from(typeof data === 'string' ? data : JSON.stringify(data)),
    });
}
export async function restore(p: Page, data: Book | string) {
  await click(p, 'Settings');
  await file(p, data);
  await click(p, 'Replace journal');
  await expect(dialog(p)).toHaveCount(0, { timeout: 12000 });
  await expect(p.getByRole('status')).toContainText('Journal restored');
  await click(p, 'Dismiss');
}
export async function capture(p: Page, key: string) {
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: 'test-results/views/' + key + '.png', animations: 'disabled' });
}
export async function overflow(p: Page) {
  const overflow = await p.evaluate(() => {
    const di = document.querySelector('dialog');
    const width = document.documentElement.clientWidth;
    return {
      main: Math.max(0, document.documentElement.scrollWidth - width),
      dialog: di ? di.scrollWidth - di.clientWidth : 0,
    };
  });
  expect(overflow).toEqual({ main: 0, dialog: 0 });
}
export async function stored(p: Page) {
  return p.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const req = indexedDB.open('cairn.practice.v1:' + location.pathname);
      req.onsuccess = () => resolve(req.result);
    });
    const req = db.transaction('saves').objectStore('saves').get('current');
    const raw = await new Promise<string>((resolve) => {
      req.onsuccess = () => resolve(req.result);
    });
    db.close();
    return raw;
  });
}

export const exampleSkills: Skill[] = [
  {
    id: 's1',
    name: 'Programming',
    icon: 'code',
    archived: false,
    objective: 'Build an interpreter from scratch',
  },
  {
    id: 's2',
    name: 'Strength training',
    icon: 'activity',
    archived: false,
    objective: 'Do 10 strict pull-ups',
  },
  {
    id: 's3',
    name: 'Guitar',
    icon: 'guitar',
    archived: false,
    objective: 'Play a whole set for friends',
  },
  {
    id: 's4',
    name: 'Public speaking',
    icon: 'message',
    archived: false,
    objective: 'Speak without slides',
  },
  { id: 's5', name: 'Sketching', icon: 'pencil', archived: false, objective: '' },
];
export function sample(days = 83, long = false) {
  const skills = structuredClone(exampleSkills);
  const b: Book = { ...empty(), goal: 420, skills };
  if (long) {
    b.name = 'Bharath'.repeat(5);
    skills[0].name = 'X'.repeat(70);
  }
  b.challenges = [
    {
      id: 'c1',
      skillId: 's1',
      prompt: 'Solve the same five graph problems',
      direction: 'down',
      unit: 'minutes',
    },
  ];
  for (let i = days; i >= 0; i--) {
    const date = addDays('2026-03-19', -i);
    if (i > 5 && !long && i !== 20 && (i % 11 === 1 || i % 8 === 3)) continue;
    for (let j = 0; j < (long ? 2 : 1); j++) {
      const skill = skills[(i + j) % skills.length];
      const attempt = (i === 0 || i === 5 || i === 20) && skill.id === 's1';
      const e: Entry = {
        id: 'e' + i + '_' + j,
        skillId: skill.id,
        date,
        minutes: long
          ? 240 + j
          : i < 5
            ? 30 + i * 15
            : [10, 25, 35, 50, 90, 75, 95][(i * i + (i % 5)) % 7],
        note:
          i === 0
            ? 'Solved all five without looking up the traversal steps.'
            : i === 5
              ? 'Needed a hint to spot a cycle.'
              : i === 20
                ? 'First try. Rebuilt the adjacency list twice.'
                : [
                    'Practiced breadth-first search',
                    'Three sets of five pull-ups',
                    'Changed chords with a metronome',
                    'Recorded a two-minute talk',
                    'Drew hands from observation',
                  ][(i + j) % 5],
        next: i === 0 ? 'Try a weighted graph without hints.' : '',
        breakthrough: i === 0 || i === 17 || i === 53,
        challengeId: attempt ? 'c1' : null,
        result: attempt ? (i === 0 ? 24 : i === 5 ? 32 : 45) : null,
      };
      b.entries.push(e);
    }
  }
  return b;
}
