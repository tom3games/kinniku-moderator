import './mute-auto.mjs'
import { MUTE_LAUNCH, muteContext } from './mute.mjs'
// 公開URLの確認。node live.mjs（ログインしていないブラウザで見る）。SKIPGH=1 で GitHub ページの確認を省く
import { chromium, webkit } from 'playwright'
import { execSync } from 'node:child_process'
const OWNER = (() => { try { return execSync('gh api user -q .login', { encoding: 'utf8' }).trim().toLowerCase() } catch { return '' } })()
const URL0 = process.env.URL || 'https://tom3games.com/play/kinniku-moderator/'
const out = []
for (const [name, bt, opts] of [['chromium', chromium, {}], ['webkit', webkit, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]]) {
  const b = await bt.launch(bt === chromium ? MUTE_LAUNCH : {}), ctx = await b.newContext({ locale: 'ja-JP', viewport: { width: 390, height: 844 }, ...opts })
  await muteContext(ctx)
  const p = await ctx.newPage(); const errs = []
  p.on('pageerror', e => errs.push(e.message))
  await p.goto(URL0 + '?t=' + Date.now(), { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__kmReady, null, { timeout: 45000 })
  if (opts.hasTouch) await p.tap('#bStart'); else await p.click('#bStart')
  await p.waitForFunction(() => km.st.list.some(c => c.bad), null, { timeout: 20000 }); await p.waitForTimeout(300)
  const xy = await p.evaluate(() => km.rowXY(km.st.list.find(c => c.bad).id))
  if (opts.hasTouch) await p.touchscreen.tap(xy.x, xy.y); else await p.mouse.click(xy.x, xy.y)
  const del = await p.evaluate(() => km.st.stats.del)
  await p.evaluate(() => { km.fast(true); km.st.gauge = 99.9 }); await p.waitForSelector('#vEnd:not([hidden])', { timeout: 20000 }); await p.waitForTimeout(2500)
  const end = await p.evaluate(() => ({ title: document.querySelector('#rTitle').textContent, sup: !!document.getElementById('tmSupport'), ad: document.getElementById('tmAd') && getComputedStyle(document.getElementById('tmAd')).visibility, mute: window.__muteOk && window.__muteOk() }))
  await p.screenshot({ path: `shots/live-${name}.png` })
  const og = await p.evaluate(async () => (await fetch(document.querySelector('meta[property="og:image"]').content)).status)
  out.push(`${name}: del=${del} end=${JSON.stringify(end)} og=${og} errors=${errs.length ? errs.join(' | ') : 'none'}`)
  await b.close()
}
if (process.env.SKIPGH) { console.log(out.join('\n')); process.exit(0) }
const b = await chromium.launch(MUTE_LAUNCH), p = await b.newPage()
for (const u of ['https://github.com/tom3games/kinniku-moderator', 'https://github.com/tom3games/kinniku-moderator/commits/main']) {
  const res = await p.goto(u, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(2500)
  out.push(`${u} status=${res.status()} owner=${OWNER && (await p.content()).toLowerCase().includes(OWNER) ? 'FOUND' : 'none'}`)
}
await b.close()
console.log(out.join('\n'))
