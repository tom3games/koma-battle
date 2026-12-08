// 負担で軸が削れる: 無茶（高い所からの着地・切り返しダッシュ・傾け・超加速・踏ん張り長押し）を続けた時に軸が折れる時刻（ゲーム内時間）と、
// 型ごとの削れ方（重量型は丈夫・速度型は削れやすい）、普通に動いた時にほとんど削れないこと。node straintest.mjs [url]
import { begin, wait, send } from './sp2lib.mjs'
const url = process.argv[2] || 'http://localhost:5393/'
const NG = []; const ok = (c, m) => { console.log((c ? 'OK ' : 'NG ') + m); if (!c) NG.push(m) }
async function run(parts, label, abuse) {
  const o = await begin(url, { sp: 0, n: 1, w: 640, h: 360, stage: 0, ts: 3 })
  if (process.env.STRAIN) await send(o.p, `strainscale|${process.env.STRAIN},0.7`)   // 書き出し前に倍率だけ変えて測る
  await send(o.p, 'cpuoff|1'); await send(o.p, `setparts|0,${parts}`); await send(o.p, 'tp|-15,6,0,0,0,0,1')   // 相手は遠くへ
  await o.place(0, 0, 0, 0, 0, 3); await wait(1500)
  const t0 = await o.tm(); let broke = null, n = 0
  for (let i = 0; i < 900; i++) {
    const k = await o.k(0); if (!k || !k.a) break
    if ((await o.tm()) - t0 >= 80) break
    if (Math.hypot(k.wx, k.wz) > 7) await send(o.p, `tp|0,${(k.gh + 0.3).toFixed(1)},0,0,0,0,0`)
    await send(o.p, 'spin|1,0')
    if (abuse) {
      const m = i % 6
      if (m === 0) await send(o.p, `tp|${k.wx},${(k.gh + 9).toFixed(1)},${k.wz},0,-6,0,0`)       // 高い所から着地
      if (m === 1) { await send(o.p, 'inmv|1,0'); await send(o.p, `dashat|0,${k.wx + 6},${k.wz}`) }
      if (m === 2) await send(o.p, `dashat|0,${k.wx - 6},${k.wz}`)                                  // 切り返し
      if (m === 3) await send(o.p, 'leanw|1,0')
      if (m === 4) await send(o.p, 'super')
      if (m === 5) { await send(o.p, 'brace|1'); await send(o.p, 'touchmode|1') }
    } else { await send(o.p, 'inmv|' + (Math.cos(i / 5)).toFixed(2) + ',' + Math.sin(i / 5).toFixed(2)) }
    await wait(120); n++
    const pb = (await o.k(0)).pb; if (pb[2] <= 0.001) { broke = (await o.tm()) - t0; break }
  }
  const pbEnd = (await o.k(0)).pb[2], tEnd = (await o.tm()) - t0
  await o.shot(`strain_${label}`)
  await o.b.close()
  return { label, broke: broke === null ? null : Math.round(broke), 経過: Math.round(tEnd), 残り軸: +pbEnd.toFixed(2) }
}
const normal = await run('1,2,0', 'normal_heavy', false); console.log(JSON.stringify(normal))
ok(normal.残り軸 > 0.75, `普通に動いても軸はほとんど削れない（2026-12-09 削れ 1.0 で残り約0.79） (残り ${normal.残り軸} / ${normal.経過}秒)`)
const rows = []
for (const [parts, label] of [['1,2,0', 'abuse_heavy'], ['3,4,4', 'abuse_mid'], ['2,1,3', 'abuse_speed']]) { const r = await run(parts, label, true); rows.push(r); console.log(JSON.stringify(r)) }
ok(rows.every(r => r.broke === null || r.broke >= 40), `無茶を続けても 40秒より前には折れない（2026-12-09 削れ 0.8→1.0 で速度型は44〜48秒）（${rows.map(r => r.label + ':折れ' + r.broke + '/残り' + r.残り軸).join(' ')}）`)
const life = r => r.broke ?? (80 + r.残り軸 * 100)   // 折れた秒、折れなければ 80 に残りを足す（大きいほど丈夫）
ok(life(rows[0]) > life(rows[1]) && life(rows[1]) > life(rows[2]), '重量型は軸が丈夫・速度型は削れやすい（折れるまでの長さ 重量>中>速度）')
ok(rows[2].残り軸 < 0.4, '無茶を続けると軸がかなり削れる（速度型）')
console.log(NG.length ? 'NG ' + NG.length : 'ALL OK'); process.exit(NG.length ? 1 : 0)
