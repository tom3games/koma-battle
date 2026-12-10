// Steam との接点はこの1ファイルだけ。steamworks.js は無くても・App ID が無くても・Steam が動いていなくても落ちない。
// 状態: 'off'（App ID なし）| 'missing'（steamworks.js なし）| 'failed'（init に失敗）| 'ready'
const fs = require('node:fs')
const path = require('node:path')

let client = null
let st = { state: 'off', reason: 'App ID が未設定', appId: null, name: null }

function readAppId(dir) {
  if (process.env.KOMA_STEAM_APPID) return Number(process.env.KOMA_STEAM_APPID) || null
  try { return Number(fs.readFileSync(path.join(dir, 'steam_appid.txt'), 'utf8').trim()) || null } catch (e) { return null }
}

// app の ready 前に呼ぶ（オーバーレイの有効化が ready 前である必要があるため）
function init(dir) {
  let sw
  try { sw = require('steamworks.js') } catch (e) { st = { state: 'missing', reason: 'steamworks.js が無い', appId: null, name: null }; return st }
  const appId = readAppId(dir)
  if (!appId) { st = { state: 'off', reason: 'App ID が未設定', appId: null, name: null }; return st }
  try {
    client = sw.init(appId)
    try { sw.electronEnableSteamOverlay() } catch (e) { /* オーバーレイが使えなくても続ける */ }
    let name = null
    try { name = client.localplayer.getName() } catch (e) {}
    st = { state: 'ready', reason: '', appId, name }
  } catch (e) {
    client = null
    st = { state: 'failed', reason: String(e && e.message || e).slice(0, 200), appId, name: null }
  }
  return st
}

const status = () => ({ ...st })
module.exports = { init, status }
