using UnityEngine;

// 勝ち抜き戦のボスの「人には出せない技」（2026-12-10）。ボス（cpuset で装備を固定された CPU）だけ。
// 空中からの急降下 / ジグザグのダッシュ / 超加速の体当たり。どれも先に光って低く鳴る溜めがあり、見てから避けられる。
public partial class KomaBoot
{
    class BossSt { public int tier; public int mode, move, leg, force = -1; public float cd, t, lt, sign = 1f; public Vector3 dir; public int[] cnt = new int[3]; public bool chained; }
    BossSt[] bs = new BossSt[4];
    bool bossOff;
    int[] bossTierSet = { -1, -1, -1, -1 };

    // 階級ごと: 使う技（ビット 1=急降下 2=ジグザグ 4=体当たり）・次までの待ち（秒 最短〜最長）・溜めの長さ（秒）・最初の技までの待ち
    static readonly int[] BossMask = { 4, 1, 3, 7, 7 };
    static readonly float[] BossCdMin = { 11f, 10f, 9f, 8f, 6.5f };
    static readonly float[] BossCdMax = { 15f, 13f, 12f, 11f, 9.5f };
    static readonly float[] BossPrep = { 1.0f, 0.9f, 0.85f, 0.8f, 0.7f };
    static readonly float[] BossFirst = { 7f, 6f, 5.5f, 5f, 4f };
    static readonly float[] BossRushSpeed = { 30f, 30f, 32f, 34f, 36f };

    // ui.js が階級番号を足してくれるまでは、ボスの必殺の種類から階級を決める
    static int BossTierFromSp(int sp) { switch (sp) { case 0: return 0; case 2: return 1; case 6: return 2; case 7: return 3; case 10: return 4; default: return -1; } }

    void BossStart(int i)
    {
        if (cpuFix[i] == null || bossTierSet[i] < 0 || bossTierSet[i] > 4) { bs[i] = null; return; }
        int t = bossTierSet[i];
        bs[i] = new BossSt { tier = t, cd = BossFirst[t] + (float)rng.NextDouble() * 2f };
    }

    void BossEnd(Koma k, BossSt s, float coast = 0.12f)
    {
        s.mode = 0; k.dashT = Mathf.Max(k.dashT, coast);
        s.cd = Mathf.Lerp(BossCdMin[s.tier], BossCdMax[s.tier], (float)rng.NextDouble());
        k.dashCd = Mathf.Max(k.dashCd, 0.8f);
    }

    void BossTelegraph(Koma k, BossSt s)
    {
        Pulse(k.pos, new Color(1f, 0.25f, 0.1f), 14f, 16f);
        Wave(k.pos, 6f);
        Spark(k.Center, Vector3.up * 0.5f, 26, 1.2f);
        EmitEv("board", k, 0);
        k.dashCd = Mathf.Max(k.dashCd, 1.0f);
    }

    void BossLaunchGround(Koma k, BossSt s, Vector3 dir, float sp, float sec)
    {
        k.vel = new Vector3(dir.x * sp, k.vel.y, dir.z * sp);
        k.lockT = 0f; k.dashFrom = k.pos; k.dashDirG = dir; k.dashStop = DashReach(k.pos, dir); k.dashGuardT = sec + 1.4f;
        k.dashT = sec; k.dashBrakeT = sec + 0.5f;
        Dust(k.pos, 10);
    }

    Koma BossTarget(Koma k)
    {
        if (player != null && player.alive && player.root.activeSelf) return player;
        var b = brains[k.idx];
        if (b.target >= 0 && komas[b.target].alive) return komas[b.target];
        return Nearest(k);
    }

