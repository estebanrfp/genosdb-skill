# Phase 1 — Ground truth: is it really peer to peer?

Every later phase stands on this one. If peers share storage, or old state leaks in from the network, every
green test above it measures nothing.

## 1. Isolation, asserted

`templates/isolation.spec.js`, as is. Two checks:
- a file written to OPFS and a localStorage key in one context are invisible in another;
- the converse: two tabs of **one** context do see each other's — why tabs are not peers (GenosDB syncs them
  over BroadcastChannel, no network involved).

Playwright documents context isolation for cookies, localStorage, sessionStorage and IndexedDB but not for OPFS,
where GenosDB keeps the graph. Verified on Chromium (Playwright 1.62–1.63); run it on every engine in the matrix.

## 2. A room per run

```js
export const RUN = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
const room = `audit-${RUN}`   // the app's database name derives from it
```
Close every context at the end of a test; keep no manual tab open against the app while the suite runs.

## 3. Sync, then the transport that carried it

The application-level assertion first (it retries until convergence), the transport after (stats are empty if
read too early):

```js
const a = await browser.newContext(); await observePeerConnections(a)   // before any navigation
// … A writes through the UI; B sees it through the UI (web-first assertion) …
await expect.poll(async () => {
  const s = await transportStats(pageB)
  return s.succeededPairs > 0 && s.bytesReceived > 0   // ICE negotiated a real path, traffic flowed over it
}, { timeout: 30_000 }).toBe(true)
```
GenosRTC keeps a pool of pre-created offers: expect many more `RTCPeerConnection` objects than connected peers.
Assert on succeeded pairs, never on constructions — and **poll** the stats (`expect.poll`): GenosRTC may replace
the connection that carried the data, and a pair being renegotiated reports nothing succeeded for a moment. A
single read is a flaky test (seen in a real app: the data arrived, the one read found no pair).

## 4. Offline-first

`templates/offline.spec.js`: `context.setOffline(true)` on one peer, write while offline (the UI must accept it and
show it), write on the other peer meanwhile, `setOffline(false)`, assert both converge on both writes. An open data channel may outlive `setOffline`: assert the
peer count drops before writing, or cut the peer off with an unreachable relay instead ([TESTING.md](../TESTING.md)). The claim
local-first apps are sold on. After a real network outage a room reconverges within about 30 s of the network's return (the
`online` event usually sooner, CHANGELOG): allow for it in the timeout.

## 5. The late joiner, and the returning peer

- **Late joiner:** a context that opens the room after everything happened, from nothing, receives a full state
  from whoever is online (E1) and must show **the same derived numbers** (LOGIC.md §1). This catches state that only
  ever lived in a channel message, a fact that depends on who was online when written, and history judged by
  roles that changed since (AUTHORITY.md §6).
- **Returning peer:** the same profile (`launchPersistentContext(dir)`), back after others wrote, catches up by
  delta or full state and keeps what it wrote while away. A write made just before closing still travels (the
  oplog is flushed when the tab goes hidden).

## 6. The always-on peer

Not the local discovery relay of [TESTING.md](../TESTING.md) (`genossrv --relay`, signalling only): here `genossrv`
is a peer of the room. It ships inside the `genosdb` package (`bun node_modules/genosdb/dist/genossrv.min.js <room>`): an always-on
peer that persists the graph in SQLite, serves newcomers when every browser is closed and, with `GDB_SM_KEY` and
`GDB_SM_RULES`, runs governance 24/7. It adds availability, never authority beyond its key, and its address must be
in the clients' `superAdmins`. A replica with a `scope` never meets it. Give it a room of its own in a test: in a
room where you test relays between browsers it would be the relay.

## 7. One version per room

One engine version per room: the CHANGELOG asks to update a room's peers together whenever the wire changes (0.27.0,
0.28.0). An app pinned to one CDN version is fine; one that mixes `@latest` and a pinned version across pages is a finding.

## What this phase cannot prove

Two browsers on one machine meet over loopback. Real NAT traversal, TURN-only paths and mobile networks are not
covered: name them in the report.
