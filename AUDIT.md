# PartyVerse product and engineering audit

14 December 2026 · Windows checkout · release candidate 3.0.0

## Product evidence

These are storefront snapshots. Apple ratings are US listings and some review examples come from other regions. Steam counts English-language recommendations. Samples illustrate specific experiences and cannot establish prevalence or predict retention.

| Product | Observed evidence | Implication for PartyVerse |
| --- | --- | --- |
| [Undercover](https://apps.apple.com/us/app/undercover-word-party-game/id946882449) · 4.8/5, 3.3K ratings | [Reviewers](https://apps.apple.com/us/app/undercover-word-party-game/id946882449?see-all=reviews) describe family play and offline bus rides. A player ran through the starter words. The alternate-word and blank-card roles create different uncertainty. | Retain Near Miss as its own game. Include the entire library offline with deck history. |
| [Imposter Game – Party Edition](https://apps.apple.com/us/app/imposter-game-party-edition/id6745120053) · 4.8/5, 103K | Simple spoken clues, a last guess and a shared lobby support replay. [Players](https://apps.apple.com/us/app/imposter-game-party-edition/id6745120053?platform=iphone&see-all=reviews) enjoy mixed-age groups and report that repeated hints can identify answers. | Use a blank default card, optional broad category, separate speaking order and custom packs. Keep hints independent of answer spelling. |
| [Wolvesville](https://apps.apple.com/us/app/wolvesville-werewolf-online/id1394503496) · 4.5/5, 6.9K | [Role variety](https://apps.apple.com/us/app/wolvesville/id1394503496?platform=iphone&see-all=reviews) creates different outcomes. [A casual player](https://apps.apple.com/bg/app/wolvesville-werewolf-online/id1394503496) describes role overload and hostile play. | Four core roles, two opt-in powers, short interactive examples, invite-based groups and removal between rounds. Anonymous moderation remains limited. |
| [Mafia: Party Game Night](https://apps.apple.com/us/app/mafia-party-game-night/id6467191647?platform=ipad) · 4.4/5, 18 | The small sample includes enthusiasm and requests for multiplayer. The product describes QR play, narration, timed speeches and history. | Let the host play. Give every seat the text report and offer narration without speaking private findings. Keep the recap round-specific. |
| [Jackbox Party Pack 7](https://store.steampowered.com/app/1211630/) · 96% positive, 3,788 English reviews | Personal controllers and shared presentation encourage group attention. [Pack 10 accessibility options](https://www.jackboxgames.com/blog/accessibility-features-in-the-jackbox-party-pack-10) include motion and timer controls. | Preserve the shared screen, simultaneous entries, reduced motion and manual pacing. Keep private action prompts off the shared view. |
| [Spaceteam](https://apps.apple.com/us/app/spaceteam/id570510529) · 4.5/5, 3K | Time pressure and information split across devices drive face-to-face cooperation. Its listing warns about incompatible versions. | Provide a spoken clue shortcut, private turn reminders and an explicit room-draining deployment procedure. |

## Findings and decisions

| Area | Baseline observation | Change and evidence |
| --- | --- | --- |
| Imposter fairness | Random first reused the role shuffle. It put the outsider first. The starter deck held 100 cards. Category hints were unconditional. | Independent public shuffle, soft repeat penalty, 2,100 distinct cards, optional hints and count-aware wins. See tests/imposter.test.mjs and tests/words.test.mjs. |
| Information boundaries | Role-specific buttons gave away powers before reveal. A local Detective first saw findings at the ballot. | Gate actions on reveal, hide on focus loss, private morning check for all surviving local players and a private Citizen check-in in Party rooms. A Tracker sees only real actions. |
| Pacing and clarity | The first timer ran while players learned their roles. The host had to scroll past game switching. Night ties and empty ballots could loop indefinitely. | Acknowledgement with timed fallback, prominent Start, skippable trials, explicit victory checks and a day-30 draw. Emergency host actions remain trusted powers. |
| Synchronization | A timer extension remounted the active form. The server timestamp preceded potentially slow database reads. Old named ballots could survive a lobby reset. | Preserve form identity across extensions, take time after transaction reads, clear ballot history on reset and test old sequence rejection. |
| Costs and retention | Cleanup required manual deletion. The service worker and local engine shared the initial bundle. | Daily authenticated sweep, independent access expiry, deferred local engine with offline warmup, no spectator private subscription. Chat reads internal state to check only the sender’s known secret. |
| QA | Earlier UI tests stopped short of a complete Mafia win and bypassed the HTTP identity path online. | Six isolated browser contexts (five players and a spectator) use real SDKs against local Auth and Firestore. Offline and online tests play to scored outcomes. See [QA](QA.md). |

## Review notes

The first offline experiment missed a separate loader chunk. Using one import for both warmup and React lazy loading fixed the missing request. A later browser test caught a local deal flag overwriting a numeric timer option. The flag now travels only with deals. The initial mobile lobby placed Start below the fold. Its primary action now precedes optional settings and game switching. The invite code and sharing controls disappear during play.

The design assumes a trusted table. Players can infer choices from small groups, timing or conversation. A participant can intentionally speak or type a secret. Filters deter accidental direct disclosures only. A prepared player can inspect shipped trivia and word libraries. No private assignment is selected in the connected client. Claims about enjoyment and balance need human studies across group sizes, ages and language preferences.
