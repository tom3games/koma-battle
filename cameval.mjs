// 画面の縦横比ごとに、ステージの縁の32点が画面に入るかを数える（2026-12-10）。node cameval.mjs [url]
import { open, wait } from './lib.mjs'
const url = process.argv[2] || 'http://localhost:5395/?lv=10'
const sizes = process.env.SIZES ? process.env.SIZES.split(' ').map(x => x.split('x').map(Number)) : [[1280, 720], [390, 844], [360, 640], [844, 390]]
const names = ['すり鉢', 'キングズヒル', 'ターンテーブル', 'メビウス']
import { begin } from './sp2lib.mjs'
for (const [w, h] of sizes) for (let st = 0; st < 4; st++) {
  const o = await begin(url.replace(/\?.*/, ''), { sp: 0, stage: st, n: 1, w, h, mobile: w < 900 })
  const p = o.p
  await p.evaluate(() => { window.__pj = null; const f = KB.onUnity; KB.onUnity = s => { f(s); if (s.includes('"k":"proj"')) window.__pj = JSON.parse(s) } })
  if (process.env.PORT) await p.evaluate(v => KB.send('portrait|' + v), process.env.PORT)
  for (const pos of ['center', 'edge']) {
    const r = pos === "center" ? 2 : (st === 3 ? 18 : 22.5) - 4
    await o.place(0, r, 0, 0, 0, 3)
    for (let i = 0; i < 7; i++) { await wait(500); await o.place(0, r, 0, 0, 0, 3) }
    await p.evaluate(() => { window.__pj = null; KB.send('proj|1') })
    await p.waitForFunction(() => window.__pj, null, { timeout: 5000 })
    const pj = await p.evaluate(() => window.__pj)
    const inV = pj.v.map(([x, y, f]) => f && x > 0.02 && x < 0.98 && y > 0.02 && y < 0.98)
    const n = inV.filter(Boolean).length
    const row = { 画面: `${w}x${h}`, ステージ: names[st], 位置: pos, 縁32点中: n, 左90: inV[8], 反対側: inV[16], 右270: inV[24], 自分側: inV[0] }
    console.log(JSON.stringify(row))
    if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/${w}x${h}_${st}_${pos}.png` })
  }
  console.log('errs', JSON.stringify(o.errs)); await o.b.close()
}
