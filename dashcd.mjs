// ダッシュの待ち: 打ってから cd が立ち、約1秒で戻る（ソニックコアは0.75秒）。node dashcd.mjs
import { begin, wait, send } from './sp2lib.mjs'
const o = await begin('http://localhost:5393/', { sp: 0, n: 1, pas: 0, stage: 0 })
const { p } = o
await o.place(0, -2, 0, 0, 0, 1); await o.place(1, 12, 6, 0, 0, 1); await wait(1500)
const s0 = (await o.k(0)).sp
await send(p, 'dashat|0,8,0'); const t0 = await o.tm(); let up = null, down = null
for (let i = 0; i < 400; i++) { const k = await o.k(0); if (k.cd > 0 && up === null) up = (await o.tm()) - t0; if (up !== null && k.cd === 0 && down === null) { down = (await o.tm()) - t0; break } await wait(10) }
const s1 = (await o.k(0)).sp
console.log(JSON.stringify({ cdOnT: up, cdOffT: down, cdSec: down === null ? null : +(down - up).toFixed(2), spinDrop: +(s0 - s1).toFixed(4) }))
process.exit(0)
