# PartyVerse changelog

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
