using System.Collections.Generic;
using UnityEngine;

// スタジアムの形（高さ関数）と見た目の組み立て。物理は H() だけを見る
// 2026-11-25 本人「ステージ狭すぎるわ。3倍くらいにして」「ジャンプ台はどの角度からでも乗れるように」「ジャンプ台に加速板も追加」
//   → 面積を約3倍（半径 13 → 22.5）。ジャンプ台は円い山（どの向きからでも登れて、頂上を越える時に跳ぶ）。
//     山の裾を一周する加速板（どの向きから来ても踏む）
public static class Arena
{
    public const float R = 22.5f;        // すり鉢の床の半径
    public const float LipW = 1.6f;      // 縁の幅
    public const float Edge = R + LipW;  // ここより外は奈落
    public const float BowlH = 4.8f;   // 2026-11-25 本人「もっと白熱する感じ」: すり鉢を深くして自然に中央でぶつかる（3.6→4.8）
    public const float LipH = 2.0f, GapLipH = 0.5f, GapHalf = 0.1f;
    public static readonly float[] GapDeg = { 0, 90, 180, 270 };
    // ジャンプ台（円い山）と、その裾の加速板（輪）
    public static readonly float[] MoundDeg = { 45 };   // 2026-11-25 本人「ジャンプ台減らして」: 4→2 / 2026-11-28 本人「ジャンプ台を一個減らして」: 2→1（225度を消した）
    public const float MoundR = 13f, MoundBase = 3.6f, MoundH = 2.4f;
    public const float BoostR0 = MoundBase + 0.25f, BoostR1 = MoundBase + 1.55f;
    public static readonly Vector2[] Mounds = MakeRing(MoundDeg, MoundR);
    // 中央の段差（弧の台）
    public static readonly float[] ArcDeg = { 30, 150, 270 };
    public const float ArcHalf = 0.45f, ArcR0 = 4.2f, ArcR1 = 6.0f, ArcH = 0.75f;
    // 跳ね台: 2026-11-25 本人「バネみたいなところ消して」で無し（配列を空にして判定・見た目・CPU の狙いから外す）
    public static readonly Vector2[] Pads = new Vector2[0];
    // 中央のへこみ: 2026-11-25 本人「中央は半円みたいな感じで凹ませて」。球の一部の形（縁の傾きは約30度で、出られなくならない深さ）
    public const float DipR = 3.9f, DipD = 1.1f;
    static readonly float DipS = (DipR * DipR + DipD * DipD) / (2 * DipD);
    public const float PadR = 1.1f;

    static Vector2[] MakeRing(float[] deg, float r)
    {
        var a = new Vector2[deg.Length];
        for (int i = 0; i < deg.Length; i++) a[i] = new Vector2(Mathf.Cos(deg[i] * Mathf.Deg2Rad), Mathf.Sin(deg[i] * Mathf.Deg2Rad)) * r;
        return a;
    }

    // 2026-11-28 本人「ステージがありきたり。一番外側だけ、内側に向かうような傾斜をつけて」: 外周の帯（半径の80%〜100%＝BankR0〜R）にだけ、すり鉢の傾きに上乗せして内へ下る傾斜（バンク）を足す。
    // 床の高さ・法線・見た目・当たりは全部この Bowl() から出るので食い違わない。上乗せは滑らかに（帯の頭と尻で傾きの上乗せ0）
    public const float BankR0 = 18f, BankH = 0.7f;
    // 2026-11-28 ステージを2つに（ランダム）: Stage 0 = すり鉢（今まで）／ Stage 1 = 王様の丘（中央が盛り上がり、何もしないと外へ転がる）。
    // 床の高さは Bowl() 1か所から出るので、ステージを切り替えたら床の形（頂点の高さ）を作り直す（SetStage）。ステージは配列で持つ（将来の選択に備える）
    public static int Stage;
    // 2026-11-30 本人「4つ目のステージ。縁は深く急角度、落下防止の壁なし。時間切れなし。外から内へ渦を描く加速板」。名前は本人が「メビウス・アリーナ」に決定（変える時はここ1か所）
    public const string MobiusName = "メビウス・アリーナ";
    public static readonly string[] StageNames = { "アビス・ボウル", "キングス・ヒル", "ターンテーブル", MobiusName };
    // ステージの説明（評価の言葉・秒数を書かない。起きることを書く）
    public static readonly string[] StageDesc = {
        "すり鉢の中で当て合う。終盤は外から床が落ち、内側の床にヒビ",
        "中央が盛り上がった丘・縁に切れ目と氷の帯。終盤は外から床が落ちる",
        "床が回る・内と外で向きが逆・縁に壁なし。終盤は外から床が落ちる",
        "縁に壁なし・外ほど急な坂・床は崩れない" };   // 「。」で改行して出す
    // メビウス・アリーナ（Stage 3）: 半径はボウルの 0.8 倍。真ん中は広くゆるやか、外の3割で一気に立ち上がる。縁の外は場外
    // 2026-12-09 v=68 本人「メビウスのステージは今より高く」: 縁 7.0→8.8（壁 6.0→7.8・坂の始まり 6.2割→4.9割で幅を広げ、最大の傾きは 1.143→1.111 と少し緩く）
    public const float R3 = 18f, M3In = 1.0f, M3Wall = 7.8f, M3WallFrom = 0.49f, M3Ramp = 0.3f;   // 2026-11-30 本人「縁をもっと深く・高く」: 縁 4.7→7.0（壁 3.7→6.0・坂の始まり 7割→6.2割）
    public static float RNow => Stage == 3 ? R3 : R;          // 今のステージの床の半径（CPU の端の判定・カメラ用）
    public static bool NoLip => Stage == 2 || Stage == 3;    // 縁の壁・見えない柵が無いステージ
    public static bool NoTimeUp => Stage == 3;                // 時間切れ（崩落・ヒビ・加速の帯）が無いステージ
    const float HideY3 = -12f;                                // メビウスで床の外の頂点を沈める高さ（縁の下へ切り立つ壁になる）
    public const float HillTop = 5.2f, HillTopR = 4.2f;
    static readonly float[] GapDeg1 = { 0, 45, 90, 135, 180, 225, 270, 315 };   // 丘は切れ目が多い（場外が起きやすい）
    public static float[] CurGaps => Stage == 1 ? GapDeg1 : GapDeg;
    static float GapHalfNow => Stage == 1 ? 0.14f : GapHalf;
    public static bool IceAt(float x, float z)
    {
        if (Stage != 1) return false;
        float r = Mathf.Sqrt(x * x + z * z);
        return (r >= 10.6f && r <= 12.4f) || (r >= 15.6f && r <= 17.4f);
    }
    const float HillFlat = 0.2f, HillKnobH = 0.5f, HillKnobS = 1.7f;
    static float HillCurve(float r)
    {
        if (r <= HillTopR) return HillTop;
        float uu = Mathf.Clamp01((r - HillTopR) / (R - HillTopR));
        return HillTop * (1f - uu * uu * (3f - 2f * uu));
    }
    public static float Bowl(float r)
    {
        if (Stage == 3)
        {
            // 外の約5割で立ち上がる: 始めの3割で傾きを増やし、そこから縁まで同じ急さで上る（縁の高さ 8.8）。傾きの最大は約1.11（約48度。坂を滑り落ちる力の計算が 1.2 までなので超えない）
            float tq = Mathf.Min(r, R3) / R3, sw = Mathf.Max(0f, (tq - M3WallFrom) / (1f - M3WallFrom));
            float fw = (sw < M3Ramp ? sw * sw / (2f * M3Ramp) : M3Ramp * 0.5f + (sw - M3Ramp)) / (1f - M3Ramp * 0.5f);
            return M3In * tq * tq + M3Wall * fw;
        }
        if (Stage == 2) { float tt = r / R; return 3.2f * tt * tt; }   // ターンテーブル: ほぼ平らな円盤（縁だけ少し反る）
        if (Stage == 1)
        {
            // 2026-11-29 本人「中腹から膨らみを抑え、ど真ん中の赤い所だけ小さなポッチ」: 外側の坂（HillCurve）は今のまま、半径の半分から内側は高さの差を約2割に抑えてほぼ平ら＋中央に小さな丸い突起
            float mid = R * 0.5f, hm = HillCurve(mid);
            float k = Mathf.Lerp(HillFlat, 1f, Mathf.SmoothStep(0f, 1f, (r - (mid - 3f)) / 3f));
            float h = r >= mid ? HillCurve(r) : hm + (HillCurve(r) - hm) * k;
            return h + HillKnobH * Mathf.Exp(-(r * r) / (HillKnobS * HillKnobS));
        }
        float t = r / R, b = BowlH * t * t;
        if (r > BankR0) { float u = Mathf.Clamp01((r - BankR0) / (R - BankR0)); b += BankH * u * u * (3f - 2f * u); }
        return b;
    }
    public static float Dip(float r) => r >= DipR ? 0f : Mathf.Sqrt(DipS * DipS - r * r) - Mathf.Sqrt(DipS * DipS - DipR * DipR);

    static float AngDist(float a, float deg) => Mathf.Abs(Mathf.DeltaAngle(a * Mathf.Rad2Deg, deg) * Mathf.Deg2Rad);

    public static float GapFactor(float ang)
    {
        float g = 0;
        foreach (var d in CurGaps) g = Mathf.Max(g, 1f - Mathf.SmoothStep(0, 1, (AngDist(ang, d) - GapHalfNow) / 0.04f));
        return g;
    }

