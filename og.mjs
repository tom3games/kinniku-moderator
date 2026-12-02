// SNS 用画像 og.png（1200x630）。キレかけの配信者と、消すべき悪口が混ざったチャット＋題。node og.mjs
import './mute-auto.mjs'
import { MUTE_LAUNCH, muteContext } from './mute.mjs'
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
const ROOT = import.meta.dirname, PORT = 6181
const server = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, env: { ...process.env, PORT: String(PORT) } })
await new Promise(r => setTimeout(r, 400))
const row = (n, col, t, k = '') => `<div class="c ${k}"><span class="av" style="background:${col}">${n[0]}</span><p><i>${n}</i>${t}</p></div>`
const html = `<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=M+PLUS+1p:wght@700;800;900&display=swap" rel="stylesheet"><style>
*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;background:#0e0f12;font-family:'M PLUS 1p',sans-serif;color:#eef1f4;position:relative}
.vid{position:absolute;left:0;top:0;width:640px;height:630px;overflow:hidden}
.vid .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(.8)}
.vid .mk{position:absolute;left:50%;bottom:-210px;height:980px;transform:translateX(-50%)}
.vid::after{content:'';position:absolute;inset:0;box-shadow:inset 0 0 90px 20px rgba(255,40,20,.55)}
.live{position:absolute;left:22px;top:22px;display:flex;gap:8px;font-weight:800;font-size:20px;z-index:2}.live b{background:#c8ff3c;color:#0e0f12;padding:3px 12px;border-radius:4px}.live span{background:rgba(0,0,0,.6);padding:3px 12px;border-radius:4px}
.meter{position:absolute;right:20px;top:30px;bottom:30px;width:26px;background:rgba(0,0,0,.6);border-radius:13px;overflow:hidden;border:2px solid rgba(255,255,255,.2);z-index:2}.meter i{position:absolute;left:0;right:0;bottom:0;height:88%;background:linear-gradient(0deg,#ffb23c,#ff4b3a 60%,#ff1f4b)}
.cap{position:absolute;left:50%;bottom:26px;transform:translateX(-50%);background:rgba(0,0,0,.78);padding:6px 18px;font-weight:800;font-size:28px;white-space:nowrap;border-radius:6px;z-index:2;color:#ffd0c8}
.chat{position:absolute;left:640px;top:250px;width:560px;bottom:0;padding:6px 0;border-left:1px solid #262a31}
.c{display:flex;gap:12px;align-items:center;padding:9px 22px}.av{width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:14px;color:#0e0f12;flex:none}
.c p{font-weight:700;font-size:23px}.c p i{font-style:normal;font-size:17px;color:#8d96a3;margin-right:10px}
.c.bad{outline:3px solid #ff4b3a;outline-offset:-4px;background:rgba(255,75,58,.12)}
.t{position:absolute;left:676px;top:34px;transform:skewX(-6deg)}
.t small{display:block;font-weight:800;font-size:20px;color:#c8ff3c;letter-spacing:.08em;margin-bottom:8px}
.t h1{font-weight:900;font-size:62px;line-height:1;font-style:italic}.t h1 em{font-style:normal;font-size:96px;color:#c8ff3c;text-shadow:5px 5px 0 #2c3a1a;margin-left:12px}
</style></head><body><div class="vid"><img class="bg" src="img/bg.webp"><img class="mk" src="img/k_angry.webp"><div class="live"><b>LIVE</b><span>1,284 人が視聴中</span></div><div class="meter"><i></i></div><div class="cap">「ｷﾝﾆｸﾀﾞﾙﾏ」……解読したぞ</div></div>
<div class="t"><small>筋肉配信のモデレーター</small><h1>キレる前に<em>消せ</em></h1></div>
<div class="chat">${row('もも', '#c8ff3c', 'ナイスバルク！')}${row('ToTo', '#4ab8ff', '肩にちっちゃいジープ乗せてんのかい！')}${row('名無し', '#ff7ab8', 'ｷﾝﾆｸﾀﾞﾙﾏ', 'bad')}${row('ささみ', '#ffb23c', 'ラスト1回！')}${row('通りすがり', '#9d8cff', '鏡がお友達なんですね', 'bad')}${row('はる', '#5ef0c8', 'フォームきれいすぎる')}</div></body></html>`
const b = await chromium.launch(MUTE_LAUNCH), ctx = await b.newContext({ viewport: { width: 1200, height: 630 } }); await muteContext(ctx)
const p = await ctx.newPage()
await p.route('**/og-src.html', r => r.fulfill({ contentType: 'text/html', body: html }))
await p.goto(`http://localhost:${PORT}/og-src.html`); await p.waitForLoadState('networkidle'); await p.evaluate(() => document.fonts.ready)
await p.screenshot({ path: ROOT + '/og.png' }); await b.close(); server.kill(); console.log('og.png')
