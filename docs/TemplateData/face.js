// アイコンの顔づくり（2026-12-09 v=63）。codex_imagegen で描いたパーツ画像（TemplateData/face/*.webp）を重ねる。
// 灰色の絵（輪郭・髪・眉・ひげ）は色を乗算で掛けて肌色・髪色にする（background-blend-mode:multiply + mask）。位置は face-data.js
// face = { v:2, s:輪郭, e:目, b:眉, m:口, d:ひげ(0=なし), h:髪, a:飾り(0=なし), sk:肌の色, hc:髪の色 }
(function () {
  const SKIN = ['#ffe3d0', '#f6cba5', '#e3a97a', '#c68642', '#8d5524', '#6a4228', '#c9e8b0', '#b5cdf0']
  const HAIR = ['#3a3a48', '#6a4226', '#9b6a34', '#e8c050', '#d6452f', '#f2f2f2', '#3f74e0', '#e268b0']
  const DATA = window.FACE_DATA || {}
  const COUNTS = { s: 8, e: 8, b: 8, m: 8, d: 9, h: 8, a: 9, sk: SKIN.length, hc: HAIR.length }
  const DEFAULT = { v: 2, s: 0, e: 1, b: 0, m: 0, d: 0, h: 1, a: 0, sk: 1, hc: 0 }
  const BASE = 'TemplateData/face/'

  function norm(f) {
    // v=61 の線画の顔の保存は番号の意味が違うので、新しい既定の顔に置き換える
    if (!f || f.v !== 2) return Object.assign({}, DEFAULT)
    const o = { v: 2 }
    for (const k in COUNTS) { const v = Number.isFinite(+f[k]) ? Math.floor(+f[k]) : DEFAULT[k]; o[k] = Math.max(0, Math.min(COUNTS[k] - 1, v)) }
    return o
  }
  const box = r => r ? `left:${r[0]}%;top:${r[1]}%;width:${r[2]}%;height:${r[3]}%;` : ''
  const layer = (file, r, col) => {
    if (!r) return ''
    const u = `url(${BASE}${file}.webp?v=63)`
    return col
      ? `<i style="${box(r)}background-image:${u};-webkit-mask-image:${u};mask-image:${u};background-color:${col}" class="k"></i>`
      : `<i style="${box(r)}background-image:${u}"></i>`
  }
  function html(face, cls) {
    const f = norm(face), sk = SKIN[f.sk], hc = HAIR[f.hc], hr = (DATA.h || [])[f.h] || {}
    return `<div class="fa ${cls || ''}" style="--hc:${hc}" aria-hidden="true">`
      + layer(`h${f.h}b`, hr.b, hc) + layer(`s${f.s}`, (DATA.s || [])[f.s], sk) + layer(`h${f.h}f`, hr.f, hc)
      + (f.d ? layer(`d${f.d - 1}`, (DATA.d || [])[f.d - 1], hc) : '')
      + layer(`m${f.m}`, (DATA.m || [])[f.m]) + layer(`e${f.e}`, (DATA.e || [])[f.e]) + layer(`b${f.b}`, (DATA.b || [])[f.b], hc)
      + (f.a ? layer(`a${f.a - 1}`, (DATA.a || [])[f.a - 1]) : '') + '</div>'
  }
  const rnd = n => Math.floor(Math.random() * n)
  function random() { const o = { v: 2 }; for (const k in COUNTS) o[k] = rnd(COUNTS[k]); return o }
  window.Face = { svg: html, html, norm, random, COUNTS, DEFAULT, SKIN, HAIR }
})()
