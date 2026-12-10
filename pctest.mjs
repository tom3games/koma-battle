// PC の設定（キーの割り当て・音量・画質）と実績30個の検査。使い方: node pctest.mjs [url]
import { open, wait } from './lib.mjs'
const url = process.argv[2] || 'http://localhost:5393/'
let ng = 0; const ok = (c, n, x = '') => { console.log(c ? 'OK ' : 'NG ', n, x); if (!c) ng++ }
const { b, p, errs } = await open(url, { w: 1280, h: 720 })
await p.click('#btnPlay'); await wait(400); await p.click('#nav button[data-pg="set"]'); await wait(400)
const box = await p.evaluate(() => { const c = document.querySelector('#pgSet .set-card'); return [c.scrollWidth, c.clientWidth, document.getElementById('fsRow').hidden, document.getElementById('quitRow').hidden, document.getElementById('btnQuit').hidden] })
ok(box[0] <= box[1], '設定の横はみ出しなし', box.slice(0, 2)); ok(box[2] && box[3] && box[4], 'ブラウザ版に全画面・終了は出ない')
await p.screenshot({ path: 'shots/pc_set1.png' })
// 音量
await p.evaluate(() => { const e = document.getElementById('volBgm'); e.value = 0.3; e.dispatchEvent(new Event('input')) })
ok(await p.evaluate(() => Math.abs(Snd.bgmSw.gain.value - 0.3) < 1e-3), 'BGM の音量が効く'); ok(await p.evaluate(() => localStorage.getItem('koma-vbgm')) === '0.3', '音量を覚える')
// 画質
const cw = () => p.evaluate(() => document.getElementById('unity-canvas').height)
const c0 = await cw(); await p.click('#btnQual'); await wait(800); const c1 = await cw(), q1 = await p.textContent('#btnQual')
ok(q1 === '軽い', '画質の表示', q1); await p.setViewportSize({ width: 1920, height: 1080 }); await wait(1200); const c2 = await cw(); ok(c2 <= 725, '軽いは縦720まで', c2)
await p.click('#btnQual'); await p.click('#btnQual'); await wait(1200); ok(await cw() >= 1075, '高いに戻る', await cw()); await p.setViewportSize({ width: 1280, height: 720 })
// キー
await p.click('#btnKeys'); await wait(200)
const setKey = async (a, k) => { await p.click(`#keyBox button[data-k="${a}"]`); await wait(100); await p.keyboard.press(k); await wait(150) }
await setKey('up', 'KeyI'); await setKey('left', 'KeyJ'); await setKey('down', 'KeyK'); await setKey('right', 'KeyL'); await setKey('jump', 'KeyN')
ok(await p.evaluate(() => JSON.stringify(KBPC.bind())).then(s => /KeyI.*KeyJ.*KeyK.*KeyL.*KeyN/.test(s)), 'キーを変えられる'); await p.screenshot({ path: 'shots/pc_set2.png' })
ok((await p.textContent('#how')).includes('I J K L'), '操作の説明も変わる')
await setKey('brace', 'KeyN'); ok(await p.evaluate(() => KBPC.bind().brace === 'KeyN' && KBPC.bind().jump === 'KeyF'), '同じキーは入れ替わる'); await setKey('jump', 'KeyN')
await p.click('#keyBox button[data-k="aim"]'); await p.keyboard.press('Escape'); ok(await p.evaluate(() => KBPC.bind().aim === 'KeyC' && !document.querySelector('.key-b.wait')), 'Esc でやめる')
await p.click('#nav button[data-pg="home"]'); await wait(300)
await p.evaluate(() => { window.__u = []; addEventListener('keydown', e => window.__u.push(e.code)); document.querySelector('#vsPick button[data-n="1"]').click() })
await p.click('#btnFight'); await p.waitForFunction(() => KB.state && KB.state.ph === 'fight', null, { timeout: 60000 })
console.log('state', await p.evaluate(() => JSON.stringify(KB.state).slice(0, 400)))
await p.evaluate(() => KB.send('cpuoff|1'))
const sees = () => p.evaluate(() => window.__u.splice(0))
await sees(); await p.keyboard.press('KeyI'); ok((await sees()).join() === 'KeyW', '新しいキーが W として届く'); await p.keyboard.press('KeyW'); ok((await sees()).length === 0, '元の W は届かない')
const jumps = () => p.evaluate(() => KB.events.filter(e => e.k === 'jump' && e.i === 0).length)
await wait(3000); const j0 = await jumps(); for (let i = 0; i < 5; i++) { await p.keyboard.down('KeyN'); await wait(200); await p.keyboard.up('KeyN'); await wait(1800); console.log('  跳んだ', await jumps(), await p.evaluate(() => [KB.state.ph, KB.state.k[0].air, KB.state.k[0].h, KB.state.sw])) } ok(await jumps() > j0, '新しいキーで本当に跳ぶ', [j0, await jumps()])
const j1 = await jumps(); await wait(1500); await p.keyboard.down('Space'); await wait(150); await p.keyboard.up('Space'); await wait(400); ok(await jumps() === j1, '元の Space では跳ばない')
// 結果 → 実績
await p.evaluate(() => { KB.onUnity(JSON.stringify({ t: 'e', k: 'evo', i: 0, p: 0, x: 0.5, y: 0.5 })) })
await p.evaluate(() => { const r = { t: 'e', k: 'end', win: 1, rank: 1, of: 2, why: '', spin: 0.05, time: 130, specials: 0, kos: 1, koOut: 1, aerial: 5, dealt: 10, dashes: 1, finisher: 'You' }; KB.onUnity(JSON.stringify(r)) })
await wait(1500); const ac = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('koma-prof')).ach).sort().join()); ok(ac === 'air5,close,evo,long,nosp,out1,win1', '決着で実績が付く', ac)
const n = await p.evaluate(() => document.querySelectorAll('#achList li').length); ok(n === 30, '実績は30個', n)
await p.evaluate(() => KB.setLang('en')); const jp = await p.evaluate(() => [...document.querySelectorAll('#achList li, #pgSet')].map(e => e.innerText).join(' ').replace('日本語', '').match(/[ぁ-んァ-ヶ一-龠]+/g)); ok(!jp, '英語の画面に日本語なし', jp)
ok(!errs.length, 'エラーなし', errs.join(' / ')); console.log(ng ? 'NG ' + ng : 'ALL OK'); await b.close(); process.exit(ng ? 1 : 0)
