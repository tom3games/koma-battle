// 顔づくりの見た目を4サイズで撮る（v=63）。node faceshots.mjs [url]
import { open, wait } from './lib.mjs'
const base = process.argv[2] || 'http://localhost:5393/?lv=4'
for (const [nm, w, h, mobile] of [['pc', 1280, 720, false], ['tate', 390, 844, true], ['yoko', 844, 390, true], ['small', 360, 640, true]]) {
  const { b, p, errs } = await open(base, { w, h, mobile, keepMode: true })
  await p.evaluate(() => { localStorage.setItem('koma-hint', '1'); localStorage.setItem('koma-prof', JSON.stringify({ name: 'テスト', fo: true, face: { v: 2, s: 3, e: 4, b: 2, m: 2, d: 3, h: 0, a: 1, sk: 2, hc: 4 } })) })
  await p.reload(); await p.waitForFunction(() => window.__kbReady === true, null, { timeout: 180000 })
  await p.click('#btnPlay'); await wait(600)
  await p.screenshot({ path: `shots/face63_${nm}_home.png` })
  await p.click('#nav button[data-pg="set"]'); await wait(300)
  await p.click('#icEdit'); await wait(500)
  await p.click('#fcTabs button[data-k="h"]'); await wait(1200)
  await p.screenshot({ path: `shots/face63_${nm}_face.png` })
  console.log(nm, JSON.stringify(errs)); await b.close()
}
