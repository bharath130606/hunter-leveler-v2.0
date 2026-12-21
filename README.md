# Cairn

A private practice journal for real-world skills. Log a few minutes, carry a next step into tomorrow and revisit the evidence of how far you have come. The application runs in your browser. There is no account, subscription, analytics, remote AI or application server.

![Today in Cairn, showing a next step, skill levels and a weekly practice goal](docs/today.png)

_The screenshots in this repository use synthetic records. A fresh installation starts with no saved skills or sessions._

## Your first two minutes

1. Open **Today**. Pick a suggested skill or choose **New skill** to give one your own name, icon and objective. The suggestions are shortcuts.
2. Choose a duration or enter whole minutes you actually practiced. Check the date. A short note in your own words is worth keeping, especially if something felt difficult.
3. Select **Log**. A minute counts once toward that skill and once toward your overall level. The first threshold is 30 minutes. Tap the level display to see the rules.
4. Next time, use **Log** beside the skill. On a keyboard, press **L** to open logging and **Ctrl+Enter** or **⌘+Enter** to save. **Escape** dismisses a dialog. An unfinished form is discarded on dismissal or reload.
5. The gear opens **Settings**. Change the starting name, Bharath, and optionally set a weekly practice goal. The week runs Monday through Sunday in your local calendar. Rest has no penalty.

## A journal that grows with you

- **Today** shows recent active skills, this week's effort and the next step on your latest active session. After a week away, resume from that note or start again with a few minutes. Tap a weekday to see its entries.
- **Skills** holds active and archived skills. Open one to see its history and challenges. Use the pencil to rename, change the objective or archive it. Archive preserves history and levels. Use the archive filter to bring a skill back.
- **Journal** lets you search notes and tasks or filter by date, skill, breakthrough or challenge. Open a row to edit or delete it. Changes recalculate both levels. For two sessions of equal length on the same day in one skill, write distinct notes so they can be distinguished.
- **Journey** compares levels before and after a date range. Select a practice-map day with touch or arrow keys, then tap again or press Enter to open its entries. Darker cells correspond to 1, 15, 45 and 90 minutes. The visible week count adapts to available space. A custom end date lets you revisit an earlier time.
- **Practice rewind** appears in Journey once a skill has an earlier note and a later one in the selected period. Move the slider through earlier notes, or jump to a note near an effort distance such as ten hours back. The clock includes practice without notes. The exact time and calendar gap are shown together. Tap either excerpt for the full entry.

### A useful experiment

When logging a session, open **Start a replay challenge**. Pick a task you can repeat under similar conditions. For example, explain recursion to a beginner without notes. Select **Written notes**, then write where your explanation broke down. For a quantitative test, choose a direction and a fixed unit, such as fewer minutes for the same set of five problems.

Repeat the task later from **Skills → your skill → Replay challenges**. **Log another attempt** adds a real session. If you already logged that time, edit the existing entry instead. Choose any two attempts to see the results and the practice between them. You can mark a breakthrough independently by describing it in a note. Neither marking a breakthrough nor changing a score earns extra time.

Choose a new challenge if the task or unit changes. Definitions stay fixed across attempts. To fix a mistaken task definition, edit the original session, select a new challenge and reassign any other attempts. Removing the last attempt removes the definition. For the precise treatment of same-day entries and the two comparison clocks, see [Design decisions](DESIGN_DECISIONS.md).

## Local ownership and backups

**Your browser profile is the only working copy.** Clearing site data, losing a device, using a private window or storage eviction can erase it. A change of browser, origin, hosting path or profile can look like a fresh installation. Keep regular independent backups even if the browser grants persistent storage.

### Export and transfer between devices

1. Open **Settings → Export backup**. Check the downloaded `cairn-YYYY-MM-DD.json` and keep a second copy somewhere safe. Make a fresh export after important changes and before switching devices.
2. Transfer that file privately. It is plain UTF-8 JSON containing your name, goal, skills, objectives, archive state, sessions, dates, notes, next steps, breakthroughs, challenge definitions and results. Levels are recalculated. Temporary recovery copies, unsaved drafts, installation status and cached assets stay on the original device.
3. Export any existing journal on the receiving device first. Choose **Settings → Import backup**, select the file and compare the two summaries, including their latest dates. Cancel if anything looks wrong. **Replace journal** replaces all current records on this device. There is no merge or automatic sync.
4. Check the latest entry and totals. Use one device for edits until you transfer back. Keep dated copies of both histories if they have diverged. Never put a personal backup in a public repository.

### Correct a mistake or recover

- Use **Undo** in the notification or **Settings → Undo last change** to review and restore the previous save. This is one step deep, with no redo. A subsequent save changes the undo point.
- A successful import retains a separate **Review pre-import copy** in Settings. It survives ordinary saves until the next replacement, including restoration of that copy. Review it before confirming.
- Invalid files fail before replacement. A full disk, blocked database or interrupted transaction cannot produce a successful save notification. Export existing records if possible, check available device space and permissions, and retry. If another tab saved first, copy your unsaved text somewhere safe and reload before re-entering it.
- When saved content cannot be read, editing pauses. Download the unreadable record for safekeeping. Review a previous save, the pre-import copy or a trusted backup and explicitly replace the damaged journal. If a newer version created the file, use a compatible release. Avoid clearing site data to troubleshoot.
- **Request persistent storage** asks the browser to reduce automatic eviction risk. The browser controls the outcome. Storage names are specific to Cairn and the project path. Other scripts hosted on the same origin, including other GitHub Pages projects, can still access that storage. Only use a hosting origin you trust.

