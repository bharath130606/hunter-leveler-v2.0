import {
  test,
  expect,
  launch,
  button,
  dialog,
  click,
  field,
  nav,
  restore,
  sample,
  file,
  capture,
  overflow,
} from './helpers.ts';
import type { Page } from '@playwright/test';

for (const [width, height] of [
  [1920, 1080],
  [1366, 768],
  [1024, 768],
  [390, 844],
  [360, 800],
  [320, 640],
]) {
  const phone = width < 600;
  test.describe(width + 'px', () => {
    test.use({ viewport: { width, height }, isMobile: phone, hasTouch: phone });
    test('responsive practice, navigation and recovery controls', async ({ page: p }) => {
      const shot = async (key: string) => {
        await overflow(p);
        await capture(p, width + '-' + key);
      };
      const tap = async (p: Page, label: string) =>
        phone ? button(p, label).tap() : click(p, label);
      await launch(p);
      await shot('welcome');
      await tap(p, 'Programming');
      await field(p, /Practice note/).fill('Implemented a queue from scratch.');
      await shot('log');
      await tap(p, 'Log 30m');
      await expect(dialog(p)).toContainText('Level 2 reached');
      if (width === 390 || width === 1366) await shot('level');
      await tap(p, 'Done');
      await tap(p, 'Log Programming');
      await tap(p, '10m');
      await tap(p, 'Mark a breakthrough');
      await field(p, /Practice note/).fill('Solved breadth-first search without help.');
      await tap(p, 'Log 10m');
      await expect(dialog(p)).toContainText('Breakthrough recorded');
      if (width === 360 || width === 1024) await shot('breakthrough');
      await tap(p, 'Done');
      await expect(p.locator('.level-header')).toContainText('40m total');
      if (width === 1366 || width === 320) await shot('first');
      await tap(p, 'Settings');
      if (width === 390 || width === 1366) await shot('settings');
      await file(p, sample());
      await expect(dialog(p)).toContainText('Restore backup?');
      if (width === 320 || width === 1024) await shot('restore');
      await tap(p, 'Replace journal');
      await tap(p, 'Dismiss');
      await shot('today');
      await nav(p, 'Skills');
      await overflow(p);
      if (width === 390 || width === 1920) await shot('skills');
      await p.locator('.skill-link').first().click();
      await expect(p.locator('.replays')).toBeVisible();
      await overflow(p);
      if (width === 1366 || width === 390) await shot('detail');
      await p.locator('.challenge-link').first().click();
      await expect(dialog(p)).toContainText('Between these attempts');
      if (width === 1366 || width === 390 || width === 1920) await shot('replay');
      await tap(p, 'Close');
      await nav(p, 'Journal');
      await tap(p, 'Filters');
      await overflow(p);
      if (width === 360 || width === 1366) await shot('journal');
      await nav(p, 'Journey');
      await overflow(p);
      if (width === 390 || width === 320 || width === 1920) await shot('journey');
      await tap(p, 'Custom');
      await overflow(p);
      if (width === 320 || width === 1024) {
        await restore(p, sample(1600, true));
        await shot('extreme');
        await nav(p, 'Skills');
        await p.locator('.skill-link').filter({ hasText: 'XXXXXXXX' }).click();
        await shot('long-name');
        await tap(p, 'Edit skill');
        await overflow(p);
        await tap(p, 'Close');
        await nav(p, 'Journey');
        await shot('years');
      }
    });
  });
}
