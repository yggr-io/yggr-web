/* YGGR pricing page. The landing page's site.js expects the landing sections, so this page has its own
   small script: header, reveals, the rail's current section and the copy buttons.
   All text is static HTML; nothing here draws text a crawler needs. */
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- header ---------- */
const hdr=$('#hdr'),hero=$('.hero');
const onScroll=()=>{hdr.classList.toggle('light',scrollY>hero.offsetHeight-64);hdr.classList.toggle('scrolled',scrollY>12)};
addEventListener('scroll',onScroll,{passive:true});onScroll();

const dd=$('#dd'),ddb=dd.querySelector('button');let ddT;
const setDD=o=>{dd.classList.toggle('open',o);ddb.setAttribute('aria-expanded',o)};
ddb.addEventListener('click',()=>setDD(!dd.classList.contains('open')));
dd.addEventListener('mouseenter',()=>{clearTimeout(ddT);ddT=setTimeout(()=>setDD(true),60)});
dd.addEventListener('mouseleave',()=>{clearTimeout(ddT);ddT=setTimeout(()=>setDD(false),160)});
document.addEventListener('click',e=>{if(!dd.contains(e.target))setDD(false)});
$$('.menu a').forEach(a=>a.addEventListener('click',()=>setDD(false)));

const burger=$('#burger'),sheet=$('#sheet');
const setSheet=o=>{sheet.classList.toggle('open',o);burger.setAttribute('aria-expanded',o);hdr.classList.toggle('menu-open',o)};
burger.addEventListener('click',()=>setSheet(!sheet.classList.contains('open')));
sheet.addEventListener('click',e=>{if(e.target.closest('a'))setSheet(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){setDD(false);setSheet(false)}});

/* ---------- reveals: with reduced motion, or without IntersectionObserver, show everything ---------- */
const cmpf=$('#cmpf');
const show=el=>{el.classList.add('on');if(el.contains(cmpf))cmpf.classList.add('go')};
if(RM||!('IntersectionObserver' in window))$$('[data-r]').forEach(show);
else{const revealer=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){show(e.target);revealer.unobserve(e.target)}}),{threshold:.12,rootMargin:'0px 0px -40px 0px'});
  $$('[data-r]').forEach(el=>revealer.observe(el))}

/* ---------- rail: mark the section in view ---------- */
const links=$$('.rl a[data-s]'),secs=links.map(a=>document.getElementById(a.dataset.s));
const mark=()=>{const y=innerHeight*.35;let cur=secs[0];for(const s of secs)if(s.getBoundingClientRect().top<y)cur=s;
  links.forEach(a=>{const on=a.dataset.s===cur.id;a.classList.toggle('on',on);if(on)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})};
addEventListener('scroll',mark,{passive:true});mark();

/* ---------- copy the setup prompt ---------- */
const PROMPT=$('#cl-p').textContent.trim();
const toast=$('#toast');let tt;
const say=msg=>{toast.innerHTML='<svg><use href="#i-check"/></svg>';toast.append(msg);toast.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>toast.classList.remove('on'),2200)};
async function copy(text){
  try{await navigator.clipboard.writeText(text);return true}catch{}
  try{const t=document.createElement('textarea');t.value=text;t.style.cssText='position:fixed;opacity:0';document.body.appendChild(t);t.select();const ok=document.execCommand('copy');t.remove();return ok}catch{return false}
}
const copyPrompt=async e=>{const b=e.currentTarget,span=b.querySelector('span');
  if(await copy(PROMPT)){const old=span.textContent;span.textContent=b.id==='copy-hero'?'Copied. Paste it into your AI':'Copied';b.classList.add('done');
    setTimeout(()=>{span.textContent=old;b.classList.remove('done')},1800);say('Prompt copied. Paste it into your AI.')}
  else say('Copy did not work here. Select the text at the bottom of the page instead.')};
$('#copy-hero').addEventListener('click',copyPrompt);$('#copy-close').addEventListener('click',copyPrompt);
}
