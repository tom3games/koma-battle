using System.Collections.Generic;
using UnityEngine;

// 2026-11-29 ステージの背景「地下闘技場」（本人が案Aに決定。廃坑を改造した円形の観覧席）。
//   試合場のまわりをコンクリートの段々の観覧席が囲み、上ほど暗い。壁に太い配管・鉄骨の梁・黄黒の警告帯、オレンジの作業灯、点滅する赤い回転灯。
//   天井は見えないほど高く、吊り照明の光の筋。試合場の真下は底の見えない縦穴。
//   ステージごとの色: ボウル=鉄と錆のオレンジ・丘=コンクリートと青白い蛍光灯・ターンテーブル=水色の光が走る機械室
//   守る事: 試合場より暗く彩度低め（コマが埋もれない）／ほぼ動かさない（赤い回転灯の点滅だけ）／頂点色の静的な形だけ（スマホで軽い・影なし）
public static class Backdrop
{
    // 数字の調整はここ
    const int Seg = 72;                       // 周の分割
    const float RIn = 29f, Step = 1.7f, Rise = 1.1f, Y0 = -1.5f;   // 観覧席: 試合場の縁（24.1）の外 29m から 14段
    const int Steps = 14;
    const float WallH0 = 13.9f, WallH1 = 52f;

    static readonly Color[] StructTint = { new Color(1.2f, 0.96f, 0.72f), new Color(0.72f, 0.83f, 1f), new Color(0.56f, 0.86f, 1f), new Color(0.86f, 0.88f, 0.92f) };
    static readonly Color[] LampTint = { new Color(1f, 0.55f, 0.16f), new Color(0.82f, 0.92f, 1f), new Color(0.3f, 0.92f, 1f), new Color(0.92f, 0.95f, 1f) };

    static Material structM, lampM, haloM, redM, coneM, redLampM;
    static readonly List<GameObject> parts = new List<GameObject>();
    static int stageNow = -1;

    public static int PartCount => parts.Count;
    public static int ActiveCount() { int n = 0; foreach (var g in parts) if (g && g.activeSelf) n++; return n; }
    public static bool ColorOk(int st) => structM && stageNow == st && structM.color == StructTint[Mathf.Clamp(st, 0, 3)] && lampM.color == LampTint[Mathf.Clamp(st, 0, 3)];

    // 頂点色つきの面を溜めて 1 つのメッシュにする（影・法線なしの静的な形）
    class VB
    {
        public List<Vector3> v = new List<Vector3>(); public List<Color> c = new List<Color>(); public List<int> t = new List<int>();
        public void Quad(Vector3 a, Vector3 b, Vector3 cc, Vector3 d, Color col, Color? colTop = null)
        {
            int i = v.Count; v.Add(a); v.Add(b); v.Add(cc); v.Add(d);
            Color top = colTop ?? col; c.Add(col); c.Add(top); c.Add(top); c.Add(col);
            t.Add(i); t.Add(i + 1); t.Add(i + 2); t.Add(i); t.Add(i + 2); t.Add(i + 3);
        }
        public Mesh Mesh() { var m = new Mesh { indexFormat = UnityEngine.Rendering.IndexFormat.UInt32 }; m.SetVertices(v); m.SetColors(c); m.SetTriangles(t, 0); m.RecalculateBounds(); return m; }
    }
    // 中心を向いた柱・箱（見える4面だけ）。r=手前の面の半径 w=幅 d=奥行き
    static void BoxR(VB b, float a, float r, float y0, float y1, float w, float d, float v)
    {
        float h0 = w * 0.5f / r, h1 = w * 0.5f / (r + d); Color f0 = G(v * 0.55f), f1 = G(v), s0 = G(v * 0.3f), s1 = G(v * 0.5f);
        b.Quad(P(a - h0, r, y0), P(a - h0, r, y1), P(a + h0, r, y1), P(a + h0, r, y0), f0, f1);
        b.Quad(P(a - h1, r + d, y0), P(a - h1, r + d, y1), P(a - h0, r, y1), P(a - h0, r, y0), s0, s1);
        b.Quad(P(a + h0, r, y0), P(a + h0, r, y1), P(a + h1, r + d, y1), P(a + h1, r + d, y0), s0, s1);
        b.Quad(P(a - h0, r, y1), P(a - h1, r + d, y1), P(a + h1, r + d, y1), P(a + h0, r, y1), G(v * 1.4f), G(v));
        float e = 0.06f / r; foreach (var sg in new[] { -1f, 1f }) b.Quad(P(a + sg * h0 - e, r - 0.01f, y0), P(a + sg * h0 - e, r - 0.01f, y1), P(a + sg * h0 + e, r - 0.01f, y1), P(a + sg * h0 + e, r - 0.01f, y0), f1, G(v * 1.5f));
    }
    static float Hash(int a, int b) { unchecked { uint h = (uint)(a * 374761393 + b * 668265263); h = (h ^ (h >> 13)) * 1274126177u; return ((h ^ (h >> 16)) & 0xffff) / 65535f; } }
    static Vector3 P(float ang, float r, float y) => new Vector3(Mathf.Cos(ang) * r, y, Mathf.Sin(ang) * r);
    static Color G(float v, float tr = 0f, float tg = 0f, float tb = 0f) => new Color(v + tr, v + tg, v + tb, 1f);

