// メビウス・アリーナ（Stage 3）の検査（2026-11-30）: 形・場外・加速板の効き・同じ板の1秒の間・時間切れ無し・CPU が勝手に落ちすぎない
// node mobiustest.mjs [url] [CPU 試合数 既定 6]
import { open, wait, send } from './lib.mjs'
const url = process.argv[2] || 'http://localhost:5393/', NM = +(process.argv[3] || 6)
const ST = 3
const { b, p, errs } = await open(url, { w: 800, h: 450 })
const NG = []; const ok = (c, m) => { console.log((c ? 'ok ' : 'NG ') + m); if (!c) NG.push(m) }
await p.click('#btnPlay'); await wait(300)
await p.evaluate(() => { document.querySelector('#vsPick button[data-n="1"]').click() })
const me = () => p.evaluate(() => KB.state.k.find(k => k.i === 0))
// ゲームの中の時間で待つ（ほかの検査と並んで画面が遅い時も、実時間の待ちで外さない）
async function gwait(sec) { const t0 = await p.evaluate(() => KB.state.tm); await p.waitForFunction(t => KB.state && (KB.state.tm >= t || KB.state.ph !== 'fight'), t0 + sec, { timeout: 120000, polling: 50 }) }
const arena = async () => { await p.evaluate(() => { KB.events = KB.events.filter(e => e.k !== 'arena'); KB.send('arenacheck') }); await p.waitForFunction(() => KB.events.some(e => e.k === 'arena'), null, { timeout: 5000 }); return p.evaluate(() => KB.events.filter(e => e.k === 'arena').pop()) }
async function begin() {
  await p.evaluate(st => { KB.events.length = 0; KB.result = null; KB.send('stage|' + st); KB.startMatch() }, ST)
  await p.waitForFunction(() => KB.events.some(e => e.k === 'go'), null, { timeout: 60000 })   // 前の試合の古い状態で進まない（新しい試合の「始め」を待つ）
  await p.waitForFunction(() => KB.state && KB.state.ph === 'fight', null, { timeout: 60000 })
  await send(p, 'cpuoff|1'); await wait(300)
}
// 床の高さを1点ずつ測る（自分を置いて gh を読む）
// ゲームと同じ式の床の高さ（Arena.Bowl の Stage 3）。置く時はこちらを使う（状態の読み取りの遅れで外さない）
const B3 = (x, z) => { const t = Math.min(Math.hypot(x, z), 18) / 18, sw = Math.max(0, (t - 0.62) / 0.38), A = 0.3, fw = (sw < A ? sw * sw / (2 * A) : A / 2 + (sw - A)) / (1 - A / 2); return 1.0 * t * t + 6.0 * fw }
async function hAt(x, z) {
  await send(p, `tp|${x},8,${z},0,0,0`)
  for (let i = 0; i < 300; i++) { await wait(60); const s = await me(); if (s && Math.abs(s.wx - x) < 0.3 && Math.abs(s.wz - z) < 0.3 && s.h > 6) return s.gh }
  return NaN
}

await begin()
// 1. 形
const a = await arena()
ok(a.stage === ST && a.built === ST, `ステージ番号 ${a.stage}/${a.built}`)
ok(a.bad === 0, `床の頂点のずれ ${a.bad}/${a.verts}`)
ok(a.spad === a.spadN && a.spadN === 18, `加速板（線2＋土台8＋光8）${a.spad}/${a.spadN}`)
ok(a.pOn === a.pWant && a.pWant === 16, `床の破片（外の2輪は出さない）${a.pOn}/${a.pWant}`)
ok(a.base === 0 && a.arc === 0 && a.ice === 0 && a.turn === 0, `ほかのステージの物が出ていない base${a.base} arc${a.arc} ice${a.ice} turn${a.turn}`)
ok(a.bgOK === 1 && a.mat === 1, `背景の色${a.bgOK}・床の材質${a.mat}`)
ok(Math.abs(a.rNow - 18) < 0.01 && a.rim > 6.6 && a.rim < 7.3, `半径 ${a.rNow}（ボウル 22.5 の 0.8 倍）・縁の高さ ${a.rim}`)
const prof = []
for (const r of [0, 4, 8, 11, 12.6, 14, 15.5, 17, 17.9, 18.6]) prof.push([r, +(await hAt(r, 0)).toFixed(2)])
console.log('断面 [半径, 高さ]', JSON.stringify(prof))
const H = Object.fromEntries(prof)
const sl = (r0, r1) => (H[r1] - H[r0]) / (r1 - r0)
ok(sl(0, 8) < 0.12, `真ん中はゆるやか（0〜8m の傾き ${sl(0, 8).toFixed(2)}）`)
ok(sl(15.5, 17.9) > 0.8 && sl(15.5, 17.9) > 6 * sl(4, 8), `外の3割で一気に立ち上がる（15.5〜17.9m の傾き ${sl(15.5, 17.9).toFixed(2)}）`)
ok(H[18.6] < -100, `縁の外は場外（18.6m の高さ ${H[18.6]}）`)
// 断面図
await send(p, 'tp|0,0.2,0,0,0,0'); await wait(200)

