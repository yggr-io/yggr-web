/* YGGR guide pages: header menu, the header turning light after the title band,
   copy buttons on code blocks and the current section in "On this page".
   All text is static HTML; nothing here draws text a crawler needs. */
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];

/* ---------- header ---------- */
const hdr=$('#hdr'),band=$('.ghero');
const onScroll=()=>{hdr.classList.toggle('light',scrollY>band.offsetHeight-64);hdr.classList.toggle('scrolled',scrollY>12)};
addEventListener('scroll',onScroll,{passive:true});onScroll();

const dd=$('#dd'),ddb=dd&&dd.querySelector('button');let ddT;
if(dd){
  const setDD=o=>{dd.classList.toggle('open',o);ddb.setAttribute('aria-expanded',o)};
  ddb.addEventListener('click',()=>setDD(!dd.classList.contains('open')));
  dd.addEventListener('mouseenter',()=>{clearTimeout(ddT);ddT=setTimeout(()=>setDD(true),60)});
  dd.addEventListener('mouseleave',()=>{clearTimeout(ddT);ddT=setTimeout(()=>setDD(false),160)});
  document.addEventListener('click',e=>{if(!dd.contains(e.target))setDD(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')setDD(false)});
}
const burger=$('#burger'),sheet=$('#sheet');
if(burger&&sheet){
  const setSheet=o=>{sheet.classList.toggle('open',o);burger.setAttribute('aria-expanded',o);hdr.classList.toggle('menu-open',o)};
  burger.addEventListener('click',()=>setSheet(!sheet.classList.contains('open')));
  sheet.addEventListener('click',e=>{if(e.target.closest('a'))setSheet(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')setSheet(false)});
}

/* ---------- reading progress ---------- */
const prog=$('#prog'),art=$('.prose');
if(prog&&art){const pr=()=>{const r=art.getBoundingClientRect(),h=r.height-innerHeight*.6;prog.style.setProperty('--p',Math.min(1,Math.max(0,-r.top/h)).toFixed(4))};addEventListener('scroll',pr,{passive:true});addEventListener('resize',pr);pr()}

/* ---------- copy buttons ---------- */
$$('.gcode .cp').forEach(b=>b.addEventListener('click',async()=>{
  const t=b.closest('.gcode').querySelector('code').innerText;
  try{await navigator.clipboard.writeText(t)}catch(e){const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();document.execCommand('copy');a.remove()}
  b.textContent='Copied';b.classList.add('done');setTimeout(()=>{b.textContent='Copy';b.classList.remove('done')},1600);
}));

/* ---------- current section in "On this page" ---------- */
const links=$$('.toc ol a');
if(links.length&&'IntersectionObserver' in window){
  const heads=links.map(a=>document.getElementById(a.hash.slice(1))).filter(Boolean);
  const set=id=>links.forEach(a=>a.classList.toggle('on',a.hash==='#'+id));
  const io=new IntersectionObserver(()=>{
    let cur=heads[0];for(const h of heads){if(h.getBoundingClientRect().top<140)cur=h}
    set(cur.id);
  },{rootMargin:'0px 0px -60% 0px',threshold:[0,1]});
  heads.forEach(h=>io.observe(h));
  addEventListener('scroll',()=>{let cur=heads[0];for(const h of heads){if(h.getBoundingClientRect().top<140)cur=h}set(cur.id)},{passive:true});
}
}
