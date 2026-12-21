{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const wait=ms=>new Promise(r=>setTimeout(r,ms));

/* ---------- toast + copy ---------- */
const toast=$('#toast');let tt;
function say(msg){toast.innerHTML=`<svg><use href="#i-check"/></svg>${esc(msg)}`;toast.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>toast.classList.remove('on'),2200)}
async function copy(text){
  try{await navigator.clipboard.writeText(text);return true}catch{}
  try{const t=document.createElement('textarea');t.value=text;t.style.cssText='position:fixed;opacity:0';document.body.appendChild(t);t.select();const ok=document.execCommand('copy');t.remove();return ok}catch{return false}
}
function flash(btn,label){const span=btn.querySelector('span')||btn,old=span.textContent;span.textContent=label;btn.classList.add('done');setTimeout(()=>{span.textContent=old;btn.classList.remove('done')},1800)}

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
document.addEventListener('keydown',e=>{if(e.key==='Escape'){setDD(false);setSheet(false)}});
$$('.menu a').forEach(a=>a.addEventListener('click',()=>setDD(false)));

const burger=$('#burger'),sheet=$('#sheet');
const setSheet=o=>{sheet.classList.toggle('open',o);burger.setAttribute('aria-expanded',o);hdr.classList.toggle('menu-open',o)};
burger.addEventListener('click',()=>setSheet(!sheet.classList.contains('open')));
sheet.addEventListener('click',e=>{if(e.target.closest('a'))setSheet(false)});

/* ---------- hero: the star types the price ---------- */
const note=$('#note'),star=$('#star');let typing=0;
async function typeNote(keep){
  const id=++typing,txt='from €2.69 a month';note.innerHTML='';
  for(let i=0;i<txt.length;i++){if(id!==typing)return;note.insertAdjacentHTML('beforeend',`<span class="c">${txt[i]===' '?'&nbsp;':esc(txt[i])}</span>`);await wait(RM?0:38)}
  note.insertAdjacentHTML('beforeend','<span class="k"></span>');
  if(!keep){await wait(2600);if(id===typing)note.querySelector('.k')?.remove()}
}
setTimeout(()=>typeNote(false),RM?0:2100);
star.addEventListener('mouseenter',()=>typeNote(false));
star.addEventListener('focus',()=>typeNote(false));

const PROMPT='Set up my new YGGR server for me. Connect as root over SSH, update it, turn on the firewall, install Docker, and tell me what you did.';
const copyPrompt=async e=>{const b=e.currentTarget;if(await copy(PROMPT)){flash(b,b.id==='copy-hero'?'Copied. Paste it into your AI':'Copied');say('Prompt copied. Paste it into your AI.')}else say('Copy did not work here. Select the text at the bottom of the page instead.')};
$('#copy-hero').addEventListener('click',copyPrompt);$('#copy-close').addEventListener('click',copyPrompt);$('#cl-p').textContent=PROMPT;

/* tools marquee, listed twice so the loop is seamless */
/* AI tools that can run commands on a server. c = brand colour on hover, blank = stays light */
const TOOLS=[['claudecode','Claude Code','#D97757'],['codex','Codex','#7A9DFF'],['cursor','Cursor'],['copilot','GitHub Copilot'],
  ['geminicli','Gemini CLI','#4C8DFF'],['windsurf','Windsurf'],['opencode','OpenCode'],['cline','Cline'],['goose','Goose']];
const tl=TOOLS.map(t=>`<li${t[2]?` style="--brand:${t[2]}"`:''}><svg class="lg"><use href="#lg-${t[0]}"/></svg>${t[1]}</li>`).join('');
$('#tools').innerHTML=tl+tl.replace(/<li>/g,'<li aria-hidden="true">');

/* ---------- reveal on scroll ---------- */
const rio=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('on');rio.unobserve(e.target);e.target.dispatchEvent(new Event('reveal'))}}),{threshold:.12,rootMargin:'0px 0px -40px 0px'});
const watch=el=>{if(RM){el.classList.add('on');setTimeout(()=>el.dispatchEvent(new Event('reveal')));}else rio.observe(el)};

