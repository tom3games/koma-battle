// 技・パッシブの名前が詳細欄で1行に収まるか（PC・スマホ）。node namefit.mjs [url]
import { open, wait } from './lib.mjs'
const url = process.argv[2] || 'http://localhost:5393/?lv=10'
let bad = 0
for (const [tag, w, h, mobile] of [['pc', 1280, 720, false], ['mob', 390, 844, true], ['mob2', 360, 740, true]]) {
  const { p, errs } = await open(url, { w, h, mobile })
  await p.click('#btnPlay'); await wait(500)
  if (mobile) await p.tap('#nav button[data-pg="gear"]'); else await p.click('#nav button[data-pg="gear"]')
  await wait(500)
  for (const [key, n] of [['sp', 11], ['pas', 15], ['top', 5], ['core', 5], ['leg', 5]]) {
    for (let i = 0; i < n; i++) {
      const r = await p.evaluate(() => { const b = document.querySelector('#detail b'); return b ? { t: b.textContent, sw: b.scrollWidth, cw: b.clientWidth, fs: parseFloat(getComputedStyle(b).fontSize), h: b.offsetHeight } : null })
      const sl = await p.evaluate(() => [...document.querySelectorAll('.slot-txt b')].filter(b => b.scrollWidth > b.clientWidth + 1 || b.offsetHeight > parseFloat(getComputedStyle(b).fontSize) * 1.6).map(b => [b.textContent, b.scrollWidth, b.clientWidth, b.offsetHeight, b.style.fontSize]))
      if (sl.length) { bad++; console.log('NG slot', tag, key, JSON.stringify(sl)) }
      if (r && (r.sw > r.cw + 1 || r.h > r.fs * 2.6)) { bad++; console.log('NG', tag, key, JSON.stringify(r)) }
      await p.evaluate(k => document.querySelector(`.slot[data-slot="${k}"] .arw[data-d="1"]`).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })), key); await wait(350)
    }
  }
  console.log(tag, 'errs', JSON.stringify(errs))
}
console.log(bad ? 'NG ' + bad : 'ALL OK')
process.exit(bad ? 1 : 0)
