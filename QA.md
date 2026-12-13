# PartyVerse 2.0 release assessment

Tested 13 December 2026 on Windows with Node 24.11.1, Next.js 16.5.1, headless Chrome and Firestore emulator 1.20.2. This is a local release candidate. Production sign-off is pending.

## Evidence

| Check | Result | Scope |
| --- | --- | --- |
| Original engine suite | 14/14 passed | Baseline before changes and included in the expanded suite |
| npm test | 32/32 passed | Deduction flows, scoring, privacy, validation, timeouts, all twelve new games, packs, blocking, takeover, cups and cancellation |
| npm run lint | Passed | ESLint recommended JavaScript rules with JSX parsing. No dedicated React Hooks or accessibility rule set. |
| npm run build | Passed | Production compilation, static hub, manifest and dynamic game endpoint |
| npm run test:ui | Passed | Chrome against production build on loopback, reduced motion, offline reload, all 15 games, local handoffs, scoring and game changes |
| HTTP checks in UI suite | Passed | Unsupported content, absent authentication, oversized payload and unknown action |
| Responsive checks | Passed | Hub scroll width and filters at 320, 375, 430, 768 and 1280 pixels. Local play at 320 pixels. No pixel-diff or physical device test. |
| npm run test:firestore | Passed | Isolated demo database with real rules and server transaction adapter. Member and private reads, denied listing, outsider and guest denial, protected documents, denied client write, concurrent joins, repeated answer, judging, removal and expiry |
| npm dependency check | 0 findings after overrides | Initial npm production audit reported 12 findings. npm installation audited the updated dependency tree. No forced Firebase major upgrade. |

The browser suite plays the deduction games through their first vote. It cancels a continuing Mafia round. The engine suite separately covers victory and parity. The browser test covers one custom-free route per game. It does not simulate all choices or player counts.

The first expiry test using a one-millisecond margin unexpectedly read a document. The rerun used explicit server reads from fresh and existing clients with a 60-second expiry margin and passed. Exact boundary behavior remains unverified. The engine rejects actions at or beyond expiry. Test the client independently because cached content may remain visible after permission changes.

## Audit findings and follow-up

| v1 observation | v2 response | Remaining check |
| --- | --- | --- |
| A missing host could strand a lobby or finished game. Only the host automatically advanced timeouts. | Activity timestamps, host lease recovery, explicit transfer, staggered fallback and manual continue. | Measure background suspension and takeover races on real phones. |
| Local device clocks drove countdowns. | Response time offset and server-enforced deadlines. | Measure skew on slow networks. A disconnected room waits for an active client. |
| Final results hid the last ballot. | Results display aggregate counts. User-visible nominations omit voter identities. | Very small groups may infer choices. |
| The room screen and game logic were tightly coupled. | Shared engine, challenge definitions, room transport, transaction and local handoff modules. | Further split the deduction switch and add React-specific lint rules. |
| Every connected seat held a private listener. | Conditional subscriptions and selective projection writes. | Measure real listener reads and index overhead at 12 seats. |
| The API read the full request before checking actual size. | Streamed byte cap, action checks and server-side role validation. | Test authenticated requests through deployed infrastructure. |
| Setup and QA documentation predated the lockfile. | Repeatable test scripts and updated release notes. | Recheck dependencies during each release. |

## Release gates

1. Use a staging Firebase project with anonymous sign-in and the supplied rules. Verify the intended Vercel environment mapping without copying credential values into logs or tickets. Validate a successful ID-token request, token refresh and revocation behavior. The emulator suite bypasses the HTTP identity layer.
2. Use distinct profiles and phones. Join by QR and link, reconnect, switch games, transfer the host, kill the host tab and let two players attempt recovery. Verify concurrent votes, timeouts, blocked seats and private role isolation. Check iOS Safari, Android Chrome and desktop keyboard and screen reader flows.
3. Check installability, offline relaunch, cache eviction and service worker upgrades over HTTPS. Local reload ends the current game. Online actions require connectivity. Never rely on local handoffs or shipped puzzle banks as protection against a player inspecting the browser.
4. Measure Firestore reads, writes, latency and contention under representative load. Per-UID limits are insufficient against rotating identities. Evaluate App Check and monitoring before a public rollout. Limit invites to trusted groups until then.
5. Confirm expiry near the exact cutoff. Review storage retention and run the existing cleanup command in dry-run mode before separately authorizing deletion. No cleanup ran during this work.
6. Deploy only after approval. Keep the previous deployment available. Drain active v2 rooms before rolling back to v1 because old clients cannot display new game IDs.
