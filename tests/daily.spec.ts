import { AxeBuilder } from '@axe-core/playwright';
import {
  test,
  expect,
  launch,
  button,
  dialog,
  click,
  field,
  first,
  nav,
  stored,
  restore,
  sample,
  capture,
} from './helpers.ts';

test('first session by keyboard, focus management, custom skill, goal and reload', async ({
  page: p,
}) => {
  await launch(p);
  await expect(p.getByRole('heading', { name: 'Good morning, Bharath.' })).toBeVisible();
  await p.keyboard.press('l');
  await expect(field(p, 'Skill name')).toBeFocused();
  await p.keyboard.press('Escape');
  await button(p, 'Programming').focus();
  await p.keyboard.press('Enter');
  await expect(field(p, 'Minutes')).toBeFocused();
  await p.keyboard.press('Escape');
  await expect(button(p, 'Programming')).toBeFocused();
  await first(p, 10);
  await expect(p.locator('.level-footer')).toContainText('20m to level 2');
  await click(p, 'New skill');
  await field(p, 'Skill name').fill('தமிழ் · Guitar');
  await click(p, 'guitar');
  await field(p, /What do you want/).fill('Play at a recital');
  await click(p, 'Create skill');
  await click(p, 'Log தமிழ் · Guitar');
  await click(p, '15m');
  await click(p, 'Log 15m');
  await expect(p.getByRole('status')).toContainText('15m logged');
  await click(p, 'Set a weekly goal');
  await field(p, 'Your name').fill('Maya');
  await field(p, /Weekly goal/).fill('25');
  await click(p, 'Save settings');
  await expect(p.getByText('Weekly goal reached')).toBeVisible();
  await p.reload();
  await expect(p.getByRole('heading', { name: 'Good morning, Maya.' })).toBeVisible();
  await expect(p.locator('.skill-card')).toHaveCount(2);
  await expect(p.locator('.week-total')).toContainText('25m');
  await nav(p, 'Skills');
  await p.getByRole('button', { name: /தமிழ் · Guitar Level/ }).click();
  await expect(p.getByText('Play at a recital')).toBeVisible();
  await click(p, 'Edit skill');
  await field(p, 'Skill name').fill('Fingerstyle');
  await click(p, 'Save changes');
  await expect(p.locator('main h1')).toHaveText('Fingerstyle');
  await click(p, 'Edit skill');
  await click(p, 'Archive');
  await click(p, 'Archive');
  await expect(button(p, 'Unarchive')).toBeVisible();
  await nav(p, 'Today');
  await expect(p.locator('.skill-card')).toHaveCount(1);
  await expect(p.locator('.week-total')).toContainText('25m');
  await nav(p, 'Skills');
  await click(p, 'Archived (1)');
  await click(p, 'Unarchive');
  await dialog(p).getByRole('button', { name: 'Unarchive', exact: true }).click();
  await expect(button(p, 'Archived (0)')).toBeVisible();
});

test('correct, remove, undo, filter and guard duplicate entries', async ({ page: p }) => {
  await launch(p);
  await first(p);
  await click(p, 'Log Programming');
  await click(p, 'Log 30m');
  await expect(p.getByRole('alert')).toContainText('already logged');
  await click(p, 'Close');
  await nav(p, 'Journal');
  await p.locator('.entry').click();
  await click(p, 'Edit practice');
  await field(p, 'Minutes').fill('20');
  await field(p, 'Date').fill('2024-02-29');
  await field(p, /Practice note/).fill('Practised graphs');
  await click(p, 'Save changes');
  await expect(p.locator('.entry')).toContainText('Feb 29, 2024');
  await click(p, 'Filters');
  await p.getByRole('combobox', { name: 'Show' }).selectOption('gems');
  await expect(p.getByText('No sessions found')).toBeVisible();
  await click(p, 'Clear filters');
  await field(p, 'Search journal').fill('graphs');
  await p.locator('.entry').click();
  await click(p, 'Delete');
  await click(p, 'Cancel');
  await expect(p.locator('.entry')).toHaveCount(1);
  await p.locator('.entry').click();
  await click(p, 'Delete');
  await click(p, 'Delete practice');
  await expect(p.locator('.entry')).toHaveCount(0);
  await click(p, 'Undo');
  await click(p, 'Undo change');
  await expect(p.locator('.level-footer')).toHaveText('10m to level 2');
  await expect(JSON.parse(await stored(p)).entries[0].note).toBe('Practised graphs');
});