## Build and run

Use Git and Node.js 24 with npm. The verified environment used Node 24.22.3. A new checkout needs package registry access for the pinned build dependencies. No separate account or API keys are required.

```sh
npm ci
npm run build
npm start
```

Visit [http://127.0.0.1:4173/hunter-leveler-v2.0/](http://127.0.0.1:4173/hunter-leveler-v2.0/). The included local server binds to loopback and serves only the production directory. Keep it running while developing. Rebuild after edits. Close all local Cairn tabs and reopen to activate a waiting service worker. A separate browser profile avoids interference with a real journal.

The build bundles the TypeScript and React application, local fonts and license notices, then creates an integrity-checked offline release from the final files. It validates the manifest, asset paths and digests. Keep an archive of the entire `dist/` directory for independent hosting. Any ordinary static HTTPS server that preserves these bytes can serve it at a directory URL. Opening `index.html` directly from the file system does not provide a service worker.

### Verify

```sh
npx playwright install chromium
npm run verify
```

The browser install is only needed if a usable Chromium is unavailable. The suite uses `CHROMIUM_PATH` when set, then `/usr/bin/chromium` if installed, then Playwright's Chromium. Use a supported machine with browser libraries installed. The tests start their own loopback server on port 4182, configurable with `CAIRN_TEST_PORT`. The update test uses another ephemeral port. Only synthetic browser profiles are used.

| Command            | Purpose                                                                                                                          |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `npm run check`    | Strict TypeScript, Prettier and script syntax                                                                                    |
| `npm test`         | Domain invariants, calendar checks, replay and long-history simulations                                                          |
| `npm run build`    | Bundle and independently audit the static release                                                                                |
| `npm run check:lf` | Inspect Git attributes, staged and working differences, tracked text and built files after a build                               |
| `npm run browser`  | Real Chromium, offline restart, failed and successful updates, storage fault injection, accessibility and responsive screenshots |
| `npm run verify`   | Run all checks in order                                                                                                          |
| `npm run art`      | Optional regeneration of the original static artwork from the seeded drawing script                                              |

Browser captures go to the ignored `test-results/views/` folder. Keep the checked-in art for a reproducible build across machines. The repository enforces LF independently of global Git settings. See [verification evidence](VERIFICATION.md) for measurements, limitations and the checkout simulation.

## GitHub Pages

After merging into `main` in `bharath130606/hunter-leveler-v2.0`, follow these steps.

1. Open the repository's **Settings → Pages → Build and deployment**. Set **Source** to **GitHub Actions**.
2. Open **Actions → Deploy Cairn to Pages → Run workflow**. Choose **main** and select **Run workflow**. Approve the environment only if your own repository rules require it.
3. Wait for the build and deployment jobs to succeed. Visit **https://bharath130606.github.io/hunter-leveler-v2.0/** including the trailing slash. The workflow publishes only `dist/`. Run it again on main when you choose to release an update.

The manual workflow is [pages.yml](.github/workflows/pages.yml). It runs the non-browser checks, builds the static output and uses separate build and deploy permissions. All links are relative and navigation uses hash fragments, so no server-side route fallback is required. A push or pull request by itself does not publish anything.

## Install and use offline

Visit online first and check **Settings → Offline access** for readiness before disconnecting. In Chrome or Edge, use the browser's install icon or menu. On Android, use **Install app** or **Add to Home screen**. Installation is optional. Reopen from the same browser profile and URL. Logging, editing, comparison, export and restoration stay local.

Updates stage a complete, digest-verified shell in a new scoped cache. Close all Cairn tabs and app windows to let the browser activate a waiting update. If it remains staged, save your changes and close other tabs. Use **Settings → Apply update and reload** in the remaining tab. The worker checks for other open Cairn windows first. A failed installation leaves the previous release available. Reconnect and open again to retry. If a first deployment fails, there is no earlier offline shell. Service worker availability depends on HTTPS or localhost and browser policy.

## Limits and credits

- Sessions use 1–1,440 whole minutes with a 1,440-minute total per calendar day. The date is a local day, independent of time zones after saving. A backup may be up to two dates ahead of the current device to accommodate travel. There is no fraud detection, automatic tracking or claim of measured competence.
- Version 1 supports up to 2,000 skills, 250,000 sessions and 64 MiB per serialized journal or imported file, whichever binds first. Browser quotas and memory can bind much earlier. Writes validate and replace a complete snapshot. Keep free space for the current, previous and recovery copies.
- The stack uses React, React DOM, Scheduler, Lucide, DM Sans and Lora. Runtime license texts are bundled in `dist/licenses.txt` and accessible from Settings. Original landscape, mark and icons are drawn in [scripts/art.mjs](scripts/art.mjs). No third-party assets are loaded at runtime from another host.