    // 光の筋の縦のぼかし（下の端を消して、床に光の輪を作らない）
    static Texture2D FadeTex()
    {
        var t = new Texture2D(1, 64, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp };
        for (int y = 0; y < 64; y++) { float v = y / 63f; t.SetPixel(0, y, new Color(1f, 1f, 1f, Mathf.SmoothStep(0f, 1f, (v - 0.12f) / 0.55f))); }
        t.Apply(); return t;
    }
    static GameObject Add(string name, Transform parent, Mesh mesh, Material mat)
    {
        var g = MeshKit.Obj(name, parent, mesh, mat);
        var r = g.GetComponent<MeshRenderer>(); r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off; r.receiveShadows = false;
        parts.Add(g); return g;
    }

    public static void Build(Materials m)
    {
        parts.Clear();
        var root = new GameObject("Backdrop").transform;
        var sh = Resources.Load<Shader>("KomaVertexUnlit");
        structM = new Material(sh); lampM = new Material(sh);
        haloM = m.AddGlow(new Color(1f, 0.55f, 0.16f, 1f), m.Dot); redM = m.AddGlow(new Color(1f, 0.1f, 0.06f, 1f), m.Dot);
        coneM = m.AddGlow(new Color(0.9f, 0.95f, 1f, 1f), FadeTex()); coneM.SetColor("_TintColor", new Color(0.8f, 0.9f, 1f, 1f) * 0.05f);
        redLampM = new Material(sh);
        float da = Mathf.PI * 2 / Seg;

        // ---- 観覧席（段々）: 段の角が明るく、奥が暗い。座席・人影・手すり ----
        var st = new VB(); var pl = new VB(); var sl = new VB();
        for (int i = 0; i < Steps; i++)
        {
            float f = Mathf.Lerp(1f, 0.5f, i / (float)(Steps - 1));
            float r0 = RIn + i * Step, r1 = r0 + Step, y = Y0 + i * Rise, y1 = y + Rise;
            for (int s = 0; s < Seg; s++)
            {
                float a0 = s * da, a1 = a0 + da;
                bool aisle = s % 9 == 0;
                float n = (Hash(s, i) - 0.5f) * 0.03f;
                float tread = (aisle ? 0.36f : 0.24f) * f + n * f, riser = (aisle ? 0.22f : 0.13f) * f + n * f * 0.6f;
                st.Quad(P(a0, r0 + 0.12f, y), P(a0, r1, y), P(a1, r1, y), P(a1, r0 + 0.12f, y), G(tread), G(tread * 0.45f));
                st.Quad(P(a0, r0, y), P(a0, r0 + 0.12f, y), P(a1, r0 + 0.12f, y), P(a1, r0, y), G(tread * 1.7f));   // 段の角
                st.Quad(P(a0, r1, y), P(a0, r1, y1), P(a1, r1, y1), P(a1, r1, y), G(riser * 0.5f), G(riser));
                // 階段の足元の小さな灯り
                if (aisle && i % 2 == 1) { Vector3 c = P(a0 + da * 0.5f, r1 - 0.02f, y + 0.35f), tn = new Vector3(-Mathf.Sin(a0 + da * 0.5f), 0, Mathf.Cos(a0 + da * 0.5f)) * 0.3f; sl.Quad(c - tn, c - tn + Vector3.up * 0.1f, c + tn + Vector3.up * 0.1f, c + tn, G(0.5f)); }
            }
            // 座席（背もたれ・座面）と人影
            int cnt = Mathf.RoundToInt(2 * Mathf.PI * (r0 + 1f) / 1.05f);
            for (int k = 0; k < cnt; k++)
            {
                float a = (k + 0.5f) * 2 * Mathf.PI / cnt; int s = (int)(a / da);
                if (s % 9 == 0) continue;
                float h = Hash(k, i + 300); if (h < 0.05f) continue;   // 抜けた席
                float w = 0.4f / r0, sd = f * (0.85f + 0.3f * Hash(k, i + 31));
                st.Quad(P(a - w, r0 + 1.15f, y + 0.45f), P(a - w, r0 + 1.3f, y + 1.0f), P(a + w, r0 + 1.3f, y + 1.0f), P(a + w, r0 + 1.15f, y + 0.45f), G(0.1f * sd), G(0.26f * sd));
                st.Quad(P(a - w, r0 + 0.7f, y + 0.45f), P(a - w, r0 + 1.15f, y + 0.47f), P(a + w, r0 + 1.15f, y + 0.47f), P(a + w, r0 + 0.7f, y + 0.45f), G(0.3f * sd), G(0.12f * sd));
                float crowd = 0.42f + 0.3f * (Hash(s / 3, i / 3 + 70) - 0.5f);
                if (Hash(k, i + 55) < crowd)
                {
                    // 座った人の影: 肩から上。頭と肩の上の縁だけ灯りを受ける
                    float q = Hash(k, i + 91), rr = r0 + 0.85f, yy = y + 0.45f + (q > 0.94f ? 0.45f : 0f), ht = 0.62f + 0.12f * Hash(k, i + 12), wm = 0.29f / rr;
                    Color lo = new Color(0.06f + 0.05f * q, 0.06f, 0.065f + 0.04f * (1f - q), 1f) * sd, hi = new Color(0.27f + 0.1f * q, 0.26f, 0.26f + 0.08f * (1f - q), 1f) * sd; lo.a = hi.a = 1f;
                    pl.Quad(P(a - wm * 0.8f, rr, yy), P(a - wm, rr, yy + ht * 0.8f), P(a + wm, rr, yy + ht * 0.8f), P(a + wm * 0.8f, rr, yy), lo, Color.Lerp(lo, hi, 0.6f));
                    pl.Quad(P(a - wm, rr, yy + ht * 0.8f), P(a - wm * 0.55f, rr, yy + ht), P(a + wm * 0.55f, rr, yy + ht), P(a + wm, rr, yy + ht * 0.8f), Color.Lerp(lo, hi, 0.6f), hi);
                    float hd = wm * 0.48f, hy = yy + ht + 0.02f;
                    pl.Quad(P(a - hd * 0.7f, rr - 0.03f, hy), P(a - hd, rr - 0.03f, hy + 0.17f), P(a + hd, rr - 0.03f, hy + 0.17f), P(a + hd * 0.7f, rr - 0.03f, hy), lo);
                    pl.Quad(P(a - hd, rr - 0.03f, hy + 0.17f), P(a - hd * 0.55f, rr - 0.03f, hy + 0.32f), P(a + hd * 0.55f, rr - 0.03f, hy + 0.32f), P(a + hd, rr - 0.03f, hy + 0.17f), lo, hi * 1.1f);
                }
            }
        }
        // 階段の手すり（通路の両脇）
        for (int s = 0; s < Seg; s += 9)
            foreach (var a in new[] { s * da, (s + 1) * da })
                for (int i = 0; i < Steps; i++)
                {
                    float r0 = RIn + i * Step + 0.2f, y = Y0 + i * Rise, f = Mathf.Lerp(1f, 0.5f, i / (float)Steps), t1 = 0.05f / r0;
                    st.Quad(P(a - t1, r0, y), P(a - t1, r0, y + 1.1f), P(a + t1, r0, y + 1.1f), P(a + t1, r0, y), G(0.12f * f), G(0.34f * f));
                    if (i < Steps - 1) st.Quad(P(a - t1, r0, y + 1.02f), P(a - t1, r0 + Step, y + Rise + 1.02f), P(a + t1, r0 + Step, y + Rise + 1.02f), P(a + t1, r0, y + 1.02f), G(0.4f * f), G(0.4f * f));
                }
        // 観覧席の手前の低い壁（試合場との境）。板の継ぎ目・上に警告帯・手すり
        float rb = RIn - 0.8f;
        for (int s = 0; s < Seg; s++)
        {
            float a0 = s * da, a1 = a0 + da; bool yel = (s / 2) % 2 == 0;
            st.Quad(P(a0, rb, Y0 - 7f), P(a0, rb, Y0 + 0.3f), P(a1, rb, Y0 + 0.3f), P(a1, rb, Y0 - 7f), G(0.03f), G(0.1f));
            st.Quad(P(a0, rb, Y0 + 0.3f), P(a0, rb, Y0 + 0.85f), P(a1, rb, Y0 + 0.85f), P(a1, rb, Y0 + 0.3f), yel ? new Color(0.34f, 0.27f, 0.05f) : G(0.04f), yel ? new Color(0.42f, 0.34f, 0.07f) : G(0.06f));
            st.Quad(P(a0, rb, Y0 + 0.85f), P(a0, rb + 0.5f, Y0 + 0.88f), P(a1, rb + 0.5f, Y0 + 0.88f), P(a1, rb, Y0 + 0.85f), G(0.36f), G(0.2f));
            BoxR(st, a0, rb, Y0 - 7f, Y0 + 0.85f, 0.35f, 0.18f, 0.12f);
            float tp = 0.04f / rb;
            st.Quad(P(a0 - tp, rb + 0.2f, Y0 + 0.85f), P(a0 - tp, rb + 0.2f, Y0 + 1.75f), P(a0 + tp, rb + 0.2f, Y0 + 1.75f), P(a0 + tp, rb + 0.2f, Y0 + 0.85f), G(0.14f), G(0.32f));
            foreach (var hy in new[] { 1.25f, 1.7f }) st.Quad(P(a0, rb + 0.2f, Y0 + hy), P(a0, rb + 0.2f, Y0 + hy + 0.07f), P(a1, rb + 0.2f, Y0 + hy + 0.07f), P(a1, rb + 0.2f, Y0 + hy), G(0.18f), G(0.36f));
        }
        Add("Terraces", root, st.Mesh(), structM); Add("Crowd", root, pl.Mesh(), structM); Add("StepLights", root, sl.Mesh(), lampM);

        // ---- 外壁: パネル・柱・窓・配管・警告帯 ----
        var wl = new VB();
        float rw = RIn + Steps * Step - 0.2f;
        for (int s = 0; s < Seg; s++)
        {
            float a0 = s * da, a1 = a0 + da, g = da * 0.03f;
            for (int k = 0; k < 6; k++)
            {
                float y0 = Mathf.Lerp(WallH0, WallH1, k / 6f), y1 = Mathf.Lerp(WallH0, WallH1, (k + 1) / 6f);
                float n = (Hash(s / 2, k + 40) - 0.5f) * 0.03f, c0 = 0.15f * Mathf.Lerp(1f, 0.35f, k / 6f) + n, c1 = 0.15f * Mathf.Lerp(1f, 0.35f, (k + 1) / 6f) + n;
                wl.Quad(P(a0, rw, y0), P(a0, rw, y1), P(a1, rw, y1), P(a1, rw, y0), G(c0 * 0.8f), G(c1));
                wl.Quad(P(a0, rw - 0.04f, y0), P(a0, rw - 0.04f, y0 + 0.16f), P(a1, rw - 0.04f, y0 + 0.16f), P(a1, rw - 0.04f, y0), G(c0 * 0.4f));
                if (s % 2 == 0) wl.Quad(P(a0 - g, rw - 0.04f, y0), P(a0 - g, rw - 0.04f, y1), P(a0 + g, rw - 0.04f, y1), P(a0 + g, rw - 0.04f, y0), G(c0 * 0.4f));
            }
            // 黄黒の警告帯（壁の足元。くすませて細く）
            bool yel = (s / 2) % 2 == 0;
            wl.Quad(P(a0, rw - 0.06f, WallH0 + 0.1f), P(a0, rw - 0.06f, WallH0 + 0.75f), P(a1, rw - 0.06f, WallH0 + 0.75f), P(a1, rw - 0.06f, WallH0 + 0.1f), yel ? new Color(0.27f, 0.21f, 0.05f) : G(0.035f), yel ? new Color(0.33f, 0.26f, 0.06f) : G(0.05f));
        }
        // 太い柱（8本）と、その間の見物用の窓
        for (int p = 0; p < 8; p++)
        {
            float a = (p + 0.5f) * Mathf.PI * 2 / 8;
            BoxR(wl, a, rw - 2.2f, WallH0 - 2.2f, WallH1, 2.6f, 2.2f, 0.17f);
            BoxR(wl, a, rw - 2.5f, WallH0 - 2.2f, WallH0 - 0.2f, 3.4f, 2.5f, 0.2f);
            BoxR(wl, a, rw - 2.45f, 23f, 23.8f, 3.2f, 2.4f, 0.2f);
            float aw = p * Mathf.PI * 2 / 8;
            BoxR(wl, aw, rw - 0.7f, 15.6f, 19.6f, 10.4f, 0.7f, 0.13f);
            for (int k = 0; k < 4; k++)
            {
                float x0 = -4.8f + k * 2.45f, x1 = x0 + 2.2f; float q = Hash(p, k + 7);
                Color gl = new Color(0.46f, 0.42f, 0.34f) * (0.5f + 0.7f * q), gt = gl * 1.5f; gl.a = gt.a = 1f;
                wl.Quad(P(aw + x0 / rw, rw - 0.75f, 16.1f), P(aw + x0 / rw, rw - 0.75f, 18.9f), P(aw + x1 / rw, rw - 0.75f, 18.9f), P(aw + x1 / rw, rw - 0.75f, 16.1f), gl, gt);
                for (int m2 = 0; m2 < 2; m2++)
                {
                    if (Hash(p * 9 + k, m2 + 3) < 0.45f) continue;   // 窓の中の人影
                    float xm = x0 + 0.6f + m2 * 0.95f, hw = 0.3f; Color bk = G(0.03f);
                    wl.Quad(P(aw + (xm - hw) / rw, rw - 0.8f, 16.1f), P(aw + (xm - hw) / rw, rw - 0.8f, 17.1f), P(aw + (xm + hw) / rw, rw - 0.8f, 17.1f), P(aw + (xm + hw) / rw, rw - 0.8f, 16.1f), bk);
                    wl.Quad(P(aw + (xm - 0.16f) / rw, rw - 0.8f, 17.15f), P(aw + (xm - 0.13f) / rw, rw - 0.8f, 17.5f), P(aw + (xm + 0.13f) / rw, rw - 0.8f, 17.5f), P(aw + (xm + 0.16f) / rw, rw - 0.8f, 17.15f), bk);
                }
            }
        }
        // 輪の鉄骨（吊り照明の枠）: 上下の弦材と筋かい
        for (int s = 0; s < Seg; s++)
        {
            float a0 = s * da, a1 = a0 + da, am = a0 + da * 0.5f, rt = 40f, w = 0.1f;
            foreach (var hy in new[] { 23f, 24.8f }) wl.Quad(P(a0, rt, hy), P(a0, rt, hy + 0.28f), P(a1, rt, hy + 0.28f), P(a1, rt, hy), G(0.07f), G(0.15f));
            float t1 = w / rt;
            wl.Quad(P(a0 - t1, rt, 23.2f), P(am - t1, rt, 24.9f), P(am + t1, rt, 24.9f), P(a0 + t1, rt, 23.2f), G(0.09f), G(0.12f));
            wl.Quad(P(a1 - t1, rt, 23.2f), P(am - t1, rt, 24.9f), P(am + t1, rt, 24.9f), P(a1 + t1, rt, 23.2f), G(0.09f), G(0.12f));
        }
        // 横の太い配管（3本）と縦の配管（12本）
        foreach (var hy in new[] { 21f, 28.5f, 36f })
            for (int s = 0; s < Seg; s++)
            {
                float a0 = s * da, a1 = a0 + da, f = Mathf.Lerp(1f, 0.35f, (hy - WallH0) / (WallH1 - WallH0));
                wl.Quad(P(a0, rw - 0.5f, hy), P(a0, rw - 0.5f, hy + 1.5f), P(a1, rw - 0.5f, hy + 1.5f), P(a1, rw - 0.5f, hy), G(0.2f * f), G(0.1f * f));
                wl.Quad(P(a0, rw - 0.5f, hy + 1.5f), P(a0, rw - 0.5f, hy + 1.9f), P(a1, rw - 0.5f, hy + 1.9f), P(a1, rw - 0.5f, hy + 1.5f), G(0.36f * f));
            }
        for (int p = 0; p < 12; p++)
        {
            float a = (p + 0.5f) * Mathf.PI * 2 / 12, w = 0.016f;
            wl.Quad(P(a - w, rw - 0.6f, WallH0), P(a - w, rw - 0.6f, WallH1 - 4f), P(a + w, rw - 0.6f, WallH1 - 4f), P(a + w, rw - 0.6f, WallH0), G(0.17f), G(0.07f));
            wl.Quad(P(a - w * 1.2f, rw - 0.62f, WallH0), P(a - w * 1.2f, rw - 0.62f, WallH1 - 4f), P(a - w * 0.5f, rw - 0.62f, WallH1 - 4f), P(a - w * 0.5f, rw - 0.62f, WallH0), G(0.32f), G(0.1f));
        }
        Add("Wall", root, wl.Mesh(), structM);

        // ---- 天井の鉄骨の梁（見えないほど高い）。放射状 16 本と輪 3 本 ----
        var bm = new VB();
        for (int b = 0; b < 16; b++)
        {
            float a = b * Mathf.PI * 2 / 16; float hw = 0.012f;
            bm.Quad(P(a - hw, 6f, 52f), P(a - hw, rw, 52f), P(a + hw, rw, 52f), P(a + hw, 6f, 52f), G(0.045f), G(0.03f));
        }
        foreach (var rr in new[] { 20f, 36f, rw - 0.5f })
            for (int s = 0; s < Seg; s++) { float a0 = s * da, a1 = a0 + da; bm.Quad(P(a0, rr, 51.5f), P(a0, rr, 53f), P(a1, rr, 53f), P(a1, rr, 51.5f), G(0.04f)); }
        Add("Beams", root, bm.Mesh(), structM);

        // ---- 試合場の真下: 底の見えない縦穴 ----
        var shf = new VB(); float rs = Arena.Edge + 3.9f;
        for (int k = 0; k < 14; k++)
        {
            float y0 = -3.4f - k * 5.5f, y1 = y0 - 5.5f, c0 = 0.14f * Mathf.Pow(0.66f, k), c1 = 0.14f * Mathf.Pow(0.66f, k + 1);
            for (int s = 0; s < Seg; s++)
            {
                float a0 = s * da, a1 = a0 + da; float n = (Hash(s, k + 90) - 0.5f) * 0.02f * Mathf.Pow(0.62f, k);
                shf.Quad(P(a0, rs, y0), P(a0, rs, y1), P(a1, rs, y1), P(a1, rs, y0), G(c0 + n), G(c1 + n));
            }
            if (k % 2 == 0) for (int s = 0; s < Seg; s++) { float a0 = s * da, a1 = a0 + da; shf.Quad(P(a0, rs - 0.1f, y0 - 0.3f), P(a0, rs - 0.1f, y0 - 0.9f), P(a1, rs - 0.1f, y0 - 0.9f), P(a1, rs - 0.1f, y0 - 0.3f), G(0.12f * Mathf.Pow(0.62f, k))); }
        }
        Add("Shaft", root, shf.Mesh(), structM);

        // ---- 作業灯（オレンジ・ステージで色が変わる）と点滅する赤い回転灯 ----
        var lq = new VB(); var hq = new VB(); var rq = new VB(); var rh = new VB(); var pq = new VB();
        // 作業灯: 観覧席の上に立つ支柱の先（カメラの普通の高さに入る）16 本 + 壁の高い所 12 灯
        for (int i = 0; i < 16; i++)
        {
            float a = (i + 0.5f) * Mathf.PI * 2 / 16, row = 5 + (i % 3) * 3; float rr = RIn + row * Step + 0.6f, yy = Y0 + row * Rise + Rise;
            // 支柱
            Vector3 c0 = P(a, rr, yy); Vector3 tan = new Vector3(-Mathf.Sin(a), 0, Mathf.Cos(a)) * 0.12f;
            pq.Quad(c0 - tan, c0 - tan + Vector3.up * 3.2f, c0 + tan + Vector3.up * 3.2f, c0 + tan, G(0.07f), G(0.16f));
            Quad2(pq, a, rr, yy + 3.5f, 2.7f, 1.35f, G(0.09f)); Quad2(lq, a, rr - 0.1f, yy + 3.5f, 2.2f, 0.9f, Color.white);
            for (int b = -1; b <= 1; b++) BoxR(pq, a + b * 0.55f / rr, rr - 0.16f, yy + 3.05f, yy + 3.95f, 0.06f, 0.05f, 0.1f);   // 灯りの前の格子
            Quad2(hq, a, rr - 0.4f, yy + 3.5f, 11f, 7f, Color.white);
            Quad2(hq, a, rr - 0.3f, yy + 0.2f, 15f, 5f, Color.white);   // 観覧席に落ちるあかり溜まり
        }
        for (int i = 0; i < 12; i++)
        {
            float a = (i + 0.5f) * Mathf.PI * 2 / 12 + 0.12f; float y = i % 2 == 0 ? 19f : 27f;
            Quad2(pq, a, rw - 0.85f, y, 3.2f, 1.4f, G(0.08f)); Quad2(lq, a, rw - 0.9f, y, 2.6f, 0.9f, Color.white);
            Quad2(hq, a, rw - 1.2f, y, 12f, 8f, Color.white);
        }
        for (int i = 0; i < 6; i++)
        {
            float a = i * Mathf.PI * 2 / 6 + 0.35f;
            Quad2(rq, a, rw - 1.0f, 14.6f, 0.6f, 0.6f, Color.white);
            Quad2(rh, a, rw - 1.3f, 14.6f, 7f, 7f, Color.white);
        }
        Add("WorkPosts", root, pq.Mesh(), structM);
        Add("WorkLamps", root, lq.Mesh(), lampM); Add("WorkHalos", root, hq.Mesh(), haloM);
        Add("RedLamps", root, rq.Mesh(), redLampM); Add("RedHalos", root, rh.Mesh(), redM);

        // ---- 吊り照明と光の筋（ほこりが少し光る程度） ----
        for (int i = 0; i < 5; i++)
        {
            float a = i * Mathf.PI * 2 / 5 + 0.6f, r = 11f + (i % 2) * 7f;
            var cone = Add("LightShaft", root, MeshKit.Frustum(6.5f, 0.7f, 38f, 20, false), coneM);
            cone.transform.position = P(a, r, 6f);
            var lamp = new VB(); Quad2(lamp, a, r, 44.4f, 1.6f, 0.5f, Color.white, true);
            var lg = Add("HangLamp", root, lamp.Mesh(), lampM); lg.transform.position = Vector3.zero;
        }
        SetStage(0);
    }

