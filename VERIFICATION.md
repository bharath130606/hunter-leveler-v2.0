# Cairn verification record

Tested on the Cloud Linux computer in the assigned repository. Only synthetic practice records and isolated test profiles were used. No production journal was needed.

## Environment and commands

Debian GNU/Linux 13, Node 24.22.3, npm 11.19.1, Git 2.56.1, TypeScript 5.9.3, Playwright 1.58.2 and installed Chromium 156.0.8078.79 in headless mode. Two Playwright workers shared the Cloud CPU. The application ran from the production directory at `/hunter-leveler-v2.0/` on loopback. No development server transforms, API, root-path fallback or externally hosted fonts were involved.

```sh
npm ci --no-fund
npm audit
npm run verify
git diff --check
git diff --cached --check
git ls-files --eol
git status --porcelain
```

The repeatable gate is defined in [package.json](package.json). It runs strict application and browser test type checking, formatting checks, Node script syntax checks, domain tests, a production build with an independent artifact audit, LF verification and Playwright. Individual suites were also invoked during diagnosis. npm warned about the esbuild postinstall script policy. The pinned platform package worked, and an explicit audit after upgrading esbuild to 0.28.2 reported zero known vulnerabilities.

## What was exercised

- [Domain](tests/domain.test.mjs) covers positive integer minutes, cumulative thresholds, per-skill and overall totals, correction, reassignment, deletion, archive, duplicate signatures, strict schemas, missing references, result precision and written evidence. Rewind includes unannotated work and respects cutoffs. The date tests switch between Asia/Kolkata and America/New_York and cover local midnight, leap years, DST, Monday boundaries and year changes.
- [Daily use](tests/daily.spec.ts) starts with an empty browser, opens logging by keyboard, verifies focus restoration, creates custom skills, edits and archives them, changes the profile and goal, and reloads. Separate paths exercise duplicate errors, undo, filtering, both challenge types, independent breakthroughs, next steps, return after inactivity, a simulated wake event, rewind by keyboard, historical comparisons and a long attempt history. Axe runs WCAG 2.0 and 2.1 A/AA rules on first visit, the log dialog, populated Today and Journey. This is a targeted automated check.
- [Storage](tests/storage.spec.ts) downloads an actual backup and reimports the same bytes into a separate US timezone context. It checks Unicode, markup rendered as text, canceled previews, malformed data, unsupported versions, duplicate IDs, pre-import rollback after an intervening save, damaged on-disk content, stale tabs with messaging disabled, stale exports and unrelated origin storage. Fault injection aborts a genuine IndexedDB transaction on the final write or raises a simulated quota error after earlier writes have been queued. Assertions check unchanged bytes, user-visible failure, a preserved form and successful retry. The disk was never physically filled.
- [Runtime monitoring](tests/helpers.ts) records page exceptions, browser console errors, failed requests and unexpected network destinations or methods. UI assertions use the built application. The tests use a fixed date for representative screenshots and fresh storage per test.

## Visual inspection

I inspected actual Chromium screenshots and rerendered after fixes. [The viewport suite](tests/visual.spec.ts) uses mouse or emulated touch input as appropriate, checks horizontal overflow in the document and dialogs and exercises the controls at each size.

| CSS pixels  | Examples inspected                                                                                            |
| ----------- | ------------------------------------------------------------------------------------------------------------- |
| 1920 × 1080 | First visit, populated Today, replay, Journey, long-period distribution                                       |
| 1366 × 768  | Laptop fold, skill detail, level crossing, journal filters, settings, quota error                             |
| 1024 × 768  | First use, multiple skills, long profile, large total, restoration preview                                    |
| 390 × 844   | Touch logging, level feedback, next action, skill detail, challenge comparison, settings, Journey             |
| 360 × 800   | Starter layout, journal search and dates, breakthrough                                                        |
| 320 × 640   | Narrow submit controls, 70-character title, five-digit hour total, date controls and replacement confirmation |

[Today](docs/today.png), [Journey](docs/journey.png) and [level feedback](docs/level.png) are representative captures. The complete generated set stays outside Git and the deployed application.

## Simulations and performance

