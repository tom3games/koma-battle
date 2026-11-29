// チェインの復帰の最高点: 落ちかけの深さ（浅い・中・深い）ごとに、復帰中に相手の足元の高さから何 m 上まで跳ね上がるか。node recoverheight.mjs [url]
import { begin, wait, send } from './sp2lib.mjs'
const url = process.argv[2] || 'http://localhost:5393/'
const out = []
for (const [label, y] of [['浅い', 7], ['中', 3], ['深い', -3]]) {
  const o = await begin(url, { sp: 7, stage: 0 })
  await send(o.p, 'setparts|1,1,2,0')
  await o.place(1, 20.5, 0, 0, 0, 5.5); await wait(2000)
  await o.p.evaluate(() => { window.__peak = -99; window.__base = 0; setInterval(() => { const k = KB.state && KB.state.k.find(x => x.i === 0), e = KB.state && KB.state.k.find(x => x.i === 1); if (k && e) { window.__base = e.h; window.__peak = Math.max(window.__peak, k.h - e.h) } }, 20) })
  await send(o.p, 'gauge|100'); await o.clear()
  await o.place(1, 20.5, 0, 0, 0, 5.5)
  await o.place(0, 26.5, 0, 5, 0, y)
  await send(o.p, 'special'); await wait(300); await o.p.evaluate(() => { window.__peak = -99 })
  await wait(4200)
  const r = await o.p.evaluate(() => ({ peak: window.__peak, base: window.__base })); const k = await o.k(0)
  out.push({ 深さ: label, 開始y: y, 復帰の最高点_相手の足元から: +r.peak.toFixed(2), 戻れた: k.a, chain: (await o.evs('chain')).length, 最終r: +Math.hypot(k.wx, k.wz).toFixed(1) })
  await o.b.close()
}
console.log(JSON.stringify(out))
