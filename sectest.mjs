// 内側の床のヒビ→割れの検査（v=55）。node sectest.mjs [url]
import { begin, wait, send } from './sp2lib.mjs'
const url = process.argv[2] || 'http://localhost:5393/'
const NG = []; const ok = (c, m) => { console.log((c ? 'OK ' : 'NG ') + m); if (!c) NG.push(m) }
const o = await begin(url, { sp: 0, n: 2, pas: 0, stage: 0 })
const { p } = o
const arena = async () => { await p.evaluate(() => { KB.events = KB.events.filter(e => e.k !== 'arena') }); await send(p, 'arenacheck'); await p.waitForFunction(() => KB.events.some(e => e.k === 'arena'), null, { timeout: 5000 }); return p.evaluate(() => KB.events.filter(e => e.k === 'arena').pop()) }
await send(p, 'cpuoff|1')
let a = await arena(); ok(a.secC === 0 && a.secB === 0, `開始時はヒビなし (${a.secC}/${a.secB})`)
// 区画の番号: 角度 22.5度 → 区画0（x=9.75*cos, z=9.75*sin）
const sx = i => 9.75 * Math.cos((i + 0.5) * Math.PI / 4), sz = i => 9.75 * Math.sin((i + 0.5) * Math.PI / 4)
await send(p, `secimpact|${sx(0)},${sz(0)},1`); a = await arena(); ok(a.secB === 0, 'ヒビのない区画は強い衝撃でも割れない')
await send(p, 'seccrack|0'); await send(p, 'seccrack|3'); a = await arena(); ok(a.secC >= 2, `ヒビが入った (${a.secC})`)
let n = 0; for (; n < 12; n++) { await send(p, `secimpact|${sx(0)},${sz(0)},0.11`); a = await arena(); if (a.secB >= 1) break }
ok(a.secB === 1 && n >= 2 && n <= 5, `ヒビの区画は強い着地 ${n + 1} 回で割れる (割れ=${a.secB})`)
// 割れた所へ立つと落ちる／割れていない所は立てる
await o.place(2, sx(0), sz(0), 0, 0, 3); await wait(2500)
let k0 = await o.k(2); ok(k0.a === 0, '割れた所の上のコマは落ちる')
// ヒビの入っていない区画は何をしても割れず、立てる
await send(p, 'spin|1,0'); await send(p, 'spin|1,1')
await o.place(0, sx(5), sz(5), 0, 0, 2); await wait(1500)
k0 = await o.k(0); ok(k0.a === 1 && k0.gh > -100, '割れていない区画には立てる（中心 6m 以内も）')
// 普通に回っているだけでは割れない（ヒビ区画の上で20秒）
await send(p, 'secimpact|0,0,5'); a = await arena(); ok(a.secB === 1, '中心は衝撃を受けても割れない')
await o.place(0, sx(3), sz(3), 0, 0, 1.5); await send(p, 'timescale|3'); await wait(6000); await send(p, 'timescale|1')
a = await arena(); ok(a.secB === 1, `ヒビの上で回っているだけでは割れない (割れ=${a.secB})`)
// 上限: 5 区画より多くは割れない
for (const i of [1, 2, 4, 5, 6, 7]) { await send(p, `seccrack|${i}`); for (let j = 0; j < 8; j++) await send(p, `secimpact|${sx(i)},${sz(i)},0.5`) }
a = await arena(); ok(a.secB <= 5 && a.secB >= 4, `割れるのは最大5区画 (${a.secB})`)
ok(a.bad === 0, `床の頂点のずれ ${a.bad}`)
console.log(NG.length ? 'NG ' + NG.length : 'ALL OK'); process.exit(NG.length ? 1 : 0)
