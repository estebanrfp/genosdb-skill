# Phase 2 — Authority: who may sign what, with whom online

Write the app's authority table first: for each role, the graph verbs it carries (`customRoles`), the app's own
gates on top ("an expense counts only from an accountant"), and which of them need a superadmin **online**
(promotions by governance, offices assigned by hand) and which do not (everything already signed). Every test
below checks lines of that table.

## 1. Governance promotes, by itself — while a signer is online

A new identity arrives as `guest` (B1). Assert the guest state first — its controls disabled, the screen saying
what it waits for — then the promotion, with a generous timeout: the engine evaluates every 4 s, and
`offsetTimestamp` counts from when *the engine* first saw the node (B6), not from the node's own stamp.

The engine runs only where a superadmin is signed in — a browser session or `genossrv` with `GDB_SM_KEY`.
Know which one the app relies on; it decides §2.

## 2. The community with no superadmin online — the relay test

The superadmin is the only key that can sign a role, and nothing else in the community should depend on it
being online: every fact carries its author's signature, every role the superadmin's (B4), and any peer relays
both (A4–A5). Prove it — `templates/relay.spec.js`, built on the guarantee that a promotion reaches a peer that was away through any relay (MODEL.md A4–A5, B4):

1. **A is promoted** while the superadmin is online (governance or by hand). The superadmin's context closes;
   assert it is gone — A's peer count reaches zero. Without that, a lingering connection makes the test vacuous.
2. **B arrives on a device of its own** with only A online. A alone serves everything: assert that B's screen
   shows **the same derived numbers** as A's (balances, totals, tallies, counts — read them off the UI, not the
   graph), and A's role as the superadmin signed it.
3. **No signer, no promotion.** B stays a guest: wait past the rule's time plus a cycle (the one fixed wait,
   commented) and assert it. Then read what the app *tells* B. A screen promising "you will be promoted in
   8 seconds" while no superadmin is online is a finding — the promise must name its condition.
4. **B leaves. The superadmin comes back**, promotes B in B's absence (governance acts on B's node, relayed by
   A), and leaves again; assert A's count reaches zero.
5. **B returns on the same profile** (`launchPersistentContext`) with only A online, learns its own promotion
   from A, and writes as its new role; A accepts the write. Then assert the transport.

Variants worth a test when the app has them: a third peer that never met the superadmin; an office assigned
by hand while its holder is away; the superadmin's device itself coming back on an empty disk (it learns the
community from the others — its authority is configuration, not data). With `genossrv` in the room the test
changes meaning: it becomes the relay and the always-on signer. Run it in a room of its own, never in this one.

## 3. Offices signed by hand

A superadmin assigns a role through the UI; a third peer reads the new role and the facts it signs. A control
for a verb the author lacks is disabled **and says which role it needs**.

## 4. The tampered client — the negative that matters

UI checks are courtesy; the gate is every receiver's. Prove it with code the app did not write:
`templates/tamper.js` opens a second GenosDB instance inside the attacker's page, with the app's real
constitution and the attacker's real key, waits for peers, and writes directly:

- facts the attacker's graph role does not carry — the engine refuses them everywhere but on the attacker's own
  replica (assert both sides);
- facts the graph role carries but the app's own gates do not ("a member approves an expense") — the engine
  applies them, so **the app** must count them for nothing, on every peer, and say so;
- facts under another's authority (a vote cast in someone else's name, an edit to an owned node — C1);
- superadmin-only nodes (settings).

Assert on the honest peer's **screen**: nothing it shows changed, and the app names what it does not count.

## 5. Expiry

`assignRole(address, role, expiresAt)` ends a term by itself on every peer (B5). If the app offers terms, assert
the UI after the date — with a clock-controlled page (`page.clock`), never by waiting.

## 6. Revocation keeps history

Revoke a role that signed facts. A device that joins **after** the revoke, from nothing, must read the same state
as the superadmin. An app that judges facts by the author's *current* role makes history vanish for late joiners
unless it seals what was signed before (the superadmin re-signs a copy, or the app records the role at signing
time in a node only the superadmin writes). The bug most audits miss.

## 7. Ownership and ACLs

With `acls: true` or owned nodes: a collaborator writes content, never policy (C1); a non-owner cannot delete; a
`revoke` is not undone by a write from an older copy. If the app lets a superadmin moderate, it must have been
granted (`delete`) at creation — the engine does not let a superadmin delete another owner's node.

## 8. Confidentiality is cryptographic or absent

The room replicates everything to everyone in it (C4). If the app shows anything per person that others should not
read, check whether it is encrypted (`db.sm.put`, a sealed field) or merely hidden by the UI. Hidden is a finding
unless the app says plainly, where people share access, what everyone can read.

## 9. Passkeys

GenosDB wraps the key under the authenticator's **PRF** secret and refuses an authenticator without one (F1).
Playwright's `context.credentials.install()` has no PRF: with it, protection returns `null` and nothing is
stored. Use Chromium's own virtual authenticator over CDP — `templates/passkey.js` — with `hasPrf: true` to prove
the session survives a reload, and `hasPrf: false` to prove the refusal reaches the person as words. WebAuthn
needs `localhost` or HTTPS: never `127.0.0.1`. A mnemonic session dies with the tab: an app with no passkey logs
people out on every reload, and should say so.

## 10. Scope

If the app uses `db.scope`, granted roles do not travel (role nodes carry no scope field: MODEL.md E8): every scoped
replica sees every other identity as a guest, save the superadmins. An app that depends on granted roles cannot
use a scope yet — a finding if it does.