- Tested each reachable level boundary to the theoretical minute ceiling, including the transition to the fixed 25-hour cost. Sixty one-minute entries and one hour earn equal credit. The simulation covers casual and intensive schedules, 10,000 and 100,000 hours, a 50-year effort total, eight simultaneous skills, 2,000 days away and a historical correction.
- The 40-year fixture has 25,220 sessions, including a long interruption. The capacity fixture uses synthetic dates beyond a human lifespan to exercise the arithmetic and structural validator at 250,000 entries. It produced 34,889,090 serialized bytes. This is a boundary test, separate from the stricter date check on user file selection.
- A browser run on this computer with 21,916 synthetic entries spanning 10,958 days measured approximately 3.0 seconds for selection, validation, preview, confirmation and import, 405 ms for a reload to five visible skill cards, 767 ms for Journal pagination, search and opening Journey, and 1.11 seconds for returning home and logging another session. These are observed wall times including automation and competing test work. Another run took around 4.0 seconds for import and 1.1 seconds for reload. There is no performance guarantee on a physical phone.

## Offline operation and updates

[The persistent-profile test](tests/offline.spec.ts) serves the actual production directory from memory on a dedicated loopback port. It waits for worker control and compares every cached URL and byte length with the expected shell. It shuts off network access, disconnects the server, reloads, closes Chromium, opens the same persistent profile offline, logs another real UI session, reopens the journal and checks the saved data.

After reconnecting, the test stages an intentionally inconsistent CSS response. The attempted install becomes redundant and leaves the old cache usable. The next isolated release changes both HTML and CSS. It waits while the old version runs, refuses explicit activation with a peer window open, applies through Settings after peers close, and preserves the exact journal. An additional release activates automatically after all controlled pages close. The test checks real worker activation, cache cleanup, unrelated cache preservation, updated assets, the same data and another full offline browser restart.

The expanded scenario passed three repeated runs with `npm run browser -- tests/offline.spec.ts --repeat-each=3`. Repetitions are excluded from the distinct test count.

## Release and checkout integrity

The production artifact contains 12 shell resources and a separate service worker, totaling 1,074,190 bytes. Its release identifier starts with `9469e637b8d27fb8`. The independent audit checks every final byte digest, agreement between cache inventory and actual files, worker identity, script syntax, relative references, manifest paths and PNG dimensions. No runtime network dependency outside this project was required.

The bootstrap commit established the LF and binary rules before application work. The checkout experiment uses a fresh isolated Git clone. The following are equivalent commands, from a clean, built repository, with a new destination each run.

```sh
git clone --no-local --no-checkout . .local/windows-check
git -C .local/windows-check -c core.autocrlf=true checkout --detach HEAD
git -C .local/windows-check -c core.autocrlf=true ls-files --eol
cd .local/windows-check
npm ci --no-fund
npm run build
npm run check:lf
cd ../..
diff -rq dist .local/windows-check/dist
```

The LF checker compares Git index and working attributes, rejects unexpected CR or invalid UTF-8 in tracked and production text, and checks binary attributes. The checkout test also compares every production file individually with `cmp`, including images, fonts, notices and the worker. The observed checkout and build were byte-identical. This simulates Git conversion on Linux. No global Git settings were changed.

## Defects found during the runs

- Escape lost focus on unmount. Closing the native dialog in layout cleanup restored the launching control. Accessible-name mismatches on the level control and date buttons were corrected and rescanned.
- The short laptop layout cut off starter choices. The small mobile view squeezed long names, reversed the visual alignment of one progress bar, or hid the submit action below the initial sheet. A journal search icon overlapped its placeholder. Changed spacing, selector specificity, title grouping and sticky action handling, then inspected new screenshots.
- Keyboard navigation originally moved the map cursor without opening the chosen date on Enter. Activating the selected day now opens that filtered journal. Added an explicit small-cell size assertion.
- A stale editor was protected at write time, but a transfer could have exported its older snapshot. The export now rechecks storage. Earlier malformed imports, aborted replacements and simulated quota failures retained the saved bytes in tests.
- A Chromium profile sometimes restored an extra app tab. A waiting worker correctly remained inactive while it existed. The revised test inventories and closes every isolated test tab for automatic activation. It separately tests the product's new explicit update command with and without an open peer. No forced activation on installation was added.
- Corrected the test harness's dropdown selectors and matched the Playwright core version used by the accessibility tool. Repeated Prettier on a non-idempotent first pass. Updated the pinned bundler following a low-severity advisory.

## Scope of the result

The suite contains 13 Node tests and 25 Playwright tests. No checks were disabled or marked for skipping. The browser tests cover nine daily and accessibility journeys, nine storage and longevity scenarios, six viewport scenarios and one multi-release offline lifecycle.

Physical Windows 11, Edge, physical Android, mobile soft keyboards, Safari, Firefox, real storage eviction, power failure and long-term human motivation remain unverified. No GitHub Pages deployment was triggered. The workflow and relative static output were inspected locally. Platform-side build execution, installation prompts, hosting configuration and the live URL remain unverified until the owner enables and runs deployment.
