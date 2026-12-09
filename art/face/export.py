# パーツを docs/TemplateData/face/ へ webp で書き出し、置き場所の表 face-data.js を作る
import sys; sys.path.insert(0,'.')
from compose import *
import json
OUT=D+'/../../docs/TemplateData/face'; os.makedirs(OUT,exist_ok=True)
SCALE=0.75
data={}
def emit(name,cat,i,p,over=None):
    cr,x,y,w,h=p
    # 表示窓で切る
    box=(max(x,VX),max(y,VY),min(x+w,VX+VS),min(y+h,VY+VS))
    if box[2]<=box[0] or box[3]<=box[1]: return None
    cr=cr.crop((box[0]-x,box[1]-y,box[2]-x,box[3]-y))
    W,H=max(1,round(cr.width*SCALE)),max(1,round(cr.height*SCALE))
    cr=cr.resize((W,H),Image.LANCZOS)
    cr.save(f'{OUT}/{name}.webp',quality=88,method=6,alpha_quality=100)
    return [round((box[0]-VX)/VS*100,2),round((box[1]-VY)/VS*100,2),round((box[2]-box[0])/VS*100,2),round((box[3]-box[1])/VS*100,2)]
D2={}
for cat,k,n in [('heads','s',8),('eyes','e',8),('brows','b',8),('mouths','m',8),('beards','d',8),('acc','a',8),('hair','h',8)]:
    D2[k]=[]
    for i in range(n):
        p=place(cat,i)
        if p is None: D2[k].append(None); continue
        if cat=='hair':
            ysplit=EYE_Y+8
            a=emit(f'h{i}b',cat,i,p); fr=hair_front(p,ysplit)
            b=emit(f'h{i}f',cat,i,(fr,)+p[1:])
            D2[k].append({'b':a,'f':b})
        else:
            D2[k].append(emit(f'{k}{i}',cat,i,p))
tot=sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT))
open(D+'/../../docs/TemplateData/face-data.js','w').write('// 顔づくりのパーツの置き場所（art/face/export.py が作る）。値は表示窓に対する%（x,y,w,h）\nwindow.FACE_DATA='+json.dumps(D2,separators=(',',':'))+'\n')
print('files',len(os.listdir(OUT)),'KB',tot//1024)
