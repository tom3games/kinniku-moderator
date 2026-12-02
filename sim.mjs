// 遊び方ごとの分布。node sim.mjs
import './data.js'; import './core.js'
const { KM } = globalThis
const SEE = { rude: 0.95, spam: 0.95, fake: 0.8, kana: 0.75, sly: 0.6, trap: 0.2, good: 0.02 }
function play(seed, bot, lv = 1) {
  const st = KM.newGame(seed); let busyT = 0; const seen = new Map(); const dt = 1 / 30
  while (!st.over && st.t < 600) {
    KM.tick(st, dt); st.ev.length = 0
    if (bot === 'nothing') continue
    busyT -= dt; if (busyT > 0) continue
    const v = KM.visible(st).filter(c => !c.del)
    if (bot === 'all') { if (v.length) { KM.del(st, v[v.length - 1].id); busyT = 0.35 } continue }
    for (const c of v) {
      if (!seen.has(c.id)) seen.set(c.id, { at: st.t + (0.6 + Math.random() * 0.9) / lv, hit: Math.random() < (bot === 'pro' ? Math.min(1, SEE[c.kind] * 1.15) : SEE[c.kind]) })
      const s = seen.get(c.id)
      if (s.hit && st.t >= s.at) { KM.del(st, c.id); busyT = 0.35 / lv; break }
    }
  }
  return st
}
for (const [bot, lv] of [['human', 1], ['pro', 1.5], ['all', 1], ['nothing', 1]]) {
  const T = []; let w = 0, m = 0
  for (let s = 1; s <= 200; s++) { const st = play(s, bot, lv); T.push(st.t); w += st.stats.wrong; m += st.stats.miss }
  T.sort((a, b) => a - b); const q = p => Math.round(T[Math.floor(T.length * p)])
  console.log(bot.padEnd(8), '25%', q(0.25), '中央', q(0.5), '75%', q(0.75), '最大', q(0.99), ' 誤爆/回', (w / 200).toFixed(1), '見逃し/回', (m / 200).toFixed(1))
}
