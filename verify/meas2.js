(()=>{const orig=!!document.querySelector('.admin-section-content');const roots=orig?[...document.querySelectorAll('.admin-section-content > *')]:[...document.querySelectorAll('body > section, body > main > section')];
const SEL='section, .t80, .t50, .t25, .t20, .t18, .bold, .semibold, img, iframe, a, input, textarea, button, label, p, li, h1, h2, h3, .alert, .recaptchaForm, .formBuild-input, .btnBlue, .btnTransparent';
const R=v=>Math.round(v*10)/10;const rows=['env|vw='+innerWidth+' docH='+document.documentElement.scrollHeight];
roots.forEach((r,ri)=>{const els=[r,...r.querySelectorAll(SEL)].filter((e,i,a)=>a.indexOf(e)===i);els.forEach(e=>{const b=e.getBoundingClientRect();const c=typeof e.className==='string'?e.className.trim().split(/\s+/)[0]:'';rows.push([ri,e.tagName.toLowerCase()+(c?'.'+c:''),R(b.left),R(b.top+scrollY),R(b.width),R(b.height)].join('|'))})});
return rows.join('\n')})()
