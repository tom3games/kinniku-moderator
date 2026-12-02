// 検証（キレる前に消せ）。node verify.mjs（音は出さない）。スマホ縦3サイズ × 全画面 × Chromium/WebKit、本物の指で消す・何もしない・全部消す・誤爆・キレる・英語・OGP
import './mute-auto.mjs'
import { MUTE_LAUNCH, muteContext } from './mute.mjs'
import { chromium, webkit } from 'playwright'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
const ROOT = import.meta.dirname
mkdirSync(ROOT + '/shots', { recursive: true })
const PORT = Number(process.env.VPORT || 5973)
const server = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env: { ...process.env, PORT: String(PORT) } })
await new Promise(r => setTimeout(r, 400))
const URL0 = `http://localhost:${PORT}/`
let pass = 0, fail = 0
const results = []
async function t(name, fn) {
  try { const r = await fn(); if (r === false) throw new Error('false'); pass++; results.push(`ok   ${name}${r && r !== true ? '  ' + JSON.stringify(r) : ''}`) }
  catch (e) { fail++; results.push(`FAIL ${name}  ${e.message.split('\n')[0]}`) }
}
const expect = (c, msg) => { if (!c) throw new Error(msg) }
async function open(browser, opts = {}, q = '?seed=3') {
  const ctx = await browser.newContext({ locale: 'ja-JP', viewport: { width: 390, height: 844 }, ...opts })
  await muteContext(ctx)
  await ctx.addInitScript(() => { try { localStorage.clear() } catch (e) {} })
  const p = await ctx.newPage(); p.errs = []
  p.on('pageerror', e => p.errs.push('pageerror ' + e.message))
  p.on('console', m => { if (m.type() === 'error') p.errs.push('console ' + m.text()) })
  p.on('requestfailed', r => { if (!/fonts\.(googleapis|gstatic)|googletagmanager/.test(r.url())) p.errs.push('reqfail ' + r.url()) })
  await p.goto(URL0 + q); await p.waitForFunction(() => window.__kmReady, null, { timeout: 15000 }); await p.waitForTimeout(400)
  return p
}
const overflow = p => p.evaluate(() => {
  const W = document.documentElement.clientWidth, bad = []
  for (const el of document.querySelectorAll('main:not([hidden]) *, .ovl:not([hidden]) *')) {
    if (el.closest('[hidden]') || (el.checkVisibility && !el.checkVisibility({ visibilityProperty: true }))) continue
    if (['muki', 'tMuki', 'tBg', 'bell'].includes(el.id) || el.closest('svg') || el.closest('#endShot')) continue
    const r = el.getBoundingClientRect(); if (r.width && (r.right > W + 2 || r.left < -2)) bad.push((el.id || el.className || el.tagName) + ':' + Math.round(r.left) + '-' + Math.round(r.right))
  }
  return { sw: document.documentElement.scrollWidth, W, bad: bad.slice(0, 5) }
})
const fit = q => q.evaluate(() => {
  const H = innerHeight, de = document.documentElement, over = []
  if (de.scrollHeight > H + 1) over.push('page:' + de.scrollHeight)
  for (const el of document.querySelectorAll('main:not([hidden]) button:not(.c),.ovl:not([hidden]) button')) { if (!el.offsetParent) continue; const r = el.getBoundingClientRect(); if (r.bottom > H + 1 || r.top < -1) over.push((el.id || el.className) + ':' + Math.round(r.top) + '-' + Math.round(r.bottom)) }
  return { H, over: over.slice(0, 6) }
})
const toEnd = async p => { await p.waitForSelector('#vEnd:not([hidden])', { timeout: 20000 }) }

