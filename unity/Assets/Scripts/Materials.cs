using UnityEngine;

// 素材（Resources の元の素材を複製して色と模様をつける）。模様はコードで描く
// 美術の方向（2026-11-25 本人「デザインのオモチャ感。AI量産感がすごい」）:
//   主役＝金属を削り出したコマ。床は暗い黒鉄の削り出し（同心の細い溝・板の継ぎ目・はげた白線）、真上の強い照明で中央だけ明るい。
//   色みは「黒鉄の地・鋼の灰・各チームの色を1つ（くすませる）」。原色の多用、つるっとした単色、意味のない光の円は使わない。
public class Materials
{
    Material std, stdE, vtx, add, alpha, metalM, floorM;
    Texture2D Detail;
    public Material Floor, Floor2, Floor3, Floor4, TurnBand, TurnSpoke, TurnSplit, TurnEdge, ArcTrim, Ice, Base, Arc, Pad, PadSlot, Boost, Sky, Line, Stands, Truss, Warn;
    public Texture2D Dot, Sweep, Brushed, Worn, Chevron, Funnel;

    public Materials()
    {
        std = Resources.Load<Material>("M_Std");
        stdE = Resources.Load<Material>("M_StdEmis");
        vtx = Resources.Load<Material>("M_Vtx");
        add = Resources.Load<Material>("M_Add");
        alpha = Resources.Load<Material>("M_Alpha");
        metalM = new Material(Resources.Load<Shader>("KomaMetal")); floorM = new Material(Resources.Load<Shader>("KomaFloor"));
        Detail = DetailTex(256);
        Dot = DotTex(64);
        Sweep = SweepTex(64, 16);
        Brushed = BrushedTex(256);
        Worn = WornTex(256);
        Chevron = ChevronTex();
        Funnel = FunnelTex();
        var rings = new Vector4(7f, 11.5f, 16f, 99f);
        Floor = FloorLit(new Color(1.28f, 1.28f, 1.3f), 0.5f, 0.5f, 0.5f, FloorTex(1024), rings, 24, Arena.R);
        Floor.SetVector("_Mound", new Vector4(Arena.Mounds[0].x, Arena.Mounds[0].y, Arena.MoundBase, 0));
        Floor2 = FloorLit(new Color(1.18f, 0.99f, 0.78f), 0.34f, 0.05f, 0.42f, FloorTex(1024, 1), rings, 24, Arena.R);   // 丘: 砂岩のような暖かい色
        Floor2.SetFloat("_Bolt", 0f); Floor2.SetFloat("_Gap", 0.05f); Floor2.SetFloat("_Wear", 1.3f);
        Floor3 = FloorLit(new Color(0.55f, 0.74f, 0.9f), 0.6f, 0.5f, 0.35f, FloorTex(1024, 2), rings, 24, 99f);   // ターンテーブル: 青みの鉄
        Floor4 = FloorLit(new Color(0.72f, 0.74f, 0.78f), 0.3f, 0.05f, 0.03f, FloorTexMobius(1024), new Vector4(Arena.R3 * Arena.M3WallFrom, 12.2f, 15.6f, 99f), 24, 99f);   // メビウス・アリーナ: 白〜グレーの競技場
        Floor4.SetFloat("_Smudge", 0.2f); Floor4.SetFloat("_Wear", 0.75f); Floor4.SetFloat("_Bolt", 0f); Floor4.SetFloat("_Gap", 0.014f);
        TurnBand = AddGlow(new Color(0.18f, 0.56f, 0.68f, 1f), Chevron);
        TurnEdge = AddGlow(new Color(0.95f, 0.16f, 0.1f, 1f), LedTex());
        TurnSplit = AddGlow(new Color(0.95f, 0.56f, 0.16f, 1f), LedTex());
        TurnSpoke = AddGlow(new Color(0.4f, 0.75f, 0.9f, 0.3f));
        Ice = FloorLit(new Color(0.3f, 0.5f, 0.6f), 0.9f, 0f, 0.2f, Texture2D.whiteTexture, new Vector4(10.6f, 12.4f, 15.6f, 17.4f), 24, 99f);   // 氷の帯
        Ice.SetFloat("_Ice", 1f);
        Base = Lit(new Color(0.09f, 0.1f, 0.12f), 0.5f, 0.6f, Brushed);
        Arc = Metal(new Color(0.25f, 0.29f, 0.36f), 0.42f, 0.3f, ArcTex(), 0f);
        ArcTrim = Metal(new Color(0.42f, 0.45f, 0.5f), 0.66f, 0.75f, Brushed, 0.8f);
        Pad = Lit(new Color(0.32f, 0.34f, 0.37f), 0.7f, 0.9f, Brushed);
        PadSlot = AddGlow(new Color(0.35f, 0.9f, 1f, 1f));
        Warn = AddGlow(new Color(1f, 0.15f, 0.08f, 1f));
        Boost = AddGlow(new Color(1f, 0.6f, 0.2f, 0.8f), Chevron);
        Sky = new Material(vtx);
        Line = new Material(add) { mainTexture = Dot };
        Stands = Lit(Color.white, 0.2f, 0.1f, StandsTex());
        Truss = Lit(new Color(0.12f, 0.13f, 0.15f), 0.4f, 0.8f);
    }