    // true なら、この枠の CPU の動きは技が決める（通常の頭は動かさない）
    bool BossThink(Koma k, float dt, out Vector2 move, out bool dash)
    {
        move = Vector2.zero; dash = false;
        var s = bs[k.idx];
        if (s == null || bossOff || phase != "fight" || !k.alive || practice) return false;
        if (s.mode != 0 && (k.clingT > 0 || k.specialPhase > 0 || k.frostT > 0 || k.chainTo != null || k.anchorT > 0)) { BossEnd(k, s); s.cd = Mathf.Max(s.cd, 2f); return false; }
        var t = BossTarget(k);
        if (t == null) { s.mode = 0; return false; }
        Vector3 to = t.pos - k.pos; to.y = 0; float dist = to.magnitude;
        Vector3 fwd = dist > 0.01f ? to / dist : Vector3.forward;
        s.t += dt;
        float P = BossPrep[s.tier];

        if (s.mode == 0)
        {
            s.cd -= dt;
            if (s.cd > 0f && s.force < 0) return false;
            if (!k.grounded || k.lockT > 0 || k.Bracing || k.dashT > 0 || k.dashBrakeT > 0 || k.superT > 0) return false;
            int m = s.force;
            if (m < 0)
            {
                // 相手が近すぎ・遠すぎの時は出さない（体当たりと急降下は近め、ジグザグは遠め）
                int mask = BossMask[s.tier]; int[] pick = new int[3]; int n = 0;
                if ((mask & 1) != 0 && dist > 3.5f && dist < 15f) pick[n++] = 0;
                if ((mask & 2) != 0 && dist > 6f && dist < 18f) pick[n++] = 1;
                if ((mask & 4) != 0 && dist > 5f && dist < 18f) pick[n++] = 2;
                if (n == 0) { s.cd = 0.4f; return false; }
                m = pick[rng.Next(n)];
                // 同じ技が続かない
                if (n > 1 && m == s.move && rng.NextDouble() < 0.7) m = pick[(System.Array.IndexOf(pick, m) + 1) % n];
            }
            s.force = -1; s.move = m; s.mode = 1; s.t = 0f; s.chained = false; s.dir = fwd;
            BossTelegraph(k, s);
            return true;
        }

        // ---- 溜め（光って低く鳴る。ここは動かず、見てから避けられる）
        if (s.mode == 1)
        {
            float pt = s.move == 0 ? P * 0.5f : s.chained ? P * 0.6f : P;
            float rate = s.move == 2 ? Mathf.Lerp(9f, 24f, Mathf.Clamp01(s.t / pt)) : 14f;
            k.hitFlash = ((int)(s.t * rate) % 2 == 0) ? 0.07f : 0f;
            k.vel = new Vector3(k.vel.x * 0.85f, k.vel.y, k.vel.z * 0.85f);
            if (s.move == 2 && s.t > pt * 0.5f && s.t - dt <= pt * 0.5f) EmitEv("board", k, 0);
            if (s.move == 2 && s.t < pt - 0.22f) s.dir = fwd;   // 狙いは溜めの最後の0.22秒で固定（横へ動けば外れる）
            if (s.t < pt) return true;
            if (s.move == 0)
            {   // 跳ぶ（人の跳躍の2倍近い高さ）
                k.vel = new Vector3(0, 13.5f, 0); k.grounded = false; k.airDashUsed = 0; k.dashT = 0f;
                Dust(k.pos, 8); EmitEv("jump", k, 2); Spark(k.Center, Vector3.up, 20, 1.2f);
                s.mode = 2; s.t = 0f; return true;
            }
            if (s.move == 1)
            {
                s.mode = 4; s.leg = 0; s.lt = 0f; s.sign = rng.NextDouble() < 0.5 ? 1f : -1f; s.t = 0f; s.lt = -1f;
                return true;
            }
            // 体当たり: 向きは溜めの最後に決めた先
            float sp = BossRushSpeed[s.tier];
            Vector3 d = s.dir; d.y = 0; d = d.sqrMagnitude > 0.01f ? d.normalized : fwd;
            BossLaunchGround(k, s, d, sp, 0.55f);
            k.spin -= 1.8f; k.lossDash += 1.8f; k.dashes++;
            Pulse(k.pos, new Color(1f, 0.5f, 0.2f), 16f, 18f); Wave(k.pos, 8f); Spark(k.Center, d, 36, 1.6f);
            EmitEv("super", k, 0); EmitEv("dash", k, 2);
            s.cnt[2]++; s.mode = 5; s.t = 0f;
            return true;
        }

        // ---- 跳び上がり（相手の真上へ寄る）
        if (s.mode == 2)
        {
            k.hitFlash = ((int)(s.t * 14f) % 2 == 0) ? 0.07f : 0f;
            Vector3 hv = new Vector3(k.vel.x, 0, k.vel.z);
            Vector3 want = fwd * Mathf.Min(dist * 3.2f, 13f);
            hv = Vector3.Lerp(hv, want, 1f - Mathf.Exp(-9f * dt));
            k.vel = new Vector3(hv.x, k.vel.y, hv.z);
            if (k.grounded && s.t > 0.1f) { BossEnd(k, s); return false; }
            if (k.vel.y <= 0.5f && s.t > 0.2f)
            {
                Vector3 aim = t.Center + new Vector3(t.vel.x, 0, t.vel.z) * 0.12f - k.Center;
                aim.Normalize(); if (aim.y > -0.6f) { aim.y = -0.6f; aim.Normalize(); }
                s.dir = aim; k.vel = aim * 30f; k.dashT = 0.8f; k.airDashUsed = 1; k.diveTarget = -1;
                k.spin -= 1.5f; k.lossDash += 1.5f; k.dashes++;
                Pulse(k.pos, new Color(1f, 0.4f, 0.15f), 16f, 18f); Spark(k.Center, aim, 30, 1.4f);
                EmitEv("dive", k, 0); EmitEv("super", k, 0);
                s.cnt[0]++; s.mode = 3; s.t = 0f;
            }
            return true;
        }
        // ---- 急降下（狙いは出だしで決まる。横へ動けば外れる）
        if (s.mode == 3)
        {
            k.hitFlash = ((int)(s.t * 20f) % 2 == 0) ? 0.05f : 0f;
            if ((k.grounded && s.t > 0.08f) || s.t > 1.3f) { BossEnd(k, s, 0.1f); return false; }
            k.vel = new Vector3(s.dir.x * 30f, Mathf.Min(k.vel.y, s.dir.y * 30f), s.dir.z * 30f); k.dashT = 0.3f;
            return true;
        }
        // ---- ジグザグ（短い高速のダッシュを、左右に振りながら続けて出す。人は1秒に1回しか出せない）
        if (s.mode == 4)
        {
            s.lt -= dt;
            const int Legs = 5; const float LegSec = 0.24f;
            if (s.lt <= 0f)
            {
                if (s.leg >= Legs)
                {
                    s.cnt[1]++;
                    if (s.tier >= 4 && rng.NextDouble() < 0.4 && dist > 5f) { s.move = 2; s.mode = 1; s.t = 0f; s.chained = true; s.dir = fwd; BossTelegraph(k, s); return true; }
                    BossEnd(k, s, 0.25f); return false;
                }
                bool last = s.leg == Legs - 1;
                Vector3 d = Quaternion.AngleAxis(last ? 0f : s.sign * 42f, Vector3.up) * fwd;
                s.sign = -s.sign;
                if (DashReach(k.pos, d) < 3.5f) { Vector3 c = new Vector3(-k.pos.x, 0, -k.pos.z); d = c.sqrMagnitude > 0.01f ? c.normalized : fwd; }
                BossLaunchGround(k, s, d, 21f * Mathf.Max(1f, k.st.speed), LegSec + 0.04f);
                k.hitFlash = 0.04f; Spark(k.Center, d, 8, 0.8f);
                EmitEv("dash", k, 2);
                if (s.leg == 0) { k.spin -= 1.8f; k.lossDash += 1.8f; k.dashes++; }
                s.leg++; s.lt = LegSec;
            }
            return true;
        }
        // ---- 体当たり（まっすぐ。曲がらない）
        if (s.mode == 5)
        {
            if (s.t > 0.6f || (!k.grounded && s.t > 0.1f)) { BossEnd(k, s, 0.2f); return false; }
            return true;
        }
        s.mode = 0; return false;
    }
}
