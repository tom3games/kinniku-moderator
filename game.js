// キレる前に消せ: 画面。進み方は core.js（KM）
window.__jsUp = true
;(function () {
  const D = window.KM_DATA, KM = window.KM
  const $ = s => document.querySelector(s)
  const V = '?v=3'
  const Q = new URLSearchParams(location.search)
  let L = Q.get('lang') === 'en' ? 'en' : Q.get('lang') === 'ja' ? 'ja' : (() => { try { return localStorage.getItem('km_lang') } catch (e) { return null } })() || (/^ja/i.test(navigator.language || 'ja') ? 'ja' : 'en')
  const U = () => D.UI[L]
  const src = n => 'img/' + n + '.webp' + V
  const IMG = {}
  const loadImg = n => new Promise(res => { if (IMG[n]) return res(); const im = new Image(); im.onload = () => { IMG[n] = im; res() }; im.onerror = () => { console.error('img ' + n); res() }; im.src = src(n) })
  const FIRST = ['bg', 'k_talk']
  const LATER = ['k_lift', 'k_lift2', 'k_look', 'k_happy', 'k_annoyed', 'k_angry', 'k_raise', 'k_slam', 'dumbbell']

  // ---- 文言 ----
  function applyLang() {
    const u = U(); document.documentElement.lang = L
    $('#tSeries').textContent = u.series; $('#t1').textContent = u.t1; $('#t2').textContent = u.t2; $('#tSub').textContent = u.sub
    $('#bStart').textContent = u.start; $('#bHow').setAttribute('aria-label', u.howto); $('#howBtn').textContent = u.close; $('#loadT').textContent = u.load
    $('#viewL').textContent = u.viewers; $('#youL').textContent = u.you; $('#hintT').textContent = u.tapHint; $('#ended').textContent = u.endTitle; $('#eEnded').textContent = u.endTitle
    $('#chName').textContent = L === 'ja' ? 'ムキオの筋肉ちゃんねる' : "Mukio's Muscle Channel"
    $('#bAgain').textContent = u.again; $('#bLang').textContent = L === 'ja' ? 'EN' : 'JA'
    const b = $('#howBody'); b.innerHTML = ''
    const h = document.createElement('h2'); h.textContent = u.howto; b.appendChild(h)
    for (const t of u.how) { const p = document.createElement('p'); p.textContent = t; b.appendChild(p) }
    if (st && st.over && !$('#vEnd').hidden) showEnd(true)
    typeof placeTitle === 'function' && placeTitle()
  }
  $('#bLang').onclick = () => { L = L === 'ja' ? 'en' : 'ja'; try { localStorage.setItem('km_lang', L) } catch (e) {} applyLang() }
  function muteIco() { $('#bMute').style.opacity = Snd.muted ? 0.45 : 1 }
  $('#bMute').onclick = () => { Snd.setMute(!Snd.muted); muteIco(); if (!Snd.muted && st && !st.over) bgmOn(true) }

  // ---- 状態 ----
  let lastRep = -1, st = null, raf = 0, last = 0, acc = 0, face = 'k_talk', faceUntil = 0, capUntil = 0, hinted = false, ending = false
  const rows = new Map()
  const COLORS = ['#c8ff3c', '#4ab8ff', '#ffb23c', '#ff7ab8', '#9d8cff', '#5ef0c8', '#ffd84a']
  function setFace(n, ms) { face = n; faceUntil = ms ? performance.now() + ms : 0; const m = $('#muki'); if (!m.src.includes(n + '.webp')) m.src = src(n) }
  function baseFace() { return st.ph === 'set' ? (Math.floor(st.t / 0.55) % 2 ? 'k_lift2' : 'k_lift') : st.ph === 'look' ? 'k_look' : st.gauge >= 72 ? 'k_angry' : st.gauge >= 42 ? 'k_annoyed' : 'k_talk' }
  function cap(s, hit) { const c = $('#cap'); c.textContent = s; c.hidden = false; c.classList.toggle('hit', !!hit); capUntil = performance.now() + 2200 }
  function fmt(t) { t = Math.floor(t); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0') }

  function addRow(c) {
    const b = document.createElement('button'); b.className = 'c'; b.dataset.id = c.id
    const av = document.createElement('span'); av.className = 'av'; av.style.background = COLORS[(c.name.charCodeAt(0) + c.id) % COLORS.length]; av.textContent = c.name.slice(0, 1)
    const p = document.createElement('p'); const nm = document.createElement('i'); nm.textContent = c.name; p.append(nm, document.createTextNode(c.txt))
    b.append(av, p); b.onpointerdown = () => tapDel(c.id); b.onclick = () => tapDel(c.id)   // 押した瞬間に消す（次の行が来て位置がずれる前に）
    $('#chat').appendChild(b); rows.set(c.id, b)
  }
  // 画面の上に半分以上はみ出した行は「流れて見えなくなった」扱い（配信者ももう読まない）
  function prune() {
    for (const [id, el] of rows) {
      const c = st.list.find(x => x.id === id)
      if (c && !c.gone && el.offsetTop + el.offsetHeight * 0.5 < 0) { c.gone = true; if (c.bad && !c.del && !c.read) st.stats.miss++ }
      if (!c || c.gone) { el.remove(); rows.delete(id) }
    }
  }
  function tapDel(id) {
    if (!st || st.over) return
    const c = KM.del(st, id); if (!c) return
    Sfx('del'); const el = rows.get(id); if (!el) return
    el.style.minHeight = el.offsetHeight + 'px'; el.classList.add('del'); const p = el.querySelector('p'); p.textContent = U().deleted   // 高さを保って上の行を動かさない
    if (!c.bad) Sfx('wrong')
    if (!hinted && c.bad) { hinted = true; $('#hint').hidden = true }
  }
  function hint() {
    if (hinted || st.t > 25) { $('#hint').hidden = true; for (const x of document.querySelectorAll('.c.tut')) x.classList.remove('tut'); return }
    const bad = st.list.find(c => (c.kind === 'rude' || c.kind === 'spam') && !c.del && !c.gone); const el = bad && rows.get(bad.id)
    for (const x of document.querySelectorAll('.c.tut')) if (x !== el) x.classList.remove('tut')
    if (!el) { $('#hint').hidden = true; return }
    el.classList.add('tut')
    const h = $('#hint'); h.hidden = false; h.style.top = Math.max(0, el.offsetTop - 30) + 'px'
  }

  // ---- 1コマ（固定 60Hz で進める）----
  function frame(now) {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(0.1, (now - last) / 1000); last = now; acc += dt
    while (acc >= 1 / 60 && !st.over) { KM.tick(st, 1 / 60); acc -= 1 / 60 }
    for (const e of st.ev) handle(e)
    st.ev.length = 0
    prune(); hint()
    $('#clock').textContent = fmt(st.t); $('#viewers').textContent = st.viewers.toLocaleString()
    $('#meter i').style.height = st.gauge + '%'; $('#meter').classList.toggle('hot', st.gauge >= 70); $('#video').classList.toggle('red', st.gauge >= 80)
    $('#vein').style.opacity = st.gauge >= 42 ? Math.min(1, (st.gauge - 30) / 40) : 0
    if (!faceUntil || now > faceUntil) setFace(baseFace())
    // 筋トレ中: 上げるたびにうめく
    if (st.ph === 'set') { const rep = Math.floor(st.t / 1.1); if (rep !== lastRep) { lastRep = rep; Sfx('rep') } }
    if (capUntil && now > capUntil) { $('#cap').hidden = true; capUntil = 0 }
    $('#chat').classList.toggle('look', st.ph === 'look')
    if (st.over && !ending) rage()
  }
  function handle(e) {
    if (e.k === 'new') { addRow(e.c); Sfx('new') }
    else if (e.k === 'say') cap(e.s, /rude|kana|fake|spam|slyHit|wrongDel/.test(e.kind))
    else if (e.k === 'look') { Sfx('look'); setFace('k_look') }
    else if (e.k === 'set') { Sfx('set'); faceUntil = 0 }
    else if (e.k === 'happy') { Sfx('happy'); setFace('k_happy', 1000); flash(e.c, 'ok') }
    else if (e.k === 'hit') { Sfx('hit'); setFace(st.gauge >= 60 ? 'k_angry' : 'k_annoyed', 1300); flash(e.c, 'hit'); const m = $('#muki'); m.classList.remove('shake'); void m.offsetWidth; m.classList.add('shake') }
  }
  function flash(c, k) { const el = rows.get(c.id); if (!el) return; el.classList.remove(k); void el.offsetWidth; el.classList.add(k) }

  // ---- キレる: 頭の上に振りかぶって、床に叩きつける。揺れでカメラが倒れ、ダンベルが転がっていく ----
  async function rage() {
    ending = true; bgmOn(false); Sfx('raise')
    setFace('k_raise', 99999)
    await wait(750)
    setFace('k_slam', 99999); Sfx('slam')
    const v = $('#video'); v.classList.add('slam')
    document.body.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-12px,10px)' }, { transform: 'translate(10px,-8px)' }, { transform: 'translate(-6px,4px)' }, { transform: 'translate(0,0)' }], { duration: 380 })
    const b = $('#bell'); b.src = src('dumbbell'); b.classList.remove('roll'); void b.offsetWidth; b.classList.add('roll')
    await wait(650); v.classList.add('fall')
    await wait(1300); $('#ended').hidden = false
    await wait(1100); showEnd()
  }
  const wait = ms => new Promise(r => setTimeout(r, ms * (window.__kmFast ? 0.05 : 1)))

  // ---- 結果 ----
  function best(t) { let b = 0; try { b = +localStorage.getItem('km_best') || 0 } catch (e) {} if (t > b) { try { localStorage.setItem('km_best', String(t)) } catch (e) {} return { b: t, nw: b > 0 } } return { b, nw: false } }
  let lastBest = null
  function showEnd(again) {
    cancelAnimationFrame(raf)
    const u = U(), r = KM.rank(st)
    if (!again) lastBest = best(Math.floor(st.t))
    $('#vPlay').hidden = true; $('#vEnd').hidden = false; $('#bLang').hidden = false
    $('#eBg').src = src('bg'); $('#eMk').src = src('k_slam')
    $('#rTitle').textContent = L === 'ja' ? r.ja : r.en
    $('#rSec').textContent = fmt(st.t)
    $('#rBest').textContent = u.best + ' ' + fmt(lastBest.b)
    $('#rStats').textContent = u.stats.replace('{d}', st.stats.del).replace('{m}', st.stats.miss).replace('{w}', st.stats.wrong)
    if (st.last) { $('#rLast').hidden = false; $('#rLastL').textContent = u.last; $('#rLastT').textContent = st.last.txt } else $('#rLast').hidden = true
    if (!again) { Sfx(lastBest.nw ? 'best' : 'end'); window.TM && TM.end(Math.floor(st.t), st.t >= 60) }
  }
  $('#bPost').onclick = () => {
    const r = KM.rank(st), t = U().share.replace('{t}', fmt(st.t)).replace('{r}', L === 'ja' ? r.ja : r.en)
    window.TM && TM.share('x')
    window.open('https://x.com/intent/post?text=' + encodeURIComponent(t) + '&url=' + encodeURIComponent('https://tom3games.com/play/kinniku-moderator/'), '_blank', 'noopener')
  }

  // ---- 始める ----
  function start() {
    Sfx('tap'); bgmOn(true)
    st = KM.newGame(Number(Q.get('seed')) || (Date.now() % 1e9))
    ending = false; hinted = false; acc = 0; rows.clear()
    for (const el of [...document.querySelectorAll('#chat .c')]) el.remove()
    $('#vTitle').hidden = true; $('#vEnd').hidden = true; $('#vPlay').hidden = false; $('#bLang').hidden = true
    $('#ended').hidden = true; $('#video').classList.remove('slam', 'fall'); $('#bell').classList.remove('roll'); $('#cap').hidden = true
    $('#vBg').src = src('bg'); setFace('k_talk')
    // 新しい9件まで（画面の大きさで難しさが変わらないように）。小さい画面で上にはみ出した物は prune で消える
    window.TM && TM.start()
    last = performance.now(); raf = requestAnimationFrame(frame)
  }
  $('#bStart').onclick = start; $('#bAgain').onclick = start
  $('#bHow').onclick = () => { $('#how').hidden = false }; $('#howBtn').onclick = () => { $('#how').hidden = true }

  // スタート画面の人物は、題名の字の下からボタンの上までの空きに収める（広告が後から入ってボタンが上がっても）
  function placeTitle() {
    requestAnimationFrame(() => {
      if ($('#vTitle').hidden) return
      let top = 0; for (const e of document.querySelectorAll('.tTop h1 span,.tTop h1 em')) { const rg = document.createRange(); rg.selectNodeContents(e); for (const q of rg.getClientRects()) top = Math.max(top, q.bottom) }
      const tb = $('.tBottom').getBoundingClientRect(), im = $('#tMuki'), h = Math.max(100, Math.min(640, tb.top - top - 2)), b = Math.round(innerHeight - tb.top + 2)
      if (im.dataset.k !== h + ',' + b) { im.dataset.k = h + ',' + b; im.style.height = h + 'px'; im.style.bottom = b + 'px' }
    })
  }
  new MutationObserver(placeTitle).observe($('#vTitle'), { childList: true, subtree: true }); window.addEventListener('resize', placeTitle); setInterval(placeTitle, 500)

  // ---- 検査用の窓口 ----
  window.km = {
    get st() { return st }, KM, D, fast(on) { window.__kmFast = !!on },
    rowXY(id) { const el = rows.get(id); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, top: r.top, bottom: r.bottom } },
    step(sec) { for (let i = 0; i < sec * 60 && !st.over; i++) KM.tick(st, 1 / 60) },
  }

  // ---- 読み込み ----
  applyLang(); muteIco()
  let done = 0
  const bar = () => { $('#loadBar i').style.width = Math.round(done / FIRST.length * 100) + '%' }
  const hide = () => { const l = $('#loading'); if (!l || l.dataset.off) return; l.dataset.off = 1; l.style.opacity = 0; setTimeout(() => { l.style.display = 'none' }, 360) }
  setTimeout(hide, 12000)
  Promise.all(FIRST.map(n => loadImg(n).then(() => { done++; bar() }))).then(() => {
    $('#tBg').src = src('bg'); $('#tMuki').src = src('k_talk')
    hide(); window.__kmReady = true
    Promise.all(LATER.map(loadImg)).then(() => { window.__kmAll = true })
  })
})()
