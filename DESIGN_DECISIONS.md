# Why Cairn works this way

Product retrospective for version 1. The design evidence here comes from the brief, the mathematics, synthetic histories and running the finished application. The claims about motivation are hypotheses. I have no longitudinal usage study.

## A. Product thesis

The hardest question after six months of work is often “What used to be hard for me?” A calendar can tell you when you showed up. It cannot recover the experience of needing hints on the very problem you can now solve unaided.

I built Cairn around three kinds of evidence.

| Question             | Evidence Cairn keeps                                        | What it can support                          |
| -------------------- | ----------------------------------------------------------- | -------------------------------------------- |
| What did I put in?   | Dated minutes, grouped by skill                             | Accumulated practice, active days and levels |
| What changed?        | An observation in your own words, optionally a breakthrough | A dated claim you can revisit                |
| Can I show it again? | Attempts at a specified task under comparable conditions    | A direct comparison of your reported results |

The smallest useful entry is a skill, a day and a duration. Writing one sentence makes that same entry much more valuable later. A task, result or next step can be added when the work justifies it. Everything grows out of that one record. A person should be able to start immediately, take a year off and come back to evidence they recognize.

The core design bet is that seeing an earlier version of your own thinking will send you back to practice more reliably than watching a count reset at midnight.

## B. Product identity

A **cairn** is a marker built from individual stones. The small unit matters and the marker helps someone find the trail again. That felt appropriate for a journal you might open after exam season, injury or a change of direction.

The opening landscape is an original seeded drawing. [The drawing code](scripts/art.mjs) builds ridges, a lake, a distant hiker, stone markers and paper grain. The dark side carries the greeting and effort total. Warm light sits in the distance. The small figure gives the view scale. You are already on the path when you open the app, including at level one.

I wanted quiet confidence, with a moment of recognition after real work. Lora is used for the greeting, major headings and your own words in rewind. DM Sans carries compact controls and numbers. Gold marks earned progress and the stone emblem. Teal carries actions and the practice map. Check marks, dates, numeric totals and text keep meaning available without color. The layout moves navigation below the content on phones, within thumb reach. The repeated logging flow gets no sound, timed interstitial or compulsory celebration.

[Today](docs/today.png), [Journey](docs/journey.png) and [a mobile level crossing](docs/level.png) show the result with test data. The screenshots are outside the deployed shell.

## C. Alternative directions considered

I evaluated three distinct products against the same criteria. How much friction would a tired user encounter? How much would the evidence mean in ten years? What incentive would the system create during a difficult month?

| Concept                                                                    | Benefit                                                                                                    | Cost and decision                                                                                                                                                                                                                                                         |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A character campaign with a skill tree, ranks and quests                   | A clear short-term objective and a visible character arc. Straightforward to check off on an ordinary day. | Authoring branches for every possible real skill asks the user to predict the future. Arbitrary unlocks make rehearsing easy tasks more profitable than attempting difficult work. I retained visible levels and let the person specify the next experiment.              |
| A portfolio of proof, organized around projects and before/after artifacts | Useful for interviews and demonstrations. The record could tell a convincing story about competence.       | Many valuable sessions produce nothing publishable. Capturing files after every practice adds friction, storage risk and difficult transfers. A short self-authored observation can survive in plain JSON, including on the days a project went badly.                    |
| A planning coach built around a weekly calendar and adaptive goals         | Directly helps allocate scarce time among abilities. Strong when a deadline is approaching.                | A plan changes quickly, a missed plan can feel punitive, and occupancy says little about what happened. There is no reliable local measurement of a student's exams, energy or available time. One optional weekly target and an explicit next step keep the useful part. |

The chosen journal admits a ten-minute session on an ordinary day. When an exceptional event does happen, it uses the same interface. Its value increases as the gap between the oldest and newest observations grows.

## D. What I took from Hunter System

I used the conceptual description in the brief. The older project was not consulted.

