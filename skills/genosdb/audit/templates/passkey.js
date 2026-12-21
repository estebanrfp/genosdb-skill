/**
 * A passkey GenosDB accepts. The engine wraps the key under the authenticator's PRF secret and refuses an
 * authenticator without one (CRYPTOGRAPHY.md §8.2). Playwright's `context.credentials.install()` yields no
 * PRF, so protection returns null with it. Chromium's own virtual authenticator, over CDP, does.
 *
 * Attach it before the page touches navigator.credentials; it lives with the page's target, so it survives
 * `page.reload()`. Chromium only. WebAuthn needs localhost or HTTPS, never 127.0.0.1.
 *
 *   const { context, page } = await withAuthenticator(browser, { hasPrf: true })
 *   await page.goto(...)  // sign in with a phrase, protect with a passkey, reload: the session resumes
 *   await withAuthenticator(browser, { hasPrf: false })   // the refusal must reach the person as words
 */
export const withAuthenticator = async (browser, { hasPrf = true } = {}) => {
  const context = await browser.newContext()
  const page = await context.newPage()
  const cdp = await context.newCDPSession(page)
  await cdp.send('WebAuthn.enable')
  await cdp.send('WebAuthn.addVirtualAuthenticator', {
    options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, hasPrf }
  })
  return { context, page, cdp }
}
