import sys; sys.path.insert(0,'.')
import compose
from compose import *
exec(open('check.py').read().split('# 1 縁の色残り')[0].replace('bad=[]',''))
from scipy import ndimage as ndi
def skinmask(s):
    cr,x,y,w,h=place('heads',s); m=np.zeros((C,C),bool); a=np.asarray(cr)[...,3]>128
    m[y+OX:y+OX+h,x+OX:x+OX+w]=a; return m
def layermask(p):
    cr,x,y,w,h=p; m=np.zeros((C,C),bool); a=np.asarray(cr)[...,3]>128
    m[y+OX:y+OX+h,x+OX:x+OX+w]=a; return m
SK=[skinmask(s) for s in range(8)]
def score(h):
    hp=place('hair',h); back=layermask(hp)
    pen=0 if (hp[2]>=VY+4 and hp[1]>=VX+4 and hp[1]+hp[3]<=VX+VS-4) else 500
    fr=hair_front(hp,EYE_Y+8); cover=back|layermask((fr,)+hp[1:]); above=np.maximum.accumulate(cover,axis=0)
    ys=np.arange(C)[:,None]-OX; tot=0
    for sk in SK:
        tot+=int((sk&~above&(ys<EYE_Y+8)).sum())//20
        for r in range(OX+EYE_Y-120,OX+EYE_Y+8):
            hx=np.nonzero(cover[r])[0]; sx=np.nonzero(sk[r])[0]
            if len(sx) and (not len(hx) or sx.min()<hx.min()-1 or sx.max()>hx.max()+1): tot+=1
    return tot+pen
best={}
for h in range(8):
    res=[]
    for s in [1.15,1.2,1.25,1.3,1.35,1.4]:
        for dy in [0,-8,-16,-24]:
            compose.PL[f'hair{h}']={'s':s,'dy':dy}
            res.append((score(h)+ (s-1.2)*40 + (-dy)*0.2, s, dy))
    res.sort(); best[f'hair{h}']={'s':res[0][1],'dy':res[0][2]}
    print(h,res[0],[r for r in res if r[1]==1.2 and r[2]==0][0])
json.dump(best,open('place.json','w'))
