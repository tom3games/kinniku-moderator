// 音の割り当て（全部録音素材。出所は CREDITS.md）
(() => {
  const KEY = 'km_mute'
  try { Snd.muted = localStorage.getItem(KEY) === '1' } catch (e) {}
  const setM = Snd.setMute
  Snd.setMute = function (m) { setM.call(this, m); try { localStorage.setItem(KEY, m ? '1' : '0') } catch (e) {} }
  Snd.def({
    tick: ['snd/tick1.mp3', 'snd/tick2.mp3'], del: ['snd/del1.mp3', 'snd/del2.mp3', 'snd/del3.mp3'], clang: ['snd/clang1.mp3', 'snd/clang2.mp3'],
    crack: 'snd/crack.mp3', drop: 'snd/drop.mp3', hit: 'snd/hit.mp3', grunt: ['snd/gr_01.mp3', 'snd/gr_02.mp3', 'snd/gr_03.mp3', 'snd/gr_04.mp3'],
    end: 'snd/end.mp3', good: 'snd/good.mp3', best: 'snd/best.mp3', pop: 'snd/pop.mp3',
  })
  const CUE = {
    new: [['tick', { vol: 0.18 }]], del: [['del', { vol: 0.7 }]], look: [['pop', { vol: 0.45, rate: 1.1 }]],
    hit: [['hit', { vol: 0.8 }], ['grunt', { vol: 0.7, delay: 0.05, rate: 0.85 }]], happy: [['good', { vol: 0.35 }]], wrong: [['hit', { vol: 0.5, rate: 1.3 }]],
    set: [['grunt', { vol: 0.55 }], ['clang', { vol: 0.5, delay: 0.5 }]],
    raise: [['grunt', { vol: 1, rate: 0.7 }]],
    slam: [['hit', { vol: 1, rate: 0.55 }], ['drop', { vol: 1, rate: 0.8 }], ['clang', { vol: 0.9, rate: 0.7, delay: 0.05 }], ['drop', { vol: 0.6, delay: 0.5 }]],
    rep: [['grunt', { vol: 0.35, rate: 1.05 }]],
    end: [['end', { vol: 0.8 }]], best: [['best', { vol: 0.8 }]], tap: [['tick', { vol: 0.5, jitter: 0 }]],
  }
  window.Sfx = function (n) { Snd.played[n] = (Snd.played[n] || 0) + 1; for (const [k, o] of CUE[n] || []) Snd.play(k, o) }
  // 配信の BGM（配信者が流している曲）
  window.bgmOn = function (on) { Snd.init(); Snd.loop('bgm', on ? 'snd/bgm.mp3' : null, 0.22, 0.6) }
})()
