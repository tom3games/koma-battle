import { begin, wait, send } from './sp2lib.mjs'
const o = await begin('http://localhost:5393/', { sp: 10, n: 1, w: 960, h: 540, stage: 0 })
await send(o.p, 'cpuoff|1'); await o.place(0, -6, 0, 0, 0, 1); await o.place(1, 6, 0, 0, 0, 1); await wait(1200)
await send(o.p, 'spin|0.4,0'); await send(o.p, 'gauge|500'); await wait(300); await o.clear(); await send(o.p, 'specialx'); await wait(500)
await send(o.p, 'inmv|1,0'); await wait(1500); await send(o.p, 'inmv')
const t = await o.k(1); console.log('enemy before', t.a, t.sp, t.wx, t.wz, 'me', JSON.stringify((await o.k(0)).bz))
await o.place(0, t.wx - 3, t.wz, 8, 0, 0.5); await send(o.p, 'spin|0.03,1')
for (let i = 0; i < 10; i++) { await wait(200); const k = await o.k(1); const m = await o.k(0); console.log(i, 'e', k.a, k.sp.toFixed(3), 'me bz', m.bz, 'sp', m.sp.toFixed(2)) }
console.log(JSON.stringify((await o.evs('ko')).map(e => e.why)), JSON.stringify((await o.evs('bzkill'))), (await o.evs('hit')).length)
await o.b.close()
