# Auditing a GenosDB application

For any GenosDB application, whoever wrote it. Run this before it is called done, before it is shown to anyone, and whenever someone asks to audit,
QA, test, review or retest one. It is part of the skill, not a separate tool: everything in the files beside this
one assumes the rest of the skill — [TESTING.md](../TESTING.md) above all.

A GenosDB app has no server to blame and none to trust. Its graph lives in every browser, moves peer to
peer, and every operation is judged by every receiver against a constitution that each peer carries. So
"it works on my screen" proves almost nothing, and "it synced between two tabs" proves less.

The engine already guarantees a great deal, and pins it with its own conformance suite. **An audit does not
re-prove the engine.** It proves that the application's own logic — what it counts, whom it believes, what
it shows — holds on top of those guarantees, on every peer, in every order, with or without authority
online. [MODEL.md](MODEL.md) draws that line; read it first.

| phase | file | what it proves |
|---|---|---|
| 0. The model | [MODEL.md](MODEL.md) | what the engine guarantees, what is left to the app, the questions to ask of any app |
| 1. Ground truth | [P2P.md](P2P.md) | storage isolation per peer, a room per run, sync over a real WebRTC connection, offline convergence, the late joiner |
| 2. Authority | [AUTHORITY.md](AUTHORITY.md) | the constitution as the app uses it; **the community with no superadmin online**; governance and its honesty; offices; the tampered client; revocation; ACLs; passkeys |
| 3. The app's own logic | [LOGIC.md](LOGIC.md) | derived state identical in every order, facts counted by their author's role, conflicting facts, aggregates, removals, clocks, reactivity traps |
| 4. Browsers | [BROWSERS.md](BROWSERS.md) | the engine's floor (OPFS, WebRTC, CompressionStream) on Chromium, Firefox, WebKit and mobile; the deployment |
| 5. A stranger's eyes | [USABILITY.md](USABILITY.md) | an independent agent uses the app as its users would; then the design checklist |
| 6. Report | [REPORT.md](REPORT.md) | one issue in the app's tracker: findings by severity, each answered by a commit or a reason, retested |

Copy-ready files are in [templates/](templates/): a multi-engine `playwright.config.js`, `peers.js`
(a peer per context, a device that comes back), `isolation.spec.js`, `webrtc.js` with `transport.spec.js`,
`offline.spec.js`, **`relay.spec.js` (no superadmin online)**, `tamper.js` and `passkey.js`. Adapt their
selectors to the app (each place is marked `ADAPT`); keep their assertions.

## Rules

[TESTING.md](../TESTING.md)'s rules hold throughout: a peer is a `BrowserContext`, never a tab; a fresh room per
run; no sleeps; a sentinel before every negative; the transport asserted after the state; the rendered UI
asserted, never internals. An audit adds:

1. **Assert the isolation instead of believing it.** Playwright documents context isolation for cookies, storage
   and IndexedDB, not for OPFS, where the graph lives: `isolation.spec.js` runs on every engine of the matrix.
2. **A peer that comes back is the same profile.** `chromium.launchPersistentContext(dir)` keeps its graph, oplog
   and clock; a fresh context is a new device and tests something else.
3. **Prove an absence before relying on it.** "Nobody else is online" means the superadmin's context is closed
   *and* the remaining peer's count fell to zero.
4. **One fixed wait is allowed:** a negative over time ("still a guest 20 s later"), commented with the time it
   covers.
5. **Know where peers meet.** The templates use the app's own signalling — usually the public relays, as its users
   do. Where the app accepts a relay in its query, prefer local discovery ([TESTING.md](../TESTING.md), rule 3). A
   peer cut off with `setOffline` may keep an open data channel: assert its peer count drops before trusting the
   partition.
6. **Run against the deployment too** (`TARGET_URL`): a sub-path and a CDN engine fail only there.
7. **What the suite cannot cover, say so** — real networks, TURN-only paths, iOS Safari — in the report.

## How to run an audit

1. Read the app's README, its constitution (`superAdmins`, `customRoles`, `governanceRules`, `acls`) and its
   data model, and answer MODEL.md's questions for it in writing. Read its existing specs: the audit adds
   what they lack.
2. Phases 1–4 are code: add the missing specs from the templates, run them serially, fix what they find, run
   again. Commit only on green. Every finding in the app's code gets a spec that was red before the fix.
3. Phase 5's agent runs in parallel with your own work, **without** your conclusions in its prompt.
4. Verify every finding before reporting it — reproduce it or find its cause in the code. A tester's report
   is evidence, not truth: its browser may lack a feature, share storage between tabs, or race automation.
5. File the report (REPORT.md) only with the user's go-ahead: posting is publishing. Fixes are commits the
   issue links; deferred items go to the app's roadmap.

A whole audit is long. When the user only asked to build or finish the app, offer it; if they want less, run at
least phases 1–3 on what the app adds, and say which phases were not run.

If the project's own instructions define a lock or queue for browser runs, take it for every Playwright run and
release it however the run ends.

## Sources, in order

The skill's own order ([SKILL.md](../SKILL.md)): `types/index.d.ts` in the package, the docs, CRYPTOGRAPHY.md and
SECURITY.md, the CHANGELOG. **Where two documents disagree, the newest CHANGELOG entry wins** — several guides
still carry text from earlier releases.
