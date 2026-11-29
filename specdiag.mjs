// 必殺を自動操作が正しく使えているかの診断: 撃った回数・撃った後3秒に自分が与えたダメージ（当たったか）と、それ以外の3秒あたりの平均。
// node specdiag.mjs <sp> <試合数> [url]
import { open, wait } from './lib.mjs'
const sp = +process.argv[2], N = +process.argv[3], url = process.argv[4] || 'http://localhost:5393/?lv=10'
const { b, p } = await open(url, { w: 480, h: 270 })
await p.click('#btnPlay'); await wait(200)
await p.evaluate(() => document.querySelector('#vsPick button[data-n="2"]').click())
let casts = 0, castDmg = 0, castHit = 0, castTaken = 0, baseDmg = 0, baseTime = 0, castTime = 0, matches = 0, wins = 0, dist = []
for (let i = 0; i < N; i++) {
  await p.evaluate(({ sp }) => { Object.assign(KB.pick, { top: 3, core: 4, leg: 4, dir: 0, sp, pas: 0 }); KB.result = null; KB.events.length = 0; KB.send('stage|0'); KB.startMatch() }, { sp })
  await p.waitForFunction(() => window.KB.state && window.KB.state.ph === 'count', null, { timeout: 60000 }); await wait(100)
  await p.evaluate(() => { KB.send('auto|1'); KB.send('cpupas|-1'); KB.send('cpusp|-1'); KB.send('timescale|3') })
  const ev = []; let seen = 0; let cur = 0
  for (let t = 0; t < 2000; t++) {
    const r = await p.evaluate(s => { const n = KB.events.length; return { tm: KB.state ? KB.state.tm : 0, ev: KB.events.slice(s), n, done: !!KB.result, k: KB.state && KB.state.k ? KB.state.k.map(k => [k.wx, k.wz, k.a]) : [] } }, seen)
    seen = r.n; cur = r.tm
    for (const e of r.ev) {
      if (e.k === 'special' && e.i === 0) { ev.push({ t: r.tm, type: 's', d: r.k.length > 1 ? Math.min(...r.k.slice(1).filter(x => x[2]).map(x => Math.hypot(x[0] - r.k[0][0], x[1] - r.k[0][1]))) : 0 }) }
      if (e.k === 'hit' && (e.a === 0 || e.b === 0)) ev.push({ t: r.tm, type: 'h', dealt: e.a === 0 ? e.db : e.da, taken: e.a === 0 ? e.da : e.db })
    }
    if (r.done) break; await wait(60)
  }
  const res = await p.evaluate(() => KB.result); matches++; if (res && res.win) wins++
  const total = cur
  const cs = ev.filter(e => e.type === 's')
  casts += cs.length; cs.forEach(c => dist.push(+c.d.toFixed(1)))
  let cT = 0
  for (const c of cs) { const hs = ev.filter(e => e.type === 'h' && e.t >= c.t && e.t <= c.t + 3); castDmg += hs.reduce((a, e) => a + e.dealt, 0); castTaken += hs.reduce((a, e) => a + e.taken, 0); if (hs.some(e => e.dealt > 0)) castHit++; cT += 3 }
  const allDealt = ev.filter(e => e.type === 'h').reduce((a, e) => a + e.dealt, 0)
  const inWin = cs.reduce((a, c) => a + ev.filter(e => e.type === 'h' && e.t >= c.t && e.t <= c.t + 3).reduce((q, e) => q + e.dealt, 0), 0)
  baseDmg += allDealt - inWin; baseTime += Math.max(0, total - cT); castTime += cT
}
console.log(JSON.stringify({ sp, matches, wins, casts, castHitRate: +(castHit / Math.max(1, casts)).toFixed(2), dmgPer3sAfterCast: +(castDmg / Math.max(1, casts)).toFixed(2), takenPer3sAfterCast: +(castTaken / Math.max(1, casts)).toFixed(2), baselineDmgPer3s: +(baseDmg / Math.max(1, baseTime) * 3).toFixed(2), castDistances: dist.slice(0, 14) }))
await b.close()
