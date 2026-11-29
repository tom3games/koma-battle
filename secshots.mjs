// ヒビ→割れの写真。node secshots.mjs [url]
import { begin, wait, send } from './sp2lib.mjs'
const o = await begin(process.argv[2] || 'http://localhost:5393/', { sp: 0, stage: 0, n: 1, w: 1280, h: 720 })
await send(o.p, 'cpuoff|1')
const sx = i => 9.75 * Math.cos((i + 0.5) * Math.PI / 4), sz = i => 9.75 * Math.sin((i + 0.5) * Math.PI / 4)
await o.place(0, sx(6), sz(6), 0, 0, 1.5)
for (const i of [0, 1, 2, 4]) await send(o.p, `seccrack|${i}`)
await wait(1800)
await send(o.p, 'tlook|0,500'); await wait(700); await o.shot('sec_cracked_high')
await send(o.p, 'tlook|0,-300'); await wait(500); await o.shot('sec_cracked_mid')
for (let j = 0; j < 6; j++) await send(o.p, `secimpact|${sx(1)},${sz(1)},0.11`)
await wait(500); await o.shot('sec_breaking')
await wait(2500); await send(o.p, 'tlook|0,300'); await wait(500); await o.shot('sec_broken_high')
process.exit(0)
