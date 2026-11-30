import sys, json, re
from playwright.sync_api import sync_playwright

PNG = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360f8ffff3f0005fe02fea75d6b7a0000000049454e44ae426082")
def svg(w,h): return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><rect width="{w}" height="{h}" fill="#ccc"/></svg>'

def route(r):
    u = r.request.url
    if '/images/' in u: return r.fulfill(status=301, headers={'Location': u}, body='')  # o original responde com um ciclo de redirects 301
    if u.endswith('.mp4'): return r.abort()
    if 'certoma-footer' in u: return r.fulfill(content_type='image/svg+xml', body=svg(324.9,55.3))
    if 'menu_' in u and u.endswith('.svg'): return r.fulfill(content_type='image/svg+xml', body=svg(223,38))
    if u.endswith('.svg'): return r.fulfill(content_type='image/svg+xml', body=svg(100,40))
    if re.search(r'\.(jpg|png)$', u):
        sizes = {'LimpezaUrbana':(400,530),'Aguas':(400,530),'Verdes':(400,530),'Praias':(400,530),'Limpezaindustrial':(400,530),
                 'DescubraMundo':(1920,406),'cover_659e':(639,532),'GLUTTON':(1200,800),'cover_icon':(2049,1500),'icon2':(1920,1280),
                 'fotodealta':(978,1017),'duasmeninas':(1080,720)}
        w_, h_ = next((v for k, v in sizes.items() if k in u), (1200, 800))
        return r.fulfill(content_type='image/svg+xml', body=svg(w_, h_))
    return r.abort()

def measure(page_url='file:///home/claude/certoma-home/index.html', w=1920, h=935, shot=None, scroll=0, js_path='/home/claude/verify/meas.js'):
    js = open(js_path).read()
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'], ignore_default_args=['--hide-scrollbars'])
        ctx = b.new_context(viewport={'width': w, 'height': h})
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append('console:'+m.text) if m.type=='error' and 'Failed to load resource' not in m.text else None)
        pg.route('https://www.certoma.pt/**', route)
        pg.goto(page_url, wait_until='load')
        pg.wait_for_timeout(1500)
        pg.evaluate("()=>{if(window.catSlider){catSlider.pause();catSlider.go(0,false)}}")
        pg.evaluate("window.scrollTo(0,%d)" % scroll)
        pg.wait_for_timeout(900)
        out = pg.evaluate(js)
        if shot: pg.screenshot(path=shot, full_page=False)
        b.close()
    return out, errs

if __name__ == '__main__':
    out, errs = measure(shot='/home/claude/verify/top.png')
    print(out)
    print('ERRORS:', errs)