    public Material Lit(Color c, float gloss, float metal, Texture tex = null)
    {
        var m = new Material(std);
        m.color = c;
        m.SetFloat("_Glossiness", gloss);
        m.SetFloat("_Metallic", metal);
        if (tex != null) m.mainTexture = tex;
        return m;
    }

    // 金属・コマ用（角の光つき。KomaMetal.shader）
    public Material Metal(Color c, float gloss, float metal, Texture tex, float edge)
    {
        var m = new Material(metalM) { color = c, mainTexture = tex != null ? tex : Texture2D.whiteTexture };
        m.SetFloat("_Glossiness", gloss); m.SetFloat("_Metallic", metal); m.SetFloat("_EdgeA", edge);
        return m;
    }

    // 床（KomaFloor.shader）。rings=輪の継ぎ目の半径、seg=放射の継ぎ目の数、lip=縁の始まる半径
    Material FloorLit(Color c, float gloss, float metal, float bump, Texture tex, Vector4 rings, float seg, float lip)
    {
        var m = new Material(floorM) { color = c, mainTexture = tex };
        m.SetTexture("_Detail", Detail); m.SetFloat("_Gloss", gloss); m.SetFloat("_Metal", metal); m.SetFloat("_Bump", bump);
        m.SetVector("_Rings", rings); m.SetFloat("_Seg", seg); m.SetFloat("_LipR", lip);
        return m;
    }

