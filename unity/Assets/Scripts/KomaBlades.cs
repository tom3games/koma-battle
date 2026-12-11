using UnityEngine;

// 刃5種の形と、刃ごとの回転の残像（2026-12-10 本人「パーツ変えてもコマの見た目一緒な感じする」）
//   見分けの柱は真上からの輪郭: 0 三つの鉤爪／1 分厚い四枚の盾（ほぼ円）／2 左右に長い二枚の翼／3 七枚歯の渦の丸ノコ／4 中が抜けた二本の三日月
//   強さ・当たり（Radius）とは無関係。一番外は 0.98（前の一番長い刃と同じ）
public partial class Koma
{
    const float BladeY = 0.34f;
    Vector3 Pol(float r, float deg, float y)
    {
        // 回る向きが +deg（左回りがもとの形、右回りは鏡写し）
        float a = deg * Mathf.Deg2Rad;
        return new Vector3(Mathf.Cos(a) * r, y, Mathf.Sin(a) * r * (left ? 1f : -1f));
    }

    // 断面 sec(u, 回した角度) を n 段つないだ刃を count 枚。strip は断面の辺ごとの素材（最後の辺は閉じる底）
    void Lofts(int count, int n, System.Func<float, float, Vector3[]> sec, Material[] strip, Material capA = null, Material capB = null)
    {
        for (int c = 0; c < count; c++)
        {
            float yaw = c * 360f / count;
            var rows = new Vector3[n + 1][];
            for (int i = 0; i <= n; i++) rows[i] = sec(i / (float)n, yaw);
            int m = rows[0].Length;
            for (int s = 0; s < m; s++) Put(MeshKit.LoftStrip(rows, s, (s + 1) % m, !left), strip[s], BladeY);
            if (capA) Put(MeshKit.Fan(rows[0], left), capA, BladeY);
            if (capB) Put(MeshKit.Fan(rows[n], !left), capB, BladeY);
        }
    }

