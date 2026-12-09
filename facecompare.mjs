// 元のアイコン8人と顔づくりの顔を並べて撮る（v=63）。node facecompare.mjs [url]
import { open, wait } from './lib.mjs'
const base = process.argv[2] || 'http://localhost:5393/?lv=4'
const { b, p, errs } = await open(base, { w: 800, h: 800 })
await p.evaluate(() => {
  const d = document.createElement('div'); d.id = 'cmp'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#111;display:grid;grid-template-columns:repeat(4,200px);gap:0;justify-content:center;align-content:start;padding:0'
  let h = ''
  const pick = [{ s: 0, e: 1, b: 0, m: 0, d: 0, h: 0, a: 0, sk: 1, hc: 4 }, { s: 5, e: 4, b: 4, m: 0, d: 0, h: 3, a: 1, sk: 0, hc: 6 }, { s: 2, e: 0, b: 5, m: 5, d: 5, h: 1, a: 5, sk: 3, hc: 0 }, { s: 3, e: 1, b: 1, m: 2, d: 0, h: 3, a: 2, sk: 0, hc: 3 }, { s: 6, e: 3, b: 6, m: 5, d: 0, h: 7, a: 0, sk: 2, hc: 0 }, { s: 4, e: 6, b: 3, m: 6, d: 6, h: 5, a: 0, sk: 4, hc: 5 }, { s: 7, e: 4, b: 7, m: 7, d: 0, h: 7, a: 8, sk: 1, hc: 2 }, { s: 1, e: 7, b: 2, m: 1, d: 2, h: 2, a: 4, sk: 6, hc: 1 }]
  for (let i = 0; i < 4; i++) h += `<div style="width:200px;height:200px"><img src="TemplateData/icons/i${i}.webp" style="width:100%;height:100%"></div>`
  for (let i = 0; i < 4; i++) h += `<div style="width:200px;height:200px">${Face.html(Object.assign({ v: 2 }, pick[i]))}</div>`
  for (let i = 4; i < 8; i++) h += `<div style="width:200px;height:200px"><img src="TemplateData/icons/i${i}.webp" style="width:100%;height:100%"></div>`
  for (let i = 4; i < 8; i++) h += `<div style="width:200px;height:200px">${Face.html(Object.assign({ v: 2 }, pick[i]))}</div>`
  d.innerHTML = h; document.body.appendChild(d)
})
await wait(1500)
await p.screenshot({ path: 'shots/face63_compare.png', clip: { x: 0, y: 0, width: 800, height: 800 } })
console.log(JSON.stringify(errs)); await b.close()
