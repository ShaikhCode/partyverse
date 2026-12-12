# PartyVerse v1.0 — QA handoff

## Verified locally

- `npm test`: 14 / 14 deterministic game-engine tests passed.
- Node syntax check of JavaScript modules and TypeScript JSX transpilation/syntax diagnostics passed (not a Next.js build or React runtime test).
- Reviewed the public/private room split: no direct public secret fields before reveal, no public night-action identities, and no outsider word-validation oracle.
- Source archive excludes environment files containing real values, private keys, node_modules and generated output. `.env.example` is blank.

## Not verified in the creation environment

- npm install / dependency resolution: registry DNS was unavailable.
- Next.js build, actual browser rendering, Firestore rules compilation/emulator tests, Firebase credential integration and multi-device networking: require installed packages and/or a configured Firebase project.
- No Firebase/Vercel deployment was performed. No live database was accessed or modified.

## Pre-release checklist (run after configuration)

1. `npm install`, `npm audit`, `npm test`, `npm run build`.
2. Publish `firestore.rules` and verify with the Rules Playground or emulator that a nonmember cannot read rooms, members cannot list rooms, all client writes are denied, only the owner of a private view can read it, and no client can read internal state or rate limits. Test an expired room too.
3. Run three separate browser profiles or phones for Imposter and Spyfall, five for Mafia. Each profile must have its own anonymous identity; multiple tabs in one profile deliberately share one seat.
4. Create and join via a copied invite link, reject duplicate nicknames and invalid codes, start with required players, reload and resume.
5. Check every phase including timeouts, tied ballots, guess wins/losses, Mafia protected victim/investigation/elimination, parity and town wins.
6. Try simultaneous votes, stale submissions, illegal actions from an eliminated player, and host transfer. Inspect browser Firestore requests to ensure private data is never readable from other users.
7. Check mobile at 320/375/430px, tablet, and desktop; test keyboard focus, long nicknames, no horizontal scroll, clipboard permissions, reduced motion and temporary network disconnection.
8. Check Firestore quota and Vercel logs. Confirm the service-account credential is server-only and absent from browser bundles and Git history.
9. Test the cleanup script in dry-run mode and verify that expired rooms are removed recursively only when `--apply` is supplied.

No claim of complete production readiness until these checks pass.