- **A personal character arc.** Skill levels and the overall level retain a familiar, satisfying signal of sustained work. The unit underneath both is the same minute. Someone can audit the total with a calculator.
- **Ownership of the skill list.** A user can practice a language, a programming concept or an ability I have never heard of. The six starter choices are shortcuts that write nothing until a session is saved.
- **Breakthroughs independent of time.** A first independent solution deserves its own record even when it happens in a short session. Describing it is the entire requirement.
- **Fast capture and long-term ownership.** Preset durations, a keyboard shortcut, local operation, immutable IDs and JSON transfer preserve the practical value of a personal tool.

## E. What I rejected

I rejected streak resets, decay and catch-up debt. An interruption can affect performance, but the software cannot infer that from a gap. It can accurately display a quiet week and let the user run the same experiment again.

I omitted rank titles such as “expert,” a 10,000-hour finish line, bonuses for long sessions, and extra points for writing more notes. They would turn a proxy into a judgment or give people a reason to change their reporting. A novice who logs hundreds of hours should see those hours and still be free to say a problem remains difficult.

I left out a background timer. In an offline mobile browser, an unattended timer can silently count sleep and interruptions. The chosen interaction asks for practiced minutes, accepts corrections and avoids storing a second unfinished-session state.

No attachment store, account or cloud merge is required. This limits evidence to text and numbers and demands discipline when switching devices. A portable file that can be read independently of the original software was a stronger ownership guarantee for this release. No personal content has to leave the browser.

## F. What I invented

### Practice rewind

The signature mechanism is the combination of a historical cutoff, a skill-specific effort clock and two actual pieces of writing. It works even when you never planned a test.

[Journey](src/journey.tsx) chooses a period. [Practice rewind](src/rewind.tsx) finds a skill's last note inside it and all earlier notes through the cutoff. Every session, including a silent one, advances that skill's clock. The left card can be moved through actual earlier observations while the right card stays fixed. A short list of jumps finds real notes close to familiar effort distances. A click opens the underlying entry for inspection or correction.

Imagine a February note after 35 minutes, “Copied the traversal from a tutorial.” After a long gap and ten more hours of work, a later note says “Wrote it from memory.” With the two cards together, the person sees their words, the elapsed calendar days and the amount of intervening effort. An unrelated month spent learning guitar adds nothing to the programming clock.

Cumulative sums and nearest-neighbor lookup are established techniques. The product decision I consider distinctive is making practice time the address of a memory, then displaying the honest calendar gap alongside it. A system that guessed an improvement score from the words would take away the user's judgment.

### Challenge replay

A second mechanism handles evidence a person deliberately collects. A fixed prompt, optional unit and direction preserve context. Two attempts can be compared across a long span or around a plateau. [Replay](src/skills.tsx) includes the other practice for that skill strictly between those attempts and surfaces its notes. This answers “What was I working on then?” without suggesting that any particular activity caused the difference.

Repeat testing is familiar. The contribution here is keeping the two measurements, the intervening work and the person's interpretation together. A lower time is only displayed as improved when the person selected “Lower is better.” Written observations are never ranked. A result can get worse on the same day an effort level rises. That is a valid outcome.

### Leaving a useful way back

A next step belongs to the session where it was conceived. It appears in the next log for that skill, on its detail page and, for the latest active session, on Today. The following session supersedes it. A blank next step clears the immediate prompt while the earlier plan remains searchable. After seven days away the greeting and return card change. There is no lecture, debt or automatic change to a goal.

This is a modest adaptation of leaving a bookmark. The work saved is deciding how to restart when the previous mental context has disappeared.

## G. Progression mathematics

The implemented rules are in [progress.ts](src/progress.ts), [dates.ts](src/dates.ts) and [model.ts](src/model.ts). No level, aggregate or medal is an independent source of truth.

### Time and levels

For skill s, sum the positive integer minutes in its sessions. The overall total is the sum across all sessions, including archived skills. A level starts at 1. The additional cost from level L to L + 1 is `min(30 × L, 1500)` minutes. Define `b = min(L, 50)`. The cumulative threshold is

