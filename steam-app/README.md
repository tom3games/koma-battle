# ジャイロ・ラグナロク PC 版の器（R1）

開き方: `cd steam-app && npm ci && npm start`（docs/ のゲームを app://game/ で配る Electron。Steam が無くても起動する。検査は `node verify.mjs`、結果は VERIFY.md）。
Windows 用の組み立て設定は package.json の build（`npm run dist:win` は未実行）。Steam は src/steam.js だけ・App ID は環境変数 KOMA_STEAM_APPID か steam_appid.txt（未コミット）。
Google Fonts の差し替えは src/main.js が配信時に行う（docs/ は変えない）。同梱フォントは M PLUS 1（OFL・fonts/OFL-LICENSE-M-PLUS-1.txt）。
