import sys; sys.path.insert(0,'.')
from compose import *
which=sys.argv[1]; base=dict(s=0,e=1,b=0,m=0,d=0,h=int(sys.argv[2]) if len(sys.argv)>2 else 1,a=0,sk=1,hc=0)
n={'d':9,'a':9,'h':8,'s':8,'e':8,'b':8,'m':8}[which]
out=Image.new('RGB',(240*5,240*((n+4)//5)))
for i in range(n):
    f=dict(base); f[which]=i
    out.paste(render(f).resize((240,240),Image.LANCZOS).convert('RGB'),((i%5)*240,(i//5)*240))
out.save(D+f'/cat_{which}.png')