    // 床の細かい凹凸（繰り返し）: RG=凹凸の向き B=滑らかさ A=明るさ。むら＋引っかき傷
    static Texture2D DetailTex(int n)
    {
        var t = Make(n, n, true);
        var ht = new float[n * n]; var sc = new float[n * n];
        float N2(float x, float y, int per)
        {
            int xi = Mathf.FloorToInt(x), yi = Mathf.FloorToInt(y); float fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
            int x0 = xi % per, x1 = (xi + 1) % per, y0 = yi % per, y1 = (yi + 1) % per;
            return Mathf.Lerp(Mathf.Lerp(Hash(x0, y0 + per * 7), Hash(x1, y0 + per * 7), fx), Mathf.Lerp(Hash(x0, y1 + per * 7), Hash(x1, y1 + per * 7), fx), fy);
        }
        var rnd = new System.Random(5);
        for (int k = 0; k < 90; k++)
        {
            float x = rnd.Next(n), y = rnd.Next(n), an = (float)rnd.NextDouble() * 6.283f, cv = ((float)rnd.NextDouble() - 0.5f) * 0.01f, am = 0.25f + 0.75f * (float)rnd.NextDouble(); int len = 15 + rnd.Next(n / 2);
            for (int i = 0; i < len; i++) { int ix = ((int)x % n + n) % n, iy = ((int)y % n + n) % n; sc[iy * n + ix] = Mathf.Max(sc[iy * n + ix], am * Mathf.Sin(Mathf.PI * i / len)); x += Mathf.Cos(an); y += Mathf.Sin(an); an += cv; }
        }
        var b = new float[n * n];
        for (int y = 0; y < n; y++)
            for (int x = 0; x < n; x++)
            {
                float u = x / (float)n, v = y / (float)n;
                float big = N2(u * 4, v * 4, 4) * 0.5f + N2(u * 9, v * 9, 9) * 0.3f + N2(u * 19, v * 19, 19) * 0.2f;
                float fine = N2(u * 48, v * 48, 48) * 0.6f + N2(u * 97, v * 97, 97) * 0.4f;
                b[y * n + x] = big; ht[y * n + x] = big * 1.6f + fine * 0.8f - sc[y * n + x] * 0.7f;
            }
        var px = new Color[n * n];
        for (int y = 0; y < n; y++)
            for (int x = 0; x < n; x++)
            {
                int i = y * n + x;
                float dx = ht[y * n + (x + 1) % n] - ht[y * n + (x + n - 1) % n], dy = ht[((y + 1) % n) * n + x] - ht[((y + n - 1) % n) * n + x];
                px[i] = new Color(0.5f - dx * 0.6f, 0.5f - dy * 0.6f, Mathf.Clamp01(0.5f + (b[i] - 0.5f) * 1.5f + sc[i] * 0.25f), Mathf.Clamp01(0.5f + (b[i] - 0.5f) * 0.7f + (Hash(x, y) - 0.5f) * 0.12f + sc[i] * 0.22f));
            }
        t.SetPixels(px); t.Apply(true, true);
        return t;
    }

    public Material Emis(Color c, Color e)
    {
        var m = new Material(stdE);
        m.color = c;
        m.SetColor("_EmissionColor", e);
        m.SetFloat("_Glossiness", 0.6f);
        return m;
    }

    public Material AddGlow(Color c, Texture tex = null)
    {
        var m = new Material(add);
        m.SetColor("_TintColor", c * 0.5f);
        m.mainTexture = tex != null ? tex : Texture2D.whiteTexture;
        return m;
    }

    public Material Alpha(Color c, Texture tex)
    {
        var m = new Material(alpha);
        m.SetColor("_TintColor", c * 0.5f);
        m.mainTexture = tex;
        return m;
    }

    static Texture2D Make(int w, int h, bool repeat = false)
    {
        return new Texture2D(w, h, TextureFormat.RGBA32, true) { wrapMode = repeat ? TextureWrapMode.Repeat : TextureWrapMode.Clamp, filterMode = FilterMode.Trilinear, anisoLevel = 4 };
    }

    static float Hash(int x, int y) { unchecked { int n = x * 374761393 + y * 668265263; n = (n ^ (n >> 13)) * 1274126177; return ((n ^ (n >> 16)) & 0xffff) / 65535f; } }
    static float VNoise(float x, float y)
    {
        int xi = Mathf.FloorToInt(x), yi = Mathf.FloorToInt(y);
        float fx = x - xi, fy = y - yi;
        fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
        float a = Hash(xi, yi), b = Hash(xi + 1, yi), c = Hash(xi, yi + 1), d = Hash(xi + 1, yi + 1);
        return Mathf.Lerp(Mathf.Lerp(a, b, fx), Mathf.Lerp(c, d, fx), fy);
    }
    static float Fbm(float x, float y) => VNoise(x, y) * 0.55f + VNoise(x * 2.1f, y * 2.1f) * 0.3f + VNoise(x * 4.3f, y * 4.3f) * 0.15f;

