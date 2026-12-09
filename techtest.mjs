// 慣れてから知らせる技とブロンズの傷みの検査（2026-12-09 v=67）
// ブロンズのボスに勝つ → 結果に「新しい技」・スマホは踏ん張りボタンが出る。シルバーで負けると傷む（前のとおり）
// node techtest.mjs [url] [WxH] [touch]
import { open, wait } from './lib.mjs'
const url = process.argv[2] || 'http://localhost:5393/'
const [W, H] = (process.argv[3] || '1280x720').split('x').map(Number)
const mobile = process.argv[4] === 'touch'
const { b, p, errs } = await open(url, { w: W, h: H, mobile, keepMode: true, tut: true })
const NG = []; const ok = (c, m) => { console.log((c ? 'OK ' : 'NG ') + m); if (!c) NG.push(m) }
const click = async sel => { if (mobile) await p.tap(sel); else await p.click(sel) }
await p.evaluate(() => { localStorage.setItem('koma-tut', '1'); localStorage.setItem('koma-prof', JSON.stringify({ xp: 0, win: 0, lose: 0, lt: 0, ls: 2, coin: 0 })) })
await p.reload(); await p.waitForFunction(() => window.__kbReady === true, null, { timeout: 120000 })
await click('#btnPlay'); await wait(300)
ok(await p.evaluate(() => KB.screen === 'hub'), '済みならホームへ')
ok(await p.evaluate(() => document.body.classList.contains('tech0')), '最初は踏ん張りを隠す印')
async function fight(win) {
  for (let i = 0; i < 6; i++) {
    await p.evaluate(() => { KB.result = null })
    await click('#btnFight')
    await p.waitForFunction(() => KB.state && KB.state.ph === 'count', null, { timeout: 60000 })
    await wait(100)
    await p.evaluate(w => { if (w) KB.send('auto|1'); KB.send('timescale|4') }, win)
    await p.waitForFunction(() => KB.result, null, { timeout: 400000 })
    const r = await p.evaluate(() => ({ win: KB.result.win, ldr: document.getElementById('rsLdr').innerText, dmg: !document.getElementById('rsDmg').hidden, prof: JSON.parse(localStorage.getItem('koma-prof')), tech: localStorage.getItem('koma-tech') }))
    if (!!r.win === win) return r
    await click('#btnHome'); await wait(300)
  }
  return null
}
const r1 = await fight(true)
console.log('boss', JSON.stringify(r1 && { ldr: r1.ldr, tech: r1.tech }))
ok(r1 && /新しい技/.test(r1.ldr) && (mobile ? /踏ん張り/.test(r1.ldr) : /Shift2回/.test(r1.ldr)), 'ブロンズ突破で 新しい技 が出る')
ok(r1 && r1.tech === '1', '知らせた段を保存')
await p.screenshot({ path: `shots/tech_${W}x${H}${mobile ? 't' : ''}.png` })
await click('#btnHome'); await wait(300)
ok(await p.evaluate(() => !document.body.classList.contains('tech0')), '突破の後は踏ん張りを出す')
const r2 = await fight(false)
console.log('silver', JSON.stringify(r2 && { dmg: r2.dmg, pdmg: r2.prof.dmg, lt: r2.prof.lt }))
ok(r2 && r2.prof.dmg === true && r2.dmg, 'シルバーで負けると傷む（前のとおり）')
ok(errs.length === 0, `エラー ${errs.length} ${errs.slice(0, 3).join(' | ')}`)
console.log(NG.length ? `NG ${NG.length}` : 'ALL OK')
await b.close()
