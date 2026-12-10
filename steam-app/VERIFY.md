# R1 の検証結果（2026-12-10・この Mac だけ）

環境: macOS arm64（Darwin 25.5）・Node 26.4・Electron 38.2.0・Playwright 1.62 の _electron・音は --mute-audio。検査は `node verify.mjs`。

| 項目 | 結果 |
|---|---|
| 1 起動のコンソールエラー | 0（起動 A・再起動 B・ネット無し C の全部で、console error と pageerror が 0 件） |
| 2 1試合 | タイトル表示 → はじめる → ホーム → 出撃 → 決着（勝ち・38秒の試合を timescale 2・実時間25秒・Lv1→2・コイン70）→ 結果画面表示 → 「ホームへ」でホームに戻る |
| 3 セーブ | 閉じて同じ userData で起動し直すと koma-* 9キー（koma-prof 421文字・Lv など）が同一。origin は app://game に固定 |
| 4 ネット無し | 名前解決を全部失敗させて起動（--host-resolver-rules）。タイトルが出て M PLUS 1 の同梱 woff2 が読まれ、check('800 20px "M PLUS 1"') は true、外部へのリクエスト 0（blob: だけ） |
| 5 Steam 無し | App ID 無し→ state=off。App ID 480 を与えて Steam クライアント無し→ state=failed（"Could not determine Steam client install directory."）で、ゲームは普通に起動。steamworks.js の読み込み失敗も try で包んである |
| 6 時間・fps | 起動から操作可能（__kbReady）まで 1.3〜5.1 秒（初回 5.1・2回目以降 約1.2・同じ窓の再読み込み 約0.5）。fps は タイトル 60.5・試合中 59.5（この Mac の実 GPU・rAF の1秒計測。上限60） |

そのほか確認した事
- contextIsolation あり: 画面から require・process は見えず、見えるのは window.komaSteam.status() だけ
- 外部リンク（window.open・target=_blank のリンク）は shell.openExternal に回る（実際のブラウザは開かず、呼び出しを記録して確認）。現行のゲームに外部リンク・計測・共有は無く、通信は Google Fonts だけだった。app:// と blob: 以外の通信は webRequest で止める（止めた件数 0）
- Esc では窓は閉じない（Esc は何もせずゲームへ）。終了は窓の × か Alt+F4
- F11 と Alt+Enter で全画面の入り切り。Playwright のキー入力は before-input-event を通らないため、同じイベントを main で発火して確認（本物のキー押下ではない）。fullscreen:false を明示すると mac では全画面にできない罠を直した

確かめていない事（この Mac では不可・未実施）
- Windows での起動・組み立て（electron-builder の dist:win は未実行・設定を書いただけ。steamworks.js のネイティブは asarUnpack に指定）
- Steam クライアント経由の起動・オーバーレイ（Shift+Tab）・実績。App ID 未取得
- 本物のキー押下での F11・Alt+Enter、ゲームパッド
- 「タイトルに戻る」: このゲームは結果から「ホームへ」でホームに戻り、タイトルは起動時と練習の終了でしか出ない。ここは現行仕様のまま
- 日本語以外の OS 言語での起動（検査は ja の Mac）
