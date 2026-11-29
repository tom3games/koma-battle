// 極大ゲージが満タンになるまでの秒数（ゲーム内時間）。自動操作×CPU2・ボウル。variant: save（必殺を撃たず貯める）/ use（貯まるたびに撃つ）。node evotime.mjs <save|use> <試合数>
import { open, wait } from './lib.mjs'
const variant = process.argv[2], N = +process.argv[3]
const { b, p } = await open('https://tom3games.github.io/koma-battle/?v=46&lv=10', { w: 480, h: 270 })
await p.click('#btnPlay'); await wait(200)
await p.evaluate(() => document.querySelector('#vsPick button[data-n="2"]').click())
const times = [], ends = []
for (let i = 0; i < N; i++) {
  await p.evaluate(() => { Object.assign(KB.pick, { top: 3, core: 4, leg: 4, dir: 0, sp: 0, pas: 0 }); KB.result = null; KB.events.length = 0; KB.send('stage|' + (Math.random() < 0.5 ? 0 : 2)); KB.startMatch() })
  await p.waitForFunction(() => window.KB.state && window.KB.state.ph === 'count', null, { timeout: 60000 }); await wait(100)
  await p.evaluate(v => { KB.send('auto|1'); KB.send('cpupas|-1'); KB.send('cpusp|-1'); if (v === 'save') KB.send('nospecial|1'); KB.send('timescale|3') }, variant)
  let t = null, last = 0
  for (let k = 0; k < 3000; k++) {
    const r = await p.evaluate(() => ({ tm: KB.state ? KB.state.tm : 0, eg: KB.state && KB.state.k && KB.state.k[0] ? KB.state.k[0].g : 0, done: !!KB.result }))
    last = r.tm; if (t === null && r.eg >= 0.999) t = r.tm
    if (r.done) break; await wait(60)
  }
  times.push(t === null ? null : Math.round(t)); ends.push(Math.round(last))
}
const reached = times.filter(x => x !== null)
console.log(JSON.stringify({ variant, matches: N, reachedRate: +(reached.length / N).toFixed(2), times, matchSec: ends, avg: reached.length ? Math.round(reached.reduce((a, c) => a + c, 0) / reached.length) : null }))
await p.evaluate(() => KB.send('nospecial|0')); await b.close()
