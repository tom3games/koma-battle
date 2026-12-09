// カメラ感度の検査（2026-12-09 v=62）。node senstest.mjs
import { open, wait } from './lib.mjs'
let fail = 0; const ok = (c, m) => { console.log(c ? 'OK ' : 'NG ', m); if (!c) fail++ }
for (const [nm, w, h, mobile] of [['pc', 1280, 720, false], ['small', 360, 640, true], ['yoko', 844, 390, true]]) {
  const { b, p, errs } = await open('http://localhost:5393/?lv=10', { w, h, mobile })
  await p.evaluate(() => { localStorage.setItem('koma-hint', '1'); localStorage.removeItem('koma-sens') })
  await p.reload(); await p.waitForFunction(() => window.__kbReady === true, null, { timeout: 180000 })
  await p.click('#btnPlay'); await wait(300)
  await p.click('#nav button[data-pg="set"]').catch(async () => { await p.click('#nav button:last-child') }); await wait(300)
  ok(await p.isVisible('#sensIn'), nm + ' 設定にスライダー')
  const over = await p.evaluate(() => { const r = document.querySelector('.sens-row').getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1 })
  ok(!over, nm + ' はみ出さない')
  ok(await p.inputValue('#sensIn') === '1' && (await p.textContent('#sensV')).startsWith('1.0'), nm + ' 初期 1.0')
  await p.evaluate(() => { const u = window.unityInstance, o = u.SendMessage.bind(u); window.__sent = []; u.SendMessage = (a, b2, c) => { window.__sent.push(c); o(a, b2, c) } })
  const measure = () => p.evaluate(async mobile => {
    window.__sent.length = 0
    if (mobile) {
      const zc = document.getElementById('camZone')
      const ev = (t, x, y) => zc.dispatchEvent(new PointerEvent(t, { pointerId: 7, clientX: x, clientY: y, bubbles: true }))
      ev('pointerdown', 100, 100); ev('pointermove', 120, 110); ev('pointerup', 120, 110)
      return window.__sent.filter(x => x.startsWith('tlook'))[0]
    }
    const c = document.querySelector('canvas'); Object.defineProperty(document, 'pointerLockElement', { get: () => c, configurable: true })
    document.dispatchEvent(new MouseEvent('mousemove', { movementX: 20, movementY: 10 }))
    await new Promise(r => setTimeout(r, 700))
    return window.__sent.filter(x => x.startsWith('look'))[0]
  }, mobile)
  await p.evaluate(() => { document.getElementById('sensIn').value = '1'; document.getElementById('sensIn').dispatchEvent(new Event('input')) })
  // 設定ページを出したまま測る（イベント直接）
  const a = await measure()
  await p.evaluate(() => { const i = document.getElementById('sensIn'); i.value = '2'; i.dispatchEvent(new Event('input')) })
  const c2 = await measure()
  await p.evaluate(() => { const i = document.getElementById('sensIn'); i.value = '0.5'; i.dispatchEvent(new Event('input')) })
  const c05 = await measure()
  console.log(nm, a, c2, c05)
  const n = s => (s || '').split('|')[1].split(',').map(Number)
  ok(a && n(a)[0] === 20 && n(a)[1] === 10, nm + ' 1.0倍 そのまま ' + a)
  ok(n(c2)[0] === 40 && n(c2)[1] === 20, nm + ' 2.0倍で倍 ' + c2)
  ok(n(c05)[0] === 10 && n(c05)[1] === 5, nm + ' 0.5倍で半分 ' + c05)
  ok((await p.evaluate(() => localStorage.getItem('koma-sens'))) === '0.5', nm + ' 保存')
  await p.reload(); await p.waitForFunction(() => window.__kbReady === true, null, { timeout: 180000 })
  ok(await p.evaluate(() => KB.sens()) === 0.5, nm + ' 読み込み後も 0.5')
  await p.evaluate(() => localStorage.setItem('koma-sens', 'abc')); await p.reload(); await p.waitForFunction(() => window.__kbReady === true, null, { timeout: 180000 })
  ok(await p.evaluate(() => KB.sens()) === 1, nm + ' 壊れた値は 1.0')
  ok(errs.length === 0, nm + ' エラー0 ' + errs[0])
  await b.close()
}
console.log(fail ? 'FAIL' : 'ALL OK'); process.exit(fail ? 1 : 0)