    // 反射の環境（金属が映り込む物）。暗い場内・真上の四角い照明・周りの照明の列・観客席の帯。ステージごとに色を変える
    static readonly Cubemap[] env = new Cubemap[4];
    static readonly Color[] EnvLamp = { new Color(1f, 0.74f, 0.46f), new Color(1f, 0.88f, 0.72f), new Color(0.55f, 0.88f, 1f), new Color(0.9f, 0.94f, 1f) };
    static readonly Color[] EnvFloor = { new Color(0.075f, 0.075f, 0.085f), new Color(0.15f, 0.1f, 0.07f), new Color(0.05f, 0.1f, 0.14f), new Color(0.32f, 0.33f, 0.35f) };
    public static Cubemap EnvCube(int st)
    {
        if (env[st] != null) return env[st];
        int n = 96;
        var cube = new Cubemap(n, TextureFormat.RGBA32, true);
        Color lamp = EnvLamp[st], fl = EnvFloor[st];
        for (int f = 0; f < 6; f++)
        {
            var px = new Color[n * n];
            for (int y = 0; y < n; y++)
                for (int x = 0; x < n; x++)
                {
                    float u = (x + 0.5f) / n * 2 - 1, v = (y + 0.5f) / n * 2 - 1;
                    Vector3 d = f == 0 ? new Vector3(1, -v, -u) : f == 1 ? new Vector3(-1, -v, u) : f == 2 ? new Vector3(u, 1, v) : f == 3 ? new Vector3(u, -1, -v) : f == 4 ? new Vector3(u, -v, 1) : new Vector3(-u, -v, -1);
                    d.Normalize();
                    float ang = Mathf.Atan2(d.z, d.x);
                    Color c = Color.Lerp(new Color(0.05f, 0.055f, 0.065f), new Color(0.1f, 0.11f, 0.13f), Mathf.Clamp01(d.y));
                    if (d.y < 0f) c = Color.Lerp(new Color(0.03f, 0.03f, 0.035f), fl, Mathf.Clamp01(-d.y * 3f));
                    if (d.y > 0.02f)
                    {
                        // 真上の大きな四角い照明 2x2
                        float px1 = d.x / d.y, pz1 = d.z / d.y;
                        float bx = Mathf.Abs(Mathf.Abs(px1) - 0.24f), bz = Mathf.Abs(Mathf.Abs(pz1) - 0.24f);
                        float box = Mathf.Clamp01((0.2f - Mathf.Max(bx, bz)) * 30f);
                        c += new Color(1f, 0.97f, 0.92f) * box;
                        // 周りに並ぶ照明の列（高さ2段）
                        float s1 = Mathf.Abs(Mathf.Repeat(ang * 8f / (2 * Mathf.PI), 1f) - 0.5f), el = Mathf.Asin(d.y) * Mathf.Rad2Deg;
                        float lp = Mathf.Clamp01((0.27f - s1) * 14f) * Mathf.Clamp01((4.5f - Mathf.Abs(el - 38f)) * 0.8f);
                        c += lamp * 0.95f * lp;
                        float s2 = Mathf.Abs(Mathf.Repeat(ang * 16f / (2 * Mathf.PI) + 0.3f, 1f) - 0.5f);
                        c += lamp * 0.6f * Mathf.Clamp01((0.2f - s2) * 10f) * Mathf.Clamp01((2f - Mathf.Abs(el - 14f)) * 0.9f);
                        // 客席の帯の鈍い明るさ
                        c += new Color(0.05f, 0.05f, 0.055f) * Mathf.Clamp01((22f - el) / 10f);
                    }
                    c.a = 1f; px[y * n + x] = c;
                }
            cube.SetPixels(px, (CubemapFace)f);
        }
        cube.Apply(true, true);
        return env[st] = cube;
    }

