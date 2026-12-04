"""Compara duas listas de medidas (original x recriação) linha a linha. Uso: python3 verify/cmp_rows.py orig.txt nova.txt
As linhas que não existem no original (elementos só de apoio, como inputs ocultos) são tratadas por tolerância: ver --skip."""
import sys
def rows(p): return [l.strip() for l in open(p) if l.strip()]
a, b = rows(sys.argv[1]), rows(sys.argv[2])
# alinhar por (secção, seletor): ignora linhas do original com tamanho 0|0 (ocultas) e as da recriação equivalentes
def keep(l): return not l.endswith('|0|0|0|0')
a2, b2 = [l for l in a if keep(l)], [l for l in b if keep(l)]
tol = 0.6; bad = 0
import os
IGNORE_X = set(filter(None, os.environ.get('IGNORE_X', 'img.brandImg').split(',')))
n = max(len(a2), len(b2))
for i in range(n):
    x = a2[i] if i < len(a2) else None; y = b2[i] if i < len(b2) else None
    if x is None or y is None: print('FALTA', i, x, y); bad += 1; continue
    p, q = x.split('|'), y.split('|')
    if p[1] != q[1] and not x.startswith('env'): print('SELETOR', i, x, '<>', y); bad += 1; continue
    if x.startswith('env'):
        if x != y: print('ENV   ', x, '<>', y)
        continue
    off = 1 if p[1] in IGNORE_X else 0  # x ignorado (p.ex. carrossel com autoplay)
    d = [abs(float(u) - float(v)) for u, v in list(zip(p[2:], q[2:]))[off:]]
    if max(d) > tol and os.environ.get('AOS_SLACK'):
        # medições antigas do original sem neutralizar o AOS: 100 px de deslocamento em x ou y são só animação pendente
        dd = [abs(float(u) - float(v)) for u, v in zip(p[2:], q[2:])]
        if all(c <= tol or abs(c - 100) <= tol for c in dd[:2]) and all(c <= tol for c in dd[2:]): continue
    if max(d) > tol: print('DIFF  ', i, x, '<>', y); bad += 1
print('linhas comparadas:', n, 'diferenças:', bad)
