// ゲームパッド（2026-12-10 Steam 版の R2）。ブラウザの Gamepad API を読み、試合は Unity の命令へ、メニューは枠（#padRing）の移動へ変える。
// パッドを触ると body.pad が付き、マウス・キーボード・指を使うと外れる。表示の文言は ui.js の pb() がここの KB.padName を使う
;(() => {
  const KB = window.KB, U = KB.ui, $ = id => document.getElementById(id)
  const B = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, BACK: 8, START: 9, L3: 10, R3: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 }
  const NAMES = {
    xbox: { A: 'A', B: 'B', X: 'X', Y: 'Y', LB: 'LB', RB: 'RB', LT: 'LT', RT: 'RT', BACK: 'View', START: 'Menu', R3: 'R3' },
    ps: { A: '×', B: '○', X: '□', Y: '△', LB: 'L1', RB: 'R1', LT: 'L2', RT: 'R2', BACK: 'Create', START: 'Options', R3: 'R3' },
    nin: { A: 'B', B: 'A', X: 'Y', Y: 'X', LB: 'L', RB: 'R', LT: 'ZL', RT: 'ZR', BACK: '-', START: '+', R3: 'R3' },
  }
  let kind = 'xbox', on = false, prev = [], last = performance.now(), activeIdx = -1
  KB.padName = k => NAMES[kind][k] || k
  KB.padOn = () => on

  // ---------- 使っている機器の切り替え ----------
  function setPad(v) {
    if (on === v) return
    on = v
    document.body.classList.toggle('pad', v)
    if (v && document.pointerLockElement && document.exitPointerLock) document.exitPointerLock()
    U.send('pad|' + (v ? 1 : 0))
    if (!v) { release(); ring.hidden = true; panel = false }
    U.relabel(); renderPause()
  }
  const leave = () => { if (on) setPad(false) }
  addEventListener('keydown', e => { if (e.isTrusted) leave() }, true)
  addEventListener('pointerdown', e => { if (e.isTrusted) leave() }, true)
  addEventListener('mousemove', e => { if (e.isTrusted && Math.abs(e.movementX) + Math.abs(e.movementY) > 3) leave() })
  addEventListener('gamepaddisconnected', e => { if (e.gamepad.index === activeIdx && on) { release(); if (canPause()) setPause(true) } })
  addEventListener('blur', () => { release(); if (on && canPause()) setPause(true) })

  // ---------- 試合の操作 ----------
  const held = { mv: '0,0', sprint: 0, brace: 0, sp: 0 }
  function put(k, cmd, v) { if (held[k] === v) return; held[k] = v; U.send(`${cmd}|${v}`) }
  function release() { put('mv', 'move', '0,0'); put('sprint', 'sprint', 0); put('brace', 'brace', 0); put('sp', 'padsp', 0) }
  const DEAD = 0.2
  function stick(x, y) { const l = Math.hypot(x, y); if (l < DEAD) return [0, 0]; const s = Math.min(1, (l - DEAD) / (0.95 - DEAD)) / l; return [x * s, y * s] }
  function dpad(gp) { const b = i => gp.buttons[i] && gp.buttons[i].pressed ? 1 : 0; return [b(B.RIGHT) - b(B.LEFT), b(B.DOWN) - b(B.UP)] }
  const phase = () => KB.state && KB.state.ph
  const inMatch = () => KB.screen === 'hud' && (phase() === 'count' || phase() === 'fight')
  const watching = () => KB.screen === 'hud' && KB.state && KB.state.sw === 1
  const canPause = () => inMatch() && !paused

  function play(gp, hit, dt) {
    let [mx, my] = stick(gp.axes[0] || 0, gp.axes[1] || 0)
    const [dx, dy] = dpad(gp); if (dx || dy) { const l = Math.hypot(dx, dy); mx = dx / l; my = dy / l }
    const [lx, ly] = stick(gp.axes[2] || 0, gp.axes[3] || 0)
    const down = i => !!(gp.buttons[i] && gp.buttons[i].pressed)
    if (mx || my) U.tutInput()
    // 踏ん張りは押している間だけ。動きは止めて送る（Unity 側は動いている間は踏ん張れない）
    const brace = down(B.B) && phase() === 'fight' ? 1 : 0
    put('brace', 'brace', brace)
    put('mv', 'move', brace ? '0,0' : `${mx.toFixed(2)},${(-my).toFixed(2)}`)
    put('sprint', 'sprint', gp.buttons[B.LT] && gp.buttons[B.LT].value > 0.3 ? 1 : 0)
    // 視点: 倒し切って1秒に約150度
    if (lx || ly) { const s = U.sens(); const c = v => v * Math.abs(v); U.send(`tlook|${(c(lx) * 350 * dt * s).toFixed(2)},${(c(ly) * 220 * dt * s).toFixed(2)}`) }
    if (phase() !== 'fight') { put('sp', 'padsp', 0); return }
    if (hit(B.A)) U.send('jump')
    if (hit(B.X) || hit(B.RT)) U.send('dash')
    put('sp', 'padsp', down(B.Y) ? 1 : 0)   // 短く押すと必殺、ゲージ3本なら長押しで極大（判定は Unity。マウスの右クリックと同じ）
    if (hit(B.LB)) U.send('super')
    if (hit(B.RB)) { const l = Math.hypot(mx, my); U.send(l > 0.1 ? `lean|${(mx / l).toFixed(2)},${(-my / l).toFixed(2)}` : 'lean|0,1') }
    if (hit(B.R3)) U.send('aimc')
  }

  // 当たりの振動（自分が関わった時だけ）
  let rumbleT = 0
  KB.padEv = m => {
    if (!on) return
    const now = performance.now()
    let p = 0, ms = 0
    if (m.k === 'hit' && (m.a === 0 || m.b === 0)) { p = Math.min(1, 0.2 + (m.p || 0) / 14); ms = m.big ? 180 : 90 }
    else if (m.k === 'ko' && m.i === 0) { p = 1; ms = 350 }
    if (!p || (now - rumbleT < 120 && p < 0.9)) return
    rumbleT = now
    const gp = pads()[activeIdx], v = gp && gp.vibrationActuator
    if (v && v.playEffect) { try { const r = v.playEffect('dual-rumble', { duration: ms, strongMagnitude: p * 0.7, weakMagnitude: p * 0.5 }); if (r && r.catch) r.catch(() => {}) } catch (e) {} }
  }

  // ---------- 一時停止 ----------
  let paused = false
  function setPause(v) {
    if (paused === v) return
    if (v && !inMatch()) return
    paused = v; release()
    U.send('pause|' + (v ? 1 : 0))
    $('pause').hidden = !v
    if (v) { cur = null; renderPause(); block(250) }
    else block(200)
  }
  KB.setPause = setPause; KB.isPaused = () => paused
  const how = () => U.padHow()
  function renderPause() {
    if (!paused) return
    $('psHow').innerHTML = on ? how().map(r => `<span><b>${r[0]}</b>${r[1]}</span>`).join('') : ''
    $('psQuit').textContent = U.quitLabel()
  }
  $('psResume').onclick = () => { U.snd('ui', 0.4); setPause(false); U.lockMouse() }
  $('psQuit').onclick = () => { U.snd('ui', 0.4); setPause(false); U.quit() }

  // ---------- メニュー: 枠の移動 ----------
  const ring = document.createElement('div'); ring.id = 'padRing'; ring.hidden = true; document.body.appendChild(ring)
  let cur = null, curRect = null, curLayer = '', panel = false, blockT = 0
  const block = ms => { blockT = Math.max(blockT, performance.now() + ms) }
  const coachFin = () => U.tut() && $('coach').classList.contains('fin')
  // いま操作する画面。null なら試合の操作
  function layer() {
    if (paused) return { id: 'pause', roots: ['#pause'] }
    if (KB.screen === 'title') return { id: 'title', roots: ['#title'] }
    if (KB.screen === 'hub') return { id: 'hub:' + U.page(), roots: ['.pg.on', '#hdr', '#nav'] }
    if (KB.screen === 'result') return { id: 'result', roots: ['#result'] }
    if (coachFin()) return { id: 'coach', roots: ['#coach'] }
    if (watching()) return { id: 'spec', roots: ['#specBar'] }
    if (panel && KB.screen === 'hud' && U.practice() && !U.tut()) return { id: 'prac', roots: ['#prac'] }
    return null
  }
  function items(L) {
    const out = []
    for (const r of L.roots) { const root = document.querySelector(r); if (!root || root.hidden) continue
      for (const el of root.querySelectorAll('button,input,#achList li.done')) {
        if (el.disabled || el.tabIndex === -2) continue
        const b = el.getBoundingClientRect(); if (b.width < 4 || b.height < 4) continue
        if (getComputedStyle(el).visibility === 'hidden') continue
        out.push(el)
      } }
    return out
  }
  const FIRST = { title: '#btnPlay', 'hub:home': '#btnFight', 'hub:gear': '#slots .arw[data-d="1"]', 'hub:grow': '#shop button:not(:disabled)', 'hub:rec': '#achList li.done', 'hub:set': '#icEdit', 'hub:face': '#fcOpts button.on', result: '#btnAgain', pause: '#psResume', coach: '#coGo', spec: '#specExit', prac: '#prReset' }
  function focus(el) {
    cur = el; if (!el) { ring.hidden = true; return }
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    curRect = el.getBoundingClientRect()
    const body = el.closest('.slot') && el.closest('.slot').querySelector('.slot-body'); if (body && body.onpointerdown) body.onpointerdown()   // 装備の段に乗ったら、その段の説明を出す
  }
  function ensure(L) {
    const all = items(L); if (!all.length) { cur = null; ring.hidden = true; return all }
    if (L.id !== curLayer) {
      curLayer = L.id
      const f = FIRST[L.id] && [...document.querySelectorAll(FIRST[L.id])].find(e => all.includes(e))
      focus(f || all[0])
    } else if (!cur || !all.includes(cur)) {
      // 中身が作り直された（押した後の描き直し）。前の場所に一番近い物へ
      const c = curRect || { left: 0, right: 0, top: 0, bottom: 0 }, cx = (c.left + c.right) / 2, cy = (c.top + c.bottom) / 2
      focus(all.slice().sort((a, b) => dist(a) - dist(b))[0])
      function dist(e) { const r = e.getBoundingClientRect(); return Math.hypot((r.left + r.right) / 2 - cx, (r.top + r.bottom) / 2 - cy) }
    }
    return all
  }
  function move(all, dx, dy) {
    if (!cur) return
    if (cur.type === 'range' && dx) { cur.value = +cur.value + dx * (+cur.step || 1); cur.dispatchEvent(new Event('input')); U.snd('ui', 0.3); return }
    if (document.activeElement && document.activeElement.tagName === 'INPUT') document.activeElement.blur()
    const c = cur.getBoundingClientRect()
    let best = null, bs = 1e9
    // 縦は、まず同じページの中で探す。画面の外にある行より、下に固定されたメニューの方が近いと見えて飛ばしてしまうので
    const pg = dy && cur.closest('.pg'), same = pg ? all.filter(e => pg.contains(e)) : all
    for (const list of same === all ? [all] : [same, all]) { if (best) break
    for (const el of list) {
      if (el === cur) continue
      const r = el.getBoundingClientRect()
      const gx = Math.max(0, r.left - c.right, c.left - r.right), gy = Math.max(0, r.top - c.bottom, c.top - r.bottom)   // 横と縦のすき間（重なっていれば0）
      const ox = (r.left + r.right - c.left - c.right) / 2, oy = (r.top + r.bottom - c.top - c.bottom) / 2
      const main = dx ? ox * dx : oy * dy; if (main <= 2) continue
      if (dx ? (gx === 0 && gy > 0) : (gy === 0 && gx > 0)) continue   // 押した向きには離れていない物（横に押したのに真下、など）
      const s = (dx ? gx : gy) + (dx ? gy : gx) * 2.5 + Math.abs(dx ? oy : ox) * 0.15
      if (s < bs) { bs = s; best = el }
    } }
    if (best) { U.snd('ui', 0.2); focus(best) }
  }
  function press() {
    if (!cur) return
    if (cur.tagName === 'INPUT' && cur.type !== 'range') { if (document.activeElement === cur) { const ok = cur.parentNode.querySelector('button'); cur.blur(); if (ok) ok.click() } else { cur.focus(); cur.select() } return }
    if (cur.type === 'range') return
    cur.click()
  }
  function back() {
    const a = document.activeElement; if (a && a.tagName === 'INPUT') { a.blur(); return }
    U.snd('ui', 0.3)
    if (paused) { setPause(false); return }
    if (KB.screen === 'result') { $('btnHome').click(); return }
    if (panel) { panel = false; ring.hidden = true; curLayer = ''; return }
    if (watching()) { $('specExit').click(); return }
    if (KB.screen === 'hub') { const p = U.page(); if (p === 'face') U.go('set'); else if (p !== 'home') U.go('home'); else U.toTitle() }
  }
  let repDir = '', repT = 0, needNeutral = false   // 画面が切り替わった時に倒したままのスティックで選択が動かないよう、一度戻すまで待つ
  function menu(L, gp, hit, dt) {
    const all = ensure(L)
    const now = performance.now()
    let [x, y] = stick(gp.axes[0] || 0, gp.axes[1] || 0); const [px, py] = dpad(gp); if (px || py) { x = px; y = py }
    const ax = Math.abs(x) > 0.5 || Math.abs(y) > 0.5 ? (Math.abs(x) >= Math.abs(y) ? [Math.sign(x), 0] : [0, Math.sign(y)]) : null
    const dir = ax ? ax.join() : ''
    if (!dir) { repDir = ''; needNeutral = false }
    else if (needNeutral) repDir = dir
    else if (dir !== repDir) { repDir = dir; repT = now + 380; if (now > blockT) move(all, ax[0], ax[1]) }
    else if (now > repT) { repT = now + 120; move(all, ax[0], ax[1]) }
    // 長い一覧は右スティックで送る
    const [, ry] = stick(gp.axes[2] || 0, gp.axes[3] || 0)
    if (ry) { const box = [...document.querySelectorAll('.pg.on, .pg.on *')].find(e => e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY)); if (box) box.scrollTop += ry * 900 * dt }
    if (now > blockT) {
      if (KB.screen === 'hub' && !paused && (hit(B.LB) || hit(B.RB))) {
        const pg = ['home', 'gear', 'grow', 'rec', 'set'], i = pg.indexOf(U.page() === 'face' ? 'set' : U.page())
        U.snd('ui', 0.4); U.go(pg[(i + (hit(B.RB) ? 1 : -1) + pg.length) % pg.length])
      } else if (watching() && !paused && (hit(B.LB) || hit(B.RB))) $(hit(B.RB) ? 'specNext' : 'specPrev').click()
      else if (hit(B.START)) { if (paused) setPause(false); else if (inMatch()) setPause(true); else press() }
      else if (hit(B.A)) press()
      else if (hit(B.B)) back()
      else if (panel && hit(B.BACK)) back()
    }
    if (cur && cur.isConnected && layer()) {
      const r = cur.getBoundingClientRect(); curRect = r
      if (r.width) { ring.hidden = false; ring.style.transform = `translate(${r.left - 5}px,${r.top - 5}px)`; ring.style.width = r.width + 10 + 'px'; ring.style.height = r.height + 10 + 'px' }
    } else ring.hidden = true
  }

  // ---------- 毎フレーム ----------
  const pads = () => { try { return navigator.getGamepads ? navigator.getGamepads() : [] } catch (e) { return [] } }
  const busy = gp => gp.buttons.some(b => b.pressed) || gp.axes.slice(0, 4).some(a => Math.abs(a) > 0.5)
  let lastL = ''
  function tick(now) {
    requestAnimationFrame(tick)
    const dt = Math.min(0.1, (now - last) / 1000); last = now
    let gp = null
    const list = pads()
    for (const g of list) if (g && g.connected && g.mapping === 'standard' && busy(g)) { gp = g; break }
    if (!gp) gp = list[activeIdx]   // mapping が standard でない機器（ハンドルなど）は、軸の並びが分からず勝手に動くので使わない
    if (!gp || !gp.connected) return
    if (gp.index !== activeIdx) { if (!busy(gp)) return; activeIdx = gp.index; prev = []
      const id = gp.id || ''; kind = /054c|playstation|dualshock|dualsense/i.test(id) ? 'ps' : /057e|nintendo|switch|pro controller|joy-con/i.test(id) ? 'nin' : 'xbox'
      if (on) U.relabel() }
    const nowB = gp.buttons.map(b => b.pressed || b.value > 0.5), was = prev; prev = nowB
    if (!on) { if (!document.hasFocus() || !busy(gp)) return; setPad(true); block(60) }
    if (!document.hasFocus()) return
    const hit = i => !!nowB[i] && !was[i]
    if (paused && !inMatch()) setPause(false)
    const L = layer(), id = L ? L.id : ''
    if (id !== lastL) { if (L) { needNeutral = true; release(); block(id === 'result' ? 600 : id === 'coach' || id === 'spec' ? 400 : 120) } else { ring.hidden = true; cur = null; curLayer = '' } lastL = id }
    if (L) { menu(L, gp, hit, dt); return }
    if (KB.screen !== 'hud') return
    if (hit(B.START)) { setPause(true); return }
    if (hit(B.BACK)) { if (U.tut()) { $('coSkip').click(); return } if (U.practice()) { panel = true; return } }
    if (inMatch()) play(gp, hit, dt)
  }
  requestAnimationFrame(tick)
})()
