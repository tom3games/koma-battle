// PC で遊ぶ時の土台（2026-12-10）。ui.js より先に読む。
// 1) キーの割り当て（ブラウザ版でも効く） 2) Steam 版（Electron の器が window.komaPC を渡した時だけ）: セーブのファイル・実績・全画面・終了
;(() => {
  const P = window.komaPC || null
  const LSK = k => /^koma-/.test(k)

  // ---------- セーブ: 正本はファイル（Steam クラウドで運ばれる）。起動時にファイル → localStorage、以後は書くたびに両方へ ----------
  if (P) {
    let d = null; try { d = P.load() } catch (e) { console.error(e) }
    const ls = window.localStorage
    const mine = () => { const o = []; for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (LSK(k)) o.push(k) } return o }
    if (d && d.data && Object.keys(d.data).length) {
      for (const k of mine()) if (!(k in d.data)) ls.removeItem(k)
      for (const k in d.data) if (LSK(k)) ls.setItem(k, d.data[k])
    } else { const o = ls.getItem('pc-owner'); for (const k of mine()) if (d && o && o !== 'local' && o !== d.who) ls.removeItem(k); else P.set(k, ls.getItem(k)) }
    if (d && d.who) ls.setItem('pc-owner', d.who)
    const set0 = Storage.prototype.setItem, del0 = Storage.prototype.removeItem
    Storage.prototype.setItem = function (k, v) { set0.call(this, k, v); if (this === ls && LSK(k)) P.set(String(k), String(v)) }
    Storage.prototype.removeItem = function (k) { del0.call(this, k); if (this === ls && LSK(k)) P.del(String(k)) }
    // 初めての起動は Steam の言語に合わせる（日本語以外は英語）
    if (!ls.getItem('koma-lang') && d && d.lang) ls.setItem('koma-lang', d.lang === 'japanese' ? 'ja' : 'en')
    document.documentElement.classList.add('pc-app')
  }
  const get = (k, v) => { try { const x = localStorage.getItem(k); return x === null ? v : x } catch (e) { return v } }
  const put = (k, v) => { try { localStorage.setItem(k, v) } catch (e) {} }

  // ---------- キーの割り当て ----------
  const ACT = [
    ['up', 'KeyW', '前へ', 'Forward'], ['left', 'KeyA', '左へ', 'Left'], ['down', 'KeyS', '後ろへ', 'Back'], ['right', 'KeyD', '右へ', 'Right'],
    ['jump', 'Space', 'ジャンプ', 'Jump'], ['run', 'ShiftLeft', '速く', 'Run'], ['brace', 'KeyF', '踏ん張り', 'Brace'], ['aim', 'KeyC', '相手に照準', 'Aim'],
  ]
  const DEF = Object.fromEntries(ACT.map(a => [a[0], a[1]]))
  const KC = { Space: [' ', 32], ShiftLeft: ['Shift', 16] }
  const OKKEY = /^(Key[A-Z]|Digit\d|Numpad\w+|Arrow\w+|Space|Shift(Left|Right)|Control(Left|Right)|Alt(Left|Right)|Tab|CapsLock|Comma|Period|Slash|Semicolon|Quote|Bracket(Left|Right)|Minus|Equal|Backquote|Backslash|IntlRo|IntlYen)$/
  let bind = Object.assign({}, DEF)
  try { const s = JSON.parse(get('koma-keys', 'null')); if (s) for (const k in DEF) if (typeof s[k] === 'string' && OKKEY.test(s[k])) bind[k] = s[k] } catch (e) {}
  if (new Set(Object.values(bind)).size !== ACT.length) bind = Object.assign({}, DEF)
  const keyName = c => ({ Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'R Shift', ControlLeft: 'Ctrl', ControlRight: 'R Ctrl', AltLeft: 'Alt', AltRight: 'R Alt', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Minus: '-', Equal: '=', Backquote: '`', Backslash: '\\' }[c] || c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num '))
  const custom = () => ACT.some(a => bind[a[0]] !== a[1])
  const down = {}
  function onKey(e) {
    if (!e.isTrusted && !window.__keyTest) return
    if (e.__koma) return
    if (!(window.KB && KB.screen === 'hud') || (e.target && e.target.tagName === 'INPUT')) return
    const a = e.type === 'keyup' && down[e.code] || Object.keys(bind).find(k => bind[k] === e.code)
    if (e.type === 'keydown' && a) down[e.code] = a; else if (e.type === 'keyup') delete down[e.code]
    const to = a && DEF[a]
    if (to === e.code) return                                             // 割り当てを変えていない
    if (!a && !Object.values(DEF).includes(e.code)) return                // 関係ないキー
    e.stopImmediatePropagation(); e.preventDefault()
    if (!a) return                                                        // 元のキーは、ほかへ移したので効かなくする
    const [key, kc] = KC[to] || [to.slice(3).toLowerCase(), to.charCodeAt(3)]
    const n = new KeyboardEvent(e.type, { code: to, key, location: to === 'ShiftLeft' ? 1 : 0, bubbles: true, cancelable: true, repeat: e.repeat })
    Object.defineProperty(n, 'keyCode', { value: kc }); Object.defineProperty(n, 'which', { value: kc }); n.__koma = true
    e.target.dispatchEvent(n)
  }
  addEventListener('keydown', onKey, true); addEventListener('keyup', onKey, true)

  // 操作の説明に出る <b>キー</b> を、今の割り当てに直す
  function keyHtml(h) {
    if (!custom()) return h
    const move = ['up', 'left', 'down', 'right'].map(k => keyName(bind[k])).join(' ')
    const run = keyName(bind.run)
    return h.replace(/<b>(WASD|Shift|Shift2回|Shift x2|Space|F|C)(2回押し| x2)?<\/b>/g, (m, k) => `<b>${k === 'WASD' ? move : k === 'Shift' ? run : k === 'Shift2回' ? run + ' 2回' : k === 'Shift x2' ? run + ' x2' : k === 'Space' ? keyName(bind.jump) : k === 'F' ? keyName(bind.brace) : keyName(bind.aim)}</b>`)
  }

  // ---------- 画質: 縦の画素の上限。PC の画面が大きくても重くならないように ----------
  const QL = ['low', 'mid', 'high'], LINES = { low: 720, mid: 1080, high: 2160 }
  let quality = QL.includes(get('koma-quality', '')) ? get('koma-quality', '') : 'high'
  const dpr = () => { const d = Math.min(window.devicePixelRatio || 1, 1.25); return Math.min(d, LINES[quality] / Math.max(1, innerHeight)) }

  window.KBPC = { app: !!P, P, ACT, keyName, keyHtml, custom, bind: () => bind, dpr, quality: () => quality, QL,
    setQuality(q) { quality = q; put('koma-quality', q) },
    // 同じキーを使っている操作とは入れ替える
    setKey(act, code) { if (!OKKEY.test(code)) return false; const o = Object.keys(bind).find(k => bind[k] === code); if (o && o !== act) bind[o] = bind[act]; bind[act] = code; put('koma-keys', JSON.stringify(bind)); return true },
    resetKeys() { bind = Object.assign({}, DEF); put('koma-keys', JSON.stringify(bind)) },
    ach(ids) { if (P && ids.length) P.unlock(ids) },
  }
})()