    public static float LipHeight(float ang) => Mathf.Lerp(Stage == 1 ? 0.9f : LipH, GapLipH, GapFactor(ang));

    public static float BaseH(float x, float z)
    {
        float r = Mathf.Sqrt(x * x + z * z);
        if (r > Edge || r > CollapseR || r < PitR) return -1000f;
        if (Stage == 3) return r > R3 + 0.03f ? -1000f : Bowl(r);   // メビウス: 縁の外は場外（壁なし）
        if (secMask != 0 && Stage == 0 && r >= SecR0 && r <= KeepR && (secMask & (1 << SectorAt(x, z))) != 0) return -1000f;
        if (r <= R) return Bowl(r) - (Stage == 0 ? Dip(r) : 0f);
        if (Stage == 2) return -1000f;   // ターンテーブル: 外周の壁（縁）なし。円盤の外は場外
        float ang = Mathf.Atan2(z, x);
        float t = Mathf.Clamp01((r - R) / 0.36f);
        return Bowl(R) + LipHeight(ang) * t * t * (3 - 2 * t);
    }

    // 山の上乗せの高さ。裾はなめらかに、頂上は少し丸める
    public static float MoundAdd(float x, float z, out int idx)
    {
        idx = -1; float best = 0;
        if (Stage != 0) return 0f;   // 2026-11-28 本人「丘にジャンプ台いらん」（ターンテーブルも無し）
        for (int i = 0; i < Mounds.Length; i++)
        {
            float d = (new Vector2(x, z) - Mounds[i]).magnitude;
            if (d >= MoundBase) continue;
            float k = 1f - d / MoundBase;
            float s = k < 0.15f ? k * k / 0.3f : k - 0.075f;            // 裾
            float top = 1f - 0.075f;
            if (k > 0.9f) s = Mathf.Lerp(0.9f - 0.075f, top, (k - 0.9f) / 0.1f) - 0.04f * Mathf.Pow((k - 0.9f) / 0.1f, 2);   // 頂上を丸める
            float h = MoundH * s / top;
            if (h > best) { best = h; idx = i; }
        }
        return best;
    }

    public static int MoundAt(float x, float z) { MoundAdd(x, z, out int i); return i; }

    // 加速板: 2026-11-25 本人「ジャンプ台の加速もいらない」で無し
    public static int BoostAt(float x, float z) => -1;

    public static bool OnArc(float x, float z)
    {
        if (Stage != 0) return false;
        float r = Mathf.Sqrt(x * x + z * z);
        if (r < ArcR0 || r > ArcR1) return false;
        float ang = Mathf.Atan2(z, x);
        foreach (var d in ArcDeg) if (AngDist(ang, d) <= ArcHalf) return true;
        return false;
    }

    public static int PadAt(float x, float z)
    {
        for (int i = 0; i < Pads.Length; i++) if ((new Vector2(x, z) - Pads[i]).sqrMagnitude < PadR * PadR) return i;
        return -1;
    }

    public static float FloorH(float x, float z)
    {
        float h = BaseH(x, z);
        if (h < -100) return h;
        return h + MoundAdd(x, z, out _);
    }

    public static float H(float x, float z)
    {
        float h = FloorH(x, z);
        if (h < -100) return h;
        if (OnArc(x, z)) h = Mathf.Max(h, Bowl(Mathf.Sqrt(x * x + z * z)) + ArcH);
        return h;
    }

    // 壁の判定用: 縁の上には見えない柵（切れ目以外からは場外に出ない）
    public static float WallH(float x, float z)
    {
        float h = H(x, z);
        float r = Mathf.Sqrt(x * x + z * z);
        if (!NoLip && CollapseR >= Edge && r > R + 0.25f && r <= Edge + 0.6f && GapFactor(Mathf.Atan2(z, x)) < 0.5f) return Mathf.Max(h, Bowl(R) + LipH + 14f);
        return h;
    }

    public static Vector2 Grad(float x, float z)
    {
        const float e = 0.06f;
        return new Vector2((H(x + e, z) - H(x - e, z)) / (2 * e), (H(x, z + e) - H(x, z - e)) / (2 * e));
    }

    // ---------- 最終局面: 外から床が崩れ落ちる ----------
    // 2026-11-25 本人「もっと白熱する感じ」→「終盤を盛り上げる」: 外周を輪ごとに落として、最後は中央の半径 KeepR だけ残す
    public const float KeepR = 13.5f;   // 2026-11-29 本人「崩壊は半径の6割くらいで止める」: 9.2→13.5（R=22.5 の6割）
    static readonly float[] RingR = { KeepR, 15.8f, 18.1f, 20.4f, Edge };   // 破片は起動時に1組だけ作って全ステージで使う
    public static float CollapseR = 1e9f;   // ここより外は奈落（物理）
    public static float SafeR = 1e9f;       // 次に落ちる線（CPU はここより内にいたがる）
    class Piece { public GameObject go; public int ring; public Vector3 center, vel, spin; public float delay; public bool falling; }
    static readonly List<Piece> pieces = new List<Piece>();
    static GameObject warnRing, baseObj;
    static float colT = -1; static int nextRing;
    const float WarnSec = 2.6f, RingGap = 2.6f;

    public static void ResetCollapse()
    {
        CollapseR = 1e9f; SafeR = 1e9f; colT = -1; nextRing = RingR.Length - 2;
        foreach (var p in pieces) { p.go.SetActive(!(Stage == 3 && p.ring >= OuterRing3)); p.go.transform.localPosition = Vector3.zero; p.go.transform.localRotation = Quaternion.identity; p.falling = false; p.vel = Vector3.zero; }
        if (warnRing) warnRing.SetActive(false);
        BoardOn = false; if (boardObj) boardObj.SetActive(false);
        if (baseObj) baseObj.SetActive(Stage != 3);
        ResetSpeedPads();
        foreach (var tp in turnParts) tp.go.SetActive(Stage == 2);
        ResetPit();
    }

    public static void StartCollapse() { if (NoTimeUp) return; if (colT < 0) { colT = 0; nextRing = RingR.Length - 2; } }
    public static bool Collapsing => colT >= 0;

    // 戻り値: この呼び出しで輪が落ち始めたら true（揺れ・音用）
    public static bool UpdateCollapse(float dt)
    {
        bool dropped = false;
        if (colT >= 0)
        {
            colT += dt;
            if (nextRing >= 0)
            {
                float ri = RingR[nextRing];
                float dropAt = WarnSec + (RingR.Length - 2 - nextRing) * RingGap;
                SafeR = ri;
                // 次に落ちる線を赤く点滅
                warnRing.SetActive(true);
                warnRing.transform.localPosition = new Vector3(0, Bowl(ri) + 0.07f, 0);
                warnRing.transform.localScale = new Vector3(ri, 1, ri);
                float left = dropAt - colT;
                float blink = 0.5f + 0.5f * Mathf.Sin(colT * (left < 1.2f ? 26f : 12f));
                warnRing.GetComponent<MeshRenderer>().sharedMaterial.SetColor("_TintColor", new Color(1f, 0.15f, 0.08f, 1f) * (0.35f + 0.65f * blink));
                // 落ちる直前の輪は小刻みに震える
                foreach (var p in pieces) if (p.ring == nextRing && !p.falling)
                    p.go.transform.localPosition = left < 1.2f ? Random.insideUnitSphere * 0.05f : Vector3.zero;
                if (colT >= dropAt)
                {
                    foreach (var p in pieces) if (p.ring == nextRing)
                    {
                        p.falling = true; p.delay = Random.Range(0f, 0.35f);
                        p.vel = new Vector3(0, Random.Range(-1f, 1f), 0) + p.center.normalized * Random.Range(0.5f, 2f);
                        p.spin = new Vector3(Random.Range(-60f, 60f), Random.Range(-20f, 20f), Random.Range(-60f, 60f));
                    }
                    CollapseR = ri;
                    foreach (var tp in turnParts) if (tp.ring == nextRing) tp.go.SetActive(false);   // 落ちた輪の上の模様も一緒に外す
                    if (baseObj) baseObj.SetActive(false);
                    nextRing--; dropped = true;
                    if (nextRing < 0) { warnRing.SetActive(false); SafeR = KeepR; }
                }
            }
        }
        foreach (var p in pieces)
        {
            if (!p.falling || !p.go.activeSelf) continue;
            if (p.delay > 0) { p.delay -= dt; continue; }
            p.vel.y -= 26f * dt;
            var t = p.go.transform;
            t.localPosition += p.vel * dt;
            t.RotateAround(t.TransformPoint(p.center), p.spin.normalized, p.spin.magnitude * dt);
            if (t.localPosition.y < -60f) p.go.SetActive(false);
        }
        return dropped;
    }

    // ---------- 中央の崩落（2026-11-28 本人「かなり時間が経ったら、ど真ん中の凹みにヒビが入っていって、最終そこは崩れる。最後は落とし穴」） ----------
    // 中央のくぼみ（半径 DipR）にヒビが PitCrackSec 秒かけて広がり、最後の1.6秒は床が震えて、崩れて穴になる。落ちたら理由は "pit"
    public const float PitCrackSec = 9f;
    public static float PitR = 0f;           // ここより内は奈落（穴が開いてから）
    static float pitT = -1; static int pitStep;
    static GameObject pitPiece, pitWall, pitGlow, crackDark, crackGlow;
    static Mesh crackDarkMesh, crackGlowMesh; static int crackSegs; static Material crackGlowMat;
    static bool pitFalling; static Vector3 pitVel, pitSpin;
    public static bool PitActive => pitT >= 0;
    public static bool PitCracking => pitT >= 0 && PitR <= 0f;
    public static bool PitOpen => PitR > 0f;
    public static float PitProgress => pitT < 0 ? 0f : Mathf.Clamp01(pitT / PitCrackSec);
    public static void StartPit() { if (NoTimeUp) return; if (pitT < 0) { pitT = 0; pitStep = 0; } }

