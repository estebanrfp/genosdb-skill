/**
 * Did it actually cross the wire? The state arrives first (a web-first assertion on the other peer's UI),
 * then the transport that carried it: a candidate pair ICE selected, bytes both ways, a data channel open.
 * Without it a green P2P suite can be measuring two contexts that never met.
 */
import { expect, test } from '@playwright/test'
import { RUN, openPeer } from './peers.js'
import { transportStats } from './webrtc.js'

// ADAPT: who signs in, how a peer writes something visible, and where the other peer sees it.
const WHO = 'Administrator (demo)'
const write = async (page, text) => { /* e.g. post a notice titled `text` through the UI */ }
const seen = page => text => page.getByText(text)

test('what one peer writes reaches another over a real peer connection', async ({ browser }) => {
  const room = `transport-${RUN}`, errors = []
  const a = await openPeer(browser, { room, button: WHO, errors, tag: 'A' })
  const b = await openPeer(browser, { room, button: WHO, errors, tag: 'B' })
  const text = `transport ${RUN}`
  await write(a.page, text)
  await expect(seen(b.page)(text)).toBeVisible({ timeout: 90_000 })   // the application-level proof first

  // Polled: GenosRTC may replace the connection that carried the data, and a pair being renegotiated
  // reports nothing succeeded for a moment. A single read is a flaky test.
  for (const [tag, page] of [['A', a.page], ['B', b.page]]) {
    await expect.poll(async () => { const s = await transportStats(page); return s.succeededPairs > 0 && s.bytesSent > 0 && s.bytesReceived > 0 && s.dataChannelsOpen > 0 },
      { message: `${tag}: ICE selected a working pair, bytes both ways, a channel open`, timeout: 30_000 }).toBe(true)
  }
  expect(errors).toEqual([])
  await a.context.close(); await b.context.close()
})