    // 床: 黒鉄の削り出し。細い同心の溝・放射の継ぎ目・はげた白線・中央の刻印・切れ目と山の注意塗装
    // 丘は別の床の模様（切れ目の注意塗装は丘の8つに合わせ、ジャンプ台の模様は無し）
    static Texture2D FloorTex(int n, int stage)
    {
        int saved = Arena.Stage; Arena.Stage = stage;
        var t = FloorTex(n);
        Arena.Stage = saved; return t;
    }
    static Texture2D FloorTex(int n)
    {
        var t = Make(n, n);
        var px = new Color32[n * n];
        Color steel = new Color(0.26f, 0.28f, 0.31f), steelDark = new Color(0.14f, 0.15f, 0.17f);
        Color paint = new Color(0.82f, 0.82f, 0.78f), haz = new Color(0.86f, 0.62f, 0.12f), hazDark = new Color(0.08f, 0.08f, 0.09f);
        Color lip = new Color(0.18f, 0.19f, 0.22f), crimson = new Color(0.55f, 0.1f, 0.08f);
        float px2w = 2 * Arena.Edge / n;
        for (int y = 0; y < n; y++)
            for (int x = 0; x < n; x++)
            {
                float wx = (x + 0.5f) / n * 2 * Arena.Edge - Arena.Edge, wz = (y + 0.5f) / n * 2 * Arena.Edge - Arena.Edge;
                float r = Mathf.Sqrt(wx * wx + wz * wz), ang = Mathf.Atan2(wz, wx);
                float wear = Fbm(wx * 0.55f, wz * 0.55f);
                float grain = (Hash(x, y) - 0.5f) * 0.05f;
                Color c; float pt = 0f;   // pt: 塗装の濃さ（A に入れて金属の照りを消す）
                if (r <= Arena.R)
                {
                    // 中央が明るい照明の溜まり＋外へ暗く
                    float pool = Mathf.Lerp(1.15f, 0.55f, Mathf.SmoothStep(0, 1, r / Arena.R));
                    c = Color.Lerp(steelDark, steel, wear * 0.7f + 0.3f) * pool;
                    // はげた白線（外周の手前）
                    float lane = 1f - Mathf.Clamp01((Mathf.Abs(r - (Arena.R - 0.9f)) - 0.09f) / px2w);
                    pt = lane * Mathf.Clamp01((wear - 0.28f) * 3f); c = Color.Lerp(c, paint * pool, pt * 0.85f);
                    // 切れ目の手前の注意塗装（斜めの縞・はげ）
                    float g = Arena.Stage == 2 ? 0f : Arena.GapFactor(ang) * Mathf.Clamp01((r - (Arena.R - 3f)) / 0.2f);
                    if (g > 0.01f)
                    {
                        float st = Mathf.Repeat((wx + wz) * 0.9f, 1f) < 0.5f ? 1 : 0;
                        c = Color.Lerp(c, Color.Lerp(hazDark, haz, st) * pool, g * Mathf.Clamp01((wear - 0.22f) * 3f)); pt = Mathf.Max(pt, g * Mathf.Clamp01((wear - 0.22f) * 3f));
                    }
                    // 山（ジャンプ台）: 鋼の板＋注意の輪
                    for (int i = 0; Arena.Stage == 0 && i < Arena.Mounds.Length && r > Arena.MoundR - Arena.MoundBase - 0.1f && r < Arena.MoundR + Arena.MoundBase + 0.1f; i++)
                    {
                        float d = (new Vector2(wx, wz) - Arena.Mounds[i]).magnitude;
                        if (d < Arena.MoundBase)
                        {
                            float k = d / Arena.MoundBase;
                            c = Color.Lerp(steel * 1.2f, steelDark, k * 0.6f) * (0.92f + 0.08f * Mathf.Abs(Mathf.Repeat(d, 0.3f) - 0.15f) / 0.15f);
                            if (k > 0.86f && k < 0.93f) { pt = Mathf.Clamp01((wear - 0.25f) * 3f); c = Color.Lerp(c, haz * 0.85f, pt * 0.8f); }
                            if (k < 0.2f) c = Color.Lerp(c, steel * 0.75f, Mathf.Clamp01(wear * 1.4f - 0.3f));
                            c *= 0.85f + Hash(x * 3, y * 5) * 0.2f;
                        }
                    }
                    // 中央の刻印（オリジナルの八角の紋を彫った線）
                    float oct = Mathf.Cos(Mathf.PI / 8) / Mathf.Cos(Mathf.Repeat(ang + Mathf.PI / 8, Mathf.PI / 4) - Mathf.PI / 8);
                    float e1 = Mathf.Abs(r - 2.2f * oct), e2 = Mathf.Abs(r - 1.6f * oct);
                    if (e1 < 0.05f || e2 < 0.03f) c *= 0.45f;
                    if (r < 1.6f * oct) pt = 0.6f;
                    if (r < 1.6f * oct) c = Color.Lerp(c, crimson * pool, 0.55f * Mathf.Clamp01((wear - 0.2f) * 2.5f));
                    // 物の付け根の暗がり（縁・弧の台・山の裾）
                    float occ = Arena.Stage == 2 ? 0f : 0.5f * Mathf.Exp(-(Arena.R - r) * 1.5f) * (1f - Arena.GapFactor(ang));
                    if (Arena.Stage == 0)
                    {
                        foreach (var ad in Arena.ArcDeg)
                        {
                            float dr = Mathf.Max(Arena.ArcR0 - r, r - Arena.ArcR1, 0f), da = Mathf.Max(Mathf.Abs(Mathf.DeltaAngle(ang * Mathf.Rad2Deg, ad)) * Mathf.Deg2Rad - Arena.ArcHalf, 0f) * r;
                            occ = Mathf.Max(occ, 0.62f * Mathf.Exp(-Mathf.Sqrt(dr * dr + da * da) * 2.4f));
                        }
                        float md = (new Vector2(wx, wz) - Arena.Mounds[0]).magnitude;
                        occ = Mathf.Max(occ, 0.4f * Mathf.Exp(-Mathf.Abs(md - Arena.MoundBase) * 2.2f));
                    }
                    c *= 1f - occ;
                }
                else
                {
                    c = lip * (0.8f + wear * 0.4f);
                    float g = Arena.GapFactor(ang);
                    if (g > 0.01f)
                    {
                        float st = Mathf.Repeat(ang * Arena.Edge * 1.4f + r * 1.4f, 1f) < 0.5f ? 1 : 0;
                        c = Color.Lerp(c, Color.Lerp(hazDark, haz, st), g * Mathf.Clamp01((wear - 0.15f) * 3f)); pt = Mathf.Max(pt, g * Mathf.Clamp01((wear - 0.15f) * 3f));
                    }
                }
                c.r += grain; c.g += grain; c.b += grain;
                c.a = 1f - pt; px[y * n + x] = c;
            }
        t.SetPixels32(px); t.Apply(true, true);
        return t;
    }

