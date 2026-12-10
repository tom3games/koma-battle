// ジャイロ・ラグナロク PC 版の起動: docs/ のゲームを app://game/ で配る（file:// だと fetch が通らない）。
// 配る origin を app://game に固定するので localStorage（セーブ）は再起動しても残る。
const { app, BrowserWindow, protocol, Menu, shell, session, ipcMain } = require('electron')
const path = require('node:path')
const fs = require('node:fs')
const steam = require('./steam.js')

const APP_DIR = path.join(__dirname, '..')
const GAME = app.isPackaged ? path.join(process.resourcesPath, 'game') : path.join(APP_DIR, '..', 'docs')
const FONTS = path.join(APP_DIR, 'fonts')
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.json': 'application/json', '.wasm': 'application/wasm', '.md': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8' }

if (process.env.KOMA_USERDATA) app.setPath('userData', process.env.KOMA_USERDATA)
if (process.env.KOMA_MUTE) app.commandLine.appendSwitch('mute-audio') // 検査の時は音を出さない
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required')
app.commandLine.appendSwitch('ignore-gpu-blocklist')
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }])
steam.init(APP_DIR)

// 公開版の index.html は Google Fonts を読む。同梱の M PLUS 1 に差し替える（docs/ のファイルは変えない）
const FONT_LINKS = /<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\s*<link rel="preconnect" href="https:\/\/fonts\.gstatic\.com" crossorigin>\s*<link href="https:\/\/fonts\.googleapis\.com[^>]*>/
function indexHtml() {
  const src = fs.readFileSync(path.join(GAME, 'index.html'), 'utf8')
  if (!FONT_LINKS.test(src)) console.warn('[koma] Google Fonts の行が見つからない。差し替えなし')
  return src.replace(FONT_LINKS, '<link rel="stylesheet" href="/__fonts/mplus1.css">')
}

const blocked = []
function handle(req) {
  const u = new URL(req.url)
  let p = decodeURIComponent(u.pathname); if (p === '/' || p === '') p = '/index.html'
  if (p === '/index.html') return new Response(indexHtml(), { headers: { 'content-type': TYPES['.html'] } })
  const base = p.startsWith('/__fonts/') ? FONTS : GAME
  const rel = p.startsWith('/__fonts/') ? p.slice('/__fonts'.length) : p
  const file = path.normalize(path.join(base, rel))
  if (!file.startsWith(base + path.sep)) return new Response('no', { status: 403 })
  try {
    const buf = fs.readFileSync(file)
    return new Response(buf, { headers: { 'content-type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream' } })
  } catch (e) { return new Response('not found', { status: 404 }) }
}

function openExternal(url) { if (/^https?:\/\//i.test(url)) shell.openExternal(url) } // 外のページは OS のブラウザで

function createWindow() {
  const win = new BrowserWindow({ width: 1280, height: 720, minWidth: 800, minHeight: 450, backgroundColor: '#0c0d11', autoHideMenuBar: true, title: 'ジャイロ・ラグナロク',
    ...(process.env.KOMA_FULLSCREEN ? { fullscreen: true } : {}), // false を明示すると mac では全画面にできなくなる
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false, preload: path.join(__dirname, 'preload.js'), devTools: !app.isPackaged || !!process.env.KOMA_DEBUG } })
  win.setMenuBarVisibility(false)
  win.webContents.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown') return
    if (i.key === 'F11' || (i.alt && i.key === 'Enter')) { win.setFullScreen(!win.isFullScreen()); e.preventDefault() }
    // Esc は何もしない（ゲームへそのまま渡す）。終了は窓の × か Alt+F4
  })
  win.webContents.setWindowOpenHandler(({ url }) => { openExternal(url); return { action: 'deny' } })
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://')) { e.preventDefault(); openExternal(url) } })
  win.loadURL('app://game/index.html' + (process.env.KOMA_QUERY || ''))
  return win
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null)
  protocol.handle('app', handle)
  // ゲームが自分から外へ通信しないようにする（app:// と devtools 以外は止める）。止めた物は記録
  session.defaultSession.webRequest.onBeforeRequest((d, cb) => {
    if (/^(app|devtools|data|blob|chrome-extension):/.test(d.url)) return cb({})
    blocked.push(d.url); if (process.env.KOMA_DEBUG) console.warn('[koma] blocked', d.url); cb({ cancel: true })
  })
  ipcMain.handle('steam:status', () => steam.status())
  createWindow()
})
app.on('window-all-closed', () => app.quit())
globalThis.__komaBlocked = blocked