    static void ResetPit()
    {
        ResetSectors();
        PitR = 0f; pitT = -1; pitStep = 0; pitFalling = false;
        if (pitPiece) { pitPiece.SetActive(true); pitPiece.transform.localPosition = Vector3.zero; pitPiece.transform.localRotation = Quaternion.identity; }
        if (pitWall) pitWall.SetActive(false);
        if (pitGlow) pitGlow.SetActive(false);
        if (crackDark) crackDark.SetActive(false);
        if (crackGlow) crackGlow.SetActive(false);
    }

    // ひびの形（中心から枝分かれしながら外へ）。線は近い順に並べ、先頭から何本まで見せるかで「広がる」を表す
    public static Mesh CrackMesh(float maxLen, float w, int seed, bool onFloor, out int segs, float lift = 0.045f, Vector2 origin = default)
    {
        var rnd = new System.Random(seed);
        var list = new List<Vector4>();   // x,y = 始点 z,w = 終点
        var wid = new List<float>();
        System.Action<Vector2, float, float, float, int> branch = null;
        branch = (p0, ang, len, width, depth) =>
        {
            float walked = 0; Vector2 p = p0;
            while (walked < len)
            {
                float step = 0.45f + (float)rnd.NextDouble() * 0.45f;
                ang += ((float)rnd.NextDouble() - 0.5f) * 0.85f;
                Vector2 q = p + new Vector2(Mathf.Cos(ang), Mathf.Sin(ang)) * step;
                list.Add(new Vector4(p.x, p.y, q.x, q.y)); wid.Add(width * (1f - walked / len * 0.65f));
                if (depth < 2 && rnd.NextDouble() < 0.2) branch(q, ang + (rnd.NextDouble() < 0.5 ? 1f : -1f) * (0.6f + (float)rnd.NextDouble() * 0.5f), (len - walked) * 0.55f, width * 0.62f, depth + 1);
                p = q; walked += step;
            }
        };
        int n = 10;
        for (int i = 0; i < n; i++) branch(origin, i * Mathf.PI * 2 / n + ((float)rnd.NextDouble() - 0.5f) * 0.4f, maxLen * (0.8f + (float)rnd.NextDouble() * 0.35f), w, 0);
        var order = new List<int>(); for (int i = 0; i < list.Count; i++) order.Add(i);
        order.Sort((a, b) => new Vector2(list[a].x, list[a].y).magnitude.CompareTo(new Vector2(list[b].x, list[b].y).magnitude));
        var mb = new MeshKit.Builder { twoSided = true };
        foreach (int i in order)
        {
            var sg = list[i]; Vector2 a = new Vector2(sg.x, sg.y), b = new Vector2(sg.z, sg.w);
            Vector2 d = (b - a).normalized, nrm = new Vector2(-d.y, d.x) * wid[i];
            Vector2 a1 = a + nrm, a2 = a - nrm, b1 = b + nrm * 0.7f, b2 = b - nrm * 0.7f;
            System.Func<Vector2, Vector3> P = q => new Vector3(q.x, onFloor ? FloorH(q.x * 0.99999f, q.y * 0.99999f) + lift : lift, q.y);
            mb.Quad(P(a1), P(b1), P(b2), P(a2), new Vector2(0, 0), new Vector2(0, 1), new Vector2(1, 1), new Vector2(1, 0));
        }
        segs = order.Count;
        var m = mb.Mesh(); return m;
    }
    // 先頭から n 本だけ見せる（1本は 四角2つ×表裏 = 12 インデックス）
    public static void CrackShow(Mesh m, int n)
    {
        m.SetSubMesh(0, new UnityEngine.Rendering.SubMeshDescriptor(0, Mathf.Max(0, n) * 12), UnityEngine.Rendering.MeshUpdateFlags.DontRecalculateBounds);
    }

    static void BuildPit(Transform root, Materials m)
    {
        pitPiece = MeshKit.Obj("PitPiece", root, FloorMesh(0, DipR, 0, Mathf.PI * 2), m.Floor);
        pitPiece.GetComponent<MeshRenderer>().receiveShadows = true; Reg(pitPiece); floorRends.Add(pitPiece.GetComponent<MeshRenderer>());
        // 穴の壁と底の赤い光
        var wb = new MeshKit.Builder { twoSided = true };
        int seg = 40; float top = BaseH(DipR + 0.01f, 0) , bot = -7.5f;
        for (int j = 0; j < seg; j++)
        {
            float a0 = j * Mathf.PI * 2 / seg, a1 = (j + 1) * Mathf.PI * 2 / seg;
            Vector3 t0 = new Vector3(Mathf.Cos(a0), 0, Mathf.Sin(a0)) * DipR, t1 = new Vector3(Mathf.Cos(a1), 0, Mathf.Sin(a1)) * DipR;
            Vector3 u = Vector3.up * top, d = Vector3.up * bot;
            wb.Quad(t0 + u, t1 + u, t1 + d, t0 + d, new Vector2(0, 1), new Vector2(1, 1), new Vector2(1, 0), new Vector2(0, 0));
        }
        pitWall = MeshKit.Obj("PitWall", root, wb.Mesh(), m.Lit(new Color(0.05f, 0.05f, 0.06f), 0.2f, 0.3f));
        pitWall.GetComponent<MeshRenderer>().shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
        pitWall.SetActive(false);
        pitGlow = MeshKit.Obj("PitGlow", root, MeshKit.Disc(DipR, 32), m.AddGlow(new Color(1f, 0.3f, 0.08f, 1f) * 1.6f));
        pitGlow.transform.localPosition = new Vector3(0, bot + 0.2f, 0);
        pitGlow.GetComponent<MeshRenderer>().shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
        pitGlow.SetActive(false);
        // ひび: 暗い太い線と、その上の細い光る線
        crackDarkMesh = CrackMesh(DipR + 1.5f, 0.2f, 7, true, out crackSegs);
        crackGlowMesh = CrackMesh(DipR + 1.5f, 0.1f, 7, true, out _, 0.075f);
        crackDark = MeshKit.Obj("CrackDark", root, crackDarkMesh, m.Alpha(new Color(0.01f, 0.01f, 0.015f, 1f), Texture2D.whiteTexture));
        crackGlowMat = m.AddGlow(new Color(1f, 0.5f, 0.15f, 1f));
        crackGlowMat.renderQueue = 3100;
        crackGlow = MeshKit.Obj("CrackGlow", root, crackGlowMesh, crackGlowMat);
        crackDark.GetComponent<MeshRenderer>().shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
        crackGlow.GetComponent<MeshRenderer>().shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
        crackDark.SetActive(false); crackGlow.SetActive(false);
    }

    // 戻り値: 0 なにもなし / 1 ひびが進んだ（音） / 2 床が抜けた
    public static int UpdatePit(float dt)
    {
        int ret = 0;
        if (pitT >= 0)
        {
            pitT += dt;
            if (PitR <= 0f)
            {
                float prog = Mathf.Clamp01(pitT / (PitCrackSec - 1.2f));
                int show = Mathf.CeilToInt(crackSegs * prog * prog * (3f - 2f * prog) * 0.5f + crackSegs * prog * 0.5f);
                if (!crackDark.activeSelf) { crackDark.SetActive(true); crackGlow.SetActive(true); }
                CrackShow(crackDarkMesh, show); CrackShow(crackGlowMesh, show);
                float left = PitCrackSec - pitT;
                float pulse = 0.5f + 0.5f * Mathf.Sin(pitT * (left < 2.5f ? 24f : 9f));
                crackGlowMat.SetColor("_TintColor", new Color(1f, 0.45f, 0.12f, 1f) * (0.4f + 0.6f * prog) * (0.65f + 0.35f * pulse));
                // 抜ける直前は床が小刻みに震える
                pitPiece.transform.localPosition = left < 1.8f ? Random.insideUnitSphere * 0.045f * (1.8f - left) : Vector3.zero;
                int stepsNow = pitT < 5f ? (int)(pitT / 1.4f) : 3 + (int)((pitT - 5f) / 0.7f);
                if (stepsNow > pitStep) { pitStep = stepsNow; ret = 1; }
                if (pitT >= PitCrackSec)
                {
                    PitR = DipR; pitFalling = true; pitVel = new Vector3(0, -2f, 0); pitSpin = new Vector3(Random.Range(-25f, 25f), 0, Random.Range(-25f, 25f));
                    pitPiece.transform.localPosition = Vector3.zero;
                    pitWall.SetActive(true); pitGlow.SetActive(true);
                    crackDark.SetActive(false); crackGlow.SetActive(false);
                    ret = 2;
                }
            }
        }
        if (pitFalling && pitPiece.activeSelf)
        {
            pitVel.y -= 30f * dt;
            var t = pitPiece.transform;
            t.localPosition += pitVel * dt;
            t.Rotate(pitSpin * dt, Space.Self);
            if (t.localPosition.y < -45f) pitPiece.SetActive(false);
        }
        return ret;
    }