```text
T(L) = 15 × b × (b − 1) + 1500 × (L − b)
```

The displayed level is the largest L with `T(L) ≤ m` for total minutes m. Below 36,750 minutes, the implementation uses `floor((1 + sqrt(1 + 4m/15)) / 2)`. Above that point, including equality, it uses `50 + floor((m − 36750) / 1500)`. The bar is `(m − T(L)) / (T(L+1) − T(L))`. A bar at zero immediately after a crossing means a new interval has begun. The remaining time is shown in text.

| Practice history                           | Level | Reading                                             |
| ------------------------------------------ | ----: | --------------------------------------------------- |
| 0 or 1 minute                              |     1 | The first minute leaves 29 minutes to level 2       |
| 29 → 30 minutes                            | 1 → 2 | The next crossing is at 90 minutes                  |
| 90 → 180 minutes                           | 3 → 4 | A 90-minute session can cross this whole interval   |
| 15 minutes three times weekly for 52 weeks |    13 | Exactly 2,340 minutes                               |
| 612 hours 30 minutes                       |    50 | The next step costs 25 hours, as do all later steps |
| 4 hours daily for 365 days                 |    83 | 150 minutes remain to the next level                |
| 10,000 hours                               |   425 | No special claim of mastery                         |
| 100,000 hours                              | 4,025 | Same 25-hour interval                               |

An uncapped triangular cost would eventually make a single level take months for a casual learner. A fixed short interval would make an intensive first week a blur of rewards. The cap preserves an early change of pace and a predictable later one. It also reveals the tradeoff. A casual long-term practitioner may go many weeks between high-level crossings. Rewind, the weekly view and breakthroughs carry the story during that interval.

A 30-minute programming session and 60 minutes of singing give level 2 in each skill and level 3 overall. Splitting either session cannot increase total credit. A correction from 60 to 50 leaves 80 minutes overall, returning the overall level to 2. An archive action changes no sum. A deletion changes only the affected records and their derivatives. Edits do not replay a celebration.

### Integrity and comparisons

- One date can contain at most 1,440 minutes across all skills. A duplicate signature combines skill, day, minutes, normalized note, challenge ID and result. A second genuine session with the same attributes needs a distinguishing note. IDs are independently unique. The application cannot verify truth or detect all overlapping practice.
- Local dates are stored as calendar strings. Sorting is chronological and stable within each day by original insertion order, preserved by edits and backup round trips. Ties are deterministic. If a person records several same-day sessions out of order, the app cannot recover their real sequence. Calendar arithmetic uses UTC day labels so 23- and 25-hour daylight-saving days still count as one day. The 24-hour cap is a deliberate civil-day convention.
- The map bins are zero, 1–14, 15–44, 45–89 and 90 or more minutes. A weekly goal is a reversible preference. It grants nothing and never subtracts time. Period levels compare the cumulative total strictly before the start with the cumulative total through the inclusive end.
- For rewind, a note's position is cumulative skill minutes **through** its session. The difference excludes the earlier session and includes the later one. Jump targets are 1, 10, 100 and 1,000 hours back when the span permits. The algorithm selects the closest earlier note by absolute effort distance, preferring the older one on ties. It suppresses duplicate jumps and offers the first note separately. It reports the actual distance even when the requested target falls in a large gap.
- In replay, the interior sum excludes **both** endpoint sessions. It measures other practice outside the two tests. An intermediate attempt counts if it is between them. Numeric change is later minus earlier, rounded to four decimal places. Inputs are bounded by ±1 billion with at most four decimal places. A decrease is favorable only for a lower-is-better task. Conditions, measurement quality and causal explanations remain unknown.
- At the 250,000-session ceiling, even 1,440 minutes per record is only 360 million minutes. The largest theoretical level is 240,025. All minute arithmetic remains within exact JavaScript integers. The 64 MiB serialized limit, available memory, current date, human lifespan and storage quota are more binding in practice.

## H. Feature economy

