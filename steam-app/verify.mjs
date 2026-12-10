// この Mac での検査。node verify.mjs（音は出さない・userData は使い捨ての場所）。結果は JSON で標準出力へ
import { _electron as electron } from '../node_modules/playwright/index.mjs'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
const EXE = path.join(import.meta.dirname, 'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron')
const wait = ms => new Promise(r => setTimeout(r, ms))
const out = {}
const fps = p => p.evaluate(() => new Promise(r => { let n = 0; const t = performance.now(); const f = () => { n++; if (performance.now() - t < 2000) requestAnimationFrame(f); else r(n / 2) }; requestAnimationFrame(f) }))
async function launch(ud, { env = {}, args = [] } = {}) {
  const t0 = Date.now()
  const app = await electron.launch({ executablePath: EXE, args: [import.meta.dirname, ...args], env: { ...process.env, KOMA_USERDATA: ud, KOMA_MUTE: '1', ...env } })
  const errs = [], reqs = []
  const win = await app.firstWindow()
  win.on('console', m => { if (m.type() === 'error') errs.push(m.text()) })
  win.on('pageerror', e => errs.push('pageerror ' + e.message))
  win.on('request', r => { if (!r.url().startsWith('app://')) reqs.push(r.url()) })
  await win.waitForFunction(() => window.__kbReady === true, null, { timeout: 120000 })
  return { app, win, errs, reqs, readyMs: Date.now() - t0 }
}
const keys = p => p.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter(k => k.startsWith('koma')).sort().map(k => [k, localStorage.getItem(k).length])))

// A: 起動・1試合・結果
const U1 = mkdtempSync(path.join(tmpdir(), 'komaU1-'))
let r = await launch(U1)
let { app, win } = r
// 検査の前提（最初の3分・勝ち抜き戦は飛ばす。lib.mjs と同じ）: 入れて読み直す
await win.evaluate(() => { localStorage.setItem('koma-mode', 'free'); localStorage.setItem('koma-tut', '1'); localStorage.setItem('koma-tech', '2') })
const t1 = Date.now(); await win.reload(); await win.waitForFunction(() => window.__kbReady === true, null, { timeout: 120000 })
out.reloadReadyMs = Date.now() - t1; out.firstReadyMs = r.readyMs
out.titleVisible = await win.evaluate(() => !document.getElementById('title').hidden)
out.titleFps = await fps(win)
out.isolation = await win.evaluate(() => ({ require: typeof require, process: typeof process, steamBridge: typeof window.komaSteam }))
out.steamStatusNoAppId = await win.evaluate(() => window.komaSteam.status())
await win.click('#btnPlay'); await wait(500)
out.hubVisible = await win.evaluate(() => !document.getElementById('hub').hidden)
await win.evaluate(() => document.querySelector('#vsPick button[data-n="1"]').click())
await win.click('#btnFight')
const send = c => win.evaluate(c => window.KB.send(c), c)
await send('auto|1'); await send('timescale|2')
await win.evaluate(() => { window.KB.events.length = 0; window.KB.result = null })
const tm = Date.now(); let res = null
while (Date.now() - tm < 240000) { await wait(1000); res = await win.evaluate(() => window.KB.result); if (res) break; if (!out.matchFps) out.matchFps = await fps(win) }
out.matchEnded = !!res; out.matchWallSec = Math.round((Date.now() - tm) / 1000); out.result = res
await wait(2500)
out.resultVisible = await win.evaluate(() => !document.getElementById('result').hidden)
await win.setViewportSize?.({ width: 800, height: 450 }).catch(() => {})
await win.screenshot({ path: path.join(import.meta.dirname, '_result.png') })
await win.click('#btnHome'); await wait(800)
out.backToHub = await win.evaluate(() => !document.getElementById('hub').hidden)
out.keysBeforeClose = await keys(win)
// Esc で閉じない・F11・Alt+Enter・外部リンク
await win.keyboard.press('Escape'); await wait(300)
out.windowsAfterEsc = app.windows().length
const fs = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isFullScreen())
// Playwright のキー入力は before-input-event を通らないので、同じイベントを main で発火して処理を確かめる（本物のキーではない）
const key = (k, alt) => app.evaluate(({ BrowserWindow }, [k, alt]) => { BrowserWindow.getAllWindows()[0].webContents.emit('before-input-event', { preventDefault() {} }, { type: 'keyDown', key: k, alt }) }, [k, alt])
await key('F11', false); await wait(2000); out.fullscreenAfterF11 = await fs()
await key('F11', false); await wait(2000); out.fullscreenAfterF11Again = await fs()
await key('Enter', true); await wait(2000); out.fullscreenAfterAltEnter = await fs()
await key('Enter', true); await wait(2000)
await key('Escape', false); await wait(500); out.windowsAfterEscEvent = app.windows().length
await app.evaluate(({ shell }) => { globalThis.__ext = []; shell.openExternal = u => { globalThis.__ext.push(u) } })
await win.evaluate(() => { window.open('https://example.com/x'); const a = document.createElement('a'); a.href = 'https://example.org/y'; a.target = '_blank'; document.body.appendChild(a); a.click() })
await wait(500)
out.externalOpened = await app.evaluate(() => globalThis.__ext)
out.blockedByNet = await app.evaluate(() => globalThis.__komaBlocked)
out.errsA = r.errs; out.nonAppRequestsA = r.reqs
await app.close()

// B: 同じ userData で起動し直し
r = await launch(U1); out.keysAfterRelaunch = await keys(r.win)
out.saveKept = JSON.stringify(out.keysBeforeClose) === JSON.stringify(out.keysAfterRelaunch) && Object.keys(out.keysBeforeClose).length > 3
out.errsB = r.errs; out.relaunchReadyMs = r.readyMs
await r.app.close()

// C: ネット無し（名前解決を全部失敗させる）・フォント・Steam の App ID あり Steam なし
const U2 = mkdtempSync(path.join(tmpdir(), 'komaU2-'))
r = await launch(U2, { args: ['--host-resolver-rules=MAP * ~NOTFOUND'], env: { KOMA_STEAM_APPID: '480' } })
out.offline = await r.win.evaluate(async () => { await document.fonts.ready; const f = [...document.fonts]; return { faces: f.length, loaded: f.filter(x => x.status === 'loaded').length, check800: document.fonts.check('800 20px "M PLUS 1"'), bodyFont: getComputedStyle(document.body).fontFamily, titleVisible: !document.getElementById('title').hidden, link: [...document.querySelectorAll('link[rel=stylesheet]')].map(l => l.href) } })
out.offline.nonAppRequests = r.reqs; out.offline.errs = r.errs
out.steamAppIdNoSteam = await r.win.evaluate(() => window.komaSteam.status())
await r.win.screenshot({ path: path.join(import.meta.dirname, '_offline.png') })
await r.app.close()
console.log(JSON.stringify(out, null, 1))
