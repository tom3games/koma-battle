// 最初の3分の検査（2026-12-09 v=67）: 保存なしの初めての人で「はじめる」→ 1つずつやらせて次へ → ブロンズ級1戦目
// node tuttest.mjs [url] [WxH] [touch] [mode]   mode = play（人の手の速さで操作）| idle（何もしない→「次へ」で進む）| skip
import { open, wait, send } from './lib.mjs'
const url = process.argv[2] || 'http://localhost:5393/'
const [W, H] = (process.argv[3] || '1280x720').split('x').map(Number)
const mobile = process.argv[4] === 'touch'
const mode = process.argv[5] || 'play'
const tag = `${W}x${H}${mobile ? 't' : ''}_${mode}`
const { b, p, errs } = await open(url, { w: W, h: H, mobile, keepMode: true, tut: true })
const NG = []; const ok = (c, m) => { console.log((c ? 'OK ' : 'NG ') + m); if (!c) NG.push(m) }
const shot = n => p.screenshot({ path: `shots/tut_${tag}_${n}.png` })
const click = async sel => { if (mobile) await p.tap(sel); else await p.click(sel) }
const st = () => p.evaluate(() => window.KB.state)
const step = () => p.evaluate(() => KB.tut() && KB.tut().id)
const human = () => wait(500 + Math.random() * 500)   // 下手な人の反応の遅れ 0.5〜1秒
const waitStep = async (id, ms = 6000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await step() === id) return true; await wait(150) } return false }
const coach = () => p.evaluate(() => { const c = document.getElementById('coach'); const r = c.getBoundingClientRect(); return { vis: !c.hidden, main: document.getElementById('coMain').textContent, sub: document.getElementById('coSub').textContent, stuck: c.classList.contains('stuck'), fin: c.classList.contains('fin'), r: [r.left, r.top, r.right, r.bottom].map(Math.round), pracHidden: document.getElementById('prac').hidden } })
await wait(500)
await click('#btnPlay')
await p.waitForFunction(() => KB.state && KB.state.ph === 'fight' && KB.screen === 'hud', null, { timeout: 40000 })
await wait(400)
let c = await coach()
ok(c.vis && (await step()) === 'move', `はじめる→練習の1段目「${c.main}」`)
ok(c.pracHidden, '練習場の道具の欄は出さない')
ok(c.r[0] >= 0 && c.r[2] <= W && c.r[1] >= 0 && c.r[3] <= H * 0.4, `案内が画面の上に収まる ${c.r}`)
ok(mobile ? /左/.test(c.main) : /WASD/.test(c.main), 'PC とスマホで言い方が違う')
await shot('1_move')
const n = await p.evaluate(() => KB.tut().n)
ok(n === (mobile ? 4 : 5), `段の数 ${n}`)
if (mode === 'skip') {
  await click('#coSkip'); await wait(300); c = await coach(); ok(c.fin, '飛ばす→準備できた')
} else if (mode === 'idle') {
  // 何もしない: 25秒で「次へ」が目立つ。押すと進む。どの段でも詰まらない
  for (let i = 0; i < n; i++) {
    const id = await step()
    await wait(26000); c = await coach()
    ok(c.stuck && /次へ|Next/.test(await p.textContent('#coSkip')), `${id}: 何もしないと25秒で「次へ」`)
    if (i === 0) await shot('2_stuck')
    await click('#coSkip'); await wait(1000)
  }
  c = await coach(); ok(c.fin, '全段を「次へ」で抜けて 準備できた')
} else {
  // 人の手で: 動く
  await human()
  if (mobile) {
    const z = await p.evaluate(() => { const r = document.getElementById('stickZone').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })
    await p.evaluate(({ x, y }) => { const e = document.getElementById('stickZone'); const o = { pointerId: 7, clientX: x, clientY: y, bubbles: true, isPrimary: true, pointerType: 'touch' }; e.dispatchEvent(new PointerEvent('pointerdown', o)); e.dispatchEvent(new PointerEvent('pointermove', { ...o, clientY: y - 60 })) }, z)
    await wait(1800)
    await p.evaluate(({ x, y }) => { const e = document.getElementById('stickZone'); e.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, clientX: x, clientY: y - 60, bubbles: true, pointerType: 'touch' })) }, z)
  } else { await p.keyboard.down('w'); await wait(1800); await p.keyboard.up('w') }
  ok(await waitStep('dash'), '動いたら次（ダッシュ）へ')
  await shot('2_dash')
  // ダッシュ: 的の手前へ寄せて（人が寄ったつもり）、本物の入力でダッシュ
  for (let r = 0; r < 6 && (await step()) === 'dash'; r++) {
    await human()
    const d = await st(); await send(p, `tp|${(d.k[1].wx - 4).toFixed(2)},${(d.k[1].gh + 0.1).toFixed(2)},${d.k[1].wz.toFixed(2)},0,0,0,0`); await wait(500)
    if (mobile) await p.evaluate(() => { const e = document.getElementById('flickZone'), r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, o = { pointerId: 9, clientX: x, clientY: y, bubbles: true, pointerType: 'touch' }; e.dispatchEvent(new PointerEvent('pointerdown', o)); e.dispatchEvent(new PointerEvent('pointerup', o)) })
    else { const d2 = await st(); await send(p, `dashat|0,${d2.k[1].wx},${d2.k[1].wz}`) }
    await wait(1300)
  }
  if (!mobile) {
    ok(await waitStep('air'), 'ダッシュで当てたら次（空中）へ'); await wait(2600)
    { const d = await st(); ok(Math.hypot(d.k[1].wx, d.k[1].wz) < 3, `空中の段は的を真ん中へ (${d.k[1].wx.toFixed(1)},${d.k[1].wz.toFixed(1)})`) }
    for (let r = 0; r < 6 && (await step()) === 'air'; r++) {
      await human()
      const d = await st(); await send(p, `tp|${(d.k[1].wx - 4.5).toFixed(2)},${(d.k[1].gh + 1).toFixed(2)},${d.k[1].wz.toFixed(2)},0,0,0,0`); await wait(1200)
      await p.keyboard.press('Space'); await wait(300)
      const d2 = await st(); await send(p, `dashat|0,${d2.k[1].wx},${d2.k[1].wz}`); await wait(1500)
    }
  }
  ok(await waitStep('sp'), '次（必殺）へ')
  await shot('3_sp')
  await human()
  for (let r = 0; r < 4 && (await step()) === 'sp'; r++) {
    if (mobile) await p.evaluate(() => { const e = document.getElementById('tSpBtn'); const o = { pointerId: 11, bubbles: true, pointerType: 'touch' }; e.dispatchEvent(new PointerEvent('pointerdown', o)); e.dispatchEvent(new PointerEvent('pointerup', o)) })
    else { await p.mouse.move(W / 2, H / 2); await p.mouse.down({ button: 'right' }); await wait(120); await p.mouse.up({ button: 'right' }) }
    await wait(1500)
  }
  ok(await waitStep('out'), '必殺を撃ったら次（押し出す）へ')
  // 置いた後は前の段の必殺の残りで流れる事がある。置かれた瞬間を拾う
  { let d = await st(); for (let i = 0; i < 40 && !(Math.hypot(d.k[1].wx - 20.5, d.k[1].wz) < 3); i++) { await wait(100); d = await st() } ok(Math.hypot(d.k[1].wx - 20.5, d.k[1].wz) < 3, `的は縁の近くに置かれる (${d.k[1].wx.toFixed(1)},${d.k[1].wz.toFixed(1)})`) }
  await shot('4_out')
  // 押し出す: 的の内側から外へ向けて何度かダッシュ（スマホのダッシュは約4.5m 届く。人は寄ってから押す）
  const G = process.env.KB_GL === 'metal' ? 1.9 : mobile ? 3.5 : 6   // 実速では坂上りのダッシュは約2.6m。6m 手前からでは届かない（2026-12-11）
  for (let r = 0; r < 10 && (await step()) === 'out'; r++) {
    await human()
    const d = await st(); if (!d.k[1].a) { await wait(500); continue }
    const R = Math.hypot(d.k[1].wx, d.k[1].wz), ux = d.k[1].wx / R, uz = d.k[1].wz / R
    await send(p, `tp|${(d.k[1].wx - ux * G).toFixed(2)},${(d.k[1].gh + 0.3).toFixed(2)},${(d.k[1].wz - uz * G).toFixed(2)},0,0,0,0`); await wait(700)
    const d2 = await st(); await send(p, `dashat|0,${d2.k[1].wx},${d2.k[1].wz}`); await wait(2500)
    { const q = await st(); console.log('  out try', r, q.k[1].wx.toFixed(1), q.k[1].wz.toFixed(1), q.k[1].a, 'me', q.k[0].wx.toFixed(1), q.k[0].a) }
  }
  await wait(1000); c = await coach(); ok(c.fin, `押し出したら 準備できた（${c.main}）`)
}
await shot('5_fin')
ok(/ブロンズ|Bronze/.test(await p.textContent('#coGo')), 'ボタンは ブロンズ級 1戦目へ')
ok(await p.evaluate(() => localStorage.getItem('koma-tut') === '1'), '済みの印を保存')
await click('#coGo')
await p.waitForFunction(() => KB.state && KB.state.ph === 'fight' && KB.match, null, { timeout: 20000 })
await wait(500)
{ const m = await p.evaluate(() => ({ match: KB.match, n: KB.state.k.length, prac: document.body.classList.contains('practice'), coach: document.getElementById('coach').hidden, keys: !document.getElementById('keys').hidden, brace: getComputedStyle(document.getElementById('tBrace')).display })) 
  ok(m.match && m.match.t === 0 && m.match.step === 0 && !m.prac && m.coach, `ブロンズ級1戦目が始まった ${JSON.stringify(m.match)} 体=${m.n}`)
  ok(mobile ? m.brace === 'none' : m.keys, mobile ? '踏ん張りボタンはまだ出さない' : '試合の始めに 3つ＋必殺 の帯')
}
await shot('6_bronze1')
// 何もしないで負ける → ブロンズでは傷まない・コイン
// 何もしない自分が長く残る試合もある（150秒で打ち切り。その時は傷みの検査を飛ばす）
await p.waitForFunction(() => KB.screen === 'result', null, { timeout: 150000 }).catch(() => {})
const r = await p.evaluate(() => ({ scr: KB.screen, win: KB.result && KB.result.win, t: KB.result && KB.result.time, dmg: (JSON.parse(localStorage.getItem('koma-prof')) || {}).dmg, dmgShown: !document.getElementById('rsDmg').hidden, coin: (JSON.parse(localStorage.getItem('koma-prof')) || {}).coin }))
console.log('result', JSON.stringify(r))
if (r.scr === 'result' && !r.win) ok(!r.dmg && !r.dmgShown, `ブロンズで負けても傷まない（${Math.round(r.t)}秒で負け・コイン ${r.coin}）`)
await shot('7_result')
// 2回目の起動では練習に入らない
await p.reload(); await p.waitForFunction(() => window.__kbReady === true, null, { timeout: 120000 }); await wait(400)
await click('#btnPlay'); await wait(800)
ok(await p.evaluate(() => KB.screen === 'hub'), '2回目の「はじめる」はホームへ')
ok(errs.length === 0, `エラー ${errs.length} ${errs.slice(0, 3).join(' | ')}`)
console.log(NG.length ? `NG ${NG.length}` : 'ALL OK')
await b.close()
