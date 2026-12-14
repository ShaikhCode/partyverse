# PartyVerse changelog

## 3.0.0 · 14 December 2026 · Release candidate

- Fixed the outsider-first leak. Imposter now supports up to three imposters, no-word or hint play, shuffled turns, free discussion, configurable guessing and a 2,100-card library with 17 categories.
- Added private opening checks, Mafia coordination, optional Bodyguard and Tracker, trials, a text and voice narrator, private morning reports, a 30-day draw limit and an end-of-match timeline.
- Added house timers, per-seat timing on shared devices, idle presets, immediate closure, scheduled expiry cleanup and reset of named ballot history.
- Featured both games on the launcher, moved Start above optional settings and added interactive deduction tutorials. Fixed the offline warmup of the lazy local engine.
- Added a typed room contract, Firestore retention tests, a connected Playwright suite, CI and installation checks. Use a fresh build and drain older sessions. Supply CRON_SECRET for the daily job. See [QA.md](QA.md) for the expiry caveat and staging checks.

## Earlier party sessions

- Expanded to 21 games with Near Miss, Bluff Battle, Wrong Answers Only and Pick a Side. Added prompt rotation, selected Hindi and Hinglish packs, practice, favorite and recent tiles, and Surprise Me.
- Added seat readiness, spectator seats, room lock, host pause and continue, manual pacing, timer extensions, skip, restart, close, rematch, optional named and revised ballots, abstentions and a single runoff.
- Added player cards, timer rings, progress, optional fullscreen and vibration, public presentation view, hot streaks and shareable standings.
- Enforced 30-minute lobby and 60-minute active idle windows with a bounded extension and six-hour ceiling. Added retry receipts, smaller document updates and a measured transaction budget.
- Added development-only type checking and extended engine, browser and emulator coverage. See QA.md for remaining release gates.

## Earlier mobile arcade pass

- Replaced the marketing page with an illustrated launcher, phone bottom sheets, compact lobby and game-specific controls. Updated handoffs and shared results.
- Added Double Take and Mind Games, bringing the catalog to 17. Existing room paths and settings remain unchanged.
- Added member-only resume, lighter join transactions, server-confirmed initial snapshots and listener expiry handling. See QA.md for the open existing-connection expiry issue.
- Added full-table simulations, modal keyboard checks and an online failure test.

## 2.0.0 · 13 December 2026

### Games and sessions

- Expanded Imposter, Mafia and Spyfall into a 15-game catalog. Added Brainwave, Ballpark, Unspun, Afterimage, Quick Sum, Misfit, Punchline, One of One, Usual Suspect, Against the Tide, In Sync and Low Key.
- Added single-device handoffs, in-person rooms and remote play. Hosts can switch games between rounds, supply custom prompts for five games and run three-round cups.
- Added QR invitations, filterable game posters, sound controls, session standings and final tallies. The production web app supports an offline return to the hub.

### Reliability and privacy

- Added clock offset correction, staggered timer fallback, explicit away status, host recovery and saved-room resume. Hosts can cancel stalled rounds without awarding points.
- Added stale-command checks for roster changes, an optional seat block, a chat cooldown and a bounded request reader. Individual nominations remain private in the results.
- Separated UI, transport, game logic and Firestore transactions. Private listeners are active only for games and phases that need them. Presence requests skip the internal document. Local play avoids Firebase.
- Updated the lockfile, introduced targeted transitive dependency overrides, and added browser, engine and emulator tests.

### Upgrade

The Firestore paths, existing deployment settings, anonymous identities and room codes remain compatible. Refresh old clients before starting new games. Existing rooms retain their six-hour lifetime. No automated deployment or cleanup accompanies this release.

## 1.0.0

Initial three-game release with Firebase anonymous sessions, server-authoritative gameplay, private player views and engine tests.
