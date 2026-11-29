// 崩れ止めの写真（ボウル・回転床）。node collshots.mjs [url]
import { begin, wait, send } from './sp2lib.mjs'
for (const st of [0]) {
  const o = await begin(process.argv[2] || 'http://localhost:5393/', { sp: 0, stage: st, n: 1, w: 1280, h: 720 })
  await o.place(1, -9, 4, 0, 0, 7); await o.place(0, 9, 0, 0, 0, 7)
  await send(o.p, 'cpuoff|1'); await send(o.p, 'fightt|74'); await send(o.p, 'timescale|3')
  await wait(500); await o.shot(`coll_s${st}_warn`)
  for (let i = 0; i < 30; i++) { await o.place(0, 9, 0, 0, 0, 7); await o.place(1, -9, 4, 0, 0, 7); await wait(800) }
  await send(o.p, 'tlook|0,500'); await send(o.p, 'timescale|1'); await wait(900); await o.shot(`coll_s${st}_end_high`)
  await send(o.p, 'tlook|0,-700'); await wait(700); await o.shot(`coll_s${st}_end_side`)
  console.log(st, JSON.stringify(await o.p.evaluate(() => ({ tm: KB.state.tm, sd: KB.state.sd }))))
  await o.p.context().browser().close()
}
process.exit(0)