    // ---------- 内側の床のヒビ→強い衝撃で割れる（2026-11-29 本人「アビスの内側の床は、ヒビが入ってから、そこそこの重量や激しい動きを検知したら壊れる」。中央の穴は置き換え） ----------
    // 半径 SecR0〜KeepR の内側の床を 8 区画に分ける。ヒビが入った区画だけ、強い着地・強い当たりを受け続けると割れて抜ける。中心（半径 SecR0 まで）は最後まで残る。
    public const float SecInteg = 0.35f, SecR0 = 6.0f, SecCrackGap = 3.5f, SecMaxBroken = 5;
    public static int secMask; public static readonly int[] secDbg = new int[8];
    static readonly int[] secState = new int[8]; static readonly float[] secInteg = new float[8];
    static readonly GameObject[] secPiece = new GameObject[8], secDark = new GameObject[8], secGlow = new GameObject[8];
    static readonly Mesh[] secDarkMesh = new Mesh[8], secGlowMesh = new Mesh[8]; static readonly int[] secSegs = new int[8];
    static readonly float[] secShow = new float[8], secT = new float[8]; static readonly Vector3[] secVel = new Vector3[8], secSpin = new Vector3[8];
    static readonly bool[] secFall = new bool[8];
    static bool secOn; static float secClock, secNext;
    public static bool SectorsOn => secOn;
    public static int SectorAt(float x, float z) { float a = Mathf.Atan2(z, x); if (a < 0) a += Mathf.PI * 2; return Mathf.Clamp((int)(a / (Mathf.PI / 4)), 0, 7); }
    public static int SectorState(int i) => secState[i];
    public static int SectorsBroken() { int n = 0; for (int i = 0; i < 8; i++) if (secState[i] == 2) n++; return n; }
    public static int SectorsCracked() { int n = 0; for (int i = 0; i < 8; i++) if (secState[i] >= 1) n++; return n; }
    public static void ForceCrack(int i) { if (i >= 0 && i < 8 && secState[i] == 0) { secState[i] = 1; secInteg[i] = SecInteg; secShow[i] = 0; secDark[i].SetActive(true); secGlow[i].SetActive(true); } }
    public static void StartCrack() { if (NoTimeUp) return; if (!secOn) { secOn = true; secClock = 0; secNext = 0.5f; } }

    static void BuildSectors(Transform root, Materials m)
    {
        for (int i = 0; i < 8; i++)
        {
            float a0 = i * Mathf.PI / 4, a1 = a0 + Mathf.PI / 4, am = (a0 + a1) / 2;
            var go = MeshKit.Obj("SecPiece" + i, root, FloorMesh(SecR0, KeepR, a0, a1), m.Floor);
            go.GetComponent<MeshRenderer>().receiveShadows = true; Reg(go); floorRends.Add(go.GetComponent<MeshRenderer>());
            secPiece[i] = go;
            Vector2 c = new Vector2(Mathf.Cos(am), Mathf.Sin(am)) * ((SecR0 + KeepR) / 2f);
            secDarkMesh[i] = CrackMesh(3.0f, 0.11f, 31 + i, true, out secSegs[i], 0.045f, c);
            secGlowMesh[i] = CrackMesh(3.0f, 0.055f, 31 + i, true, out _, 0.075f, c);
            secDark[i] = MeshKit.Obj("SecCrackDark" + i, root, secDarkMesh[i], m.Alpha(new Color(0.01f, 0.01f, 0.015f, 1f), Texture2D.whiteTexture));
            var gm = m.AddGlow(new Color(1f, 0.5f, 0.15f, 1f)); gm.renderQueue = 3100;
            secGlow[i] = MeshKit.Obj("SecCrackGlow" + i, root, secGlowMesh[i], gm);
            secDark[i].GetComponent<MeshRenderer>().shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            secGlow[i].GetComponent<MeshRenderer>().shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            secDark[i].SetActive(false); secGlow[i].SetActive(false);
        }
    }

    static void ResetSectors()
    {
        secOn = false; secMask = 0; secClock = 0; secNext = 0;
        for (int i = 0; i < 8; i++)
        {
            secState[i] = 0; secInteg[i] = 1f; secShow[i] = 0; secFall[i] = false; secVel[i] = Vector3.zero;
            if (secPiece[i]) { secPiece[i].SetActive(true); secPiece[i].transform.localPosition = Vector3.zero; secPiece[i].transform.localRotation = Quaternion.identity; }
            if (secDark[i]) { secDark[i].SetActive(false); secGlow[i].SetActive(false); }
        }
    }

    // 戻り値: 0 なし / 1 ヒビが入った（音） / 2 割れた（床が抜けた）
    public static int UpdateSectors(float dt)
    {
        int ret = 0;
        if (secOn)
        {
            secClock += dt;
            if (secClock >= secNext)
            {
                secNext = secClock + SecCrackGap;
                var cand = new List<int>(); for (int i = 0; i < 8; i++) if (secState[i] == 0) cand.Add(i);
                if (cand.Count > 0) { int i = cand[Random.Range(0, cand.Count)]; secState[i] = 1; secInteg[i] = SecInteg; secShow[i] = 0; secDark[i].SetActive(true); secGlow[i].SetActive(true); ret = 1; }
            }
        }
        for (int i = 0; i < 8; i++)
        {
            if (secState[i] == 1)
            {
                secShow[i] = Mathf.Min(1f, secShow[i] + dt / 1.2f);
                int n = Mathf.CeilToInt(secSegs[i] * secShow[i]); CrackShow(secDarkMesh[i], n); CrackShow(secGlowMesh[i], n);
                float hurt = 1f - secInteg[i] / SecInteg;   // 割れそうなほど光が強く脈打つ
                ((MeshRenderer)secGlow[i].GetComponent<MeshRenderer>()).sharedMaterial.SetColor("_TintColor", new Color(1f, 0.45f, 0.12f, 1f) * (0.35f + 0.65f * hurt) * (0.7f + 0.3f * Mathf.Sin(Time.time * (6f + 14f * hurt))));
                secPiece[i].transform.localPosition = hurt > 0.6f ? Random.insideUnitSphere * 0.03f * hurt : Vector3.zero;
            }
            if (secFall[i] && secPiece[i].activeSelf)
            {
                if (secT[i] > 0) { secT[i] -= dt; continue; }
                secVel[i].y -= 30f * dt;
                var t = secPiece[i].transform; t.localPosition += secVel[i] * dt;
                t.RotateAround(t.TransformPoint(SecCenter(i)), secSpin[i].normalized, secSpin[i].magnitude * dt);
                if (t.localPosition.y < -50f) secPiece[i].SetActive(false);
            }
        }
        return ret;
    }
    static Vector3 SecCenter(int i) { float am = (i + 0.5f) * Mathf.PI / 4; return new Vector3(Mathf.Cos(am), 0, Mathf.Sin(am)) * ((SecR0 + KeepR) / 2f); }

    // 強い着地・強い当たり: ヒビの入った区画だけが削れる。割れたら true（idx にその区画）
    public static bool SectorImpact(Vector3 at, float d, out int idx)
    {
        idx = -1;
        if (Stage != 0 || d <= 0f) return false;
        float r = Mathf.Sqrt(at.x * at.x + at.z * at.z);
        if (r < SecR0 || r > KeepR) return false;
        int i = SectorAt(at.x, at.z); idx = i;
        if (secState[i] != 1) return false;
        secInteg[i] -= d;
        if (secInteg[i] > 0f) return false;
        if (SectorsBroken() >= SecMaxBroken) { secInteg[i] = 0.05f; return false; }   // 全部は抜けない（試合が成り立たなくなるため）
        secState[i] = 2; secMask |= 1 << i;
        secDark[i].SetActive(false); secGlow[i].SetActive(false);
        secFall[i] = true; secT[i] = Random.Range(0f, 0.15f); secVel[i] = new Vector3(0, -1.5f, 0); secSpin[i] = new Vector3(Random.Range(-30f, 30f), Random.Range(-10f, 10f), Random.Range(-30f, 30f));
        return true;
    }

    // ---------- 周回加速板（試合の途中で外周が光る板に変わる） ----------
    // 2026-11-26 本人「時間が経ったらステージの外側が円を描くように1周の加速する板に変わる」
    public const float BoardR0 = 19.3f, BoardR1 = 21.9f, BoardRc = 20.6f;
    public static bool BoardOn;
    static GameObject boardObj; static Material boardMat;
    public static bool OnBoard(float x, float z)
    {
        if (!BoardOn || Collapsing || NoTimeUp) return false;
        float r = Mathf.Sqrt(x * x + z * z);
        return r >= BoardR0 && r <= BoardR1 && r <= CollapseR - 0.3f;
    }
    // warn: 板になる直前の点滅（0..1）。on: 光らせる
    public static void SetBoard(bool on, float t, float warn)
    {
        BoardOn = on;
        if (!boardObj) return;
        bool show = (on || warn > 0) && CollapseR > 1e8f && !Collapsing;
        boardObj.SetActive(show);
        if (!show) return;
        float pulse = on ? 0.55f + 0.2f * Mathf.Sin(t * 7f) : 0.25f * (0.5f + 0.5f * Mathf.Sin(t * 22f)) * warn;
        boardMat.SetColor("_TintColor", new Color(1f, 0.62f, 0.18f, 1f) * pulse);
    }
    static Mesh BoardMesh()
    {
        int seg = 144, nr = 2;
        var v = new List<Vector3>(); var uv = new List<Vector2>(); var t = new List<int>();
        for (int i = 0; i <= nr; i++)
        {
            float rr = Mathf.Lerp(BoardR0, BoardR1, i / (float)nr);
            for (int j = 0; j <= seg; j++)
            {
                float a = j * Mathf.PI * 2 / seg;
                float x = Mathf.Cos(a) * rr, z = Mathf.Sin(a) * rr;
                v.Add(new Vector3(x, FloorH(x, z) + 0.04f, z));
                uv.Add(new Vector2(i / (float)nr, j / (float)seg * 64f));
            }
        }
        int W = seg + 1;
        for (int i = 0; i < nr; i++)
            for (int j = 0; j < seg; j++)
            {
                int a = i * W + j, b = a + 1, cc = a + W, d = cc + 1;
                t.Add(a); t.Add(cc); t.Add(b); t.Add(b); t.Add(cc); t.Add(d);
            }
        var m = new Mesh();
        m.SetVertices(v); m.SetUVs(0, uv); m.SetTriangles(t, 0);
        m.RecalculateNormals(); m.RecalculateBounds();
        return m;
    }

