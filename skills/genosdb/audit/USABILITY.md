# Phase 5 — A stranger's eyes, then the design checklist

The author of an app tests it as they meant it to be used, and misses what a newcomer trips on. First, those
eyes from an agent that has never seen the code; then the author's own pass with a list.

## The independent usability test

Launch a fresh agent (general-purpose, no fork: it must not inherit your conclusions) with this brief,
filled in. Give it the deployed URL, never the source.

> You are testing **<App>**, <one line: what it is for and who uses it>, as a first-time user would. It is a
> peer-to-peer app: each browser is a device; there is no server.
> Open <URL> in a fresh isolated room (append `?room=audit-<random>`; never a room real people use, such as a
> published demo). Sign in as the app lets a visitor — with its demo identities, if it offers them (<list them and what each is for>).
> Load the sample data if the app offers it.
> Do, as each role: <the app's main flows, as tasks a user has — "publish a post", "approve a request",
> "find who owes the most">. Try to recover from a mistake. Use Enter in forms. Resize to a phone width.
> For each flow report: did you understand what to do without guessing, what confused you, what failed.
> Then rank every finding by severity (blocks a task / misleads / slows / cosmetic), with exact steps.
> Do not read the source. Do not claim anything about sync between tabs of one browser: they share storage.
> Say what you could not test (a second device, a feature your browser lacks…).

Use the built-in browser pane or Playwright for its browsing. If its browser lacks a feature the app uses, it
reports the fallback: note that, and cover the missing path yourself.

## The design checklist

Walk every view as **every role** (guest, each office, superadmin), at desktop and phone widths.

**Authority made visible**
- Every disabled control says *why* (which role it needs) — a tooltip is not enough on touch.
- A guest waiting for promotion is told so where they land, not only in the identity panel — and the promise
  names its condition (a superadmin online, or the always-on server), never a bare "in 8 seconds".
- Where a role cannot act by design (an office that by design takes no part in a decision), the screen says why.
- What an invite link exposes is said when it is copied.

**Reading**
- Numbers that depend on hidden inputs show them (a cash total from an opening balance).
- Two statuses that look alike are told apart in words (due vs in arrears).
- Long titles truncate with a way to read them whole; nothing important is under an overlay.
- Authors are names, or the app says why they are addresses.
- Small grey text on dark backgrounds: check contrast (WCAG AA 4.5:1 for body text).

**Acting**
- Enter in a form submits it, never cancels (a `Cancel` that is the form's first submit button discards input).
- Every dialog has a visible way out; Escape works.
- A mistake can be corrected (in a signed ledger: a reversing entry, not a delete) — or the roadmap says so.
- Searching selects or opens what it found.

**Visualisations** (charts, maps, canvases)
- What they show is what the data says: labels on what they name, a click picks what is under the pointer.
- Without the feature they render with, a fallback carries the same information.

**Empty and first states**
- First visit with no data: the screen says what to do next.
- A view with no results says so, and how to widen the search.
