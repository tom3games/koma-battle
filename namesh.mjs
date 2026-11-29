import { open, wait } from './lib.mjs'
const { p } = await open('http://localhost:5393/?lv=10', { w: 390, h: 844, mobile: true })
await p.click('#btnPlay'); await wait(500); await p.tap('#nav button[data-pg="gear"]'); await wait(500)
for (let i = 0; i <= 11; i++) {
  if (i >= 1) { const r = await p.evaluate(() => { const b = document.querySelector('#detail b'); return [b.textContent, getComputedStyle(b).fontSize] }); console.log(i, JSON.stringify(r)); await p.screenshot({ path: `shots/name_mob_sp${i}.png` }) }
  await p.evaluate(() => document.querySelector('.slot[data-slot="sp"] .arw[data-d="1"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }))); await wait(150)
}
process.exit(0)
