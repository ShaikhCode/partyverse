# PartyVerse architecture and design decisions

## Two execution paths

- A single device uses app/local.jsx, an in-memory room, and the shared game engine. The device changes hands behind a privacy screen. Its operator can inspect memory, so use this mode only among trusted players. Names can be remembered by explicit choice. Current roles, submissions and scores are never saved as local preferences.
- A connected room uses app/party.jsx for navigation and presentation. app/session.js loads Firebase on demand. The Node handler in app/api/game/route.js validates the request envelope and verifies identity. lib/transaction.mjs runs authoritative moves in a Firestore transaction. The client sends intent and a phase sequence. The server chooses roles and checks membership, deadlines, eligibility and host powers.
- lib/engine.mjs handles deduction transitions, terminal scoring, progression and private projections. lib/party-rules.mjs contains options, prompt translations, phase times and expiry. lib/arcade.mjs handles short games. app/game.jsx and app/arcade.jsx render these experiences. app/table.jsx contains room controls, settings and report sharing.
- Room data is visible to members, including spectators. The public screen is a presentation mode within a participant session. It is unsuitable for handing over an unlocked host device. Private roles and judge exclusions live in per-seat projections. Internal game state and rate records stay server-side. Published rules must match firestore.rules. Never grant direct client writes.
- Prompt libraries ship to support offline use. Knowledge games are for friendly play. A determined client can inspect built-in question banks. Remote users cannot choose their own authoritative score.

## Deduction engine

The member document follows `lib/state.d.ts`. Phase names derive from the catalog. The engine checks actor, phase sequence, deadline and target before committing the cloned state. The sequence changes on controls such as extension while the separate step identifies an actual transition. This keeps a draft in place during an extension and still rejects stale requests.

The API inserts a private reveal before connected deduction play. The real opening turn and duration wait in the internal state. Acknowledgements by all active seats, a deadline or a host skip start the first turn. Local Imposter uses the same pass. Local Mafia combines role and first action, then circulates the device to all survivors for morning findings before discussion.

The library and accepted variants are in `lib/words.mjs`. The lobby imports category names from a small separate module. `lib/imposter.mjs` handles word history, repeat weighting, clue checks and guesses. `lib/mafia.mjs` resolves simultaneous powers and records the private report. Recap statistics and the timeline become public at victory or draw. Votes are secret by default. Named mode requires a lobby setting and displays choices only after the ballot closes.

## Design research

The following references informed the original mechanics and artwork.

| Reference | Decision |
| --- | --- |
| [Jackbox accessibility](https://support.jackboxgames.com/hc/en-us/articles/15794801592855-What-accessibility-features-are-available-in-your-games) and [Fibbage](https://www.jackboxgames.com/blog/no-lie-fibbage-is-out-now-as-a-physical-board-game) | Offer adjustable pace and simultaneous writing. Bluff Battle rewards catching the truth or fooling a friend, capped at one win. |
| [Undercover](https://www.undercovergame.com/rules) and [Imposter](https://imposterparty.app/rules) | Separate the no-word outsider from the uncertain minority. In Near Miss, every seat receives the same role label and just one word. |
| [Mafia](https://images-cdn.fantasyflightgames.com/filer_public/83/7a/837a5b73-ea6d-4aaa-b723-cbc1a201ce21/va95_mafia_rules_eng_v5compressed.pdf) and [Spyfall](https://www.spyfall.live/gamerules) | Alternate hidden action with discussion. Keep differentiated private controls and explicit victory checks. |
| [Make it Meme](https://makeitmeme.com/app/) and [Gartic Phone](https://garticphone.com/en) | Separate creation, anonymous judging and reveal. Text submissions keep hardware and network demands low. Drawing and asset storage are out of scope for this release. |
| [Codenames](https://www.czechgames.com/for-press-games/codenames) | Encourage indirect associations. Pair and group matching use short prompts without a shared board or additional listeners. |

## Room lifecycle

A room has a six-hour absolute ceiling. Creation starts a 30-minute window. Meaningful actions refresh the idle window to 30 minutes in the lobby or results and 60 minutes in a round. Presence, resume and repeated joins by existing members do not keep a party alive indefinitely. Unresolved Mafia night moves avoid public writes. The host can add 15 minutes once to the idle allowance within the hard limit.

The server rejects actions at or after expiry. Firestore rules use request time. The client recalculates the expiry timer after confirmed snapshots, detaches subscriptions on expiry or exit and clears room state. An already-open connection has an unresolved emulator observation in QA.md. No software can recall a previously viewed role.

The host can override both idle windows with 15, 30, 60 or 120 minutes. An explicit close or final permanent departure deletes the parent, internal state and seat views atomically. Idle expiry can leave stored records. The daily Vercel job at `/api/cleanup` requires CRON_SECRET. It processes at most 25 expired rooms and 50 seven-day-old rate entries per run, rechecking each inside a transaction. Extend the sweep if new child collections are introduced. The manual cleanup utility scans up to 100 expired rooms and 200 stale rate records. Its default is a dry run.

## Concurrency and failure

- Timed moves use server deadlines. The client estimates clock offset using the response midpoint. A host attempts progression first. Other seats stagger requests. No active browser means no automatic phase progression.
- Host presence uses recent activity and a visible-tab heartbeat. A lease may be claimed after 150 seconds, or sooner on explicit departure. Backgrounding a phone can relinquish the seat’s hosting privileges. Same-profile tabs share identity and may issue duplicate requests.
- When available, a random request ID allows one retry after transport failure. The last eight successful receipts per identity are retained for up to 90 seconds on subsequent transactions. Replays return the prior code without applying another move. This is bounded deduplication. Two different intents with distinct IDs are still subject to phase and game rules.
- The service worker caches the shell and static assets. It excludes API results, Firebase records and invite URLs. Cached shells can be evicted. A production reload in offline mode starts a new local session.

## Firestore operation model

Measured with the transaction adapter and an instrumented in-memory store in tests/session.test.mjs. One Low Key round, four connected players, no heartbeat, no retries, room creation through final result, no rematch.

| Stage | Requests | Transaction reads | Writes |
| --- | ---: | ---: | ---: |
| Create | 1 | 3 | 3 |
| Join | 3 | 6 | 6 |
| Start | 1 | 3 | 3 |
| Submit, including final resolution | 4 | 12 | 12 |
| Total | 9 | 24 | 24 |

With immediate subscription after each join, estimate 1 + 2 + 3 + 4 room snapshots during creation and joins, then 4 at start and 16 across submissions. That adds roughly 30 listener document reads, for about 54 reads and 24 writes. No private listener is needed in Low Key. Local play performs zero game database operations. These are model estimates, not production billing measurements.

Budget separately for security-rule dependent reads, private projections, heartbeats, rejected actions, reconnects, contention retries, moderation, chat and cleanup. An accepted host pulse normally uses two transaction reads and two writes plus room listener fan-out. Field updates reduce write payloads but still count as document writes. A single room document remains the serialization point. Keep the twelve-seat cap and profile contention before expanding it. See [Firestore pricing](https://firebase.google.com/docs/firestore/pricing).
