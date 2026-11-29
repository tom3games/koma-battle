// 丘の形の写真（斜め上・横から）。node hillshots.mjs <タグ> [url]
import { begin, wait, send } from './sp2lib.mjs'
const tag = process.argv[2] || 'after', url = process.argv[3] || 'http://localhost:5393/'
const o = await begin(url, { sp: 0, stage: 1, n: 1, w: 1280, h: 720 })
await o.place(1, 18, 18, 0, 0, 7); await o.place(0, 0, -9, 0, 0, 7); await wait(1500)
await send(o.p, 'tlook|0,500')   // 高く（斜め上から）
await wait(700); await o.shot(`hill_${tag}_high`)
await send(o.p, 'tlook|0,-1000'); await wait(700); await o.shot(`hill_${tag}_side`)
// 中心の高さを測る（床まで落として止まった y）
for (const x of [0, 1.5, 3, 6, 9, 11.25, 14, 18]) { await o.place(0, x, 0, 0, 0, 12); await wait(1800); const k = await o.k(0); console.log('r', x, 'gh', +(k.gh ?? 0).toFixed(2)) }
process.exit(0)
