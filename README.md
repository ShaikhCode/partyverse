# PartyVerse 3.0

PartyVerse brings 21 party games to a single device or a group of connected browsers. Tap an illustrated tile to play or its information icon for rules. Use **Pass & Play** for a shared screen, **Party** for separate screens in the same room, or **Online** for remote friends. Party uses spoken discussion in the deduction games. Online offers text chat during discussion. Party and Online both require Firebase.

![PartyVerse game picker on desktop](docs/screens/hub1280.png)

| Pass the device | Check a private card | See a round result |
| --- | --- | --- |
| ![Handoff](docs/screens/handoff.png) | ![Imposter card](docs/screens/imposter-local-card.png) | ![Low Key results](docs/screens/result.png) |

[Gameplay and voting](#game-rule-details) · [Deployment](#online-setup-windows-or-macoslinux) · [Architecture](ARCHITECTURE.md) · [Test evidence](QA.md) · [Product audit](AUDIT.md) · [Release plan](PLAN.md)

## Start locally

Use Node 22 or later and the checked-in npm lockfile. Run `npm ci`, then `npm run dev`. Open the local URL and choose Pass & Play. No Firebase account or connection is needed for this path.

For offline use, run `npm run build` and `npm start`. Visit the home page on localhost or HTTPS while connected and allow the service worker to install. Reopen the home page offline. The shell caches the home page, manifest, icon and same-origin Next static assets. No room documents, invite URLs or game API responses enter the service worker cache. A browser may evict the cache. Local games live in memory and end on reload. Shared-device privacy assumes players hand over the device at the prompt and do not inspect its memory.

## Game shelf

All games allow up to 12 players. Each winner gets one point by default. Unanswered timed prompts count as abstentions.

| Game | Min | Goal |
| --- | ---: | --- |
| Imposter | 3 | Give clues, vote and survive a final word guess. |
| Mafia | 5 | Use night powers, debate and vote until town or mafia win. |
| Spyfall | 3 | Question another player and identify the spy before the location is guessed. |
| Brainwave | 2 | Pick a correct trivia answer. |
| Ballpark | 2 | Estimate a quantity. Closest answers score. |
| Unspun | 2 | Put scrambled letters back in order. |
| Afterimage | 2 | Recall seven digits, or nine on Hard, after a timed look. |
| Quick Sum | 2 | Solve an arithmetic expression. |
| Misfit | 2 | Spot the exception. The result explains the pattern. |
| Punchline | 3 | Submit a caption and vote on shuffled entries. |
| One of One | 3 | Submit a category answer. Duplicates cancel before judging. |
| Usual Suspect | 3 | Nominate a friend. See aggregate totals. |
| Against the Tide | 3 | Choose the smaller nonempty side. |
| In Sync | 2 | Find the largest matching association of at least two players. |
| Low Key | 2 | Pick the smallest unique number between 1 and 9. |
| Double Take | 3 | Answer a prompt. Only groups of exactly two matching answers score. |
| Mind Games | 3 | Pick 0–100. Closest to two thirds of the group average wins. At least two submissions are needed. |
| Near Miss | 3 | Identify the player who unknowingly received a different word. |
| Bluff Battle | 3 | Write a fake definition. Score by finding the truth or fooling someone. |
| Wrong Answers Only | 3 | Invent an absurd answer and vote for the funniest one. |
| Pick a Side | 3 | Choose between two scenarios. The larger group scores unless tied. |

## A first party

1. Tap **Surprise me** or a tile. For a three-tap practice run, choose **Pass & Play** and **Practice**. One person controls all practice seats.
2. For connected play, enter a nickname and create a room. Invite friends by QR, link or code. Players can mark themselves ready or spectate from the lobby. Ready indicators are advisory. Spectators occupy a seat, receive no role, and cannot score.
3. Hosts can lock entry and open **House rules**. Quick Play is the default. Try Chill or Chaos, or enter 5–600 whole seconds per timed phase. Apply changes before starting. The controls vary by game. Manual play keeps the memory study phase timed. Agreement on house rules is especially important for named ballots.
4. Choose **Start game**. The host can pause, continue, add up to three 15-second extensions per timed phase, skip, restart, end a round or close the room. A forced advance counts unanswered choices as abstentions. Use Big Screen only on a trusted device.
5. Choose **Rematch** for the same game, or return to the lobby to switch games. Share standings with the group, including the longest winning streak when it reaches two.

Content in selected games is available in English, Hindi and Hinglish. This setting changes prompts in Punchline, Double Take, In Sync, Usual Suspect, Pick a Side and Wrong Answers Only. Interface text remains English. Custom packs override the language selection.

## Interface and recovery

The launcher filters scroll horizontally on small screens. Mobile dialogs open from the bottom. Escape returns focus to the launcher. System fonts and inline SVGs need no external asset requests. The role card hides again when the tab becomes hidden.

Resume requires an existing seat for the authenticated browser identity. If the identity changed, use Join to request a seat in an open lobby. Initial room and private data wait for server confirmation. The app stops room subscriptions at estimated expiry. Membership and deadlines are checked independently on the server. See QA.md for the emulator boundary caveat. Presence, joins and resumes skip the internal document read.

## Playing a session

- Share an invite link, QR or six-character code. Use separate browser profiles for different seats. Refreshing an invite in the original browser attempts to resume the saved seat. Clearing site data loses that identity.
- Change games or online room mode in the lobby. One room keeps its roster and session points. A permanent departure removes the seat and its session score. Hosts can transfer control, remove a player or block their current identity. A block cannot identify someone who signs in with a new identity.
- Start a cup to count points separately for the next three completed rounds. Switch games between rounds. Cancelled rounds award no points and do not consume a cup round. Ties share rank. Standings list current seats.
- Custom packs support Imposter, Wrong Answers Only, Double Take, Punchline, One of One, In Sync, Usual Suspect and Unspun. Enter up to 15 distinct lines. Prompts are limited to 48 characters and scrambled words to 3–18 English letters. A blank submission restores defaults. Switching games clears the pack. Only use content suitable for the group.
- Pass & Play defaults to untimed private turns. Turn off Unlimited time in House rules to give each player a timer starting after handoff. Everyone watches Afterimage together. Discuss out loud. In local Spyfall, the spy can guess on a private question or answer turn. In Mafia all surviving players receive the device at night, including Citizens. Everyone still alive checks their card privately again at dawn.
- Sound is optional. The UI supports keyboard navigation, reduced motion and visible focus. Keep hidden roles away from spectators.

## Online setup (Windows or macOS/Linux)

Requirements: Node.js 22 LTS or newer, npm, a Firebase project and a Vercel account (for deployment). Use the latest patched releases within the dependency ranges; check `npm audit` before deploying. Use the included lockfile with `npm ci`.

### 1. Firebase console

Open <https://console.firebase.google.com/> and use your existing PartyVerse project.

1. **Authentication → Sign-in method → Anonymous → Enable**.
2. **Firestore Database → Create database**, Standard edition, default database, Production mode. Mumbai (`asia-south1`) is recommended for India-based groups if you have not created the database already.
3. **Project settings → General → Your apps**: register a web app if not already registered. Copy the six values in the generated `firebaseConfig`.
4. **Firestore Database → Rules**: replace the rules with the complete contents of the included `firestore.rules` file and click **Publish**. Do not switch to test mode or open all writes. The rules are intentionally read-only for clients.
5. **Project settings → Service accounts → Firebase Admin SDK → Generate new private key**. This is the extra credential required for server-authoritative gameplay on Vercel. Download it privately. Do not upload it to GitHub, share it in a chat, or paste it into front-end code. If your organization blocks key creation, use an approved server identity method instead; that alternative is not implemented here.

The Firebase Web API key is public by design. The service-account private key is **not**. The included `.gitignore` excludes local env files, private key files, generated dependencies and build output. Use the narrowest IAM permissions your deployment can support; the standard generated Firebase Admin account can have broad privileges, so restrict access to the deployment environment and revoke unused keys.

Official setup: <https://firebase.google.com/docs/admin/setup> · Security checklist: <https://firebase.google.com/support/guides/security-checklist>

### 2. Configure locally

Extract this project, open the root folder in VS Code, then run:

```powershell
npm ci
Copy-Item .env.example .env.local
```

On macOS/Linux, use `cp .env.example .env.local` instead of `Copy-Item`.

Fill `.env.local` from the web SDK configuration and your downloaded Admin SDK JSON:

```dotenv
NEXT_PUBLIC_FIREBASE_API_KEY=your_web_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_storage_bucket
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
FIREBASE_SERVICE_ACCOUNT_JSON='{"type":"service_account","project_id":"...","private_key":"-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n","client_email":"..."}'
```

Use the **full actual JSON**, compacted to one line, surrounded by single quotes in `.env.local`. Do not replace `\n` in the JSON private key with literal line breaks. The shown JSON is illustrative and will not authenticate. You can compact your file locally in PowerShell using the following; it prints a secret to your terminal, so do not screen-share or copy the output anywhere except the private local environment file or Vercel's private environment-variable editor.

```powershell
Get-Content 'C:\path\to\your-private-key.json' -Raw | ConvertFrom-Json | ConvertTo-Json -Compress -Depth 10
```

A safer option is to create `.env.local` directly using this PowerShell snippet after filling the six public variables. It does not print the secret:

```powershell
$json = Get-Content 'C:\path\to\your-private-key.json' -Raw | ConvertFrom-Json | ConvertTo-Json -Compress -Depth 10
Add-Content .env.local "`nFIREBASE_SERVICE_ACCOUNT_JSON='$json'"
```

Delete the original blank `FIREBASE_SERVICE_ACCOUNT_JSON=` line first, and keep the downloaded JSON outside the repository. Restrict local file permissions and revoke the key from Google Cloud IAM if ever exposed.

```bash
npm run dev
```

Open <http://localhost:3000>. If Firebase rejects your local origin, add `localhost` to Authentication → Settings → Authorized domains. The database collections and documents are created by the server when you create a room; do not make them by hand.

### 3. Deploy to GitHub and Vercel

1. Verify `git status` and `git check-ignore .env.local` before staging. The latter should print `.env.local`. Never commit an actual credential. If a secret has already been committed, ignoring it is not sufficient: revoke/rotate it and remove it from history.
2. Create a GitHub repository, e.g. `partyverse`, and push this project (including `.env.example`, `firestore.rules`, and the generated `package-lock.json`).
3. In Vercel, import the repository. Framework preset: Next.js. Default build command: `npm run build`. Use Node.js 22 or a supported newer LTS.
4. Add all **eight** environment variables from `.env.example` under **Project → Settings → Environment Variables**. For the service account, paste the raw compact JSON as the value (no surrounding shell quotes). Mark it sensitive if the dashboard offers that option. Do not prefix it with `NEXT_PUBLIC_`. Configure production and any preview environment you intend to use. Prefer a separate Firebase project for public previews.
   Set `CRON_SECRET` to an independently generated random token of at least 16 characters, preferably 32 random bytes encoded as hex. The daily route rejects requests when this secret is missing or too short. Never use the service account key for this value. [Vercel cron authentication](https://vercel.com/docs/cron-jobs/manage-cron-jobs)

5. Deploy. The included `vercel.json` requests the Mumbai function region (`bom1`); change or remove this if your plan/project does not support it or if the database is in another region.
6. In Firebase Authentication → Settings → Authorized domains, add your Vercel domain if required. Check the deployed website on multiple devices.
7. Redeploy after editing `NEXT_PUBLIC_` variables because Next.js inlines them at build time.

Vercel environment variables: <https://vercel.com/docs/environment-variables>

## How the architecture works

```text
Player browsers (Firebase anonymous ID tokens)
  | POST /api/game                    ^ onSnapshot (read only)
  v                                   |
Vercel Node function                  |
  | Verify ID token                   |
  | Validate action / phase / actor   |
  | Execute Firestore transaction     |
  v                                   |
Firestore ----------------------------+
  rooms/{code}                  -> public-to-members state
    private/{uid}               -> only that player can read
    internal/state              -> server only (all secrets)
  rateLimits/{uid}              -> server only
```

The room code is an invitation, not an authentication credential. Room members can read the common roster, phase, game feed and ballot participation but not other players' private documents. The Admin SDK bypasses rules, so privileged writes run in server transactions or the administrative cleanup utility. It verifies the authenticated user and game-state transition before committing. Roles and words are assigned with Node's cryptographic randomness; private views are derived server-side. A non-resolving night action does not intentionally update the public room document. Firestore transactions serialize competing votes and moves. The client phase sequence prevents most stale submissions from acting in the next phase.

### Game rule details

- Deduction ballots default to plurality. Majority mode requires more than half of all living players. A host may enable a single runoff for a tied lead. Voting is private by default. Named mode reveals choices after resolution. Players can abstain. Online changes are optional until the last ballot or deadline. Ties eliminate nobody in Mafia and allow the outsider to win in the other games. Players cannot vote for themselves. Missing votes at timeout are abstentions.
- **Imposter** deals one blank card for 3–6 players, two for 7–10 and three for 11–12. Override up to one third of active seats. Outsider roles are less likely to repeat, with every player still eligible. Check your card, then give a clue in the displayed order. The shuffle is independent of the deal. Switch it off for seating order, or enable free discussion. Pass & Play and Party also allow spoken clues.
- **Word selection** includes 2,100 unique cards in 17 named categories, including Indian culture, Bollywood, Everyday, Food and Technology. Choose Easy, Normal, Hard or Mixed difficulty. History stays within the room. The selected deck is visible to everyone. For a secret category use Mixed and leave hints off. A host can supply 3–15 custom answers plus an optional category. The host knows that candidate set. A category hint never needs to contain an answer.
- **Final guesses** go to each correctly accused imposter. A correct guess wins for their whole team. After a miss or timeout, remaining players discuss and vote again until no imposters remain. One wrong accusation or an unresolved ballot wins for imposters. Exact ignores case after ordinary input cleanup. Normalized additionally folds Latin accents, spaces and punctuation. Synonyms adds 237 alternative keys such as lift and elevator. A direct-clue guard checks only the sender’s own word. Deliberate spoilers are possible.
- **Mafia** assigns one Mafia at 5–7 players, two at 8–10 and three at 11–12. A host can choose up to the smaller of three and the whole part of (players − 1) / 3. Each night, reveal your card to act. Living Mafia see locked teammate choices. The leading target is attacked unless tied. Doctor protection applies first and may target the Doctor. A Bodyguard can intercept for another player, dying unless protected. A surviving Detective learns a target’s affiliation. A surviving Tracker learns whether a target used a power. These optional roles replace Citizens. Citizens in Party rooms privately check in to disguise which people are acting.
- **Mornings** report actual survivors. Discuss the evidence. With trials enabled the first nomination gives the accused a defence before everyone votes. Any other living player remains eligible. A voted-out player has one final statement. After a resolved elimination, town wins with no Mafia left and Mafia win at parity. Day 30 ends in a draw if neither side wins. Open the final timeline for ballots, speeches and outcomes. Voice narration is opt-in on supported browsers and uses public messages only.
- Spyfall uses a shared list of possible locations. Only insiders see the selected location. The spy may guess once during questioning or discussion, with immediate win/loss. A wrong guess loses the round.
- Winning team members receive one to three points per round according to house rules. Scores stay with that room. A new round can be started from the lobby.

## Free-tier usage and limitations

[Firestore free quotas](https://firebase.google.com/docs/firestore/quotas) cover one database per project with 1 GiB stored, 10 GiB outbound per month and daily limits of 50,000 reads, 20,000 writes and 20,000 deletes. Listeners, reconnects, dependent rule reads and cleanup count. Managed TTL requires billing. [Vercel Hobby](https://vercel.com/docs/plans/hobby) is for personal, non-commercial use. Its published monthly allowances include 1,000,000 invocations and four active CPU hours. Check the live usage panels before rollout.

The game API rejects further play after 30 idle minutes between rounds or 60 during play. Choose 15, 30, 60 or 120 minutes in House rules to override both. One 15-minute extension fits within a six-hour lifetime. The [daily Vercel schedule](https://vercel.com/docs/cron-jobs/usage-and-pricing) invokes `/api/cleanup` around 03:00 UTC in production. With a valid secret it deletes up to 25 expired rooms including private and internal documents and 50 rate records older than seven days per run. Access expiry is independent of deletion. [Verify the open-connection expiry issue](QA.md#idle-expiry) in staging before launch. Monitor backlogs and failed runs. The local utility handles larger batches. Run it dry first, then apply only after checking the counts.

```bash
npm run clean:rooms
npm run clean:rooms -- --apply
```

The manual sweep checks up to 100 expired rooms and 200 stale rate records per run. With `--apply`, a transaction rechecks each room and deletes its private seats, internal state and parent together. Closing a room or permanently removing its last player performs immediate deletion. It consumes Firestore quota. Anonymous Auth accounts are not deleted by this script; review Firebase Auth usage separately. The CLI is also usable outside Vercel.

Basic abuse throttling is per anonymous UID (90 attempted actions/minute, six room creations/hour and 30 join attempts/hour); this is not complete bot protection, since malicious users can create new identities. Firestore and Vercel limits are not an abuse-control substitute. Before a broad public launch, add verified App Check or an appropriate bot-control strategy, monitoring and an independent security review. There is no built-in voice chat, no global matchmaking, no online presence guarantee, and no recovery of an anonymous identity after the browser's stored credentials are removed. Players may use their own voice call or text discussion. The host is not able to see roles through the app, but players can voluntarily share their own secrets. The project stores nicknames, round actions, roles and scores temporarily in Firestore; avoid sensitive personal information.

Official quotas: <https://firebase.google.com/docs/firestore/pricing> · Vercel Hobby: <https://vercel.com/docs/plans/hobby>

## Engineering notes

- The Next.js App Router serves a static hub and a Node POST handler. `app/party.jsx` manages room UX. `app/session.js` loads Firebase for network play, tracks server time and owns listener teardown. `app/local.jsx` drives the same engine in memory. Shared controls and results live in `app/game.jsx` and `app/arcade.jsx`.
- `lib/catalog.mjs` contains discovery metadata. `lib/engine.mjs` implements immutable state transitions, permissions, deadlines, player views and deduction rules. `lib/arcade.mjs` contains prompt generation and scoring. Add a catalog entry, define the challenge and scoring policy, then cover success, rejection, timeout, private data and reset in tests.
- `lib/transaction.mjs` commits rate limits and room changes atomically. The server verifies identity before accessing rooms. Client writes and listing are denied by the supplied rules. A shared listener reads room changes. A second listener runs only for hidden roles or judging. Plain puzzle submissions do not require private document writes.
- Clock offset uses the response timestamp and measured round trip. The server rejects expired submissions and stale phase numbers. The host advances first. Other clients stagger fallback attempts. At least one connected active client is needed for timeouts to progress.
- Presence is approximate. Actions refresh activity. The visible host sends a 75-second heartbeat. After 150 seconds without host activity, or on explicit exit, connected players can claim hosting with staggered automatic attempts. Background tab suspension can trigger takeover. The roster distinguishes recent activity, idle and explicit away states.
- Never include protected values in logs, bug reports or browser bundles. Keep Firebase admin access server-only. The current per-user rate limits cannot prevent abuse across many anonymous identities. Review [Firestore billing](https://firebase.google.com/docs/firestore/pricing) before increasing room traffic.
- The npm overrides pin patched gRPC and UUID versions within Firebase’s dependency tree. Revisit them on SDK updates and repeat the emulator suite. Keep the lockfile synchronized.

## Verification and release

See [architecture and usage estimates](ARCHITECTURE.md) and [verification notes](QA.md). Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` and `npm run test:ui`. The browser test launches installed Chrome on loopback using Playwright Core. Set BROWSER_CHANNEL for another installed Chromium channel. For isolated database tests, point FIRESTORE_JAR at a trusted Firestore emulator JAR and JAVA_BIN at a compatible Java executable. Run `npm run test:firestore`. The test starts its own demo database on 127.0.0.1 port 18584. No production credentials are required.

Review [QA.md](QA.md) for results and release gates and [CHANGELOG.md](CHANGELOG.md) for the migration summary. Drain older active rooms and ask players to refresh before rolling out or rolling back. Older clients cannot display new phase IDs. Use a separate staging project for verification. The demo test build is loopback-only and must never be deployed.