The most valuable interaction is a quick, correct log. The most valuable record is a sentence about what was hard or newly possible. The mechanisms worth protecting are reliable correction, a useful way to resume and the ability to retrieve that sentence in context years later.

The hardest decision was keeping two comparison mechanisms. A formal task creates evidence with a declared unit, direction and prompt. Most people will not have the foresight to set one up before the interesting change occurs. Rewind can recover that earlier perspective from a casual note. These solve different problems and share a single data model, so I kept both. They stay out of the required logging path.

If simplification were necessary, I would remove the weekly goal first. The activity map, effort totals and notes are already useful without a target. I would next reduce the number of icon choices. I would protect backup review and the previous-save copy even if they took more engineering effort than either of those visible features.

## I. Technical architecture

### Boundaries

- [app.tsx](src/app.tsx) owns the current committed snapshot, routes, dialogs, clock and update status. Native hash navigation keeps the browser's back button and project-directory refresh working. React handles small dependent forms and component updates. Strict TypeScript catches broken relationships during development.
- [model.ts](src/model.ts) defines the portable representation and validates both imported and local data. [progress.ts](src/progress.ts) produces sorted per-skill and per-challenge indexes, minute totals and comparisons. [dates.ts](src/dates.ts) separates local clock readings from civil-day arithmetic. The domain modules can run independently in Node.
- [log.tsx](src/log.tsx) turns a form into a candidate book. [vault.ts](src/vault.ts) commits it. The app updates its visible book and shows a success message only after the IndexedDB completion event. [settings.tsx](src/settings.tsx) handles transfer previews, recovery and confirmations.
- [today.tsx](src/today.tsx), [skills.tsx](src/skills.tsx), [journal.tsx](src/journal.tsx), [journey.tsx](src/journey.tsx) and [rewind.tsx](src/rewind.tsx) present the same underlying records. [ui.tsx](src/ui.tsx) shares accessible dialog behavior, icons, cards and paged entry lists.

### Durability and evolution

The database name includes the app identity and project path. Its version 1 store holds serialized JSON and a separate revision ID. New records get random UUIDs. A full-book design makes cross-record validation, full rollback and portable transfer straightforward. It costs more memory and write bandwidth than an incremental event store. It also avoids a log of commands that future versions would have to keep interpreting forever.

For each write, validate shape, types, ranges, identifiers, relationships and invariants, then serialize. Read the latest stored bytes and revision in one exclusive read-write transaction and compare them with the snapshot the editor actually saw. Queue the undo copy, optional pre-import copy, new body and new revision together. An abort commits none of them. A notification channel provides an early warning, while the transaction remains authoritative if the channel is unavailable. Export rechecks the stored snapshot too.

A malformed save pauses editing. Recovery can use a separately validated previous copy or a file. The user can download the unreadable data first. There is one normal undo, one pre-replacement checkpoint and a damaged-record slot for recovery. These share the device's failure domain. External backups are essential. Plain JSON is easy to inspect and sensitive to disclose. React renders imported strings as text, and the content policy restricts scripts, connections, fonts and images to the local origin. Namespacing avoids accidents but cannot stop a hostile same-origin application.

The version inside the file is separate from the database layout and the release digest. Version 1 has no predecessor to migrate. Unknown formats and versions fail closed. A future release should preserve the old bytes, validate against the old schema, run an explicit transformation, validate the new representation and swap it atomically with a recovery point. Retain IDs, day strings and array order. Add round-trip fixtures for every previously released version. Only a store-layout change should require an IndexedDB upgrade.

### Distribution and testing

[build.mjs](scripts/build.mjs) runs esbuild and bundles dependencies locally. The artwork is pre-rendered, so scrolling does not run the procedural drawing algorithm. The shell is approximately 1.07 MB before transfer compression. Release identity incorporates the worker template and the ordered digest manifest. The worker is outside the manifest to avoid self-reference. A separate [audit](scripts/audit.mjs) hashes final output independently, checks precise inventory and asset paths, inspects PNG dimensions and parses the web manifest. The production server needs only static files.