    // ---------- メビウス・アリーナの加速板（2026-11-30 本人「周回の板で、外側から内側に入っていくような形。メビウスの輪みたいに」） ----------
    // 2本の渦の腕（真ん中を挟んで反対側から始まる）× 4枚。縁の近く（急坂の手前）から時計回りに内へ。矢印は次の板へ向く（周回＋少し内向き）。
    // 踏むと矢印の向きに速さを足す（回転は増やさない）。同じコマが同じ板で再び効くのは SpadCd 秒後
    public const int SpadArms = 2, SpadPerArm = 4;
    public const float SpadL = 3.0f, SpadW = 2.0f, SpadAdd = 6.5f, SpadCap = 16f, SpadCd = 1.0f;
    static readonly float[] SpadArmDeg = { 90f, 270f };
    static readonly float[] SpadRad = { 12.2f, 10.4f, 8.6f, 6.8f };
    const float SpadStepDeg = 45f;
    public static readonly Vector2[] SpadPos = new Vector2[SpadArms * SpadPerArm];
    public static readonly Vector2[] SpadDir = new Vector2[SpadArms * SpadPerArm];
    static readonly List<GameObject> spadObjs = new List<GameObject>();
    static readonly Material[] spadMat = new Material[SpadArms * SpadPerArm];
    static readonly float[] spadFlash = new float[SpadArms * SpadPerArm];
    static Material spadLineMat;
    const int OuterRing3 = 2;   // メビウスでは床の破片の輪 2・3（半径 18.1 より外）を出さない
    static Vector2 SpiralP(int arm, float k)   // k = 0..3 が板の位置（板と板の間はなめらかに）
    {
        float a = (SpadArmDeg[arm] - SpadStepDeg * k) * Mathf.Deg2Rad;
        float r = Mathf.Lerp(SpadRad[0], SpadRad[SpadPerArm - 1], k / (SpadPerArm - 1f));
        return new Vector2(Mathf.Cos(a), Mathf.Sin(a)) * r;
    }
    static Arena()
    {
        for (int a = 0; a < SpadArms; a++)
            for (int i = 0; i < SpadPerArm; i++)
            {
                int j = a * SpadPerArm + i;
                SpadPos[j] = SpiralP(a, i);
                Vector2 d = i < SpadPerArm - 1 ? SpiralP(a, i + 1) - SpadPos[j] : SpiralP(a, i + 0.5f) - SpiralP(a, i - 0.5f);
                SpadDir[j] = d.normalized;
            }
    }
    // (x,z) が載っている加速板の番号（なければ -1）
    // 2026-11-30 本人「メビウス・アリーナの加速板消して」: 作りは残して出さない・効かない（戻す時は true）
    public const bool SpadOn = false;
    public static int SpeedPadAt(float x, float z)
    {
        if (Stage != 3 || !SpadOn) return -1;
        for (int i = 0; i < SpadPos.Length; i++)
        {
            Vector2 d = new Vector2(x, z) - SpadPos[i], f = SpadDir[i];
            float al = Vector2.Dot(d, f), sd = d.x * f.y - d.y * f.x;
            if (Mathf.Abs(al) <= SpadL * 0.5f && Mathf.Abs(sd) <= SpadW * 0.5f) return i;
        }
        return -1;
    }
    public static void FlashPad(int i) { if (i >= 0 && i < spadFlash.Length) spadFlash[i] = 1f; }
    static void ResetSpeedPads() { for (int i = 0; i < spadFlash.Length; i++) spadFlash[i] = 0f; }
    public static void UpdateSpeedPads(float t, float dt)
    {
        if (Stage != 3) return;
        for (int i = 0; i < spadMat.Length; i++)
        {
            if (!spadMat[i]) continue;
            spadFlash[i] = Mathf.Max(0f, spadFlash[i] - dt / 0.55f);
            float f = spadFlash[i];
            float k = 0.55f + 0.12f * Mathf.Sin(t * 4f + i * 0.8f) + 1.5f * f * f;
            spadMat[i].SetColor("_TintColor", new Color(0.3f, 0.82f, 1f, 1f) * k);
            spadMat[i].mainTextureOffset = new Vector2(0f, t * 1.1f);   // 模様が矢印の向きへ流れる
        }
    }
    static Mesh PadMesh(Vector2 c, Vector2 f, float l, float w, float vTiles)
    {
        int nl = 8, nw = 4; Vector2 sd = new Vector2(f.y, -f.x);
        var v = new List<Vector3>(); var uv = new List<Vector2>(); var t = new List<int>();
        for (int i = 0; i <= nl; i++)
            for (int j = 0; j <= nw; j++)
            {
                Vector2 q = c + f * (l * (i / (float)nl - 0.5f)) + sd * (w * (j / (float)nw - 0.5f));
                v.Add(new Vector3(q.x, FloorH(q.x, q.y), q.y)); uv.Add(new Vector2(j / (float)nw, (1f - i / (float)nl) * vTiles));   // 矢印の模様は v が減る向きを指す
            }
        int W = nw + 1;
        for (int i = 0; i < nl; i++)
            for (int j = 0; j < nw; j++)
            {
                int a = i * W + j, b = a + 1, cc = a + W, d = cc + 1;
                t.Add(a); t.Add(cc); t.Add(b); t.Add(b); t.Add(cc); t.Add(d);
            }
        return UpMesh(v, uv, t);
    }
    // 床に貼る板: 表が上を向くように三角形の向きをそろえる（法線が下を向いたら裏返す）
    static Mesh UpMesh(List<Vector3> v, List<Vector2> uv, List<int> t)
    {
        var m = new Mesh(); m.SetVertices(v); m.SetUVs(0, uv); m.SetTriangles(t, 0); m.RecalculateNormals();
        if (m.normals[0].y < 0) { for (int i = 0; i < t.Count; i += 3) { int x = t[i + 1]; t[i + 1] = t[i + 2]; t[i + 2] = x; } m.SetTriangles(t, 0); m.RecalculateNormals(); }
        m.RecalculateBounds(); return m;
    }
    static Mesh SpiralLineMesh(int arm, float w)
    {
        var v = new List<Vector3>(); var uv = new List<Vector2>(); var t = new List<int>();
        int n = 90; float k0 = -0.55f, k1 = SpadPerArm - 1 + 0.75f;
        for (int i = 0; i <= n; i++)
        {
            float k = Mathf.Lerp(k0, k1, i / (float)n);
            Vector2 p = SpiralP(arm, k), d = (SpiralP(arm, k + 0.02f) - SpiralP(arm, k - 0.02f)).normalized, sd = new Vector2(d.y, -d.x);
            foreach (float s in new[] { -0.5f, 0.5f }) { Vector2 q = p + sd * w * s; v.Add(new Vector3(q.x, FloorH(q.x, q.y), q.y)); uv.Add(new Vector2(s + 0.5f, i / (float)n)); }
        }
        for (int i = 0; i < n; i++) { int a = i * 2; t.Add(a); t.Add(a + 2); t.Add(a + 1); t.Add(a + 1); t.Add(a + 2); t.Add(a + 3); }
        return UpMesh(v, uv, t);
    }
    static void BuildSpeedPads(Transform root, Materials m)
    {
        // 渦の線（板どうしをつなぐ細い線。上から見ると2本の腕がねじれた輪のように見える）
        spadLineMat = m.Lit(new Color(0.42f, 0.62f, 0.76f), 0.3f, 0.1f);
        for (int a = 0; a < SpadArms; a++)
        {
            var ln = MeshKit.Obj("SpadLine", root, SpiralLineMesh(a, 0.32f), spadLineMat);
            ln.GetComponent<MeshRenderer>().shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            Reg(ln, 0.02f); spadObjs.Add(ln); ln.SetActive(false);
        }
        var backM = m.Lit(new Color(0.2f, 0.24f, 0.3f), 0.5f, 0.3f);
        for (int i = 0; i < SpadPos.Length; i++)
        {
            var bk = MeshKit.Obj("SpadBase", root, PadMesh(SpadPos[i], SpadDir[i], SpadL + 0.3f, SpadW + 0.3f, 1f), backM);
            bk.GetComponent<MeshRenderer>().shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off; bk.GetComponent<MeshRenderer>().receiveShadows = true;
            Reg(bk, 0.035f); spadObjs.Add(bk); bk.SetActive(false);
            spadMat[i] = m.AddGlow(new Color(0.3f, 0.82f, 1f, 1f), m.Chevron);
            var gl = MeshKit.Obj("SpadGlow", root, PadMesh(SpadPos[i], SpadDir[i], SpadL, SpadW, 2.5f), spadMat[i]);
            gl.GetComponent<MeshRenderer>().shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            Reg(gl, 0.06f); spadObjs.Add(gl); gl.SetActive(false);
        }
    }
    // メビウスだけの出し分け: 外の床の破片と土台を隠す（縁の外は暗い奈落）
    static void ApplyStage3Parts()
    {
        if (Collapsing) return;
        foreach (var p in pieces) if (!p.falling) p.go.SetActive(!(Stage == 3 && p.ring >= OuterRing3));
        if (baseObj) baseObj.SetActive(Stage != 3);
    }
    static Material FloorMatFor(int st) => st == 1 ? mat0.Floor2 : st == 2 ? mat0.Floor3 : st == 3 ? mat0.Floor4 : mat0.Floor;

