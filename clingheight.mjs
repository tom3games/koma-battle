// 縁の引っかかりから戻る時の最高点（縁の床から何 m 上まで跳ぶか）と、戻った後に内側の床の上にいて落ちないか。node clingheight.mjs [url] [stage]
import { begin, wait, send } from './sp2lib.mjs'
const url = process.argv[2] || 'http://localhost:5393/', stage = +(process.argv[3] ?? 0)
const o = await begin(url, { sp: 0, stage }); await send(o.p, 'cpuoff|1')
async function floorAt(x) { await send(o.p, `tp|${x},15,0,0,0,0,1`); for (let i = 0; i < 80; i++) { await wait(100); const k = await o.k(1); if (k && k.air === 0 && k.wx > x - 0.6) return +k.gh.toFixed(2) } return (await o.k(1)).gh }
const X = stage === 2 ? 22.0 : 23.0, G = await floorAt(X)
await send(o.p, 'tp|-15,8,0,0,0,0,1'); await send(o.p, 'debugstate|1')
await o.p.evaluate(() => { window.__peak = -99; setInterval(() => { const k = KB.state && KB.state.k.find(x => x.i === 0); if (k) window.__peak = Math.max(window.__peak, k.h) }, 16) })
await o.clear(); await send(o.p, `tp|${X},${(G + 0.05).toFixed(2)},0,12,0,0,0`)
let cling = false; for (let i = 0; i < 20; i++) { if ((await o.evs('cling')).length) { cling = true; break } await wait(50) }
await o.p.evaluate(() => { window.__peak = -99 })
await send(o.p, 'dash'); await wait(2500)
const k = await o.k(0), peak = await o.p.evaluate(() => window.__peak)
console.log(JSON.stringify({ stage, cling, save: (await o.evs('save')).length, 縁の床の高さ: G, 最高点_床から: +(peak - G).toFixed(2), 戻った後の半径: +Math.hypot(k.wx, k.wz).toFixed(1), 生存: k.a, 床の上: k.air === 0 || k.h - k.gh < 1.5 }))
await o.b.close()
