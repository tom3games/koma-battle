# 生成シート → パーツごとの透過 PNG（pieces/）。マゼンタ抜き・灰色パーツは明るさをそろえる
import numpy as np, os, sys
from PIL import Image
from scipy import ndimage as ndi
D=os.path.dirname(os.path.abspath(__file__)); os.makedirs(D+'/pieces',exist_ok=True)
def key(path):
    a=np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    r,g,b=a[...,0],a[...,1],a[...,2]
    k=np.minimum(r,b)-g
    al=1-np.clip((k-100)/70,0,1)
    al=np.clip((al-0.2)/0.6,0,1)
    M=np.array([255,0,255],np.float32)
    aa=np.maximum(al,1e-3)[...,None]
    c=np.where(al[...,None]<0.98,(a-(1-aa)*M)/aa,a).clip(0,255)
    return c,al
GRAY={'heads','hair','brows','beards'}
for cat in ['heads','hair','eyes','brows','mouths','beards','acc']:
    p=f'{D}/raw_{cat}.png'
    if not os.path.exists(p): continue
    c,al=key(p); H,W=al.shape; cw,ch=W//4,H//2
    # つながり（40px 膨らませてまとめる）ごとに、重心のあるセルへ割り当てる。セルをまたぐ髪の端を落とさない
    grp,gn=ndi.label(ndi.binary_dilation(al>0.5,iterations=10))
    cellof=np.full(al.shape,-1,np.int8)
    for g in range(1,gn+1):
        m=grp==g; ys,xs=np.nonzero(m)
        cellof[m]=min(int(ys.mean()//ch),1)*4+min(int(xs.mean()//cw),3)
    for i in range(8):
        sel=(cellof==i)
        ys,xs=np.nonzero(sel)
        if not len(ys): continue
        x0=max(0,int(xs.min())-8); y0=max(0,int(ys.min())-8); x1=int(xs.max())+9; y1=int(ys.max())+9
        # 出力の大きさはセル相当に固定せず、含まれる範囲で切る（位置は bbox で決めるので不問）
        cc=c[y0:y1,x0:x1].copy(); aa=(al*sel)[y0:y1,x0:x1].copy()
        # 小さなゴミを消す
        lab,n=ndi.label(aa>0.5)
        if n:
            sz=ndi.sum(aa>0.5,lab,range(1,n+1)); 
            for j,s in enumerate(sz):
                if s<12: aa[lab==j+1]=0
        if cat in GRAY:
            l=cc@np.array([.299,.587,.114],np.float32)
            op=(aa>0.9)&(l>110)
            p90=np.percentile(l[op],90) if op.sum()>50 else 230
            l=np.clip(l*(250/p90),0,255)
            cc=np.dstack([l,l,l])
        if cat=='hair':
            # 顔の輪郭（髪の穴をふちどる細い線）を消す。穴の外側の背景につながらない内側のマゼンタ = 穴
            bg=aa<0.5
            lab2,n2=ndi.label(bg)
            outer=lab2[0,0]
            hole=bg&(lab2!=outer)
            # 穴のサイズだけ残す（ゴミ除去）
            lh,nh=ndi.label(hole)
            if nh:
                hs=ndi.sum(hole,lh,range(1,nh+1)); hole=lh==(1+int(np.argmax(hs)))
            l=cc[...,0]
            fill=(aa>0.9)&(l>120)
            near_fill=ndi.binary_dilation(fill,iterations=3)
            ring=ndi.binary_dilation(hole,iterations=7)&~hole
            rm=ring&~near_fill&(aa>0)
            aa[rm]=0
            # 穴の外の顎の下の線（穴を囲む輪郭の残り）も同様に
            np.save(f'{D}/pieces/hair{i}_hole.npy',hole)
        out=np.dstack([cc,aa*255]).clip(0,255).astype(np.uint8)
        im=Image.fromarray(out,'RGBA')
        im.save(f'{D}/pieces/{cat}{i}.png')
print('cut done')
