"""Gera assets/css/grid.css: as partes da grelha e dos utilitários do Bootstrap 5.3 usadas pelas páginas interiores
(o home.css só traz as da página inicial). Valores iguais aos do Bootstrap."""
BP = [('', 0), ('sm', 576), ('md', 768), ('lg', 992), ('xl', 1200), ('xxl', 1400)]
SP = {'0': '0', '1': '.25rem', '2': '.5rem', '3': '1rem', '4': '1.5rem', '5': '3rem'}
out = ['/* Gerado por verify/gen-grid.py (grelha e utilitários do Bootstrap 5.3) */']
def pct(n): return ('%.8f' % (n / 12 * 100)).rstrip('0').rstrip('.') + '%'
def block(bp, rules):
    sfx = f'-{bp}' if bp else ''
    return rules(sfx)
for bp, w in BP:
    def rules(s):
        r = []
        r.append(f'.col{s}{{flex:1 0 0%}}.col{s}-auto{{flex:0 0 auto;width:auto}}')
        for n in range(1, 13): r.append(f'.col{s}-{n}{{flex:0 0 auto;width:{pct(n)}}}')
        for n in range(0, 12): r.append(f'.offset{s}-{n}{{margin-left:{pct(n) if n else 0}}}')
        for n in range(0, 6): r.append(f'.order{s}-{n}{{order:{n}!important}}')
        for v in ['none', 'block', 'inline', 'inline-block', 'flex', 'inline-flex']: r.append(f'.d{s}-{v}{{display:{v}!important}}')
        for v in ['row', 'column']: r.append(f'.flex{s}-{v}{{flex-direction:{v}!important}}')
        for v in ['start', 'center', 'end']: r.append(f'.text{s}-{v}{{text-align:{"left" if v=="start" else "right" if v=="end" else "center"}!important}}')
        for v, c in [('start', 'flex-start'), ('end', 'flex-end'), ('center', 'center'), ('baseline', 'baseline'), ('stretch', 'stretch')]: r.append(f'.align-items{s}-{v}{{align-items:{c}!important}}')
        for v, c in [('start', 'flex-start'), ('end', 'flex-end'), ('center', 'center'), ('between', 'space-between'), ('around', 'space-around'), ('evenly', 'space-evenly')]: r.append(f'.justify-content{s}-{v}{{justify-content:{c}!important}}')
        for p, prop in [('m', 'margin'), ('p', 'padding')]:
            for side, props in [('', [prop]), ('t', [prop + '-top']), ('b', [prop + '-bottom']), ('s', [prop + '-left']), ('e', [prop + '-right']),
                                ('x', [prop + '-left', prop + '-right']), ('y', [prop + '-top', prop + '-bottom'])]:
                for k, v in SP.items():
                    r.append(f'.{p}{side}{s}-{k}{{' + ''.join(f'{x}:{v}!important;' for x in props) + '}')
                if p == 'm':
                    r.append(f'.m{side}{s}-auto{{' + ''.join(f'{x}:auto!important;' for x in props) + '}')
        return ''.join(r)
    css = rules(f'-{bp}' if bp else '')
    out.append(css if not w else f'@media (min-width:{w}px){{{css}}}')
# espaçadores responsivos do site (lg ≤1200, md ≤992, sm ≤768, xs ≤500)
for name, mw in [('lg', 1200), ('md', 992), ('sm', 768), ('xs', 500)]:
    out.append(f'@media (max-width:{mw}px){{' + ''.join(f'.{name}-spacer{h}{{height:{h}px}}' for h in [0, 15, 30, 60, 90, 120, 150]) + '}')
out.append('.text-decoration-underline{text-decoration:underline!important}.text-uppercase{text-transform:uppercase!important}.mx-auto{margin-left:auto!important;margin-right:auto!important}')
open('assets/css/grid.css', 'w').write('\n'.join(out) + '\n')
print(sum(len(x) for x in out), 'bytes')
