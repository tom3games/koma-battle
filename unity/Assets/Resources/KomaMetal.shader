// コマと金属の部品。Standard の光に、角の光（uv2 = 辺までの距離 m）・塗装のはげから見える鋼（_MainTex の A=0）・縁の光を足す
Shader "Koma/Metal"
{
    Properties
    {
        _Color ("Color", Color) = (1,1,1,1)
        _MainTex ("Tex", 2D) = "white" {}
        _Glossiness ("Gloss", Range(0,1)) = 0.5
        _Metallic ("Metal", Range(0,1)) = 0
        _EdgeW ("角の幅 m", Float) = 0.008
        _EdgeA ("角の光", Float) = 0.8
        _Rim ("縁の光", Float) = 1
    }
    SubShader
    {
        Tags { "RenderType"="Opaque" }
        CGPROGRAM
        #pragma surface surf Standard exclude_path:deferred exclude_path:prepass noforwardadd nolightmap nodynlightmap nodirlightmap noshadowmask nometa nolppv addshadow
        #pragma target 3.0
        sampler2D _MainTex; fixed4 _Color; half _Glossiness, _Metallic, _EdgeA, _Rim; float _EdgeW; fixed4 _KBRim;
        struct Input { float2 uv_MainTex; float2 uv2_MainTex; float3 viewDir; float3 worldNormal; };
        void surf (Input IN, inout SurfaceOutputStandard o)
        {
            fixed4 t = tex2D(_MainTex, IN.uv_MainTex);
            half bare = 1 - t.a;
            fixed3 alb = lerp(t.rgb * _Color.rgb, fixed3(0.62, 0.63, 0.66) * t.rgb, bare);
            half metal = lerp(_Metallic, 0.85, bare), gl = _Glossiness * lerp(0.72, 1.06, saturate((t.g - 0.75) * 4));
            // 角: 面の端からの距離。離れて見る時も 1 画素ほどは残す
            float hw = IN.uv2_MainTex.y, d = hw - abs(IN.uv2_MainTex.x), px = fwidth(IN.uv2_MainTex.x) + 1e-5;
            half e = hw > 0.004 ? (1 - smoothstep(_EdgeW * 0.45, _EdgeW + px * 0.6, d)) * saturate(hw / (px * 2.5)) : 0;
            e *= _EdgeA * (0.75 + 0.25 * t.g);
            o.Albedo = lerp(alb, lerp(fixed3(0.9, 0.91, 0.94), alb, 0.35), e); o.Metallic = lerp(metal, 0.55, e); o.Smoothness = saturate(lerp(gl, 0.86, e));
            // 縁の光: 上と斜め後ろの照明が回り込む分。床から輪郭を浮かせる
            float3 wn = normalize(IN.worldNormal);
            half f = 1 - saturate(dot(normalize(IN.viewDir), wn)); f = f * f * f;
            o.Emission = _KBRim.rgb * (f * _Rim * saturate(0.45 + 0.55 * wn.y)) + alb * (e * 0.12 + 0.07 * saturate(wn.y));
        }
        ENDCG
    }
}
