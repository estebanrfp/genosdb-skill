# Phase 0 — The model: what the engine guarantees, what the app must prove

Read this before writing a single spec. It is the line between a finding and a waste of time.

## What GenosDB already guarantees — do not re-prove it

Each row is a guarantee the engine documents publicly — most are listed as verified in [SECURITY.md](https://github.com/estebanrfp/gdb/blob/main/SECURITY.md#verified-guarantees),
pinned by its conformance suite in real browsers over real WebRTC — with the source to read it in. The labels (A1, B4…) are
this guide's own, so the other files can point back here. An app audit **uses** these; it tests them again only where
the app could break them (a wrong constitution, a room opened without `sm`, data written outside the graph).

| | guarantee | consequence for an app | source |
|---|---|---|---|
| A1 | Every operation is signed by its author and verified by every peer before it applies — live, delta and full state. What is not signed does not travel. | A fact's author is a fact. The app may count by author. | SECURITY.md · CRYPTOGRAPHY.md §5.1 |
| A4–A5 | Catch-up envelopes are containers, never signed or trusted; their contents are judged op by op. A promotion reaches a peer that was away through any relay. | Any peer can relay anything — a relay needs no authority. | SECURITY.md · CRYPTOGRAPHY.md §5.2 |
| B1 | The constitution (`superAdmins`) is the list the application ships, identical on every peer, never data. A new identity is a write-blocked `guest`. | A guest's write succeeds on its own screen and is refused by everyone else. | SECURITY.md · CRYPTOGRAPHY.md §5.3 |
| B2 | The newest superadmin decision is the role on every path; an older one never rolls back. | Demotions stick; replays do nothing. | SECURITY.md |
| B4 | A role travels as the superadmin's signed decision: a subject's write of its own role node never carries it. | **Roles reach a newcomer with no superadmin online.** | SECURITY.md · CRYPTOGRAPHY.md §5.5 |
| B5 | An expired role (`assignRole(addr, role, expiresAt)`) is a guest on every peer. | Terms end by themselves. | SECURITY.md |
| B6 | Governance promotes only with a superadmin's signature, from a superadmin's open session or 24/7 from the Fallback Server; `offsetTimestamp` is measured by the engine's own observation. | **No signer online, no promotion.** A backdated bootstrap waits its time. | SECURITY.md · [governance](https://github.com/estebanrfp/gdb/blob/main/docs/governance.md) |
| C1 | Owned nodes (`value.owner`, or an id `0x…:`) are written only by the owner and its collaborators; a collaborator writes content, never policy. | Per-record authority holds against modified clients. | SECURITY.md · CRYPTOGRAPHY.md §5.5 |
| C4 | Encrypted records (`db.sm.put`) are readable only by key holders; `revoke` rotates the key — forward only. | Confidentiality is cryptographic; everything else in the room is readable by everyone in it. | SECURITY.md · CRYPTOGRAPHY.md §7.4 |
| D1–D3 | Last-write-wins per node by hybrid logical clock, ties broken identically; a clock more than two hours ahead applies nothing; a removal beats an older upsert while it is in the operation-log window. | Every peer picks the same winner — of a *node*, not of the app's meaning. | CRYPTOGRAPHY.md §6, §12 · SECURITY.md |
| D5 | Two writes over one base keep both contributions (the loser's rescue) — one step deep only. | Shared nodes edited at once survive; a third writer at the same instant or a reload resolve by clock. | CHANGELOG 0.34.0 |
| E1–E7 | Hello with a state digest; silence when equal; delta or full state otherwise; a full state merged node by node. | A newcomer receives everything any peer holds. | CRYPTOGRAPHY.md §5.2 · CHANGELOG |
| E8 | `db.scope` puts a replica in parts of the graph. | **Role nodes carry no scope field: a scoped replica sees everyone as a guest**, save the superadmins. | [scope guide](https://github.com/estebanrfp/gdb/blob/main/docs/genosdb-scope.md) |
| F1 | A passkey wraps the key under the authenticator's PRF secret, or is refused. A mnemonic session lives in memory and ends with the page. | An app without passkeys logs people out on every reload. | SECURITY.md · CRYPTOGRAPHY.md §8.2, §8.5 |
| H1 | The Fallback Server (`genossrv`) is a peer with the same gate: availability and 24/7 governance, never authority beyond its key. | It is the answer to "nobody is online". | SECURITY.md |

## What is left to the app — this is what an audit proves

The engine decides **which operations apply**. It does not know what they *mean*. Every question below is the
app's, and every one has broken a real app:

1. **What is a fact, and what is derived?** A balance, a stock level, a vote tally, a margin: derived from facts
   on every peer. Is the derivation a pure function of the graph, identical in every arrival order? (LOGIC.md §1)
2. **Whose facts count?** The engine applies a fact its author's *graph* role permits; the app may need more
   ("a payment counts only from a treasurer", "a ballot only from the dwelling's holder"). Is that rule applied
   to every fact, on every peer, by the author's role — and which role: now, or when it was signed? (§2)
3. **What if two facts conflict?** Two devices offline sell the last unit, book the same slot, close the same
   motion. LWW picks a *node*; it never reconciles meaning. What does the app show? (§3)
4. **Where is authority needed live?** Promotions (governance), offices, settings. What does the app do, and
   **say**, while no superadmin is online? (AUTHORITY.md §2)
5. **What survives a revocation?** If facts are judged by the author's current role, history vanishes for
   anyone who joins later — unless the app seals it. (AUTHORITY.md §6)
6. **What does a newcomer see?** From nothing, from any single peer, with or without authority online: the
   same numbers as everyone else? (P2P.md §5, AUTHORITY.md §2)
7. **What is private?** Everything in the room travels to everyone in it. Hidden in the UI is not private.
8. **What lives outside the graph?** Channel messages (presence, cursors) are not facts and not authorized; a
   value meant to persist or to count must be in the graph.

## The known limits — boundaries, not findings

Report these only if the app ignores them; they are documented design (SECURITY.md, CRYPTOGRAPHY.md §12):
a tombstone lives only in the oplog window (200 operations in the browser); a clock up to 2 h ahead wins among
authorized writers; signalling exposes metadata and can be denied; a room without `sm` has no gate; one engine
version per room; `revoke` protects only what is written after it; a scoped replica sees granted roles as guests.
