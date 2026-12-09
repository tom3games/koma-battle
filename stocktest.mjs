// 2026-12-09 ストック式: 3本ある時に短く押した必殺は1本だけ使う・1本未満は撃てない。node stocktest.mjs [url]
import { begin, wait, send } from './sp2lib.mjs'
const url = process.argv[2] || 'http://localhost:5393/'
const NG = []; const ok = (c, m) => { console.log((c ? 'OK ' : 'NG ') + m); if (!c) NG.push(m) }
for (const sp of [0, 2, 3, 8]) {
  const o = await begin(url, { sp, n: 2, w: 1280, h: 720, stage: 0 })
  await send(o.p, 'cpuoff|1')
  await o.place(0, -6, 0, 0, 0, 1); await o.place(1, 5, 2, 0, 0, 1); await o.place(2, 8, -4, 0, 0, 1); await wait(1200)
  await send(o.p, 'evog|300'); await o.clear(); await send(o.p, 'specialnear'); await wait(400)
  const k = await o.k(0)
  ok((await o.evs('special')).length === 1 && (await o.evs('evo')).length === 0, `sp${sp}: 3本で短く押すと普通の必殺`)
  ok(Math.abs(k.g - 2 / 3) < 0.02, `sp${sp}: 1本だけ減る g=${k.g}`)
  await send(o.p, 'evog|90'); await o.clear(); await wait(4000); await send(o.p, 'specialnear'); await wait(300)
  ok((await o.evs('special')).length === 0, `sp${sp}: 1本未満は撃てない`)
  ok(o.errs.length === 0, `sp${sp}: エラー0`); await o.b.close()
}
console.log(NG.length ? 'NG ' + NG.length : 'ALL OK'); process.exit(NG.length ? 1 : 0)
