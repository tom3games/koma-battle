// メビウス・アリーナの写真（上から見た全景・斜め・加速板を踏んだ瞬間）。node mobiusshots.mjs <出力先> [url]
import { open, wait, send } from './lib.mjs'
const out = process.argv[2] || 'shots', url = process.argv[3] || 'http://localhost:5393/'
const { b, p, errs } = await open(url, { w: 1280, h: 720 })
await p.click('#btnPlay'); await wait(300)
await p.evaluate(() => { document.querySelector('#vsPick button[data-n="3"]').click() })
await p.evaluate(() => { KB.events.length = 0; KB.send('stage|3'); KB.startMatch() })
await p.waitForFunction(() => KB.state && KB.state.ph === 'count', null, { timeout: 60000 }); await wait(500)
await p.screenshot({ path: `${out}/mobius_intro.png` })
await p.waitForFunction(() => KB.state && KB.state.ph === 'fight', null, { timeout: 60000 })
await send(p, 'cpuoff|1'); await wait(500)
await send(p, 'camshot|0,46,0.01,0,0,0'); await wait(600); await p.screenshot({ path: `${out}/mobius_top.png` })
await send(p, 'camshot|0,15,-30,0,0,0'); await wait(600); await p.screenshot({ path: `${out}/mobius_oblique.png` })
await send(p, 'camshot|-27,5,0,0,1,0'); await wait(600); await p.screenshot({ path: `${out}/mobius_side.png` })
await send(p, 'camshot')
// 加速板を踏んだ瞬間（1枚目の手前から矢印の向きへ）
const P0 = [0, 12.2], P1 = [Math.cos(Math.PI / 4) * 10.4, Math.sin(Math.PI / 4) * 10.4]
const d = [P1[0] - P0[0], P1[1] - P0[1]], l = Math.hypot(...d), f = [d[0] / l, d[1] / l]
await send(p, `tp|${P0[0] - f[0] * 2},0.6,${P0[1] - f[1] * 2},${f[0] * 4},0,${f[1] * 4}`)
await p.evaluate(() => { KB.events.length = 0 })
await p.waitForFunction(() => KB.events.some(e => e.k === 'spad'), null, { timeout: 4000 }).catch(() => console.log('板を踏まなかった'))
await wait(60); await p.screenshot({ path: `${out}/mobius_padhit.png` })
await wait(250); await p.screenshot({ path: `${out}/mobius_padhit2.png` })
// スマホ縦
await p.setViewportSize({ width: 390, height: 844 }); await wait(800)
await send(p, 'tp|0,0.5,-6,0,0,0'); await wait(900); await p.screenshot({ path: `${out}/mobius_phone.png` })
console.log('errs', errs.length, errs.slice(0, 3).join(' | '))
await b.close()
