# Phase 3 — The app's own logic, on every peer

The engine makes every peer hold the same graph (D1–E7). It does not make every peer *mean* the same thing.
Each section below is a property of the app's code, tested through its UI with several peers.

## 1. Derived state is a function of the graph, identical in every order

Totals, balances, stock, tallies, rankings: computed on each peer from the facts it holds. Prove:

- **A late joiner computes the same numbers.** A context that arrives from nothing, served by any one peer, shows
  exactly what the others show — compare the numbers off both screens (`expect(await books(b)).toEqual(await
  books(a))`), not a count of nodes.
- **Arrival order does not matter.** Write facts on two peers while one is offline (`setOffline`), reconnect, and
  compare. A derivation that folds facts in arrival order (a running total stored in a node, "the last payment
  wins") diverges here.
- **No derived value is stored as a fact.** A total kept in a node and incremented by each writer is a lost update
  waiting to happen: two writers read 10 and both write 11. Facts are appended (one node each); aggregates are
  computed. A shared node edited at once survives one step (the loser's rescue, D5) — not three writers, not a reload.

## 2. Facts count by their author's role — and which role

The engine applies a fact its author's graph role permits. An app whose rules are finer ("a payment counts only
from a treasurer") must apply them when deriving, on every peer, to every fact — and decide **which role**: the
author's role now (then revocation rewrites history, AUTHORITY.md §6) or when the fact was signed (then the app
must record it where only the superadmin can write). Assert both: a fact by an unauthorized author is shown as not
counted, and a fact signed before a revocation still counts for a newcomer.

## 3. Conflicting facts

Two devices act on the same thing while apart: sell the last unit, book one slot, vote twice for one dwelling,
close a motion twice. LWW decides which *node* wins (D1); it reconciles no meaning, and nothing prevents both
facts in a serverless room. The app must have a rule that every peer applies identically — the earliest by clock,
the one by the higher role, both shown as a conflict — and **say what happened** ("2 units oversold"). Test it
with `setOffline` on one peer, both acting, then reconnecting.

## 4. Removals and their window

A removal beats an older write only while it is in the oplog window (200 operations in the browser, D3). A peer
away longer than that can bring a removed node back through its full state. If the app removes facts, prefer
signed reversals (a correcting fact) to deletion, or say what a long absence can resurrect.

## 5. Clocks

A clock up to two hours ahead wins among authorized writers (SECURITY.md, threat model); more than that applies nothing (D2). If the app
orders or dates facts by their own timestamps, a peer with a skewed clock reorders them for everyone: test with
`context.addInitScript` shifting `Date.now()` on one peer.

## 6. Reactivity traps

- **Reading one's own role with `db.get`.** `get` fires only when a node's clock moves forward; a role decided
  before sign-in carries an older one and never fires ([PITFALLS.md](../PITFALLS.md)). Read roles with `db.map`. Test: promote an identity
  while it is away, then sign in — the UI must show the role.
- **Re-subscribing inside the session callback** replaces a live subscription and freezes the other one; one
  subscription per view, for the life of the page.
- **`db.sm.map` is not realtime.** A view built on it does not update.
- **A peer's value rendered as markup** is a script another visitor runs: write `<img src=x onerror=…>` into every
  text field from a second context and assert nothing executes and the text shows literally.

## 7. What lives outside the graph

Presence, cursors and typing go on `db.room` channels: unauthorized, unpersisted. Anything that must survive, count
or be attributed must be a graph write. Look for app state kept in localStorage that another device would need, and
for facts sent only as channel messages.
