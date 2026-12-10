using System.Globalization;
using System.IO;
using System.Text;
using UnityEngine;

// 検査用: 刃5種の形を JSON に書き出す（バッチ: -executeMethod KomaDump.Run -out 出力先）
public static class KomaDump
{
    public static void Run()
    {
        string outp = null; var a = System.Environment.GetCommandLineArgs();
        for (int i = 0; i < a.Length - 1; i++) if (a[i] == "-out") outp = a[i + 1];
        var mats = new Materials();
        var sb = new StringBuilder("[");
        for (int lf = 0; lf < 2; lf++)
            for (int t = 0; t < 5; t++)
            {
                var k = new Koma(0, t, 0, 0, new Color(0.95f, 0.25f, 0.15f), mats, lf == 1);
                if (sb.Length > 1) sb.Append(',');
                sb.Append("{\"top\":" + t + ",\"left\":" + lf + ",\"parts\":[");
                bool first = true;
                foreach (var mf in k.root.GetComponentsInChildren<MeshFilter>())
                {
                    if (mf.gameObject.name != "part" && mf.gameObject.name != "ghost") continue;
                    var c = mf.GetComponent<MeshRenderer>().sharedMaterial.HasProperty("_Color") ? mf.GetComponent<MeshRenderer>().sharedMaterial.color : Color.white;
                    if (!first) sb.Append(','); first = false;
                    sb.Append("{\"n\":\"" + mf.gameObject.name + "\",\"c\":[" + F(c.r) + "," + F(c.g) + "," + F(c.b) + "],\"v\":[");
                    var M = k.root.transform.worldToLocalMatrix * mf.transform.localToWorldMatrix;
                    var vs = mf.sharedMesh.vertices; for (int i = 0; i < vs.Length; i++) { var p = M.MultiplyPoint3x4(vs[i]); sb.Append((i > 0 ? "," : "") + F(p.x) + "," + F(p.y) + "," + F(p.z)); }
                    sb.Append("],\"t\":["); var ts = mf.sharedMesh.triangles; for (int i = 0; i < ts.Length; i++) sb.Append((i > 0 ? "," : "") + ts[i]);
                    sb.Append("]}");
                }
                sb.Append("]}");
            }
        sb.Append("]"); File.WriteAllText(outp, sb.ToString());
        Debug.Log("KOMA_DUMP " + outp);
    }
    static string F(float v) => v.ToString("0.####", CultureInfo.InvariantCulture);
}
