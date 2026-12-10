// 画面側に渡すのは Steam の状態を問う口だけ（contextIsolation あり・Node は渡さない）
const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('komaSteam', { status: () => ipcRenderer.invoke('steam:status') })