    // ---------- 見た目 ----------
    // 床の形を作り直す物の一覧（頂点の高さを今のステージの FloorH に合わせて更新する）
    class Deform { public Mesh mesh; public float off; public GameObject go; public bool[] skirt; }   // skirt = 側面の下端（高さを変えない頂点）。作った時に決める
    static readonly List<Deform> deforms = new List<Deform>();
    static readonly List<MeshRenderer> floorRends = new List<MeshRenderer>();
    static readonly List<GameObject> arcObjs = new List<GameObject>(), iceObjs = new List<GameObject>(), turnObjs = new List<GameObject>();
    static Transform turnRoot, turnIn;
    class TurnPart { public GameObject go; public int ring; }
    static readonly List<TurnPart> turnParts = new List<TurnPart>();
    static Materials mat0;
    static void Reg(GameObject g, float off = 0f) { var me = g.GetComponent<MeshFilter>().sharedMesh; deforms.Add(new Deform { mesh = me, off = off, go = g, skirt = System.Array.ConvertAll(me.vertices, p => p.y <= -3.3f) }); }
    static int builtStage = 0;
    // ステージを切り替える（試合の開始時。同じステージなら何もしない）
    public static void SetStage(int st)
    {
        st = Mathf.Clamp(st, 0, StageNames.Length - 1);
        // 2026-11-28 本人「マップの表示がちゃんとされないことがある」の根本: 崩落中・穴が開いた状態で床の頂点を作り直すと、崩れた所の高さが -1000 で飛ばされ、前のステージの形が残った。
        // 作り直しは必ず「崩落なし・穴なし」の状態で行い、同じステージでも頂点がずれていれば作り直す（試合開始ごとに初期状態を保証する）
        float cr0 = CollapseR, pr0 = PitR; int sm0 = secMask; CollapseR = 1e9f; PitR = 0f; secMask = 0;
        bool same = st == Stage && builtStage == st;
        if (same && BadVerts(1) == 0) { CollapseR = cr0; PitR = pr0; secMask = sm0; return; }
        Stage = st; builtStage = st;
        // 2026-12-11 本人「ステージの端っこが描写されないことがある」の根本: 側面の下端を今の高さ（-3.3 以下）で見分けていたので、メビウスで -12 に沈めた外周が次のステージで戻らなかった → 作った時の印 skirt で見分ける
        foreach (var d in deforms)
        {
            var v = d.mesh.vertices;
            for (int i = 0; i < v.Length; i++) if (!d.skirt[i]) { float h = FloorH(v[i].x * 0.99999f, v[i].z * 0.99999f); if (st == 2 && v[i].x * v[i].x + v[i].z * v[i].z > (R + 0.05f) * (R + 0.05f)) h = -3.2f - d.off; if (st == 3 && v[i].x * v[i].x + v[i].z * v[i].z > (R3 + 0.03f) * (R3 + 0.03f)) h = HideY3 - d.off; v[i].y = (h < -100 ? v[i].y : h) + d.off; }
            d.mesh.vertices = v; d.mesh.RecalculateNormals(); d.mesh.RecalculateBounds();
        }
        foreach (var r in floorRends) r.sharedMaterial = FloorMatFor(st);
        foreach (var g in turnObjs) g.SetActive(st == 2);
        TurnAngle = 0f; if (turnRoot) turnRoot.localRotation = Quaternion.identity; if (turnIn) turnIn.localRotation = Quaternion.identity;
        foreach (var g in arcObjs) g.SetActive(st == 0);
        foreach (var g in iceObjs) g.SetActive(st == 1);
        foreach (var g in spadObjs) g.SetActive(st == 3 && SpadOn);
        ApplyStage3Parts();
        if (pitWall) pitWall.SetActive(false);
        CollapseR = cr0; PitR = pr0; secMask = sm0;
    }

    // 2026-11-28 本人「マップの表示がちゃんとされないことがある」の検査用: 今のステージにあるべき部品が全部あるかを数える
    //   床の頂点の高さが今の FloorH とずれている数・崩落の破片（全部戻っているか）・ステージごとの物の出し分け
    // 今のステージの形と食い違っている頂点の数（stopAt 個で打ち切る）。崩落・穴の状態は呼ぶ側で初期にしてから
    static int BadVerts(int stopAt, out int verts)
    {
        int bad = 0; verts = 0;
        foreach (var d in deforms)
        {
            if (!d.go.activeInHierarchy && !pieces.Exists(pc => pc.go == d.go && !(Stage == 3 && pc.ring >= OuterRing3))) continue;   // 出ていない物（今のステージ用でない物）は見ない
            var v = d.mesh.vertices;
            for (int i = 0; i < v.Length; i++)
            {
                if (d.skirt[i]) continue;   // 側面の下端は作り直しの対象外
                float rr2 = v[i].x * v[i].x + v[i].z * v[i].z;
                float want;
                if (Stage == 2 && rr2 > (R + 0.05f) * (R + 0.05f)) want = -3.2f;
                else if (Stage == 3 && rr2 > (R3 + 0.03f) * (R3 + 0.03f)) want = HideY3;
                else { float h = FloorH(v[i].x * 0.99999f, v[i].z * 0.99999f); if (h < -100) continue; want = h + d.off; }
                verts++;
                if (Mathf.Abs(v[i].y - want) > 0.03f) { bad++; if (bad >= stopAt) return bad; }
            }
        }
        return bad;
    }
    static int BadVerts(int stopAt) { return BadVerts(stopAt, out _); }
    public static string Verify()
    {
        float cr = CollapseR, pr = PitR; int sm = secMask; CollapseR = 1e9f; PitR = 0f; secMask = 0;
        int bad = BadVerts(int.MaxValue, out int verts);
        CollapseR = cr; PitR = pr; secMask = sm;
        int pOn = 0, pOk = 0; foreach (var p in pieces) { if (p.go.activeSelf) pOn++; if (p.go.activeSelf && !p.falling && p.go.transform.localPosition.sqrMagnitude < 1e-4f) pOk++; }
        int ghost = 0; foreach (var tp in turnParts) if (tp.go.activeSelf && tp.ring >= 0 && CollapseR <= RingR[tp.ring] + 0.01f) ghost++;
        int arcOn = 0, iceOn = 0, turnOn = 0;
        foreach (var g in arcObjs) if (g.activeSelf) arcOn++;
        foreach (var g in iceObjs) if (g.activeSelf) iceOn++;
        foreach (var g in turnObjs) if (g.activeSelf) turnOn++;
        string matOk = "1"; foreach (var r in floorRends) { var want = FloorMatFor(Stage); if (r.sharedMaterial != want) matOk = "0"; }
        int spOn = 0; foreach (var g in spadObjs) if (g.activeSelf) spOn++;
        int pWant = 0; foreach (var p in pieces) if (!(Stage == 3 && p.ring >= OuterRing3)) pWant++;
        return "\"stage\":" + Stage + ",\"built\":" + builtStage + ",\"bad\":" + bad + ",\"verts\":" + verts + ",\"pieces\":" + pieces.Count + ",\"pOn\":" + pOn + ",\"pOk\":" + pOk
            + ",\"base\":" + (baseObj && baseObj.activeSelf ? 1 : 0) + ",\"arc\":" + arcOn + ",\"arcN\":" + arcObjs.Count + ",\"ice\":" + iceOn + ",\"iceN\":" + iceObjs.Count
            + ",\"turn\":" + turnOn + ",\"turnN\":" + turnObjs.Count + ",\"mat\":" + matOk + ",\"crOK\":" + (CollapseR > 1e8f ? 1 : 0) + ",\"dbg\":\"" + string.Join(",", secDbg) + "\"" + ",\"secC\":" + SectorsCracked() + ",\"secB\":" + SectorsBroken() + ",\"secMask\":" + secMask + ",\"pitOK\":" + (PitR <= 0f && pitT < 0 ? 1 : 0)
            + ",\"bg\":" + Backdrop.ActiveCount() + ",\"bgN\":" + Backdrop.PartCount + ",\"bgOK\":" + (Backdrop.ColorOk(Stage) ? 1 : 0) + ",\"ghost\":" + ghost + ",\"pitPiece\":" + (pitPiece && pitPiece.activeSelf ? 1 : 0)
            + ",\"spad\":" + spOn + ",\"spadN\":" + spadObjs.Count + ",\"pWant\":" + pWant + ",\"rim\":" + Bowl(RNow).ToString("0.00", System.Globalization.CultureInfo.InvariantCulture) + ",\"rNow\":" + RNow.ToString("0.0", System.Globalization.CultureInfo.InvariantCulture);
    }

