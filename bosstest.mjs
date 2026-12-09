// ボスの人外の技の検査（2026-12-10）。node bosstest.mjs [url] [階級 0-4]
// ボスの技を1つずつ強制で出し、溜めの長さ・速さ・高さ・軌跡を数字で出す。人の最高（ダッシュ19・ジャンプ高さ約1m）と比べる
import { open, wait } from './lib.mjs'
const url = process.argv[2] || 'http://localhost:5394/?lv=10', TIER = +(process.argv[3] ?? 4)
const { b, p, errs } = await open(url, { w: 480, h: 270 })
await p.click('#btnPlay'); await wait(200)
await p.evaluate(({ t, st }) => {  window.__stage = st;
  const mt = KB_T.tierMatch(t, 2); KB.result = null; KB.events.length = 0
  KB.send('cpuclear'); KB.send('stage|' + mt.st); KB.send('cpureact|' + mt.r); KB.send('stage|' + (window.__stage ?? mt.st)); KB.send('cpuspin|' + mt.s)
  KB.send(`cpuset|1,${mt.boss.p.join(',')},${mt.boss.s}`)
  KB.send('pmod|1,1,1,1'); KB.send('practice|0,0'); KB.send(`start|0,0,0,${mt.c},0,0,-1`)
  window.__log = []; const o = KB.onUnity; KB.onUnity = s => { o(s); if (s.startsWith('{"t":"s"')) { const m = JSON.parse(s); const k = m.k[1], pl = m.k[0]; if (k && k.bm) window.__log.push([k.bm[6] * 1000, k.bm[1], k.vx, k.vz, k.vy, k.h - k.gh, k.wx, k.wz, pl.wx, pl.wz, k.a, pl.a]) } }
}, { t: TIER, st: process.env.STAGE === undefined ? undefined : +process.env.STAGE })
await p.waitForFunction(() => window.KB.state && window.KB.state.ph === 'fight', null, { timeout: 60000 }); await p.evaluate(() => KB.send('timescale|0.5'))
const names = ['急降下', 'ジグザグ', '体当たり']
const STAGE = process.env.STAGE
for (let rep = 0; rep < 2; rep++) for (let m = 0; m < 3; m++) {
  await p.evaluate(() => KB.send('spin|1,0'))
  await p.waitForFunction(() => { const l = window.__log; return l.length > 3 && l.slice(-5).every(r => r[1] === 0 && Math.hypot(r[2], r[3]) < 5) }, null, { timeout: 40000 }).catch(() => {})
  await p.evaluate(() => { window.__log.length = 0 })
  await p.evaluate(m => KB.send('bossmove|1,' + m), m)
  await p.waitForFunction(() => { const l = window.__log; const a = l.findIndex(r => r[1] > 0); return a >= 0 && l.slice(a).some(r => r[1] === 0) }, null, { timeout: 40000 }).catch(() => {})
  let log = await p.evaluate(() => window.__log)
  const a = log.findIndex(r => r[1] > 0)
  if (a < 0) { console.log(names[m], '出なかった'); continue }
  let e = log.findIndex((r, i) => i > a && r[1] === 0); if (e < 0) e = log.length
  const seg = log.slice(a, e + 2)
  let tele = 0, act = -1, maxSp = 0, maxH = 0, minVy = 0, heads = [], last = null
  for (const r of seg) {
    const sp = Math.hypot(r[2], r[3])
    if (r[1] >= 2 || (m === 1 && r[1] === 4)) { if (act < 0) { act = r[0]; tele = (r[0] - seg[0][0]) / 1000 } }
    if (act >= 0) { maxSp = Math.max(maxSp, sp); maxH = Math.max(maxH, r[5]); minVy = Math.min(minVy, r[4]); if (sp > 12) { const h = Math.atan2(r[3], r[2]); if (last === null || Math.abs(((h - last + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) > 0.5) heads.push(+(h * 180 / Math.PI).toFixed(0)); last = h } }
  }
  const dur = (seg[seg.length - 1][0] - seg[0][0]) / 1000
  console.log(JSON.stringify({ 技: names[m], 溜め秒: +tele.toFixed(2), 技の長さ秒: +dur.toFixed(2), 最高水平速さ: +maxSp.toFixed(1), 最高の高さ: +maxH.toFixed(2), 最大下向き: +minVy.toFixed(1), 向きの変わり: heads.length, 向き: heads.slice(0, 8), 落ちた: seg.some(r => r[5] > 100) }))
}
console.log('errs', JSON.stringify(errs))
await b.close()
