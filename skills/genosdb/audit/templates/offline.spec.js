/**
 * Offline-first: a peer cut off from the network keeps working, and when it comes back both peers hold
 * both sides' writes. The claim local-first apps are sold on, tested with the browser's own switch.
 */
import { expect, test } from '@playwright/test'
import { RUN, openPeer } from './peers.js'

// ADAPT: as in transport.spec.js
const WHO = 'Administrator (demo)'
const write = async (page, text) => { /* write something visible through the UI */ }
const seen = page => text => page.getByText(text)

test('writes made offline converge once the peer reconnects', async ({ browser }) => {
  const room = `offline-${RUN}`, errors = []
  const a = await openPeer(browser, { room, button: WHO, errors, tag: 'A' })
  const b = await openPeer(browser, { room, button: WHO, errors, tag: 'B' })
  // They have met: something written now reaches the other side
  await write(a.page, `before ${RUN}`)
  await expect(seen(b.page)(`before ${RUN}`)).toBeVisible({ timeout: 90_000 })

  await b.context.setOffline(true)
  // ADAPT: assert B's peer count drops to zero — an open data channel may outlive setOffline (TESTING.md)
  await write(b.page, `offline ${RUN}`)                                // accepted and shown locally
  await expect(seen(b.page)(`offline ${RUN}`)).toBeVisible()
  await write(a.page, `meanwhile ${RUN}`)                              // the other side keeps going
  await b.context.setOffline(false)

  for (const page of [a.page, b.page]) for (const text of [`offline ${RUN}`, `meanwhile ${RUN}`]) {
    await expect(seen(page)(text)).toBeVisible({ timeout: 120_000 })
  }
  expect(errors).toEqual([])
  await a.context.close(); await b.context.close()
})