    public static GameObject BuildVisual(Materials m)
    {
        mat0 = m; deforms.Clear(); floorRends.Clear(); arcObjs.Clear(); iceObjs.Clear(); turnObjs.Clear(); spadObjs.Clear();
        var root = new GameObject("Arena");
        // 床: 崩れない中央と、最終局面で外から崩れ落ちる輪（1周を8つに分けた破片）
        var floor = MeshKit.Obj("Floor", root.transform, FloorMesh(DipR, SecR0, 0, Mathf.PI * 2), m.Floor);
        floor.GetComponent<MeshRenderer>().receiveShadows = true; Reg(floor); floorRends.Add(floor.GetComponent<MeshRenderer>());
        BuildPit(root.transform, m);
        BuildSectors(root.transform, m);
        pieces.Clear();
        for (int ri = 0; ri < RingR.Length - 1; ri++)
            for (int sg = 0; sg < 8; sg++)
            {
                float a0 = sg * Mathf.PI / 4, a1 = a0 + Mathf.PI / 4;
                var go = MeshKit.Obj("FloorPiece", root.transform, FloorMesh(RingR[ri], RingR[ri + 1], a0, a1), m.Floor);
                go.GetComponent<MeshRenderer>().receiveShadows = true; Reg(go); floorRends.Add(go.GetComponent<MeshRenderer>());
                pieces.Add(new Piece { go = go, ring = ri, center = new Vector3(Mathf.Cos((a0 + a1) / 2), 0, Mathf.Sin((a0 + a1) / 2)) * (RingR[ri] + RingR[ri + 1]) / 2 });
            }
        warnRing = MeshKit.Obj("WarnRing", root.transform, MeshKit.Ring(0.985f, 1.03f, 160), m.Warn);
        warnRing.GetComponent<MeshRenderer>().shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
        warnRing.SetActive(false);
        boardMat = m.AddGlow(new Color(1f, 0.62f, 0.18f, 1f), m.Chevron);
        boardObj = MeshKit.Obj("Board", root.transform, BoardMesh(), boardMat);
        boardObj.GetComponent<MeshRenderer>().shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
        boardObj.SetActive(false); Reg(boardObj, 0.04f);
        var basePlate = MeshKit.Obj("Base", root.transform, MeshKit.Frustum(Edge + 4f, Edge + 2.2f, 3.4f, 128, true), m.Base);
        basePlate.transform.localPosition = new Vector3(0, -6.4f, 0);
        baseObj = basePlate;
        foreach (var d in ArcDeg)
        {
            var arc = MeshKit.Obj("Arc", root.transform, ArcMesh(d), m.Arc); arcObjs.Add(arc);
            MeshKit.Obj("ArcTrim", arc.transform, ArcTrimMesh(d), m.ArcTrim);
        }
        // 丘の氷の帯（滑る）。丘の時だけ出す
        foreach (var band in new[] { new Vector2(10.6f, 12.4f), new Vector2(15.6f, 17.4f) })
        {
            var ice = MeshKit.Obj("IceBand", root.transform, FloorMesh(band.x, band.y, 0, Mathf.PI * 2), m.Ice);
            ice.GetComponent<MeshRenderer>().receiveShadows = true; ice.GetComponent<MeshRenderer>().shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            Reg(ice, 0.03f); iceObjs.Add(ice); ice.SetActive(false);
        }
        // ターンテーブル: 回る円盤の見た目（矢印の輪3本と放射状の線。丸ごと回す。物理は円対称なので高さは変わらない）
        { var tr = new GameObject("Turn"); tr.transform.SetParent(root.transform, false); turnRoot = tr.transform;
          var ti = new GameObject("TurnIn"); ti.transform.SetParent(root.transform, false); turnIn = ti.transform;
          turnParts.Clear();
          // 床の模様は、床の破片（RingR の輪）ごとに別の物にして、その輪が落ちる時に一緒に外す。ring = その模様がのっている床の輪の番号（崩れない中央は -1）
          void Add(GameObject g, int ring) { g.GetComponent<MeshRenderer>().shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off; Reg(g, 0.04f); turnObjs.Add(g); g.SetActive(false); turnParts.Add(new TurnPart { go = g, ring = ring }); }
          void Band(Transform par, float r0, float r1, Material mt, bool rev, int ring) { Add(MeshKit.Obj("TurnBand", par, TurnBandMesh(r0, r1, rev), mt), ring); }
          // 内側の矢印は反時計回り（外側と逆向きの並び）
          Band(turnIn, 5.0f, 6.4f, m.TurnBand, true, -1); Band(turnIn, 7.4f, 8.6f, m.TurnBand, true, -1);
          Band(turnRoot, 13.0f, 14.6f, m.TurnBand, false, 0); Band(turnRoot, 19.0f, 20.6f, m.TurnBand, false, 2);
          // 内と外の境目（ここをまたぐと逆向きに引っぱられる）: 動かない橙の線（輪 0 の上）
          Add(MeshKit.Obj("TurnSplit", root.transform, TurnBandMesh(TurnSplitR - 0.22f, TurnSplitR + 0.22f, false), m.TurnSplit), TurnSplitR > KeepR ? 0 : -1);
          Add(MeshKit.Obj("TurnEdge", root.transform, TurnBandMesh(R - 0.75f, R - 0.05f, false), m.TurnEdge), 3);
          Add(MeshKit.Obj("TurnSpokesIn", turnIn, TurnSpokeMesh(4.4f, TurnSplitR - 0.8f), m.TurnSpoke), -1);
          for (int ri = 0; ri < RingR.Length - 1; ri++)
          {
              float s0 = Mathf.Max(RingR[ri], TurnSplitR + 0.8f), s1 = Mathf.Min(RingR[ri + 1], R - 0.6f);
              if (s1 - s0 > 0.3f) Add(MeshKit.Obj("TurnSpokes" + ri, turnRoot, TurnSpokeMesh(s0, s1), m.TurnSpoke), ri);
          }
        }
        BuildSpeedPads(root.transform, m);
        foreach (var p in Pads)
        {
            float y = BaseH(p.x, p.y);
            var pad = MeshKit.Obj("Pad", root.transform, MeshKit.Frustum(PadR, PadR * 0.94f, 0.1f, 40, true), m.Pad);
            pad.transform.localPosition = new Vector3(p.x, y - 0.03f, p.y);
            foreach (var rr in new[] { 0.66f, 0.33f })
            {
                var slot = MeshKit.Obj("PadSlot", root.transform, MeshKit.Ring(PadR * rr, PadR * (rr + 0.07f), 40), m.PadSlot);
                slot.transform.localPosition = new Vector3(p.x, y + 0.08f, p.y);
            }
        }

        return root;
    }

    // ターンテーブル: 回転の向き（上から見て時計回り）と速さ。床の流れは Step 側
    public const float TurnW = 0.26f;           // 床の回転（rad/s）
    public const float TurnSplitR = 11.0f;     // 内（反時計回り）と外（時計回り）の境目の半径
    public static float TurnDirAt(float r) => r < TurnSplitR ? -1f : 1f;
    public static float TurnAngle;
    public static void TurnUpdate(float dt)
    {
        if (Stage != 2 || !turnRoot) return;
        TurnAngle += TurnW * dt * Mathf.Rad2Deg;
        turnRoot.localRotation = Quaternion.Euler(0, TurnAngle, 0);
        if (turnIn) turnIn.localRotation = Quaternion.Euler(0, -TurnAngle, 0);
    }
    static Mesh TurnBandMesh(float r0, float r1, bool rev)
    {
        int seg = 96, nr = 2;
        var v = new List<Vector3>(); var uv = new List<Vector2>(); var t = new List<int>();
        for (int i = 0; i <= nr; i++)
        {
            float rr = Mathf.Lerp(r0, r1, i / (float)nr);
            for (int j = 0; j <= seg; j++)
            {
                float a = j * Mathf.PI * 2 / seg;
                float x = Mathf.Cos(a) * rr, z = Mathf.Sin(a) * rr;
                v.Add(new Vector3(x, 0.1f, z));
                uv.Add(new Vector2(i / (float)nr, (rev ? seg - j : j) / (float)seg * 48f));
            }
        }
        int W = seg + 1;
        for (int i = 0; i < nr; i++)
            for (int j = 0; j < seg; j++)
            {
                int a = i * W + j, b = a + 1, cc = a + W, d = cc + 1;
                t.Add(a); t.Add(cc); t.Add(b); t.Add(b); t.Add(cc); t.Add(d);
            }
        var m = new Mesh();
        m.SetVertices(v); m.SetUVs(0, uv); m.SetTriangles(t, 0);
        m.RecalculateNormals(); m.RecalculateBounds();
        return m;
    }
    static Mesh TurnSpokeMesh(float rs, float re)
    {
        var mb = new MeshKit.Builder();
        int n = 8; float hw = 0.007f;
        for (int s = 0; s < n; s++)
        {
            float c = s * Mathf.PI * 2 / n, a0 = c - hw, a1 = c + hw;
            int seg = 10;
            for (int k = 0; k < seg; k++)
            {
                float r0 = Mathf.Lerp(rs, re, k / (float)seg), r1 = Mathf.Lerp(rs, re, (k + 1) / (float)seg);
                System.Func<float, float, Vector3> P = (ang, r) => new Vector3(Mathf.Cos(ang) * r, 0.1f, Mathf.Sin(ang) * r);
                mb.Quad(P(a0, r0), P(a0, r1), P(a1, r1), P(a1, r0), Vector2.zero, Vector2.zero, Vector2.zero, Vector2.zero);
            }
        }
        return mb.Mesh();
    }

