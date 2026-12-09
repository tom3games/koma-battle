// 勝ち抜き戦・挑戦の検査（2026-12-09）。node laddertest.mjs [url]
// 1) 初めては勝ち抜き戦が選ばれていてブロンズ級 1/3 が出る 2) 自動で3戦（負けたらやり直し）してブロンズ級を突破する
// 3) ボス戦で 1 番の名札がボスの名前・boss の印 4) 自由対戦に戻すとステージと CPU の指定が消える 5) 挑戦が記録されて挑戦のページに出る
import { open, wait } from './lib.mjs'
const url = process.argv[2] || 'http://localhost:5393/?lv=10'
const { b, p, errs } = await open(url, { w: 1280, h: 720, keepMode: true })
const EN = /lang=en/.test(url)   // 英語の検査は URL に lang=en を付ける
const fails = []
const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'OK  ' : 'NG  ') + m) }
await p.click('#btnPlay'); await wait(300)
ok(await p.evaluate(() => document.querySelector('#modeSeg .on').dataset.m) === 'ladder', '最初は勝ち抜き戦')
ok((EN ? /Bronze Tier/ : /ブロンズ級/).test(await p.textContent('#ldrBox')), 'ブロンズ級が出る')
ok(await p.isHidden('#selVs'), '勝ち抜き戦では相手の数を選ばない')
async function play(maxTries = 6) {
  for (let i = 0; i < maxTries; i++) {
    const before = await p.evaluate(() => ({ lt: 0, ls: 0, ...JSON.parse(localStorage.getItem('koma-prof') || '{}') }))
    await p.evaluate(() => { KB.result = null; KB.events.length = 0 })
    await p.click('#btnFight')
    await p.waitForFunction(() => window.KB.state && window.KB.state.ph === 'count', null, { timeout: 60000 })
    const m = await p.evaluate(() => KB.match)
    await wait(100)
    await p.evaluate(() => { KB.send('auto|1'); KB.send('timescale|4') })
    if (m.boss) {
      await p.waitForFunction(() => document.querySelector('.tag.boss'), null, { timeout: 30000 }).catch(() => {})
      ok(await p.evaluate(en => { const t = document.querySelector('.tag.boss span'); return t && t.textContent === (en ? 'Steel Baron' : 'スティール・バロン') }, EN), 'ボス戦で名札がボスの名前')
    }
    await p.waitForFunction(() => window.KB.result, null, { timeout: 400000 })
    const r = await p.evaluate(() => ({ ...KB.result, ldr: document.querySelector('#rsLdr').textContent, again: document.querySelector('#btnAgain').textContent, ach: document.querySelector('#rsAch').textContent, prof: JSON.parse(localStorage.getItem('koma-prof')) }))
    console.log(`  試合 ${m.t}-${m.step} 相手${m.c} ${r.win ? '勝ち' : '負け'} ${Math.round(r.time)}秒 kos=${r.kos} out=${r.koOut} | ${r.ldr} | ボタン「${r.again}」 | ${r.ach}`)
    ok(typeof r.kos === 'number' && typeof r.koOut === 'number', 'end に kos と koOut がある')
    if (r.win) ok(r.prof.lt * 3 + r.prof.ls === before.lt * 3 + before.ls + 1, '勝つと1つ進む')
    else ok(r.prof.lt === before.lt && r.prof.ls === before.ls, '負けると同じ試合のまま')
    await p.click('#btnHome'); await wait(300)
    if (r.win) return r
  }
  return null
}
for (let s = 0; s < 3; s++) { const r = await play(); ok(!!r, `ブロンズ ${s + 1}戦目を勝ち抜けた`); if (!r) break }
const prof = await p.evaluate(() => JSON.parse(localStorage.getItem('koma-prof')))
ok(prof.lt === 1 && prof.ls === 0, 'ブロンズ級を突破してシルバー級へ')
ok((EN ? /Silver Tier/ : /シルバー級/).test(await p.textContent('#ldrBox')), 'ホームにシルバー級')
ok(Object.keys(prof.ach || {}).length >= 1, '挑戦が1つ以上記録された: ' + Object.keys(prof.ach || {}).join(','))
// 自由対戦へ戻すと指定が消える
await p.click('#modeSeg button[data-m="free"]'); await wait(200)
ok(await p.isVisible('#selVs'), '自由対戦では相手の数を選べる')
const sent = []
await p.evaluate(() => { const u = window.unityInstance, o = u.SendMessage.bind(u); window.__sent = []; u.SendMessage = (a, b2, c) => { window.__sent.push(c); o(a, b2, c) }; KB.result = null })
await p.evaluate(() => KB.startMatch()); await wait(300)
const s2 = await p.evaluate(() => window.__sent.concat())
ok(await p.evaluate(() => KB.match === null), '自由対戦は勝ち抜き戦の情報なし')
ok(await p.evaluate(() => !document.querySelector('.tag.boss')), '自由対戦にボスの名札なし')
console.log('  送った命令', s2.join(' / '))
ok(s2[0] !== undefined && s2.includes('cpuclear') && s2.includes('stage|-1'), '自由対戦に戻すと cpuclear と stage|-1 を送る')
// 挑戦のページ
await p.evaluate(() => { KB.send('auto|1'); KB.send('timescale|4') })
await p.waitForFunction(() => window.KB.result, null, { timeout: 400000 }).catch(() => {})
await p.click('#btnHome'); await wait(200)
await p.click('#nav button[data-pg="rec"]'); await wait(400)
ok((await p.$$('#achList li.done')).length >= 1, '挑戦のページに達成が出る')
ok((await p.$$('#tierList li.done')).length === 1, '階級の一覧でブロンズが突破')
await p.screenshot({ path: 'shots/ladder_rec.png' })
console.log('errs', errs)
ok(errs.length === 0, 'エラーなし')
console.log(fails.length ? `FAIL ${fails.length}` : 'ALL OK')
await b.close()
process.exit(fails.length ? 1 : 0)
