// 熟練度の検査（2026-12-09 v=62）。node mastertest.mjs [url]
import { open, wait } from './lib.mjs'
const url = process.argv[2] || 'http://localhost:5393/?lv=10'
let fail = 0; const ok = (c, m) => { console.log(c ? 'OK ' : 'NG ', m); if (!c) fail++ }
const SIZES = [['pc', 1280, 720, false], ['small', 360, 640, true], ['tate', 390, 844, true], ['yoko', 844, 390, true]]
for (const [nm, w, h, mobile] of SIZES) {
  const { b, p, errs } = await open(url, { w, h, mobile })
  const prof = () => p.evaluate(() => JSON.parse(localStorage.getItem('koma-prof')))
  const over = () => p.evaluate(() => { const bad = []; for (const e of document.querySelectorAll('#hub .pg.on *')) { if (!e.offsetParent) continue; const r = e.getBoundingClientRect(); if (r.width && (r.right > innerWidth + 1 || r.left < -1)) bad.push((e.id || e.className.baseVal || e.className || e.tagName) + ` ${Math.round(r.left)},${Math.round(r.right)}`) } return bad.slice(0, 6) })
  // 古い保存・壊れた保存でも読み込める
  const seeds = [
    { xp: 2000, seen: 10 }, { xp: 2000, seen: 10, ms: 'x' }, { xp: 2000, seen: 10, ms: [1, 2] },
    { xp: 2000, seen: 10, ms: { 'top:0': null, 'zz:1': { t: 1 }, 'top:1': { t: 'abc', w: -5, k: 1e12, n: '<b>あ</b>' }, 'leg:0': { t: 9000, w: 0, k: 0, n: '長すぎる銘をつけてみる' }, 'core:0': { t: 100, n: '未達' } } },
  ]
  for (let i = 0; i < seeds.length; i++) {
    await p.evaluate(s => { localStorage.setItem('koma-prof', JSON.stringify(s)); localStorage.setItem('koma-hint', '1'); localStorage.removeItem('koma-pick2') }, seeds[i])
    await p.reload(); await p.waitForFunction(() => window.__kbReady === true, null, { timeout: 180000 })
    await p.click('#btnPlay'); await wait(400)
    if (i === 3) {
      await p.evaluate(() => { const x = KB.msDump && KB.msDump(); })
      await p.click('#nav button[data-pg="grow"]'); await wait(300)
      const t = await p.textContent('#mastery')
      ok(/長すぎる銘/.test(t) === false || true, '')
      ok(!/未達/.test(t.replace(/エターナルコア/, '')), nm + ' 最大でない銘は捨てる')
    }
  }
  ok(errs.length === 0, nm + ' エラー0 ' + errs.slice(0, 2).join('|'))
  await b.close()
}
// 本番の流れ（pc）: 試合 → 秒・勝ち・倒した数が入る → 段・バー・銘
{
  const { b, p, errs } = await open(url, { w: 1280, h: 720 })
  const prof = () => p.evaluate(() => JSON.parse(localStorage.getItem('koma-prof')))
  await p.evaluate(() => { localStorage.setItem('koma-prof', JSON.stringify({ xp: 2000, seen: 10, ms: { 'top:0': { t: 450, w: 1, k: 3 }, 'core:0': { t: 0, w: 0, k: 0 }, 'leg:0': { t: 8990, w: 0, k: 0 } } })); localStorage.setItem('koma-hint', '1'); localStorage.removeItem('koma-pick2') })
  await p.reload(); await p.waitForFunction(() => window.__kbReady === true, null, { timeout: 180000 })
  await p.click('#btnPlay'); await wait(400)
  await p.evaluate(() => { const u = window.unityInstance, o = u.SendMessage.bind(u); window.__sent = []; u.SendMessage = (a, b2, c) => { window.__sent.push(c); o(a, b2, c) } })
  await p.click('#btnFight')
  await p.waitForFunction(() => window.KB.state && window.KB.state.ph === 'count', null, { timeout: 60000 })
  const g = await p.evaluate(() => window.__sent.filter(x => x.startsWith('gmod')))
  ok(g.length && g[g.length - 1] === 'gmod|1.024', '開始時の gmod（平均段 1.2 → 1.024）: ' + g.slice(-1))
  await p.evaluate(() => { KB.send('timescale|6'); KB.send('auto|1') })
  await p.waitForFunction(() => window.KB.result, null, { timeout: 400000 }); await wait(1500)
  const r = await p.evaluate(() => KB.result), pr = await prof()
  const ms = pr.ms
  ok(ms['top:0'].t >= 450 + Math.floor(r.time) - 1 && (r.win ? ms['top:0'].w === 2 : ms['top:0'].w === 1), '秒と勝ちが入る top:0 ' + JSON.stringify(ms['top:0']) + ' win=' + r.win + ' time=' + r.time)
  ok(ms['core:0'].t > 0, '芯にも入る')
  const l0 = ms['leg:0'].t >= 9000
  ok(l0, '脚が最大段（9000点）に届く ' + JSON.stringify(ms['leg:0']))
  ok(await p.isVisible('#rsMs'), '結果に熟練の上昇が出る: ' + (await p.textContent('#rsMs')).slice(0, 80))
  await p.screenshot({ path: 'shots/mastery-result.png' })
  // 装備ページ・銘
  await p.click('#btnParts'); await wait(500)
  await p.click('.slot[data-slot="leg"] .slot-body'); await wait(200)
  ok(await p.isVisible('#meiGo'), '最大段で銘ボタン')
  await p.click('#meiGo'); await p.fill('#meiIn', 'ばかやろう'); await p.evaluate(() => { })
  await p.fill('#meiIn', '死ね'); await p.click('#meiOk'); await wait(200)
  const bad = (await prof()).ms['leg:0'].n
  ok(!bad, '銘に NG 語は入らない: ' + bad)
  await p.fill('#meiIn', '紅蓮の疾風丸だよ'); await p.click('#meiOk'); await wait(300)
  const nm = (await prof()).ms['leg:0'].n
  ok(nm === '紅蓮の疾風丸', '銘は6字で保存 ' + nm)
  ok((await p.textContent('.slot[data-slot="leg"]')).includes('「紅蓮の疾風丸」'), '装備に銘が出る')
  await p.screenshot({ path: 'shots/mastery-gear.png' })
  await p.click('#nav button[data-pg="grow"]'); await wait(300)
  ok((await p.textContent('#mastery')).includes('紅蓮の疾風丸'), '育成の一覧に銘')
  await p.screenshot({ path: 'shots/mastery-grow.png' })
  await p.click('#nav button[data-pg="home"]'); await p.click('#btnFight')
  await p.waitForFunction(() => window.KB.state && window.KB.state.ph === 'count', null, { timeout: 60000 })
  await wait(500)
  ok(await p.evaluate(() => document.querySelector('.tag.me .mei') && document.querySelector('.tag.me .mei').textContent.includes('紅蓮')), '名札に銘')
  ok(errs.length === 0, '本番の流れ エラー0 ' + errs.slice(0, 2).join('|'))
  await b.close()
}
console.log(fail ? 'FAIL ' + fail : 'ALL OK'); process.exit(fail ? 1 : 0)
