// ゲームパッドだけで全部の画面を回り、1試合を決着まで遊ぶ。疑似パッドを navigator.getGamepads に差し込む。使い方: node padtest.mjs [url]
import { open, wait, state, send } from './lib.mjs'
const url = process.argv[2] || 'http://localhost:5393/'
const SH = process.env.SHOTS || 'shots'
let ng = 0; const ok = (c, n, x = '') => { console.log(c ? 'OK ' : 'NG ', n, x); if (!c) ng++ }
const inject = p => p.evaluate(() => {
  const btn = () => Array.from({ length: 17 }, () => ({ pressed: false, value: 0, touched: false }))
  const gp = window.__gp = { id: 'Xbox 360 Controller (XInput STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: btn(), timestamp: 0 }
  navigator.getGamepads = () => [gp, null, null, null]
  document.hasFocus = () => true
  window.__snd = {}
  const i = window.unityInstance, o = i.SendMessage.bind(i); i.SendMessage = (a, b, c) => { const k = String(c).split('|')[0]; window.__snd[k] = (window.__snd[k] || 0) + 1; window.__last = window.__last || {}; window.__last[k] = c; return o(a, b, c) }
})
const bset = (p, i, v) => p.evaluate(([i, v]) => { const b = window.__gp.buttons[i]; b.pressed = !!v; b.value = v ? 1 : 0 }, [i, v])
const frames = p => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))
const hold = async (p, i, ms = 120) => { await bset(p, i, 1); await wait(ms); await frames(p); await bset(p, i, 0); await frames(p); await wait(260) }
const ax = (p, a) => p.evaluate(a => { for (let i = 0; i < 4; i++) window.__gp.axes[i] = a[i] || 0 }, a)
const foc = p => p.evaluate(() => { const r = document.querySelector('#padRing'); if (!r || r.hidden) return null; const b = r.getBoundingClientRect(); const e = document.elementsFromPoint(b.left + b.width / 2, b.top + b.height / 2).find(x => x.matches('button,input,li') || x.closest('button')); const t = e && (e.closest('button') || e); return t ? (t.id || t.dataset.pg || t.dataset.d || t.className || t.tagName) : '?' })
const last = (p, k) => p.evaluate(k => (window.__last || {})[k], k), cnt = (p, k) => p.evaluate(k => window.__snd[k] || 0, k)
const scr = p => p.evaluate(() => [window.KB.screen, window.KB.page])
const A = 0, B = 1, X = 2, Y = 3, LB = 4, RB = 5, LT = 6, RT = 7, BACK = 8, START = 9, R3 = 11, UP = 12, DN = 13, LF = 14, RG = 15

