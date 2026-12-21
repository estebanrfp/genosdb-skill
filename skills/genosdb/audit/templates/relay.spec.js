/**
 * The community with no superadmin online.
 *
 * Only the superadmin's key can sign a role, and governance runs only where a superadmin is signed in.
 * Nothing else should depend on it being online: every fact carries its author's signature and every
 * role the superadmin's, so any peer relays them and every peer judges them alike (audit/MODEL.md A4–A5,
 * B4: a promotion reaches a peer that was away through any relay), plus the app's own numbers.
 *
 * ADAPT every selector marked ADAPT; keep the sequence and the assertions.
 */
import { test, expect } from '@playwright/test'
import { rmSync } from 'node:fs'
import { RUN, newDevice, openDevice, openPeer } from './peers.js'
import { transportStats } from './webrtc.js'

const room = `relay-${RUN}`
// ADAPT: the demo identities the app's door offers.
const SUPERADMIN = 'Superadmin (demo)', A = 'Alice (demo)', B = 'Bob (demo)'
// ADAPT: what the app shows for a peer count, a promoted role, and the role of someone else.
const peers = page => page.getByTestId('peer-count')   // its text holds the number of peers connected
const myRole = page => page.getByTestId('my-role')
const roleOf = (page, who) => page.locator(`[data-person="${who}"]`)
const PROMOTED = 'user'   // the first rung above guest, or the app's own custom role
// ADAPT: the numbers a user reads — derived from facts, so they must match on every peer.
const numbers = async page => ({
  status: await page.locator('#status').textContent(),
  total: await page.locator('[data-total]').textContent()
})

test('peers relay the community and its signed roles while the superadmin is away', async ({ browser }) => {
  test.setTimeout(420_000)
  const errors = []
  const aDir = newDevice('a'), bDir = newDevice('b')

  // 1. A is promoted while the superadmin is online; then the superadmin leaves — and is gone.
  let root = await openPeer(browser, { room, button: SUPERADMIN, errors, tag: 'superadmin' })
  // ADAPT: give the community some facts (sample data, a few writes) so there is something to derive.
  const a = await openDevice(aDir, { room, button: A, errors, tag: 'a' })
  await expect(myRole(a.page)).toHaveText(PROMOTED, { timeout: 60_000 })
  const seenByA = await numbers(a.page)
  await root.context.close()
  await expect(peers(a.page)).toHaveText(/\b0\b/, { timeout: 60_000 })   // non-vacuous: nobody else online

  // 2. B arrives on a device of its own; only A is online and serves everything.
  let b = await openDevice(bDir, { room, button: B, errors, tag: 'b' })
  await expect(peers(b.page)).toHaveText(/\b1\b/, { timeout: 60_000 })
  await expect.poll(() => numbers(b.page), { timeout: 90_000 }).toEqual(seenByA)
  await expect(roleOf(b.page, 'ADAPT: A address')).toContainText(PROMOTED)

  // 3. No signer online, no promotion. Governance would act within the rule's time plus a 4 s cycle;
  //    a negative over time needs that time itself — the one fixed wait. Then: what is B told?
  await b.page.waitForTimeout(20_000)   // ADAPT: the rule's offsetTimestamp + a cycle + margin
  await expect(myRole(b.page)).toHaveText('guest')
  // ADAPT: the app's own words to a waiting guest must name the condition (a superadmin online).

  // 4. B leaves; the superadmin returns on a fresh device, promotes B in B's absence, and leaves.
  await b.context.close()
  await expect(peers(a.page)).toHaveText(/\b0\b/, { timeout: 60_000 })
  root = await openPeer(browser, { room, button: SUPERADMIN, errors, tag: 'superadmin again' })
  await expect(roleOf(a.page, 'ADAPT: B address')).toContainText(PROMOTED, { timeout: 90_000 })
  await root.context.close()
  await expect(peers(a.page)).toHaveText(/\b0\b/, { timeout: 60_000 })

  // 5. B comes back on the same profile; A is the only peer, and B's promotion comes from A.
  b = await openDevice(bDir, { room, button: B, errors, tag: 'b again' })
  await expect(peers(b.page)).toHaveText(/\b1\b/, { timeout: 60_000 })
  await expect(myRole(b.page)).toHaveText(PROMOTED, { timeout: 60_000 })
  // ADAPT: B writes something its new role allows; A shows it.

  await expect.poll(async () => { const s = await transportStats(b.page); return s.succeededPairs > 0 && s.bytesReceived > 0 },
    { message: 'B: a working ICE pair with bytes received', timeout: 30_000 }).toBe(true)

  expect(errors).toEqual([])
  await a.context.close()
  await b.context.close()
  for (const dir of [aDir, bDir]) rmSync(dir, { recursive: true, force: true })
})
