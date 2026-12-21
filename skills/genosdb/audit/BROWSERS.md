# Phase 4 — Browsers and devices

One engine green is one engine green. The matrix in `templates/playwright.config.js`:

| project | engine | what it stands for |
|---|---|---|
| `chromium` | Chromium | Chrome, Edge, Brave, Opera, Android Chrome |
| `firefox` | Gecko | Firefox desktop |
| `webkit` | WebKit | Safari's engine on macOS (not iOS Safari itself) |
| `mobile-chrome` | Chromium, Pixel viewport, touch | phones on Android |
| `mobile-safari` | WebKit, iPhone viewport, touch | the iPhone layout (engine approximated) |

Run the whole suite on `chromium`; on the others, what reaches their differences — the isolation spec, one sync and
transport test, the offline test, the app's main flow — selected with `--project` and `-g`.

## The engine's floor, per browser — verify rather than assume

- **OPFS**, where the graph lives: `isolation.spec.js` proves both that it works and that contexts isolate it.
- **WebRTC** in Playwright's own Firefox and WebKit builds: `transport.spec.js`. If an engine opens no connection in
  automation, say so; do not conclude the app fails there for users.
- **`CompressionStream`** (DEFLATE on the wire and on disk): required since GenosDB 0.38 — Chrome 80, Firefox 113,
  Safari 16.4. Older browsers cannot join a room at all.
- **Passkeys:** the PRF-capable virtual authenticator is Chromium's (CDP). Run AUTHORITY.md §9 on Chromium; elsewhere
  assert only that the app does not offer what it cannot do.
- **The app's own modern APIs** (`<dialog>`, popover, `:has()`, clipboard, whatever it renders with): a missing one
  shows up in the WebKit and mobile runs as an overlap, a dead button or a fallback that must carry the same
  information.

## Mobile

Phones are where layouts break: top bars, side rails, dialogs wider than the screen, hover-only affordances. On
`mobile-*`, walk every view and open every dialog; assert that primary actions are visible and tappable
(`toBeInViewport()`), and that nothing important depends on hover.

## Against the deployment

`TARGET_URL=https://<the deployment>/ npx playwright test` — no web server, the published files. Run it
after every publish: the sub-path and the CDN engine are only real there.

## Real browsers

A person's everyday browser (driven through an extension, where the agent has one) is for what automation cannot reach: their sign-ins, a quick look.
Never for P2P proofs: one profile, shared storage.