/* ---------- pricing: the sizes that open later sit in a fold under the two open ones ---------- */
/* name, vCPU, GB memory, GB SSD, euro a month */
const LATER=[['YGGR-1',1,2,20,1.29],['YGGR-2',2,4,40,1.99],['YGGR-4',4,8,80,3.59],['YGGR-8',8,16,160,6.79],['YGGR-8X',8,16,320,8.99]];
/* the rows are static HTML in index.html (#sizes); LATER is kept as the source for tools that rebuild them */
const later=$('#later');
$('#see-later').addEventListener('click',()=>{later.open=true});

/* ---------- agents: a scripted AI session ---------- */
const SESSION=[
 ['u','Set up Nextcloud on my YGGR server. The IP is 203.0.113.24.',0],
 ['ok','Checked the server: Ubuntu, 4 GB','Checking the server',3],
 ['ok','Updated it and turned on the firewall','Updating packages',7],
 ['ok','Installed Docker and Docker Compose','Installing Docker',5],
 ['ok','Started Nextcloud with a database','Starting Nextcloud',9],
 ['ok','Got HTTPS for files.example.com','Getting a certificate',5],
 ['bl','Done. Open https://files.example.com to log in.'],
 ['u','Thanks. Check for updates every night too.',0],
 ['ok','Added a nightly update check, 03:00','Adding a timer',4],
 ['bl','Done. Each run writes a line to ~/updates.log.']];
