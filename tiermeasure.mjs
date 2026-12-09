// 勝ち抜き戦の階級ごとの難しさ（自動操作の自分・人より強い）。node tiermeasure.mjs [回数] [url]
// 各試合の勝率・平均秒・自分が倒した数・場外の数を出す
import { open, wait } from './lib.mjs'
const N = +(process.argv[2] || 4), url = process.argv[3] || 'http://localhost:5393/?lv=10'
const { b, p, errs } = await open(url, { w: 480, h: 270 })
await p.click('#btnPlay'); await wait(200)
if (process.env.BOSSOFF) await p.evaluate(() => { window.__bossoff = true })   // 技を止めた比べ用
if (process.env.PMOD) await p.evaluate(v => { window.__pmod = v }, process.env.PMOD)   // 例 PMOD=1.15,1.15,1.15,1（強化の途中）
const rows = []
const ONLY = process.env.ONLY ? process.env.ONLY.split(' ').map(x => x.split('-').map(Number)) : null   // 例 ONLY='1-0 1-2'
for (let t = 0; t < 5; t++) for (let s = 0; s < 3; s++) {
  if (ONLY && !ONLY.some(([a, c]) => a === t && c === s)) continue
  let win = 0, done = 0, secs = 0, kos = 0, outs = 0
  for (let i = 0; i < N; i++) {
    await p.evaluate(({ t, s }) => {
      const mt = KB_T.tierMatch(t, s); KB.result = null; KB.events.length = 0
      KB.send('cpuclear'); KB.send('bossoff|' + (window.__bossoff ? 1 : 0)); KB.send('stage|' + mt.st); KB.send('cpureact|' + mt.r); KB.send('cpuspin|' + mt.s)
      if (mt.boss) KB.send(`cpuset|1,${mt.boss.p.join(',')},${mt.boss.s}`)
      KB.send('pmod|' + (window.__pmod || '1,1,1,1')); KB.send('practice|0,0'); KB.send(`start|0,0,0,${mt.c},0,0,-1`)
    }, { t, s })
    await p.waitForFunction(() => window.KB.state && window.KB.state.ph === 'count', null, { timeout: 60000 })
    await wait(100)
    await p.evaluate(() => { KB.send('auto|1'); KB.send('timescale|4') })
    try { await p.waitForFunction(() => window.KB.result, null, { timeout: 400000 }) } catch (e) { continue }
    const r = await p.evaluate(() => KB.result)
    done++; if (r.win) win++; secs += r.time; kos += r.kos; outs += r.koOut
  }
  const row = { t, s, N: done, win: Math.round(win / done * 100), sec: Math.round(secs / done), kos: +(kos / done).toFixed(1), outs }
  rows.push(row); console.log(JSON.stringify(row))
}
console.log('errs', JSON.stringify(errs))
await b.close()
