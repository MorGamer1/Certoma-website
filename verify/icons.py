import sys
sys.path.insert(0,'.')
from run import route
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'],ignore_default_args=['--hide-scrollbars'])
    pg=b.new_context(viewport={'width':1920,'height':935},device_scale_factor=4).new_page()
    pg.route('https://www.certoma.pt/**',route)
    pg.goto('file:///home/claude/certoma-website/index.html',wait_until='load'); pg.wait_for_timeout(1000)
    pg.evaluate("()=>{catSlider.pause();catSlider.go(0,false)}")
    pg.evaluate("document.querySelector('.slideCats').scrollIntoView({block:'center'})"); pg.wait_for_timeout(700)
    c=pg.evaluate("(()=>{const all=[...document.querySelectorAll('.slideCats .catSlide')];const e=all.find(x=>{const b=x.getBoundingClientRect();return b.x<960&&b.x+b.width>960});const b=e.getBoundingClientRect();return [b.x+b.width/2,b.y+150]})()")
    pg.mouse.move(*c); pg.wait_for_timeout(700)
    r=pg.evaluate("(()=>{const a=document.querySelector('.slideCats .catItem:not(.hovered) .arrowCatSlide');const b=a.getBoundingClientRect();return [b.x,b.y,b.width,b.height]})()")
    print('btn',r)
    pg.screenshot(path='/tmp/arrow_mine.png',clip={'x':r[0]-20,'y':r[1]-12,'width':r[2]+40,'height':r[3]+24})
    b.close()
