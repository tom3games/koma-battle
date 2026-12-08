// ページUIの撮影（2026-12-09 勝ち抜き戦・挑戦）。node uishots.mjs [url]  → shots/ui_*.png と、はみ出しの数値
import { open, wait } from './lib.mjs'
const base = process.argv[2] || 'http://localhost:5393/?lv=4'
const SIZES = [['pc', 1280, 720, false], ['tate', 390, 844, true], ['yoko', 844, 390, true], ['small', 360, 640, true]]
const PROF = JSON.stringify({ xp: 400, win: 9, lose: 4, seen: 4, name: '', lt: 1, ls: 2, rs: {}, ach: { win1: 1, out1: 2, air5: 3 }, stw: [0, 1], title: '突き落とし', achSeen: 3 })
for (const [nm, w, h, mobile] of SIZES) {
  const { b, p, errs } = await open('about:blank'.length ? base : base, { w, h, mobile, keepMode: true }).catch(async e => { throw e })
  await p.evaluate(pr => { localStorage.setItem('koma-prof', pr); localStorage.setItem('koma-hint', '1') }, PROF)
  await p.reload(); await p.waitForFunction(() => window.__kbReady === true, null, { timeout: 180000 })
  await p.click('#btnPlay'); await wait(700)
  const over = () => p.evaluate(() => {
    const bad = []
    for (const e of document.querySelectorAll('#hub .pg.on *, #hdr, #nav, #result .rs-card *')) {
      if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') continue
      const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue
      if (r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < -1 || r.top < -1) bad.push((e.id || e.className || e.tagName) + ` ${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}`)
      if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow === 'hidden' && /ldr|ach|tiers|mode/.test(e.className)) bad.push('切れ ' + e.className)
    }
    return bad.slice(0, 8)
  })
  await p.screenshot({ path: `shots/ui_${nm}_home.png` }); console.log(nm, 'home', JSON.stringify(await over()))
  await p.click('#nav button[data-pg="rec"]'); await wait(500)
  await p.screenshot({ path: `shots/ui_${nm}_rec.png` }); console.log(nm, 'rec', JSON.stringify(await over()))
  await p.click('#nav button[data-pg="home"]'); await wait(400)
  // 結果画面（ボス戦の手前から自動で1試合）
  await p.evaluate(() => { KB.result = null }); await p.click('#btnFight')
  await p.waitForFunction(() => window.KB.state && window.KB.state.ph === 'count', null, { timeout: 60000 })
  await wait(100); await p.evaluate(() => { KB.send('auto|1'); KB.send('timescale|4') })
  if (nm === 'pc') { await wait(5000); await p.screenshot({ path: `shots/ui_${nm}_fight.png` }) }
  await p.waitForFunction(() => window.KB.result, null, { timeout: 400000 })
  await wait(2500)
  await p.screenshot({ path: `shots/ui_${nm}_result.png` }); console.log(nm, 'result', JSON.stringify(await over()))
  console.log(nm, 'errs', JSON.stringify(errs))
  await b.close()
}
