# PartyVerse ✳

**Good friends. Bad alibis.**

A browser-based multiplayer party arcade for private groups. Pick a game, send a six-character invite code or link, and play together across phones and laptops. No visible sign-up flow, downloads, paid APIs, or third-party game assets.

**PROJECT 30 / Games 01 · v1.0.0**

## The game shelf

| Game | Players | Mechanics |
| --- | --- | --- |
| Imposter | 3–12 | 100 curated words in five categories, private roles, sequential clues, discussion, voting, one final word guess |
| Mafia | 5–12 | Mafia, doctor, detective and citizens; simultaneous private night actions, investigations, day discussion, voting, elimination and parity victory |
| Spyfall | 3–12 | 30 possible locations, private spy/insider roles, directed questions and answers, location guessing and voting |

These are focused original implementations of social-deduction game formats, not a claim of affiliation with any commercial game. The UI uses original SVG artwork, system fonts and CSS. No asset downloads required.

## Features

- Private rooms with short codes and shareable links; room roster and invite copying.
- Anonymous Firebase identity; rejoin from the same browser, including during a game.
- Server-controlled role assignments, turn validation, private ballots and night actions.
- Host controls: adjustable discussion duration, clue/question circuits, start, transfer host, remove players between rounds, and rematch.
- Timed turns; host automatically advances on expiry when connected. Any member can manually advance an expired phase if the host disconnects.
- Scoreboard, spectator mode for eliminated players, round activity and final role reveal.
- Mobile-first layouts, keyboard navigation, reduced-motion support and a tap-to-reveal role card.
- Firestore live listeners; no polling loop, no WebSocket server to maintain.

## Stack

Next.js App Router, React, JavaScript ES modules, Firebase Web SDK, Firebase Admin SDK, Cloud Firestore Standard, Firebase Anonymous Authentication and Vercel Node.js Functions. The game engine is isolated from Firebase so its rules can be tested with Node's built-in test runner.

## Quick start (Windows or macOS/Linux)

Requirements: Node.js 22 LTS or newer, npm, a Firebase project and a Vercel account (for deployment). Use the latest patched releases within the dependency ranges; check `npm audit` before deploying. A package lock is not bundled because the package registry was unreachable during this build. Generate one with `npm install` and commit it to your repo.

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
npm install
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
4. Add all **seven** environment variables from `.env.example` under **Project → Settings → Environment Variables**. For the service account, paste the raw compact JSON as the value (no surrounding shell quotes). Mark it sensitive if the dashboard offers that option. Do not prefix it with `NEXT_PUBLIC_`. Configure production and any preview environment you intend to use. Prefer a separate Firebase project for public previews.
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

The room code is an invitation, not an authentication credential. Room members can read the common roster, phase, game feed and ballot participation but not other players' private documents. The Admin SDK bypasses rules, so all privileged writes are confined to the API route. It verifies the authenticated user and game-state transition before committing. Roles and words are assigned with Node's cryptographic randomness; private views are derived server-side. A non-resolving night action does not intentionally update the public room document. Firestore transactions serialize competing votes and moves. The client phase sequence prevents most stale submissions from acting in the next phase.

### Game rule details

- All ballots use a unique highest vote total (plurality), not necessarily an absolute majority. Ties eliminate nobody in Mafia and allow the outsider to win in the other games. Players cannot vote for themselves. Missing votes at timeout are abstentions.
- In Mafia, one mafia is assigned for 5–7 players and two for 8–12. Night votes that tie or are absent do not kill anyone. The doctor may protect themselves. The detective privately sees whether their selected player is mafia. Eliminated players cannot act; they can spectate. All roles are revealed after the round.
- Imposter insiders cannot submit a clue containing the normalized secret word. This is a basic direct-word filter, not comprehensive semantic moderation; friends can still deliberately reveal secrets. The imposter receives the category only. The final guess is a normalized exact match.
- Spyfall uses a shared list of possible locations. Only insiders see the selected location. The spy may guess once during questioning or discussion, with immediate win/loss. A wrong guess loses the round.
- Winning team members receive one point per round. Scores stay with that room. A new round can be started from the lobby.

## Free-tier usage and limitations

Firestore Standard's usual free quota includes 50,000 document reads, 20,000 writes and 20,000 deletes per day. Listeners consume reads when room documents change; security-rule dependency reads may also count. Check the live Firebase Usage panel and plan limits. Keep the project on Spark if avoiding usage-based billing; do not upgrade to Blaze unless you knowingly accept billing. Vercel Hobby is for personal, non-commercial use and has usage limits. This project is designed for friend groups, not unlimited public traffic.

Room access expires six hours after creation. Expiry does **not** delete the database documents automatically. Firebase managed TTL deletes are not part of the free quota. A local cleanup command is included; use it from a trusted terminal only. First run dry, then apply if the listed counts are correct:

```bash
npm run clean:rooms
npm run clean:rooms -- --apply
```

This removes expired room documents recursively (including private/internal subcollections) and rate-limit entries older than seven days, in bounded batches. It consumes Firestore quota. Anonymous Auth accounts are not deleted by this script; review Firebase Auth usage separately. No automatic cron or paid background service is required.

Basic abuse throttling is per anonymous UID (90 attempted actions/minute, six room creations/hour and 30 join attempts/hour); this is not complete bot protection, since malicious users can create new identities. Firestore and Vercel limits are not an abuse-control substitute. Before a broad public launch, add verified App Check or an appropriate bot-control strategy, monitoring and an independent security review. There is no built-in voice chat, no global matchmaking, no online presence guarantee, and no recovery of an anonymous identity after the browser's stored credentials are removed. Players may use their own voice call or text discussion. The host is not able to see roles through the app, but players can voluntarily share their own secrets. The project stores nicknames, round actions, roles and scores temporarily in Firestore; avoid sensitive personal information.

Official quotas: <https://firebase.google.com/docs/firestore/pricing> · Vercel Hobby: <https://vercel.com/docs/plans/hobby>

## Tests and release status

```bash
npm test
npm run build
```

The dependency-free game-engine suite was executed in the creation environment (see `QA.md`). The npm package registry was unreachable there, so dependency installation, Next.js production build, Firestore Rules emulator tests, and actual multi-device gameplay remain deployment checks. Do not treat a passing engine suite as end-to-end certification.

## Project structure

```text
app/
  api/game/route.js    authenticated transactional game API
  party.jsx            lobby, room, private role, gameplay, results
  art.jsx              original game artwork
  globals.css          responsive visual identity
  layout.jsx           metadata and root layout
  page.jsx             hub entry
lib/
  engine.mjs           pure server-side game state machine
  catalog.mjs          public game metadata and location list
  firebase.js          browser auth and API helper
  admin.js             private server credential initialization
public/icon.svg         original favicon
scripts/clean-rooms.mjs optional room cleanup
firestore.rules         client access restrictions
firebase.json           Firebase configuration
vercel.json             function region
.env.example            public/private environment template
.gitignore              excluded dependencies and credentials
tests/                  deterministic game-engine tests
```

## Roadmap

Additional game cards can be introduced with a new catalog entry, server phase handlers, private-view projection, corresponding UI and tests. Good candidates: Bluff Master, Draw & Guess, Word Bomb, and group voting games. This release intentionally delivers three complete game engines instead of unfinished placeholder cards.

## Changelog

**v1.0.0** — Original three-game arcade, private room protocol, server-authoritative gameplay, responsive UI, docs and engine tests.

No license is selected automatically. Choose a repository license before encouraging others to redistribute the source.
