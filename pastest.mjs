// 新パッシブ6種の検査（v=53）: node pastest.mjs [url]
import { begin, wait, send } from './sp2lib.mjs'
const url = process.argv[2] || 'http://localhost:5393/'
const NG = []; const ok = (c, m) => { console.log((c ? 'OK ' : 'NG ') + m); if (!c) NG.push(m) }
const o = await begin(url, { sp: 0, n: 2, pas: 0, stage: 0 })
const { p } = o
const pasEv = async n => (await o.evs('pas')).filter(e => e.i === 0 && e.p === n).length
const reset = async () => { await o.clear(); await send(p, 'spin|1,0'); await send(p, 'spin|1,1'); await send(p, 'spin|1,2') }
// 8 砕刃の誓い
await send(p, 'setpas|8,0'); await reset(); await send(p, 'partwear|0,0,9999'); await wait(600)
ok(await pasEv(8) >= 1, '砕刃の誓い: 刃が欠けると発動')
// 11 金剛軸
await reset(); await send(p, 'setpas|11,0'); await wait(500)
ok(await pasEv(11) >= 1, '金剛軸: 付けた直後に発動（重く・遅くなる）')
// 反撃の牙 10: 0.2秒前に弾かれた扱いで当てる／弾かれていなければ効果なし
async function hit(pas, taken, lowOther) {
  await send(p, `setpas|${pas},0`); await reset()
  await o.place(0, -2.5, 0, 0, 0, 1); await o.place(1, 2.5, 0, 0, 0, 1); await o.place(2, 18, 12, 0, 0, 1); await wait(900)
  await send(p, 'spin|1,1'); await send(p, 'spin|' + (lowOther ? 1 : 0.4) + ',2'); await send(p, 'spin|' + (lowOther ? 0.4 : 1) + ',1')
  await o.clear(); if (taken) await send(p, 'settaken|0,0.25')
  const s0 = (await o.k(1)).sp
  await send(p, 'dashat|0,2.5,0'); await wait(1500)
  const s1 = (await o.k(1)).sp
  return { loss: (lowOther ? 0.4 : 1) - s1, ev10: await pasEv(10), ev12: await pasEv(12), s0, s1 }
}
const c1 = await hit(10, true, true), c0 = await hit(10, false, true)
ok(c1.ev10 >= 1 && c0.ev10 === 0, `反撃の牙: 弾かれた直後だけ発動 (${c1.ev10} / ${c0.ev10})`)
ok(c1.loss > c0.loss * 1.2, `反撃の牙: 削りが約2倍 (${c1.loss.toFixed(3)} vs ${c0.loss.toFixed(3)})`)
// 弱肉強食 12: 狙った相手が一番弱い時だけ
const w1 = await hit(12, false, true), w0 = await hit(12, false, false)
ok(w1.ev12 >= 1 && w0.ev12 === 0, `弱肉強食: 一番弱い相手の時だけ (${w1.ev12} / ${w0.ev12})`)
// 明鏡止水 13: 動かないと回転が戻る・パッシブ無しより高い
async function still(pas) {
  await send(p, `setpas|${pas},0`); await reset(); await o.place(0, 0, 0, 0, 0, 1); await o.place(1, 18, 12, 0, 0, 1); await o.place(2, -18, 12, 0, 0, 1); await wait(600)
  await send(p, 'spin|0.4,0'); await send(p, 'timescale|3'); await wait(4000); const r = (await o.k(0)).sp; await send(p, 'timescale|1'); return r
}
const s13 = await still(13), sn = await still(-1)
ok(s13 > sn + 0.01, `明鏡止水: 止まっていると回転が戻る (${s13.toFixed(3)} vs ${sn.toFixed(3)})`)
// 背水の陣 9: 縁の引っかかりから戻ると発動（床の高さは実測）
await send(p, 'setpas|9,0'); await reset()
const st = await p.evaluate(() => window.KB.state.k[1])
await send(p, 'tp|23.0,15,0,0,0,0,1'); let gh = 0; for (let i = 0; i < 60; i++) { await wait(100); const k = await p.evaluate(() => window.KB.state.k[1]); if (k.air === 0 && k.wx > 22.4) { gh = k.gh; break } }
await send(p, 'tp|-15,8,0,0,0,0,1'); await o.clear()
await send(p, `tp|23.0,${(gh + 0.05).toFixed(2)},0,12,0,0,0`)
for (let i = 0; i < 20; i++) { if ((await o.evs('cling')).length) break; await wait(50) }
await send(p, 'jump|1'); await wait(500)
ok((await o.evs('save')).length >= 1 && await pasEv(9) >= 1, '背水の陣: 縁から戻ると発動')
const errs = await p.evaluate(() => (window.__errs || []).length)
console.log(NG.length ? 'NG ' + NG.length : 'ALL OK')
process.exit(NG.length ? 1 : 0)
