# PartyVerse release plan

The release keeps the 21 existing games, two execution paths and 12-seat maximum. Work prioritized play and fairness, then reliability, then presentation. The requested 70/20/10 split guided priorities. No timesheet measurements were made.

| Sprint | Delivered work | Acceptance check |
| --- | --- | --- |
| 1 · Audit | Read the installed Next guides, reviewed both runtime paths, recorded competitor evidence, isolated the turn-order leak. | Preserve the 49 baseline tests. Changing only private role randomness cannot change the public speaking order. |
| 2 · Imposter | Private deal, eligible counts, word history, optional hints, independent turns, multi-round pursuit, configurable matching. | At least 2,000 distinct cards. All named decks have three nonempty tiers. Exercise both winners, stale guesses and a three-imposter hunt. |
| 3 · Mafia | Simultaneous resolution, optional Tracker and Bodyguard, morning reports, trials, narrator and recap. | Simulate both winners for each of 100 supported size, faction and advanced-role configurations. Exercise the day limit and ballot retries. |
| 4 · Rooms | Configurable idle time, closure, scheduled cleanup, private subscriptions and takeover. | Test actual demo database rules, cleanup, duplicates, blocked access and concurrent submissions. Rejoin after an outage. Verify a former host has relinquished controls. |
| 5 · Interface | Feature both deduction games, prioritize Start, gate night controls, add mini-tutorials and per-phase timing. | Check layouts from 320 to 1280 pixels. Complete both games in local and online browser tests. Inspect real phase screenshots. |
| 6 · Security and performance | Check public state types, clock ordering, visibility changes, ballot removal and conditional listeners. | Verify private views, denied reads and writes, timer bounds, fixture operation counts and offline shell loading. Record unresolved expiry behavior. |
| 7 · Regression and handoff | Production build, repeatable CI, documented setup, illustrated rules and source archive. | Check lint, types, tests, build and package contents. Track live rollout separately. |

## Release boundary

[QA.md](QA.md) records executed checks and the staging gates. The candidate is prepared for a controlled rollout. Verify active listener expiry on a staging Firebase project before relying on its cutoff. Validate the scheduled sweep with disposable data, enable abuse monitoring and run a phone playtest. Clear active older rooms before deployment. Roll back by redeploying the previous version after active sessions finish.