    void BuildBlades(Material body, Material bodyDark, Material steelDark)
    {
        // 刃の鋼は明るめ（映り込みだけの鋼は暗い床に溶けて輪郭が消える）
        var steel = mats.Metal(new Color(0.9f, 0.92f, 0.96f), 0.74f, 0.6f, mats.Brushed, 0.8f);
        switch (top)
        {
            case 0: // ブラッドファング: 前へ食らいつく三本の太い鉤爪。背が塗装、噛む側が鋼
                Put(MeshKit.Frustum(0.43f, 0.46f, 0.1f, 32, true), steelDark, BladeY - 0.02f);
                Put(MeshKit.Frustum(0.42f, 0.32f, 0.1f, 32, true), bodyDark, BladeY + 0.08f);
                Lofts(3, 12, (u, yaw) =>
                {
                    float h = Mathf.Lerp(0.2f, 0.07f, u);
                    Vector3 B = Pol(Mathf.Lerp(0.4f, 0.97f, Mathf.Sin(u * Mathf.PI / 2)), yaw + Mathf.Lerp(-56f, 44f, u), 0);
                    Vector3 F = Pol(Mathf.Lerp(0.4f, 0.97f, Mathf.Pow(u, 1.7f)), yaw + Mathf.Lerp(14f, 44f, Mathf.Pow(u, 0.8f)), 0);
                    Vector3 M = Vector3.Lerp(B, F, 0.36f), K = Vector3.Lerp(B, F, 0.66f);
                    return new[] { B, Up(B, h * 0.5f), Up(M, h), Up(K, h * 0.8f), Up(F, h * 0.25f), F };
                }, new[] { steelDark, body, body, steel, steel, steelDark });
                break;

            case 1: // アイギスウォール: 分厚い四枚の盾が壁のように囲む。縁の上だけ鋼
                Put(MeshKit.Frustum(0.72f, 0.74f, 0.1f, 40, true), steelDark, BladeY - 0.02f);
                Lofts(4, 9, (u, yaw) =>
                {
                    float a = yaw + Mathf.Lerp(6f, 84f, u), R = 0.8f + 0.1f * Mathf.Pow(Mathf.Max(0f, Mathf.Sin(u * Mathf.PI)), 0.5f);
                    return new[] { Pol(R - 0.08f, a, -0.1f), Pol(R, a, -0.03f), Pol(R, a, 0.15f), Pol(R - 0.05f, a, 0.22f), Pol(R - 0.14f, a, 0.22f), Pol(R - 0.2f, a, 0.13f), Pol(0.3f, a, 0.18f), Pol(0.3f, a, 0f) };
                }, new[] { steelDark, body, steel, steel, steelDark, body, steelDark, steelDark }, steelDark, steelDark);
                break;

            case 2: // ゼファーウイング: 反り上がって後ろへ流れる二枚の翼。羽は三段
                Put(MeshKit.Frustum(0.36f, 0.4f, 0.07f, 32, true), steelDark, BladeY);
                Put(MeshKit.Frustum(0.39f, 0.31f, 0.09f, 32, true), body, BladeY + 0.07f);
                for (int k = 0; k < 3; k++)
                {
                    int kk = k; float L = k == 0 ? 0.98f : k == 1 ? 0.9f : 0.76f;
                    Lofts(2, 11, (u, yaw) =>
                    {
                        float r = Mathf.Lerp(0.28f, L, u), y = 0.07f + 0.2f * u * u - kk * 0.035f;
                        float aF = yaw + 40f - kk * 24f - 30f * Mathf.Pow(u, 1.2f), ch = 0.4f * (1f - Mathf.Pow(u, 2.6f)) * (0.75f + 0.25f * u) + 0.004f;
                        float aT = aF - ch / r * Mathf.Rad2Deg;
                        float rT = r - 0.1f * u * (1f - u) * 2f;
                        Vector3 T = Pol(rT, aT, y), F = Pol(r, aF, y), M = Vector3.Lerp(T, F, 0.62f);
                        return new[] { T, Up(T, 0.015f), Up(M, 0.05f), Up(F, 0.02f), F };
                    }, new[] { steel, k == 0 ? steel : body, k == 0 ? body : steel, steel, steelDark });
                }
                break;

            case 3: // ヴォーテックスエッジ: 渦を巻く七枚歯の丸ノコ。歯は鋼、中の皿が塗装
                Put(MeshKit.Frustum(0.5f, 0.52f, 0.06f, 40, true), steelDark, BladeY - 0.02f);
                Put(MeshKit.Frustum(0.5f, 0.4f, 0.1f, 40, true), body, BladeY + 0.1f);
                Lofts(7, 7, (u, yaw) =>
                {
                    float step = 360f / 7f, ro = Mathf.Lerp(0.5f, 0.87f, Mathf.Pow(u, 1.2f)), aI = yaw + u * step, aO = aI + 17f * u, aM = aI + 9f * u, rm = Mathf.Lerp(0.47f, 0.66f, u);
                    return new[] { Pol(ro, aO, 0.01f), Pol(ro, aO, 0.05f), Pol(rm, aM, 0.13f), Pol(0.42f, aI, 0.15f), Pol(0.42f, aI, 0f) };
                }, new[] { steel, steel, body, steelDark, steelDark }, null, steel);
                break;

            case 4: // ルナティックサイズ: 細い腕の先の、長い三日月の鎌が二本。中は抜けている
                Put(MeshKit.Frustum(0.36f, 0.4f, 0.06f, 32, true), steelDark, BladeY);
                Put(MeshKit.Frustum(0.39f, 0.32f, 0.1f, 32, true), body, BladeY + 0.06f);
                Lofts(2, 16, (u, yaw) =>
                {
                    float a = yaw + Mathf.Lerp(-88f, 58f, u), ro = Mathf.Lerp(0.74f, 0.98f, Mathf.Sin(Mathf.Clamp01(u / 0.6f) * Mathf.PI / 2));
                    float w = 0.25f * Mathf.Pow(Mathf.Max(0f, Mathf.Sin(Mathf.PI * Mathf.Pow(u, 0.62f))), 0.8f);
                    w = Mathf.Max(w, 0.004f);
                    float h = 0.04f + w * 0.4f;
                    return new[] { Pol(ro, a, 0.03f), Pol(ro, a, 0.05f), Pol(ro - w * 0.5f, a, 0.03f + h), Pol(ro - w, a, 0.06f), Pol(ro - w, a, 0.03f) };
                }, new[] { steel, steel, body, steelDark, steelDark });
                Lofts(2, 6, (u, yaw) =>
                {
                    float r = Mathf.Lerp(0.28f, 0.68f, u), a = yaw - 34f - 20f * u, hw = Mathf.Lerp(0.11f, 0.07f, u) / r * Mathf.Rad2Deg;
                    Vector3 T = Pol(r, a - hw, 0.02f), F = Pol(r, a + hw, 0.02f), M = Pol(r, a, 0.02f);
                    return new[] { T, Up(T, 0.04f), Up(M, 0.1f), Up(F, 0.04f), F };
                }, new[] { steelDark, bodyDark, bodyDark, steelDark, steelDark });
                break;
        }
    }
    static Vector3 Up(Vector3 p, float y) => new Vector3(p.x, p.y + y, p.z);