const term=$('#term'),stMsg=$('#st-msg'),stCmd=$('#st-cmd'),replay=$('#replay');
let run=0;
function count(el,to){const from=+el.textContent;if(RM||to===from){el.textContent=to;return}
  const t0=performance.now(),d=500;const f=n=>{const k=Math.min(1,(n-t0)/d);el.textContent=Math.round(from+(to-from)*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
const SP='⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏';
async function play(){
  const id=++run;term.innerHTML='';term.classList.remove('sc');stMsg.textContent=0;stCmd.textContent=0;replay.hidden=true;let msgs=0,cmds=0;
  const alive=()=>id===run;
  const add=(cls,html)=>{const d=document.createElement('div');d.className='tl '+cls;d.innerHTML=html;term.appendChild(d);term.classList.toggle('sc',term.scrollHeight>term.clientHeight+2);term.scrollTo({top:term.scrollHeight,behavior:RM?'auto':'smooth'});return d};
  for(const s of SESSION){
    if(!alive())return;
    if(s[0]==='u'){
      const d=add('u','<span><span class="caret"></span></span>');let txt='';
      for(const ch of s[1]){if(!alive())return;txt+=ch;d.innerHTML='<span>'+esc(txt)+'<span class="caret"></span></span>';await wait(RM?0:24)}
      d.innerHTML='<span>'+esc(txt)+'</span>';count(stMsg,++msgs);await wait(RM?0:420);
    }else if(s[0]==='ok'){
      const d=add('d',`<span class="spin">${SP[0]}</span><span>${esc(s[2])}…</span>`);let k=0;
      const iv=setInterval(()=>{const sp=d.querySelector('.spin');if(sp)sp.textContent=SP[++k%SP.length]},80);
      await wait(RM?0:700+s[3]*90);clearInterval(iv);if(!alive())return;
      d.className='tl ok';d.innerHTML=`<span>${esc(s[1])}</span><span class="cmd">${s[3]} commands</span>`;cmds+=s[3];count(stCmd,cmds);await wait(RM?0:160);
    }else{add('bl','<span>'+esc(s[1])+'</span>');await wait(RM?0:900)}
  }
  replay.hidden=false;
}
replay.addEventListener('click',play);
const big=$('.card.big');big.addEventListener('reveal',()=>setTimeout(play,RM?0:500));watch(big);

/* night bars */
let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const BARS=Array.from({length:54},(_,i)=>Math.round(16+rnd()*74*(i<12?.45:1)));
const tickRow=$('#tick-row'),tip=$('#tip');
tickRow.innerHTML=BARS.map((h,i)=>`<i style="height:${h}%;--k:${i}" data-i="${i}"></i>`).join('');
tickRow.addEventListener('mouseover',e=>{const i=e.target.dataset.i;if(i==null)return;const m=22*60+i*10,hh=String(Math.floor(m/60)%24).padStart(2,'0'),mm=String(m%60).padStart(2,'0');
  tip.textContent=`${hh}:${mm} · ${Math.max(1,Math.round(BARS[i]/18))} jobs`;tip.classList.add('on')});
tickRow.addEventListener('mouseleave',()=>tip.classList.remove('on'));
const ticks=$('#ticks');ticks.addEventListener('reveal',()=>ticks.classList.add('on'));watch(ticks);

/* rebuild loop */
const RB=[['Wiping the disk',22],['Installing Ubuntu',58],['Adding your SSH keys',84],['Ready',100]];
const rbBar=$('.rebuild .pb i'),rbTxt=$('#rb');let rbOn=false,rbI=0;
new IntersectionObserver(es=>{rbOn=es[0].isIntersecting}).observe($('.rebuild'));
setInterval(()=>{if(!rbOn||document.hidden)return;const s=RB[rbI%RB.length];rbTxt.textContent=s[0];rbBar.style.width=s[1]+'%';rbI++;
  if(rbI%RB.length===0)setTimeout(()=>{rbBar.style.transition='none';rbBar.style.width='0';rbBar.offsetWidth;rbBar.style.transition=''},900)},RM?60000:1100);
if(RM){rbTxt.textContent='Ready';rbBar.style.width='100%'}

/* ---------- apps: pick one, get its prompt ---------- */
/* [name, instead of, subdomain, logo, brand colour (blank = ink, for black or grey marks)] */
const APPS=[['Nextcloud','Google Drive','files','nextcloud','#0082C9'],['Immich','Google Photos','photos','immich','#4250AF'],['Zulip','Slack','chat','zulip','#6492FE'],['Jitsi Meet','Zoom','meet','jitsi'],
  ['Outline','Notion','wiki','outline'],['n8n','Zapier','flows','n8n','#EA4B71'],['Ghost','Substack','blog','ghost'],['Vaultwarden','1Password','vault','vaultwarden'],
  ['Forgejo','GitHub','git','forgejo','#F97316'],['Open WebUI','ChatGPT','ai','openwebui'],['Cal.com','Calendly','book','caldotcom'],['Umami','Google Analytics','stats','umami'],
  ['Coolify','Heroku','deploy','coolify','#6B16ED'],['Uptime Kuma','UptimeRobot','status','uptimekuma','#2FB86A']];
const ptext=a=>`Set up ${a[0]} on my YGGR server and make it reachable at ${a[2]}.example.com.`;
let cur=0;
const cell=(a,i)=>`<li><button type="button" data-a="${i}" aria-pressed="${i===cur}"${a[4]?` style="--brand:${a[4]}"`:''}><svg class="lg${a[3]==='caldotcom'?' wide':''}" aria-hidden="true"><use href="#lg-${a[3]}"/></svg><b>${a[0]}</b><small>instead of ${a[1]}</small></button></li>`;
/* the cells and the prompt card are static HTML in index.html (#apps-l), rendered from APPS */
$('#apps-l').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;cur=+b.dataset.a;
  $$('[data-a]').forEach(x=>x.setAttribute('aria-pressed',x===b));
  const q=$('#q-t');q.classList.add('sw');setTimeout(()=>{q.innerHTML=`<span>“${esc(ptext(APPS[cur]))}”</span>`;$('#q-l').textContent='Prompt for '+APPS[cur][0];q.offsetWidth;q.classList.remove('sw')},RM?0:200)});
$('#copy-app').addEventListener('click',async e=>{const b=e.currentTarget;if(await copy(ptext(APPS[cur]))){flash(b,'Copied');say('Prompt copied. Paste it into your AI.')}else say('Copy did not work here. Select the text instead.')});

/* apps: on hover, particles burst from the point where the mouse came in and spread over the tile,
   then settle to a faint dust; on leave they drift away from the exit point and fade. Canvas 2D,
   redrawn only while a tile is hovered or fading. Off for touch and reduced motion. */
(()=>{const ul=$('#apps-l');if(RM||!matchMedia('(hover:hover)').matches)return;
  const cv=document.createElement('canvas');cv.className='apps-fx';cv.setAttribute('aria-hidden','true');ul.append(cv);
  const cx=cv.getContext('2d');let W=0,H=0,D=1,fields=[],live=null,raf=0;
  const size=()=>{D=Math.min(devicePixelRatio||1,2);W=ul.offsetWidth;H=ul.offsetHeight;cv.width=W*D;cv.height=H*D;cv.style.width=W+'px';cv.style.height=H+'px';go()};
  new ResizeObserver(size).observe(ul);
  const build=(b,e)=>{const u=ul.getBoundingClientRect(),r=b.getBoundingClientRect(),s=getComputedStyle(b);
    const f={b,x:r.left-u.left,y:r.top-u.top,w:r.width,h:r.height,ex:e.clientX-r.left,ey:e.clientY-r.top,t0:performance.now(),
      col:s.getPropertyValue('--brand').trim()||getComputedStyle(ul).color,ps:[]};
    const g=8;for(let y=g/2;y<f.h;y+=g)for(let x=g/2;x<f.w;x+=g){const tx=x+(Math.random()-.5)*5,ty=y+(Math.random()-.5)*5;
      f.ps.push({tx,ty,dd:Math.hypot(tx-f.ex,ty-f.ey),ph:Math.random()*6.3,a:.3+Math.random()*.7})}
    return f};
  const leave=e=>{if(!live)return;const r=live.b.getBoundingClientRect();Object.assign(live,{out:true,t1:performance.now(),ox:e.clientX-r.left,oy:e.clientY-r.top});live=null;go()};
  ul.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const b=e.target.closest('[data-a]');if(live&&live.b===b)return;
    leave(e);if(b){live=build(b,e);fields.push(live);go()}});
  ul.addEventListener('pointerleave',leave);
  const go=()=>{if(!raf)raf=requestAnimationFrame(tick)};
  const tick=now=>{raf=0;cx.setTransform(D,0,0,D,0,0);cx.clearRect(0,0,W,H);
    fields=fields.filter(f=>!f.out||now-f.t1<560);
    for(const f of fields){cx.save();cx.beginPath();cx.rect(f.x,f.y,f.w,f.h);cx.clip();cx.fillStyle=f.col;cx.translate(f.x,f.y);
      const k2=f.out?Math.min(1,(now-f.t1)/520):0,e2=1-(1-k2)**3;
      for(const p of f.ps){const lt=now-f.t0-p.dd*3.6;if(lt<=0)continue;
        const k=Math.min(1,lt/1300),e=1-(1-k)**4;let px=f.ex+(p.tx-f.ex)*e,py=f.ey+(p.ty-f.ey)*e;
        let al=p.a*Math.min(1,k*4)*(.28+.72*Math.exp(-lt/650))*(.8+.2*Math.sin(now/450+p.ph));
        if(f.out){const dx=px-f.ox,dy=py-f.oy,l=Math.hypot(dx,dy)||1;px+=dx/l*18*e2;py+=dy/l*18*e2;al*=1-k2}
        if(al>.01){cx.globalAlpha=al;cx.fillRect(px-.8,py-.8,1.6,1.6)}}
      cx.restore()}
    cx.globalAlpha=1;if(fields.length)go()};
})();

/* ---------- what 4 GB costs elsewhere ---------- */
/* rows are static HTML in index.html (#cmp), so crawlers see the prices; this only animates the bars */
const cmpf=$('#cmpf');cmpf.addEventListener('reveal',()=>cmpf.classList.add('go'));watch(cmpf);

/* reveal everything else last, so the elements made above are included */
$$('[data-r]').forEach(el=>{if(el!==big)watch(el)});
}
