import sys, json
sys.path.insert(0,'/home/claude/verify')
import run
from playwright.sync_api import sync_playwright
W,H=int(sys.argv[1]),int(sys.argv[2])
N=sys.argv[3] if len(sys.argv)>3 else '1'
JS="""(N)=>{const d=document,win=window;const m=d.querySelector('#menuProduct-'+N);
const R=e=>{const r=e.getBoundingClientRect();return '['+[r.left,r.top+win.scrollY,r.width,r.height].map(v=>Math.round(v*10)/10).join(',')+']'};
const rows=[];
const walk=(e,dep,maxd,lim)=>{if(dep>maxd)return;[...e.children].slice(0,lim).forEach(k=>{const r=k.getBoundingClientRect();if(r.width===0&&r.height===0)return;rows.push('  '.repeat(dep)+k.tagName.toLowerCase()+(k.id?'#'+k.id:'')+'.'+String(k.className).replace(/aos-\\S+/g,'').trim().replace(/\\s+/g,'.').slice(0,36)+' '+R(k)+(k.children.length===0&&k.textContent.trim()?' "'+k.textContent.trim().slice(0,20)+'"':''));walk(k,dep+1,maxd,lim)})};
rows.push('MENU '+R(m));walk(m,0,9,4);
const fp=m.querySelector('.filterProducts');rows.push('CARDS count:'+fp.children.length);
rows.push('CARD1');walk(fp.children[1],0,7,6);
const mf=m.querySelector('.mobileFilter');rows.push('FILTER '+[...mf.children].map(k=>R(k)+' "'+k.textContent.trim().slice(0,12)+'"').join(' ; '));
return rows.join('\\n')}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'],ignore_default_args=['--hide-scrollbars'])
    pg=b.new_context(viewport={'width':W,'height':H}).new_page()
    pg.route('https://www.certoma.pt/**', run.route)
    pg.goto('file:///home/claude/certoma-home/index.html',wait_until='load'); pg.wait_for_timeout(1500)
    pg.evaluate("()=>{if(window.catSlider){catSlider.pause();catSlider.go(0,false)}}")
    pg.click(f".desktopMenu .navItem >> nth={int(N)-1}")
    pg.wait_for_timeout(1500)
    print(pg.evaluate(JS,N))
    pg.screenshot(path=f'/home/claude/verify/mega_{W}x{H}.png')
    b.close()