    // 加速板の輪（床に沿わせる）。UV の u は周、v は内向き
    static Mesh BoostMesh(Vector2 c)
    {
        int seg = 72, nr = 3;
        var v = new List<Vector3>(); var uv = new List<Vector2>(); var t = new List<int>();
        for (int i = 0; i <= nr; i++)
        {
            float rr = Mathf.Lerp(BoostR1, BoostR0, i / (float)nr);
            for (int j = 0; j <= seg; j++)
            {
                float a = j * Mathf.PI * 2 / seg;
                float x = c.x + Mathf.Cos(a) * rr, z = c.y + Mathf.Sin(a) * rr;
                v.Add(new Vector3(x, FloorH(x, z) + 0.035f, z));
                uv.Add(new Vector2(j / (float)seg * 22f, i / (float)nr));
            }
        }
        int W = seg + 1;
        for (int i = 0; i < nr; i++)
            for (int j = 0; j < seg; j++)
            {
                int a = i * W + j, b = a + 1, cc = a + W, d = cc + 1;
                t.Add(a); t.Add(cc); t.Add(b); t.Add(b); t.Add(cc); t.Add(d);
            }
        var m = new Mesh();
        m.SetVertices(v); m.SetUVs(0, uv); m.SetTriangles(t, 0);
        m.RecalculateNormals(); m.RecalculateBounds();
        return m;
    }

    static Mesh FloorMesh(float rMin, float rMax, float aMin, float aMax)
    {
        int seg = Mathf.Max(8, Mathf.RoundToInt(288 * (aMax - aMin) / (Mathf.PI * 2)));
        var all = new List<float>();
        for (float r = 0; r < R - 0.01f; r += 0.4f) all.Add(r);
        all.Add(R); all.Add(R + 0.09f); all.Add(R + 0.18f); all.Add(R + 0.27f); all.Add(R + 0.36f); all.Add(R + 1f); all.Add(Edge);
        var rings = new List<float> { rMin };
        foreach (var r in all) if (r > rMin + 0.01f && r < rMax - 0.01f) rings.Add(r);
        rings.Add(rMax);
        var v = new List<Vector3>(); var uv = new List<Vector2>(); var t = new List<int>();
        for (int i = 0; i < rings.Count; i++)
            for (int j = 0; j <= seg; j++)
            {
                float a = aMin + j * (aMax - aMin) / seg, r = rings[i];
                float x = Mathf.Cos(a) * r, z = Mathf.Sin(a) * r;
                v.Add(new Vector3(x, FloorH(x * 0.99999f, z * 0.99999f), z));
                uv.Add(new Vector2(x / (2 * Edge) + 0.5f, z / (2 * Edge) + 0.5f));
            }
        int W = seg + 1;
        for (int i = 0; i < rings.Count - 1; i++)
            for (int j = 0; j < seg; j++)
            {
                int a = i * W + j, b = a + 1, c = a + W, d = c + 1;
                t.Add(a); t.Add(b); t.Add(c); t.Add(b); t.Add(d); t.Add(c);
            }
        if (rMax >= Edge - 0.01f)
        {
            int top0 = v.Count;
            Vector2 wuv = new Vector2((R + 0.7f) / (2 * Edge) + 0.5f, 0.5f);
            for (int j = 0; j <= seg; j++)
            {
                float a = aMin + j * (aMax - aMin) / seg;
                float x = Mathf.Cos(a) * Edge, z = Mathf.Sin(a) * Edge;
                v.Add(new Vector3(x, BaseH(x * 0.9999f, z * 0.9999f), z)); uv.Add(wuv);
                v.Add(new Vector3(x * 1.03f, -3.4f, z * 1.03f)); uv.Add(wuv);
            }
            for (int j = 0; j < seg; j++)
            {
                int a = top0 + j * 2, b = a + 1, c = a + 2, d = a + 3;
                t.Add(a); t.Add(b); t.Add(c); t.Add(b); t.Add(d); t.Add(c);
            }
        }
        var mesh = new Mesh { indexFormat = UnityEngine.Rendering.IndexFormat.UInt32 };
        mesh.SetVertices(v); mesh.SetUVs(0, uv); mesh.SetTriangles(t, 0);
        mesh.RecalculateNormals(); mesh.RecalculateBounds();
        return mesh;
    }

    // 弧の台の角に付く鋼の枠（見た目だけ。高さ・当たりは変えない）
    static Mesh ArcTrimMesh(float deg)
    {
        float c = deg * Mathf.Deg2Rad, w = 0.09f; int n = 22;
        var ci = new List<CombineInstance>();
        void Bar(float r, float y, float dr, float dy)
        {
            var rows = new Vector3[n + 1][];
            for (int i = 0; i <= n; i++)
            {
                float a = c - ArcHalf + 2 * ArcHalf * i / n; Vector3 q(float rr, float yy) => new Vector3(Mathf.Cos(a) * rr, yy, Mathf.Sin(a) * rr);
                rows[i] = new[] { q(r - dr, y - dy), q(r - dr, y + dy), q(r + dr, y + dy), q(r + dr, y - dy) };
            }
            for (int s = 0; s < 4; s++) ci.Add(new CombineInstance { mesh = MeshKit.LoftStrip(rows, s, (s + 1) % 4, true), transform = Matrix4x4.identity });
        }
        Bar(ArcR0 + 0.02f, Bowl(ArcR0) + ArcH - 0.03f, 0.05f, w * 0.5f); Bar(ArcR1 - 0.02f, Bowl(ArcR1) + ArcH - 0.03f, 0.05f, w * 0.5f);
        Bar(ArcR0 - 0.02f, Bowl(ArcR0) + 0.06f, 0.05f, 0.07f); Bar(ArcR1 + 0.02f, Bowl(ArcR1) + 0.06f, 0.05f, 0.07f);
        // 側面の縦の当て板
        for (int k = 0; k <= 6; k++)
        {
            float a = c + Mathf.Lerp(-ArcHalf + 0.012f, ArcHalf - 0.012f, k / 6f);
            foreach (var r in new[] { ArcR0, ArcR1 })
            {
                var g = Matrix4x4.TRS(new Vector3(Mathf.Cos(a) * r, Bowl(r) + ArcH * 0.5f, Mathf.Sin(a) * r), Quaternion.Euler(0, -a * Mathf.Rad2Deg, 0), Vector3.one);
                ci.Add(new CombineInstance { mesh = MeshKit.Box(new Vector3(0.07f, ArcH, 0.1f)), transform = g });
            }
        }
        var mesh = new Mesh(); mesh.CombineMeshes(ci.ToArray(), true, true); mesh.RecalculateBounds();
        return mesh;
    }

    static Mesh ArcMesh(float deg)
    {
        float c = deg * Mathf.Deg2Rad;
        var mb = new MeshKit.Builder();
        int n = 22;
        System.Func<float, float, float, Vector3> P = (ang, r, y) => new Vector3(Mathf.Cos(ang) * r, y, Mathf.Sin(ang) * r);
        var side = new Vector2(0.06f, 0.5f);
        for (int i = 0; i < n; i++)
        {
            float a0 = c - ArcHalf + 2 * ArcHalf * i / n, a1 = c - ArcHalf + 2 * ArcHalf * (i + 1) / n;
            int nr = 3;
            for (int k = 0; k < nr; k++)
            {
                float r0 = Mathf.Lerp(ArcR0, ArcR1, k / (float)nr), r1 = Mathf.Lerp(ArcR0, ArcR1, (k + 1) / (float)nr);
                Vector2 uvA = new Vector2(i / (float)n, k / (float)nr), uvB = new Vector2((i + 1f) / n, (k + 1f) / nr);
                mb.Quad(P(a0, r0, Bowl(r0) + ArcH), P(a0, r1, Bowl(r1) + ArcH), P(a1, r1, Bowl(r1) + ArcH), P(a1, r0, Bowl(r0) + ArcH),
                    uvA, new Vector2(uvA.x, uvB.y), uvB, new Vector2(uvB.x, uvA.y));
            }
            mb.Quad(P(a0, ArcR1, Bowl(ArcR1) - 0.3f), P(a0, ArcR1, Bowl(ArcR1) + ArcH), P(a1, ArcR1, Bowl(ArcR1) + ArcH), P(a1, ArcR1, Bowl(ArcR1) - 0.3f), side, side, side, side);
            mb.Quad(P(a1, ArcR0, Bowl(ArcR0) - 0.3f), P(a1, ArcR0, Bowl(ArcR0) + ArcH), P(a0, ArcR0, Bowl(ArcR0) + ArcH), P(a0, ArcR0, Bowl(ArcR0) - 0.3f), side, side, side, side);
        }
        float e0 = c - ArcHalf, e1 = c + ArcHalf;
        mb.Quad(P(e0, ArcR0, Bowl(ArcR0) - 0.3f), P(e0, ArcR0, Bowl(ArcR0) + ArcH), P(e0, ArcR1, Bowl(ArcR1) + ArcH), P(e0, ArcR1, Bowl(ArcR1) - 0.3f), side, side, side, side);
        mb.Quad(P(e1, ArcR1, Bowl(ArcR1) - 0.3f), P(e1, ArcR1, Bowl(ArcR1) + ArcH), P(e1, ArcR0, Bowl(ArcR0) + ArcH), P(e1, ArcR0, Bowl(ArcR0) - 0.3f), side, side, side, side);
        return mb.Mesh();
    }
}
