"""Mede uma página interior recriada (ficheiro local) com verify/meas2.js, como medi a página inicial.
Uso: python3 verify/pg_measure.py contactos 1920 [altura] [--shot ficheiro.png]"""
import sys, json, re, os
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
SIZES = json.load(open(os.path.join(HERE, 'image-sizes.json')))

def svg(w, h): return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><rect width="{w}" height="{h}" fill="#ccc"/></svg>'

def route(r):
    u = r.request.url
    if '/images/' in u: return r.fulfill(status=301, headers={'Location': u}, body='')  # ciclo de redirects, como no original
    if u.endswith('.mp4'): return r.abort()
    name = re.sub(r'_[0-9a-f]{13}(?=\.)', '', u.split('?')[0].split('/')[-1])
    from urllib.parse import unquote
    name = unquote(name)
    if name in SIZES:
        w, h = SIZES[name]; return r.fulfill(content_type='image/svg+xml', body=svg(w, h))
    if 'certoma-footer' in u: return r.fulfill(content_type='image/svg+xml', body=svg(324.9, 55.3))
    if 'menu_' in u and u.endswith('.svg'): return r.fulfill(content_type='image/svg+xml', body=svg(223, 38))
    if re.search(r'\.(jpg|png|svg)$', u): return r.fulfill(content_type='image/svg+xml', body=svg(1200, 800))
    return r.abort()

def measure(page, w=1920, h=991, shot=None, folder='/tmp/pg', scroll=0):
    js = open(os.path.join(HERE, 'meas2.js')).read()
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'], ignore_default_args=['--hide-scrollbars'])
        pg = b.new_context(viewport={'width': w, 'height': h}).new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append('console:' + m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
        pg.route('https://**/*', route); pg.route('http://**/*', route)
        pg.goto(f'file://{folder}/{page}.html', wait_until='load')
        pg.wait_for_timeout(1500)
        pg.add_style_tag(content='[data-aos]{transform:none!important;transition:none!important;opacity:1!important}')
        pg.evaluate('''async()=>{const H=document.documentElement.scrollHeight;for(let y=0;y<H;y+=300){scrollTo(0,y);await new Promise(r=>setTimeout(r,60))}scrollTo(0,H);await new Promise(r=>setTimeout(r,400))}''')
        pg.evaluate('window.scrollTo(0,%d)' % scroll); pg.wait_for_timeout(1200)
        out = pg.evaluate(js)
        if shot: pg.screenshot(path=shot, full_page=bool(shot.endswith('full.png')))
        b.close()
    return out, errs

if __name__ == '__main__':
    page = sys.argv[1]; w = int(sys.argv[2]) if len(sys.argv) > 2 else 1920; h = int(sys.argv[3]) if len(sys.argv) > 3 and sys.argv[3].isdigit() else 991
    shot = sys.argv[sys.argv.index('--shot') + 1] if '--shot' in sys.argv else None
    out, errs = measure(page, w, h, shot)
    print(out); print('ERRORS:', errs)