[The worker](scripts/worker.js) fetches its exact allowlist without credentials during installation, checks every response, then populates a new cache. A waiting version leaves active clients alone. Activation claims the scope and removes obsolete releases with the same application and scope prefix. A separate IndexedDB namespace holds the journal. Failed installs do not replace the working worker. A fast close and reopen can race browser activation. Settings offers explicit activation of a waiting release. It requires saved settings and asks the worker to check for other open windows under this scope before taking control. The requesting tab reloads on controller change. This avoids forcing a reload in the middle of another tab’s practice entry.

Indexes are rebuilt only for a changed book. Journal rows, skills and challenge lists render in batches. Above 100 attempts a comparison uses two bounded sliders instead of thousands of option elements. The map sizes itself to keep the calendar cells usable. Rewind scans recorded notes up to the period end. Serialization, validation and free-text filtering still scale with journal size. Profiling a 30-year browser fixture justified explicit limits and paginated rendering. If a real phone regularly stalls on saves, the next step would be moving validation off the main thread or adopting a transactional per-session store with periodic snapshots, with an explicit migration test.

Node tests exercise domain rules and long histories. Playwright drives the production site, tests data transfer and injected transaction faults, and opens a persistent Chromium profile offline. Only the update test varies the served release, using isolated in-memory builds. The [verification report](VERIFICATION.md) gives commands and machine-specific observations.

## J. Self-critique

| Perspective           | Problem found in review                                                                                                              | Change made during development                                                                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| First visit           | An empty history could ask for setup before showing any value. The final skill row was also below the fold on a short laptop.        | Suggested skills open a real log and create nothing until submitted. Reduced short-screen spacing and kept the custom option visible.                                      |
| Daily use             | The same next step appeared twice. Escape lost focus, and the journal search icon overlapped text.                                   | The highlighted skill shows its objective instead of repeating the plan. Dialog cleanup restores focus before unmount. Fixed search padding and added keyboard submission. |
| Long-term use         | An impressive total could accumulate without any planned challenge. An enormous attempt picker would be hard to navigate.            | Added rewind for ordinary notes, a historical cutoff, and bounded controls for large challenge histories.                                                                  |
| Skeptical engineering | A stale tab could export an obsolete backup. A failed final write could otherwise leave partial state.                               | Export checks the current revision. Tests abort the last write, simulate quota failure and attempt a stale edit with the notification channel disabled.                    |
| Product design        | A long skill name on a narrow phone became a tall column between controls. A nested CSS selector aligned progress to the wrong edge. | Separated long titles from actions, moved replay controls above long mobile histories, fixed meter alignment and made the calendar adapt to its container.                 |

The strongest aspect is that a single honest sentence can remain useful even if the user never sets a goal or repeats a test. The weakest is dependence on the person remembering to write that sentence and keep independent files. Someone who only logs minutes will have a reliable time ledger and levels, but very little evidence of changed ability. A polished comparison between poorly controlled experiments may still be misleading.

I would watch whether first-time users understand the difference between a skill and a repeated task, whether the next-step field helps after a long break and whether anyone can restore a file without reading the manual. Consistent trouble finding replay would justify a more visible entry point. Frequent entry abandonment would argue for a smaller quick-log form. If people repeatedly diverge their phone and laptop copies, a carefully designed conflict preview would become more important than additional visualizations.

## K. Final evaluation

The implemented experience covers an entire local cycle. Record real work, look back in calendar time or practiced hours, compare an attempt, revise a mistaken record and carry the journal to another browser. These are behaviors exercised with synthetic data. The code has no paid service or remote inference dependency.

Whether the comparison prompts more practice, whether the level curve stays motivating and whether someone will still care about a ten-year-old entry are open questions. The simulations establish arithmetic behavior and reveal performance costs. They cannot demonstrate a lifetime of use. I would use this release for an everyday personal journal with regular exports and one authoritative device at a time.
