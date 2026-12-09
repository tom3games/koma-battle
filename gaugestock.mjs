// 2026-12-09 ストック式の確認。自動操作×CPU2・ボウル/丘。
//   save: 自分は必殺を撃たない → 1本・2本・3本たまる秒数（ゲーム内時間）
//   use : ふつうに戦う → 全員の 必殺(special)・極大(evo) の順と秒数、3本以外で極大が出ていないか
// node gaugestock.mjs <save|use> <試合数> [gaugemul]
import { open, wait } from './lib.mjs'
const variant = process.argv[2], N = +process.argv[3], mul = process.argv[4]
const { b, p, errs } = await open('http://localhost:5393/?lv=10', { w: 480, h: 270 })
await p.click('#btnPlay'); await wait(200)
await p.evaluate(() => document.querySelector('#vsPick button[data-n="2"]').click())
await p.evaluate(() => { window.__evs = []; const o = KB.events.push.bind(KB.events); KB.events.push = m => { if (m.k === 'special' || m.k === 'evo' || m.k === 'evocancel') window.__evs.push([KB.state ? KB.state.tm : 0, m.k, m.i, KB.state && KB.state.k ? (KB.state.k.find(k => k.i === m.i) || {}).g : null]); return o(m) } })
const out = []
for (let i = 0; i < N; i++) {
  await p.evaluate(() => { Object.assign(KB.pick, { top: 3, core: 4, leg: 4, dir: 0, sp: 0, pas: 0 }); KB.result = null; window.__evs.length = 0; KB.send('stage|' + (Math.random() < 0.5 ? 0 : 2)); KB.startMatch() })
  await p.waitForFunction(() => window.KB.state && window.KB.state.ph === 'count', null, { timeout: 60000 }); await wait(100)
  await p.evaluate(([v, m]) => { KB.send('auto|1'); KB.send('cpupas|-1'); KB.send('cpusp|-1'); if (v === 'save') KB.send('nospecial|1'); if (m) KB.send('gaugemul|' + m); KB.send('timescale|3') }, [variant, mul])
  const hit = [null, null, null]; let last = 0, dead = null
  for (let k = 0; k < 3000; k++) {
    const r = await p.evaluate(() => ({ tm: KB.state ? KB.state.tm : 0, g: KB.state && KB.state.k && KB.state.k[0] ? KB.state.k[0].g : 0, done: !!KB.result, a: KB.state && KB.state.k && KB.state.k[0] ? KB.state.k[0].a : 1 }))
    if (r.a !== 1 && dead === null) dead = Math.round(r.tm)
    last = r.tm
    for (let j = 0; j < 3; j++) if (hit[j] === null && r.g >= (j + 1) / 3 - 1e-3) hit[j] = Math.round(r.tm)
    if (r.done) break; await wait(60)
  }
  const evs = await p.evaluate(() => window.__evs.slice())
  out.push({ end: Math.round(last), dead, bars: hit, evs: evs.map(e => `${Math.round(e[0])}s:${e[1]}#${e[2]}(${e[3] == null ? '?' : Math.round(e[3] * 3 * 10) / 10})`).join(' ') })
  console.log(JSON.stringify(out[out.length - 1]))
}
if (variant === 'save') for (let j = 0; j < 3; j++) { const t = out.map(o => o.bars[j]).filter(x => x !== null); console.log(`${j + 1}本: ${t.length}/${N} 平均${t.length ? Math.round(t.reduce((a, x) => a + x, 0) / t.length) : '-'}秒`) }
if (variant === 'use') { const all = out.flatMap(o => o.evs.split(' ').filter(Boolean)); console.log('special', all.filter(s => s.includes(':special')).length, 'evo', all.filter(s => s.includes(':evo#')).length, 'firstEvo', out.map(o => (o.evs.match(/(\d+)s:evo#/) || [])[1] || '-').join(',')) }
console.log('errs', errs.length)
await p.evaluate(() => KB.send('nospecial|0')); await b.close()
