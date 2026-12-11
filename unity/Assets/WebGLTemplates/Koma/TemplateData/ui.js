// 画面（HTML）側: 読み込み・タイトル・パーツ選び・HUD・スマホの操作・演出・音・結果。3D と物理は Unity 側
window.__jsUp = true
const UI_V = (() => { try { return new URL(document.currentScript.src).searchParams.get('v') } catch (e) { return '' } })()
;(() => {
  const $ = id => document.getElementById(id)
  // ---------- 言語（2026-12-10）。端末の言語が ja なら日本語・それ以外は英語。?lang=ja|en で上書き・設定ページで切り替え（koma-lang に保存） ----------
  let lang = (() => { const q = /[?&]lang=(ja|en)\b/.exec(location.search); if (q) return q[1]; let v = null; try { v = localStorage.getItem('koma-lang') } catch (e) {} if (v === 'ja' || v === 'en') return v; return /^ja/i.test(navigator.language || '') ? 'ja' : 'en' })()
  const tl = (ja, en) => lang === 'en' ? en : ja
  const SEP = () => tl('、', ', ')
  // ゲームパッド（pad.js）: 使っている間はボタンの名前をパッドの物にする
  const padOn = () => document.body.classList.contains('pad')
  const pb = k => KB.padName ? KB.padName(k) : k
  const SLOTS = [
    { key: 'top', name: '上', parts: [
      { n: 'ブラッドファング', d: '攻め重視', f: '当てた時の削りが大きい。守りは薄い。', x: '' },
      { n: 'アイギスウォール', d: '弾かれにくい', f: '重く、当てられても弾かれにくい。', x: '' },
      { n: 'ゼファーウイング', d: '空中で曲がる', f: '軽く、空中で向きを変えられる。', x: '' },
      { n: 'ヴォーテックスエッジ', d: '攻守が中くらい', f: '攻めも守りも中くらい。', x: '' },
      { n: 'ルナティックサイズ', d: '一撃が大きい', f: '当たると大きく削る。守りは薄い。', x: '' } ] },
    { key: 'core', name: '芯', parts: [
      { n: 'エターナルコア', d: '長く回る', f: '回転が長持ちする。動きは少し鈍い。', x: '' },
      { n: 'ソニックコア', d: 'ダッシュが短い', f: 'ダッシュの待ちが短い。回転は減りやすい。', x: '' },
      { n: 'グラビティコア', d: '重い', f: '重く、押されても動きにくい。', x: '' },
      { n: 'フェニックスコア', d: '必殺が早い', f: '必殺のゲージが早くたまる。', x: '' },
      { n: 'アビスコア', d: '回転を吸う', f: '当てて削った分の一部を回復。', x: '' } ] },
    { key: 'leg', name: '足', parts: [
      { n: 'タイタンベース', d: '踏ん張る', f: '踏ん張って飛ばされにくい。', x: '' },
      { n: 'スティンガーニードル', d: 'よく滑る', f: '滑りやすく、回転が減りにくい。', x: '' },
      { n: 'ヘヴンズスプリング', d: '高く跳ぶ', f: '高く跳べる。上からの一撃が重い。', x: '' },
      { n: 'ファントムホイール', d: '足が速い', f: '足が速い。回転は減りやすい。', x: '' },
      { n: 'クレイモアスパイク', d: '踏ん張りと跳び', f: '踏ん張りと跳びが少し上がる。', x: '' } ] },
    { key: 'dir', name: '回転', parts: [
      { n: '右回転', d: '標準', f: 'ふつうの回り。', x: '' },
      { n: '左回転', d: '逆回り', f: '右回りの相手へ与える削りが12%増える。', x: '' } ] },
    { key: 'sp', name: '必殺', parts: [
      { n: 'メテオ・ジャッジメント', d: '真上から落下', f: '真上から落ちて衝撃波が広がる。撃っている間はダッシュできない。', x: '' },
      { n: 'テンペスト・ヴォルテックス', d: '竜巻で巻き上げ', f: '竜巻で相手を巻き上げ、最後に吹き飛ばす。竜巻の間は必殺を撃てない。', x: '' },
      { n: 'ファントム・レイド', d: '3連続の突進', f: '近い相手へ3回続けて突進する。突進の間はダッシュできない。', x: '' },
      { n: 'イージス・リバース', d: '盾で弾き返す', f: '盾で触れた相手を弾き、回転が戻る。盾の間は必殺を撃てない。', x: '' },
      { n: 'グラビティ・アンカー', d: '重くなって動かない', f: '重くなって動かず、当てた側が弾かれる。その間は必殺を撃てない。', x: '' },
      { n: 'ラスト・スパイラル', d: 'ピンチの逆転の一撃', f: '回転3割未満で撃てる。少ないほど威力が上がる。撃つ前に一瞬止まる。', x: '' },
      { n: 'グレイシャル・アロー', d: '氷の矢で突進', f: '氷の矢で突進し、当たった相手が凍る。突進の間はダッシュできない。', x: '' },
      { n: 'チェイン・バインド', d: '鎖で振り回して投げる', f: '近い相手と鎖でつながり、振り回して投げる。つながる間は必殺を撃てない。', x: '' },
      { n: 'ソニック・トレイル', d: '光の軌跡で削る', f: '通った道の光の帯が相手を削り弾く。', x: '' },
      { n: 'ファントム・ミラージュ', d: '光の分身が2体', f: '光の分身が2体ついて相手に当たる。', x: '' },
      { n: '狂戦化', d: '暴走して戦う', f: '回転5割未満で暴走。速さと攻撃が上がるが操作が効きにくい。終わると回転が大きく落ちてふらつく。', x: '' } ] },
    { key: 'pas', name: 'パッシブ', parts: [
      { n: 'なし', d: 'なし', f: 'パッシブを付けない。', x: '' },
      { n: '逆鱗', d: 'ピンチで強化', f: '回転3割未満で攻撃が25%上がる。', x: '' },
      { n: '天翔', d: '空中で強化', f: '空中で急降下の威力が上がる。', x: '' },
      { n: '魂喰らい', d: '当てて回復', f: '当てた分の3%を回復。熟練度IIIで4%、Vで5%。', x: '' },
      { n: '雷鳴の刻印', d: '3回当てて雷', f: '3回当てると雷が落ちる。', x: '' },
      { n: '不屈', d: '1度だけ復活', f: '回転0で1度だけ回転15%で復活。場外では働かない。', x: '' },
      { n: '紅蓮の轍', d: '炎の跡', f: '通った跡に炎が残り、踏んだ相手を削る。', x: '' },
      { n: '影分身', d: '残像で弾く', f: 'ダッシュ後の残像が触れた相手を弾く。', x: '' },
      { n: '黒鉄の盾', d: '次の1発を無効', f: '3回被弾するたび、次の1発を無効にして砕ける。', x: '' },
      { n: '砕刃の誓い', d: '欠けるほど攻撃', f: 'パーツが欠けるたび攻撃+10%（最大3回）。欠けた分、守りは薄いまま。', x: '' },
      { n: '背水の陣', d: '縁から戻って強化', f: '縁の引っかかりから戻ると、しばらく攻撃と速さが上がる。戻り損ねたら落ちる。', x: '' },
      { n: '反撃の牙', d: '当て返しで2倍', f: '弾かれた直後に当て返すと威力2倍。自分から仕掛けた時は効果なし。', x: '' },
      { n: '金剛軸', d: '軸が丈夫', f: '軸の削れが半分。少し重くなり、速さが10%下がる。', x: '' },
      { n: '弱肉強食', d: '弱った相手を狙う', f: '回転が一番少ない相手へ与える削りが20%増える。元気な相手には何もない。', x: '' },
      { n: '明鏡止水', d: '静かに回る', f: 'ほとんど動かず回っている間、回転が少しずつ戻る（5割まで・1試合で最大20%・ゲージは増えない）。動くと止まる。', x: '' } ] },
  ]
  const NAMES0 = ['あなた', 'クリムゾン・ガルム', 'アイアン・ゴーレム', 'ミラージュ・ヴァイパー']
  let NAMES = NAMES0.slice()   // 勝ち抜き戦のボス戦だけ 1 番をボスの名前に差し替える
  const COLORS = ['#c8432f', '#3d6aa8', '#5f8a4e', '#b8902e']
  const PAS_RGB = ['255,40,30', '255,220,110', '100,255,150', '180,90,255', '255,255,255', '255,130,30', '100,150,255', '100,230,255', '255,210,64', '255,102,140', '255,153,38', '191,204,230', '153,38,51', '128,217,255']
  const PAS_HEX = ['#ff2a22', '#ffdc6e', '#64ff96', '#b45aff', '#ffffff', '#ff821e', '#6496ff', '#64e6ff', '#ffd240', '#ff668c', '#ff9926', '#bfcce6', '#992633', '#80d9ff']
  // 2026-12-09 ゲージは3本のストック式。必殺は1本・3本で極大（長押し・3本全部使う）
  // 極大技（ゲージ3本・長押し）。n = 漢字の名前、r = ルビ（読み）。元の効果を全部残して、範囲・時間・威力を上げ、技ごとの追加効果がつく
  const EVO_MIN_SEC = 55   // 画面には出さない。最短秒数の正本は Unity の KomaEvo.cs EvoMinSec
  const EVO = [
    { n: '滅星墜獄', r: 'アポカリプス・メテオ', f: '着地点に岩が突き上がり、相手が大きく飛ぶ。' },
    { n: '嵐帝雷神', r: 'テンペスト・ゼウス', f: '竜巻の間、周りに雷が落ち続ける。' },
    { n: '六幻残影', r: 'ファントム・ヘキサ', f: '突進が6回。残像が残る。' },
    { n: '金剛三重盾', r: 'イージス・トリニティ', f: '三重の盾が攻撃を跳ね返し、最後に砕ける。' },
    { n: '重界領域', r: 'グラビティ・ドミニオン', f: '足元の領域に入った相手の動きが鈍る。' },
    { n: '終焉螺旋', r: 'ラスト・エクリプス', f: '威力1.5倍の赤黒い渦。' },
    { n: '氷山蹂躙', r: 'グレイシャル・ベルグ', f: '通った道に氷山が残り、触れると削れる。' },
    { n: '双鎖地獄', r: 'チェイン・ケルベロス', f: '2体をつないで振り回す。' },
    { n: '光速残響', r: 'ソニック・ゼロ', f: '太く長い光の帯を残す。' },
    { n: '四重幻影', r: 'ミラージュ・クアッド', f: '光の分身が4体になる。' },
    { n: '終焉狂神', r: 'ラグナ・ベルセルク', f: '長く暴走。通った跡に爪痕が残る。終わると回転が大きく落ちてふらつく（倒した数だけ少し戻る）。' },
  ]
  const RUBY = {}   // 通常の必殺で漢字名のもののルビ（日本語のときだけ。{ 10: 'ベルセルク・ドライブ' } は applyLang で入れる）。英語は名前だけ
  const rubyHtml = (n, r) => r ? `<ruby>${n}<rt>${r}</rt></ruby>` : n
  const SPECIALS = []   // applyLang で埋める
  const isTouch = matchMedia('(pointer: coarse)').matches
  const DEBUG = /debug/.test(location.search)

  // パーツの横からの絵（自前の SVG・金属の灰と塗装の色）
  const cM = '#9aa1ab', cMD = '#555b64', cP = '#b8402e', cR = '#1c1e22', cB = '#b08a4a'
  const ART = {
    pas: [`<circle cx="40" cy="20" r="12" fill="none" stroke="#8a8f98" stroke-width="3" stroke-dasharray="4 4"/>`].concat(['#ff2a22', '#ffdc6e', '#64ff96', '#b45aff', '#ffffff', '#ff821e', '#6496ff', '#64e6ff', '#ffd240', '#ff668c', '#ff9926', '#bfcce6', '#992633', '#80d9ff'].map(c => `<circle cx="40" cy="20" r="15" fill="none" stroke="${c}" stroke-width="2.5" opacity=".6"/><circle cx="40" cy="20" r="8" fill="${c}"/><path d="M40 2v7M40 31v7M22 20h7M51 20h7" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`)),
    dir: [
      `<path d="M40 6a14 14 0 1 1-12 21" fill="none" stroke="#d9a441" stroke-width="4" stroke-linecap="round"/><path d="M22 24l5 8 8-5z" fill="#d9a441"/>`,
      `<path d="M40 6a14 14 0 1 0 12 21" fill="none" stroke="#2fd6c0" stroke-width="4" stroke-linecap="round"/><path d="M58 24l-5 8-8-5z" fill="#2fd6c0"/>`],
    top: [
      `<path d="M52.6 16.7L58.3 17.2L63.7 18.8L67.9 21.3L70.4 24.6L70.5 28.2L68.1 31.8L63.3 34.9L56.6 37.1L56.6 37.1L56.2 34.8L55.6 32.7L54.8 30.9L54.1 29.3L53.3 27.9L52.8 26.8L52.5 25.9L52.9 25.1z" fill="${cP}"/><path d="M52.8 22.3L54.5 23L56.5 24.1L58.3 25.7L59.6 27.7L60.2 30L59.8 32.4L58.6 34.8L56.6 37.1L56.6 37.1L56.2 34.8L55.6 32.7L54.8 30.9L54.1 29.3L53.3 27.9L52.8 26.8L52.5 25.9L52.9 25.1z" fill="${cM}"/><path d="M41.6 28.4L37.7 30.4L32.2 31.8L25.4 32.3L18.2 31.7L11.6 29.9L6.3 27.1L3 23.6L2.3 19.7L2.3 19.7L6.7 20.7L10.8 21.5L14.5 22.1L17.8 22.6L20.7 23L23 23.3L24.8 23.7L26 24.2z" fill="${cP}"/><path d="M31.3 25.6L29.2 26L26.1 26.2L22.3 26.2L18 25.7L13.5 24.8L9.3 23.4L5.4 21.7L2.3 19.7L2.3 19.7L6.7 20.7L10.8 21.5L14.5 22.1L17.8 22.6L20.7 23L23 23.3L24.8 23.7L26 24.2z" fill="${cM}"/><path d="M25.7 18L24 15.4L24.2 12.4L26.7 9.3L31.4 6.7L37.9 4.9L45.7 4.1L53.7 4.5L61.2 6.1L61.2 6.1L57.1 7.4L53.6 8.7L50.7 10L48.1 11.1L46 12.1L44.3 12.8L42.7 13.4L41.1 13.6z" fill="${cP}"/><path d="M35.9 15.1L36.4 14.1L37.4 12.7L39.4 11.1L42.4 9.6L46.3 8.2L50.9 7.2L56 6.4L61.2 6.1L61.2 6.1L57.1 7.4L53.6 8.7L50.7 10L48.1 11.1L46 12.1L44.3 12.8L42.7 13.4L41.1 13.6z" fill="${cM}"/><ellipse cx="40" cy="22" rx="15.6" ry="7.4" fill="${cMD}"/><ellipse cx="40" cy="20" rx="14.4" ry="6.8" fill="${cP}"/><ellipse cx="40" cy="19" rx="8" ry="3.8" fill="${cM}"/>`,
      `<ellipse cx="40" cy="24" rx="33" ry="15" fill="${cMD}"/><path d="M67.4 29.8L65.4 33.6L59.8 36.5L52.5 38.3L44.4 39.1L36.3 38.6L29.6 36.3L29.6 32.3L36.3 34.6L44.4 35.1L52.5 34.3L59.8 32.5L65.4 29.6L67.4 25.8z" fill="${cP}"/><path d="M67.4 26.8L65.4 30.6L59.8 33.5L52.5 35.3L44.4 36.1L36.3 35.6L29.6 33.3L31.6 30.5L37 32.7L43.7 33.2L50.4 32.6L56.4 31L60.9 28.6L62.1 25.3z" fill="${cM}"/><path d="M60.7 25.9L59.8 29.1L55.5 31.4L49.9 32.9L43.5 33.4L37.1 33L32.1 30.8L42.7 23.5z" fill="${cP}"/><path d="M23.5 35L15.5 34L9.5 31.4L5.6 27.9L3.9 24.1L4.9 20.3L9.8 17.1L9.8 13.1L4.9 16.3L3.9 20.1L5.6 23.9L9.5 27.4L15.5 30L23.5 31z" fill="${cP}"/><path d="M23.5 32L15.5 31L9.5 28.4L5.6 24.9L3.9 21.1L4.9 17.3L9.8 14.1L15.7 15L11.1 17.6L10.1 20.7L11.4 23.9L14.8 26.8L19.8 28.9L26.7 29.5z" fill="${cM}"/><path d="M27.5 29.8L20.9 29.4L16.1 27.4L12.9 24.7L11.7 21.6L12.7 18.6L17.1 16.3L32.7 21.3z" fill="${cP}"/><path d="M12.6 14.2L14.6 10.4L20.2 7.5L27.5 5.7L35.6 4.9L43.7 5.4L50.4 7.7L50.4 3.7L43.7 1.4L35.6 0.9L27.5 1.7L20.2 3.5L14.6 6.4L12.6 10.2z" fill="${cP}"/><path d="M12.6 11.2L14.6 7.4L20.2 4.5L27.5 2.7L35.6 1.9L43.7 2.4L50.4 4.7L48.4 7.5L43 5.3L36.3 4.8L29.6 5.4L23.6 7L19.1 9.4L17.9 12.7z" fill="${cM}"/><path d="M19.3 14.1L20.2 10.9L24.5 8.6L30.1 7.1L36.5 6.6L42.9 7L47.9 9.2L37.3 16.5z" fill="${cP}"/><path d="M56.5 9L64.5 10L70.5 12.6L74.4 16.1L76.1 19.9L75.1 23.7L70.2 26.9L70.2 22.9L75.1 19.7L76.1 15.9L74.4 12.1L70.5 8.6L64.5 6L56.5 5z" fill="${cP}"/><path d="M56.5 6L64.5 7L70.5 9.6L74.4 13.1L76.1 16.9L75.1 20.7L70.2 23.9L64.3 23L68.9 20.4L69.9 17.3L68.6 14.1L65.2 11.2L60.2 9.1L53.3 8.5z" fill="${cM}"/><path d="M52.5 10.2L59.1 10.6L63.9 12.6L67.1 15.3L68.3 18.4L67.3 21.4L62.9 23.7L47.3 18.7z" fill="${cP}"/><ellipse cx="40" cy="22" rx="10.1" ry="4.8" fill="${cMD}"/><ellipse cx="40" cy="20" rx="9.4" ry="4.4" fill="${cMD}"/><ellipse cx="40" cy="19" rx="8" ry="3.8" fill="${cM}"/>`,
      `<path d="M43.8 16.2L45.9 15.6L47.8 14.8L49.8 13.7L52.2 12.4L55.2 11L58.9 9.6L63.4 8.3L63.4 8.3L62.6 11.1L61.4 13.5L59.9 15.6L57.9 17.4L55.7 18.7L53.3 19.7L50.8 20.3z" fill="${cP}"/><path d="M48.2 18.7L50.5 18.1L52.7 17.2L54.8 16L57 14.4L59.1 12.6L61.2 10.5L63.4 8.3L63.4 8.3L62.6 11.1L61.4 13.5L59.9 15.6L57.9 17.4L55.7 18.7L53.3 19.7L50.8 20.3z" fill="${cM}"/><path d="M36.2 25.8L34.1 26.2L32.2 26.6L30.2 26.9L27.8 27L24.8 27L21.1 26.6L16.6 25.7L16.6 25.7L17.4 25L18.6 24.4L20.1 23.8L22.1 23.2L24.3 22.6L26.7 22.1L29.2 21.7z" fill="${cP}"/><path d="M31.8 23.3L29.5 23.7L27.3 24.1L25.2 24.6L23 25L20.9 25.4L18.8 25.6L16.6 25.7L16.6 25.7L17.4 25L18.6 24.4L20.1 23.8L22.1 23.2L24.3 22.6L26.7 22.1L29.2 21.7z" fill="${cM}"/><path d="M47.7 17.3L50.9 17.2L54 16.8L57.3 16.1L60.8 15.3L64.8 14.4L69.2 13.6L74.1 13L74.1 13L71.3 15.7L68.1 18L64.7 19.8L61.2 21.2L57.6 22L54 22.5L50.5 22.4z" fill="${cP}"/><path d="M49.4 20.5L52.8 20.5L56.2 20L59.7 19.2L63.3 18.1L66.9 16.6L70.5 14.9L74.1 13L74.1 13L71.3 15.7L68.1 18L64.7 19.8L61.2 21.2L57.6 22L54 22.5L50.5 22.4z" fill="${cM}"/><path d="M32.3 24.7L29.1 24.6L26 24.6L22.7 24.4L19.2 24.1L15.2 23.5L10.8 22.5L5.9 21L5.9 21L8.7 20.4L11.9 19.9L15.3 19.6L18.8 19.4L22.4 19.3L26 19.4L29.5 19.6z" fill="${cP}"/><path d="M30.6 21.5L27.2 21.4L23.8 21.3L20.3 21.3L16.7 21.3L13.1 21.3L9.5 21.2L5.9 21L5.9 21L8.7 20.4L11.9 19.9L15.3 19.6L18.8 19.4L22.4 19.3L26 19.4L29.5 19.6z" fill="${cM}"/><path d="M50.2 19.1L53.7 19.8L57.2 20.1L60.9 20.1L64.8 20.1L69 20L73.5 20L78 20.2L78 20.2L73.5 22.3L68.9 23.9L64.3 25L59.9 25.5L55.7 25.6L51.9 25.2L48.4 24.3z" fill="${cM}"/><path d="M49.1 22.3L52.6 23.1L56.3 23.5L60.3 23.5L64.5 23.1L68.9 22.4L73.5 21.4L78 20.2L78 20.2L73.5 22.3L68.9 23.9L64.3 25L59.9 25.5L55.7 25.6L51.9 25.2L48.4 24.3z" fill="${cP}"/><path d="M29.8 22.9L26.3 22L22.8 21.3L19.1 20.4L15.2 19.3L11 17.9L6.5 16.2L2 13.8L2 13.8L6.5 13.8L11.1 14L15.7 14.4L20.1 15L24.3 15.8L28.1 16.7L31.6 17.7z" fill="${cM}"/><path d="M30.9 19.7L27.4 18.7L23.7 17.9L19.7 17.1L15.5 16.3L11.1 15.5L6.5 14.7L2 13.8L2 13.8L6.5 13.8L11.1 14L15.7 14.4L20.1 15L24.3 15.8L28.1 16.7L31.6 17.7z" fill="${cP}"/><ellipse cx="40" cy="22" rx="14" ry="6.7" fill="${cMD}"/><ellipse cx="40" cy="20" rx="13" ry="6.1" fill="${cP}"/><ellipse cx="40" cy="19" rx="8" ry="3.8" fill="${cM}"/>`,
      `<path d="M59.5 21L62 24.2L62.9 28.4L60.5 33.1L54.1 37.9L52.2 28.2L48.4 31.2L42.1 34.1L32.8 36.2L21 36.7L35.7 30L28.5 30.5L19.8 29.9L10.5 27.8L2.2 23.7L22.4 25L17.2 22.6L12.7 19.1L10.5 14.3L11.9 8.7L22.4 17L23.1 13.6L26.1 9.7L32.7 5.9L42.8 2.9L35.7 12L41.7 10.1L50.1 8.8L60.4 8.8L71.5 10.7L52.2 13.8L59 14.8L66.4 17.1L72.8 21L76.5 26.3z" fill="${cM}"/><path d="M56.4 20L58.3 22.3L58.5 25.1L56.9 28.1L53.1 30.9L50.2 26.1L47.5 28.2L43.1 30.1L37.2 31.3L30.1 31.7L36.4 27.6L31.1 27.9L25.4 27.4L19.6 26L14.6 23.6L25.2 23.4L21.4 21.7L18.6 19.2L17.4 16.2L18.2 12.8L25.2 16.6L25.7 14.1L28 11.6L32.2 9.2L38.2 7.4L36.4 12.4L40.7 11L46.4 10.3L52.9 10.4L59.6 11.5L50.2 13.9L55.2 14.7L60 16.3L63.8 18.8L66.2 22z" fill="${cP}"/><ellipse cx="40" cy="22" rx="15.6" ry="7.4" fill="${cMD}"/><ellipse cx="40" cy="20" rx="14.4" ry="6.8" fill="${cP}"/><ellipse cx="40" cy="19" rx="8" ry="3.8" fill="${cM}"/>`,
      `<path d="M51.1 19.2L64.7 15.5L66.6 18.1L50.9 23z" fill="${cMD}"/><path d="M57.4 10.1L63.4 11.4L68.9 13.5L73.4 16.3L76.2 19.7L77.2 23.4L76 27.2L72.7 30.7L67.6 33.8L61.3 36.3L54 38.1L46.2 39.1L38 39.3L38 39.3L45.8 38L52.6 36.3L58.3 34.1L62.7 31.5L65.9 28.7L67.6 25.8L67.7 22.8L66.5 20L64.2 17.6L61.4 15.5L58.4 13.5L57.4 10.1z" fill="${cP}"/><path d="M57.4 10.1L63.4 11.4L68.9 13.5L73.4 16.3L76.2 19.7L77.2 23.4L76 27.2L72.7 30.7L67.6 33.8L61.3 36.3L54 38.1L46.2 39.1L38 39.3L38 39.3L45.9 38.5L53.2 37.1L59.6 35.1L64.9 32.6L69 29.6L71.4 26.4L72 23.1L70.9 19.9L68.3 17L64.8 14.6L60.7 12.5L57.4 10.1z" fill="${cM}"/><path d="M28.9 22.8L15.3 26.5L13.4 23.9L29.1 19z" fill="${cMD}"/><path d="M22.6 31.9L16.6 30.6L11.1 28.5L6.6 25.7L3.8 22.3L2.8 18.6L4 14.8L7.3 11.3L12.4 8.2L18.7 5.7L26 3.9L33.8 2.9L42 2.7L42 2.7L34.2 4L27.4 5.7L21.7 7.9L17.3 10.5L14.1 13.3L12.4 16.2L12.3 19.2L13.5 22L15.8 24.4L18.6 26.5L21.6 28.5L22.6 31.9z" fill="${cP}"/><path d="M22.6 31.9L16.6 30.6L11.1 28.5L6.6 25.7L3.8 22.3L2.8 18.6L4 14.8L7.3 11.3L12.4 8.2L18.7 5.7L26 3.9L33.8 2.9L42 2.7L42 2.7L34.1 3.5L26.8 4.9L20.4 6.9L15.1 9.4L11 12.4L8.6 15.6L8 18.9L9.1 22.1L11.7 25L15.2 27.4L19.3 29.5L22.6 31.9z" fill="${cM}"/><ellipse cx="40" cy="22" rx="14" ry="6.7" fill="${cMD}"/><ellipse cx="40" cy="20" rx="13" ry="6.1" fill="${cP}"/><ellipse cx="40" cy="19" rx="8" ry="3.8" fill="${cM}"/>`],
    core: [
      `<rect x="28" y="9" width="24" height="15" rx="1" fill="#5c7a5f"/><rect x="26" y="5" width="28" height="4" fill="${cM}"/><rect x="35" y="2" width="10" height="3" fill="${cB}"/>`,
      `<rect x="29" y="9" width="22" height="15" rx="1" fill="#4c6a92"/><path d="M29 14h22M29 19h22" stroke="#8fa6c4" stroke-width="1.5"/><rect x="27" y="5" width="26" height="4" fill="${cM}"/>`,
      `<rect x="24" y="9" width="32" height="15" rx="1" fill="#4a4c52"/><rect x="22" y="5" width="36" height="4" fill="${cM}"/><rect x="36" y="0" width="8" height="5" fill="${cMD}"/>`,
      `<rect x="28" y="9" width="24" height="15" rx="1" fill="#a3602a"/><path d="M33 22l7-10 7 10" fill="none" stroke="#e0a060" stroke-width="2"/><rect x="26" y="5" width="28" height="4" fill="${cM}"/>`,
      `<rect x="28" y="9" width="24" height="15" rx="1" fill="#2f5658"/><circle cx="40" cy="16.5" r="4" fill="${cR}" stroke="#7fb0b2"/><rect x="26" y="5" width="28" height="4" fill="${cM}"/>`],
    leg: [
      `<rect x="25" y="4" width="30" height="5" fill="${cM}"/><path d="M26 9h28l-4 14H30z" fill="${cR}"/><rect x="22" y="23" width="36" height="5" rx="1" fill="${cMD}"/>`,
      `<rect x="26" y="4" width="28" height="6" fill="${cMD}"/><path d="M30 10h20L40 38z" fill="${cM}"/>`,
      `<rect x="24" y="3" width="32" height="4" fill="${cMD}"/><rect x="27" y="8" width="26" height="3" fill="${cB}"/><rect x="27" y="12" width="26" height="3" fill="${cR}"/><rect x="27" y="16" width="26" height="3" fill="${cB}"/><rect x="27" y="20" width="26" height="3" fill="${cR}"/><path d="M34 24h12l-2 8h-8z" fill="${cM}"/>`,
      `<rect x="26" y="4" width="28" height="16" fill="${cMD}"/><rect x="20" y="20" width="40" height="6" rx="1" fill="${cR}"/><circle cx="24" cy="28" r="3" fill="${cM}"/><circle cx="40" cy="28" r="3" fill="${cM}"/><circle cx="56" cy="28" r="3" fill="${cM}"/>`,
      `<path d="M27 4h26l-5 12H32z" fill="${cMD}"/><path d="M32 16l3 20 3-20zM38 16l2 22 2-22zM44 16l3 20 3-20z" fill="${cM}"/>`],
  }

  // Unity の Parts.Compute と同じ計算（表示用）
  function stats(t, c, l) {
    const s = { atk: 1, def: 1, mass: 1, stamina: 1, speed: 1, jump: 1, grip: 1 }
    if (t === 0) { s.atk = 1.35; s.def = 0.85; s.mass = 1.0 }
    if (t === 1) { s.atk = 0.85; s.def = 1.4; s.mass = 1.3 }
    if (t === 2) { s.atk = 1.05; s.def = 0.95; s.mass = 0.82 }
    if (t === 3) { s.atk = 1.15; s.def = 1.1; s.mass = 1.05 }
    if (t === 4) { s.atk = 1.5; s.def = 0.75; s.mass = 1.15; s.speed = 0.95 }
    if (c === 0) { s.stamina = 1.35; s.speed *= 0.92 }
    if (c === 1) { s.stamina = 0.85; s.speed *= 1.22 }
    if (c === 2) { s.stamina = 1.05; s.speed *= 0.95; s.mass += 0.35; s.def *= 1.1 }
    if (c === 3) { s.stamina = 0.95 }
    if (c === 4) { s.mass += 0.15 }
    if (l === 0) { s.grip = 1.7; s.jump = 0.85; s.speed *= 0.95 }
    if (l === 1) { s.grip = 0.6; s.speed *= 1.15; s.stamina *= 1.15 }
    if (l === 2) { s.jump = 1.45 }
    if (l === 3) { s.grip = 0.8; s.speed *= 1.3; s.stamina *= 0.9 }
    if (l === 4) { s.grip = 1.3; s.jump = 1.15 }
    return s
  }
  const STAT_ROWS = [['攻撃', 'atk', 0.7, 1.55], ['防御', 'def', 0.7, 1.6], ['重さ', 'mass', 0.8, 1.7], ['持久', 'stamina', 0.75, 1.45], ['速さ', 'speed', 0.8, 1.6], ['跳躍', 'jump', 0.8, 1.5]]
  const STAT_EN = { atk: 'Attack', def: 'Defense', mass: 'Weight', stamina: 'Stamina', speed: 'Speed', jump: 'Jump' }

  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v } catch (e) { return d } },
    set(k, v) { try { localStorage.setItem(k, v) } catch (e) {} },
  }
  // ---------- レベル（試合の結果で経験値。保存は localStorage） ----------
  const LV_XP = [0, 80, 200, 360, 560, 800, 1100, 1400, 1700, 2000]   // そのレベルに届く累計の経験値
  const MAXLV = LV_XP.length
  // レベルで解放される物（[段の名前, 何番目]）。Lv1 では右回転・必殺は1つ・パーツは一部だけ
  const UNLOCKS = { 2: [['dir', 1]], 3: [['sp', 1], ['pas', 1]], 4: [['top', 4], ['leg', 3], ['pas', 2], ['sp', 4], ['pas', 12]], 5: [['sp', 2], ['pas', 3]], 6: [['core', 3], ['core', 4], ['pas', 4], ['sp', 5], ['pas', 11]], 7: [['sp', 3], ['pas', 5], ['sp', 8], ['pas', 10]], 8: [['pas', 6], ['sp', 6], ['sp', 10], ['pas', 9]], 9: [['pas', 7], ['sp', 7], ['pas', 13]], 10: [['pas', 8], ['sp', 9], ['pas', 14]] }
  const needLv = (key, i) => { for (const lv in UNLOCKS) if (UNLOCKS[lv].some(u => u[0] === key && u[1] === i)) return +lv; return 1 }
  const slotOf = key => SLOTS.find(x => x.key === key)
  const unlockName = ([k, i]) => lang === 'en'
    ? (k === 'dir' ? 'Left-spin top' : k === 'pas' ? `Passive "${slotOf(k).parts[i].n}"` : k === 'sp' ? `Special "${slotOf(k).parts[i].n}"` : `${slotOf(k).name} part "${slotOf(k).parts[i].n}"`)
    : (k === 'dir' ? '左回転のコマ' : k === 'pas' ? `パッシブ「${slotOf(k).parts[i].n}」` : k === 'sp' ? `必殺「${slotOf(k).parts[i].n}」` : `${slotOf(k).name}パーツ「${slotOf(k).parts[i].n}」`)
  const levelOf = xp => { let l = 1; for (let i = 1; i < MAXLV; i++) if (xp >= LV_XP[i]) l = i + 1; return l }
  const fracOf = xp => { const l = levelOf(xp); return l >= MAXLV ? 1 : (xp - LV_XP[l - 1]) / (LV_XP[l] - LV_XP[l - 1]) }
  const prof = { xp: 0, win: 0, lose: 0, seen: 1, name: '', lt: 0, ls: 0, rs: {}, ach: {}, stw: [], title: '', achSeen: 0, coin: 0, up: {}, dmg: false, icon: 0, sets: [null, null, null], fo: false, face: Object.assign({}, Face.DEFAULT) }
  try { const s = JSON.parse(store.get('koma-prof', 'null')); if (s) Object.assign(prof, s) } catch (e) {}
  { const m = /[?&]lv=(\d+)/.exec(location.search); if (m) { prof.xp = Math.max(prof.xp, LV_XP[Math.min(Math.max(+m[1], 1), MAXLV) - 1]); prof.seen = levelOf(prof.xp) } }
  // プレイヤー名（全角8文字まで・NGワードは保存しない）
  const cleanName = n => (window.NG ? NG.clean(n) : String(n || '').trim().slice(0, 8))
  if (prof.name && (cleanName(prof.name) !== prof.name || (window.NG && NG.bad(prof.name)))) prof.name = ''
  const myName = () => prof.name || tl('あなた', 'You')
  let achReady = false
  const saveProf = () => {
    if (achReady) { prof.ach = prof.ach || {}; for (const a of ACH) if (a.st && !prof.ach[a.id] && a.ok({})) prof.ach[a.id] = Date.now(); achSync() }
    store.set('koma-prof', JSON.stringify(prof))
  }
  // Steam の実績（器が無ければ何もしない）。持っている物を毎回全部渡し、解除済みかどうかは向こうで見る
  const achSync = () => { if (window.KBPC) KBPC.ach(ACH.filter(a => prof.ach && prof.ach[a.id]).map(a => a.id)) }
  const myLv = () => levelOf(prof.xp)

  // ---------- パーツの熟練度（2026-12-09 v=62）。使った秒数・勝ち・倒した数で5段。保存は prof.ms['top:0'] = {t,w,k,n} ----------
  const MS_KEYS = ['top', 'core', 'leg', 'sp', 'pas']
  const MS_T = [1, 500, 2000, 4500, 9000]   // 段1〜5に届く点（点 = 秒 + 勝ち×20 + 倒した数×10）。段1は使い始め
  const MS_ROMAN = ['', 'I', 'II', 'III', 'IV', 'V']
  const MS_GAUGE = 0.02   // 必殺のたまり: 付けている5パーツの平均の段 × 2%
  const msPt = e => e ? e.t + 20 * e.w + 10 * e.k : 0
  const msLv = p => { let l = 0; for (let i = 0; i < MS_T.length; i++) if (p >= MS_T[i]) l = i + 1; return l }
  const msEntry = (key, i) => { const e = prof.ms && prof.ms[key + ':' + i]; return e || null }
  const msInfo = (key, i) => { const e = key === 'pas' && !i ? null : msEntry(key, i), p = msPt(e), l = msLv(p); return { e, p, l, next: l >= 5 ? 0 : MS_T[l], prev: l ? MS_T[l - 1] : 0, mei: e && e.n || '' } }
  { // 保存の読み込み: 壊れていても捨てる。数は整数・上限つき、銘は6字・NG語なし・最大段のみ
    const ms = {}, src = prof.ms && typeof prof.ms === 'object' && !Array.isArray(prof.ms) ? prof.ms : {}
    for (const id in src) {
      const m = /^(top|core|leg|sp|pas):(\d{1,2})$/.exec(id), e = src[id]; if (!m || !e || typeof e !== 'object') continue
      const n = v => Math.max(0, Math.min(99999999, Math.floor(+v) || 0))
      const nm = typeof e.n === 'string' ? e.n.replace(/[\u0000-\u001f<>&"']/g, '').trim().slice(0, 6) : ''
      const o = { t: n(e.t), w: n(e.w), k: n(e.k) }; if (nm && !(window.NG && NG.bad(nm)) && msLv(msPt(o)) >= 5) o.n = nm
      ms[id] = o
    }
    prof.ms = ms
  }
  const msGauge = p => 1 + MS_GAUGE * MS_KEYS.reduce((a, k) => a + msInfo(k, p[k]).l, 0) / MS_KEYS.length
  const msSoul = () => { const l = msInfo('pas', 3).l; return l >= 5 ? 0.05 : l >= 3 ? 0.04 : 0.03 }   // 魂喰らいの回復の割合
  const msNames = () => { const o = []; for (const k of MS_KEYS) { const n = msInfo(k, pick[k]).mei; if (n) o.push(n) } return o }

  const pick = { top: 0, core: 0, leg: 0, dir: 0, sp: 0, pas: 0 }
  try { const s = JSON.parse(store.get('koma-pick2', 'null')); if (s) Object.assign(pick, s) } catch (e) {}
  const fixPick = () => { for (const sl of SLOTS) if (!(pick[sl.key] >= 0 && pick[sl.key] < sl.parts.length) || needLv(sl.key, pick[sl.key]) > myLv()) pick[sl.key] = 0 }
  fixPick()
  let nCpu = +store.get('koma-ncpu', 2) || 2

  // ---------- 勝ち抜き戦・挑戦（2026-12-09 Steam で売る前提の「CPU 戦だけで長く遊べる作り」） ----------
  // 階級ごとに3戦。3戦目はボス。負けたら同じ試合からやり直し。r = CPU のダッシュの間の倍率（小さいほど手が早い）・s = CPU の回転の量の倍率
  // boss.p = [上, 芯, 足, 必殺, パッシブ(Unity の番号 -1〜13), 左回転]
  const KB_T = window.KB_T = {}
  const TIERS = [
    { n: 'ブロンズ', m: [{ c: 1, st: 0, r: 1.6, s: 0.75 }, { c: 1, st: 1, r: 1.4, s: 0.85 }], boss: { n: 'スティール・バロン', st: 0, c: 1, r: 1.25, s: 1.15, p: [1, 2, 0, 0, -1, 0] } },
    { n: 'シルバー', m: [{ c: 2, st: 2, r: 1.7, s: 0.7 }, { c: 2, st: 3, r: 1.6, s: 0.75 }], boss: { n: 'ブレイズ・ドレイク', st: 1, c: 1, r: 1.3, s: 1.0, p: [0, 1, 3, 2, 5, 0] } },
    { n: 'ゴールド', m: [{ c: 2, st: 0, r: 1.45, s: 0.8 }, { c: 2, st: 1, r: 1.35, s: 0.85 }], boss: { n: 'フロスト・クイーン', st: 2, c: 2, r: 1.15, s: 1.15, ms: 0.7, p: [2, 3, 2, 6, 1, 0] } },
    { n: 'プラチナ', m: [{ c: 2, st: 3, r: 1.3, s: 0.9 }, { c: 3, st: 2, r: 1.55, s: 0.75 }], boss: { n: 'ヴォイド・カイザー', st: 0, c: 2, r: 1.15, s: 1.1, ms: 0.7, p: [4, 4, 4, 7, 3, 1] } },
    { n: 'ラグナロク', m: [{ c: 2, st: 1, r: 1.2, s: 0.95 }, { c: 3, st: 3, r: 1.3, s: 0.85 }], boss: { n: 'ラグナロク・ゼロ', st: 3, c: 2, r: 1.1, s: 1.1, ms: 0.7, p: [3, 0, 1, 10, 4, 1] } },
  ]
  const tierMatch = (t, i) => { const T = TIERS[t]; if (i < 2) return T.m[i]; const b = T.boss; return { c: b.c, st: b.st, r: b.r, s: b.ms || 1, boss: b } }
  // 挑戦（実績）。t = 称号。条件は試合の結果 m（Unity の end）と、その試合の相手の数 c で判定する
  const ACH = [
    { id: 'win1', t: '初陣', d: '試合に1回勝つ', ok: (m) => m.win },
    { id: 'out1', t: '突き落とし', d: '自分の一撃で相手を場外に落とす', ok: (m) => m.koOut >= 1 },
    { id: 'air5', t: '天からの鉄槌', d: '1試合で上からの一撃を5回当てる', ok: (m) => m.aerial >= 5 },
    { id: 'vs3', t: '三つ巴越え', d: '相手3体の試合で勝つ', ok: (m, c) => m.win && c >= 3 },
    { id: 'clean', t: '鉄壁', d: '回転を7割以上残して勝つ', ok: (m) => m.win && m.spin >= 0.7 },
    { id: 'fast', t: '瞬殺', d: '40秒以内に勝つ', ok: (m) => m.win && m.time <= 40 },
    { id: 'sp3', t: '必殺の使い手', d: '1試合で必殺を3回撃つ', ok: (m) => m.specials >= 3 },
    { id: 'kos3', t: '殲滅', d: '1試合で自分の手で3体倒す', ok: (m) => m.kos >= 3 },
    { id: 'long', t: '不屈の回転', d: '120秒以上戦って勝つ', ok: (m) => m.win && m.time >= 120 },
    { id: 'stages', t: '全域制圧', d: '4つのステージすべてで勝つ', ok: () => (prof.stw || []).length >= 4 },
    { id: 'win30', t: '歴戦', d: '通算30勝する', ok: () => prof.win >= 30 },
    { id: 'ladder', t: 'ラグナロクの覇者', d: '勝ち抜き戦を最後まで勝ち抜く', ok: () => (prof.lt | 0) >= TIERS.length },
    // 2026-12-10 Steam の実績に合わせて 30 個に。st = 試合の外でも満たせる物（保存のたびに確かめる）
    { id: 'bronze', t: '銅を越えて', d: 'ブロンズ級を突破する', st: 1, ok: () => (prof.lt | 0) >= 1 },
    { id: 'silver', t: '銀を越えて', d: 'シルバー級を突破する', st: 1, ok: () => (prof.lt | 0) >= 2 },
    { id: 'gold', t: '金を越えて', d: 'ゴールド級を突破する', st: 1, ok: () => (prof.lt | 0) >= 3 },
    { id: 'plat', t: '白金を越えて', d: 'プラチナ級を突破する', st: 1, ok: () => (prof.lt | 0) >= 4 },
    { id: 'win10', t: '常連', d: '通算10勝する', ok: () => prof.win >= 10 },
    { id: 'win100', t: '百戦錬磨', d: '通算100勝する', ok: () => prof.win >= 100 },
    { id: 'lv10', t: '極みの回転', d: 'レベル10になる', st: 1, ok: () => myLv() >= MAXLV },
    { id: 'evo', t: '極大解放', d: '極大技を撃つ', ok: () => xp().evo >= 1 },
    { id: 'sp11', t: '技の百科', d: '11種の必殺それぞれで、撃って勝つ', ok: () => xp().spw.length >= 11 },
    { id: 'left', t: '逆回り', d: '左回転のコマで勝つ', ok: (m) => m.win && pick.dir === 1 },
    { id: 'nosp', t: '必殺いらず', d: '必殺を一度も撃たずに勝つ', ok: (m) => m.win && !m.specials },
    { id: 'close', t: '首の皮一枚', d: '残りの回転が1割以下で勝つ', ok: (m) => m.win && m.spin <= 0.1 },
    { id: 'fall', t: '重力には勝てない', d: '場外に落ちて負ける', ok: (m) => !m.win && m.why === 'out' },
    { id: 'air100', t: '空の主', d: '上からの一撃を通算100回当てる', ok: () => xp().air >= 100 },
    { id: 'ko100', t: '百体撃破', d: '通算100体を自分の手で倒す', ok: () => xp().ko >= 100 },
    { id: 'ms5', t: '相棒', d: 'パーツ1つの熟練度を最大にする', st: 1, ok: () => Object.keys(prof.ms || {}).some(k => msLv(msPt(prof.ms[k])) >= 5) },
    { id: 'up10', t: '研ぎ澄まし', d: '育成の強化を1つ最大にする', st: 1, ok: () => UPG.some(u => upgLv(u.k) >= UPG_MAX) },
    { id: 'face', t: 'コマにも顔がある', d: '自分の顔をつくる', st: 1, ok: () => !!prof.fo },
  ]
  // 実績のための数（通算）。壊れた保存でも動くように毎回形を整える
  function xp() { const x = prof.x && typeof prof.x === 'object' ? prof.x : (prof.x = {}); x.evo |= 0; x.air |= 0; x.ko |= 0; if (!Array.isArray(x.spw)) x.spw = []; return x }
  KB_T.TIERS = TIERS; KB_T.tierMatch = tierMatch   // 検査用
  const tierName = T => tl(`${T.n}級`, `${T.n} Tier`)
  const titleOf = tj => { const a = ACH.find(x => x.tj === tj); return a ? a.t : tj }   // 保存は日本語の称号（tj）。表示は今の言語
  // コイン（2026-12-09 本人「CPU と戦ってコインを稼いで」「今はレベルアップでしか強くなる手段がない」「負けた後の修理・しなければ耐久7割から」）
  const UPG = [
    { k: 'atk', n: '刃を研ぐ', d: '当てた時の削りが1段ごとに3%増える' },
    { k: 'def', n: '円盤を厚くする', d: '当てられた時の削られ方が1段ごとに3%減る' },
    { k: 'stam', n: '芯を調える', d: '回転の量が1段ごとに3%増える' },
  ]
  const UPG_MAX = 10, UPG_STEP = 0.03, REPAIR = 40, DMG_DUR = 0.7
  const upgCost = lv => 80 + 60 * lv
  const upgLv = k => Math.min(UPG_MAX, (prof.up && prof.up[k]) | 0)
  const ICONS = 8
  const avaHTML = () => prof.fo ? Face.html(prof.face, 'face') : `<img src="${iconSrc(prof.icon)}" alt="">`
  const iconSrc = i => `TemplateData/icons/i${Math.max(0, Math.min(ICONS - 1, i | 0))}.webp`
  let mode = store.get('koma-mode', 'ladder') === 'free' ? 'free' : 'ladder'
  let ladSel = -1   // 勝ち抜き戦で選んでいる階級（-1 = いま挑戦中の階級）
  let curMatch = null   // 今の試合の勝ち抜き戦の情報（自由対戦は null）
  let ladderSent = false   // Unity に勝ち抜き戦の設定を送った後か（自由対戦に戻る時に消す）
  const ladTier = () => ladSel >= 0 ? ladSel : Math.min(prof.lt | 0, TIERS.length - 1)
  const ladStep = t => t === (prof.lt | 0) ? (prof.ls | 0) : (prof.rs && prof.rs[t] | 0) || 0

  // ---------- Unity ----------
  let unity = null, progress = 0
  const KB = window.KB = { state: null, events: [], ready: false, send, onUnity, screen: 'title' }
  KB.pick = pick; KB.startMatch = () => startMatch()
  const pending = []
  // Unity の準備前に送った命令はためておき、準備ができたら流す
  function send(cmd) { if (unity) unity.SendMessage('KomaBoot', 'Cmd', cmd); else if (pending.length < 50) pending.push(cmd) }

  const canvas = $('unity-canvas')
  const B = window.KB_BUILD
  // 2026-11-25 本人「準備中100%から動かない」: Build/ のファイル名は毎回同じなので、前の版がブラウザに残って新しい版と混ざった。
  // ui.js と同じ版の番号（index.html の ?v=）を付けて、版ごとに必ず取り直す
  const BV = '?v=' + (UI_V || Date.now())
  const loaderScript = document.createElement('script')
  loaderScript.src = B.loader + BV
  loaderScript.onload = () => {
    createUnityInstance(canvas, {
      dataUrl: B.data + BV, frameworkUrl: B.framework + BV, codeUrl: B.code + BV,
      streamingAssetsUrl: 'StreamingAssets', companyName: B.company, productName: B.product, productVersion: B.version,
      // スマホは描く量を抑える（画素の倍率を下げる）
      devicePixelRatio: isTouch ? Math.min(window.devicePixelRatio || 1, 1.5) : (window.KBPC ? KBPC.dpr() : Math.min(window.devicePixelRatio || 1, 1.25)),
      showBanner: (msg, type) => { if (type === 'error') console.error(msg); else console.warn(msg) },
    }, p => { progress = p; $('ldFill').style.width = Math.round(p * 100) + '%'; fightBtn() })
      .then(inst => { unity = inst; window.unityInstance = inst; while (pending.length) unity.SendMessage('KomaBoot', 'Cmd', pending.shift()) })
      .catch(e => { window.__kbErrs.push(String(e)); console.error(e); $('ldText').textContent = tl('読み込みに失敗しました。再読み込みしてください', 'Failed to load. Please reload.') })
  }
  loaderScript.onerror = () => { window.__kbErrs.push('loader failed'); $('ldText').textContent = tl('読み込みに失敗しました。再読み込みしてください', 'Failed to load. Please reload.') }
  document.body.appendChild(loaderScript)

  function onUnity(s) {
    let m; try { m = JSON.parse(s) } catch (e) { return }
    if (m.t === 's') { KB.state = m; hud(m); return }
    if (m.t === 'aim') { KB.aim = m; return }
    if (m.t === 'e') { KB.events.push(m); if (KB.events.length > 400) KB.events.shift(); ev(m); if (KB.padEv) KB.padEv(m) }
  }

  // ---------- 画面の切り替え ----------
  let practice = false
  function show(id) {
    for (const s of ['title', 'hub', 'hud', 'result']) $(s).hidden = s !== id
    document.body.classList.toggle('playing', id === 'hud')
    document.body.classList.toggle('on-title', id === 'title')
    $('touch').hidden = !(id === 'hud' && isTouch)
    $('prac').hidden = !(id === 'hud' && practice && !tut)
    document.body.classList.toggle('tut', id === 'hud' && !!tut)
    if (id !== 'hud' && tut) { tut = null; $('coach').hidden = true }
    if (id !== 'hud') { clearTimeout(keysT); $('keys').hidden = true }
    document.body.classList.toggle('practice', id === 'hud' && practice)
    if (id !== 'hud') { resetTouch(); $('hint').hidden = true }
    KB.screen = id
  }

  function fightBtn() {
    const b = $('btnFight')
    b.disabled = !KB.ready
    b.textContent = KB.ready ? tl('出撃', 'Fight') : tl(`準備中 ${Math.round(progress * 100)}%`, `Loading ${Math.round(progress * 100)}%`)
    $('btnPractice').disabled = !KB.ready
    $('btnPlay').textContent = tutWant && !KB.ready ? tl(`準備中 ${Math.round(progress * 100)}%`, `Loading ${Math.round(progress * 100)}%`) : tl('はじめる', 'Start')
  }

  function ev(m) {
    switch (m.k) {
      case 'ready':
        KB.ready = true; window.__kbReady = true
        $('ldMini').classList.add('done'); $('load').classList.add('gone')
        if (isTouch) { send('touchmode|1'); send('quality|0') }
        if (!isTouch && window.KBPC && KBPC.quality() === 'low') send('quality|0')
        sendLoadout()
        send(camFor())
        fightBtn()
        if (tutWant && KB.screen === 'title') tutStart()
        break
      case 'stage': { const t = $('stageTag'); $('stageName').textContent = practice ? tl('練習場', 'Practice Range') : (lang === 'en' && STAGE_EN[m.p | 0]) || m.name || ''; $('stageDesc').textContent = ''; /* 2026-11-30 本人「ステージの説明は出さないで」 */ KB.stage = m.p | 0; t.classList.remove('on'); void t.offsetWidth; t.classList.add('on'); document.body.classList.add('stage-intro'); setTimeout(() => document.body.classList.remove('stage-intro'), 2600); break }
      case 'count': document.body.classList.remove('stage-intro'); Snd.rate('bgm', 1); countdown(String(m.n), false); Snd.play('tick', { vol: 0.5 }); break
      case 'go':
        countdown(tl('勝負', 'FIGHT!'), true); Snd.play('go', { vol: 0.8 })
        ensureBgm()
        break
      case 'hit': {
        const big = m.big, air = m.air
        // 2026-11-28 本人「コマ同士がぶつかったときのもうちょっと金属音みたいなのが欲しい。もうちょっと甲高い感じの」:
        // 低い「ゴッ」だけだった（素材の中心 約1.5〜2kHz・半分以上が1kHz未満・0.4〜1.2秒の長い尾・さらに0.8〜0.9倍で低く再生）。
        // 高い金属の「チン」「カキィン」を主にして、低い当たりは500Hz以下を削って短く下に敷く。軽い当たりは小さく「チン」、強い当たりは大きく「カキィン」
        { const nowT = performance.now(); hitVoices = hitVoices.filter(t => nowT - t < 150)
          if (hitVoices.length < 3) {
            hitVoices.push(nowT)
            const k = Math.min(1, m.p / 10), strong = big || m.vn > 14
            if (strong) {
              Snd.play('kakiin', { vol: 0.4 + 0.2 * k, rate: 0.95, dest: 'hi', cut: 0.4 })
              Snd.play('tink', { vol: 0.3, rate: 1.05, dest: 'hi', cut: 0.25, delay: 0.012 })
              Snd.play('hit', { vol: Math.min(1, 0.5 + m.p / 20) * 0.75, rate: 1.0, dest: 'hi', cut: 0.25 })
            } else {
              Snd.play('tink', { vol: 0.3 + 0.15 * k, rate: 1.05, jitter: 0.08, dest: 'hi', cut: 0.25 })
              Snd.play('hit', { vol: (0.5 + m.p / 20) * 0.55, rate: 1.0, dest: 'hi', cut: 0.2 })
            }
          } }
        // 2026-11-26 本人「芯とか掠りとか出すのやめて」: 当たりの角度は数値だけに効かせ、文字は出さない
        // 2026-11-26 本人「他の人の効果音まで文字で出さなくていい」: 擬音の文字は自分が当てた・当てられた時だけ
        { const me = m.a === 0 || m.b === 0
          if (air) { if (me) lines(m.x, m.y, 1); if (me) { onoma(tl('ドゴォッ', 'WHAM'), m.x, m.y); flash() } Snd.duck(0.5, 0.8) }
          else if (big) { if (me) { lines(m.x, m.y, 0.7); onoma(tl('ガギィン', 'CLANG'), m.x, m.y) } } }
        break
      }
      case 'wall': Snd.play('hit', { vol: 0.35 }); break
      case 'brace': Snd.play('creak', { vol: m.i === 0 ? 0.35 : 0.12, rate: 1.3 }); break
      case 'bracehit': Snd.play('clang', { vol: m.i === 0 ? 0.5 : 0.22, rate: 1.5 }); Snd.play('hit', { vol: m.i === 0 ? 0.4 : 0.15, rate: 0.9 }); break
      case 'wallsoft': Snd.play('hit', { vol: Math.min(0.2, 0.06 + m.p * 0.03), rate: 1.3 }); break
      case 'dash': if (m.p === 2) { Snd.play('whoosh', { vol: 0.5, rate: 1.2 + (rush = (rush + 1) % 3) * 0.25 }); if (m.i === 0) lines(m.x, m.y, 0.4) } if (m.i === 0) Snd.play('swish', { vol: 0.7 }); else Snd.play('swish', { vol: 0.25 }); break
      case 'dive': Snd.play('whoosh', { vol: m.i === 0 ? 0.8 : 0.4, rate: 1.4 }); if (m.i === 0 && !m.p) lines(m.x, m.y, 0.5); break
      case 'spad': if (m.i === 0) { Snd.play('swish', { vol: 0.85, rate: 1.15 }); lines(m.x, m.y, 0.3) } else Snd.play('swish', { vol: 0.22, rate: 1.15 }); break
      case 'boost': if (m.i === 0) { Snd.play('swish', { vol: 0.8, rate: 0.8 }); lines(m.x, m.y, 0.35) } break
      case 'jump': Snd.play('spring', { vol: m.i === 0 ? 0.7 : 0.3 }); break
      case 'super': Snd.play('whoosh', { vol: m.i === 0 ? 0.8 : 0.35, rate: 1.6 }); if (m.i === 0) lines(m.x, m.y, 0.6); break
      case 'miracle': Snd.play('boom', { vol: m.i === 0 ? 0.6 : 0.3, rate: 1.5 }); Snd.play('whoosh', { vol: 0.5, rate: 0.8 }); break
      // 2026-11-27 WASD 2回押しの傾けと、かち上げ
      case 'lean': if (m.i === 0) Snd.play('swish', { vol: 0.55, rate: 1.4 }); break
      case 'upper': Snd.play('clang', { vol: 0.8, rate: 0.75 }); Snd.play('boom', { vol: 0.45, rate: 1.2 }); if (m.i === 0 || m.p === 0) lines(m.x, m.y, 0.7); break
      // 2026-11-27 場外ギリギリの踏ん張り: 縁できしむ → 戻れたら大きく、落ちたら重く
      case 'cling': { const me = m.i === 0; Snd.play('creak', { vol: me ? 1 : 0.45, rate: 0.9 }); Snd.play('clang', { vol: me ? 0.35 : 0.15, rate: 1.4 }); if (me) { Snd.duck(0.45, 1.1); shakeScreen() } break }
      case 'save': { const me = m.i === 0; Snd.play('spring', { vol: me ? 0.9 : 0.4, rate: 0.9 }); Snd.play('clang', { vol: me ? 0.8 : 0.35, rate: 1.1 }); Snd.play('whoosh', { vol: me ? 0.8 : 0.35, rate: 1.3 }); ring(m.x, m.y); if (me) { lines(m.x, m.y, 0.8); flash() } break }
      case 'clingfall': if (m.p) { Snd.play('hit', { vol: 0.9, rate: 0.7 }); if (m.i === 0) lines(m.x, m.y, 0.6) } break
      case 'burn': Snd.play('hit', { vol: m.i === 0 ? 0.3 : 0.15, rate: 1.7 }); break
      case 'board': Snd.play('boom', { vol: 0.5, rate: 1.25 }); break
      case 'special': {
        // 発動の瞬間: 技の色の縁取り・輪・集中線・重い音。技の名前は自分が使った時だけ出す
        const me = m.i === 0, kind = m.p | 0
        const evoNow = performance.now() - evoAt < 400 && me   // 極大技の時は専用の演出だけ（白い覆いを重ねない）
        if (me && !evoNow) banner(kind)
        if (!evoNow) { tint(kind, me ? 1 : 0.5); ring(m.x, m.y); if (me) lines(m.x, m.y, 1) }
        if (me && !evoNow) { flash(); shakeScreen() }
        Snd.play('whoosh', { vol: me ? 1 : 0.6, rate: 0.7 })
        Snd.play('boom', { vol: me ? 0.8 : 0.45, rate: 0.6 })
        Snd.play('clang', { vol: me ? 0.7 : 0.35, rate: 0.7 })
        Snd.duck(0.3, 1.5)
        break
      }
      case 'boom': {
        // 当たりの瞬間: 閃光・輪・画面の揺れ・低い爆発音（自分の技・近くの技は大きく）
        const me = m.i === 0
        if (me || m.hm === 1) lines(m.x, m.y, 1); ring(m.x, m.y); tint(m.s | 0, me ? 0.9 : 0.4)
        if (me) { flash(); onoma(tl('ズドォン', 'BOOM'), m.x, m.y); shakeScreen() }
        Snd.play('boom', { vol: 1, rate: 0.62 }); Snd.play('clang', { vol: 0.6, rate: 0.55 }); Snd.play('hit', { vol: 0.8, rate: 0.5 })
        break
      }
      case 'pas': {
        // パッシブの発動: 名前は自分のだけ出す（見た目と音は全員）
        const me = m.i === 0, i = m.p | 0
        if (me) pasTag(i)
        tint2(PAS_RGB[i], me ? 0.6 : 0.3)
        Snd.play('whoosh', { vol: me ? 0.7 : 0.35, rate: 0.9 }); Snd.play('clang', { vol: me ? 0.55 : 0.3, rate: 0.8 })
        break
      }
      case 'pasfx': {
        const t = m.p | 0
        if (t === 0) Snd.play('clang', { vol: 0.5, rate: 1.2 })
        if (t === 1) Snd.play('boom', { vol: 0.6, rate: 0.9 })
        if (t === 2) Snd.play('clang', { vol: 0.35, rate: 1.7 })
        if (t === 3) { Snd.play('clang', { vol: 0.8, rate: 0.9 }); Snd.play('hit', { vol: 0.6, rate: 1.3 }) }
        if (t === 4) { Snd.play('boom', { vol: 1, rate: 0.5 }); Snd.play('spring', { vol: 0.7, rate: 1.4 }); ring(m.x, m.y); if (m.i === 0) { flash(); shakeScreen() } }
        break
      }
      case 'warn':
        // 雷の予告: ゴロゴロ。円の外へ逃げれば外れる
        Snd.play('boom', { vol: 0.5, rate: 0.45 }); Snd.play('whoosh', { vol: 0.45, rate: 0.5 }); tint2(PAS_RGB[3], 0.35)
        break
      case 'thunder':
        Snd.play('boom', { vol: 1, rate: 0.55 }); Snd.play('clang', { vol: 0.8, rate: 0.6 })
        flash(); ring(m.x, m.y); tint2(PAS_RGB[3], 0.8); if (m.hit || m.i === 0) shakeScreen()
        break
      case 'land': {
        // 着地: 高いほど低く重い音。先端の金属が床に当たる高い音を少し重ねる
        if (m.p < 8) break
        const v = (m.i === 0 ? 1 : 0.5) * Math.min(1, 0.16 + m.p / 34)
        Snd.play('hit', { vol: v, rate: 0.62 })
        if (m.p > 12) Snd.play('clang', { vol: v * 0.45, rate: 1.3 })
        if (m.p > 20) Snd.play('boom', { vol: v * 0.5, rate: 1.5 })
        break
      }
      case 'ko':
        Snd.play('down', { vol: m.i === 0 ? 1 : 0.7 })
        // 2026-11-28 本人「余韻がない」: 回転が尽きて倒れたら、床に当たる小さな金属音のあと、縁をこすって回る音が間隔を詰めながら小さくなる
        if (m.why !== 'out' && m.why !== 'pit') { const v = m.i === 0 ? 1 : 0.5
          Snd.play('tink', { vol: 0.34 * v, rate: 1.1, dest: 'hi', cut: 0.3, delay: 0.32 })
          ;[[0.62, 1], [0.86, 1.08], [1.04, 1.16], [1.18, 1.25], [1.28, 1.35], [1.36, 1.45], [1.42, 1.55]].forEach(([d, r], n) => Snd.play(n % 2 ? 'tink' : 'clang', { vol: (0.22 - n * 0.02) * v, rate: r + 0.3, delay: d }))
          Snd.play('creak', { vol: 0.22 * v, rate: 1.9, delay: 0.5 }) }
        if (m.i === 0) onoma(koWhy(m.why), m.x, Math.max(0.25, m.y))
        else koLog(m)   // 2026-11-28 本人: 他のコマのダウンは画面に大きく出さない。PC だけ左上に小さく流れる1行
        break
      case 'sudden': $('sudden').hidden = false; Snd.play('down', { vol: 0.6, rate: 0.7 }); Snd.rate('bgm', 1.12); break
      // 2026-11-28 必殺4つと中央の崩落
      case 'arrowring': Snd.play('ice', { vol: m.i === 0 ? 0.55 : 0.4, rate: 0.9 + (m.p | 0) * 0.12 }); break
      case 'arrowgo': Snd.play('whoosh', { vol: m.i === 0 ? 1 : 0.7, rate: 1.7 }); Snd.play('ice', { vol: 0.8, rate: 1.3 }); Snd.play('clang', { vol: 0.35, rate: 1.8 }); if (m.i === 0) { lines(m.x, m.y, 1); flash() } break
      case 'freeze': Snd.play('shatter', { vol: m.i === 0 ? 0.9 : 0.7, rate: 0.9 }); Snd.play('ice', { vol: 0.8, rate: 0.8 }); tint2('180,238,255', m.i === 0 ? 0.7 : 0.3); if (m.i === 0) shakeScreen(); break
      case 'melt': Snd.play('ice', { vol: m.i === 0 ? 0.7 : 0.35, rate: 1.4 }); break
      case 'chain': Snd.play('chain', { vol: 0.9, rate: 0.9 }); Snd.play('chain', { vol: 0.6, rate: 1.2, delay: 0.08 }); Snd.play('clang', { vol: 0.5, rate: 1.4 }); break
      case 'tug': Snd.play('chain', { vol: 0.9, rate: 0.8 }); Snd.play('hit', { vol: 0.5, rate: 1.2 }); if (m.i === 0) shakeScreen(); break
      case 'chainhit': Snd.play('chain', { vol: 0.5, rate: 1.1 }); Snd.play('hit', { vol: 0.6, rate: 0.8 }); break
      case 'chainthrow': Snd.play('whoosh', { vol: 0.9, rate: 0.9 }); Snd.play('chain', { vol: 0.9, rate: 0.7 }); Snd.play('boom', { vol: 0.7, rate: 0.8 }); if (m.i === 0 || m.why === '0') lines(m.x, m.y, 0.9); if (m.i === 0) shakeScreen(); break
      case 'anchorend': Snd.play('crack', { vol: 0.4, rate: 1.2 }); break
      case 'spiralgo': Snd.play('whoosh', { vol: 1, rate: 1.1 }); Snd.play('clang', { vol: 0.6, rate: 0.9 }); if (m.i === 0) { lines(m.x, m.y, 1); flash() } break
      case 'deny': { const e = [$('spChip'), $('tSpBtn')]; e.forEach(x => { x.classList.remove('deny'); void x.offsetWidth; x.classList.add('deny') }); Snd.play('clang', { vol: 0.3, rate: 0.6 }); break }
      case 'pitstart': Snd.play('creak', { vol: 0.8, rate: 0.7 }); Snd.play('crack', { vol: 0.9, rate: 0.8 }); break
      case 'crackstep': Snd.play('crack', { vol: 0.55 + 0.45 * (m.p || 0), rate: 0.85 + 0.3 * (m.p || 0) }); if (m.p > 0.5) Snd.play('creak', { vol: 0.5, rate: 0.6 }); break
      case 'pitfall': Snd.play('crumble', { vol: 1, rate: 0.9 }); Snd.play('boom', { vol: 0.9, rate: 0.5 }); Snd.play('down', { vol: 0.7, rate: 0.6 }); shakeScreen(); break
      case 'collapse': Snd.play('down', { vol: 0.9, rate: 0.6 }); Snd.play('boom', { vol: 0.7, rate: 0.7 }); break
      case 'end': result(m); break
      case 'phit': pracHit(m); break
      case 'strain': { const me = m.i === 0; Snd.play('crumble', { vol: me ? 0.22 : 0.08, rate: 1.9 + Math.random() * 0.3 }); Snd.play('tink', { vol: me ? 0.12 : 0.04, rate: 1.6, dest: 'hi', cut: 0.3 }); const el = tagEls[m.i]; if (el) { const pb = el.querySelector('.pb'); if (pb && pb.children[2]) { const q = pb.children[2]; q.classList.remove('hit'); void q.offsetWidth; q.classList.add('hit') } } break }
      case 'pbreak': { const me = m.i === 0, part = m.p | 0
        Snd.play('clang', { vol: me ? 1 : 0.55, rate: part === 0 ? 1.8 : part === 1 ? 0.9 : 1.3 }); Snd.play('tink', { vol: me ? 0.8 : 0.4, rate: 1.4, dest: 'hi', cut: 0.3, delay: 0.03 }); if (part === 2) Snd.play('crack', { vol: me ? 0.9 : 0.5, rate: 1.1, delay: 0.05 }); Snd.play('hit', { vol: me ? 0.5 : 0.25, rate: 1.3 })
        if (me) { onoma(tl(['刃が欠けた', '円盤にひび', '軸が折れた'], ['Blade chipped', 'Disc cracked', 'Shaft snapped'])[part], m.x, Math.max(0.3, m.y)); shakeScreen() }
        const el = tagEls[m.i]; if (el) { const pb = el.querySelector('.pb'); if (pb) { const q = pb.children[part]; if (q) { q.classList.remove('hit', 'brk'); void q.offsetWidth; q.classList.add('brk') } } }
        break }
      case 'evo': { const me = m.i === 0, kind = m.p | 0
        Snd.play('boom', { vol: me ? 1 : 0.55, rate: 0.5 }); Snd.play('whoosh', { vol: me ? 1 : 0.5, rate: 0.6 }); Snd.play('clang', { vol: me ? 0.9 : 0.4, rate: 0.6, delay: 0.05 }); Snd.duck(0.3, 2)
        evoAt = performance.now()
        if (me) { evoBanner(kind); shakeScreen(); if (!practice && !tut) xp().evo++ } else tint(kind, 0.5)
        break }
      case 'evocancel': evoAt = 0; if (m.i === 0) { $('banner').classList.remove('on', 'evo'); $('evoGlow').classList.remove('on') } break
      case 'trailhit': Snd.play('clang', { vol: m.i === 0 ? 0.6 : 0.35, rate: 1.6 }); Snd.play('hit', { vol: 0.25, rate: 1.3 }); break
      case 'mirhit': Snd.play('clang', { vol: m.i === 0 ? 0.6 : 0.35, rate: 1.2 }); Snd.play('hit', { vol: 0.3, rate: 1.0 }); break
      case 'pstat': pracStat(m); break
    }
    if (practice) pracEv(m)
    if (tut) tutEv(m)
  }

  // ---------- タイトル → ハブ（読み込み中から触れる） ----------
  $('btnPlay').onclick = () => { Snd.init(); Snd.play('ui', { vol: 0.6 }); if (needTut()) { tutStart(); fightBtn(); return } toHub(curPg) }

  // ---------- ハブ: ホーム / 装備 / 育成 / 設定 ----------
  let curPg = 'home'
  const COIN_SVG = '<svg class="coin" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8.5" fill="#d9a441" stroke="#7a5510" stroke-width="1.5"/><circle cx="10" cy="10" r="5" fill="none" stroke="#7a5510" stroke-width="1.5"/><path d="M10 7.5v5" stroke="#7a5510" stroke-width="1.5"/></svg>'
  const LOCK_SVG = '<svg viewBox="0 0 10 12"><rect x="0.5" y="5" width="9" height="7" fill="currentColor"/><path d="M2.5 5V3.5a2.5 2.5 0 0 1 5 0V5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>'
  const camFor = () => (KB.screen === 'hub' && curPg === 'gear') ? 'select' : 'title'
  function toHub(pg) { show('hub'); go(pg || curPg) }
  function go(pg) {
    curPg = pg; KB.page = pg
    document.querySelectorAll('.pg').forEach(e => e.classList.toggle('on', e.dataset.pg === pg))
    document.querySelectorAll('#nav button').forEach(e => e.classList.toggle('on', e.dataset.pg === (pg === 'face' ? 'set' : pg)))
    if (pg === 'gear') { prof.seen = myLv(); saveProf(); buildSlots() }
    if (pg === 'rec') { prof.achSeen = Object.keys(prof.ach || {}).length; saveProf() }
    renderHome(); renderGrow(); renderSet(); renderRec(); renderHeader(); renderFace(); renderSets()
    send(camFor()); sendLoadout(); fightBtn()
  }
  document.querySelectorAll('#nav button').forEach(b => {
    b.onpointerdown = e => { if (e.button > 0) return; e.preventDefault(); if (curPg !== b.dataset.pg) { Snd.init(); Snd.play('ui', { vol: 0.4 }); go(b.dataset.pg) } }
    b.onclick = e => { if (e.detail === 0 && curPg !== b.dataset.pg) go(b.dataset.pg) }
  })
  function renderHeader() {
    const l = myLv()
    $('plLv').textContent = l
    document.querySelector('.pl-name').textContent = myName()
    $('plTitle').textContent = titleOf(prof.title || '')
    $('plCoin').textContent = prof.coin | 0
    $('plAva').innerHTML = avaHTML()
    $('dotRec').hidden = Object.keys(prof.ach || {}).length <= (prof.achSeen | 0)
    $('plXp').style.width = Math.round(fracOf(prof.xp) * 100) + '%'
    $('plXpTxt').textContent = l >= MAXLV ? tl('最高レベル', 'Max level') : tl(`次のレベルまで ${LV_XP[l] - prof.xp}`, `${LV_XP[l] - prof.xp} to next level`)
    $('dotGear').hidden = prof.seen >= l
  }
  const partArt = (key, i) => ART[key] ? `<svg viewBox="0 0 80 40">${ART[key][i]}</svg>` : '<svg viewBox="0 0 80 40"><path d="M40 6l7 14 15 1-11 10 3 15-14-8-14 8 3-15L18 21l15-1z" fill="#d9a441"/></svg>'
  const ARW = d => `<svg viewBox="0 0 24 24"><path d="${d < 0 ? 'M15 4L7 12l8 8' : 'M9 4l8 8-8 8'}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square"/></svg>`
  function renderLadder() {
    document.querySelectorAll('#modeSeg button').forEach(b => b.classList.toggle('on', b.dataset.m === mode))
    $('selVs').hidden = mode !== 'free'; $('ldrBox').hidden = mode !== 'ladder'
    document.querySelector('.home-go').classList.toggle('is-ladder', mode === 'ladder')
    if (mode !== 'ladder') return
    const t = ladTier(), T = TIERS[t], step = ladStep(t), mt = tierMatch(t, step), top = Math.min(prof.lt | 0, TIERS.length - 1)
    const pips = [0, 1, 2].map(i => `<i class="${i < step ? 'done' : i === step ? 'cur' : ''}${i === 2 ? ' boss' : ''}"></i>`).join('')
    const who = mt.boss ? `<b class="bn">${mt.boss.n}</b>${mt.c > 1 ? `<span>${tl(`＋${mt.c - 1}体`, `+${mt.c - 1}`)}</span>` : ''}` : `<span>${tl(`相手 ${mt.c}体`, mt.c === 1 ? '1 opponent' : `${mt.c} opponents`)}</span>`
    $('ldrBox').innerHTML = `<button class="arw ldr-a" data-d="-1" aria-label="${tl('前の階級', 'Previous tier')}" ${t <= 0 ? 'disabled' : ''}>${ARW(-1)}</button>
      <div class="ldr-mid"><div class="ldr-t"><small>${tl('階級', 'Tier')} ${t + 1}/${TIERS.length}</small>${tierName(T)}${(prof.lt | 0) > t ? `<em>${tl('突破済み', 'Cleared')}</em>` : ''}</div>
      <div class="ldr-p">${pips}</div><div class="ldr-n">${step === 2 ? tl('ボス', 'Boss') : tl(`${step + 1}/3戦目`, `Match ${step + 1}/3`)}　${who}</div></div>
      <button class="arw ldr-a" data-d="1" aria-label="${tl('次の階級', 'Next tier')}" ${t >= top ? 'disabled' : ''}>${ARW(1)}</button>`
    $('ldrBox').querySelectorAll('.ldr-a').forEach(b => b.onclick = () => { const n = Math.max(0, Math.min(top, t + +b.dataset.d)); ladSel = n === Math.min(prof.lt | 0, TIERS.length - 1) ? -1 : n; Snd.play('ui', { vol: 0.4 }); renderLadder() })
  }
  function renderRec() {
    const lt = prof.lt | 0
    $('tierList').innerHTML = TIERS.map((T, i) => `<li class="${i < lt ? 'done' : i === lt ? 'cur' : 'lock'}"><b>${lang === 'en' ? T.n : tierName(T)}</b><span>${tl('ボス', 'Boss')} ${i <= lt ? T.boss.n : '？？？'}</span><em>${i < lt ? tl('突破', 'Cleared') : i === lt ? `${(prof.ls | 0) + 1}/3` : LOCK_SVG}</em></li>`).join('')
    const got = prof.ach || {}
    $('achCount').textContent = `　${Object.keys(got).length}/${ACH.length}`
    $('achList').innerHTML = ACH.map(a => `<li class="${got[a.id] ? 'done' : ''}${prof.title === a.tj ? ' worn' : ''}" data-id="${a.id}"><b>${got[a.id] ? a.t : '？？？'}</b><span>${a.d}</span><em>${got[a.id] ? (prof.title === a.tj ? tl('名札に表示中', 'On nameplate') : tl('名札に付ける', 'Wear on nameplate')) : ''}</em></li>`).join('')
    $('achList').querySelectorAll('li.done').forEach(li => li.onclick = () => { const a = ACH.find(x => x.id === li.dataset.id); prof.title = prof.title === a.tj ? '' : a.tj; saveProf(); Snd.play('ui', { vol: 0.4 }); renderRec(); renderHeader() })
  }
  function renderHome() {
    renderLadder()
    $('homeFix').hidden = !prof.dmg
    $('homeFix').innerHTML = `<span>${tl('パーツが傷んでいる　耐久7割で始まる', 'Parts are damaged. You start at 70% durability')}</span><button class="btn-sub" ${(prof.coin | 0) < REPAIR ? 'disabled' : ''}>${tl('修理', 'Repair')} ${COIN_SVG}${REPAIR}</button>`
    $('homeFix').querySelector('button').onclick = () => repair()
    $('homeLoad').innerHTML = `<h3>${tl('いまの編成', 'Current Setup')}</h3><div class="sets" id="homeSets"></div>` + SLOTS.map(sl => `<button class="ld-row" data-go="gear">${'<span class="ln">' + sl.name + '</span>'}${partArt(sl.key, pick[sl.key])}<span class="lv">${sl.parts[pick[sl.key]].n}</span></button>`).join('')
    $('homeLoad').querySelectorAll('.ld-row').forEach(b => b.onclick = () => { Snd.play('ui', { vol: 0.4 }); go('gear') })
    renderSets()
    const l = myLv()
    if (l >= MAXLV) $('homeNext').innerHTML = `<h3>${tl('育成', 'Upgrade')}</h3>${tl('すべて解放済み。', 'Everything is unlocked.')}`
    else $('homeNext').innerHTML = `<h3>${tl('次の解放', 'Next Unlock')}</h3><b>Lv${l + 1}</b>　${UNLOCKS[l + 1].map(unlockName).join(SEP())}<br>${tl(`あと ${LV_XP[l] - prof.xp} EXP（勝つと多くもらえる）`, `${LV_XP[l] - prof.xp} EXP to go (more for a win)`)}`
    requestAnimationFrame(fitHome)
  }
  // 2026-12-09 低い縦画面（360x640）で「次の解放」が出撃の帯に潜っていた: 入りきらない時は下の欄から隠す
  function fitHome() {
    const go = document.querySelector('.home-go'); if (!go || !$('pgHome').classList.contains('on')) return
    const fix = $('homeFix'), nx = $('homeNext')
    nx.style.display = ''; fix.style.display = ''
    const g = go.getBoundingClientRect(), nv = $('nav'), navTop = (() => { const t = nv ? nv.getBoundingClientRect().top : innerHeight; return t > innerHeight * 0.5 ? t - 4 : innerHeight })()   // PC はタブが上や横にある
    const hits = el => { const r = el.getBoundingClientRect(); return (r.bottom > g.top - 6 && r.right > g.left && r.left < g.right) || r.bottom > navTop }   // 出撃の帯と横に重なる（縦画面）か、下のタブにかかる（横画面）
    if (hits(nx)) nx.style.display = 'none'   // 修理の欄より先に「次の解放」を隠す
    if (!fix.hidden && hits(fix)) fix.style.display = 'none'
  }
  addEventListener('resize', () => requestAnimationFrame(fitHome))
  const shortName = ([k, i]) => k === 'dir' ? tl('左回転', 'Left Spin') : k === 'pas' ? tl(`パッシブ ${slotOf(k).parts[i].n}`, `Passive: ${slotOf(k).parts[i].n}`) : k === 'sp' ? tl(`必殺 ${slotOf(k).parts[i].n}`, `Special: ${slotOf(k).parts[i].n}`) : slotOf(k).parts[i].n
  function repair() {
    if (!prof.dmg || (prof.coin | 0) < REPAIR) return false
    prof.coin -= REPAIR; prof.dmg = false; saveProf(); Snd.play('spring', { vol: 0.6, rate: 1.1 }); renderEverything(); return true
  }
  function renderShop() {
    const c = prof.coin | 0
    let h = `<div class="sh-top"><span class="sh-coin">${COIN_SVG}<b>${c}</b><small>${tl('コイン', 'Coins')}</small></span><span class="sh-note">${tl('CPU 戦で集まる。勝つと多い', 'Earned in CPU battles. More for a win')}</span></div>`
    if (prof.dmg) h += `<div class="sh-fix"><span>${tl('パーツが傷んでいる。修理しないと耐久7割で始まる', 'Parts are damaged. Without repair you start at 70% durability')}</span><button class="btn-sub" data-fix ${c < REPAIR ? 'disabled' : ''}>${tl('修理', 'Repair')} ${COIN_SVG}${REPAIR}</button></div>`
    h += UPG.map(u => { const lv = upgLv(u.k), max = lv >= UPG_MAX, cost = upgCost(lv)
      return `<div class="sh-row"><div class="sh-n"><b>${u.n}</b><small>${u.d}</small></div><div class="sh-lv">${Array.from({ length: UPG_MAX }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div><button class="btn-sub" data-up="${u.k}" ${max || c < cost ? 'disabled' : ''}>${max ? tl('最大', 'Max') : COIN_SVG + cost}</button></div>` }).join('')
    $('shop').innerHTML = h
    const f = $('shop').querySelector('[data-fix]'); if (f) f.onclick = () => repair()
    $('shop').querySelectorAll('[data-up]').forEach(b => b.onclick = () => {
      const k = b.dataset.up, lv = upgLv(k), cost = upgCost(lv)
      if (lv >= UPG_MAX || (prof.coin | 0) < cost) return
      prof.coin -= cost; prof.up = prof.up || {}; prof.up[k] = lv + 1; saveProf(); Snd.play('spring', { vol: 0.6, rate: 1.2 }); renderEverything()
    })
  }
  function renderMastery() {
    const rows = []
    MS_KEYS.forEach(k => slotOf(k).parts.forEach((pa, i) => { const mi = msInfo(k, i); if (mi.l) rows.push({ k, i, pa, mi }) }))
    rows.sort((a, b) => b.mi.p - a.mi.p)
    $('mastery').innerHTML = `<div class="ms-title">${tl('熟練度', 'Mastery')}<small>${tl('使ったパーツが育つ', 'Parts you use will grow')}</small></div>` + (rows.length ? rows.map(r => `<div class="ms-row"><span class="ms-n"><small>${slotOf(r.k).name}</small>${r.pa.n}${r.mi.mei ? `<em>「${r.mi.mei}」</em>` : ''}</span><i class="ms-bar"><u style="width:${msBar(r.mi)}%"></u></i><b class="ms-l l${r.mi.l}">${MS_ROMAN[r.mi.l]}</b></div>`).join('') : `<div class="ms-empty">${tl('試合に出ると、付けていたパーツが育つ', 'Play a match and the parts you used will grow')}</div>`)
  }
  function renderGrow() {
    renderShop(); renderMastery()
    const l = myLv()
    $('grLv').textContent = l
    $('grXp').style.width = Math.round(fracOf(prof.xp) * 100) + '%'
    $('grXpTxt').textContent = l >= MAXLV ? tl(`累計 ${prof.xp} EXP　最高レベル`, `Total ${prof.xp} EXP　Max level`) : `${prof.xp - LV_XP[l - 1]} / ${LV_XP[l] - LV_XP[l - 1]} EXP`
    $('grRec').textContent = tl(`${prof.win}勝 ${prof.lose}敗`, `${prof.win}W ${prof.lose}L`)
    let h = `<li class="${l === 1 ? 'cur' : 'done'}"><b>Lv1</b><span>${tl('右回転のコマ・基本のパーツ', 'Right-spin top and basic parts')}</span><em>${l === 1 ? tl('いま', 'Now') : tl('解放済み', 'Unlocked')}</em></li>`
    for (let lv = 2; lv <= MAXLV; lv++) {
      const st = lv < l ? 'done' : lv === l ? 'cur' : 'lock'
      h += `<li class="${st}"><b>Lv${lv}</b><span>${UNLOCKS[lv].map(shortName).join(SEP())}</span><em>${lv <= l ? (lv === l ? tl('いま', 'Now') : tl('解放済み', 'Unlocked')) : LOCK_SVG}</em></li>`
    }
    $('ladder').innerHTML = h
  }
  const keyH = h => window.KBPC ? KBPC.keyHtml(h) : h
  function renderSet() {
    renderPc()
    $('icEdit').innerHTML = `<i class="ic-th">${avaHTML()}</i>${tl('つくる', 'Edit')}`
    if (document.activeElement !== $('nameIn')) $('nameIn').value = prof.name
    $('btnBgm').textContent = bgmOn ? tl('オン', 'On') : tl('オフ', 'Off'); $('btnSe').textContent = sfxOn ? tl('オン', 'On') : tl('オフ', 'Off')
    document.querySelectorAll('#langSeg button').forEach(b => b.classList.toggle('on', b.dataset.l === lang))
    const rule = tl('跳んで相手の頭上から落とすと大ダメージ。回転が尽きるか場外で負け。', 'Jump and drop onto an opponent from above for big damage. You lose when your spin runs out or you leave the arena.')
    $('how').innerHTML = padOn() ? padHow().map(r => `<span><b>${r[0]}</b>${r[1]}</span>`).join('') + `<p>${rule}</p>` : isTouch
      ? (lang === 'en'
        ? `<span><b>Left</b>Stick to move (drag outside it to look)</span><span><b>Right</b>Drag and release to dash (dive if airborne)</span><span><b>Star</b>Special when it glows (hold for ultimate)</span><span><b>Brace</b>While held (let go of the left stick)</span><p>${rule}</p>`
        : `<span><b>左</b>スティックで動く（外をなぞると視点）</span><span><b>右</b>倒して離すとダッシュ（空中なら急降下）</span><span><b>星</b>光ったら必殺（長押しで極大）</span><span><b>踏ん張り</b>押している間（左のスティックは離す）</span><p>${rule}</p>`)
      : keyH(lang === 'en'
        ? `<span><b>WASD</b>Move</span><span><b>Shift</b>Run</span><span><b>Shift x2</b>Super boost</span><span><b>Space</b>Jump</span><span><b>F</b>Brace (spin drains)</span><span><b>C</b>Aim at opponent</span><span><b>Mouse</b>Look</span><span><b>Left click</b>Dash</span><span><b>Right click</b>Special (hold for ultimate)</span><p>${rule}</p>`
        : `<span><b>WASD</b>移動</span><span><b>Shift</b>速く</span><span><b>Shift2回</b>超加速</span><span><b>Space</b>ジャンプ</span><span><b>F</b>踏ん張り（回転が減る）</span><span><b>C</b>相手に照準</span><span><b>マウス</b>視点</span><span><b>左クリック</b>ダッシュ</span><span><b>右クリック</b>必殺（長押しで極大）</span><p>${rule}</p>`)
  }

  // ---------- PC の設定: キーの割り当て・全画面・画質・終了（2026-12-10） ----------
  let keyWait = null
  function renderPc() {
    const K = window.KBPC; if (!K) return
    $('keyRow').hidden = isTouch
    $('btnKeys').textContent = $('keyBox').hidden ? tl('変える', 'Change') : tl('閉じる', 'Close')
    $('keyBox').innerHTML = K.ACT.map(a => `<button class="btn-sub key-b${keyWait === a[0] ? ' wait' : ''}" data-k="${a[0]}"><span>${tl(a[2], a[3])}</span><b>${keyWait === a[0] ? tl('キーを押す', 'Press a key') : K.keyName(K.bind()[a[0]])}</b></button>`).join('') + `<button class="btn-sub key-b" data-k="">${tl('最初に戻す', 'Reset')}</button>`
    $('keyBox').querySelectorAll('button').forEach(b => b.onclick = () => { Snd.play('ui', { vol: 0.4 }); if (!b.dataset.k) { keyWait = null; K.resetKeys() } else keyWait = keyWait === b.dataset.k ? null : b.dataset.k; renderSet() })
    $('qRow').hidden = isTouch; $('btnQual').textContent = { low: tl('軽い', 'Low'), mid: tl('標準', 'Medium'), high: tl('高い', 'High') }[K.quality()]
    $('fsRow').hidden = $('quitRow').hidden = $('btnQuit').hidden = !K.app
    if (K.app) $('btnFs').textContent = K.P.isFull() ? tl('全画面', 'Fullscreen') : tl('ウィンドウ', 'Windowed')
  }
  addEventListener('keydown', e => {
    if (!keyWait) return
    e.preventDefault(); e.stopImmediatePropagation()
    const a = keyWait
    if (e.code === 'Escape' || KB.screen !== 'hub') keyWait = null
    else if (KBPC.setKey(a, e.code)) { keyWait = null; Snd.play('ui', { vol: 0.5 }) } else return
    renderSet()
  }, true)
  $('btnKeys').onclick = () => { Snd.play('ui', { vol: 0.4 }); keyWait = null; $('keyBox').hidden = !$('keyBox').hidden; renderSet() }
  $('btnQual').onclick = () => {
    const K = window.KBPC; Snd.play('ui', { vol: 0.4 }); K.setQuality(K.QL[(K.QL.indexOf(K.quality()) + 1) % 3])
    if (unity && unity.Module) unity.Module.devicePixelRatio = K.dpr()
    send('quality|' + (K.quality() === 'low' ? 0 : 1)); renderPc()
  }
  if (window.KBPC && !isTouch) addEventListener('resize', () => { if (unity && unity.Module) unity.Module.devicePixelRatio = KBPC.dpr() })
  if (window.KBPC && KBPC.app) {
    const P = KBPC.P
    addEventListener('resize', () => setTimeout(renderPc, 300))
    $('btnFs').onclick = () => { Snd.play('ui', { vol: 0.4 }); P.full(!P.isFull()); setTimeout(renderPc, 400) }
    $('btnQuit').onclick = $('btnQuit2').onclick = () => P.quit()
    // キーボードとマウスでも一時停止できるように: Esc（マウスの固定が外れる）・窓から離れた時
    let wasLock = false, autoAt = 0
    const inFight = () => KB.screen === 'hud' && KB.state && (KB.state.ph === 'fight' || KB.state.ph === 'count') && KB.state.sw !== 1
    const pauseOn = () => { if (inFight() && !KB.isPaused()) { autoAt = performance.now(); KB.setPause(true) } }
    document.addEventListener('pointerlockchange', () => { const l = !!document.pointerLockElement; if (wasLock && !l && !padOn()) pauseOn(); wasLock = l })
    addEventListener('blur', pauseOn)
    addEventListener('keydown', e => { if (e.code !== 'Escape' || e.repeat || document.pointerLockElement || performance.now() - autoAt < 300) return; if (KB.isPaused && KB.isPaused()) { KB.setPause(false); lockMouse() } else pauseOn() })
  }

  // ---------- 顔づくり ----------
  const FTABS_JA = [['pre', 'おまかせ'], ['s', '輪郭'], ['e', '目'], ['b', '眉'], ['m', '口'], ['d', 'ひげ'], ['h', '髪'], ['a', '飾り'], ['sk', '肌'], ['hc', '髪色']]
  const FTABS_EN = ['Presets', 'Face', 'Eyes', 'Brows', 'Mouth', 'Beard', 'Hair', 'Extras', 'Skin', 'Hair color']
  const ftabs = () => FTABS_JA.map(([k, n], i) => [k, lang === 'en' ? FTABS_EN[i] : n])
  let fTab = 's'
  function renderFace() {
    if (curPg !== 'face') return
    const nf = Face.norm(prof.face), box = $('fcOpts'), keep = box.scrollTop
    $('fcPrev').innerHTML = avaHTML()
    $('fcTabs').innerHTML = ftabs().map(([k, n]) => `<button role="tab" aria-selected="${k === fTab}" class="${k === fTab ? 'on' : ''}" data-k="${k}">${n}</button>`).join('')
    $('fcTabs').querySelectorAll('button').forEach(b => b.onclick = () => { fTab = b.dataset.k; Snd.play('ui', { vol: 0.3 }); box.scrollTop = 0; renderFace() })
    if (fTab === 'pre') box.innerHTML = Array.from({ length: ICONS }, (_, i) => `<button class="${!prof.fo && (prof.icon | 0) === i ? 'on' : ''}" data-i="${i}" aria-label="${tl('おまかせ', 'Preset ')}${i + 1}"><img src="${iconSrc(i)}" alt=""></button>`).join('')
    else box.innerHTML = Array.from({ length: Face.COUNTS[fTab] }, (_, i) => `<button class="${prof.fo && nf[fTab] === i ? 'on' : ''}" data-i="${i}" aria-label="${ftabs().find(t => t[0] === fTab)[1]} ${i + 1}">${Face.html(Object.assign({}, nf, { [fTab]: i }), 'face')}</button>`).join('')
    box.querySelectorAll('button').forEach(b => b.onclick = () => {
      const i = +b.dataset.i
      if (fTab === 'pre') { prof.icon = i; prof.fo = false } else { prof.face = Object.assign(Face.norm(prof.face), { [fTab]: i }); prof.fo = true }
      saveProf(); Snd.play('ui', { vol: 0.4 }); renderFace(); renderHeader(); renderSet()
    })
    box.scrollTop = keep
  }
  $('icEdit').onclick = () => { Snd.play('ui', { vol: 0.4 }); go('face') }
  $('plAva').onclick = () => { Snd.init(); Snd.play('ui', { vol: 0.4 }); go('face') }
  $('fcBack').onclick = () => { Snd.play('ui', { vol: 0.4 }); go('set') }
  $('fcRand').onclick = () => { prof.face = Face.random(); prof.fo = true; saveProf(); Snd.play('ui', { vol: 0.4 }); renderFace(); renderHeader(); renderSet() }

  // ---------- 編成の保存（3枠・2026-12-09 v=61） ----------
  // 持つのは「どれを付けるか」だけ。強化の段や傷みはパーツ側の状態なので入れない。未解放のパーツを含む枠は呼べない
  const SETKEYS = ['top', 'core', 'leg', 'dir', 'sp', 'pas']
  const escH = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
  let setSel = 0, setNaming = false, setOwT = 0
  const setEntry = s => s && s.p && typeof s.p === 'object' ? s : null
  const setLabel = n => lang === 'en' ? String(n).replace(/^編成(\d)$/, 'Set $1') : n
  const setOk = s => !!s && SETKEYS.every(k => Number.isInteger(s.p[k]) && s.p[k] >= 0 && s.p[k] < slotOf(k).parts.length && needLv(k, s.p[k]) <= myLv())
  const setSame = s => !!s && SETKEYS.every(k => s.p[k] === pick[k])
  function setLoad(i) {
    const s = setEntry(prof.sets[i]); if (!setOk(s)) return false
    SETKEYS.forEach(k => { pick[k] = s.p[k] }); store.set('koma-pick2', JSON.stringify(pick))
    Snd.play('ui', { vol: 0.5 }); renderEverything(); return true
  }
  function setSave(i) {
    const old = setEntry(prof.sets[i]), p = {}; SETKEYS.forEach(k => { p[k] = pick[k] })
    prof.sets[i] = { n: old ? old.n : `編成${i + 1}`, p }; saveProf(); Snd.play('ui', { vol: 0.5 })   // 既定の名前は日本語で保存し、表示だけ setLabel で言語に合わせる
  }
  function renderSets() {
    if (!Array.isArray(prof.sets) || prof.sets.length !== 3) prof.sets = [null, null, null]
    for (const [id, act] of [['sets', true], ['homeSets', false]]) {
      const box = $(id); if (!box) continue
      const chips = prof.sets.map((raw, i) => {
        const s = setEntry(raw), ok = setOk(s)
        return `<button class="set-chip${!s ? ' empty' : ''}${s && !ok ? ' lock' : ''}${setSame(s) ? ' cur' : ''}${act && i === setSel ? ' sel' : ''}" data-i="${i}" aria-label="${tl('編成', 'Set ')}${i + 1}">${s ? `<b>${escH(setLabel(s.n))}</b>${ok ? '' : LOCK_SVG}` : `<b>${i + 1}</b><small>${tl('空', 'Empty')}</small>`}</button>`
      }).join('')
      const cur = setEntry(prof.sets[setSel])
      const acts = !act ? '' : setNaming ? `<input id="setName" type="text" maxlength="6" autocomplete="off" spellcheck="false" aria-label="${tl('編成の名前', 'Set name')}" value="${escH(cur ? setLabel(cur.n) : '')}"><button class="btn-sub" data-a="ok">${tl('決定', 'OK')}</button>`
        : `<button class="btn-sub" data-a="save">${setOwT ? tl('もう一度で上書き', 'Again to overwrite') : tl('保存', 'Save')}</button><button class="btn-sub" data-a="name" ${cur ? '' : 'disabled'}>${tl('名前', 'Rename')}</button>`
      if (act && setNaming && document.activeElement === $('setName')) continue
      box.innerHTML = `<div class="set-chips">${chips}</div>${act ? `<div class="set-acts">${acts}</div>` : ''}`
      box.querySelectorAll('.set-chip').forEach(b => b.onclick = () => {
        const i = +b.dataset.i; setSel = i; setNaming = false; clearTimeout(setOwT); setOwT = 0
        if (!act) { if (!setLoad(i)) { Snd.play('ui', { vol: 0.4 }); go('gear') } return }
        if (!setLoad(i)) { Snd.play('ui', { vol: 0.3 }); renderSets() }
      })
      box.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
        const a = b.dataset.a
        if (a === 'save') {
          const s = setEntry(prof.sets[setSel])
          if (s && !setSame(s) && !setOwT) { setOwT = setTimeout(() => { setOwT = 0; renderSets() }, 3000); renderSets(); return }
          clearTimeout(setOwT); setOwT = 0; setSave(setSel); renderSets(); renderHome()
        } else if (a === 'name') { setNaming = true; renderSets(); const el = $('setName'); if (el) { el.focus(); el.select() } }
        else if (a === 'ok') {
          const v = $('setName').value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 6), s = setEntry(prof.sets[setSel])
          if (s && v && !(window.NG && NG.bad(v))) { s.n = v; saveProf() }
          setNaming = false; Snd.play('ui', { vol: 0.4 }); renderSets(); renderHome()
        }
      })
    }
  }
  // ---------- 装備 ----------
  // 1段に1つ、左右で切り替える。まだ解放されていない物は飛ばし、残りの数を鍵で出す
  const usable = sl => sl.parts.map((p, i) => i).filter(i => needLv(sl.key, i) <= myLv())
  function slotBody(sl) {
    const i = pick[sl.key], p = sl.parts[i], us = usable(sl)
    const locked = sl.parts.length - us.length
    const art = partArt(sl.key, i).replace('<svg viewBox="0 0 80 40"><path d="M40 6l7', '<svg viewBox="0 0 80 40"><path d="M40 6l7')
    const mi = msInfo(sl.key, i)
    return `${art}${mi.l ? `<i class="slot-ms l${mi.l}">${MS_ROMAN[mi.l]}</i>` : ''}<div class="slot-txt"><b>${p.n}</b><small>${mi.mei ? tl(`「${mi.mei}」`, `"${mi.mei}"`) : p.d}</small></div><i class="slot-no">${us.indexOf(i) + 1}/${us.length}</i>${locked ? `<i class="slot-lk">${LOCK_SVG}${locked}</i>` : ''}`
  }
  let lastSlot = 'top'
  function fitSlotNames() {
    document.querySelectorAll('.slot-txt b').forEach(b => {
      b.style.whiteSpace = 'nowrap'; b.style.fontSize = ''; b.style.letterSpacing = ''
      let fs = parseFloat(getComputedStyle(b).fontSize)
      while (b.scrollWidth > b.clientWidth + 1 && fs > 8) { fs -= 0.5; b.style.fontSize = fs + 'px'; if (fs < 12) b.style.letterSpacing = '-.04em' }
    })
  }
  // 説明が長くて下の段に被る時（縦長の狭い画面）は、被らない高さに縮めて中をスクロールにする
  function fitDetail() {
    const d = $('detail'); if (!d || !d.offsetParent) return
    d.style.maxHeight = ''; d.style.overflowY = ''
    const last = [...document.querySelectorAll('#slots .slot')].pop(); if (!last) return
    const a = d.getBoundingClientRect(), z = last.getBoundingClientRect()
    if (a.left < z.right && a.right > z.left && a.top < z.bottom + 6) { d.style.maxHeight = Math.max(60, a.height - (z.bottom + 6 - a.top)) + 'px'; d.style.overflowY = 'auto' }
  }
  function msBar(mi) { return mi.l >= 5 ? 100 : mi.l === 0 ? 0 : Math.round((mi.p - mi.prev) / (mi.next - mi.prev) * 100) }
  let meiEdit = ''
  function msDetail(key, i) {
    if (!MS_KEYS.includes(key)) return ''
    const mi = msInfo(key, i)
    let h = `<div class="ms-det"><span class="ms-h">${tl('熟練度', 'Mastery')}</span>${mi.l ? `<b class="ms-l l${mi.l}">${MS_ROMAN[mi.l]}</b>` : `<span class="ms-none">${tl('まだ使っていない', 'Not used yet')}</span>`}<i class="ms-bar"><u style="width:${msBar(mi)}%"></u></i>${mi.l && mi.l < 5 ? `<small>${tl(`あと ${mi.next - mi.p}`, `${mi.next - mi.p} to go`)}</small>` : mi.l >= 5 ? `<small>${tl('最大', 'Max')}</small>` : ''}</div>`
    if (mi.l >= 5) {
      if (meiEdit === key + ':' + i) h += `<div class="ms-mei-row"><input id="meiIn" maxlength="6" placeholder="${tl('銘（6字まで）', 'Name (6 max)')}" value="${mi.mei}"><button class="btn-sub" id="meiOk">${tl('刻む', 'Engrave')}</button><span id="meiMsg"></span></div>`
      else h += `<div class="ms-mei-row">${mi.mei ? `<span class="ms-mei-v">${tl(`銘「${mi.mei}」`, `Engraved "${mi.mei}"`)}</span>` : ''}<button class="btn-sub" id="meiGo">${mi.mei ? tl('銘を変える', 'Change engraving') : tl('銘を刻む', 'Engrave a name')}</button></div>`
    }
    return h
  }
  function msBind() {
    const go = $('meiGo'); if (go) go.onclick = () => { Snd.play('ui', { vol: 0.4 }); meiEdit = lastSlot + ':' + pick[lastSlot]; renderDetail(); const i = $('meiIn'); if (i) i.focus() }
    const ok = $('meiOk'); if (!ok) return
    const save = () => {
      const v = $('meiIn').value.replace(/[\u0000-\u001f<>&"']/g, '').trim().slice(0, 6), key = lastSlot, e = msEntry(key, pick[key])
      if (v && window.NG && NG.bad(v)) { $('meiMsg').textContent = tl('使えない言葉', 'Not allowed'); return }
      if (!e || msInfo(key, pick[key]).l < 5) return
      if (v) e.n = v; else delete e.n
      saveProf(); Snd.play('spring', { vol: 0.5, rate: 1.2 }); meiEdit = ''; buildSlots(); renderHeader()
    }
    ok.onclick = save; $('meiIn').onkeydown = e => { if (e.key === 'Enter') save() }
  }
  function renderDetail() {
    requestAnimationFrame(() => { fitSlotNames(); fitDetail() })
    const sl = slotOf(lastSlot), p = sl.parts[pick[lastSlot]]
    const ev = sl.key === 'sp' ? EVO[pick.sp] : null
    $('detail').innerHTML = `<b>${sl.name}${tl('　', '  ')}${sl.key === 'sp' && RUBY[pick.sp] ? rubyHtml(p.n, RUBY[pick.sp]) : p.n}</b>${p.f}${p.x ? `<em>${p.x}</em>` : ''}${ev ? `<em class="evo">${tl('極大技（長押し・ゲージ3本で撃てる・3本使う）', 'Ultimate (hold; needs all 3 bars, uses all 3)')}<br>${rubyHtml(ev.n, ev.r)}<br>${ev.f}</em>` : ''}${msDetail(lastSlot, pick[lastSlot])}`
    msBind()
    const bb = $('detail').querySelector('b'); if (bb) { bb.style.whiteSpace = 'nowrap'; bb.style.fontSize = ''; let fs = parseFloat(getComputedStyle(bb).fontSize); while (bb.scrollWidth > bb.clientWidth + 1 && fs > 9) { fs -= 0.5; bb.style.fontSize = fs + 'px' } }
  }
  function msSlot(d, sl) { const b = d.querySelector('.slot-body'); b.innerHTML = slotBody(sl); b.dataset.ms = msInfo(sl.key, pick[sl.key]).l }
  function buildSlots() {
    const box = $('slots'); box.innerHTML = ''
    SLOTS.forEach(sl => {
      const d = document.createElement('div'); d.className = 'slot' + (sl.key === 'sp' ? ' sp' : '')
      d.innerHTML = `<div class="slot-name">${sl.name}</div><button class="arw" data-d="-1" aria-label="${tl('前', 'Previous')}">${ARROW_L}</button><div class="slot-body">${slotBody(sl)}</div><button class="arw" data-d="1" aria-label="${tl('次', 'Next')}">${ARROW_R}</button>`
      d.dataset.slot = sl.key; d.querySelector('.slot-body').dataset.ms = msInfo(sl.key, pick[sl.key]).l
      // 2026-11-25 本人「左右のボタンが反応が悪い」: click を待たず押した瞬間に切り替え、段は作り直さず中身だけ書き換える。
      // Unity への送信（コマの作り直し）は連打をまとめて1回
      const step = dd => {
        const us = usable(sl); if (us.length < 2) return
        pick[sl.key] = us[(us.indexOf(pick[sl.key]) + dd + us.length) % us.length]
        lastSlot = sl.key; msSlot(d, sl);  renderStats(); renderDetail(); sendLoadoutSoon()
      }
      d.querySelectorAll('.arw').forEach(b => {
        b.onpointerdown = e => { if (e.button > 0) return; e.preventDefault(); step(+b.dataset.d); Snd.play('ui', { vol: 0.4 }) }
        b.onclick = e => { if (e.detail === 0) step(+b.dataset.d) }
      })
      d.querySelector('.slot-body').onpointerdown = () => { lastSlot = sl.key; renderDetail() }
      box.appendChild(d)
    })
    renderStats(); renderDetail()
  }
  function renderStats() {
    const s = stats(pick.top, pick.core, pick.leg)
    $('stats').innerHTML = STAT_ROWS.map(([n0, k, lo, hi]) => {
      const n = lang === 'en' ? STAT_EN[k] : n0
      const w = Math.max(6, Math.min(100, (s[k] - lo) / (hi - lo) * 100))
      return `<div class="st${w > 62 ? ' hi' : ''}"><span>${n}</span><i><u style="width:${w}%"></u></i></div>`
    }).join('')
    store.set('koma-pick2', JSON.stringify(pick))
    renderSets()
  }
  const ARROW_L = '<svg viewBox="0 0 24 24"><path d="M15 4L7 12l8 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square"/></svg>'
  const ARROW_R = '<svg viewBox="0 0 24 24"><path d="M9 4l8 8-8 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square"/></svg>'
  function sendLoadout() { send(`loadout|${pick.top},${pick.core},${pick.leg},${pick.sp},${pick.dir},${pick.pas - 1}`) }
  let loadoutT = 0
  function sendLoadoutSoon() { clearTimeout(loadoutT); loadoutT = setTimeout(sendLoadout, 140) }
  document.querySelectorAll('#vsPick button').forEach(b => {
    b.classList.toggle('on', +b.dataset.n === nCpu)
    b.onclick = () => {
      nCpu = +b.dataset.n
      document.querySelectorAll('#vsPick button').forEach(x => x.classList.toggle('on', x === b))
      store.set('koma-ncpu', nCpu)
    }
  })
  document.querySelectorAll('#modeSeg button').forEach(b => b.onclick = () => { if (mode === b.dataset.m) return; mode = b.dataset.m; store.set('koma-mode', mode); Snd.play('ui', { vol: 0.4 }); renderLadder() })
  $('btnFight').onclick = () => { if (!KB.ready) return; Snd.init(); Snd.play('ui', { vol: 0.6 }); startMatch() }
  // マウスで視点: 試合中は画面にマウスを固定して、動いた量を Unity へ送る。Esc で解除、画面を押すと戻る
  function lockMouse() { if (!isTouch && !padOn() && canvas.requestPointerLock && document.pointerLockElement !== canvas) { try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}) } catch (e) {} } }
  let lookX = 0, lookY = 0
  // カメラ感度（設定のスライダー 0.5〜2.0・初期 1.0・保存 koma-sens）。マウスの視点とスマホの外なぞりの両方に掛ける
  let camSens = Math.max(0.5, Math.min(2, parseFloat(store.get('koma-sens', '1')) || 1))
  KB.sens = () => camSens
  document.addEventListener('pointerlockchange', () => send('mlock|' + (document.pointerLockElement === canvas ? 1 : 0)))
  document.addEventListener('mousemove', e => { if (document.pointerLockElement === canvas) { lookX += e.movementX * camSens; lookY += e.movementY * camSens } })
  canvas.addEventListener('mousedown', () => { if (KB.screen === 'hud') lockMouse() })
  ;(function lookLoop() { if (lookX || lookY) { send(`look|${lookX},${lookY}`); lookX = lookY = 0 } requestAnimationFrame(lookLoop) })()
  let matchCpu = 2
  let msUsed = null   // いまの試合で付けていたパーツ（熟練度はこれに入る）
  function startMatch() {
    if (document.activeElement) document.activeElement.blur()
    canvas.focus()
    $('sudden').hidden = true
    tagEls.forEach(t => t && t.remove()); tagEls.length = 0; tagParts.length = 0
    show('hud')
    if (isTouch && !tut && store.get('koma-hint', '') !== '1') showHint()
    keysShow()
    send('move|0,0')
    send(practice ? `practice|1,${pracDummy}` : 'practice|0,0')
    NAMES = NAMES0.slice(); curMatch = null
    let cpuN = nCpu
    if (!practice && mode === 'ladder') {
      const t = ladTier(), step = ladStep(t), mt = tierMatch(t, step)
      curMatch = { t, step, c: mt.c, boss: !!mt.boss }; cpuN = mt.c
      send('cpuclear'); send('stage|' + mt.st); send('cpureact|' + mt.r); send('cpuspin|' + mt.s)
      if (mt.boss) { const p = mt.boss.p; send(`cpuset|1,${p.join(',')},${mt.boss.s}`); NAMES[1] = mt.boss.n }
      ladderSent = true
    } else if (ladderSent) { send('cpuclear'); send('stage|-1'); ladderSent = false }
    KB.match = curMatch; matchCpu = cpuN
    { const m = k => 1 + UPG_STEP * upgLv(k); send(`pmod|${m('atk').toFixed(3)},${m('def').toFixed(3)},${m('stam').toFixed(3)},${!practice && prof.dmg ? DMG_DUR : 1}`) }
    msUsed = practice ? null : MS_KEYS.map(k => [k, pick[k]])
    send(`gmod|${(practice ? 1 : msGauge(pick)).toFixed(3)},${msSoul()}`)
    send(`start|${pick.top},${pick.core},${pick.leg},${cpuN},${practice ? pracSp : pick.sp},${pick.dir},${pick.pas - 1}`)
    lockMouse()
  }

  // ---------- 練習場（タイトルの「練習」から。時間なし・的3種・技のチェック） ----------
  const PRAC_ITEMS = [
    { id: 'dash', n: 'ダッシュで当てる', h: '左クリック／右を倒して離す' },
    { id: 'air', n: '空中から当てる', h: '跳んで、空中からダッシュ' },
    { id: 'upper', n: 'かち上げ', h: 'WASD2回押しで傾けて当てる', pc: true },
    { id: 'brace', n: '踏ん張りで耐える', h: 'F／踏ん張りボタンで耐える' },
    { id: 'cling', n: '縁で踏ん張る', h: '縁から出かけると引っかかる' },
    { id: 'sp', n: '必殺を撃つ', h: '右クリック／星ボタン' },
    { id: 'chain', n: 'チェイン・バインド', h: 'チェインを選んで撃つ' },
    { id: 'out', n: '的を場外へ落とす', h: '縁の外へ押し出す' },
  ]
  const PRAC_JA = {}; PRAC_ITEMS.forEach(x => { PRAC_JA[x.id] = { n: x.n, h: x.h } })
  PRAC_ITEMS.splice(0, PRAC_ITEMS.length, ...PRAC_ITEMS.filter(x => !(isTouch && x.pc)))
  let pracDummy = 0, pracSp = 0
  let pracDone = {}
  try { pracDone = JSON.parse(store.get('koma-prac', '{}')) || {} } catch (e) { pracDone = {} }
  function pracRender() {
    const ul = $('prItems'); ul.innerHTML = ''
    for (const it of PRAC_ITEMS) {
      const li = document.createElement('li'); li.dataset.id = it.id; if (pracDone[it.id]) li.className = 'done'
      li.innerHTML = '<i class="ck"></i><div><b></b><small></small></div>'
      li.querySelector('b').textContent = it.n; li.querySelector('small').textContent = padOn() && PRAC_PAD()[it.id] || it.h
      ul.appendChild(li)
    }
    $('prCount').textContent = `${PRAC_ITEMS.filter(x => pracDone[x.id]).length}/${PRAC_ITEMS.length}`
  }
  function pracMark(id) {
    if (!PRAC_ITEMS.some(x => x.id === id) || pracDone[id]) return
    pracDone[id] = 1; store.set('koma-prac', JSON.stringify(pracDone)); pracRender()
    const li = document.querySelector(`#prItems li[data-id="${id}"]`); if (li) { li.classList.add('done'); Snd.play('ui', { vol: 0.5, rate: 1.5 }) }
  }
  function pracEv(m) {
    switch (m.k) {
      case 'phit': if (m.dash) pracMark('dash'); if (m.air) pracMark('air'); if (m.up) pracMark('upper'); break
      case 'bracehit': if (m.i === 0) pracMark('brace'); break
      case 'cling': if (m.i === 0) pracMark('cling'); break
      case 'special': if (m.i === 0) { pracMark('sp'); if ((m.p | 0) === 7) pracMark('chain') } break
      case 'ko': if (m.i === 1 && m.why === 'out') pracMark('out'); break
    }
  }
  const fmt = (v, d) => (+v).toFixed(d)
  function pracHit(m) {
    $('psD').textContent = fmt(m.dd, 1) + '%'; $('psV').textContent = fmt(m.v, 1) + ' m/s'; $('psR').textContent = '…'
    $('psM').textContent = fmt(m.dm, 1) + '%'
    if (m.pw) $('psP').textContent = tl(`刃 -${fmt(m.pw[0], 1)}　円盤 -${fmt(m.pw[1], 1)}　軸 -${fmt(m.pw[2], 1)}`, `Blade -${fmt(m.pw[0], 1)}  Disc -${fmt(m.pw[1], 1)}  Shaft -${fmt(m.pw[2], 1)}`)
  }
  function pracStat(m) { $('psR').textContent = fmt(m.dist, 1) + ' m' }
  function pracSpLabel() { $('prSp').innerHTML = tl('必殺　', 'Special  ') + (RUBY[pracSp] ? rubyHtml(SPECIALS[pracSp], RUBY[pracSp]) : SPECIALS[pracSp]); $('prEvo').innerHTML = tl('極大　', 'Ultimate  ') + rubyHtml(EVO[pracSp].n, EVO[pracSp].r) }
  function pracStart() {
    if (!KB.ready) return
    practice = true; Snd.init(); Snd.play('ui', { vol: 0.6 })
    pracSp = pick.sp; pracSpLabel()
    $('psD').textContent = $('psV').textContent = $('psR').textContent = $('psM').textContent = $('psP').textContent = '-'
    document.querySelectorAll('#prDummy button').forEach(x => x.classList.toggle('on', +x.dataset.d === pracDummy))
    if (isTouch) $('prList').classList.add('shut')
    pracRender(); startMatch()
  }
  function pracExit() {
    practice = false; resTok++
    if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock()
    send('practice|0,0'); send('title'); send('move|0,0'); send('aimoff'); send('brace|0')
    $('onoma').classList.remove('on'); $('banner').classList.remove('on')
    show('title')
  }
  $('btnPractice').onclick = pracStart
  $('prBack').onclick = () => { Snd.play('ui', { vol: 0.5 }); pracExit() }
  $('prReset').onclick = () => { Snd.play('ui', { vol: 0.5 }); send('pracreset'); $('psD').textContent = $('psV').textContent = $('psR').textContent = $('psM').textContent = $('psP').textContent = '-' }
  $('prSp').onclick = () => { pracSp = (pracSp + 1) % SPECIALS.length; pracSpLabel(); send(`setsp|${pracSp},0`); send('gauge|100'); Snd.play('ui', { vol: 0.5 }) }
  $('prEvo').onclick = () => { Snd.play('ui', { vol: 0.5 }); send('gauge|500'); send('evog|1000'); setTimeout(() => send('specialx'), 90) }
  document.querySelectorAll('#prDummy button').forEach(b => b.onclick = () => {
    pracDummy = +b.dataset.d; send(`dummytype|${pracDummy}`); Snd.play('ui', { vol: 0.4 })
    document.querySelectorAll('#prDummy button').forEach(x => x.classList.toggle('on', x === b))
  })
  $('prHead').onclick = () => $('prList').classList.toggle('shut')
  $('prClear').onclick = () => { pracDone = {}; store.set('koma-prac', '{}'); pracRender() }
  // 画面の外へ出てもキー入力が残らないように、練習から戻る時は上で全部止める

  // ---------- 最初の3分（2026-12-09 v=67 Fable の穴1: 試合中の案内が「必殺 右クリック」だけで、何もしないと10秒で場外負け）----------
  // 初めての人だけ、練習場の形で1つずつやらせて次へ。読ませる説明は出さない。終わったらブロンズ級の1戦目へ。設定からやり直せる
  // 保存: koma-tut=1（済み）。前から遊んでいる人（勝ち負けが1つでもある・練習の印がある）は済みとして扱う
  const TUT_STEPS = [
    { id: 'move', ja: ['WASD で動く', 'コマを走らせてみる'], en: ['Move with WASD', 'Get your top rolling'], tja: ['左の丸で動く', '左手で倒した方へ進む'], ten: ['Move with the left stick', 'Tilt it the way you want to go'] },
    { id: 'dash', ja: ['左クリックで的へダッシュ', '止まって押すと近い的へ。動きながらならその向きへ'], en: ['Left click to dash at the target', 'Standing still aims at the nearest target. Moving aims where you go'], tja: ['右を倒して離すとダッシュ', '的の方へ倒して離す。真ん中を軽く押すと近い的へ'], ten: ['Drag right and release to dash', 'Aim at the target and let go. A light tap goes for the nearest'] },
    { id: 'air', pc: true, at: [0, 0], ja: ['Space で跳んで、空中で左クリック', '真ん中の低い所の的へ、上から落ちる'], en: ['Jump with Space, then left click in the air', 'Drop onto the target in the low middle'] },
    { id: 'sp', ja: ['右クリックで必殺', '下のゲージが光ったら撃てる'], en: ['Right click for your special', 'Fire it when the gauge glows'], tja: ['光った星で必殺', '右の星を押す'], ten: ['Tap the glowing star for your special', 'The star on the right'] },
    { id: 'out', at: [20.5, 0], ja: ['的を縁の外へ押し出す', '場外に落ちたら負け。相手も自分も同じ'], en: ['Push the target off the edge', 'Whoever falls out loses. That goes for you too'], tja: ['的を縁の外へ押し出す', '場外に落ちたら負け。相手も自分も同じ'], ten: ['Push the target off the edge', 'Whoever falls out loses. That goes for you too'] },
  ].filter(s => !(isTouch && s.pc))
  const TUT_STUCK = 25000   // この時間できなければ「次へ」を目立たせる（飛ばしてもよい）
  let tut = null   // { i: 段, t0: 段の始まり, x, z: 動いた量を数える前の位置, moved, done }
  let tutWant = false
  const tutDone = () => store.get('koma-tut', '') === '1'
  if (!tutDone() && ((prof.win | 0) + (prof.lose | 0) > 0 || Object.keys(pracDone).length)) store.set('koma-tut', '1')
  const needTut = () => !tutDone()
  KB.tut = () => tut && { i: tut.i, id: tut.done ? 'end' : TUT_STEPS[tut.i].id, n: TUT_STEPS.length }
  function tutStart() {
    if (!KB.ready) { tutWant = true; return }
    tutWant = false
    tut = { i: 0, t0: performance.now(), x: null, z: null, moved: 0, done: false }
    practice = true; pracDummy = 0; pracSp = pick.sp
    Snd.init(); Snd.play('ui', { vol: 0.6 })
    tutRender(); startMatch()
  }
  const TUT_PAD = () => ({
    move: ['左スティックで動く', 'コマを走らせてみる', 'Move with the left stick', 'Get your top rolling'],
    dash: [`${pb('X')} で的へダッシュ`, '止まって押すと近い的へ。動きながらならその向きへ', `${pb('X')} to dash at the target`, 'Standing still aims at the nearest target. Moving aims where you go'],
    air: [`${pb('A')} で跳んで、空中で ${pb('X')}`, '真ん中の低い所の的へ、上から落ちる', `Jump with ${pb('A')}, then ${pb('X')} in the air`, 'Drop onto the target in the low middle'],
    sp: [`${pb('Y')} で必殺`, '下のゲージが光ったら撃てる', `${pb('Y')} for your special`, 'Fire it when the gauge glows'],
    out: ['的を縁の外へ押し出す', '場外に落ちたら負け。相手も自分も同じ', 'Push the target off the edge', 'Whoever falls out loses. That goes for you too'],
  })
  function tutText() {
    const s = TUT_STEPS[tut.i], en = lang === 'en'
    if (padOn()) { const t = TUT_PAD()[s.id]; return en ? t.slice(2) : t.slice(0, 2) }
    return isTouch && s.tja ? (en ? s.ten : s.tja) : (en ? s.en : s.ja)
  }
  function tutSkipLabel(stuck) { $('coSkip').textContent = (stuck ? tl('次へ', 'Next') : tl('飛ばす', 'Skip')) + (padOn() ? `（${pb('BACK')}）` : '') }
  function tutRender() {
    const c = $('coach'); if (!tut) { c.hidden = true; return }
    c.hidden = false; c.classList.remove('ok', 'stuck')
    if (tut.done) {
      // PC はマウスが画面に固定されているので、ボタンを押せるように外す（Enter でも進める）
      if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock()
      c.classList.add('fin')
      $('coDots').innerHTML = ''
      const first = !(prof.lt | 0) && !(prof.ls | 0) && !((prof.win | 0) + (prof.lose | 0))
      $('coMain').textContent = tl('準備できた', 'You are ready')
      $('coSub').textContent = first ? tl('勝ち抜き戦ブロンズ級。最後まで回っていた方が勝ち', 'Ladder, Bronze tier. The last top spinning wins') : ''
      $('coSkip').hidden = true; $('coGo').hidden = false
      $('coGo').textContent = first ? tl('ブロンズ級 1戦目へ', 'Bronze tier, match 1') : tl('ホームへ', 'Home')
      tut.first = first
      return
    }
    c.classList.remove('fin')
    const [a, b] = tutText()
    $('coDots').innerHTML = TUT_STEPS.map((_, i) => `<i class="${i < tut.i ? 'on' : i === tut.i ? 'cur' : ''}"></i>`).join('')
    $('coMain').textContent = a; $('coSub').textContent = b
    $('coSkip').hidden = false; $('coGo').hidden = true
    tutSkipLabel(false)
    // 空中の段は的を真ん中の低い所へ（上から落ちやすい）。押し出す段は縁の近く（低い縁の切れ目の手前）へ。内側から押すと外へ出る
    // 前の段の必殺の当たりが残っている間は待ってから置く
    if (TUT_STEPS[tut.i].at) { const i0 = tut.i; tutPlaceT = performance.now() + 1000; setTimeout(() => { if (tut && tut.i === i0 && !tut.done) tutPlace() }, 1000) }
    if (TUT_STEPS[tut.i].id === 'sp') send('gauge|100')
  }
  let tutPlaceT = 0
  function tutPlace() { const a = TUT_STEPS[tut.i].at; tutPlaceT = performance.now(); send(`tp|${a[0]},6,${a[1]},0,0,0,1`) }
  function tutNext() {
    if (!tut || tut.done) return
    const c = $('coach'); c.classList.add('ok'); Snd.play('ui', { vol: 0.6, rate: 1.5 })
    const i0 = tut.i
    setTimeout(() => {
      if (!tut || tut.i !== i0 || tut.done) return
      tut.i++; tut.t0 = performance.now(); tut.x = null; tut.moved = 0
      if (tut.i >= TUT_STEPS.length) { tut.done = true; store.set('koma-tut', '1'); store.set('koma-hint', '1') }
      tutRender()
    }, 700)
  }
  // 文言だけ差し替える（的を置き直さない）
  function tutRelabel() { if (!tut || tut.done) return; const [a, b] = tutText(); $('coMain').textContent = a; $('coSub').textContent = b; tutSkipLabel($('coach').classList.contains('stuck')) }
  function tutEv(m) {
    if (!tut || tut.done) return
    if (m.k === 'phit') tut.hitT = performance.now()
    const id = TUT_STEPS[tut.i].id
    // ダッシュの勢いが残っている間に当たれば合格（遠い的には、ダッシュの時間が切れてから届く）。
    // 障害物の陰で止まると何度やっても障害物に当たるので、3回続けて外したら、お互いを見通せる所へ置き直す
    if (id === 'dash' && m.k === 'dash' && m.i === 0 && (m.p | 0) === 0) {
      tut.dashAt = performance.now(); tut.miss = (tut.miss | 0) + 1
      if (tut.miss >= 3) { tut.miss = 0; const i0 = tut.i; setTimeout(() => { if (tut && tut.i === i0 && !tut.done && !$('coach').classList.contains('ok')) { send('pracreset'); send('tp|-1,4,0,0,0,0,1') } }, 900) }
    }
    if (id === 'dash' && m.k === 'phit' && (m.dash || performance.now() - (tut.dashAt || -9999) < 1500)) tutNext()
    else if (id === 'air' && m.k === 'phit' && m.air) tutNext()
    else if (id === 'sp' && m.k === 'special' && m.i === 0) tutNext()
    else if (id === 'out' && m.k === 'ko' && m.i === 1 && m.why === 'out') tutNext()
  }
  function tutTick(st) {
    if (!tut || tut.done || st.ph !== 'fight') return
    const s = TUT_STEPS[tut.i], me = st.k.find(k => k.i === 0), du = st.k.find(k => k.i === 1)
    // 練習場はゲージがすぐ3本たまり「極大 長押し」の案内が出る。教える間は1本までにしておく
    if (me && me.g > 0.4) send('gauge|100')
    // すり鉢で勝手に転がった分は数えない。動かす操作（WASD・左の丸）をしてからの移動だけ
    if (s.id === 'move' && me && me.a !== 0 && tut.input) {
      if (tut.x !== null) tut.moved += Math.hypot(me.wx - tut.x, me.wz - tut.z)
      tut.x = me.wx; tut.z = me.wz
      if (tut.moved > 5) tutNext()
    }
    // 的が縁の上で止まった（ダッシュは縁の手前で止まるので押し切れない）ら、外へ傾けて落とす。自分が当てずに流れて来た時（前の段の必殺の残り）は置き直す
    if (s.id === 'out' && du && du.a !== 0) { const r = Math.hypot(du.wx, du.wz); if (r > 22.8) { tut.lip = tut.lip || performance.now(); if (performance.now() - tut.lip > 800) { tut.lip = 0; if (performance.now() - (tut.hitT || 0) > 4000) { tutPlace(); return } send(`tp|${du.wx},${du.h + 0.2},${du.wz},${du.wx / r * 7},5,${du.wz / r * 7},1`) } } else tut.lip = 0 }
    // 的が置いた所から離れた（落ちて出直した・押し返した）ら、少し待って置き直す
    if (s.at && du && du.a !== 0 && performance.now() - tutPlaceT > 3500 && Math.hypot(du.wx - s.at[0], du.wz - s.at[1]) > 5) tutPlace()
    if (performance.now() - tut.t0 > TUT_STUCK && !$('coach').classList.contains('stuck')) { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); $('coach').classList.add('stuck'); tutSkipLabel(true) }
  }
  function tutEnd(go) {
    tut = null; tutRender()
    store.set('koma-tut', '1')
    practice = false; resTok++
    send('practice|0,0'); send('title'); send('move|0,0'); send('aimoff'); send('brace|0')
    $('onoma').classList.remove('on'); $('banner').classList.remove('on')
    if (go) { mode = 'ladder'; store.set('koma-mode', 'ladder'); ladSel = -1; renderLadder(); setTimeout(() => startMatch(), 60) }
    else toHub('home')
  }
  $('coSkip').onclick = () => {
    if (!tut) return
    Snd.play('ui', { vol: 0.5 })
    if ($('coach').classList.contains('stuck')) { tutNext(); return }
    tut.done = true; store.set('koma-tut', '1'); tutRender()
  }
  $('coGo').onclick = () => { Snd.play('ui', { vol: 0.6 }); tutEnd(tut && tut.first) }
  $('btnTut').onclick = () => { if (!KB.ready) return; Snd.play('ui', { vol: 0.6 }); tutStart() }
  KB.tutStart = tutStart
  addEventListener('keydown', e => { if (tut && /^(Key[WASD]|Arrow)/.test(e.code)) tut.input = true }, true)
  $('stickZone').addEventListener('pointerdown', () => { if (tut) tut.input = true })
  addEventListener('keydown', e => { if (tut && tut.done && KB.screen === 'hud' && e.code === 'Enter') { e.preventDefault(); $('coGo').click() } })

  // 慣れてから知らせる技（2026-12-09 v=67）: 最初は 移動・ダッシュ・ジャンプ＋必殺 だけ。階級を突破するたびに1組ずつ「新しい技」として出す
  // koma-tech = 知らせた段（0〜2）。前から遊んでいる人は全部知っている扱い
  const TECH = [
    { pc: [['Shift2回', 'Shift x2', '超加速', 'Super boost'], ['F', 'F', '踏ん張り（回転が減る）', 'Brace (spin drains)'], ['右クリック長押し', 'Hold right click', '極大（ゲージ3本）', 'Ultimate (3 gauge bars)']],
      touch: [['踏ん張り', 'Brace', '押している間 耐える（回転が減る）', 'Hold to resist knockback (spin drains)'], ['星を長押し', 'Hold the star', '極大（ゲージ3本）', 'Ultimate (3 gauge bars)']] },
    { pc: [['WASD2回', 'WASD x2', 'かち上げ', 'Uppercut tilt'], ['C', 'C', '相手に照準', 'Aim at opponent'], ['Shift', 'Shift', '速く走る', 'Run']],
      touch: [['外をなぞる', 'Drag outside the stick', '視点を回す', 'Turn the camera']] },
  ]
  if (store.get('koma-tech', '') === '' && ((prof.win | 0) + (prof.lose | 0) > 0)) store.set('koma-tech', String(TECH.length))
  const techLv = () => Math.max(+store.get('koma-tech', '0') || 0, Math.min(TECH.length, prof.lt | 0))
  function techApply() { document.body.classList.toggle('tech0', techLv() < 1) }
  // 階級を突破した時に呼ぶ。新しく知らせる技の HTML を返す（無ければ空）
  function techReveal() {
    const had = +store.get('koma-tech', '0') || 0, now = Math.min(TECH.length, prof.lt | 0)
    if (now <= had) return ''
    store.set('koma-tech', String(now)); techApply()
    const rows = []
    for (let i = had; i < now; i++) if (padOn()) TECH_PAD()[i].forEach(r => rows.push(`<span><b>${r[0]}</b>${tl(r[1], r[2])}</span>`)); else for (const r of (isTouch ? TECH[i].touch : TECH[i].pc)) rows.push(`<span><b>${tl(r[0], r[1])}</b>${tl(r[2], r[3])}</span>`)
    return rows.length ? keyH(`<div class="rs-tech"><em>${tl('新しい技', 'New moves')}</em>${rows.join('')}</div>`) : ''
  }
  // PC: 最初のうち（ブロンズ級の間）は試合の始めに3つ＋必殺の操作を数秒だけ出す
  let keysT = 0
  function keysShow() {
    const k = $('keys'); clearTimeout(keysT)
    if ((isTouch && !padOn()) || practice || techLv() >= 1) { k.hidden = true; return }
    if (padOn()) k.innerHTML = padHow().slice(0, 5).filter(r => r[2]).map(r => `<span><b>${r[0]}</b>${r[1]}</span>`).join('')
    else
    k.innerHTML = keyH(tl('<span><b>WASD</b>移動</span><span><b>左クリック</b>ダッシュ</span><span><b>Space</b>ジャンプ</span><span><b>右クリック</b>必殺</span>',
      '<span><b>WASD</b>Move</span><span><b>Left click</b>Dash</span><span><b>Space</b>Jump</span><span><b>Right click</b>Special</span>'))
    k.hidden = false; k.classList.remove('fade')
    keysT = setTimeout(() => { k.classList.add('fade'); keysT = setTimeout(() => { k.hidden = true }, 600) }, 11000)
  }
  techApply()
  // パッドの操作一覧 [ボタン, 中身, 最初から出すか]
  const padHow = () => [
    [tl('左スティック', 'Left stick'), tl('移動', 'Move'), 1], [`${pb('X')} / ${pb('RT')}`, tl('ダッシュ', 'Dash'), 1], [pb('A'), tl('ジャンプ', 'Jump'), 1], [pb('Y'), tl('必殺（長押しで極大）', 'Special (hold for ultimate)'), 1],
    [tl('右スティック', 'Right stick'), tl('視点', 'Look')], [pb('B'), tl('踏ん張り（回転が減る）', 'Brace (spin drains)')], [pb('LT'), tl('速く', 'Run')], [pb('LB'), tl('超加速', 'Super boost')], [pb('RB'), tl('かち上げ', 'Uppercut tilt')], [pb('R3'), tl('相手に照準', 'Aim at opponent')], [pb('START'), tl('一時停止', 'Pause')],
    ...(practice && !tut ? [[pb('BACK'), tl('練習の設定', 'Practice options')]] : []),
  ]
  const TECH_PAD = () => [
    [[pb('LB'), '超加速', 'Super boost'], [pb('B'), '踏ん張り（回転が減る）', 'Brace (spin drains)'], [tl(`${pb('Y')} 長押し`, `Hold ${pb('Y')}`), '極大（ゲージ3本）', 'Ultimate (3 gauge bars)']],
    [[pb('RB'), 'かち上げ', 'Uppercut tilt'], [pb('R3'), '相手に照準', 'Aim at opponent'], [pb('LT'), '速く走る', 'Run']],
  ]
  const PRAC_PAD = () => ({
    dash: tl(`${pb('X')} で当てる`, `${pb('X')} into the target`), air: tl(`${pb('A')} で跳んで ${pb('X')}`, `${pb('A')} to jump, then ${pb('X')}`), upper: tl(`${pb('RB')} で傾けて当てる`, `Tilt with ${pb('RB')} and hit`),
    brace: tl(`${pb('B')} で耐える`, `Hold ${pb('B')}`), sp: tl(`${pb('Y')}`, `${pb('Y')}`),
  })
  // pad.js が使う口
  KB.ui = {
    send, tl, go, lockMouse, padHow, sens: () => camSens, page: () => curPg, practice: () => practice, tut: () => !!tut,
    snd: (n, vol) => { Snd.init(); Snd.play(n, { vol }) },
    tutInput: () => { if (tut) tut.input = true },
    toTitle: () => { show('title'); send('title') },
    quitLabel: () => practice && !tut ? tl('タイトルへ', 'Title') : tl('ホームへ', 'Home'),
    // 試合を途中でやめる（勝ち負けは付かない）
    quit: () => {
      if (tut) { tutEnd(false); return }
      if (practice) { pracExit(); return }
      resTok++; document.body.classList.remove('bz', 'bzevo', 'stage-intro')
      send('title'); send('move|0,0'); send('aimoff'); send('brace|0')
      $('onoma').classList.remove('on'); $('banner').classList.remove('on')
      toHub('home')
    },
    // 使う機器が変わった: 出ている文言を作り直す
    relabel: () => { renderSet(); pracRender(); if (tut) tutRelabel(); if (!$('keys').hidden) keysShow() },
  }

  // ---------- HUD ----------
  const tagEls = []
  let rush = 0, hitVoices = []
  const tagParts = []
  let lastSpin = -1, frames = 0, fpsT = performance.now(), fps = 0
  function hud(m) {
    frames++
    const now = performance.now(); if (now - fpsT > 1000) { fps = Math.round(frames * 1000 / (now - fpsT)); frames = 0; fpsT = now; KB.fps = fps }
    if (KB.screen !== 'hud') return
    if (tut) tutTick(m)
    const t = Math.floor(m.tm)
    $('hudTime').textContent = m.ph === 'count' ? '' : `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`
    { const sw = m.sw === 1
      if ($('specBar').hidden === sw) $('specBar').hidden = !sw
      document.body.classList.toggle('spec', sw)
      if (sw && m.spec >= 0) { const nm = m.spec === 0 ? myName() : NAMES[m.spec]; if ($('specName').textContent !== nm) $('specName').textContent = nm } }
    const me = m.k.find(k => k.i === 0)
    if (me) {
      // 2026-11-25 本人「左上に残り回転数みたいなの出すのやめて」: 数字は出さない。回転は名札の細い線とコマの揺れで見せる
      const nd = me.nd || 1, ready = me.g >= nd - 1e-6, evoR = me.ev === 1 && me.a === 1
      document.body.classList.toggle('bz', me.bz === 1 || me.bz === 2); document.body.classList.toggle('bzevo', me.bz === 2)
      $('spChip').classList.toggle('evo', evoR); $('tSpBtn').classList.toggle('evo', evoR); $('spChip').style.setProperty('--ec', me.ec || 0); $('spChip').style.setProperty('--eg', Math.min(1, me.eg || 0)); $('tSpBtn').style.setProperty('--eg', Math.min(1, me.eg || 0))
      { const bars = Math.min(3, Math.floor(me.g * 3 + 1e-6)); if ($('tNd').dataset.b !== String(bars)) { $('tNd').dataset.b = bars; $('tNd').textContent = bars } }
      const full = ready && me.a === 1 && me.ok === 1
      $('spChip').classList.toggle('wait', ready && me.a === 1 && me.ok === 0); $('tSpBtn').classList.toggle('wait', ready && me.a === 1 && me.ok === 0)
      { const nn = Math.round(nd * 100); if ($('spChip').dataset.nd !== String(nn)) { $('spChip').dataset.nd = nn; $('spChip').style.setProperty('--nd', nn + '%') } }
      { const rc = me.rc === 1 && me.a === 1; $('spChip').classList.toggle('rescue', rc); $('tSpBtn').classList.toggle('rescue', rc); const tx = $('spTxt'); const want = rc ? padOn() ? tl('復帰！　', 'Recover!  ') + pb('Y') : tl('復帰！　右クリック', 'Recover!  Right click') : evoR ? padOn() ? tl(`極大技　${pb('Y')} 長押し`, `Ultimate  Hold ${pb('Y')}`) : tl('極大技　右クリック長押し', 'Ultimate  Hold right click') : padOn() ? tl('必殺　', 'Special  ') + pb('Y') : tl('必殺　右クリック', 'Special  Right click'); if (tx && tx.textContent !== want) tx.textContent = want }
      $('spChip').classList.toggle('full', full); $('spFill').style.width = Math.min(100, me.g * 100).toFixed(0) + '%'
      $('tBrace').classList.toggle('on', me.br === 1)
      $('tSpBtn').classList.toggle('full', full)
      { const s = me.g * 3, cur = s >= 3 - 1e-6 ? 1 : s - Math.floor(s + 1e-6); $('tSpBtn').style.setProperty('--g', (Math.max(0, cur) * 100).toFixed(0) + '%') }   // 今たまっている1本の進み
      $('flickArrow').classList.toggle('cd', me.cd > 0)
      KB.me = me
    }
    const W = innerWidth, H = canvas.clientHeight || innerHeight
    m.k.forEach(k => {
      let el = tagEls[k.i]
      if (!el) {
        el = tagEls[k.i] = document.createElement('div')
        el.className = 'tag' + (k.i === 0 ? ' me' : '') + (k.i === 1 && curMatch && curMatch.boss ? ' boss' : '')
        el.style.setProperty('--c', COLORS[k.i])
        { const sp = document.createElement('span'); sp.textContent = k.i === 0 ? myName() : practice ? tl('ダミー', 'Dummy') : NAMES[k.i]; el.appendChild(sp)
          if (k.i === 0 && !practice && msNames()[0]) { const mi = document.createElement('small'); mi.className = 'mei'; mi.textContent = tl('「' + msNames()[0] + '」', '"' + msNames()[0] + '"'); el.appendChild(mi) } }
        { const pb = document.createElement('div'); pb.className = 'pb'; pb.innerHTML = `<i title="${tl('刃', 'Blade')}"></i><i title="${tl('円盤', 'Disc')}"></i><i title="${tl('軸', 'Shaft')}"></i>`; el.appendChild(pb) }
        $('tags').appendChild(el)
      }
      el.classList.toggle('out', k.a === 0)
      if (k.pb) { const pb = el.querySelector('.pb'); if (pb) for (let q = 0; q < 3; q++) { const c = pb.children[q], v = k.pb[q]; c.style.setProperty('--v', Math.max(0, v).toFixed(2)); c.classList.toggle('low', v > 0 && v < 0.3); c.classList.toggle('gone', v <= 0) } }
      el.style.display = k.z > 0 && k.h > -6 ? '' : 'none'
      el.style.transform = `translate(${(k.x * W).toFixed(0)}px,${((1 - k.y) * H).toFixed(0)}px) translate(-50%,-100%)`
    })
  }

  // ---------- 演出 ----------
  function koLog(m) {
    if (isTouch || practice) return
    let box = document.getElementById('koLog'); if (!box) { box = document.createElement('div'); box.id = 'koLog'; document.body.appendChild(box) }
    const nm = practice ? tl('ダミー', 'Dummy') : NAMES[m.i] || ''
    const why = koWhy(m.why), down = koWhy('')
    const row = document.createElement('div'); row.textContent = `${nm}　${why === down ? down : tl(`ダウン（${why}）`, `${down} (${why})`)}`
    box.appendChild(row); while (box.children.length > 4) box.removeChild(box.firstChild)
    setTimeout(() => row.remove(), 4000)
  }
  const koWhy = why => why === 'out' ? tl('場外', 'Out') : why === 'pit' ? tl('落下', 'Fell') : why === 'shaft' ? tl('軸折れ', 'Shaft broke') : tl('ダウン', 'Down')
  const SVGNS = 'http://www.w3.org/2000/svg'
  function lines(x, y, power) {
    const svg = $('lines')
    svg.innerHTML = ''
    const n = isTouch ? 44 : 70
    const cx = (x - 0.5) * 60, cy = (0.5 - y) * 40
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2
      const r0 = 18 + Math.random() * 14 * (1.2 - power * 0.4)
      const w = 0.25 + Math.random() * 0.9
      const p = document.createElementNS(SVGNS, 'path')
      const x0 = cx + Math.cos(a) * r0, y0 = cy + Math.sin(a) * r0
      const x1 = cx + Math.cos(a - w * 0.02) * 120, y1 = cy + Math.sin(a - w * 0.02) * 120
      const x2 = cx + Math.cos(a + w * 0.02) * 120, y2 = cy + Math.sin(a + w * 0.02) * 120
      p.setAttribute('d', `M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}Z`)
      p.setAttribute('fill', i % 5 === 0 ? 'rgba(255,240,200,.9)' : 'rgba(255,255,255,.85)')
      svg.appendChild(p)
    }
    svg.classList.remove('on'); void svg.getBoundingClientRect(); svg.classList.add('on')
  }
  function flash() { const f = $('flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on') }
  function onoma(text, x, y) {
    const o = $('onoma'); o.textContent = text
    o.style.left = Math.min(80, Math.max(20, x * 100)) + '%'
    o.style.top = Math.min(80, Math.max(20, (1 - y) * 100 - 8)) + '%'
    o.classList.remove('on'); void o.offsetWidth; o.classList.add('on')
  }
  function angTag(text, x, y, cls) {
    const o = $('angTag'); o.textContent = text
    o.style.left = Math.min(82, Math.max(18, x * 100)) + '%'
    o.style.top = Math.min(82, Math.max(16, (1 - y) * 100 + 9)) + '%'
    o.className = cls; void o.offsetWidth; o.classList.add('on')
  }
  // 技ごとの色（メテオ=橙 / テンペスト=水色 / ファントム=紫 / イージス=金 / アンカー=赤紫 / スパイラル=赤 / アロー=氷の白 / チェイン=黄緑）
  const SP_RGB = ['255,110,40', '60,190,240', '170,90,240', '240,180,50', '230,70,190', '255,40,64', '180,238,255', '150,255,76', '110,240,255', '185,130,255', '215,20,36']
  // 2026-11-26 本人「他の人が使ってる必殺技の名前は出さなくていい」: 名前の帯は自分の技だけ
  function banner(kind) {
    const b = $('banner')
    if (RUBY[kind | 0]) b.querySelector('span').innerHTML = rubyHtml(SPECIALS[kind | 0], RUBY[kind | 0]); else b.querySelector('span').textContent = SPECIALS[kind | 0] || SPECIALS[0]
    b.style.setProperty('--bc', SP_RGB[kind | 0] || SP_RGB[0])
    b.classList.remove('on'); void b.offsetWidth; b.classList.add('on')
  }
  let evoAt = 0   // 極大技の直前の通知（直後の通常の special 演出を省く）
  function evoBanner(kind) {
    const b = $('banner'), ev = EVO[kind | 0] || EVO[0]
    b.querySelector('span').innerHTML = rubyHtml(ev.n, ev.r)
    b.style.setProperty('--bc', SP_RGB[kind | 0] || SP_RGB[0]); b.classList.add('evo')
    b.classList.remove('on'); void b.offsetWidth; b.classList.add('on')
    const g = $('evoGlow'); g.classList.remove('on'); void g.offsetWidth; g.classList.add('on')
    setTimeout(() => b.classList.remove('evo'), 1700)
  }
  function pasTag(i) {
    const t = $('pasTag'); t.textContent = slotOf('pas').parts[i + 1].n; t.style.setProperty('--pc', PAS_HEX[i])
    t.classList.remove('on'); void t.offsetWidth; t.classList.add('on')
  }
  function tint2(rgb, power) {
    const t = $('tint'); t.style.setProperty('--tc', `rgba(${rgb},${(0.85 * power).toFixed(2)})`)
    t.classList.remove('on'); void t.offsetWidth; t.classList.add('on')
  }
  function tint(kind, power) {
    const t = $('tint'); t.style.setProperty('--tc', `rgba(${SP_RGB[kind | 0] || SP_RGB[0]},${(0.85 * power).toFixed(2)})`)
    t.classList.remove('on'); void t.offsetWidth; t.classList.add('on')
  }
  function ring(x, y) {
    const r = $('ring'); r.style.left = Math.min(90, Math.max(10, x * 100)) + '%'; r.style.top = Math.min(85, Math.max(15, (1 - y) * 100)) + '%'
    r.classList.remove('on'); void r.offsetWidth; r.classList.add('on')
  }
  function shakeScreen() { const b = document.body; b.classList.remove('shk'); void b.offsetWidth; b.classList.add('shk'); setTimeout(() => b.classList.remove('shk'), 360) }
  function countdown(text, go) {
    const c = $('count'); c.textContent = text
    c.className = 'count' + (go ? ' go' : ''); void c.offsetWidth; c.classList.add('pop')
  }

  // ---------- 結果 ----------
  let resTok = 0
  function result(m) {
    if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock()
    Snd.hush(0.25)   // BGM は止めない（タイトル・試合・結果とつながって鳴り続ける）
   // 鳴っている効果音を消してから結果の音
    Snd.play(m.win ? 'win' : 'lose', { vol: 0.9 })
    const big = $('rsBig')
    big.textContent = m.win ? tl('勝ち', 'Victory') : tl('負け', 'Defeat')
    big.className = 'rs-big ' + (m.win ? 'win' : 'lose')
    $('rsWhy').textContent = m.win ? tl('最後まで回り切った', 'Last one spinning') : m.why === 'out' ? tl('場外に落ちた', 'Fell out of the arena') : m.why === 'pit' ? tl('穴に落ちた', 'Fell into the pit') : m.why === 'shaft' ? tl('軸が折れた', 'Shaft broke') : tl('回転が尽きた', 'Ran out of spin')
    $('rsLine').textContent = tl(`${m.rank ? m.rank + '位／' + m.of + '人　' : ''}${Math.floor(m.time)}秒　削った回転 ${Math.round(m.dealt)}　上からの一撃 ${m.aerial}回　必殺 ${m.specials}回`,
      [m.rank ? 'Rank ' + m.rank + '/' + m.of : '', Math.floor(m.time) + 's', 'Spin dealt ' + Math.round(m.dealt), 'Hits from above ' + m.aerial, 'Specials ' + m.specials].filter(Boolean).join(' · '))
    $('onoma').classList.remove('on'); $('banner').classList.remove('on')
    // 経験値: 勝てば多い。相手が多いほど・上から当てた回数・必殺の回数で少し増える
    let gain = (m.win ? 70 + 30 * matchCpu : 25 + 10 * matchCpu) + Math.min(40, m.aerial * 8) + Math.min(30, m.specials * 10)
    const before = prof.xp, lv0 = levelOf(before)
    if (m.win) { prof.win++; const st = KB.stage | 0; prof.stw = prof.stw || []; if (!prof.stw.includes(st)) prof.stw.push(st) } else prof.lose++
    // 勝ち抜き戦: 勝てば次の試合へ。3戦目（ボス）に勝てば階級を突破してボーナス
    const cm = curMatch; let ldrMsg = ''
    if (cm) {
      const T = TIERS[cm.t]
      if (m.win) {
        const next = cm.step + 1
        if (next >= 3) {
          gain += 120 + 60 * cm.t
          if (cm.t === (prof.lt | 0)) { prof.lt = cm.t + 1; prof.ls = 0; ladSel = -1 } else { prof.rs = prof.rs || {}; prof.rs[cm.t] = 0 }
          ldrMsg = `<b>${tl(`${T.n}級 突破`, `${tierName(T)} cleared`)}</b>${cm.t + 1 < TIERS.length ? tl(`次は ${TIERS[cm.t + 1].n}級`, `Next: ${tierName(TIERS[cm.t + 1])}`) : tl('勝ち抜き戦を制覇した', 'You cleared the whole Ladder')}` + techReveal()
        } else {
          if (cm.t === (prof.lt | 0)) prof.ls = next; else { prof.rs = prof.rs || {}; prof.rs[cm.t] = next }
          ldrMsg = `<b>${tl(`${T.n}級　${cm.step + 1}/3 勝ち抜き`, `${tierName(T)}  ${cm.step + 1}/3 won`)}</b>${next === 2 ? tl(`次はボス ${T.boss.n}`, `Next: boss ${T.boss.n}`) : tl('次は2戦目', 'Next: match 2')}`
        }
      } else ldrMsg = `<b>${tierName(T)}  ${cm.step + 1}/3</b>${tl(`${cm.boss ? `ボス ${T.boss.n}` : `${cm.step + 1}戦目`}からやり直し`, `Restart from ${cm.boss ? `the boss ${T.boss.n}` : `match ${cm.step + 1}`}`)}`
    }
    prof.xp += gain
    // 熟練度: この試合で付けていたパーツに秒・勝ち・倒した数を足す。段が上がった物は結果に出す
    const msUp = []
    if (msUsed) {
      prof.ms = prof.ms || {}
      for (const [k, i] of msUsed) {
        if (k === 'pas' && !i) continue   // 「なし」は育たない
        const id = k + ':' + i, e = prof.ms[id] || (prof.ms[id] = { t: 0, w: 0, k: 0 }), p0 = msPt(e), l0 = msLv(p0)
        e.t += Math.max(0, Math.min(600, Math.floor(m.time) || 0)); if (m.win) e.w++; e.k += Math.max(0, Math.min(20, m.kos | 0))
        const p1 = msPt(e), l1 = msLv(p1)
        msUp.push({ k, i, p0, p1, l0, l1 })
      }
      msUsed = null
    }
    // コイン: 勝つと多い・相手が多いほど・自分で倒した数・勝ち抜き戦は5割増し・階級突破のボーナス
    let coin = (m.win ? 40 + 20 * matchCpu : 15 + 5 * matchCpu) + 10 * (m.kos | 0)
    if (cm) coin = Math.round(coin * 1.5) + (m.win && cm.step >= 2 ? 100 + 50 * cm.t : 0)
    prof.coin = (prof.coin | 0) + coin; m.coin = coin
    const wasDmg = !!prof.dmg
    // 2026-12-09 v=67: ブロンズ級ではパーツは傷まない（最初の負けで修理40に対し30コインしか出ず、次が耐久7割で詰んでいた）
    const canDmg = cm ? cm.t >= 1 : (prof.lt | 0) >= 1
    if (!m.win && canDmg) prof.dmg = true
    // 挑戦: 新しく満たした物を記録（初めての1つは名札にも付ける）
    prof.ach = prof.ach || {}
    { const x = xp(); x.air += Math.max(0, m.aerial | 0); x.ko += Math.max(0, m.kos | 0); if (m.win && m.specials > 0 && !x.spw.includes(pick.sp)) x.spw.push(pick.sp) }
    const newAch = ACH.filter(a => !prof.ach[a.id] && a.ok(m, matchCpu))
    for (const a of newAch) prof.ach[a.id] = Date.now()
    if (newAch.length && !prof.title) prof.title = newAch[0].tj
    saveProf()
    { const ups = msUp.filter(u => u.l1 > u.l0 && u.l0 >= 1), box = $('rsMs')
      box.hidden = !ups.length
      box.innerHTML = ups.map(u => { const pa = slotOf(u.k).parts[u.i], f = u.l1 >= 5 ? 100 : Math.round((u.p1 - MS_T[u.l1 - 1]) / (MS_T[u.l1] - MS_T[u.l1 - 1]) * 100)
        return `<div class="ms-row"><span class="ms-n"><small>${tl('熟練', 'Mastery')}</small>${pa.n}</span><i class="ms-bar"><u style="width:${f}%"></u></i><b class="ms-l l${u.l1}">${MS_ROMAN[u.l0]} → ${MS_ROMAN[u.l1]}</b></div>${u.l1 >= 5 ? `<div class="ms-mei">${tl('最大。装備ページで銘を刻める', 'Max. Engrave a name on the Gear page')}</div>` : ''}` }).join('') }
    $('rsLdr').hidden = !ldrMsg; $('rsLdr').innerHTML = ldrMsg
    $('rsAch').hidden = !newAch.length
    $('rsAch').innerHTML = newAch.length ? `<b>${tl('挑戦達成', 'Challenge complete')}</b>${newAch.slice(0, 3).map(a => tl(`称号「${a.t}」　${a.d}`, `Title "${a.t}"  ${a.d}`)).join('<br>')}${newAch.length > 3 ? tl(`<br>ほか${newAch.length - 3}個`, `<br>+${newAch.length - 3} more`) : ''}` : ''
    $('btnAgain').textContent = cm ? (m.win ? (cm.step >= 2 ? (cm.t + 1 < TIERS.length ? tl('次の階級へ', 'Next tier') : tl('もう一回', 'Again')) : tl('次の試合へ', 'Next match')) : tl('再挑戦', 'Retry')) : tl('もう一回', 'Again')
    const lv1 = levelOf(prof.xp)
    m.gain = gain; m.lvBefore = lv0; m.lvAfter = lv1
    // 2026-12-09 Codex: レベルアップの枠を後から出すとボタンが下へずれる。中身と場所は先に入れて、見せるのだけ後にする
    { const up = $('rsUp'), names = []
      for (let l = lv0 + 1; l <= lv1; l++) for (const u of UNLOCKS[l]) names.push(unlockName(u))
      up.innerHTML = lv1 > lv0 ? `<b>LEVEL UP　Lv${lv0} → Lv${lv1}</b>${tl('解放: ', 'Unlocked: ')}${names.join(SEP())}` : ''
      up.hidden = lv1 <= lv0; up.classList.add('wait') }
    $('rsLv').textContent = lv0; $('rsName').textContent = myName() + (msNames()[0] ? tl(`　「${msNames()[0]}」`, `  "${msNames()[0]}"`) : '')
    $('rsGain').textContent = tl(`+${gain} EXP　+${m.coin} コイン`, `+${gain} EXP  +${m.coin} coins`)
    $('rsDmg').hidden = !prof.dmg
    $('rsDmg').innerHTML = `<span>${tl(`${m.win || !canDmg ? 'パーツが傷んだまま' : 'パーツが傷んだ'}　次の試合は耐久7割から`, `${m.win || !canDmg ? 'Parts still damaged' : 'Parts damaged'}. Next match starts at 70% durability`)}</span><button id="rsFix" class="btn-sub">${tl('修理', 'Repair')} ${COIN_SVG}${REPAIR}</button>`
    $('rsFix').disabled = (prof.coin | 0) < REPAIR
    $('rsFix').onclick = () => { if (repair()) { $('rsDmg').hidden = true } }
    const bar = $('rsXp'), box = bar.parentNode
    box.classList.remove('anim'); bar.style.width = Math.round(fracOf(before) * 100) + '%'
    show('result')
    KB.result = m
    const tok = ++resTok, W = ms => new Promise(r => setTimeout(r, ms))
    ;(async () => {
      await W(700); if (tok !== resTok) return
      box.classList.add('anim')
      let lv = lv0
      while (lv < lv1) {
        bar.style.width = '100%'; await W(750); if (tok !== resTok) return
        lv++; box.classList.remove('anim'); bar.style.width = '0%'; $('rsLv').textContent = lv; void bar.offsetWidth; box.classList.add('anim')
        Snd.play('spring', { vol: 0.8, rate: 1.2 }); Snd.play('win', { vol: 0.5, rate: 1.3 })
      }
      bar.style.width = Math.round(fracOf(prof.xp) * 100) + '%'
      if (lv1 > lv0) {
        await W(450); if (tok !== resTok) return
        $('rsUp').classList.remove('wait')
      }
      renderHeader()
    })()
  }
  $('btnAgain').onclick = () => { Snd.play('ui', { vol: 0.6 }); resTok++; fixPick(); startMatch() }
  $('btnParts').onclick = () => { Snd.play('ui', { vol: 0.4 }); resTok++; toHub('gear') }
  $('btnHome').onclick = () => { Snd.play('ui', { vol: 0.4 }); resTok++; toHub('home') }

  // 観戦: 入力は「誰を見るか」だけ（Unity へ spec 系の命令を送る）。左右キー・ボタン・画面のクリックで切り替え、結果へで抜ける
  $('specPrev').onclick = () => { Snd.play('ui', { vol: 0.3 }); send('specnext|-1') }
  $('specNext').onclick = () => { Snd.play('ui', { vol: 0.3 }); send('specnext|1') }
  $('specExit').onclick = () => { Snd.play('ui', { vol: 0.4 }); send('specexit') }
  addEventListener('keydown', e => { if (KB.state && KB.state.sw === 1) { if (e.code === 'ArrowLeft') { send('specnext|-1'); e.preventDefault() } else if (e.code === 'ArrowRight') { send('specnext|1'); e.preventDefault() } } })
  canvas.addEventListener('pointerdown', e => { if (KB.state && KB.state.sw === 1 && !isTouch && e.button === 0) send('specnext|1') })
  // ---------- BGM（2026-11-28 本人「コマのゲームは最初から BGM 流しといて」） ----------
  // ブラウザは最初の操作まで音を出せないので、最初の操作（タップ・クリック・キー・読み込み中でも）の1回で鳴らし始める。
  // 同じ曲が鳴っていれば二重に始めない。ミュートは Snd.setMute（保存済みの設定）で守る。試合・結果をまたいでも止めない
  const BGM_URL = 'TemplateData/snd/gyro_ragnarok_bgm.mp3'
  function ensureBgm() { const l = Snd.loops.bgm; if (l && l.url === BGM_URL) return; Snd.loop('bgm', BGM_URL, 0.55) }
  { const first = () => { for (const t of ['pointerdown', 'keydown', 'touchstart', 'mousedown']) document.removeEventListener(t, first, true); Snd.init(); ensureBgm() }
    for (const t of ['pointerdown', 'keydown', 'touchstart', 'mousedown']) document.addEventListener(t, first, true) }
  // ---------- 音 ----------
  const S = n => 'TemplateData/snd/' + n + '.mp3'
  Snd.sfxGain = 1   // 2026-11-26 本人「効果音じゃなくて BGM を上げて」: 効果音は元の1.0倍。BGM は 0.3→0.55。出口のコンプレッサーは BGM+効果音の合算が割れないよう残す
  Snd.def({
    hit: [S('75-cc0-breaking-falling-hit-sfx_sfx_breaking_and_falling_bfh1_metal_hit_01'), S('75-cc0-breaking-falling-hit-sfx_sfx_breaking_and_falling_bfh1_metal_hit_02'), S('75-cc0-breaking-falling-hit-sfx_sfx_breaking_and_falling_bfh1_metal_hit_03'), S('75-cc0-breaking-falling-hit-sfx_sfx_breaking_and_falling_bfh1_metal_hit_04'), S('100-cc0-sfx-2_sfx_100_v2_sfx100v2_metal_hit_01')],
    clang: [S('100-cc0-sfx_100-CC0-SFX_0_metal_04'), S('100-cc0-sfx_100-CC0-SFX_0_metal_12')],
    boom: [S('75-cc0-breaking-falling-hit-sfx_sfx_breaking_and_falling_bfh1_hit_01')],
    down: [S('75-cc0-breaking-falling-hit-sfx_sfx_breaking_and_falling_bfh1_metal_falling_01'), S('75-cc0-breaking-falling-hit-sfx_sfx_breaking_and_falling_bfh1_metal_falling_02')],
    swish: [S('swishes-sound-pack_swishes_swishes_swish-7'), S('swishes-sound-pack_swishes_swishes_swish-9'), S('swishes-sound-pack_swishes_swishes_swish-3')],
    spring: [S('100-cc0-sfx_100-CC0-SFX_0_spring_03'), S('100-cc0-sfx_100-CC0-SFX_0_spring_05')],
    // 2026-11-27 本人「試合が終わっても風っぽい音がしばらく聞こえる」: 元の素材は「ヒュッ」が約1秒おきに5回入った5.2秒の音だった。最初の1回（0.85秒）だけを切り出した版を使う
    whoosh: [S('air-whoosh_whoosh2_short')],
    creak: [S('kenney-rpg_creak1'), S('kenney-rpg_creak3')],
    tick: [S('85-short-music-jingles_jingleSounds_Kenney_OGG_jingles_HIT_jingles_HIT03')],
    go: [S('85-short-music-jingles_jingleSounds_Kenney_OGG_jingles_STEEL_jingles_STEEL04')],
    win: [S('85-short-music-jingles_jingleSounds_Kenney_OGG_jingles_STEEL_jingles_STEEL00')],
    lose: [S('85-short-music-jingles_jingleSounds_Kenney_OGG_jingles_STEEL_jingles_STEEL09')],
    ui: [S('100-cc0-sfx-2_sfx_100_v2_sfx100v2_metal_hit_01')],
    // 2026-11-28 コマ同士の衝突: 軽い「チン」と強い「カキィン」（高い金属の録音）
    tink: [S('100-cc0-sfx-2_sfx_100_v2_sfx100v2_metal_hit_02'), S('100-cc0-sfx-2_sfx_100_v2_sfx100v2_metal_06'), S('100-cc0-sfx-2_sfx_100_v2_sfx100v2_metal_03')],
    kakiin: [S('100-cc0-sfx-2_sfx_100_v2_sfx100v2_metal_01'), S('100-cc0-sfx-2_sfx_100_v2_sfx100v2_metal_04'), S('100-cc0-sfx-2_sfx_100_v2_sfx100v2_metal_03')],
    // 2026-11-28 氷（ガラス）・鎖（金属）・ひび割れ（岩）の録音素材
    ice: [S('75-cc0-breaking-falling-hit-sfx_sfx_breaking_and_falling_bfh1_glass_hit_01'), S('75-cc0-breaking-falling-hit-sfx_sfx_breaking_and_falling_bfh1_glass_hit_02'), S('100-cc0-sfx-2_sfx_100_v2_sfx100v2_glass_01')],
    shatter: [S('75-cc0-breaking-falling-hit-sfx_sfx_breaking_and_falling_bfh1_glass_breaking_05'), S('75-cc0-breaking-falling-hit-sfx_sfx_breaking_and_falling_bfh1_glass_breaking_02')],
    chain: [S('100-cc0-sfx_100-CC0-SFX_0_metal_05'), S('100-cc0-sfx_100-CC0-SFX_0_metal_07'), S('100-cc0-sfx_100-CC0-SFX_0_metal_09'), S('50-rpg-sound-effects_RPGsounds_Kenney_OGG_metalLatch')],
    crack: [S('75-cc0-breaking-falling-hit-sfx_sfx_breaking_and_falling_bfh1_rock_hit_01'), S('75-cc0-breaking-falling-hit-sfx_sfx_breaking_and_falling_bfh1_rock_falling_04'), S('75-cc0-breaking-falling-hit-sfx_sfx_breaking_and_falling_bfh1_rock_breaking_03')],
    crumble: [S('75-cc0-breaking-falling-hit-sfx_sfx_breaking_and_falling_bfh1_rock_breaking_01'), S('75-cc0-breaking-falling-hit-sfx_sfx_breaking_and_falling_bfh1_rock_falling_01')],
  })
  // 2026-12-09 本人「設定でBGMと効果音に分けてオンオフ」。右上のボタンは両方まとめて切る・戻す。古い koma-mute=1 は両方オフとして読む
  const oldMute = store.get('koma-mute', '0') === '1'
  let bgmOn = store.get('koma-bgm', oldMute ? '0' : '1') === '1', sfxOn = store.get('koma-se', oldMute ? '0' : '1') === '1'
  let muted = !bgmOn && !sfxOn
  function setSens(v) { camSens = Math.max(0.5, Math.min(2, Math.round(v * 10) / 10)); store.set('koma-sens', String(camSens)); $('sensV').textContent = camSens.toFixed(1) + tl('倍', 'x'); $('sensIn').value = camSens }
  $('sensIn').oninput = e => setSens(+e.target.value)
  setSens(camSens)
  function applyMute() { muted = !bgmOn && !sfxOn; Snd.setParts(bgmOn, sfxOn); Snd.setMute(muted); store.set('koma-bgm', bgmOn ? '1' : '0'); store.set('koma-se', sfxOn ? '1' : '0'); store.set('koma-mute', muted ? '1' : '0'); $('btnBgm').textContent = bgmOn ? tl('オン', 'On') : tl('オフ', 'Off'); $('btnSe').textContent = sfxOn ? tl('オン', 'On') : tl('オフ', 'Off'); $('muteX').hidden = !muted; $('muteWave').style.display = muted ? 'none' : '' }
  // 音量（2026-12-10 Steam 版の設定。ブラウザ版も同じ）
  const volOf = k => { const v = parseFloat(store.get(k, '1')); return v >= 0 && v <= 1 ? v : 1 }
  Snd.vBgm = volOf('koma-vbgm'); Snd.vSfx = volOf('koma-vsfx')
  for (const [id, key, f] of [['volBgm', 'koma-vbgm', 'vBgm'], ['volSe', 'koma-vsfx', 'vSfx']]) {
    const el = $(id); el.value = Snd[f]
    el.oninput = () => { Snd[f] = +el.value; store.set(key, String(Snd[f])); if (f === 'vBgm' ? !bgmOn : !sfxOn) { if (f === 'vBgm') bgmOn = true; else sfxOn = true } Snd.init(); applyMute(); if (f === 'vSfx') Snd.play('tink', { vol: 0.5 }) }
  }
  applyMute()
  $('btnMute').onclick = () => { const on = muted; bgmOn = on; sfxOn = on; Snd.init(); applyMute() }
  $('btnBgm').onclick = () => { bgmOn = !bgmOn; Snd.init(); applyMute() }
  $('btnSe').onclick = () => { sfxOn = !sfxOn; Snd.init(); applyMute() }
  // 名前: 全角8文字まで。NGは保存せず「その名前は使えません」（言葉は出さない）
  function saveName() {
    const v = cleanName($('nameIn').value); const msg = $('nameMsg')
    if (v && window.NG && NG.bad(v)) { msg.textContent = tl('その名前は使えません', 'That name cannot be used'); msg.className = 'nm bad'; return false }
    prof.name = v; saveProf(); $('nameIn').value = v
    msg.textContent = v ? tl('保存しました', 'Saved') : tl('「あなた」のままです', 'Stays "You"'); msg.className = 'nm ok'
    renderHeader(); return true
  }
  $('btnName').onclick = () => { Snd.play('ui', { vol: 0.4 }); saveName() }
  $('nameIn').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); saveName(); $('nameIn').blur() } })
  $('nameIn').addEventListener('input', () => { const c = cleanName($('nameIn').value); if (c !== $('nameIn').value.trim()) $('nameIn').value = c; $('nameMsg').textContent = '' })
  document.querySelector('.pl-name').onclick = () => { go('set'); setTimeout(() => $('nameIn').focus(), 50) }
  let wipeT = 0
  $('btnWipe').onclick = () => {
    const b = $('btnWipe')
    if (!wipeT) { b.textContent = tl('もう一度押すと消えます', 'Press again to erase'); wipeT = setTimeout(() => { wipeT = 0; b.textContent = tl('レベルと戦績を消す', 'Erase level and record') }, 3500); return }
    clearTimeout(wipeT); wipeT = 0; b.textContent = tl('レベルと戦績を消す', 'Erase level and record')
    prof.xp = 0; prof.win = 0; prof.lose = 0; prof.seen = 1; Object.assign(prof, { lt: 0, ls: 0, rs: {}, ach: {}, stw: [], title: '', achSeen: 0, coin: 0, up: {}, dmg: false, x: {} }); ladSel = -1; saveProf(); fixPick(); renderEverything()
  }
  function renderEverything() { renderHome(); renderGrow(); renderSet(); renderRec(); renderHeader(); if (curPg === 'gear') buildSlots(); sendLoadout() }

  // ---------- スマホの操作 ----------
  // 2026-11-26 本人「右スティックも固定して、カメラのスワイプできるように」: 左右とも場所を固定。左で動く。右は倒して離すとその向きへダッシュ（空中なら急降下）、タップだけなら近くの相手へ。
  // スティックの外をなぞると視点が回る。星のボタンで必殺
  const stick = $('stick'), knob = stick.querySelector('i')
  const arrow = $('flickArrow'), faLine = $('faLine'), faDot = $('faDot'), faOrigin = $('faOrigin')
  let sid = null, sx = 0, sy = 0
  let cid = null, cx = 0, cy = 0, tx0 = 0, ty0 = 0
  let fid = null, fx = 0, fy = 0, fdx = 0, fdy = 0, fmax = 0, lastFlick = null, aiming = false
  // 通知・タブ切替・ツールバーで指の離しが届かなかった時も、入力を残さない
  const dropTouch = () => resetTouch()
  addEventListener('blur', dropTouch); addEventListener('pagehide', dropTouch)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') dropTouch() })
  const STICK_R = 50, FLICK_MIN = 22, FLICK_MAX = 70
  function idleStick() {
    const z = $('stickZone').getBoundingClientRect()
    stick.style.transform = `translate(${z.left + z.width / 2}px,${z.top + z.height / 2}px)`
    { const f = $('flickZone').getBoundingClientRect(); fx = f.left + f.width / 2; fy = f.top + f.height / 2; if (fid === null) { fdx = fdy = 0; drawArrow() } }
    stick.className = 'idle'; knob.style.transform = ''
  }
  function resetTouch() {
    if (sid !== null) send('move|0,0')
    if (fid !== null) send('aimoff')
    sid = null; fid = null; cid = null; arrow.classList.remove('on'); if (!$('touch').hidden) idleStick()
  }
  const zs = $('stickZone'), zf = $('flickZone')
  zs.addEventListener('pointerdown', e => {
    e.preventDefault(); Snd.init(); hintSeen()   // 前の指の離しが届いていなくても、新しい指で上書きする
    sid = e.pointerId; { const z = zs.getBoundingClientRect(); sx = z.left + z.width / 2; sy = z.top + z.height / 2 }
    stick.className = 'on'; moveStick(e)
    try { zs.setPointerCapture(e.pointerId) } catch (err) {}
  })
  const moveStick = e => {
    if (e.pointerId !== sid) return
    let dx = e.clientX - sx, dy = e.clientY - sy
    const len = Math.hypot(dx, dy)
    if (len > STICK_R) { dx = dx / len * STICK_R; dy = dy / len * STICK_R }
    knob.style.transform = `translate(${dx}px,${dy}px)`
    send(`move|${(dx / STICK_R).toFixed(2)},${(-dy / STICK_R).toFixed(2)}`)
  }
  zs.addEventListener('pointermove', moveStick)
  const endStick = e => { if (e.pointerId !== sid) return; sid = null; send('move|0,0'); idleStick() }
  zs.addEventListener('pointerup', endStick); zs.addEventListener('pointercancel', endStick)

  function drawArrow() {
    const len = Math.hypot(fdx, fdy)
    const k = len > FLICK_MAX ? FLICK_MAX / len : 1
    const ex = fx + fdx * k, ey = fy + fdy * k
    faOrigin.setAttribute('cx', fx); faOrigin.setAttribute('cy', fy)
    faLine.setAttribute('x1', fx); faLine.setAttribute('y1', fy); faLine.setAttribute('x2', ex); faLine.setAttribute('y2', ey)
    faDot.setAttribute('cx', ex); faDot.setAttribute('cy', ey)
    arrow.classList.toggle('weak', len < FLICK_MIN)
  }
  zf.addEventListener('pointerdown', e => {
    e.preventDefault(); Snd.init(); hintSeen()
    fid = e.pointerId; { const z = zf.getBoundingClientRect(); fx = z.left + z.width / 2; fy = z.top + z.height / 2 } fdx = e.clientX - fx; fdy = e.clientY - fy; if (Math.hypot(fdx, fdy) < 34) fdx = fdy = 0
    else { const l = Math.hypot(fdx, fdy); send(`aimdir|${(fdx / l).toFixed(3)},${(-fdy / l).toFixed(3)}`); aiming = true }   // 端を押したら、その向きの矢印をすぐ出す
    fmax = 0
    tx0 = e.clientX; ty0 = e.clientY
    drawArrow(); arrow.classList.add('on')
    try { zf.setPointerCapture(e.pointerId) } catch (err) {}
  })
  zf.addEventListener('pointermove', e => {
    if (e.pointerId !== fid) return
    fdx = e.clientX - fx; fdy = e.clientY - fy
    drawArrow()
    const len = Math.hypot(fdx, fdy); fmax = Math.max(fmax, Math.hypot(e.clientX - tx0, e.clientY - ty0))
    if (len >= FLICK_MIN) { send(`aimdir|${(fdx / len).toFixed(3)},${(-fdy / len).toFixed(3)}`); aiming = true }
    else if (aiming) { send('aimoff'); aiming = false }
  })
  const endFlick = (e, cancel) => {
    if (e.pointerId !== fid) return
    fid = null; aiming = false; arrow.classList.remove('on')
    const tap = fmax < 10 && Math.hypot(fdx, fdy) < 34   // 真ん中を軽く押しただけ
    const len = Math.hypot(fdx, fdy)
    const ux = fdx, uy = fdy; fdx = fdy = 0; drawArrow(); fdx = ux; fdy = uy
    if (cancel) { send('aimoff'); return }
    if (len >= FLICK_MIN && !tap) { lastFlick = { x: fdx / len, y: -fdy / len, t: performance.now() }; send(`dashdir|${(fdx / len).toFixed(3)},${(-fdy / len).toFixed(3)}`) }
    else if (tap) send('dashdir|0,0')   // 真ん中のタップは近い相手へ
    else send('aimoff')                 // 倒してから真ん中へ戻して離したら、やめる
  }
  zf.addEventListener('pointerup', e => endFlick(e, false)); zf.addEventListener('pointercancel', e => endFlick(e, true))
  // 視点: スティックの外をなぞる
  const zc = $('camZone')
  zc.addEventListener('pointerdown', e => { e.preventDefault(); Snd.init(); hintSeen(); cid = e.pointerId; cx = e.clientX; cy = e.clientY; try { zc.setPointerCapture(e.pointerId) } catch (err) {} })
  zc.addEventListener('pointermove', e => { if (e.pointerId !== cid) return; send(`tlook|${((e.clientX - cx) * camSens).toFixed(1)},${((e.clientY - cy) * camSens).toFixed(1)}`); cx = e.clientX; cy = e.clientY })
  const endCam = e => { if (e.pointerId === cid) cid = null }
  zc.addEventListener('pointerup', endCam); zc.addEventListener('pointercancel', endCam)
  { const bb = $('tBrace'); let bid = null
    bb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Snd.init(); bid = e.pointerId; send('brace|1'); try { bb.setPointerCapture(e.pointerId) } catch (err) {} })
    const bend = e => { if (e.pointerId !== bid) return; bid = null; send('brace|0') }
    bb.addEventListener('pointerup', bend); bb.addEventListener('pointercancel', bend) }
  const spb = $('tSpBtn')
  // 3本たまっている時は長押し（0.5秒）で極大技、短く離すと今の必殺（1本）。3本でなければすぐ撃つ
  let spHold = null
  const fireSp = () => { if (lastFlick && performance.now() - lastFlick.t < 2500) send(`specialdir|${lastFlick.x.toFixed(3)},${lastFlick.y.toFixed(3)}`); else send('specialnear') }
  spb.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation(); hintSeen()
    spb.classList.add('press'); setTimeout(() => spb.classList.remove('press'), 120)
    if (KB.me && KB.me.ev === 1) {
      spb.classList.add('charging'); try { spb.setPointerCapture(e.pointerId) } catch (err) {}
      spHold = setTimeout(() => { spHold = null; spb.classList.remove('charging'); send('specialx') }, 500)
    } else fireSp()
  })
  const spUp = () => { if (spHold) { clearTimeout(spHold); spHold = null; spb.classList.remove('charging'); fireSp() } else spb.classList.remove('charging') }
  spb.addEventListener('pointerup', spUp); spb.addEventListener('pointercancel', () => { if (spHold) { clearTimeout(spHold); spHold = null } spb.classList.remove('charging') })

  // 最初の1回だけの操作説明
  let hintT = 0, hintShownAt = 0
  function showHint() {
    const h = $('hint'); h.hidden = false; h.classList.remove('fade'); hintShownAt = performance.now()
    clearTimeout(hintT); hintT = setTimeout(hintSeen, 9000)
  }
  function hintSeen() {
    const h = $('hint'); if (h.hidden) return
    if (performance.now() - hintShownAt < 700) return
    store.set('koma-hint', '1'); h.classList.add('fade'); setTimeout(() => { h.hidden = true }, 500)
  }
  new MutationObserver(() => { if (!$('touch').hidden) idleStick() }).observe($('touch'), { attributes: true, attributeFilter: ['hidden'] })
  addEventListener('resize', () => { if (!$('touch').hidden && sid === null) idleStick() })

  // ---------- 確認用（?debug で手元のサーバーへ記録を送る） ----------
  if (DEBUG) {
    const post = o => { try { fetch('/log', { method: 'POST', body: JSON.stringify(o) }) } catch (e) {} }
    post({ t: 'boot', ua: navigator.userAgent, w: innerWidth, h: innerHeight, dpr: devicePixelRatio, vv: window.visualViewport && visualViewport.height })
    addEventListener('error', e => post({ t: 'error', m: e.message, f: e.filename, l: e.lineno }))
    let fr = 0, t0 = performance.now()
    const loop = () => { fr++; requestAnimationFrame(loop) }; requestAnimationFrame(loop)
    setInterval(() => {
      const now = performance.now(), f = Math.round(fr * 1000 / (now - t0)); fr = 0; t0 = now
      const s = KB.state
      post({ t: 'tick', screen: KB.screen, ready: KB.ready, progress, raf: f, fps: KB.fps, ph: s && s.ph, tm: s && s.tm, me: KB.me && { sp: KB.me.sp, wx: KB.me.wx, wz: KB.me.wz }, errs: window.__kbErrs.slice(-3), snd: Snd.ctx && Snd.ctx.state, played: Object.keys(Snd.played || {}).length, mem: performance.memory && performance.memory.usedJSHeapSize, res: KB.result && KB.result.win })
    }, 2000)
  }


  // ---------- 英語の文言（2026-12-10）。表は日本語のまま持ち、applyLang が今の言語を中身に書き込む ----------
  // 名前: カタカナの技・パーツはもとの英語、漢字の名前は英語に。説明は「起きる事と反動」だけ（評価の言葉は使わない）
  const STAGE_EN = ["Abyss Bowl", "King's Hill", "Turntable", "Möbius Arena"]
  const EN_SLOTS = [
    { name: 'Upper', parts: [
      ['Blood Fang', 'Offense-focused', 'Deals more damage on hit. Thin defense.'],
      ['Aegis Wall', 'Hard to knock back', 'Heavy. Hard to knock back when hit.'],
      ['Zephyr Wing', 'Steers in midair', 'Light. Can change direction in midair.'],
      ['Vortex Edge', 'Balanced', 'Middling offense and defense.'],
      ['Lunatic Scythe', 'One big hit', 'Takes a large chunk on a hit. Thin defense.'] ] },
    { name: 'Core', parts: [
      ['Eternal Core', 'Spins longer', 'Spin lasts a long time. Movement is a little sluggish.'],
      ['Sonic Core', 'Short dash wait', 'Short wait between dashes. Spin drains faster.'],
      ['Gravity Core', 'Heavy', 'Heavy. Hard to push around.'],
      ['Phoenix Core', 'Fast charge', 'The special gauge fills quickly.'],
      ['Abyss Core', 'Drains spin', 'Recovers part of the spin you knock off.'] ] },
    { name: 'Tip', parts: [
      ['Titan Base', 'Holds its ground', 'Braces so you are hard to knock away.'],
      ['Stinger Needle', 'Slides a lot', 'Slides easily. Spin drains slowly.'],
      ["Heaven's Spring", 'Jumps high', 'Jumps high. Hits from above land heavy.'],
      ['Phantom Wheel', 'Fast on its feet', 'Fast on its feet. Spin drains faster.'],
      ['Claymore Spike', 'Grip and jump', 'Grip and jump rise a little.'] ] },
    { name: 'Spin', parts: [
      ['Right Spin', 'Standard', 'Ordinary spin.'],
      ['Left Spin', 'Reverse spin', 'Deals 12% more damage to right-spinning opponents.'] ] },
    { name: 'Special', parts: [
      ['Meteor Judgment', 'Drops from above', 'Drops from straight above and a shockwave spreads. You cannot dash while it plays.'],
      ['Tempest Vortex', 'Tornado lifts', 'A tornado lifts opponents and blasts them away at the end. No other special during the tornado.'],
      ['Phantom Raid', '3 straight rushes', 'Rush a nearby opponent 3 times in a row. You cannot dash during the rush.'],
      ['Aegis Reverse', 'Shield reflects', 'A shield knocks back anyone it touches and your spin recovers. No other special while shielded.'],
      ['Gravity Anchor', 'Heavy and still', 'You become heavy and stay put; whoever hits you is knocked back. No other special meanwhile.'],
      ['Last Spiral', 'Comeback hit', 'Usable below 30% spin. The lower your spin, the more damage. You pause briefly before it fires.'],
      ['Glacial Arrow', 'Ice arrow rush', 'Rush in as an ice arrow; whoever it hits is frozen. You cannot dash during the rush.'],
      ['Chain Bind', 'Chain throw', 'Link to a nearby opponent with a chain, swing them around and throw. No other special while linked.'],
      ['Sonic Trail', 'Light trail cuts', 'The band of light along your path cuts and knocks back opponents.'],
      ['Phantom Mirage', '2 light clones', 'Two light clones follow you and hit opponents.'],
      ['Berserk Drive', 'Goes berserk', 'Below 50% spin you go berserk: speed and attack rise but controls respond poorly. When it ends your spin drops sharply and you stagger.'] ] },
    { name: 'Passive', parts: [
      ['None', 'None', 'No passive equipped.'],
      ['Wrath', 'Boost in a pinch', 'Attack +25% while spin is below 30%.'],
      ['Skyward', 'Boost in the air', 'Dive attacks deal more damage while airborne.'],
      ['Soul Eater', 'Heal on hit', 'Recover 3% of the damage you deal. 4% at Mastery III, 5% at V.'],
      ['Thunder Mark', 'Lightning on 3 hits', 'Lightning strikes after you land 3 hits.'],
      ['Unbroken', 'Revive once', 'At 0 spin, revive once with 15% spin. Does not work on ring-outs.'],
      ['Crimson Trail', 'Fire trail', 'Fire stays along your path and burns opponents who step on it.'],
      ['Shadow Clone', 'Afterimage hits', 'The afterimage left after a dash knocks back opponents it touches.'],
      ['Black Iron Shield', 'Blocks one hit', 'Every 3 hits you take, the next hit is negated and the shield shatters.'],
      ['Shattered Oath', 'Gains from breaks', 'Each time a part breaks, attack +10% (up to 3 times). Defense stays thin from the break.'],
      ['Last Stand', 'Edge comeback', 'Recover from clinging to the edge to gain attack and speed for a while. Miss the recovery and you fall.'],
      ['Counter Fang', 'Double on counter', 'Hit back right after being knocked away for 2x damage. No effect when you strike first.'],
      ['Adamant Shaft', 'Sturdy shaft', 'Shaft wear is halved. Slightly heavier, and speed drops 10%.'],
      ['Prey on the Weak', 'Hunts the weak', 'Deals 20% more damage to the opponent with the least spin. No effect on healthy opponents.'],
      ['Still Water', 'Spin quietly', 'While spinning almost still, spin slowly recovers (up to 50%, max 20% per match; the gauge does not rise). Moving stops it.'] ] },
  ]
  const EN_EVO = [
    ['Apocalypse Meteor', 'Rock erupts at the landing point and sends opponents flying.'],
    ['Tempest Zeus', 'Lightning keeps striking around you during the tornado.'],
    ['Phantom Hexa', '6 rushes. Afterimages remain.'],
    ['Aegis Trinity', 'A triple shield reflects attacks, then shatters at the end.'],
    ['Gravity Dominion', 'Opponents who enter the field underfoot are slowed.'],
    ['Last Eclipse', 'A red-black vortex with 1.5x damage.'],
    ['Glacial Berg', 'Icebergs remain along your path and chip anyone who touches them.'],
    ['Chain Cerberus', 'Links 2 opponents and swings them around.'],
    ['Sonic Zero', 'Leaves a thick, long band of light.'],
    ['Mirage Quad', 'The light clones grow to 4.'],
    ['Ragna Berserker', 'Berserk for longer. Claw marks remain along your path. When it ends your spin drops sharply and you stagger (a little comes back for each KO).'],
  ]
  const EN_TIERS = [['Bronze', 'Steel Baron'], ['Silver', 'Blaze Drake'], ['Gold', 'Frost Queen'], ['Platinum', 'Void Kaiser'], ['Ragnarok', 'Ragnarok Zero']]
  const EN_ACH = {
    win1: ['First Blood', 'Win a match'],
    out1: ['Ring-Out', 'Knock an opponent out of the arena with your own hit'],
    air5: ['Hammer from Heaven', 'Land 5 hits from above in one match'],
    vs3: ['Triple Threat', 'Win a match against 3 opponents'],
    clean: ['Iron Wall', 'Win with 70% or more of your spin left'],
    fast: ['Blitz', 'Win within 40 seconds'],
    sp3: ['Special Ace', 'Fire 3 specials in one match'],
    kos3: ['Annihilation', 'Knock out 3 opponents yourself in one match'],
    long: ['Endless Spin', 'Win after fighting 120 seconds or more'],
    stages: ['Total Conquest', 'Win on all 4 stages'],
    win30: ['Veteran', 'Reach 30 total wins'],
    ladder: ['Ragnarok Champion', 'Clear the Ladder all the way'],
    bronze: ['Beyond Bronze', 'Clear the Bronze Tier'],
    silver: ['Beyond Silver', 'Clear the Silver Tier'],
    gold: ['Beyond Gold', 'Clear the Gold Tier'],
    plat: ['Beyond Platinum', 'Clear the Platinum Tier'],
    win10: ['Regular', 'Reach 10 total wins'],
    win100: ['Battle-Hardened', 'Reach 100 total wins'],
    lv10: ['Peak Rotation', 'Reach level 10'],
    evo: ['Unleashed', 'Fire an Ultimate'],
    sp11: ['Encyclopedia of Violence', 'Win a match with each of the 11 specials, firing it at least once'],
    left: ['Contrarian', 'Win with a left-spin top'],
    nosp: ['Nothing Special', 'Win without firing a special'],
    close: ['By a Thread', 'Win with 10% or less of your spin left'],
    fall: ['Gravity Wins', 'Lose by falling out of the arena'],
    air100: ['Death from Above', 'Land 100 hits from above in total'],
    ko100: ['Century of KOs', 'Knock out 100 opponents yourself in total'],
    ms5: ['Old Friend', 'Max out the mastery of one part'],
    up10: ['Razor Edge', 'Max out one upgrade'],
    face: ['Every Top Has a Face', 'Create your own face'],
  }
  const EN_UPG = { atk: ['Sharpen Blade', 'Damage you deal rises 3% per level'], def: ['Thicken Disc', 'Damage you take falls 3% per level'], stam: ['Tune Core', 'Your spin amount rises 3% per level'] }
  const EN_PRAC = {
    dash: ['Hit with a dash', 'Left click / drag right and release'],
    air: ['Hit from midair', 'Jump, then dash in midair'],
    upper: ['Uppercut', 'Tilt with a double tap of WASD, then hit'],
    brace: ['Hold on with brace', 'F / brace button to hold on'],
    cling: ['Cling to the edge', 'You catch on when you slip over the edge'],
    sp: ['Fire a special', 'Right click / star button'],
    chain: ['Chain Bind', 'Pick Chain Bind and fire'],
    out: ['Knock the target out', 'Push it past the edge'],
  }
  const EN_NAMES0 = ['You', 'Crimson Garm', 'Iron Golem', 'Mirage Viper']
  let JA = null
  function applyLang() {
    const en = lang === 'en'
    if (!JA) JA = {
      slots: SLOTS.map(sl => ({ name: sl.name, parts: sl.parts.map(p => ({ n: p.n, d: p.d, f: p.f })) })),
      evo: EVO.map(e => ({ n: e.n, r: e.r, f: e.f })), tiers: TIERS.map(T => [T.n, T.boss.n]),
      ach: ACH.map(a => ({ t: a.t, d: a.d })), upg: UPG.map(u => ({ n: u.n, d: u.d })), names: NAMES0.slice(),
    }
    document.documentElement.lang = lang
    SLOTS.forEach((sl, i) => {
      sl.name = en ? EN_SLOTS[i].name : JA.slots[i].name
      sl.parts.forEach((p, j) => { const e = en ? EN_SLOTS[i].parts[j] : null; p.n = e ? e[0] : JA.slots[i].parts[j].n; p.d = e ? e[1] : JA.slots[i].parts[j].d; p.f = e ? e[2] : JA.slots[i].parts[j].f })
    })
    SPECIALS.length = 0; slotOf('sp').parts.forEach(p => SPECIALS.push(p.n))
    for (const k in RUBY) delete RUBY[k]; if (!en) RUBY[10] = 'ベルセルク・ドライブ'
    EVO.forEach((e, i) => { e.n = en ? EN_EVO[i][0] : JA.evo[i].n; e.r = en ? '' : JA.evo[i].r; e.f = en ? EN_EVO[i][1] : JA.evo[i].f })
    TIERS.forEach((T, i) => { T.n = en ? EN_TIERS[i][0] : JA.tiers[i][0]; T.boss.n = en ? EN_TIERS[i][1] : JA.tiers[i][1] })
    ACH.forEach((a, i) => { if (!a.tj) a.tj = JA.ach[i].t; a.t = en ? EN_ACH[a.id][0] : JA.ach[i].t; a.d = en ? EN_ACH[a.id][1] : JA.ach[i].d })
    UPG.forEach((u, i) => { u.n = en ? EN_UPG[u.k][0] : JA.upg[i].n; u.d = en ? EN_UPG[u.k][1] : JA.upg[i].d })
    PRAC_ITEMS.forEach(x => { const o = PRAC_JA[x.id]; x.n = en ? EN_PRAC[x.id][0] : o.n; x.h = en ? EN_PRAC[x.id][1] : o.h })
    NAMES0.forEach((_, i) => { NAMES0[i] = en ? EN_NAMES0[i] : JA.names[i] })
    NAMES = NAMES0.slice()
    // 静的な文言（index.html の data-en / data-en-aria / data-en-ph）
    document.querySelectorAll('[data-en]').forEach(e => { if (e._ja === undefined) e._ja = e.innerHTML; e.innerHTML = en ? e.dataset.en : e._ja })
    document.querySelectorAll('[data-en-aria]').forEach(e => { if (e._jaA === undefined) e._jaA = e.getAttribute('aria-label'); e.setAttribute('aria-label', en ? e.dataset.enAria : e._jaA) })
    document.querySelectorAll('[data-en-ph]').forEach(e => { if (e._jaP === undefined) e._jaP = e.getAttribute('placeholder'); e.setAttribute('placeholder', en ? e.dataset.enPh : e._jaP) })
    if (wipeT) { clearTimeout(wipeT); wipeT = 0 }
    $('btnWipe').textContent = tl('レベルと戦績を消す', 'Erase level and record')
    $('ldText').textContent = tl('スタジアム設営中', 'Setting up the stadium')
  }
  function setLang(l) {
    if (l === lang) return
    lang = l; store.set('koma-lang', l); applyLang(); setSens(camSens)
    fightBtn(); renderEverything(); renderFace(); renderSets()
  }
  document.querySelectorAll('#langSeg button').forEach(b => b.onclick = () => { Snd.play('ui', { vol: 0.4 }); setLang(b.dataset.l) })
  KB.achList = () => ACH.map(a => ({ id: a.id, t: a.t, d: a.d }))
  KB.setLang = setLang; KB.lang = () => lang

  applyLang(); setSens(camSens); applyMute()
  achReady = true; saveProf()
  show('title')
  renderHeader(); renderSet(); fightBtn()
})()
