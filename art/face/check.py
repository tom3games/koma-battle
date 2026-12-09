# 全パーツの組み合わせの数値検査。縁のマゼンタ残り・はみ出し・頭頂のはげ・目口が顔の外に出る
import sys; sys.path.insert(0,'.')
from compose import *
import itertools
bad=[]
# 1 縁の色残り（マゼンタ寄りで不透明に近い画素）
for cat in ['heads','hair','eyes','brows','mouths','beards','acc']:
    for i in range(8):
        a=np.asarray(load(cat,i)).astype(int); m=(a[...,3]>80)&(a[...,0]>170)&(a[...,2]>170)&(a[...,1]<110)
        if m.sum()>20: bad.append(f'縁の色残り {cat}{i} {m.sum()}')
# 2 表示窓から出る
for cat,n in [('heads',8),('eyes',8),('brows',8),('mouths',8),('beards',8),('acc',8),('hair',8)]:
    for i in range(n):
        cr,x,y,w,h=place(cat,i)
        if cat in('eyes','brows','mouths','acc') and (x<VX or y<VY or x+w>VX+VS or y+h>VY+VS): bad.append(f'窓から出る {cat}{i} {x},{y},{w},{h}')
for h in range(8):
    hp=place('hair',h)
    if hp[2]<VY or hp[1]<VX or hp[1]+hp[3]>VX+VS: bad.append(f'髪が窓から出る 髪{h} {hp[1:]}')
# 3 頭ごとに: 目・眉・口が肌の中に入っているか
def skinmask(s):
    cr,x,y,w,h=place('heads',s); m=np.zeros((C,C),bool)
    a=np.asarray(cr)[...,3]>128
    yy0=y+OX; xx0=x+OX; m[yy0:yy0+h,xx0:xx0+w]=a
    return m
def layermask(p):
    cr,x,y,w,h=p; m=np.zeros((C,C),bool); a=np.asarray(cr)[...,3]>128
    m[y+OX:y+OX+h,x+OX:x+OX+w]=a; return m
from scipy import ndimage as ndi
for s in range(8):
    sk=skinmask(s); inner=ndi.binary_erosion(sk,iterations=6)
    for cat in ['eyes','brows','mouths']:
        for i in range(8):
            m=layermask(place(cat,i)); out=(m&~inner).sum()
            if out>0: bad.append(f'顔の外 {cat}{i} 頭{s} {out}画素')
# 4 髪と頭: 肌が髪の外へ突き出す（頭頂のはげ・横のはみ出し）
for h in range(8):
    hp=place('hair',h); back=layermask(hp)
    fr=hair_front(hp,EYE_Y+8); cover=back|layermask((fr,)+hp[1:])
    above=np.maximum.accumulate(cover,axis=0)   # 同じ列で自分より上に髪がある
    for s in range(8):
        sk=skinmask(s)
        ys=np.arange(C)[:,None]-OX
        bald=sk&~above&(ys<EYE_Y+8)
        n=int(bald.sum())
        if n>40: bad.append(f'頭頂が出る 髪{h} 頭{s} {n}画素')
        # 目の高さまでの各行で、肌が髪の左右端より外へ出る
        side=0
        for r in range(OX+EYE_Y-120,OX+EYE_Y+8):
            hx=np.nonzero(cover[r])[0]; sx=np.nonzero(sk[r])[0]
            if len(sx) and (not len(hx) or sx.min()<hx.min()-5 or sx.max()>hx.max()+5): side+=1
        if side>3: bad.append(f'肌が髪の幅の外 髪{h} 頭{s} {side}行')
print('検査 件数',len(bad))
for b in bad[:60]: print(b)
