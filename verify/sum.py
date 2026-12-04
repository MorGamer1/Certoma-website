"""Resumo (altura do documento + secções) de uma página recriada, no mesmo formato do resumo feito no original.
Uso: python3 verify/sum.py pagina [larguras...]"""
import sys, re
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from pg_measure import measure
page = sys.argv[1]; ws = [int(x) for x in sys.argv[2:]] or [1920, 1440, 768, 390]
H = {1920: 1080, 1440: 900, 768: 1024, 390: 844}
for w in ws:
    out, errs = measure(page, w, H.get(w, 900))
    rows = [l for l in out.split('\n') if l.startswith('env') or re.match(r'^\d+\|section', l)]
    s = ' ; '.join('H ' + l.split('docH=')[1] if l.startswith('env') else ':'.join([l.split('|')[0], l.split('|')[3], l.split('|')[5]]) for l in rows)
    print(page, w, '->', s, ('ERR ' + str(errs)) if errs else '')
