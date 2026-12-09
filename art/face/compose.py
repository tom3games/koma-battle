import numpy as np, os, json, sys
from PIL import Image
D=os.path.dirname(os.path.abspath(__file__))
C=768; OX=128
VX,VY,VS=2,-8,508   # 表示窓（顔座標）
def load(cat,i):
    p=f'{D}/pieces/{cat}{i}.png'
    return Image.open(p).convert('RGBA') if os.path.exists(p) else None
def bbox(im): return im.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox()
# 配置: [scale, anchor x, anchor y, 基準('c'=bbox中心 'b'=下 't'=上)]
SLOPE=0.5; EYE_Y=300; BROW_Y=252; MOUTH_Y=402; CHIN=466
SC={'eyes':0.62,'brows':0.62,'mouths':0.5}
PLACE_FILE=D+'/place.json'
PL={
 'acc0':dict(cx=256,cy=EYE_Y,s=0.72),'acc1':dict(cx=256,cy=215,s=0.62),'acc2':dict(cx=222,cy=300,s=0.6),
 'acc3':dict(cx=279,cy=292,s=0.62),'acc4':dict(cx=256,cy=200,s=0.8),'acc5':dict(cx=256,cy=345,s=0.5),
 'acc6':dict(cx=256,cy=345,s=0.7),'acc7':dict(cx=256,cy=318,s=0.95),
 'beards0':dict(cx=256,bot=CHIN-8,s=1.0),'beards1':dict(cx=256,cy=MOUTH_Y-32,s=0.9),'beards2':dict(cx=256,cy=MOUTH_Y-30,s=0.7),
 'beards3':dict(cx=256,bot=CHIN-6,s=1.1),'beards4':dict(cx=256,top=325,s=0.75),'beards5':dict(cx=256,top=MOUTH_Y-45,s=0.85),
 'beards6':dict(cx=256,cy=362,s=0.95),'beards7':dict(cx=256,bot=CHIN-4,s=0.9)}
if os.path.exists(PLACE_FILE): PL.update(json.load(open(PLACE_FILE)))
def place(cat,i):
    """戻り値: (cropped RGBA, x, y, w, h) キャンバス座標(512)"""
    im=load(cat,i)
    if im is None: return None
    bb=bbox(im); cr=im.crop(bb); w,h=cr.size
    ov=PL.get(f'{cat}{i}',{})
    if cat=='heads':
        s=ov.get('s',1.0); cx=256+ov.get('dx',0); bot=522+ov.get('dy',0)
        W,H=round(w*s),round(h*s); x=round(cx-W/2); y=bot-H
    elif cat=='hair':
        hole=np.load(f'{D}/pieces/hair{i}_hole.npy'); ys,xs=np.nonzero(hole)
        hx=(xs.min()+xs.max())/2; hb=ys.max()
        s=ov.get('s',1.2); W,H=round(w*s),round(h*s)
        x=round(256+ov.get('dx',0)-(hx-bb[0])*s); y=round(CHIN-4+ov.get('dy',0)-(hb-bb[1])*s)
    else:
        base={'eyes':('c',EYE_Y),'brows':('c',BROW_Y),'mouths':('c',MOUTH_Y)}.get(cat)
        s=ov.get('s',SC.get(cat,1.0)); W,H=round(w*s),round(h*s)
        if base:
            x=round(256+ov.get('dx',0)-W/2); y=round(base[1]+ov.get('dy',0)-H/2)
        else:  # beards, acc: 中心基準で dx,dy を絶対(キャンバス)で指定
            cx=ov.get('cx',256); x=round(cx-W/2)
            y=round(ov['bot']-H) if 'bot' in ov else round(ov['top']) if 'top' in ov else round(ov.get('cy',300)-H/2)
    return cr.resize((W,H),Image.BICUBIC if s<1 else Image.NEAREST),x,y,W,H
def hair_split(i,hp):
    # 前髪の下端 = 穴の幅が最大の6割になる最初の行。そこから下は髪を顔の後ろへ回す
    hole=np.load(f'{D}/pieces/hair{i}_hole.npy'); cr,x,y,w,h=hp
    bb=bbox(load('hair',i)); s=w/(bb[2]-bb[0]); ov=PL.get(f'hair{i}',{})
    wd=hole.sum(1); mx=wd.max(); r=int(np.argmax(wd>=0.6*mx))
    return round(y+(r-bb[1])*s)+ov.get('split',0)
def hair_front(hp,ysplit):
    cr,x,y,w,h=hp; a=np.asarray(cr).copy(); H_,W_=a.shape[:2]
    yy,xx=np.mgrid[0:H_,0:W_]; fx=xx+x
    ycut=ysplit-SLOPE*np.maximum(0,np.abs(fx-256)-60)
    a[(yy+y)>=ycut,3]=0
    return Image.fromarray(a,'RGBA')
def tint(im,col):
    a=np.asarray(im).astype(np.float32); c=np.array(col,np.float32)/255
    a[...,:3]=a[...,:3]*c; return Image.fromarray(a.clip(0,255).astype(np.uint8),'RGBA')
def paste(canvas,p,col=None):
    if p is None: return
    cr,x,y,w,h=p
    if col: cr=tint(cr,col)
    layer=Image.new('RGBA',(C,C),(0,0,0,0)); layer.paste(cr,(x+OX,y+OX))
    canvas.alpha_composite(layer)
def hexrgb(h): return tuple(int(h[i:i+2],16) for i in (1,3,5))
SKIN=['#ffe3d0','#f6cba5','#e3a97a','#c68642','#8d5524','#6a4228','#c9e8b0','#b5cdf0']
HAIRC=['#3a3a48','#6a4226','#9b6a34','#e8c050','#d6452f','#f2f2f2','#3f74e0','#e268b0']
def render(f,bg='#243049'):
    cv=Image.new('RGBA',(C,C),hexrgb(bg)+(255,))
    sk=hexrgb(SKIN[f['sk']]); hc=hexrgb(HAIRC[f['hc']])
    h=f['h']; ysplit=EYE_Y+8
    hp=place('hair',h)
    if hp:
        paste(cv,hp,hc)
    paste(cv,place('heads',f['s']),sk)
    if hp:
        cr,x,y,w,hh=hp; front=hair_front(hp,ysplit)
        paste(cv,(front,x,y,w,hh),hc)
    if f['d']>0: paste(cv,place('beards',f['d']-1),hc)
    paste(cv,place('mouths',f['m']))
    paste(cv,place('eyes',f['e']))
    paste(cv,place('brows',f['b']),hc)
    if f['a']>0: paste(cv,place('acc',f['a']-1))
    return cv.crop((VX+OX,VY+OX,VX+OX+VS,VY+OX+VS))
if __name__=='__main__':
    import random
    rnd=random.Random(int(sys.argv[2]) if len(sys.argv)>2 else 1)
    n=int(sys.argv[1]) if len(sys.argv)>1 else 8
    out=Image.new('RGB',(256*4,256*((n+3)//4)))
    for k in range(n):
        f={'s':rnd.randrange(8),'e':rnd.randrange(8),'b':rnd.randrange(8),'m':rnd.randrange(8),'d':rnd.randrange(9),'h':rnd.randrange(8),'a':rnd.randrange(9),'sk':rnd.randrange(8),'hc':rnd.randrange(8)}
        im=render(f).resize((256,256),Image.LANCZOS).convert('RGB'); out.paste(im,((k%4)*256,(k//4)*256))
    out.save(D+'/prev.png')