for (const [w, h, q] of [[1280, 720, ''], [1280, 800, '?lang=en']]) {
  console.log('---', w, h, q)
  const { b, p, errs } = await open(url + q, { w, h })
  await inject(p); await wait(300)
  ok(await p.evaluate(() => !document.body.classList.contains('pad')), '触る前はマウスの表示')
  await hold(p, DN); ok(await p.evaluate(() => document.body.classList.contains('pad')), '触るとパッドの表示')
  await p.screenshot({ path: `${SH}/pad_1title${q ? 'en' : ''}.png` })
  await hold(p, UP); await hold(p, LF); await hold(p, A); await wait(500)
  let s = await scr(p); ok(s[0] === 'hub', 'A ではじめる→ホーム', s + ' ' + await foc(p))
  // 全ページで、押せる物ぜんぶに方向ボタンだけで届くか
  for (const pg of process.env.REACH === '0' ? [] : ['home', 'gear', 'grow', 'rec', 'set', 'face']) {
    if (pg === 'face') await p.evaluate(() => window.KB.ui.go('face')); else for (let i = 0; i < 6 && (await scr(p))[1] !== pg; i++) await hold(p, RB)
    await wait(350)
    const r = await p.evaluate(async () => {
      const W = ms => new Promise(r => setTimeout(r, ms)), gp = window.__gp, ring = document.querySelector('#padRing')
      const roots = ['.pg.on', '#hdr', '#nav'], all = roots.flatMap(x => [...document.querySelector(x).querySelectorAll('button,input')]).filter(e => !e.disabled && e.getBoundingClientRect().width > 4)
      const at = () => { const r = ring.getBoundingClientRect(); let best = null, d = 1e9; for (const e of all) { const q = e.getBoundingClientRect(), z = Math.abs(q.left - 5 - r.left) + Math.abs(q.top - 5 - r.top) + Math.abs(q.width + 10 - r.width) + Math.abs(q.height + 10 - r.height); if (z < d) { d = z; best = e } } return d < 8 ? best : null }
      const seen = new Set(), tried = new Map(), ds = [12, 13, 14, 15]
      for (let n = 0; n < (window.__padN || 1600) && seen.size < all.length; n++) {
        const c = at(); if (c) seen.add(c)
        const t = tried.get(c) || {}; tried.set(c, t)
        const i = c && c.type === 'range' ? ((t[13] || 0) <= (t[12] || 0) ? 13 : 12) : ds.slice().sort((a, b) => (t[a] || 0) - (t[b] || 0) || Math.random() - .5)[0]
        t[i] = (t[i] || 0) + 1
        const F = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
        gp.buttons[i].pressed = true; await F(); gp.buttons[i].pressed = false; await F()
      }
      return { all: all.length, seen: seen.size, miss: all.filter(e => !seen.has(e)).map(e => e.id || e.className + ':' + e.textContent.trim().slice(0, 10)) }
    })
    ok(r.seen === r.all, `${pg}: 全部に届く`, `${r.seen}/${r.all} ${r.miss.slice(0, 6).join(' | ')}`)
    await p.evaluate(p2 => window.KB.ui.page() !== p2 && window.KB.ui.go(p2), pg)
    await wait(200); await p.screenshot({ path: `${SH}/pad_2${pg}${q ? 'en' : ''}.png` })
  }
  await p.evaluate(() => window.KB.ui.go('face')); await wait(300); await hold(p, B); ok((await scr(p))[1] === 'set', 'B で 顔→設定'); await hold(p, B); ok((await scr(p))[1] === 'home', 'B で ホームへ')
  // 装備の切り替え
  await hold(p, RB); await wait(200); const k0 = await p.evaluate(() => JSON.stringify(window.KB.pick)); await hold(p, A); ok(k0 !== await p.evaluate(() => JSON.stringify(window.KB.pick)), '装備: A で切り替わる'); await hold(p, LB)
  // 試合
  await wait(300); ok(await foc(p) === 'btnFight', 'ホームに入ると出撃が選ばれている', await foc(p))
  await hold(p, A); await wait(600); ok((await scr(p))[0] === 'hud', '出撃')
  await p.waitForFunction(() => window.KB.state && window.KB.state.ph === 'fight', null, { timeout: 60000 }); await send(p, 'cpuoff|1')
  const me = async () => (await state(p)).k.find(k => k.i === 0)
  await ax(p, [0, -1, 0, 0]); await wait(700); ok(/^move\|0\.00,1\.00/.test(await last(p, 'move')), '左スティック', await last(p, 'move'))
  await ax(p, [0, 0, 0, 0]); await wait(400); await frames(p); ok((await last(p, 'move')) === 'move|0,0' || /move\|-?0\.00,-?0\.00/.test(await last(p, 'move')), '離すと止まる', await last(p, 'move'))
  const y0 = (await me()).yaw; await ax(p, [0, 0, 1, 0]); await wait(700); await ax(p, [0, 0, 0, 0]); const y1 = (await me()).yaw; ok(Math.abs(y1 - y0) > 0.4, '右スティックで視点', `${y0}→${y1}`)
  await hold(p, A); await wait(150); ok((await cnt(p, 'jump')) === 1, 'A ジャンプ')
  const dashes = () => p.evaluate(() => window.KB.events.filter(e => e.k === 'dash' && e.i === 0).length); const d0 = await dashes(); await wait(900); await hold(p, X); await wait(400); ok((await cnt(p, 'dash')) === 1, 'X ダッシュ', `${d0}→${await dashes()}`)
  await bset(p, B, 1); await wait(400); ok((await me()).br === 1, 'B 踏ん張り'); await bset(p, B, 0); await wait(250); ok((await me()).br !== 1, 'B を離すと解ける')
  await send(p, 'evog|100'); await wait(300); const sp0 = await p.evaluate(() => window.KB.events.filter(e => e.k === 'special' && e.i === 0).length); await hold(p, Y); await wait(900); ok(await p.evaluate(() => window.KB.events.filter(e => e.k === 'special' && e.i === 0).length) > sp0, 'Y 必殺')
  await hold(p, LB); await hold(p, RB); await hold(p, R3); ok(await cnt(p, 'super') === 1 && await cnt(p, 'lean') === 1 && await cnt(p, 'aimc') === 1, 'LB/RB/R3')
  await bset(p, LT, 1); await wait(150); await frames(p); ok(await last(p, 'sprint') === 'sprint|1', 'LT 走る'); await bset(p, LT, 0); await wait(150); await frames(p); ok(await last(p, 'sprint') === 'sprint|0', 'LT を離す')
  ok(/Y/.test(await p.evaluate(() => document.getElementById('spTxt').textContent)), 'HUD の文言', await p.evaluate(() => document.getElementById('spTxt').textContent))
  await p.screenshot({ path: `${SH}/pad_3fight${q ? 'en' : ''}.png` })
  await hold(p, START); await wait(300); const t1 = (await state(p)).tm; await wait(1200); const t2 = (await state(p)).tm
  ok((await state(p)).pz === 1 && Math.abs(t2 - t1) < 0.1, 'Menu で一時停止', `${t1} ${t2}`); await p.screenshot({ path: `${SH}/pad_4pause${q ? 'en' : ''}.png` })
  await hold(p, X); ok((await cnt(p, 'dash')) === 1, '停止中はダッシュしない')
  await hold(p, B); await wait(300); ok((await state(p)).pz === 0, 'B で再開'); const j = await cnt(p, 'jump'); ok(j === 1, '再開の押しで跳ばない')
  // 抜けた時
  await p.evaluate(() => window.dispatchEvent(Object.assign(new Event('gamepaddisconnected'), { gamepad: { index: 0, id: 'x', mapping: 'standard', connected: false, timestamp: 0, axes: [0,0,0,0], buttons: [] } }))); await wait(400); ok((await state(p)).pz === 1, 'パッドが抜けたら止まる')
  await hold(p, RG); await hold(p, A); await wait(900); ok((await scr(p))[0] === 'hub', '止めて ホームへ', await scr(p)); await wait(2500); ok((await scr(p))[0] === 'hub' && (await state(p)).pz === 0, 'ホームのまま・止まったままでない')
  await wait(300); await p.evaluate(() => window.KB.ui.go('home')); await wait(300)
  // 決着まで（パッドのボット）
  await send(p, 'cpuoff|0'); await hold(p, A); await wait(500); await p.waitForFunction(() => window.KB.state.ph === 'fight', null, { timeout: 60000 }); await send(p, 'timescale|2')
  const T0 = Date.now(); while (Date.now() - T0 < 150000) { if (await p.evaluate(() => window.KB.screen === 'result')) break; const st = await state(p); if (st.sw === 1) { await hold(p, LB); await hold(p, A); await wait(800); continue } await ax(p, [Math.random() * 2 - 1, Math.random() * 2 - 1, 0, 0]); await hold(p, [X, A, Y, RT][Math.random() * 4 | 0]) }
  await ax(p, [0, 0, 0, 0]); ok((await scr(p))[0] === 'result', '決着→結果'); await wait(1600); ok(await foc(p) === 'btnAgain', '結果で もう一回 が選ばれている', await foc(p)); await p.screenshot({ path: `${SH}/pad_5result${q ? 'en' : ''}.png` })
  await hold(p, B); await wait(500); ok((await scr(p))[0] === 'hub', '結果 B→ホーム')
  await p.keyboard.press('KeyK'); await wait(300); ok(await p.evaluate(() => !document.body.classList.contains('pad') && document.getElementById('padRing').hidden), 'キーボードに触るとパッド表示が消える')
  ok(/クリック|click/i.test(await p.evaluate(() => document.getElementById('how').textContent)), '文言もマウスに戻る')
  ok(errs.length === 0, 'エラー0', errs.join(' / ')); await b.close()
}
// 最初の3分と練習場をパッドで
{ const { b, p, errs } = await open(url, { tut: true, keepMode: true }); await inject(p); await hold(p, DN); await hold(p, UP); await hold(p, A)
  await p.waitForFunction(() => window.KB.tut() && window.KB.state && window.KB.state.ph === 'fight', null, { timeout: 60000 }); await wait(400)
  ok(/左スティック/.test(await p.evaluate(() => document.getElementById('coMain').textContent)), '最初の3分: 文言がパッド'); await p.screenshot({ path: `${SH}/pad_6tut.png` })
  await ax(p, [0.7, -0.7, 0, 0]); await p.waitForFunction(() => window.KB.tut().i >= 1, null, { timeout: 30000 }).catch(() => {}); ok((await p.evaluate(() => window.KB.tut().i)) >= 1, '最初の3分: 動くで次へ'); await ax(p, [0, 0, 0, 0])
  for (let i = 0; i < 40 && (await p.evaluate(() => window.KB.tut().i)) < 2; i++) { await hold(p, X); await wait(900) } ok((await p.evaluate(() => window.KB.tut().i)) >= 2, '最初の3分: ダッシュで次へ')
  await hold(p, BACK); await wait(700); ok(await p.evaluate(() => document.getElementById('coach').classList.contains('fin')), 'View で飛ばす'); await wait(500); await hold(p, A); await p.waitForFunction(() => !window.KB.tut(), null, { timeout: 20000 }).catch(() => {}); await wait(600); ok((await scr(p))[0] === 'hud' && !(await p.evaluate(() => window.KB.tut())), 'A でブロンズ1戦目へ')
  await hold(p, START); await hold(p, RG); await hold(p, A); await wait(600); await hold(p, B); await wait(500); ok((await scr(p))[0] === 'title', 'ホームで B→タイトル', await scr(p))
  await hold(p, DN); await hold(p, RG); await hold(p, A); await wait(1500); ok(await p.evaluate(() => window.KB.ui.practice()), '練習場に入る'); await p.waitForFunction(() => window.KB.state.ph === 'fight', null, { timeout: 30000 })
  await hold(p, BACK); await wait(300); ok(await foc(p) === 'prReset', '練習: View で設定の操作', await foc(p)); await p.screenshot({ path: `${SH}/pad_7prac.png` }); await hold(p, B); ok(await foc(p) === null, '練習: B で戻る')
  ok(errs.length === 0, 'エラー0', errs.join(' / ')); await b.close() }
console.log(ng ? `NG ${ng}` : 'ALL OK'); process.exit(ng ? 1 : 0)