test('challenge, breakthrough, next step, a return after a break and a replay with evidence', async ({
  page: p,
}) => {
  await launch(p);
  await click(p, 'Programming');
  await field(p, /Practice note/).fill('Ran out of time on the last task');
  await field(p, 'Date').fill('2024-03-01');
  await click(p, 'Leave a next step');
  await field(p, 'Next step').fill('Revisit the queue');
  await click(p, 'Start a replay challenge');
  await field(p, 'Repeatable task').fill('Five graph problems');
  await p.getByRole('combobox', { name: 'Compare by' }).selectOption('down');
  await field(p, 'Unit').fill('minutes');
  await field(p, /Result/).fill('29.75');
  await click(p, 'Log 30m');
  await click(p, 'Done');
  await expect(p.locator('main h1')).toContainText('Welcome back');
  await expect(p.locator('.return')).toContainText('Revisit the queue');
  await click(p, 'Resume');
  await field(p, /Practice note/).fill('Worked on the queue');
  await click(p, '15m');
  await click(p, 'Log 15m');
  await nav(p, 'Skills');
  await p.locator('.skill-link').click();
  await click(p, /Five graph problems/);
  await expect(dialog(p)).toContainText('baseline');
  await click(p, 'Log another attempt');
  await field(p, /Result/).fill('18');
  await click(p, 'Mark a breakthrough');
  await field(p, /Practice note/).fill('Solved them all alone');
  await click(p, 'Log 30m');
  await expect(dialog(p)).toContainText('Breakthrough recorded');
  await click(p, 'Compare attempts');
  await expect(dialog(p)).toContainText('-11.75 minutes');
  await expect(dialog(p)).toContainText('15m across 1 other Programming session');
  await expect(dialog(p)).toContainText('Worked on the queue');
  await click(p, 'Close');
  await nav(p, 'Journey');
  await expect(p.locator('.summary')).toContainText('1h 15m');
  await click(p, '30 days');
  await expect(p.locator('.summary')).toContainText('45m');
  await click(p, 'Custom');
  await field(p, 'Start date').fill('2024-01-01');
  await field(p, 'End date').fill('2024-12-31');
  await expect(p.locator('.summary')).toContainText('30m');
  await click(p, 'All time');
  await p.locator('.map-caption').click();
  await expect(p.locator('.entry')).toHaveCount(2);
});