// 2. 場外: 縁の手前から外へ速く登ると飛び出して落ちる／ゆっくりなら戻ってくる
await begin()
await send(p, `tp|15,${B3(15, 0) + 0.05},0,1.5,0,0`); await gwait(0.1)
await send(p, 'inmv|0,0'); await gwait(2.5)
let m = await me()
ok(m.a === 1 && m.r < 17.8, `ゆっくり坂へ入っても落ちない（${m.r.toFixed(1)}m・生存 ${m.a}）`)
await send(p, 'inmv')
// 坂の下（14m）から 17m/秒 で登っても、坂で減速して戻る（自分の力だけでは出ない）
await begin()
await send(p, `tp|14,${B3(14, 0) + 0.05},0,17,0,0`); await gwait(2.5)
m = await me()
ok(m.a === 1, `坂の下から登っても坂で戻る（${m.r.toFixed(1)}m・生存 ${m.a}）`)
// 縁の近く（16.5m）を弾かれた速さ（16m/秒）で登ると、縁から飛び出して場外
await begin()
await send(p, `tp|16.5,${B3(16.5, 0) + 0.05},0,16,0,0`); await gwait(2.5)
m = await me()
const ko = await p.evaluate(() => KB.events.filter(e => e.k === 'ko' && e.i === 0).pop())
ok(m.a === 0 && ko && (ko.why === 'out' || ko.p === 'out' || JSON.stringify(ko).includes('out')), `速く登ると縁から飛び出して場外 ${ko ? JSON.stringify(ko).slice(0, 120) : 'KO なし'}`)

// 3. 加速板の効き・同じ板の1秒の間
await begin()
const pads = await p.evaluate(() => KB.spadInfo || null)
// 1枚目（腕A: 90度・半径12.2、矢印は次の板へ）。手前 2.2m から矢印の向きに 3m/秒 で入る
const P0 = [0, 12.2], P1 = [Math.cos(Math.PI / 4) * 10.4, Math.sin(Math.PI / 4) * 10.4]
const d = [P1[0] - P0[0], P1[1] - P0[1]]; const dl = Math.hypot(...d); const f = [d[0] / dl, d[1] / dl]
const sx = P0[0] - f[0] * 2.2, sz = P0[1] - f[1] * 2.2
await send(p, `tp|${sx},${B3(sx, sz) + 0.05},${sz},${f[0] * 3},0,${f[1] * 3}`)
await p.evaluate(() => { KB.events.length = 0 })
let vmax = 0, tHit = -1; const t0 = Date.now(); const tg0 = (await p.evaluate(() => KB.state.tm)) + 1.5
while ((await p.evaluate(() => KB.state.tm)) < tg0 && Date.now() - t0 < 60000) { const s = await me(); const v = Math.hypot(s.vx, s.vz); if (v > vmax) vmax = v; if (tHit < 0 && await p.evaluate(() => KB.events.some(e => e.k === 'spad' && e.i === 0))) tHit = Date.now() - t0; await wait(30) }
const hits = await p.evaluate(() => KB.events.filter(e => e.k === 'spad' && e.i === 0))
ok(hits.length >= 1 && hits[0].p === 0, `1枚目を踏んだ（${hits.map(h => h.p).join(',')}）`)
ok(vmax > 8.5, `踏むと矢印の向きに速くなる（最高 ${vmax.toFixed(1)} m/秒・入る時 3）`)
// 同じ板の上に置き直す（0.6秒後）→ 効かない。1.5秒後 → 効く
await begin()
const n0 = () => p.evaluate(() => KB.events.filter(e => e.k === 'spad' && e.i === 0 && e.p === 0).length)
const place = () => send(p, `tp|${P0[0]},0.6,${P0[1]},0,0,0`)
await place(); await gwait(0.45); const c1 = await n0()
await place(); await gwait(0.45); const c2 = await n0()
await gwait(0.5); await place(); await gwait(0.5); const c3 = await n0()
ok(c1 === 1 && c2 === 1 && c3 === 2, `同じ板は約1秒効かない（踏んだ回数 0.45秒: ${c1}・0.9秒: ${c2}・1.9秒: ${c3}）`)
await p.screenshot({ path: 'shots/mobius_pad.png' })

