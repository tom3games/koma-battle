// 技一覧（装備ページ）の文章が はみ出し・折り返しなしで読めるか、PC とスマホで撮る。node textshots.mjs [url]
import { open, wait } from './lib.mjs'
const url = process.argv[2] || 'http://localhost:5393/?lv=10'
for (const [tag, w, h, mobile] of [['pc', 1280, 720, false], ['mob', 390, 844, true]]) {
  const { b, p, errs } = await open(url, { w, h, mobile })
  await p.click('#btnPlay'); await wait(500)
  if (mobile) await p.tap('#nav button[data-pg="gear"]'); else await p.click('#nav button[data-pg="gear"]')
  await wait(500)
  const rows = await p.evaluate(() => [...document.querySelectorAll('.slot')].map(s => s.dataset.slot))
  for (const key of ['top', 'sp', 'pas']) {
    const n = key === 'sp' ? 10 : key === 'pas' ? 3 : 1
    for (let i = 0; i < n; i++) { await p.evaluate(k => document.querySelector(`.slot[data-slot="${k}"] .arw[data-d="1"]`).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })), key); await wait(120) }
    await wait(300)
    const over = await p.evaluate(() => { const bad = []; for (const el of document.querySelectorAll('#detail, #detail *, .slot-txt *')) { const r = el.getBoundingClientRect(); if (r.width && (r.right > innerWidth + 1 || r.left < -1)) bad.push(el.tagName + ':' + (el.textContent || '').slice(0, 14)) } return { bad, detail: document.getElementById('detail').innerText.replace(/\n/g, ' / ').slice(0, 200), lines: Math.round(document.getElementById('detail').getBoundingClientRect().height / 16) } })
    console.log(tag, key, JSON.stringify(over))
    await p.screenshot({ path: `shots/text_${tag}_${key}.png` })
  }
  console.log(tag, 'errs', errs); await b.close()
}
