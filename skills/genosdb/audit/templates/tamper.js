/**
 * Code the app did not write: the attacker's own GenosDB instance inside their page, with the app's real
 * constitution and the attacker's real key. Waits for peers (a forged op that never left the machine proves
 * nothing), writes each [id, value] directly, lets them travel, and reports what its own replica holds.
 *
 * The app must expose its constitution for this (e.g. window.app.constitution = { superAdmins, customRoles,
 * governanceRules }) — the same object it boots with. Assert afterwards on the HONEST peer's screen.
 *
 * @param {import('@playwright/test').Page} page  the attacker's page, signed in or not
 * @param {{ engineUrl: string, db: string, mnemonic: string, constitution: string, writes: [string, object][] }} plan
 *   constitution: a JS expression evaluated in the page that yields the constitution, e.g. 'window.app.constitution'
 */
export const forge = (page, { engineUrl, db, mnemonic, constitution, writes }) =>
  page.evaluate(async ([engineUrl, db, mnemonic, constitution, writes]) => {
    const { gdb } = await import(engineUrl)
    const tampered = await gdb(db, { rtc: true, sm: (0, eval)(constitution) })
    await tampered.sm.loginOrRecoverUserWithMnemonic(mnemonic)
    const deadline = Date.now() + 30_000
    let peers = 0
    while (Date.now() < deadline && !(peers = Object.keys(tampered.room?.getPeers?.() ?? {}).length)) await new Promise(resolve => setTimeout(resolve, 250))
    const results = []
    for (const [id, value] of writes) {
      try { await tampered.put(value, id); results.push('sent') } catch (error) { results.push(`threw: ${error.message}`) }
    }
    await new Promise(resolve => setTimeout(resolve, 3000))   // let the ops travel before the page moves on
    const local = await Promise.all(writes.map(async ([id]) => (await tampered.get(id)).result?.value ?? null))
    return { peers, results, local }
  }, [engineUrl, db, mnemonic, constitution, writes])