const browser = await chromium.launch(MUTE_LAUNCH)
const p = await open(browser)
await t('起動時にエラーが出ない', async () => { expect(p.errs.length === 0, p.errs.join('|')) })
await t('ブラウザの拡大が起きない', async () => {
  const r = await p.evaluate(() => { const vp = document.querySelector('meta[name=viewport]').content; const g = new Event('gesturestart', { cancelable: true }); document.dispatchEvent(g); const w = new WheelEvent('wheel', { ctrlKey: true, deltaY: -10, bubbles: true, cancelable: true }); window.dispatchEvent(w); return { vp, g: g.defaultPrevented, w: w.defaultPrevented, ta: getComputedStyle(document.documentElement).touchAction, us: getComputedStyle(document.body).userSelect } })
  expect(/user-scalable=no/.test(r.vp) && r.g && r.w && r.ta === 'manipulation' && r.us === 'none', JSON.stringify(r))
})
await t('OGP 一式がある', async () => { const r = await p.evaluate(() => ['og:title', 'og:description', 'og:image', 'og:url', 'og:type'].map(k => !!document.querySelector(`meta[property="${k}"]`)).concat(!!document.querySelector('meta[name="twitter:card"]'))); expect(r.every(Boolean), JSON.stringify(r)) })
await t('はじめの悪口: 行が光って案内が出て、本物のクリックで消せる', async () => {
  await p.click('#bStart')
  await p.waitForFunction(() => km.st.list.some(c => c.bad), null, { timeout: 15000 }); await p.waitForTimeout(300)
  const r = await p.evaluate(() => { const c = km.st.list.find(c => c.bad); return { id: c.id, xy: km.rowXY(c.id), tut: !!document.querySelector('.c.tut'), hint: !document.querySelector('#hint').hidden } })
  expect(r.tut && r.hint && r.xy, JSON.stringify(r))
  await p.mouse.click(r.xy.x, r.xy.y)
  const s = await p.evaluate(() => ({ del: km.st.stats.del, wrong: km.st.stats.wrong, txt: document.querySelector('.c.del p')?.textContent, hint: document.querySelector('#hint').hidden }))
  expect(s.del === 1 && s.wrong === 0 && s.txt === 'メッセージは削除されました' && s.hint, JSON.stringify(s)); return s
})
await t('応援を消すと怒られる（誤爆でイライラが上がる）', async () => {
  const r = await p.evaluate(() => { const c = km.st.list.filter(c => !c.bad && !c.del && !c.gone).pop(); const g0 = km.st.gauge; const xy = km.rowXY(c.id); return { id: c.id, g0, xy } })
  await p.mouse.click(r.xy.x, r.xy.y)
  const s = await p.evaluate(() => ({ wrong: km.st.stats.wrong, g: km.st.gauge }))
  expect(s.wrong === 1 && s.g > r.g0, JSON.stringify({ ...r, ...s }))
})
await t('筋トレ中は上げた絵と下ろした絵が入れ替わる', async () => {
  const r = await p.evaluate(async () => { const st = km.st; st.ph = 'set'; st.phT = 3; const seen = new Set(); for (let i = 0; i < 24; i++) { st.t += 0.1; await new Promise(r => setTimeout(r, 60)); seen.add(document.querySelector('#muki').src.split('/').pop().split('.')[0]) } return [...seen] })
  expect(r.includes('k_lift') && r.includes('k_lift2'), JSON.stringify(r)); return r
})
await t('チャットを見る前ぶれがあり、読まれた悪口でイライラが跳ねる', async () => {
  const r = await p.evaluate(() => {
    const st = km.st; let look = 0, hit = 0, jump = 0
    for (let i = 0; i < 60 * 40 && !st.over; i++) { const g = st.gauge; km.KM.tick(st, 1 / 60); for (const e of st.ev) { if (e.k === 'look') look++; if (e.k === 'hit') { hit++; jump = Math.max(jump, st.gauge - g) } } st.ev.length = 0 }
    return { look, hit, jump: Math.round(jump) }
  })
  expect(r.look >= 4 && r.hit >= 1 && r.jump >= 12, JSON.stringify(r)); return r
})
await t('キレる: 振りかぶって床に叩きつけ、カメラが倒れて、結果にとどめのコメント', async () => {
  await p.evaluate(() => { km.st.gauge = 99.9; km.KM.tick(km.st, 1); })
  await p.waitForFunction(() => document.querySelector('#muki').src.includes('k_raise'), null, { timeout: 4000 }); await p.screenshot({ path: ROOT + '/shots/raise.png' })
  await p.waitForSelector('#video.slam', { timeout: 4000 }); await p.waitForTimeout(150); await p.screenshot({ path: ROOT + '/shots/slam.png' })
  await p.waitForSelector('#video.fall', { timeout: 4000 }); await p.waitForTimeout(900); await p.screenshot({ path: ROOT + '/shots/fall.png' })
  await toEnd(p)
  const r = await p.evaluate(() => ({ title: document.querySelector('#rTitle').textContent, sec: document.querySelector('#rSec').textContent, btn: ['#bAgain', '#bPost', '#tmSupport', '#tmHome'].map(s => !!document.querySelector(s)) }))
  expect(r.title && /\d:\d\d/.test(r.sec) && r.btn.every(Boolean), JSON.stringify(r)); return r
})
await t('何もしないと早く終わる（最低の称号）', async () => {
  await p.click('#bAgain'); await p.evaluate(() => km.fast(true))
  await p.evaluate(() => km.step(200)); await toEnd(p)
  const r = await p.evaluate(() => ({ t: Math.round(km.st.t), k: km.KM.rank(km.st).ja }))
  expect(r.t < 60 && /的|見習い/.test(r.k), JSON.stringify(r)); return r
})
await t('公平さ: 名前だけで消しても勝てない・出て0.7秒未満の物は読まれない', async () => {
  const r = await p.evaluate(() => { const D = KM_DATA, med = a => a.sort((x, y) => x - y)[a.length >> 1]
    const run = f => { const o = []; for (let s = 1; s <= 120; s++) { const st = KM.newGame(s); while (!st.over && st.t < 400) { KM.tick(st, 0.1); f(st) } o.push(st.t) } return med(o) }
    let early = 0; for (let s = 1; s <= 120; s++) { const st = KM.newGame(s); let n = 0; while (!st.over && st.t < 200) { KM.tick(st, 0.1); for (const e of st.ev.slice(n)) if (e.k === 'hit' && e.c && e.c.kind !== 'sly' && st.t - e.c.born < 0.7) early++; n = st.ev.length } }
    return { name: run(st => { for (const c of KM.visible(st)) if (!c.del && D.BADNAMES.includes(c.name) && c.name !== '名無し') KM.del(st, c.id) }), nothing: run(() => {}), early } })
  expect(r.name <= r.nothing + 8 && r.early === 0, JSON.stringify(r)); return r
})
await t('英語: タイトルと遊び方が英語になる', async () => {
  const q = await open(browser, {}, '?lang=en')
  const r = await q.evaluate(() => [document.querySelector('#bStart').textContent, document.querySelector('#t2').textContent, document.querySelector('#howBody p').textContent])
  await q.close(); expect(r[0] === 'Start moderating' && r[1] === 'He Snaps' && !/[ぁ-ん]/.test(r[2]), r.join('|'))
})
await t('遊んでいる間は言語ボタンを出さない', async () => { await p.click('#bAgain'); expect(!(await p.isVisible('#bLang'))) })
await t('エラーなし（ここまで）', async () => { expect(p.errs.length === 0, p.errs.join('|')) })
await p.close()

