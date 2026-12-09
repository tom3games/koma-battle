// 言語の初期値・切り替え・保存の検査（2026-12-10）。node langtest.mjs
import { chromium } from 'playwright'
import { GL_ARGS } from './lib.mjs'
const fails = []; const ok = (c, m) => { if (!c) fails.push(m); console.log((c ? 'OK  ' : 'NG  ') + m) }
const b = await chromium.launch({ args: GL_ARGS })
for (const [loc, want] of [['ja-JP', 'ja'], ['en-US', 'en'], ['fr-FR', 'en']]) {
  const ctx = await b.newContext({ locale: loc, viewport: { width: 1280, height: 720 } }); const p = await ctx.newPage(); const errs = []
  // 2026-12-09 v=67: 初めての人は「はじめる」で操作の練習に入る。この検査は済みとして始める
  await ctx.addInitScript(() => { try { if (!localStorage.getItem('koma-tut')) localStorage.setItem('koma-tut', '1') } catch (e) {} })
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()) })
  await p.goto('http://localhost:5393/'); await p.waitForFunction(() => window.__kbReady, null, { timeout: 120000 })   // Unity の準備前に押すと元から Unity 側にエラーが出るので、準備を待つ
  ok(await p.evaluate(() => document.documentElement.lang) === want, `${loc} は ${want} で始まる`)
  ok(await p.evaluate(() => /[ぁ-んァ-ン一-龥]/.test(document.getElementById('btnPlay').textContent)) === (want === 'ja'), `${loc} のボタンの言語`)
  if (loc === 'en-US') {
    await p.click('#btnPlay'); await p.click('#nav button[data-pg="set"]')
    await p.click('#langSeg button[data-l="ja"]')
    ok(await p.evaluate(() => document.documentElement.lang + '|' + localStorage.getItem('koma-lang') + '|' + document.querySelector('#nav button[data-pg="set"] span').textContent) === 'ja|ja|設定', '日本語に切り替え・保存・ナビが日本語')
    await p.waitForFunction(() => window.__kbReady, null, { timeout: 120000 }); await p.reload(); await p.waitForFunction(() => window.__kbReady, null, { timeout: 120000 })
    ok(await p.evaluate(() => document.documentElement.lang) === 'ja', '再読み込みでも保存した言語')
    // 称号は切り替えても同じ物を指す
    await p.waitForFunction(() => window.__kbReady, null, { timeout: 120000 }); await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('koma-prof') || '{}'); o.ach = { win1: 1 }; o.title = '初陣'; localStorage.setItem('koma-prof', JSON.stringify(o)) })
    await p.waitForFunction(() => window.__kbReady, null, { timeout: 120000 }); await p.reload(); await p.waitForFunction(() => window.__kbReady, null, { timeout: 120000 }); await p.click('#btnPlay')
    ok(await p.textContent('#plTitle') === '初陣', '称号は日本語で表示')
    await p.click('#nav button[data-pg="set"]'); await p.click('#langSeg button[data-l="en"]')
    ok(await p.textContent('#plTitle') === 'First Blood', '英語にすると称号が First Blood')
    ok(await p.evaluate(() => JSON.parse(localStorage.getItem('koma-prof')).title) === '初陣', '保存は日本語のまま')
    // 画面に日本語が残っていない（英語のとき・可視の文字だけ）
    const jp = await p.evaluate(() => [...document.querySelectorAll('body *')].filter(e => e.children.length === 0 && /[ぁ-んァ-ン一-龥]/.test(e.textContent) && !['langSeg'].includes(e.parentElement && e.parentElement.id) && e.tagName !== 'SCRIPT' && !e.closest('#langSeg')).map(e => e.id || e.className || e.textContent.slice(0, 20)))
    ok(jp.length === 0, '英語の画面に日本語なし: ' + JSON.stringify(jp.slice(0, 8)))
  }
  ok(errs.length === 0, 'エラーなし ' + JSON.stringify(errs))
  await ctx.close()
}
await b.close(); console.log(fails.length ? 'FAIL ' + fails.length : 'ALL OK')
