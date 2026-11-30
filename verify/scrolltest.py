import sys
sys.path.insert(0,'/home/claude/verify')
import run
from playwright.sync_api import sync_playwright
W,H=int(sys.argv[1]),int(sys.argv[2])
ys=[int(v) for v in sys.argv[3].split(',')]
JS="""()=>{const d=document,win=window;const h=d.querySelector('header');const cs=win.getComputedStyle(h);const nl=d.querySelector('.desktopMenu .navItem');const aw=d.querySelector('.animateWorld');const ai=d.querySelector('#animateWordImg');const ao=[...d.querySelectorAll('[data-aos]')];return win.scrollY+'|hdr:'+h.className.replace(/\\s+/g,'.')+'|bg:'+cs.backgroundColor+'|bgimg:'+(cs.backgroundImage||'').slice(0,30)+'|nav:'+win.getComputedStyle(nl).color+'|aw:'+Math.round(aw.getBoundingClientRect().height*10)/10+'|ai:'+Math.round(ai.getBoundingClientRect().height*10)/10+'|aos:'+ao.filter(e=>e.classList.contains('aos-animate')).length+'/'+ao.length}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'],ignore_default_args=['--hide-scrollbars'])
    pg=b.new_context(viewport={'width':W,'height':H}).new_page()
    pg.route('https://www.certoma.pt/**', run.route)
    pg.goto('file:///home/claude/certoma-home/index.html',wait_until='load'); pg.wait_for_timeout(2500)
    pg.evaluate("()=>{if(window.catSlider){catSlider.pause();catSlider.go(0,false)}}")
    for y in ys:
        pg.evaluate("y=>window.scrollTo(0,y)",y); pg.wait_for_timeout(1200)
        print(pg.evaluate(JS))
    b.close()
