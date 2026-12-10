import './mute-auto.mjs'
import { chromium } from 'playwright'
export const GL_ARGS = process.env.KB_GL === 'metal' ? ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']   // 2026-12-11 KB_GL=metal なら Mac の GPU で速く回る
export async function open(url, { w = 1280, h = 720, mobile = false, keepMode = false, tut = false } = {}) {
  const b = await chromium.launch({ args: GL_ARGS })
  // 2026-12-10 英語対応: 端末の言語が ja 以外だと英語で始まるので、検査は日本語の端末（locale ja-JP）で。?lang=en の URL なら英語
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: mobile, isMobile: mobile, deviceScaleFactor: 1, locale: 'ja-JP' })
  // 2026-12-09 から初めは勝ち抜き戦（ステージと CPU が固定される）。前からの検査は自由対戦で始める。勝ち抜き戦を見る検査は keepMode: true
  if (!keepMode) await ctx.addInitScript(() => { try { if (!localStorage.getItem('koma-mode')) localStorage.setItem('koma-mode', 'free') } catch (e) {} })
  // 2026-12-09 v=67 最初の3分: 保存の無い初めての人は「はじめる」で操作の練習に入る。前からの検査は済みとして始める。見る検査は tut: true
  if (!tut) await ctx.addInitScript(() => { try { if (!localStorage.getItem('koma-tut')) localStorage.setItem('koma-tut', '1'); if (!localStorage.getItem('koma-tech')) localStorage.setItem('koma-tech', '2') } catch (e) {} })
  const p = await ctx.newPage()
  const errs = []
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()) })
  p.on('pageerror', e => errs.push('pageerror ' + e.message + ' ' + String(e.stack || '').split('\n').slice(1, 4).join(' < ')))
  const t0 = Date.now()
  await p.goto(url)
  await p.waitForFunction(() => window.__kbReady === true, null, { timeout: 180000 })
  const loadMs = Date.now() - t0
  return { b, ctx, p, errs, loadMs }
}
export const wait = ms => new Promise(r => setTimeout(r, ms))
export const state = p => p.evaluate(() => window.KB.state)
export const send = (p, c) => p.evaluate(c => window.KB.send(c), c)
