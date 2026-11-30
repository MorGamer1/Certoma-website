import sys
sys.path.insert(0,'/home/claude/verify')
import run
def parse(t):
    d={}
    for l in t.strip().split('\n')[1:]:
        p=l.split('|'); d[p[0]]=p[1:]
    return d
W,H=int(sys.argv[1]),int(sys.argv[2])
tol=float(sys.argv[3]) if len(sys.argv)>3 else 0.6
skip={'scrolling0'}
txt=open(f'/home/claude/verify/original_{W}x{H}.txt').read()
orig=parse(txt)
js=open('/home/claude/verify/meas_geo.js').read()
run_js=run.__dict__
import types
# reuse measure() but with the geometry script
src=open('/home/claude/verify/run.py').read()
out,errs=run.measure(w=W,h=H,shot=f'/home/claude/verify/shot_{W}x{H}.png',js_path='/home/claude/verify/meas_geo.js')
mine=parse(out)
print(out.split('\n')[0],'| orig:',txt.split('\n')[0])
bad=0;tot=0
for k,o in orig.items():
    m=mine.get(k)
    if not m or m[0]=='MISSING': print('MISSING',k); bad+=1; tot+=1; continue
    tot+=1
    d=[]
    for i,n in enumerate(['x','y','w','h']):
        if k in skip and n=='x': continue
        if abs(float(o[i])-float(m[i]))>tol: d.append(f'{n}: {o[i]} -> {m[i]}')
    if abs(float(o[4][:-2])-float(m[4][:-2]))>0.05: d.append(f'fs: {o[4]} -> {m[4]}')
    if d: bad+=1; print(f'{k:12s}','; '.join(d))
print(f'\n{tot-bad} of {tot} elements within {tol}px; errors={errs}')
