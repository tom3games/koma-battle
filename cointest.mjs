// コイン・修理・強化・アイコンの検査（2026-12-09）。node cointest.mjs [url]
// 2026-12-09 v=67 からブロンズ級（自由対戦はブロンズ突破まで）では傷まないので lt: 1（シルバー）で始める
// 1) 負けるとコインが入り、パーツが傷む（結果に修理の帯） 2) 傷んだまま始めると自分のパーツの耐久が7割から
// 3) 修理でコインが減って傷みが消え、次は満タンから 4) 強化でコインが減り段が上がり、pmod の倍率が上がる 5) アイコンを選ぶと見出しの絵が変わる
import { open, wait } from './lib.mjs'
const url = process.argv[2] || 'http://localhost:5393/?lv=10'
const { b, p, errs } = await open(url, { w: 1280, h: 720 })
const fails = []
const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'OK  ' : 'NG  ') + m) }
const prof = () => p.evaluate(() => JSON.parse(localStorage.getItem('koma-prof') || '{}'))
await p.evaluate(() => { localStorage.setItem('koma-prof', JSON.stringify({ xp: 2000, seen: 10, coin: 500, lt: 1 })); localStorage.setItem('koma-mode', 'free') })
await p.reload(); await p.waitForFunction(() => window.__kbReady === true, null, { timeout: 180000 })
await p.click('#btnPlay'); await wait(300)
ok((await p.textContent('#plCoin')) === '500', '見出しにコイン 500')
await p.evaluate(() => { const u = window.unityInstance, o = u.SendMessage.bind(u); window.__sent = []; u.SendMessage = (a, b2, c) => { window.__sent.push(c); o(a, b2, c) } })
async function fight(lose) {
  await p.evaluate(() => { KB.result = null })
  await p.click('#btnFight')
  await p.waitForFunction(() => window.KB.state && window.KB.state.ph === 'count', null, { timeout: 60000 })
  await wait(200)
  const me = await p.evaluate(() => KB.state.k.find(k => k.i === 0))
  await p.evaluate(l => { KB.send('timescale|6'); KB.send(l ? 'auto|0' : 'auto|1') }, lose)
  if (lose) {   // 試合が始まったら自分を場外の下へ落とす
    await p.waitForFunction(() => window.KB.state && window.KB.state.ph === 'fight', null, { timeout: 60000 })
    await p.evaluate(() => KB.send('tp|0,-30,40,0,0,0,0'))
  }
  await p.waitForFunction(() => window.KB.result, null, { timeout: 400000 })
  await wait(1500)
  return { me, r: await p.evaluate(() => KB.result) }
}
const c0 = (await prof()).coin
const f1 = await fight(true)
ok(!f1.r.win, '負けた（' + (f1.r.why || '') + '）')
const p1 = await prof()
ok(p1.coin > c0 && p1.coin - c0 === f1.r.coin, `負けてもコインが入る（+${f1.r.coin}）`)
ok(p1.dmg === true, '負けるとパーツが傷む')
ok(await p.isVisible('#rsDmg'), '結果に修理の帯が出る')
ok(f1.me.pb && f1.me.pb.every(v => v > 0.95), '傷む前の試合は耐久が満タンから: ' + JSON.stringify(f1.me.pb))
await p.click('#btnHome'); await wait(300)
ok(await p.isVisible('#homeFix'), 'ホームに修理の案内')
const f2 = await fight(true)
ok(f2.me.pb && f2.me.pb.every(v => v > 0.6 && v < 0.75), '傷んだまま始めると耐久7割から: ' + JSON.stringify(f2.me.pb))
const s2 = await p.evaluate(() => window.__sent.filter(x => x.startsWith('pmod')))
ok(s2.length && /,0\.7$/.test(s2[s2.length - 1]), 'pmod の最後が 0.7: ' + s2.slice(-1))
const c2 = (await prof()).coin
await p.click('#rsFix'); await wait(300)
const p3 = await prof()
ok(p3.dmg === false && p3.coin === c2 - 40, '修理で 40 コイン減って傷みが消える')
ok(await p.isHidden('#rsDmg'), '修理すると帯が消える')
await p.click('#btnHome'); await wait(300)
ok(await p.isHidden('#homeFix'), 'ホームの修理の案内が消える')
await p.click('#nav button[data-pg="grow"]'); await wait(400)
const c3 = (await prof()).coin
await p.click('#shop [data-up="atk"]'); await wait(200)
const p4 = await prof()
ok(p4.up && p4.up.atk === 1 && p4.coin === c3 - 80, '刃を研ぐ 1段で 80 コイン')
await p.screenshot({ path: 'shots/coin_grow.png' })
await p.click('#nav button[data-pg="home"]'); await wait(300)
await p.evaluate(() => { window.__sent.length = 0 })
const f3 = await fight(false)
const s3 = await p.evaluate(() => window.__sent.filter(x => x.startsWith('pmod')))
ok(s3[0] === 'pmod|1.030,1.000,1.000,1', '強化1段で攻撃 1.03 倍・修理済みで耐久 1: ' + s3[0])
ok(f3.me.pb && f3.me.pb.every(v => v > 0.95), '修理した後は満タンから')
await p.click('#btnHome'); await wait(200)
await p.click('#nav button[data-pg="set"]'); await wait(300)
await p.click('#icEdit'); await wait(200); await p.click('#fcTabs button[data-k="pre"]'); await p.click('#fcOpts button[data-i="3"]'); await wait(300)
ok((await p.getAttribute('#plAva img', 'src')).endsWith('i3.webp'), 'アイコンを選ぶと見出しが変わる')
ok((await prof()).icon === 3, 'アイコンが保存される')
const broken = await p.evaluate(() => [...document.querySelectorAll('#fcOpts img, #plAva img')].filter(i => !i.complete || !i.naturalWidth).length)
ok(broken === 0, 'アイコンの絵が全部読める')
await p.screenshot({ path: 'shots/coin_set.png' })
console.log('errs', JSON.stringify(errs))
ok(errs.length === 0, 'エラーなし')
console.log(fails.length ? `FAIL ${fails.length}` : 'ALL OK')
await b.close(); process.exit(fails.length ? 1 : 0)