test('local midnight, leap day rollover and waking from sleep preserve prior dates', async ({
  page: p,
}) => {
  await launch(p, new Date('2024-02-28T18:29:58Z'));
  await first(p);
  await expect(p.locator('.date-line')).toHaveText('Wednesday, February 28, 2024');
  await p.clock.setFixedTime(new Date('2024-02-28T18:30:02Z'));
  await p.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(p.locator('.date-line')).toHaveText('Thursday, February 29, 2024');
  await click(p, 'Log Programming');
  await expect(field(p, 'Date')).toHaveValue('2024-02-29');
  await click(p, 'Close');
  await p.clock.setFixedTime(new Date('2025-01-01T10:00:00Z'));
  await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(p.locator('.date-line')).toHaveText('Wednesday, January 1, 2025');
  await expect(p.locator('.week-total')).toContainText('0m');
  await expect(p.locator('.level-header')).toContainText('30m total');
});
test('WCAG scan on first visit, practice dialog and populated pages', async ({ page: p }) => {
  await launch(p);
  async function scan() {
    const { violations } = await new AxeBuilder({ page: p })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect.soft(violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([]);
  }
  await scan();
  await click(p, 'Programming');
  await scan();
  await click(p, 'Close');
  await restore(p, sample());
  await scan();
  await nav(p, 'Journey');
  await scan();
  await capture(p, 'journey-desktop');
});

test('rewind by effort, keyboard movement and historical cutoff', async ({ page: p }) => {
  await launch(p);
  await restore(p, sample());
  await nav(p, 'Journey');
  const rewind = p.locator('.rewind');
  await expect(rewind.locator('.note-preview').last()).toContainText('Solved all five');
  const gap = await rewind.locator('.gap').textContent();
  await click(p, 'Next note');
  expect(await rewind.locator('.gap').textContent()).not.toBe(gap);
  await p.getByRole('slider').press('ArrowLeft');
  await expect(rewind.locator('.gap')).toHaveText(gap!);
  await click(p, '≈1h back');
  await expect(p.getByRole('slider')).not.toHaveValue('0');
  await p.getByRole('combobox', { name: 'Rewind skill' }).selectOption('s2');
  await expect(rewind.locator('.note-preview').last()).toContainText('pull-ups');
  await click(p, 'Custom');
  await field(p, 'End date').fill('2026-03-09');
  await expect(rewind.locator('.note-preview').last()).toContainText('Mar 9');
  await rewind.locator('.note-preview').last().click();
  await expect(dialog(p)).toContainText('Mar 9, 2026');
});

test('custom first skill, qualitative replay, explicit removal and correction', async ({
  page: p,
}) => {
  await launch(p);
  await click(p, 'Log practice');
  await field(p, 'Skill name').fill('Speaking');
  await click(p, 'Start a replay challenge');
  await field(p, 'Repeatable task').fill('Explain recursion without slides');
  await p.getByRole('combobox', { name: 'Compare by' }).selectOption('words');
  await click(p, 'Log 30m');
  await expect(field(p, /Practice note/)).toBeFocused();
  await field(p, /Practice note/).fill('Needed my script');
  await click(p, 'Log 30m');
  await click(p, 'View entry');
  await click(p, 'Edit practice');
  await click(p, 'Record a challenge attempt');
  await click(p, 'Save changes');
  await expect(p.getByRole('checkbox')).toBeFocused();
  await click(p, 'Close');
  await click(p, 'Log Speaking');
  await click(p, 'Record a challenge attempt');
  await field(p, /Practice note/).fill('Explained it unaided');
  await click(p, 'Log 30m');
  await click(p, 'Compare attempts');
  await expect(dialog(p)).toContainText('Needed my script');
  await expect(dialog(p)).toContainText('Explained it unaided');
  await expect(p.locator('.difference')).toHaveCount(0);
});
test('arrow keys and touch-sized calendar cells support moving to a past day', async ({
  page: p,
}) => {
  await launch(p);
  await restore(p, sample());
  await nav(p, 'Journey');
  await p.setViewportSize({ width: 320, height: 640 });
  const chosen = p.locator('.map [aria-pressed=true]');
  await expect.poll(async () => (await chosen.boundingBox())?.width).toBeGreaterThanOrEqual(24);
  await chosen.focus();
  await p.keyboard.press('ArrowLeft');
  await expect(p.locator('.map-caption')).toContainText('Mar 12, 2026');
  await p.keyboard.press('ArrowDown');
  await expect(p.locator('.map-caption')).toContainText('Mar 13, 2026');
  await p.keyboard.press('Enter');
  await expect(field(p, 'From')).toHaveValue('2026-03-13');
});

test('large challenge histories keep comparison controls bounded and selectable', async ({
  page: p,
}) => {
  await launch(p);
  const data = sample(1800);
  const attempts = data.entries.filter((e) => e.skillId === 's1');
  for (const [i, e] of attempts.entries()) {
    e.challengeId = 'c1';
    e.result = 1000 - i;
  }
  await restore(p, data);
  await nav(p, 'Journey');
  await p.locator('.challenge-link').click();
  await expect(dialog(p).getByRole('slider')).toHaveCount(2);
  await expect(p.locator('.difference')).toContainText('-' + (attempts.length - 1) + ' minutes');
  await dialog(p).getByRole('slider').first().press('ArrowRight');
  await expect(p.locator('.difference')).toContainText('-' + (attempts.length - 2) + ' minutes');
});
