import sys
sys.path.insert(0,'/home/claude/verify')
from run import measure
import re
def parse(t):
    d={}
    for l in t.strip().split('\n')[1:]:
        p=l.split('|'); d[p[0]]=p[1:]
    return d
orig=parse(open('/home/claude/verify/original_1920x991.txt').read())
out,errs=measure(h=991, shot='/home/claude/verify/top991.png')
mine=parse(out)
print(out.split('\n')[0], '| orig:', open('/home/claude/verify/original_1920x991.txt').readline().strip())
tol=0.6
bad=0;tot=0
for k,o in orig.items():
    m=mine.get(k)
    if not m or m[0]=='MISSING': print('MISSING',k); bad+=1; continue
    tot+=1
    diffs=[]
    for i,name in enumerate(['x','y','w','h']):
        if abs(float(o[i])-float(m[i]))>tol: diffs.append(f'{name}: {o[i]} -> {m[i]}')
    for i,name in zip(range(4,9),['fs','fw','lh','color','font']):
        if o[i]!=m[i]:
            if name=='fs' and abs(float(o[i][:-2])-float(m[i][:-2]))<0.05: continue
            diffs.append(f'{name}: {o[i]} -> {m[i]}')
    if diffs: bad+=1; print(f'{k:12s}', '; '.join(diffs))
print(f'\n{tot-bad+ (0)} of {tot} elements identical within {tol}px; errors={errs}')
