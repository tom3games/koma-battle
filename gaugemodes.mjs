// 必殺ゲージのたまり方: 「攻める」（自動操作）と「逃げる」（相手から離れ続ける）で、1本目（その技の必要量）までの秒数と、極大ゲージが各満タン量に届く秒数。
// ゲーム内時間。node gaugemodes.mjs <attack|flee> <試合数> [gaugerate 3つ: 時間,当てた,当てられた]
import { open, wait } from './lib.mjs'
const mode = process.argv[2], N = +process.argv[3], rate = process.argv[4]
const { b, p } = await open('http://localhost:5393/?lv=10', { w: 480, h: 270 })
await p.click('#btnPlay'); await wait(200)
await p.evaluate(() => document.querySelector('#vsPick button[data-n="2"]').click())
const first = [], evoTr = [], ends = []
for (let i = 0; i < N; i++) {
  await p.evaluate(() => { Object.assign(KB.pick, { top: 3, core: 4, leg: 4, dir: 0, sp: 0, pas: 0 }); KB.result = null; KB.events.length = 0; KB.send('stage|0'); KB.startMatch() })
  await p.waitForFunction(() => window.KB.state && window.KB.state.ph === 'count', null, { timeout: 60000 }); await wait(100)
  await p.evaluate(({ mode, rate }) => { KB.send('cpupas|-1'); KB.send('cpusp|-1'); if (mode !== 'attackuse') KB.send('nospecial|1'); KB.send('evocap|600'); if (rate) KB.send('gaugerate|' + rate); KB.send(mode === 'flee' ? 'auto|0' : 'auto|1'); KB.send('timescale|3') }, { mode, rate })
  let t1 = null, last = 0; const tr = []
  for (let k = 0; k < 4000; k++) {
    const r = await p.evaluate(() => { const s = KB.state; const me = s && s.k && s.k.find(x => x.i === 0); const foes = s && s.k ? s.k.filter(x => x.i !== 0 && x.a) : []; return { tm: s ? s.tm : 0, g: me ? me.g : 0, nd: me ? me.nd : 1, eg: me ? me.eg : 0, a: me ? me.a : 0, me: me ? [me.wx, me.wz] : null, foes: foes.map(f => [f.wx, f.wz]), done: !!KB.result } })
    last = r.tm; if (t1 === null && r.g >= r.nd) t1 = r.tm; tr.push([r.tm, r.eg * 600])
    if (mode === 'flee' && r.me && r.foes.length) {
      const f = r.foes.reduce((a, c) => Math.hypot(c[0] - r.me[0], c[1] - r.me[1]) < Math.hypot(a[0] - r.me[0], a[1] - r.me[1]) ? c : a)
      let dx = r.me[0] - f[0], dz = r.me[1] - f[1]; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d
      const rr = Math.hypot(r.me[0], r.me[1]); if (rr > 12) { dx -= r.me[0] / rr * 1.5; dz -= r.me[1] / rr * 1.5 }
      const l = Math.hypot(dx, dz) || 1
      await p.evaluate(({ x, z }) => KB.send(`inmv|${x.toFixed(2)},${z.toFixed(2)}`), { x: dx / l, z: dz / l })
    }
    if (r.done || !r.a) break; await wait(60)
  }
  first.push(t1 === null ? null : Math.round(t1)); evoTr.push(tr); ends.push(Math.round(last))
}
const caps = [200, 400, 600]
const res = {}
for (const c of caps) { const ts = evoTr.map(tr => { const f = tr.find(x => x[1] >= c); return f ? Math.round(f[0]) : null }); const r = ts.filter(x => x !== null); res[c] = { reached: `${r.length}/${N}`, avg: r.length ? Math.round(r.reduce((a, x) => a + x, 0) / r.length) : null } }
console.log(JSON.stringify({ mode, rate: rate || 'default', matches: N, matchSec: ends, firstBar: first, evoByCap: res }))
await p.evaluate(() => KB.send('nospecial|0')); await b.close()
