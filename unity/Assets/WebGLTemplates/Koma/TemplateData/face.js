// アイコンの顔づくり（2026-12-09 v=61）。パーツを SVG で重ねるだけ。画像は使わない。
// face = { s:輪郭, e:目, b:眉, m:口, d:ひげ, h:髪, a:飾り, sk:肌の色, hc:髪の色 }（全部 0 から）
(function () {
  const INK = '#1a1a1a'
  const SKIN = ['#ffe3d0', '#f6cba5', '#e3a97a', '#c68642', '#8d5524', '#5a3820', '#c9e8b0', '#b5cdf0']
  const HAIR = ['#1a1a1a', '#4a2c17', '#8b5a2b', '#e0b040', '#c8432f', '#ececec', '#3b6fd9', '#d95fa8']
  const st = (w = 2.4) => `stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`
  const mir = g => `<g transform="translate(100 0) scale(-1 1)">${g}</g>`
  const both = g => g + mir(g)

  const SHAPE = [
    c => `<ellipse cx="50" cy="55" rx="27" ry="30" fill="${c}" ${st()}/>`,
    c => `<ellipse cx="50" cy="54" rx="24" ry="33" fill="${c}" ${st()}/>`,
    c => `<rect x="23" y="23" width="54" height="63" rx="14" fill="${c}" ${st()}/>`,
    c => `<path d="M24 28H76V50Q76 70 50 89Q24 70 24 50Z" fill="${c}" ${st()}/>`,
    c => `<ellipse cx="50" cy="57" rx="30" ry="27" fill="${c}" ${st()}/>`,
    c => `<path d="M23 46Q23 20 50 20Q77 20 77 46Q77 85 50 87Q23 85 23 46Z" fill="${c}" ${st()}/>`,
    c => `<path d="M27 24H73Q78 24 78 30L74 66Q70 87 50 87Q30 87 26 66L22 30Q22 24 27 24Z" fill="${c}" ${st()}/>`
  ]
  const EAR = c => `<circle cx="21" cy="56" r="6" fill="${c}" ${st(2)}/><circle cx="79" cy="56" r="6" fill="${c}" ${st(2)}/>`
  const NOSE = `<path d="M50 56Q53 62 49 63" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" opacity=".65"/>`

  const EYE = [
    '<circle cx="38" cy="50" r="3.3" fill="#1a1a1a"/>',
    `<ellipse cx="38" cy="50" rx="6.2" ry="5" fill="#fff" ${st(2)}/><circle cx="39.5" cy="50.5" r="2.8" fill="#1a1a1a"/>`,
    `<path d="M32 52Q38 45 44 52" fill="none" ${st(2.8)}/>`,
    `<path d="M31 52Q38 44 45 48Q38 56 31 52Z" fill="#fff" ${st(2)}/><circle cx="39" cy="50" r="2.4" fill="#1a1a1a"/>`,
    `<ellipse cx="38" cy="50" rx="5.2" ry="7" fill="#1a1a1a"/><circle cx="36.5" cy="47" r="2" fill="#fff"/><circle cx="39.5" cy="53" r="1" fill="#fff"/>`,
    `<path d="M32 50H44" fill="none" ${st(2.6)}/><path d="M33.5 50A4.5 4.5 0 0 0 42.5 50Z" fill="#1a1a1a"/>`,
    `<path d="M33 46L43 55M43 46L33 55" fill="none" ${st(2.8)}/>`,
    `<circle cx="38" cy="50" r="6.4" fill="#fff" ${st(2)}/><circle cx="38" cy="50" r="1.8" fill="#1a1a1a"/>`
  ]
  const BROW = [
    () => '',
    c => `<path d="M31 41H45" stroke="${c}" stroke-width="3.4" stroke-linecap="round" fill="none"/>`,
    c => `<path d="M31 37L45 42.5" stroke="${c}" stroke-width="3.4" stroke-linecap="round" fill="none"/>`,
    c => `<path d="M31 43L45 38" stroke="${c}" stroke-width="3.4" stroke-linecap="round" fill="none"/>`,
    c => `<path d="M31 42Q38 35 45 41" stroke="${c}" stroke-width="3" stroke-linecap="round" fill="none"/>`,
    c => `<path d="M34 41H43" stroke="${c}" stroke-width="2" stroke-linecap="round" fill="none"/>`,
    c => `<path d="M30 42Q38 36 46 40" stroke="${c}" stroke-width="5.6" stroke-linecap="round" fill="none"/>`,
    c => `<path d="M31 41H36M39 41H45" stroke="${c}" stroke-width="3.2" stroke-linecap="round" fill="none"/>`
  ]
  const MOUTH = [
    `<path d="M40 70Q50 80 60 70" fill="none" ${st(2.6)}/>`,
    `<path d="M42 73H58" fill="none" ${st(2.8)}/>`,
    `<path d="M38 68Q50 88 62 68Z" fill="#7a1f1f" ${st(2.2)}/><path d="M41 69.5H59" stroke="#fff" stroke-width="3" fill="none"/>`,
    `<path d="M41 77Q50 68 59 77" fill="none" ${st(2.6)}/>`,
    `<ellipse cx="50" cy="73" rx="4" ry="5" fill="#7a1f1f" ${st(2)}/>`,
    `<path d="M42 73Q52 75 60 67" fill="none" ${st(2.6)}/>`,
    `<path d="M40 70Q50 80 60 70Z" fill="#7a1f1f" ${st(2.2)}/><path d="M45 74Q50 84 55 74Z" fill="#e8708a" ${st(1.6)}/>`,
    `<path d="M40 70Q50 78 60 70" fill="none" ${st(2.6)}/><path d="M43 71.5L45 76L47.5 73M57 71.5L55 76L52.5 73" fill="#fff" ${st(1.4)}/>`
  ]
  // ひげは口の下に描く（口が上に重なる）
  const BEARD = [
    () => '',
    c => `<g fill="${c}" opacity=".8">${[[36, 72], [40, 78], [45, 82], [50, 84], [55, 82], [60, 78], [64, 72], [38, 66], [62, 66], [43, 76], [57, 76], [50, 79]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="1.2"/>`).join('')}</g>`,
    c => `<path d="M39 67Q50 62 61 67Q50 70 39 67Z" fill="${c}" ${st(1.8)}/>`,
    c => `<path d="M50 65Q40 61 33 66Q31 62 36 62Q44 62 50 65Q56 62 64 62Q69 62 67 66Q60 61 50 65Z" fill="${c}" ${st(1.8)}/>`,
    c => `<path d="M43 78Q50 90 57 78Q50 82 43 78Z" fill="${c}" ${st(1.8)}/>`,
    c => `<path d="M24 56Q25 80 50 90Q75 80 76 56Q74 66 66 64Q58 62 50 64Q42 62 34 64Q26 66 24 56Z" fill="${c}" ${st(2)}/>`,
    c => `<path d="M30 74Q50 86 70 74Q70 92 50 100Q30 92 30 74Z" fill="${c}" ${st(2)}/>`,
    c => `<path d="M39 67Q50 62 61 67Q50 70 39 67Z M46 80Q50 86 54 80Q50 83 46 80Z" fill="${c}" ${st(1.8)}/>`
  ]
  const HAIR_BACK = [
    () => '',
    () => '',
    () => '',
    c => `<path d="M19 52Q16 12 50 12Q84 12 81 52L84 94H66V54H34V94H16Z" fill="${c}" ${st(2.2)}/>`,
    () => '',
    c => `<circle cx="50" cy="38" r="35" fill="${c}" ${st(2.2)}/>`,
    c => `<circle cx="14" cy="62" r="10" fill="${c}" ${st(2)}/><circle cx="86" cy="62" r="10" fill="${c}" ${st(2)}/>`,
    c => `<circle cx="50" cy="12" r="8" fill="${c}" ${st(2)}/>`
  ]
  const HAIR_FRONT = [
    () => '<path d="M38 28Q44 24 50 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>',
    c => `<path d="M22 47Q18 17 50 16Q82 17 78 47Q72 31 50 30Q28 31 22 47Z" fill="${c}" ${st(2.2)}/>`,
    c => `<path d="M41 28L40 12L45 20L50 4L55 20L60 12L59 28Z" fill="${c}" ${st(2.2)}/><path d="M23 44Q24 30 41 28H59Q76 30 77 44Q70 34 50 34Q30 34 23 44Z" fill="${c}" ${st(2)}/>`,
    c => `<path d="M23 46Q26 22 50 22Q74 22 77 46Q64 31 50 34Q36 31 23 46Z" fill="${c}" ${st(2.2)}/>`,
    c => `<path d="M22 47L19 24L32 32L38 11L48 28L58 9L64 30L77 18L78 47Q70 35 50 35Q30 35 22 47Z" fill="${c}" ${st(2.2)}/>`,
    c => `<path d="M26 42Q50 24 74 42Q50 34 26 42Z" fill="${c}" ${st(2)}/>`,
    c => `<path d="M22 47Q18 16 50 16Q82 16 78 47L74 33H26Z" fill="${c}" ${st(2.2)}/>`,
    c => `<path d="M24 42Q26 22 50 22Q74 22 76 42Q64 28 50 28Q36 28 24 42Z" fill="${c}" ${st(2.2)}/>`
  ]
  const ACC = [
    '',
    `<g fill="rgba(180,220,255,.25)" ${st(2.2)}><circle cx="38" cy="50" r="9"/><circle cx="62" cy="50" r="9"/></g><path d="M47 49Q50 46 53 49M29 49L22 46M71 49L78 46" fill="none" ${st(2)}/>`,
    `<path d="M26 44H74V52Q74 60 66 60Q58 60 56 52H44Q42 60 34 60Q26 60 26 52Z" fill="#1a1a1a" ${st(2)}/><path d="M30 47H38" stroke="#fff" stroke-width="1.6" opacity=".5" stroke-linecap="round"/>`,
    `<path d="M33 32L45 62" fill="none" stroke="#c8432f" stroke-width="3" stroke-linecap="round"/><path d="M29 44L40 40M31 51L42 47" stroke="#c8432f" stroke-width="1.6" stroke-linecap="round"/>`,
    `<path d="M24 36L76 64" fill="none" ${st(2)}/><path d="M55 44Q70 44 70 52Q70 60 61 60Q54 58 54 50Z" fill="#1a1a1a" ${st(2)}/>`,
    `<path d="M22 32Q50 24 78 32L79 40Q50 33 21 40Z" fill="#c8432f" ${st(2)}/><path d="M78 34L90 28L88 40Z" fill="#c8432f" ${st(1.8)}/><circle cx="50" cy="35" r="3.4" fill="#ececec" opacity=".9"/>`,
    `<circle cx="30" cy="63" r="6" fill="#ef6b8a" opacity=".5"/><circle cx="70" cy="63" r="6" fill="#ef6b8a" opacity=".5"/>`,
    `<rect x="55" y="64" width="16" height="7" rx="1.5" transform="rotate(-20 63 67)" fill="#f0c9a0" ${st(1.6)}/><path d="M60 64.5L66 69.5" stroke="#b88a5a" stroke-width="1" opacity=".7"/>`
  ]
  const COUNTS = { s: SHAPE.length, e: EYE.length, b: BROW.length, m: MOUTH.length, d: BEARD.length, h: HAIR_FRONT.length, a: ACC.length, sk: SKIN.length, hc: HAIR.length }
  const DEFAULT = { s: 0, e: 0, b: 1, m: 0, d: 0, h: 1, a: 0, sk: 1, hc: 0 }

  function norm(f) {
    const o = {}
    for (const k in COUNTS) { const v = f && Number.isFinite(+f[k]) ? Math.floor(+f[k]) : DEFAULT[k]; o[k] = Math.max(0, Math.min(COUNTS[k] - 1, v)) }
    return o
  }
  function svg(face, cls) {
    const f = norm(face), sk = SKIN[f.sk], hc = HAIR[f.hc]
    return `<svg class="${cls || 'face'}" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="#243049"/>`
      + HAIR_BACK[f.h](hc) + EAR(sk) + SHAPE[f.s](sk) + NOSE + BEARD[f.d](hc)
      + both(EYE[f.e]) + both(BROW[f.b](hc)) + MOUTH[f.m] + HAIR_FRONT[f.h](hc) + ACC[f.a] + '</svg>'
  }
  const rnd = n => Math.floor(Math.random() * n)
  function random() { const o = {}; for (const k in COUNTS) o[k] = rnd(COUNTS[k]); return o }
  window.Face = { svg, norm, random, COUNTS, DEFAULT, SKIN, HAIR }
})()