    // ---------- 残像 ----------
    // 弧は刃と一緒に回り、後ろへ流れる。長さは回る速さで伸び縮みする（SweepLen）。刃より低い所に置くので、刃は必ず上に見える
    float sweepDeg, sweepK, sweepA;   // 弧の最大の角度・速さに対する長さの倍率（0 なら輪）・濃さ
    Mesh SweepMesh()
    {
        var mb = new MeshKit.SweepBuilder { mir = left ? 1f : -1f };
        switch (top)
        {
            case 0: sweepDeg = 118f; sweepK = 2.0f; sweepA = 0.95f;   // 太い爪あと3本
                mb.Arc(3, 18, 34f, sweepDeg, u => Mathf.Lerp(0.72f, 0.9f, u), u => Mathf.Lerp(1.05f, 0.97f, u), r => 0.06f, 0.8f, 0.8f); break;
            case 1: sweepDeg = 360f; sweepK = 0f; sweepA = 0.6f;      // 縁を囲む静かな輪
                mb.Arc(1, 48, 0f, 360f, u => 0.78f, u => 0.93f, r => 0.235f, 1f, 1f);
                mb.Arc(1, 40, 0f, 360f, u => 0.46f, u => 0.52f, r => 0.2f, 0.5f, 0.5f); break;
            case 2: sweepDeg = 175f; sweepK = 3.4f; sweepA = 0.8f;    // 翼の後ろへ長く引く風の筋（1枚に細い3本）
                for (int b = 0; b < 3; b++) { float r0 = 0.5f + b * 0.19f; mb.Arc(2, 24, 4f, sweepDeg, u => r0 + 0.02f, u => r0 + Mathf.Lerp(0.15f, 0.07f, u), r => 0.05f + 0.2f * Mathf.Pow(Mathf.Clamp01((r - 0.28f) / 0.7f), 2f), 0.6f + 0.2f * b, 0.6f + 0.2f * b); }
                break;
            case 3: sweepDeg = 100f; sweepK = 1.3f; sweepA = 0.9f;   // 歯の先から内へ巻く短い渦7本
                mb.Arc(7, 12, 62f, sweepDeg, u => Mathf.Lerp(0.8f, 0.6f, u), u => Mathf.Lerp(0.95f, 0.72f, u), r => 0.04f, 1f, 1f); break;
            case 4: sweepDeg = 178f; sweepK = 2.6f; sweepA = 0.95f;   // 鎌の刃先の細く鋭い二本の弧
                mb.Arc(2, 26, 58f, sweepDeg, u => Mathf.Lerp(0.9f, 0.95f, u), u => Mathf.Lerp(1.07f, 1.0f, u), r => 0.07f, 0.7f, 1f); break;
        }
        return mb.Mesh();
    }

    // w = いまの回る速さ（ラジアン/秒）。1コマ（1/60秒）に進む角度を基準に筋の長さを決める
    void SweepLen(float w)
    {
        if (sweepK <= 0f) { ghostMat.mainTextureScale = new Vector2(0f, 1f); ghostMat.mainTextureOffset = new Vector2(0.1f, 0f); return; }
        float len = Mathf.Clamp(w * Mathf.Rad2Deg / 60f * sweepK, 6f, sweepDeg);
        ghostMat.mainTextureScale = new Vector2(sweepDeg / len, 1f); ghostMat.mainTextureOffset = Vector2.zero;
    }
}