// 4. 時間切れ無し: 時計を200秒にしても崩落・ヒビ・加速の帯が起きない。検査用の pitstart も効かない
await begin()
await send(p, 'tp|0,0.3,0,0,0,0')
await send(p, 'fightt|200'); await send(p, 'pitstart'); await send(p, 'timescale|4'); await gwait(12); await send(p, 'timescale|1')
const st4 = await p.evaluate(() => KB.state), ev4 = await p.evaluate(() => KB.events.map(e => e.k))
const a4 = await arena()
ok(st4.sd === 0 && !ev4.includes('sudden') && !ev4.includes('collapse') && !ev4.includes('board') && !ev4.includes('pitstart'), `時間切れ無し（sd=${st4.sd} 出来事 ${[...new Set(ev4)].join(',')}）`)
ok(a4.crOK === 1 && a4.secC === 0 && a4.pitOK === 1 && a4.pOn === a4.pWant, `床は崩れない（cr${a4.crOK} ヒビ${a4.secC} 穴${a4.pitOK} 破片${a4.pOn}/${a4.pWant}）`)

// 5. CPU の試合: 自分も自動。CPU が勝手に落ちる（3秒以上当たっていないのに場外）回数と、加速板を踏んだ回数
await p.evaluate(() => { document.querySelector('#title') }); await send(p, 'title'); await wait(400)
await p.evaluate(() => { document.querySelector('#vsPick button[data-n="3"]').click() })
let self = 0, outs = 0, kos = 0, spadSum = 0, spadKomas = 0, nK = 0, tSum = 0
for (let i = 0; i < NM; i++) {
  await p.evaluate(st => { KB.events.length = 0; KB.result = null; KB.send('stage|' + st); KB.startMatch() }, ST)
  await p.waitForFunction(() => KB.state && KB.state.ph === 'fight', null, { timeout: 60000 })
  await send(p, 'auto|1'); await send(p, 'timescale|4')
  await p.waitForFunction(() => KB.result, null, { timeout: 1200000 })
  const ev = await p.evaluate(() => KB.events.filter(e => e.k === 'ko'))
  const s = await p.evaluate(() => KB.state.k)
  for (const e of ev) { kos++; if (e.why === 'out') { outs++; if (+e.lastHit > 3) self++ } }
  for (const k of s) { nK++; spadSum += k.spd; if (k.spd > 0) spadKomas++ }
  tSum += await p.evaluate(() => KB.result.time)
  console.log(`  試合${i + 1}: ${Math.round(await p.evaluate(() => KB.result.time))}秒 KO=${ev.map(e => e.why + '(' + (+e.lastHit).toFixed(1) + 's)').join(' ')} 板=${s.map(k => k.spd).join(',')}`)
  await send(p, 'timescale|1')
}
console.log(`CPU: KO ${kos}・場外 ${outs}・うち3秒以上当たらず落ちた ${self}・板を踏んだ平均 ${(spadSum / nK).toFixed(1)} 回/コマ（踏んだコマ ${spadKomas}/${nK}）・平均 ${Math.round(tSum / NM)} 秒`)
ok(self <= Math.max(1, Math.round(NM * 0.5)), `CPU が勝手に落ちすぎない（${self}/${NM}試合）`)
ok(spadSum / nK >= 1 && spadSum / nK <= 40, `CPU も加速板を使う（平均 ${(spadSum / nK).toFixed(1)} 回）`)
ok(errs.length === 0, 'コンソールエラー ' + errs.join(' | ').slice(0, 200))
console.log(NG.length ? `NG ${NG.length}` : 'ALL OK'); await b.close(); process.exit(NG.length ? 1 : 0)
