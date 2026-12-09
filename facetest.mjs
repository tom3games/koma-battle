// 顔づくりの検査（2026-12-09 v=61）。node facetest.mjs [url]
import { open, wait } from './lib.mjs'
const base = process.argv[2] || 'http://localhost:5393/?lv=4'
const SIZES = [['pc', 1280, 720, false], ['tate', 390, 844, true], ['yoko', 844, 390, true], ['small', 360, 640, true]]
let fail = 0
for (const [nm, w, h, mobile] of SIZES) {
  const { b, p, errs } = await open(base, { w, h, mobile, keepMode: true })
  await p.evaluate(() => { localStorage.setItem('koma-hint', '1'); localStorage.removeItem('koma-prof') })
  await p.reload(); await p.waitForFunction(() => window.__kbReady === true, null, { timeout: 180000 })
  await p.click('#btnPlay'); await wait(600)
  if (nm === 'pc') {
    // 全パーツ×いくつかの土台＋ランダム400通りで、各パーツの枠が顔の枠 0〜100% の中・画像が全部読める・同じ高さの枠
    const r = await p.evaluate(async () => {
      const C = Face.COUNTS, bad = [], urls = new Set(), host = document.createElement('div'); host.style.cssText = 'position:fixed;left:0;top:0;width:200px;height:200px;opacity:0'; document.body.appendChild(host)
      const chk = f => {
        host.innerHTML = Face.html(f, 'face'); const root = host.firstChild, R = root.getBoundingClientRect(); let o = null
        if (root.children.length < 6) o = 'layers ' + root.children.length
        root.querySelectorAll('i').forEach(e => {
          const m = /url\(([^)]+)\)/.exec(e.getAttribute('style')); if (m) urls.add(m[1])
          const b = e.getBoundingClientRect()
          if (b.left < R.left - 0.6 || b.top < R.top - 0.6 || b.right > R.right + 0.6 || b.bottom > R.bottom + 0.6 || b.width < 2 || b.height < 2) o = o || JSON.stringify(f) + ' ' + Math.round(b.left - R.left) + ',' + Math.round(b.top - R.top) + ',' + Math.round(b.width) + ',' + Math.round(b.height)
        })
        if (o) bad.push(o)
      }
      let n = 0
      for (const k in C) for (let i = 0; i < C[k]; i++) for (const bs of [Face.DEFAULT, { v: 2, s: 3, e: 4, b: 6, m: 2, d: 6, h: 3, a: 2, sk: 5, hc: 5 }, { v: 2, s: 4, e: 7, b: 2, m: 4, d: 5, h: 5, a: 5, sk: 0, hc: 7 }]) { chk(Object.assign({}, bs, { [k]: i })); n++ }
      for (let i = 0; i < 400; i++) { chk(Face.random()); n++ }
      // 画像が全部読める
      const miss = []
      await Promise.all([...urls].map(u => new Promise(res => { const im = new Image(); im.onload = () => { if (!im.naturalWidth) miss.push(u); res() }; im.onerror = () => { miss.push(u); res() }; im.src = u })))
      // 壊れた保存値・古い（v 無し）保存は既定の顔
      const nb = Face.norm({ v: 2, s: 99, e: -3, b: 'x', m: null, h: 1.7 }), old = Face.norm({ s: 3, e: 4 })
      return { n, bad: bad.slice(0, 5), nb, miss: miss.slice(0, 5), urls: urls.size, old: old.v === 2 && old.s === Face.DEFAULT.s && old.e === Face.DEFAULT.e }
    })
    console.log('組み合わせ', r.n, 'はみ出し', r.bad.length, JSON.stringify(r.bad), '画像', r.urls, '読めない', r.miss.length, JSON.stringify(r.miss), '壊れた値', JSON.stringify(r.nb), '古い保存→既定', r.old)
    if (r.bad.length || r.miss.length || !r.old) fail++
  }
  const over = () => p.evaluate(() => {
    const bad = []
    for (const e of document.querySelectorAll('#hub .pg.on *, #hdr, #nav')) {
      if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') continue
      const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue
      if (e.closest('.fc-opts') && e.closest('.fc-opts') !== e) continue
      if (r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < -1 || r.top < -1) bad.push((e.id || e.className.baseVal || e.className || e.tagName) + ` ${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}`)
    }
    const c = document.querySelector('.face-card'), o = document.querySelector('.fc-opts'), t = document.querySelector('#fcTabs'), pv = document.querySelector('.fc-big')
    const R = e => e.getBoundingClientRect()
    if (c && c.offsetParent) { if (R(t).bottom > R(o).top + 1) bad.push('タブと一覧が重なる'); if (R(o).bottom > R(c).bottom + 1) bad.push('一覧が箱から出る'); if (R(pv).width < 70) bad.push('見本が小さい ' + R(pv).width); if (R(o).height < 90) bad.push('一覧が低い ' + Math.round(R(o).height)) }
    return bad.slice(0, 8)
  })
  await p.click('#nav button[data-pg="set"]'); await wait(400)
  await p.screenshot({ path: `shots/face_${nm}_set0.png` }); console.log(nm, 'set', JSON.stringify(await over()))
  await p.click('#icEdit'); await wait(400)
  const tabs = await p.$$eval('#fcTabs button', bs => bs.map(b => b.dataset.k))
  for (const k of tabs) {
    await p.click(`#fcTabs button[data-k="${k}"]`); await wait(120)
    const o = await over(); if (o.length) { fail++; console.log(nm, k, JSON.stringify(o)) }
    if (['s', 'hc', 'pre'].includes(k) || nm === 'pc' && k === 'd') await p.screenshot({ path: `shots/face_${nm}_${k}.png` })
  }
  // 選ぶ→ヘッダに出る・保存される・ランダム・おまかせに戻す
  await p.click('#fcTabs button[data-k="d"]'); await p.click('#fcOpts button:nth-child(6)'); await wait(100)
  await p.click('#fcRand'); await wait(100)
  const st = await p.evaluate(() => ({ prof: JSON.parse(localStorage.getItem('koma-prof')), hdr: document.querySelector('#plAva .fa') ? 1 : 0 }))
  console.log(nm, 'fo', st.prof.fo, JSON.stringify(st.prof.face), 'ヘッダ顔', st.hdr); if (!st.prof.fo || !st.hdr) fail++
  await p.screenshot({ path: `shots/face_${nm}_rand.png` })
  // 一覧が指でスクロールできる（タッチ端末）
  if (mobile) {
    const cdp = await p.context().newCDPSession(p)
    const info = await p.evaluate(() => { const o = document.querySelector('.fc-opts'); return { sh: o.scrollHeight, ch: o.clientHeight } })
    if (info.sh > info.ch + 4) {
      const r = await p.evaluate(() => { const b = document.querySelector('.fc-opts').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height - 20, h: b.height } })
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x, y: r.y }] })
      for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: r.x, y: r.y - i * 12 }] })
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(300)
      const sc = await p.evaluate(() => document.querySelector('.fc-opts').scrollTop); console.log(nm, '指スクロール', sc); if (sc < 5) fail++
    } else console.log(nm, 'スクロール不要', info.sh, info.ch)
  }
  await p.click('#fcTabs button[data-k="pre"]'); await p.click('#fcOpts button:nth-child(3)'); await wait(100)
  const st2 = await p.evaluate(() => ({ fo: JSON.parse(localStorage.getItem('koma-prof')).fo, ic: JSON.parse(localStorage.getItem('koma-prof')).icon, img: !!document.querySelector('#plAva img') }))
  console.log(nm, 'おまかせ', JSON.stringify(st2)); if (st2.fo || st2.ic !== 2 || !st2.img) fail++
  await p.click('#fcBack'); await wait(300)
  await p.reload(); await p.waitForFunction(() => window.__kbReady === true, null, { timeout: 180000 }); await p.click('#btnPlay'); await wait(500)
  console.log(nm, '再読込後ヘッダ img', await p.evaluate(() => !!document.querySelector('#plAva img')))
  console.log(nm, 'errs', JSON.stringify(errs)); if (errs.length) fail++
  await b.close()
}
console.log(fail ? 'FAIL ' + fail : 'ALL OK')
process.exit(fail ? 1 : 0)
