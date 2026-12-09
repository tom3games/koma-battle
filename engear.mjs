// 装備ページ・育成・設定・挑戦の全パーツの長さの検査（2026-12-10 英語）。node engear.mjs [url]  例: 'http://localhost:5393/?lv=10&lang=en'
// 全スロットの全パーツを順に出し、はみ出し・切れ・説明の下端を数値で測る。最大の長さの組を撮影する
import { open, wait } from './lib.mjs'
const url = process.argv[2] || 'http://localhost:5393/?lv=10&lang=en'
const TAG = /lang=en/.test(url) ? 'en_' : ''
const SIZES = [['pc', 1280, 720, false], ['tate', 390, 844, true], ['yoko', 844, 390, true], ['small', 360, 640, true]]
const bad = []
for (const [nm, w, h, mobile] of SIZES) {
  const { b, p, errs } = await open(url, { w, h, mobile, keepMode: true })
  await p.evaluate(() => { localStorage.setItem('koma-hint', '1') })
  await p.click('#btnPlay'); await wait(500)
  const chk = (tag) => p.evaluate(tag => {
    const out = []
    for (const e of document.querySelectorAll('#hub .pg.on *, #hdr, #nav')) {
      if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') continue
      { let a = e.parentElement, sc = false; while (a && a !== document.body) { const o = getComputedStyle(a).overflowY; if ((o === 'auto' || o === 'scroll') && a.scrollHeight > a.clientHeight + 1) { sc = true; break } a = a.parentElement } if (sc) continue }   // スクロールする箱の中は枠外でよい
      const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue
      if (r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < -1 || r.top < -1) out.push('枠外 ' + (e.id || e.className || e.tagName) + ` ${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}`)
      const cs = getComputedStyle(e)
      if (e.tagName === 'BUTTON' && e.scrollWidth > e.clientWidth + 1) out.push('ボタン幅 ' + (e.id || e.className) + ' ' + e.scrollWidth + '>' + e.clientWidth + ' ' + (e.textContent || '').trim().slice(0, 20))
      if (e.scrollWidth > e.clientWidth + 2 && (cs.overflowX === 'hidden' || cs.textOverflow === 'ellipsis') && e.children.length < 3 && (e.textContent || '').trim()) out.push('切れ ' + (e.className || e.tagName) + ' ' + (e.textContent || '').trim().slice(0, 30))
    }
    document.querySelectorAll('.slot').forEach(sl => { const n = sl.querySelector('.slot-name'), a = sl.querySelector('.arw'); if (n && a && n.offsetParent) { const r = document.createRange(); r.selectNodeContents(n); const tr = r.getBoundingClientRect(); if (tr.right > a.getBoundingClientRect().left - 1) out.push('段の名前が矢印に被る ' + n.textContent) } })
    document.querySelectorAll('.st').forEach(st => { const sp = st.querySelector('span'), i = st.querySelector('i'); if (sp && i && sp.offsetParent) { const r = document.createRange(); r.selectNodeContents(sp); if (r.getBoundingClientRect().right > i.getBoundingClientRect().left - 1) out.push('能力名がバーに被る ' + sp.textContent) } })
    const d = document.getElementById('detail'); if (d && d.offsetParent) { const r = d.getBoundingClientRect(); const pr = d.parentElement.getBoundingClientRect(); if (false) out.push('説明が長い scroll ' + d.scrollHeight + '>' + d.clientHeight); if (r.bottom > innerHeight - 2) out.push('説明の下端 ' + Math.round(r.bottom)) }
    return out.slice(0, 6).map(x => tag + ' ' + x)
  }, tag)
  await p.click('#nav button[data-pg="gear"]'); await wait(400)
  const keys = await p.evaluate(() => [...document.querySelectorAll('.slot')].map(d => d.dataset.slot))
  let worst = { len: 0 }
  for (const k of keys) {
    const n = await p.evaluate(k => { const sl = document.querySelector(`.slot[data-slot="${k}"]`); return 20 }, k)
    for (let i = 0; i < 16; i++) {
      await p.click(`.slot[data-slot="${k}"] .arw[data-d="1"]`); await wait(60)
      const r = await chk(`${nm} gear ${k}#${i}`); r.forEach(x => bad.push(x))
      const len = await p.evaluate(() => document.getElementById('detail').textContent.length)
      if (len > worst.len) worst = { len, k, i }
    }
  }
  // 最長の説明（必殺）の画面を撮る
  await p.click(`.slot[data-slot="sp"] .slot-body`); await wait(200)
  await p.screenshot({ path: `shots/en_${TAG}${nm}_gear_sp.png` })
  for (const pg of ['grow', 'rec', 'set', 'home']) {
    await p.click(`#nav button[data-pg="${pg}"]`); await wait(300)
    ;(await chk(`${nm} ${pg}`)).forEach(x => bad.push(x))
    await p.screenshot({ path: `shots/en_${TAG}${nm}_${pg}.png` })
  }
  // 設定: 言語を切り替えても枠外が出ない
  await p.click('#nav button[data-pg="set"]'); await wait(200)
  const other = TAG ? 'ja' : 'en'
  await p.click(`#langSeg button[data-l="${other}"]`); await wait(300)
  ;(await chk(`${nm} set→${other}`)).forEach(x => bad.push(x))
  await p.screenshot({ path: `shots/en_${TAG}${nm}_set_switched.png` })
  console.log(nm, 'errs', JSON.stringify(errs), 'worst detail', JSON.stringify(worst))
  await b.close()
}
console.log('問題', bad.length); bad.forEach(x => console.log(' ', x))
