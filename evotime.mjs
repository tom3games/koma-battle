// 極大ゲージが満タンになるまでの秒数（ゲーム内時間）。自動操作×CPU2・ボウル。variant: save（必殺を撃たず貯める）/ use（貯まるたびに撃つ）。node evotime.mjs <save|use> <試合数>
import { open, wait } from './lib.mjs'
const variant = process.argv[2], N = +process.argv[3]
const { b, p } = await open('http://localhost:5393/?lv=10', { w: 480, h: 270 })
await p.click('#btnPlay'); await wait(200)
await p.evaluate(() => document.querySelector('#vsPick button[data-n="2"]').click())
const traces = [], ends = []
for (let i = 0; i < N; i++) {
  await p.evaluate(() => { Object.assign(KB.pick, { top: 3, core: 4, leg: 4, dir: 0, sp: 0, pas: 0 }); KB.result = null; KB.events.length = 0; KB.send('stage|' + (Math.random() < 0.5 ? 0 : 2)); KB.startMatch() })
  await p.waitForFunction(() => window.KB.state && window.KB.state.ph === 'count', null, { timeout: 60000 }); await wait(100)
  await p.evaluate(v => { KB.send('auto|1'); KB.send('cpupas|-1'); KB.send('cpusp|-1'); if (v === 'save') KB.send('nospecial|1'); KB.send('evocap|5000'); KB.send('timescale|3') }, variant)
  const trace = []; let t = null, last = 0
  for (let k = 0; k < 3000; k++) {
    const r = await p.evaluate(() => ({ tm: KB.state ? KB.state.tm : 0, eg: KB.state && KB.state.k && KB.state.k[0] ? KB.state.k[0].eg : 0, done: !!KB.result }))
    last = r.tm; trace.push([r.tm, r.eg * 5000])
    if (r.done) break; await wait(60)
  }
  traces.push(trace); ends.push(Math.round(last))
}
const caps = [600, 700, 800, 900, 1000, 1100]
const res = {}
for (const c of caps) { const ts = traces.map(tr => { const f = tr.find(x => x[1] >= c); return f ? Math.round(f[0]) : null }); const r = ts.filter(x => x !== null); res[c] = { reached: `${r.length}/${traces.length}`, avg: r.length ? Math.round(r.reduce((a, x) => a + x, 0) / r.length) : null, times: ts } }
console.log(JSON.stringify({ variant, matches: N, matchSec: ends, byCap: res }))
await p.evaluate(() => KB.send('nospecial|0')); await b.close()