    // 向きは中心を向く縦の板（顔を中心へ）。flat=true なら水平の板
    static void Quad2(VB b, float ang, float r, float y, float w, float h, Color col, bool flat = false)
    {
        Vector3 c = P(ang, r, y), tan = new Vector3(-Mathf.Sin(ang), 0, Mathf.Cos(ang)) * w * 0.5f;
        Vector3 up = flat ? new Vector3(Mathf.Cos(ang), 0, Mathf.Sin(ang)) * h * 0.5f : Vector3.up * h * 0.5f;
        b.Quad(c - tan - up, c - tan + up, c + tan + up, c + tan - up, col);
    }

    public static void SetStage(int st)
    {
        st = Mathf.Clamp(st, 0, 3); stageNow = st;
        if (structM == null) return;
        structM.color = StructTint[st];
        lampM.color = LampTint[st] * 1.05f; lampM.color = LampTint[st];
        haloM.SetColor("_TintColor", LampTint[st] * (st == 0 ? 0.42f : 0.34f));
        foreach (var g in parts) if (g) g.SetActive(true);
    }

    // 赤い回転灯の点滅（背景で動くのはこれだけ）
    public static void Tick(float t)
    {
        if (redM == null) return;
        float k = Mathf.Repeat(t * 0.9f, 1f); float pulse = k < 0.5f ? Mathf.Sin(k * Mathf.PI * 2f) : 0f;
        redM.SetColor("_TintColor", new Color(1f, 0.1f, 0.06f, 1f) * (0.02f + 0.3f * Mathf.Max(0f, pulse)));
        redLampM.color = Color.Lerp(new Color(0.25f, 0.03f, 0.02f), new Color(1f, 0.2f, 0.12f), Mathf.Max(0f, pulse));
    }
}