    // メビウス・アリーナの床: 白〜グレーの競技場。中心に小さな印、同心円の線を数本、急坂の始まりと縁の帯。暗すぎ・眩しすぎない明るさに抑える
    static Texture2D FloorTexMobius(int n)
    {
        var t = Make(n, n);
        var px = new Color32[n * n];
        float px2w = 2 * Arena.Edge / n, R3 = Arena.R3, wallR = R3 * Arena.M3WallFrom;
        Color inner = new Color(0.74f, 0.75f, 0.77f), wall = new Color(0.6f, 0.62f, 0.65f), line = new Color(0.42f, 0.45f, 0.5f), rim = new Color(0.3f, 0.32f, 0.36f), mark = new Color(0.2f, 0.36f, 0.5f);
        for (int y = 0; y < n; y++)
            for (int x = 0; x < n; x++)
            {
                float wx = (x + 0.5f) / n * 2 * Arena.Edge - Arena.Edge, wz = (y + 0.5f) / n * 2 * Arena.Edge - Arena.Edge;
                float r = Mathf.Sqrt(wx * wx + wz * wz);
                float wear = Fbm(wx * 0.4f, wz * 0.4f);
                float grain = (Hash(x, y) - 0.5f) * 0.025f;
                Color c;
                if (r <= R3 + 0.05f)
                {
                    c = Color.Lerp(inner, wall, Mathf.SmoothStep(0, 1, (r - wallR + 1.5f) / 4f)) * (0.95f + 0.07f * wear);
                    // 同心円の線（4・8 m、急坂の始まり、坂の途中）
                    foreach (var lr in new[] { 4f, 8f, wallR, 15.6f })
                    {
                        float k = 1f - Mathf.Clamp01((Mathf.Abs(r - lr) - (lr == wallR ? 0.07f : 0.04f)) / px2w);
                        c = Color.Lerp(c, line, k * (lr == wallR ? 0.85f : 0.6f));
                    }
                    c *= 1f - 0.16f * Mathf.Exp(-Mathf.Abs(r - wallR - 0.5f) * 0.7f);
                    // 縁の帯
                    if (r > R3 - 0.55f) c = Color.Lerp(c, rim, Mathf.Clamp01((r - (R3 - 0.55f)) / px2w));
                    if (r > R3 - 0.12f) c = new Color(0.16f, 0.17f, 0.19f);   // 縁の角と外の切り立つ壁は暗く
                    // 中心の印（細い輪と小さな丸）
                    float m1 = 1f - Mathf.Clamp01((Mathf.Abs(r - 1.25f) - 0.05f) / px2w);
                    c = Color.Lerp(c, mark, Mathf.Max(m1, r < 0.4f ? 1f : 0f) * 0.85f);
                }
                else c = new Color(0.08f, 0.085f, 0.095f) * (0.8f + wear * 0.4f);
                c.r += grain; c.g += grain; c.b += grain;
                px[y * n + x] = c;
            }
        t.SetPixels32(px); t.Apply(true, true);
        return t;
    }

