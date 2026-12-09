import sys; sys.path.insert(0,'.')
from compose import *
hs=[int(x) for x in sys.argv[1].split(',')]; ss=[int(x) for x in sys.argv[2].split(',')]
out=Image.new('RGB',(200*len(ss),200*len(hs)))
for r,h in enumerate(hs):
    for c,s in enumerate(ss):
        f=dict(s=s,e=1,b=0,m=0,d=0,h=h,a=0,sk=1,hc=1)
        out.paste(render(f).resize((200,200),Image.LANCZOS).convert('RGB'),(c*200,r*200))
out.save(D+'/grid.png')