await t('スタート画面の人物が題名とボタンの間に収まる（日英・広告が後から入っても）', async () => {
  for (const q of ['?lang=ja', '?lang=en']) for (const [w, h] of [[375, 667], [360, 640], [430, 932]]) {
    const pg = await open(browser, { viewport: { width: w, height: h } }, q)
    await pg.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'height:126px;flex:none'; document.querySelector('#vTitle').appendChild(d) }); await pg.waitForTimeout(700)
    const r = await pg.evaluate(() => { const c = document.querySelector('#tMuki').getBoundingClientRect(), tb = document.querySelector('.tBottom').getBoundingClientRect(); let tx = 0; for (const e of document.querySelectorAll('.tTop h1 span,.tTop h1 em')) { const rg = document.createRange(); rg.selectNodeContents(e); for (const q of rg.getClientRects()) tx = Math.max(tx, q.bottom) } return { top: Math.round(c.top), tx: Math.round(tx), bot: Math.round(c.bottom), tb: Math.round(tb.top), h: Math.round(c.height) } })
    if (w === 375) await pg.screenshot({ path: `${ROOT}/shots/title-ad-${q.slice(-2)}.png` })
    await pg.close(); expect(r.bot <= r.tb + 4 && r.top >= r.tx - 2 && r.h >= 100, q + w + JSON.stringify(r))
  }
})
for (const [w, h, name] of [[360, 640, 'small'], [390, 844, 'phone'], [430, 932, 'max']]) {
  const q = await open(browser, { viewport: { width: w, height: h } })
  const views = {}
  views.title = await fit(q); await q.screenshot({ path: `${ROOT}/shots/${name}-title.png` })
  await q.click('#bHow'); views.how = await fit(q); await q.screenshot({ path: `${ROOT}/shots/${name}-how.png` }); await q.click('#howBtn')
  await q.click('#bStart'); await q.evaluate(() => km.step(20)); await q.waitForTimeout(800)
  views.play = await fit(q); await q.screenshot({ path: `${ROOT}/shots/${name}-play.png` })
  const lay = await q.evaluate(() => { const v = document.querySelector('#video').getBoundingClientRect(), c = document.querySelector('#chat').getBoundingClientRect(), m = document.querySelector('#muki').getBoundingClientRect(), cap = document.querySelector('#cap').getBoundingClientRect(); return { vidH: Math.round(v.height), chatH: Math.round(c.height), headTop: Math.round(m.top + m.height * 0.08 - v.top), capIn: cap.bottom <= v.bottom + 1 || !cap.height } })
  await t(`${name}: 配信者の頭が映り、チャットが4行以上見える`, async () => { expect(lay.headTop >= 0 && lay.chatH >= 4 * 44 && lay.capIn, JSON.stringify(lay)); return lay })
  await q.evaluate(() => { km.fast(true); km.st.gauge = 99.9 }); await toEnd(q); await q.waitForTimeout(300)
  views.end = await fit(q); await q.screenshot({ path: `${ROOT}/shots/${name}-end.png` })
  for (const [v, r] of Object.entries(views)) await t(`一画面に収まる ${name} ${w}x${h} ${v}`, async () => { expect(!r.over.length, JSON.stringify(r)) })
  await t(`${name}: はみ出し・エラーなし`, async () => { const o = await overflow(q); expect(o.sw <= o.W && !o.bad.length && !q.errs.length, JSON.stringify(o) + q.errs.join('|')) })
  await q.close()
}
await t('X のアプリ内: 一番下のコメントが下のバーにかからない', async () => {
  const q = await open(browser, { viewport: { width: 390, height: 760 }, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Twitter for iPhone/10.60' }, '?inapp=x&seed=3')
  await q.click('#bStart'); await q.evaluate(() => km.step(8)); await q.waitForTimeout(500)
  const r = await q.evaluate(() => { const b = [...document.querySelectorAll('#chat .c')].map(e => e.getBoundingClientRect().bottom); return { max: Math.round(Math.max(...b)), H: innerHeight } })
  await q.close(); expect(r.max <= r.H - 52, JSON.stringify(r)); return r
})
await browser.close()

const wb = await webkit.launch(), wp = await open(wb, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 })
await t('WebKit: タップで始めて、指で悪口を消せる', async () => {
  await wp.tap('#bStart'); await wp.waitForFunction(() => km.st.list.some(c => c.bad), null, { timeout: 15000 }); await wp.waitForTimeout(300)
  const xy = await wp.evaluate(() => km.rowXY(km.st.list.find(c => c.bad).id)); await wp.touchscreen.tap(xy.x, xy.y)
  await wp.waitForFunction(() => km.st.stats.del === 1, null, { timeout: 5000 })
})
await t('WebKit: 実際には無音', async () => { const r = await wp.evaluate(() => window.__muteOk()); expect(r, r) })
await t('WebKit: エラーなし', async () => { expect(wp.errs.length === 0, wp.errs.join('|')) })
await wb.close()
server.kill()
console.log(results.join('\n'))
console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