    // 加速板の矢印（内向き＝ v が増える向き）
    static Texture2D ChevronTex()
    {
        int w = 64, h = 64;
        var t = Make(w, h, true);
        var px = new Color32[w * h];
        for (int y = 0; y < h; y++)
            for (int x = 0; x < w; x++)
            {
                float u = (x + 0.5f) / w, v = (y + 0.5f) / h;
                // 1枚に1つの山形（内向き）＋外と内の細い線
                float f = v - Mathf.Abs(u - 0.5f) * 0.9f;
                float a = (f > 0.32f && f < 0.6f && Mathf.Abs(u - 0.5f) < 0.36f) ? 1f : 0f;
                if (v < 0.07f || v > 0.93f) a = 0.55f;
                px[y * w + x] = new Color(1, 1, 1, a);
            }
        t.SetPixels32(px); t.Apply(true);
        return t;
    }

    // 床に埋まった光の帯: 両端に暗い枠・中は灯の粒
    static Texture2D ledT;
    static Texture2D LedTex()
    {
        if (ledT != null) return ledT;
        int w = 32, h = 32; var t = Make(w, h, true);
        for (int y = 0; y < h; y++)
            for (int x = 0; x < w; x++)
            {
                float u = Mathf.Abs((x + 0.5f) / w - 0.5f) * 2f, v = Mathf.Abs((y + 0.5f) / h - 0.5f) * 2f;
                float a = u > 0.86f ? 0.12f : 0.34f + 0.66f * Mathf.SmoothStep(1f, 0f, u / 0.8f);
                if (v > 0.9f) a *= 0.35f;
                t.SetPixel(x, y, new Color(1, 1, 1, a));
            }
        t.Apply(true); return ledT = t;
    }

    static Texture2D ArcTex()
    {
        int w = 128, h = 64;
        var t = Make(w, h);
        var px = new Color32[w * h];
        for (int y = 0; y < h; y++)
            for (int x = 0; x < w; x++)
            {
                float u = x / (float)w, v = y / (float)h;
                float wear = Fbm(u * 9f, v * 4f);
                Color c = new Color(0.3f, 0.32f, 0.35f) * (0.85f + wear * 0.3f);
                if (v > 0.86f || v < 0.1f) c = Color.Lerp(c, new Color(0.86f, 0.62f, 0.12f), Mathf.Clamp01((wear - 0.3f) * 3f));
                if (Mathf.Repeat(u * 6, 1f) < 0.03f) c *= 0.5f;
                px[y * w + x] = c;
            }
        t.SetPixels32(px); t.Apply(true);
        return t;
    }

    // 金属の削り目（円板の上面は同心のヘアライン、側面は周方向の筋）
    static Texture2D BrushedTex(int n)
    {
        var t = Make(n, n, true);
        var px = new Color32[n * n];
        for (int y = 0; y < n; y++)
            for (int x = 0; x < n; x++)
            {
                float dx = (x + 0.5f) / n - 0.5f, dy = (y + 0.5f) / n - 0.5f;
                float r = Mathf.Sqrt(dx * dx + dy * dy);
                float line = Hash(Mathf.FloorToInt(r * 130f), 7) * 0.2f + Hash(Mathf.FloorToInt(r * 47f), 3) * 0.08f;
                float g = 0.74f + line;
                px[y * n + x] = new Color(g, g, g, 1);
            }
        t.SetPixels32(px); t.Apply(true);
        return t;
    }

