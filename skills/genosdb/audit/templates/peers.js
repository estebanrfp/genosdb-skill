// Shared by the specs: every peer in its own BrowserContext, every run in its own room.
import { expect, chromium, test } from '@playwright/test'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { observePeerConnections } from './webrtc.js'

export const RUN = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`

/** Console errors and page errors, collected per peer; a spec ends with expect(errors).toEqual([]). */
export const watchErrors = (page, tag, errors) => {
  page.on('console', message => { if (message.type() === 'error') errors.push(`${tag}: ${message.text()}`) })
  page.on('pageerror', error => errors.push(`${tag}: ${error.message}`))
}

/** ADAPT: how a visitor signs in (the identity door, its demo buttons — GOVERNANCE.md), or stays a guest. */
const signIn = async (page, button) => {
  const door = page.getByRole('dialog')   // ADAPT: the app's identity door
  await expect(door).toBeVisible()
  if (button) await door.getByRole('button', { name: button }).click()
  else await page.keyboard.press('Escape')   // a guest: reads, signs nothing
  await expect(door).toBeHidden()
}

/** A new device: a fresh context, its peer connections observed from before the first script. */
export const openPeer = async (browser, { room, button, errors, tag = button ?? 'guest', query = '' }) => {
  const context = await browser.newContext()
  await observePeerConnections(context)
  const page = await context.newPage()
  if (errors) watchErrors(page, tag, errors)
  await page.goto(`./?room=${room}${query}`)
  await signIn(page, button)
  return { context, page }
}

/** A profile on disk: the same person's browser, its graph, oplog and clock kept across a close. */
export const newDevice = who => mkdtempSync(join(tmpdir(), `audit-${who}-`))

/**
 * Open (or reopen) a persistent profile — the same device coming back, as a real user does.
 * A fresh context would be a new device and test something else.
 */
export const openDevice = async (dir, { room, button, errors, tag = button ?? 'guest', query = '' }) => {
  const { baseURL, viewport, launchOptions } = test.info().project.use
  const context = await chromium.launchPersistentContext(dir, { baseURL, viewport, args: launchOptions?.args })
  await observePeerConnections(context)
  const page = context.pages()[0] ?? await context.newPage()
  if (errors) watchErrors(page, tag, errors)
  await page.goto(`./?room=${room}${query}`)
  await signIn(page, button)
  return { context, page }
}
