// ストック式のゲージの見た目: 0.5本・1.5本・2本・3本を PC とスマホで撮る。node gaugeshot.mjs
import { begin, wait, send } from './sp2lib.mjs'
for (const [w, h, mobile] of [[1280, 720, false], [390, 844, true]]) {
  const o = await begin('http://localhost:5393/', { sp: 0, n: 2, w, h, mobile, stage: 0 })
  await send(o.p, 'cpuoff|1')
  for (const g of [50, 150, 200, 300]) {
    await send(o.p, 'evog|' + g); await wait(500)
    const sel = mobile ? '#tSpBtn' : '#spChip'
    const el = await o.p.$(sel); const bb = await el.boundingBox()
    await o.p.screenshot({ path: `shots/gauge_${mobile ? 'sp' : 'pc'}_${g}.png`, clip: { x: Math.max(0, bb.x - 20), y: Math.max(0, bb.y - 20), width: bb.width + 40, height: bb.height + 40 } })
    const t = await o.p.evaluate(() => [document.getElementById('tNd').textContent, document.getElementById('spTxt').textContent])
    console.log(w, g, t.join(' / '))
  }
  console.log('errs', o.errs.length); await o.b.close()
}
