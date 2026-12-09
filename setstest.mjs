// 編成の保存の検査（2026-12-09 v=61）。node setstest.mjs
import { open, wait } from './lib.mjs'
const SIZES = [['pc', 1280, 720, false], ['tate', 390, 844, true], ['yoko', 844, 390, true], ['small', 360, 640, true]]
let fail = 0; const ok = (c, m) => { console.log(c ? 'OK ' : 'NG ', m); if (!c) fail++ }
for (const [nm, w, h, mobile] of SIZES) {
  const { b, p, errs } = await open('http://localhost:5393/?lv=10', { w, h, mobile, keepMode: true })
  await p.evaluate(() => { localStorage.setItem('koma-hint', '1'); localStorage.removeItem('koma-prof'); localStorage.removeItem('koma-pick2') })
  await p.reload(); await p.waitForFunction(() => window.__kbReady === true, null, { timeout: 180000 })
  await p.click('#btnPlay'); await wait(600)
  const pr = () => p.evaluate(() => JSON.parse(localStorage.getItem('koma-prof')))
  const pk = () => p.evaluate(() => JSON.parse(localStorage.getItem('koma-pick2')))
  await p.click('#nav button[data-pg="gear"]'); await wait(500)
  const over = () => p.evaluate(() => { const bad = []; for (const e of document.querySelectorAll('#hub .pg.on *')) { if (!e.offsetParent) continue; const r = e.getBoundingClientRect(); if (r.width && (r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < -1 || r.top < -1)) bad.push((e.id || e.className.baseVal || e.className || e.tagName) + ` ${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}`) } return bad.slice(0, 6) })
  // 空の枠を押す→選ぶだけ。保存で入る
  await p.click('#sets .set-chip[data-i="0"]'); await p.click('#sets [data-a="save"]'); await wait(200)
  const a = (await pk()); let s = (await pr()).sets
  ok(s[0] && JSON.stringify(s[0].p) === JSON.stringify(a) && s[0].n === '編成1', nm + ' 保存（空の枠）')
  // 装備を変えて枠2に保存→枠1を呼ぶと戻る
  await p.click('.slot[data-slot="top"] .arw[data-d="1"]'); await p.click('.slot[data-slot="sp"] .arw[data-d="1"]'); await wait(300)
  const b2 = await pk(); ok(JSON.stringify(b2) !== JSON.stringify(a), nm + ' 装備を変えた')
  await p.click('#sets .set-chip[data-i="1"]'); await p.click('#sets [data-a="save"]'); await wait(200)
  await p.click('#sets .set-chip[data-i="0"]'); await wait(400)
  ok(JSON.stringify(await pk()) === JSON.stringify(a), nm + ' 呼び出し')
  // 上書きは2回押す
  await p.click('.slot[data-slot="leg"] .arw[data-d="1"]'); await wait(200)
  await p.click('#sets [data-a="save"]'); await wait(100)
  ok(JSON.stringify((await pr()).sets[0].p) === JSON.stringify(a), nm + ' 上書きは1回目では変わらない')
  await p.click('#sets [data-a="save"]'); await wait(200)
  ok(JSON.stringify((await pr()).sets[0].p) === JSON.stringify(await pk()), nm + ' 2回目で上書き')
  // 名前
  await p.click('#sets [data-a="name"]'); await p.fill('#setName', '速攻型'); await p.click('#sets [data-a="ok"]'); await wait(200)
  ok((await pr()).sets[0].n === '速攻型', nm + ' 名前')
  await p.click('#sets [data-a="name"]'); await p.fill('#setName', '<b>あ</b>長すぎる名前ですよ'); await p.click('#sets [data-a="ok"]'); await wait(200)
  const nn = (await pr()).sets[0].n; ok(nn.length <= 6 && !/[<>]/.test(nn), nm + ' 名前の長さと記号 ' + nn)
  // 未解放のパーツを含む枠は呼べない（保存値を書き換えて Lv を下げる）
  await p.evaluate(() => { const x = JSON.parse(localStorage.getItem('koma-prof')); x.sets[2] = { n: '未解放', p: { top: 4, core: 3, leg: 3, dir: 1, sp: 5, pas: 12 } }; x.xp = 0; localStorage.setItem('koma-prof', JSON.stringify(x)) })
  await p.goto('http://localhost:5393/?lv=1'); await p.waitForFunction(() => window.__kbReady === true, null, { timeout: 180000 }); await p.click('#btnPlay'); await wait(500)
  await p.click('#nav button[data-pg="gear"]'); await wait(300)
  const before = await pk(); await p.click('#sets .set-chip[data-i="2"]'); await wait(300)
  ok(JSON.stringify(await pk()) === JSON.stringify(before), nm + ' 未解放の枠は呼べない')
  ok(await p.evaluate(() => document.querySelector('#sets .set-chip[data-i="2"]').classList.contains('lock')), nm + ' 錠の見た目')
  const o1 = await over(); ok(o1.length === 0, nm + ' 装備ページのはみ出し ' + JSON.stringify(o1))
  await p.screenshot({ path: `shots/sets_${nm}_gear.png` })
  // ホームで呼べる
  await p.click('#nav button[data-pg="home"]'); await wait(400)
  await p.click('#homeSets .set-chip[data-i="0"]'); await wait(300)
  ok(JSON.stringify(await pk()) === JSON.stringify((await pr()).sets[0].p), nm + ' ホームから呼べる')
  const o2 = await over(); ok(o2.length === 0, nm + ' ホームのはみ出し ' + JSON.stringify(o2))
  await p.screenshot({ path: `shots/sets_${nm}_home.png` })
  ok(errs.length === 0, nm + ' エラー0 ' + JSON.stringify(errs))
  await b.close()
}
console.log(fail ? 'FAIL ' + fail : 'ALL OK'); process.exit(fail ? 1 : 0)
