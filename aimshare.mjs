// CPU の狙いの割合（2026-11-30 本人「CPU がこっち狙いすぎ」）: CPU 3体＋自分（自動）の試合で、CPU 1体あたり「プレイヤーを狙っている時間の割合」と、
// 同時にプレイヤーを狙っている CPU の数を数える。自分と CPU 2体以上が生きている間だけ数える。
// node aimshare.mjs <old|new> <試合数> [ステージ 既定 0,1,2,3 を順に] [url]
import { open, wait, send } from './lib.mjs'
const mode = process.argv[2] || 'new', N = +(process.argv[3] || 8)
const stages = (process.argv[4] || '0,1,2,3').split(',').map(Number), url = process.argv[5] || 'http://localhost:5393/'
const { b, p } = await open(url, { w: 480, h: 270 })
await p.click('#btnPlay'); await wait(200)
await p.evaluate(() => { document.querySelector('#vsPick button[data-n="3"]').click() })
let samp = 0, onPlayer = 0, cpuSamp = 0, all3 = 0, none = 0; const hist = [0, 0, 0, 0]
for (let i = 0; i < N; i++) {
  const st = stages[i % stages.length]
  await p.evaluate(st => { KB.events.length = 0; KB.result = null; KB.send('stage|' + st); KB.startMatch() }, st)
  await p.waitForFunction(() => KB.state && KB.state.ph === 'fight', null, { timeout: 60000 })
  await send(p, mode === 'old' ? 'aimcfg|0.2,0.5,8,6,0' : 'aimcfg|0.3,0.7,12,4,1')
  await send(p, 'auto|1'); await send(p, 'timescale|3')
  for (;;) {
    await wait(150)
    const s = await p.evaluate(() => KB.state); if (!s || s.ph !== 'fight') break
    const pl = s.k.find(k => k.i === 0); if (!pl || !pl.a) continue
    const cpus = s.k.filter(k => k.i !== 0 && k.a)
    if (cpus.length < 2) continue
    const n = cpus.filter(k => k.tg === 0).length
    samp++; cpuSamp += cpus.length; onPlayer += n; hist[Math.min(3, n)]++
    if (n === cpus.length) all3++; if (n === 0) none++
  }
  await p.waitForFunction(() => KB.result, null, { timeout: 300000 }).catch(() => {})
  await send(p, 'timescale|1')
}
const r = x => +(x * 100).toFixed(0)
console.log(JSON.stringify({ mode, matches: N, samples: samp, cpuShareOnPlayer: r(onPlayer / Math.max(1, cpuSamp)) + '%', allCpusOnPlayer: r(all3 / Math.max(1, samp)) + '%', noCpuOnPlayer: r(none / Math.max(1, samp)) + '%', hist: hist.map(h => r(h / Math.max(1, samp)) + '%') }))
await b.close()