    // 塗装のはげ（縁から金属が見える）。白地に灰のはげ。色はマテリアルの色で付ける
    static Texture2D WornTex(int n)
    {
        var t = Make(n, n, true);
        var px = new Color32[n * n];
        for (int y = 0; y < n; y++)
            for (int x = 0; x < n; x++)
            {
                float u = (x + 0.5f) / n, v = (y + 0.5f) / n;
                float wn = Fbm(u * 14f, v * 14f);
                float edge = Mathf.Min(Mathf.Min(u, 1 - u), Mathf.Min(v, 1 - v));
                float chip = Mathf.Clamp01((wn - edge * 1.2f - 0.62f) * 14f);   // A=0 の所から鋼が見える
                float g = Mathf.Lerp(0.95f, 0.8f, chip) + (Hash(x, y) - 0.5f) * 0.05f;
                px[y * n + x] = new Color(g, g, g, 1f - chip);
            }
        t.SetPixels32(px); t.Apply(true);
        return t;
    }

    static Texture2D StandsTex()
    {
        int w = 512, h = 64;
        var t = Make(w, h, true);
        var px = new Color32[w * h];
        for (int y = 0; y < h; y++)
            for (int x = 0; x < w; x++)
            {
                float tier = Mathf.Repeat(y / 8f, 1f);
                Color c = new Color(0.05f, 0.055f, 0.07f) * (tier < 0.15f ? 0.6f : 1f);
                // 観客のスマホの小さな光
                if (Hash(x, y) > 0.985f && tier > 0.3f) c = new Color(0.9f, 0.85f, 0.7f) * (0.4f + Hash(y, x) * 0.6f);
                px[y * w + x] = c;
            }
        t.SetPixels32(px); t.Apply(false);
        return t;
    }

    // 竜巻の筋
    static Texture2D FunnelTex()
    {
        int w = 128, h = 64;
        var t = Make(w, h, true);
        var px = new Color32[w * h];
        for (int y = 0; y < h; y++)
            for (int x = 0; x < w; x++)
            {
                float u = (x + 0.5f) / w, v = (y + 0.5f) / h;
                float s = Mathf.Repeat(u * 5f + v * 1.5f, 1f);
                float a = Mathf.Pow(s, 3f) * (0.4f + 0.6f * VNoise(u * 20f, v * 6f)) * Mathf.Clamp01(v * 4f) * Mathf.Clamp01((1 - v) * 3f);
                px[y * w + x] = new Color(1, 1, 1, a);
            }
        t.SetPixels32(px); t.Apply(true);
        return t;
    }

    static Texture2D DotTex(int n)
    {
        var t = Make(n, n);
        var px = new Color32[n * n];
        for (int y = 0; y < n; y++)
            for (int x = 0; x < n; x++)
            {
                float dx = (x + 0.5f) / n * 2 - 1, dy = (y + 0.5f) / n * 2 - 1;
                float a = Mathf.Clamp01(1 - Mathf.Sqrt(dx * dx + dy * dy)); a = a * a;
                px[y * n + x] = new Color(1, 1, 1, a);
            }
        t.SetPixels32(px); t.Apply(true);
        return t;
    }

    // 回転の残像: 輪の上に流れる筋
    // 回転の残像の筋: 横 = 頭→尾（だんだん消える）、縦 = 内→外（両端をぼかす）
    static Texture2D SweepTex(int w, int h)
    {
        var t = Make(w, h);
        var px = new Color32[w * h];
        for (int y = 0; y < h; y++)
            for (int x = 0; x < w; x++)
            {
                float u = x / (w - 1f), v = (y + 0.5f) / h;
                px[y * w + x] = new Color(1, 1, 1, Mathf.Pow(1f - u, 1.4f) * Mathf.SmoothStep(0f, 1f, Mathf.Min(v, 1f - v) / 0.28f));
            }
        t.SetPixels32(px); t.Apply(true);
        return t;
    }
}
