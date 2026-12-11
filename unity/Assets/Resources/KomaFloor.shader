// 床: 板の継ぎ目・ボルト・細い溝の凹凸と、板ごとの滑らかさの差を式で描く（絵を大きくしなくても寄ってぼけない）。
// コマの真下の影（_KBK: xyz=位置 w=半径）も床の側で落とすので、坂でもずれない
Shader "Koma/Floor"
{
    Properties
    {
        _Color ("Color", Color) = (1,1,1,1)
        _MainTex ("Tex (A: 1=地 0=塗装)", 2D) = "white" {}
        _Detail ("Detail (RG 凹凸 B 滑らかさ A 明るさ)", 2D) = "gray" {}
        _Gloss ("Gloss", Float) = 0.5
        _Metal ("Metal", Float) = 0.5
        _Bump ("Bump", Float) = 0.5
        _Wear ("板ごとの差", Float) = 1
        _Smudge ("むら", Float) = 1
        _Gap ("継ぎ目の幅", Float) = 0.02
        _Rings ("Rings", Vector) = (7,11.5,16,99)
        _Seg ("Seg", Float) = 24
        _Mound ("Mound xz r", Vector) = (0,0,0,0)
        _LipR ("Lip", Float) = 99
        _Bolt ("Bolt", Float) = 1
        _Ice ("Ice", Float) = 0
    }
    SubShader
    {
        Tags { "RenderType"="Opaque" "Queue"="Geometry" }
        Pass
        {
            Tags { "LightMode"="ForwardBase" }
            CGPROGRAM
            #pragma target 3.0
            #pragma vertex vert
            #pragma fragment frag
            #pragma multi_compile_fwdbase nolightmap nodynlightmap nodirlightmap noshadowmask
            #pragma multi_compile_fog
            #pragma multi_compile _ KB_LOW
            #include "UnityCG.cginc"
            #include "Lighting.cginc"
            #include "AutoLight.cginc"
            struct v2f { float4 pos : SV_POSITION; float2 uv : TEXCOORD0; float3 op : TEXCOORD1; float3 wp : TEXCOORD2; half3 n : TEXCOORD3; half3 vl : TEXCOORD4; UNITY_FOG_COORDS(5) UNITY_SHADOW_COORDS(6) };
            sampler2D _MainTex, _Detail;
            fixed4 _Color; float _Gloss, _Metal, _Bump, _Wear, _Smudge, _Gap, _Seg, _LipR, _Bolt, _Ice; float4 _Rings, _Mound;
            float4 _KBK[4];

            v2f vert (appdata_base v)
            {
                v2f o; UNITY_INITIALIZE_OUTPUT(v2f, o);
                o.pos = UnityObjectToClipPos(v.vertex); o.uv = v.texcoord.xy; o.op = v.vertex.xyz;
                o.wp = mul(unity_ObjectToWorld, v.vertex).xyz; o.n = v.normal;
                #ifdef VERTEXLIGHT_ON
                o.vl = Shade4PointLights(unity_4LightPosX0, unity_4LightPosY0, unity_4LightPosZ0, unity_LightColor[0].rgb, unity_LightColor[1].rgb, unity_LightColor[2].rgb, unity_LightColor[3].rgb, unity_4LightAtten0, o.wp, UnityObjectToWorldNormal(v.normal));
                #endif
                UNITY_TRANSFER_SHADOW(o, v.texcoord1.xy); UNITY_TRANSFER_FOG(o, o.pos);
                return o;
            }
            float bev(float d, float w, float px) { return saturate(1 - d / w) * saturate(w * 1.6 / px); }
            float gapLine(float d, float px) { return (1 - smoothstep(_Gap * 0.5, _Gap * 0.5 + px, d)) * saturate(_Gap * 1.6 / px + 0.12); }

            fixed4 frag (v2f i) : SV_Target
            {
                float2 o = i.op.xz; float r = length(o);
                float px = max(length(ddx(i.op)), length(ddy(i.op)));
                float2 q = o; float rr = r, seg = _Seg; float4 rg = _Rings; float part = 0;
                float2 m = o - _Mound.xy; float md = length(m);
                if (md < _Mound.z) { q = m; rr = md; seg = 12; rg = float4(0.75, 2.2, 3.45, 99); part = 5; }
                else if (r > _LipR) { seg = 48; rg = float4(_LipR + 0.02, _LipR + 0.42, _LipR + 1.25, 99); part = 9; }
                float2 dir = q / max(rr, 0.01), tang = float2(-dir.y, dir.x);
                float ak = seg * 0.15915494, a = atan2(q.y, q.x) * ak;
                float rad = step(rg.x, rr);
                float sp = rad > 0.5 ? (a - round(a)) / ak * rr : 9;
                float4 d4 = rr - rg; float dr = d4.x;
                if (abs(d4.y) < abs(dr)) dr = d4.y; if (abs(d4.z) < abs(dr)) dr = d4.z; if (abs(d4.w) < abs(dr)) dr = d4.w;
                float ringId = dot(step(rg, rr), float4(1,1,1,1));
                float h = frac(sin(floor(a) * rad * 12.9898 + ringId * 78.233 + part) * 43758.5453);
                float adr = abs(dr), asp = abs(sp);

                fixed4 tx = tex2D(_MainTex, i.uv);
                float3 alb = tx.rgb * _Color.rgb; float paint = 1 - tx.a;
                float gloss = _Gloss, metal = _Metal * (1 - paint);
                float2 duv = part > 8 ? float2(atan2(o.y, o.x) * 12, i.wp.y) * 0.5 : o * 0.23;
                float4 dt = tex2D(_Detail, duv);
                float2 p = (dt.rg - 0.5) * _Bump;
                alb *= lerp(1, 0.78 + 0.44 * dt.a, saturate(0.35 + _Smudge));
                gloss += (dt.b - 0.5) * 0.3 * _Smudge;
                #ifndef KB_LOW
                gloss += (tex2D(_Detail, o * 0.041 + 0.3).b - 0.5) * 0.4 * _Smudge;
                #endif
                if (_Ice < 0.5)
                {
                    alb *= 1 + (h - 0.5) * 0.2 * _Wear; gloss += (h - 0.5) * 0.24 * _Wear;
                    p += (float2(h, frac(h * 7.13)) - 0.5) * 0.03 * _Wear;
                    // 継ぎ目: 角の丸みと溝
                    p -= dir * sign(dr) * bev(adr, 0.07, px) * 0.6 + tang * sign(sp) * bev(asp, 0.07, px) * 0.6;
                    float g = saturate(gapLine(adr, px) + gapLine(asp, px));
                    float dm = min(adr, asp);
                    alb += (smoothstep(0.16, 0.03, dm) * dt.a) * 0.07 * (1 - paint) * saturate(0.1 / px);   // 角の擦れ
                    alb *= 1 - 0.8 * g; gloss *= 1 - 0.6 * g;
                    // ボルト: 輪の継ぎ目の両側
                    #ifndef KB_LOW
                    float bs = part > 4 ? 2 : 3;
                    float b1 = (frac(a * bs) - 0.5) / (ak * bs) * rr, b2 = adr - 0.24; float bd = length(float2(b1, b2));
                    float bon = _Bolt * step(rg.x - 0.5, rr) * saturate(0.11 / px);
                    float bolt = (1 - smoothstep(0.075, 0.075 + px, bd)) * bon;
                    alb *= 1 - 0.5 * (smoothstep(0.14, 0.07, bd) * (1 - bolt)) * bon;
                    alb = lerp(alb, float3(0.4, 0.41, 0.43) * (0.7 + 0.5 * dt.a), bolt * 0.8); metal = lerp(metal, 0.75, bolt); gloss = lerp(gloss, 0.62, bolt);
                    p += (tang * b1 + dir * sign(dr) * b2) * 9 * bolt;
                    // 削りの細い溝（同心）。遠くでは消す
                    p += dir * sin(rr * 46) * 0.05 * _Bolt * saturate(0.03 / px) * (1 - paint);
                    #endif
                    gloss = lerp(gloss, 0.34, paint * 0.7); p *= 1 - 0.35 * paint;
                }
                else
                {
                    // 氷: 底は暗い青、上に霜とひび。帯の縁ほど白い霜
                    float4 d2 = tex2D(_Detail, o * 0.07 + 0.17);
                    float frost = saturate((d2.a - 0.42) * 1.5) * 0.4 + smoothstep(0.5, 0.0, adr + (dt.a - 0.5) * 0.35) * 0.6;
                    float crack = smoothstep(0.012, 0.0, abs(d2.b - 0.5)) * saturate(0.12 / px);
                    alb = _Color.rgb * (0.7 + 0.4 * dt.a); alb = lerp(alb, float3(0.62, 0.74, 0.8), saturate(frost) * 0.75); alb = lerp(alb, float3(0.7, 0.86, 0.94), crack * 0.3);
                    gloss = lerp(0.93, 0.4, saturate(frost)); metal = 0; p = (dt.rg - 0.5) * 0.12 + (d2.rg - 0.5) * 0.35 * (1 - frost);
                }
                gloss = saturate(gloss); gloss = min(gloss, 0.95);
                float3 N = UnityObjectToWorldNormal(normalize(i.n + float3(p.x, 0, p.y)));
                float3 V = normalize(_WorldSpaceCameraPos - i.wp), L = _WorldSpaceLightPos0.xyz, H = normalize(V + L);
                UNITY_LIGHT_ATTENUATION(atten, i, i.wp);
                float ndl = saturate(dot(N, L)), nh = saturate(dot(N, H)), lh = saturate(dot(L, H)), nv = saturate(dot(N, V));
                float omr = 0.779 * (1 - metal);
                float3 dif = alb * omr, spc = lerp(float3(0.22, 0.22, 0.22), alb, metal);
                float pr = 1 - gloss, al = max(pr * pr, 0.01), dd = nh * nh * (al * al - 1) + 1.00001;
                float st = min(al / (max(0.32, lh) * (1.5 + al) * dd), 4);
                float3 R = reflect(-V, N);
                float3 env = UNITY_SAMPLE_TEXCUBE_LOD(unity_SpecCube0, R, pr * (1.7 - 0.7 * pr) * 6).rgb;
                float f4 = (1 - nv) * (1 - nv); f4 *= f4;
                // 明かりの溜まり（真ん中が明るい）と、コマの真下の影
                float pool = lerp(1.0, 0.66, smoothstep(7, 23, length(i.wp.xz)));
                float ao = 1;
                for (int k = 0; k < 4; k++)
                {
                    float3 kd = i.wp - _KBK[k].xyz; float rk = max(_KBK[k].w, 0.01);
                    float e = dot(kd.xz, kd.xz) / (rk * rk);
                    ao *= 1 - step(0.02, _KBK[k].w) * 0.84 * exp(-e * 0.95) * saturate(1.15 + kd.y / (rk * 1.6));
                }
                float3 c = (dif + st * spc) * _LightColor0.rgb * ndl * atten * lerp(1, ao, 0.5);
                c += dif * (ShadeSH9(half4(N, 1)) + i.vl) * ao;
                c += env * lerp(spc, saturate(gloss + 1 - omr) , f4 * 0.55) * (1 - 0.28 * al * pr) * ao * lerp(0.75, 1, atten);
                c *= pool;
                UNITY_APPLY_FOG(i.fogCoord, c);
                return fixed4(c, 1);
            }
            ENDCG
        }
        Pass
        {
            Tags { "LightMode"="ShadowCaster" }
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma multi_compile_shadowcaster
            #include "UnityCG.cginc"
            struct v2f { V2F_SHADOW_CASTER; };
            v2f vert (appdata_base v) { v2f o; TRANSFER_SHADOW_CASTER_NORMALOFFSET(o) return o; }
            float4 frag (v2f i) : SV_Target { SHADOW_CASTER_FRAGMENT(i) }
            ENDCG
        }
    }
}
