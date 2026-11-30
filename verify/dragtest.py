import sys, json
sys.path.insert(0,'/home/claude/verify')
import run
from playwright.sync_api import sync_playwright

def tx(pg): return pg.evaluate("new DOMMatrixReadOnly(getComputedStyle(document.querySelector('#slideCats .slick-track')).transform).m41")
def drag(pg, x0, x1, ms, y=400, steps=8, release_wait=0):
    pg.mouse.move(x0, y); pg.mouse.down()
    for i in range(1, steps+1):
        pg.mouse.move(x0 + (x1-x0)*i/steps, y); pg.wait_for_timeout(ms/steps)
    if release_wait: pg.wait_for_timeout(release_wait)
    pg.mouse.up()

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'], ignore_default_args=['--hide-scrollbars'])
    pg = b.new_context(viewport={'width':1920,'height':935}).new_page()
    errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.route('https://www.certoma.pt/**', run.route)
    pg.goto('file:///home/claude/certoma-home/index.html', wait_until='load'); pg.wait_for_timeout(1200)
    pg.evaluate("document.querySelector('#slideCats').scrollIntoView({block:'center'})"); pg.wait_for_timeout(500)
    pg.evaluate("()=>{catSlider.pause();catSlider.go(0,false)}"); pg.wait_for_timeout(100)
    W = pg.evaluate("catSlider.W"); print('W', W)
    def state(): return pg.evaluate("[catSlider.cur, catSlider.tx, catSlider.x(((catSlider.cur%5)+5)%5)]")

    # 1) arrastos rápidos: quantas posições avança (esquerda)
    for dist, ms in [(120, 40), (200, 60), (300, 70), (500, 90), (700, 100)]:
        pg.evaluate("catSlider.go(0,false)"); pg.wait_for_timeout(60)
        drag(pg, 1500, 1500-dist, ms)
        pg.wait_for_timeout(1300)
        c = pg.evaluate("catSlider.cur")
        ld=pg.evaluate("catSlider.lastDrag")
        print(f'flick esquerda {dist}px/{ms}ms -> v={ld["v"]:.2f}px/ms alvo +{ld["to"]-ld["from"]} cur {c}  tx_final={tx(pg):.0f} esperado={pg.evaluate("catSlider.x(catSlider.cur)")}')
    # 2) arrasto lento curto
    pg.evaluate("catSlider.go(0,false)"); pg.wait_for_timeout(60)
    drag(pg, 1500, 1400, 600, release_wait=200); pg.wait_for_timeout(1000)
    print('lento 100px/600ms + pausa -> cur', pg.evaluate("catSlider.cur"))
    pg.evaluate("catSlider.go(0,false)"); pg.wait_for_timeout(60)
    drag(pg, 1500, 1480, 300, release_wait=200); pg.wait_for_timeout(1000)
    print('lento 20px -> cur', pg.evaluate("catSlider.cur"), '(volta ao mesmo)')
    # 3) agarrar a meio da animação: sem saltos (medido na própria página, no mesmo instante)
    pg.evaluate("catSlider.go(0,false)"); pg.wait_for_timeout(60)
    pg.evaluate("catSlider.next()"); pg.wait_for_timeout(200)
    r = pg.evaluate("""(()=>{const t=document.querySelector('#slideCats .slick-track'),l=document.querySelector('#slideCats .slick-list');
      const m=()=>new DOMMatrixReadOnly(getComputedStyle(t).transform).m41;const a=m();
      l.dispatchEvent(new PointerEvent('pointerdown',{clientX:1500,clientY:400,pointerId:1,button:0,pointerType:'mouse',bubbles:true}));
      const b=m();l.dispatchEvent(new PointerEvent('pointerup',{clientX:1500,clientY:400,pointerId:1,pointerType:'mouse',bubbles:true}));return [a,b]})()""")
    print(f'agarrar a meio: antes={r[0]:.2f} depois={r[1]:.2f} salto={abs(r[1]-r[0]):.2f}px')
    pg.wait_for_timeout(900)
    print('retoma o destino original: cur', pg.evaluate("catSlider.cur"), 'tx', tx(pg), 'esperado', pg.evaluate("catSlider.x(catSlider.cur)"))
    # 4) arrastos consecutivos muito rápidos (sem esperar) e para a direita
    pg.evaluate("catSlider.go(0,false)"); pg.wait_for_timeout(60)
    for i in range(6):
        drag(pg, 400, 1400, 70); pg.wait_for_timeout(120)
        t=tx(pg); bounds=pg.evaluate("(()=>{const l=document.querySelector('#slideCats .slick-list');const pl=parseFloat(getComputedStyle(l).paddingLeft);return [l.clientWidth-pl-parseFloat(document.querySelector('#slideCats .slick-track').style.width), -pl]})()")
        print(f'   rajada {i}: tx={t:.0f} dentro={bounds[0]-1<=t<=bounds[1]+1}')
    pg.wait_for_timeout(1200)
    print('final: cur', pg.evaluate("catSlider.cur"), 'tx', tx(pg), 'esperado', pg.evaluate("catSlider.x(catSlider.cur)"))
    # 5) destaque (não infinito) em ecrã pequeno
    pg2 = b.new_context(viewport={'width':390,'height':844}).new_page()
    pg2.route('https://www.certoma.pt/**', run.route)
    pg2.goto('file:///home/claude/certoma-home/index.html', wait_until='load'); pg2.wait_for_timeout(1200)
    pg2.evaluate("document.querySelector('#slideDestaque').scrollIntoView({block:'center'})"); pg2.wait_for_timeout(500)
    y = pg2.evaluate("(()=>{const r=document.querySelector('#slideDestaque').getBoundingClientRect();return r.y+r.height/2})()")
    print('destaque max', pg2.evaluate("destSlider.max"))
    drag(pg2, 340, 40, 120, y=y); pg2.wait_for_timeout(1200)
    print('destaque flick esq: cur', pg2.evaluate("destSlider.cur"), pg2.evaluate("destSlider.lastDrag"))
    drag(pg2, 40, 340, 120, y=y); pg2.wait_for_timeout(1200)
    print('destaque flick dir: cur', pg2.evaluate("destSlider.cur"))
    for i in range(3): drag(pg2, 340, 40, 100, y=y); pg2.wait_for_timeout(100)
    pg2.wait_for_timeout(1200)
    print('destaque 3 flicks seguidos: cur', pg2.evaluate("destSlider.cur"), 'max', pg2.evaluate("destSlider.max"))
    print('erros:', errs)
    b.close()
