"""Compara o texto (por parágrafo/item, normalizado, FNV-1a) da página recriada com os hashes lidos no original.
Uso: python3 verify/texthash.py politica-de-privacidade   (ficheiro de hashes em verify/orig/<pagina>.hashes)
Os hashes do original obtêm-se no Chrome com o mesmo cálculo (ver 10 Certoma Inner Pages Recreation no vault)."""
import sys, os
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
page = sys.argv[1]; folder = sys.argv[2] if len(sys.argv) > 2 else '/tmp/pg'
orig = open(os.path.join(HERE, 'orig', page + '.hashes')).read().split()
js = '''()=>{const first=[...document.querySelectorAll('p')].find(x=>/TRATAMENTO DE DADOS/.test(x.textContent)); const root=first.parentElement; const fnv=s=>{let x=2166136261;for(const c of s){x^=c.charCodeAt(0);x=Math.imul(x,16777619)>>>0}return x.toString(36)}; return [...root.querySelectorAll('p,li')].filter(e=>!e.querySelector('p,li')).map(e=>{const t=e.textContent.replace(/\\s+/g,' ').trim(); return t.length+':'+fnv(t)})}'''
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); pg = b.new_page()
    pg.route('https://**/*', lambda r: r.abort()); pg.goto(f'file://{folder}/{page}.html'); mine = pg.evaluate(js); b.close()
bad = [i for i, (a, c) in enumerate(zip(orig, mine)) if a != c]
print('blocos:', len(mine), 'original:', len(orig), 'diferentes:', bad if bad else 'nenhum')
