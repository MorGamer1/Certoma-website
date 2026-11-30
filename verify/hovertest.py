import sys
sys.path.insert(0,'.')
from run import route
from playwright.sync_api import sync_playwright
URL='file:///home/claude/certoma-website/index.html'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'],ignore_default_args=['--hide-scrollbars'])
    pg=b.new_context(viewport={'width':1920,'height':935}).new_page()
    pg.route('https://www.certoma.pt/**',route)
    pg.goto(URL,wait_until='load'); pg.wait_for_timeout(1200)
    pg.evaluate("()=>{catSlider.pause();catSlider.go(0,false)}")
    pg.evaluate("document.querySelector('.slideCats').scrollIntoView({block:'center'})"); pg.wait_for_timeout(800)
    cards=pg.evaluate("[...document.querySelectorAll('.slideCats .slick-slide')].map(e=>{const b=e.getBoundingClientRect();return [Math.round(b.x),Math.round(b.width)]})")
    # slide centered
    cur=pg.evaluate("(()=>{const all=[...document.querySelectorAll('.slideCats .slick-slide,.slideCats .catSlide')];const e=all.find(x=>{const b=x.getBoundingClientRect();return b.x<960&&b.x+b.width>960})||all[0];const b=e.getBoundingClientRect();return [b.x+b.width/2,b.y+150]})()")
    pg.mouse.move(*cur); pg.wait_for_timeout(600)
    r=pg.evaluate("[...document.querySelectorAll('.slideCats .catItem')].slice(0,15).map(c=>c.className.indexOf('hovered')>-1?+getComputedStyle(c).opacity:+getComputedStyle(c).opacity+'*')")
    print('hover:',r)
    pg.screenshot(path='/tmp/hover_mine.png')
    pg.mouse.move(960,5); pg.wait_for_timeout(600)
    print('leave:',pg.evaluate("[...new Set([...document.querySelectorAll('.slideCats .catItem')].map(c=>+getComputedStyle(c).opacity))]"))
    b.close()
