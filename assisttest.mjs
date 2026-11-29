// ダッシュのアシスト（プレイヤーだけ）: 角度内の相手へ少し曲がる／角度外の相手へは曲がらない。node assisttest.mjs [url]
import { begin, wait, send } from './sp2lib.mjs'
const url = process.argv[2] || 'http://localhost:5393/'
const NG = []; const ok = (c, m) => { console.log((c ? 'OK ' : 'NG ') + m); if (!c) NG.push(m) }
const o = await begin(url, { sp: 0, n: 1, w: 640, h: 360, stage: 0 }); await send(o.p, 'cpuoff|1')
async function trial(angDeg, dist) {
  // 自分は (-8,0)・相手は +x 方向 dist のところ。ダッシュは相手から angDeg ずれた向きへ。滑って位置が動くので、撃つ瞬間の実際の距離・角度で期待を決める
  await o.place(0, -8, 0, 0, 0, 1); await o.place(1, -8 + dist, 0, 0, 0, 1); await wait(500)
  const me = await o.k(0), en = await o.k(1)
  const toE = Math.atan2(en.wz - me.wz, en.wx - me.wx), a = toE + angDeg * Math.PI / 180
  const dNow = Math.hypot(en.wx - me.wx, en.wz - me.wz)
  const ax = me.wx + Math.cos(a) * 8, az = me.wz + Math.sin(a) * 8
  await send(o.p, `dashat|0,${ax},${az}`); await wait(100)
  const k = await o.k(0)
  let h = (Math.atan2(k.vz, k.vx) - toE) * 180 / Math.PI; while (h > 180) h -= 360; while (h < -180) h += 360
  return { h: +h.toFixed(1), dNow: +dNow.toFixed(1) }
}
const T = [[12, 7], [20, 9], [34, 7], [10, 13.5]]
for (const [ang, dist] of T) {
  const rs = []; for (let i = 0; i < 4; i++) { await wait(700); rs.push(await trial(ang, dist)) }
  rs.sort((a, b) => Math.abs(b.h) - Math.abs(a.h)); const r = rs[1]   // 4回の中央値（滑りでダッシュが出ない回を外す）
  const should = ang <= 22 && r.dNow <= 10.5
  console.log(`狙いのずれ ${ang}度・距離 ${r.dNow}m → 実際のずれ ${r.h}度`)
  if (should) ok(Math.abs(r.h) < ang - 2, `範囲内（22度・10.5m）は相手の方へ曲がる (${ang} → ${r.h}度)`)
  else ok(Math.abs(Math.abs(r.h) - ang) < 4, `範囲外は曲がらない (${ang}度・${r.dNow}m → ${r.h}度)`)
}
console.log('errs', o.errs); await o.b.close(); console.log(NG.length ? 'NG ' + NG.length : 'ALL OK'); process.exit(NG.length ? 1 : 0)
