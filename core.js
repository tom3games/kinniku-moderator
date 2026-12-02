// キレる前に消せ: 進み方（画面に依らない。node でも動く・globalThis.KM）
// 配信者は「しゃべる → チャットを見る前ぶれ → 1つ読む」をくり返す。前ぶれだけで読まないフェイントと、読まないセット中がある
// 読まれた悪口でイライラが跳ねる。見えている悪口は少しずつ効く。100 でダンベルが飛んできて終わり
;(function (root) {
  const D = root.KM_DATA
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
  const N = {
    VIS: 9,                       // 見えているコメントの数（画面が測って入れ替える）
    GAP0: 1.15, GAP1: 0.5, RAMP: 150,   // コメントの間隔（秒）。RAMP 秒かけて速くなる
    BAD0: 0.32, BAD1: 0.52,       // 悪いコメントの割合
    TALK: [2.8, 4.8], TALK1: [1.6, 3.0], LOOK: 0.9, SET: [4, 6], FEINT: 0.2, SETP: 0.22,
    FRESH: 0.7, PASSIVE: 0.55, DECAY: 0.6, GOOD: 7, WRONG: 14, WRONG_NOW: 4, TUT: 7,
  }
  const lerp = (a, b, k) => a + (b - a) * Math.min(1, Math.max(0, k))
  function newGame(seed) {
    const r = rng(seed || 1)
    const st = { seed, r, t: 0, gauge: 0, over: false, id: 0, list: [], nextC: 0.6, ph: 'talk', phT: 6, ev: [], viewers: 820 + Math.floor(r() * 300), stats: { del: 0, miss: 0, wrong: 0, read: 0 }, last: null, pend: [], used: {}, vis: N.VIS }
    say(st, 'talk')
    return st
  }
  const pick = (st, a) => a[Math.floor(st.r() * a.length)]
  // 同じ文が続けて出ないように、種類ごとに使った物を避ける
  function text(st, k) { const a = D.C[k], u = st.used[k] || (st.used[k] = []); let i, n = 0; do { i = Math.floor(st.r() * a.length); n++ } while (u.includes(i) && n < 12); u.push(i); if (u.length > Math.min(6, a.length - 2)) u.shift(); return a[i] }
  function say(st, k, c) { let s = pick(st, D.SAY[k]); if (c) s = s.replace('{c}', c.txt.length > 14 ? c.txt.slice(0, 14) + '…' : c.txt); st.ev.push({ k: 'say', s, kind: k }); return s }
  function spawn(st) {
    const k01 = st.t / N.RAMP
    let kind
    if (st.t < N.TUT) kind = st.list.filter(c => !c.gone).length === 2 ? 'rude' : 'good'   // はじめは1つだけ分かりやすい悪口
    else if (st.r() < lerp(N.BAD0, N.BAD1, k01)) {
      const w = [['rude', lerp(4, 1.5, k01)], ['sly', lerp(1.5, 3, k01)], ['kana', lerp(1.2, 2.4, k01)], ['fake', lerp(1.5, 2.5, k01)], ['spam', 1]]
      let x = st.r() * w.reduce((a, b) => a + b[1], 0); kind = w.find(e => (x -= e[1]) < 0)[0]
    } else kind = st.r() < 0.3 ? 'trap' : 'good'
    const bad = D.KIND[kind].bad
    const c = { id: ++st.id, kind, bad, txt: text(st, kind), name: pick(st, st.r() < 0.3 ? D.BADNAMES : D.NAMES), born: st.t, del: false, read: false, gone: false }
    st.list.push(c); st.ev.push({ k: 'new', c })
    // 流れて見えなくなった物
    const live = st.list.filter(x => !x.gone)
    for (const x of live.slice(0, Math.max(0, live.length - st.vis))) { x.gone = true; if (x.bad && !x.del && !x.read) st.stats.miss++ }
  }
  const visible = st => st.list.filter(c => !c.gone)
  function anger(st, n, c) { st.gauge = Math.max(0, Math.min(100, st.gauge + n)); if (st.gauge >= 100 && !st.over) { st.over = true; st.last = c || st.last; st.ev.push({ k: 'rage', c: st.last }) } }
  // 1つ読む: 見えている物から。悪いのが残っていれば高い確率でそれを拾う
  function read(st) {
    const fresh = st.t < N.TUT + 3 ? 2 : N.FRESH   // 出た直後の物は読まない（人の指が間に合わない）。はじめは長めに待つ
    const v = visible(st).filter(c => !c.read && c.born <= st.t - fresh)
    if (!v.length) { say(st, 'calm'); return }
    const bad = v.filter(c => c.bad && !c.del), wrong = v.filter(c => c.del && !c.bad)
    let c
    if (bad.length && st.r() < 0.8) c = bad[bad.length - 1 - Math.floor(st.r() * Math.min(2, bad.length))]
    else if (wrong.length && st.r() < 0.6) c = wrong[0]
    else c = v[v.length - 1 - Math.floor(st.r() * Math.min(3, v.length))]
    c.read = true; st.stats.read++
    if (c.del) { if (c.bad) { say(st, 'deleted'); anger(st, -3) } else { say(st, 'wrongDel'); st.ev.push({ k: 'hit', c, n: N.WRONG }); anger(st, N.WRONG, c) } return }
    if (!c.bad) { say(st, c.kind, c); st.ev.push({ k: 'happy', c }); anger(st, -N.GOOD); st.viewers += 15 + Math.floor(st.r() * 30); return }
    const K = D.KIND[c.kind]
    if (K.late) { say(st, 'sly', c); st.pend.push({ at: st.t + K.late, c }); return }   // 遠回しは読んでから気づく
    say(st, c.kind, c); st.ev.push({ k: 'hit', c, n: K.dmg }); st.last = c; anger(st, K.dmg, c)
  }
  function tick(st, dt) {
    if (st.over) return
    st.t += dt
    // コメント
    st.nextC -= dt
    if (st.nextC <= 0) { spawn(st); const g = st.t < N.TUT ? 1.6 : lerp(N.GAP0, N.GAP1, st.t / N.RAMP); st.nextC = g * (0.6 + st.r() * 0.8) }
    // 見えている悪口はじわじわ効く（視聴者が乗っかる）。無ければ少し落ち着く
    const vb = visible(st).filter(c => c.bad && !c.del).length
    if (st.t > N.TUT) anger(st, vb ? vb * N.PASSIVE * dt : -N.DECAY * dt, vb ? visible(st).filter(c => c.bad && !c.del).pop() : null)
    for (const p of st.pend.slice()) if (st.t >= p.at) { st.pend.splice(st.pend.indexOf(p), 1); say(st, 'slyHit'); st.ev.push({ k: 'hit', c: p.c, n: D.KIND.sly.dmg }); st.last = p.c; anger(st, D.KIND.sly.dmg, p.c) }
    if (st.reread && st.t >= st.reread) { st.reread = 0; read(st) }
    if (st.over) return
    // 配信者
    st.phT -= dt
    if (st.phT > 0) return
    const k01 = st.t / N.RAMP
    if (st.ph === 'talk') {
      if (st.t > N.TUT + 4 && st.r() < N.SETP) { st.ph = 'set'; st.phT = lerp(N.SET[0], N.SET[1], st.r()); say(st, 'set'); st.ev.push({ k: 'set' }) }
      else { st.ph = 'look'; st.phT = N.LOOK; say(st, 'look'); st.ev.push({ k: 'look' }) }
    } else if (st.ph === 'set') { st.ph = 'look'; st.phT = N.LOOK; say(st, 'look'); st.ev.push({ k: 'look', after: 'set' }) }
    else if (st.ph === 'look') {
      if (st.t > N.TUT && st.r() < N.FEINT) { say(st, 'feint'); st.ev.push({ k: 'feint' }) }
      else { read(st); if (st.r() < 0.35 && !st.over) st.reread = st.t + 0.8 }   // ときどき続けてもう1つ読む（字幕が重ならないよう少し後で）
      st.ph = 'talk'; st.phT = lerp(lerp(N.TALK[0], N.TALK[1], st.r()), lerp(N.TALK1[0], N.TALK1[1], st.r()), k01)
      if (!st.over) { st.ev.push({ k: 'talk' }); if (st.r() < 0.4) say(st, 'talk') }
    }
  }
  function del(st, id) {
    const c = st.list.find(x => x.id === id); if (!c || c.del || c.gone || st.over) return null
    c.del = true
    if (c.bad && !c.read) st.stats.del++
    else { st.stats.wrong++; anger(st, N.WRONG_NOW, c); st.viewers = Math.max(0, st.viewers - 20) }
    return c
  }
  function rank(st) { return D.RANKS.find(x => st.t >= x.min) }
  root.KM = { N, newGame, tick, del, rank, visible }
})(typeof window !== 'undefined' ? window : globalThis)
