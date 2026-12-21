/* YGGR hero map.
   One WebGL fragment shader draws a flat map of Europe in the bottom-right corner of the hero, fading out at its edges: coastlines, faint country
   borders and Norway picked out in blue, all read from one distance texture (assets/europe.webp).
   A 2D canvas on top draws routes from European cities into Norway, and an HTML card marks Norway.
   The shader only redraws when the view moves, so an idle page costs next to nothing. */
{
const hero=document.querySelector('.hero'),gl_c=document.getElementById('map'),ov=document.getElementById('routes'),loc=document.getElementById('loc');
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const D=Math.PI/180;
const NOR=[60.5,9.0];                       /* a point in southern Norway */
const CITIES=[['London',51.5,-.13],['Paris',48.86,2.35],['Berlin',52.52,13.4],['Amsterdam',52.37,4.9],['Stockholm',59.33,18.07],
 ['Copenhagen',55.68,12.57],['Helsinki',60.17,24.94],['Madrid',40.42,-3.7],['Milan',45.46,9.19],['Warsaw',52.23,21.01],
 ['Dublin',53.35,-6.26],['Frankfurt',50.11,8.68],['Vienna',48.21,16.37],['Lisbon',38.72,-9.14]];
const vec=(la,lo)=>[Math.cos(la*D)*Math.sin(lo*D),Math.sin(la*D),Math.cos(la*D)*Math.cos(lo*D)];

/* ---------------- view ---------------- */
let W=0,H=0,S={x:0,y:0,r:1},F=[0,0,1,1],HOME={lat:55.5,lon:8},lat0=55.5,lon0=8,zoom=1;
let drag=null,offLat=0,offLon=0,vLat=0,vLon=0,lastInput=-1e9,mx=0,my=0,px_=0,py_=0;
function layout(){
  W=hero.clientWidth;H=hero.clientHeight;
  if(W<760){HOME={lat:52,lon:13};S={x:W*.56,y:H*.74,r:W*.0185*57.3};F=[W*.56,H*.75,W*.72,H*.27]}
  else{HOME={lat:51,lon:7};S={x:W*.78,y:H*.55,r:Math.min(H*1.0,W*.72)};F=[W*.79,H*.58,W*.31,H*.56]}
}
/* world -> screen (CSS px): [x,y,z] */
/* Lambert azimuthal equal-area, centred on 52N 10E: the projection the EU uses for its own maps (ETRS89-LAEA) */
const PC=[52*D,10*D];
function laea(la,lo){la*=D;lo*=D;const dl=lo-PC[1],k=Math.sqrt(2/(1+Math.sin(PC[0])*Math.sin(la)+Math.cos(PC[0])*Math.cos(la)*Math.cos(dl)));
  return [k*Math.cos(la)*Math.sin(dl),k*(Math.cos(PC[0])*Math.sin(la)-Math.sin(PC[0])*Math.cos(la)*Math.cos(dl))]}
function proj(p){
  const a=laea(Math.asin(p[1])/D,Math.atan2(p[0],p[2])/D),o=laea(lat0,lon0),r=S.r*zoom;
  return [S.x+(a[0]-o[0])*r,S.y-(a[1]-o[1])*r,1];
}

/* ---------------- WebGL map ---------------- */
const VS=`attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
const FS=`#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform vec2 uRes;uniform vec3 uS;uniform vec2 uRot;uniform float uIn;uniform vec3 uNor;uniform vec4 uF;uniform sampler2D uMap;
const vec3 BG=vec3(.035,.047,.086);
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){
 vec2 px=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);
 float g=h2(floor(px)+.5);                     /* static grain */
 vec3 col=BG;
 /* the map fades out towards the text and the top of the hero */
 float fade=1.-smoothstep(.58,1.,length((px-uF.xy)/uF.zw));
 if(fade>0.){
  /* inverse Lambert azimuthal equal-area; uRot holds the projected view centre */
  vec2 q=vec2((px.x-uS.x)/uS.z+uRot.x,-(px.y-uS.y)/uS.z+uRot.y);
  float rho=max(length(q),1e-6),c=2.*asin(clamp(rho*.5,0.,1.));
  const float P1=.907571,L0=10.;             /* 52 N, 10 E */
  float lat=asin(clamp(cos(c)*sin(P1)+q.y*sin(c)*cos(P1)/rho,-1.,1.))*57.29578;
  float lon=L0+atan(q.x*sin(c),rho*cos(P1)*cos(c)-q.y*sin(P1)*sin(c))*57.29578;
  vec3 w=vec3(cos(lat/57.29578)*sin(lon/57.29578),sin(lat/57.29578),cos(lat/57.29578)*cos(lon/57.29578));
  /* the texture covers lon -60..75, lat 24..84 */
  vec2 uv=vec2((lon+60.)/135.,(84.-lat)/60.);
  vec3 tx=texture2D(uMap,uv).rgb;
  float inb=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
  float sd=mix(-4.,(tx.r-.5)*8.,inb);          /* texels to the coast, + on land */
  float sn=mix(-4.,(tx.g-.5)*8.,inb);          /* texels to Norway's edge, + inside */
  float bd=mix(3.,tx.b*3.,inb);                /* texels to the nearest border */
  float fw=max(fwidth(sd),1e-3),fn=max(fwidth(sn),1e-3),fb=max(fwidth(bd),1e-3);
  float land=clamp(sd/fw+.5,0.,1.);
  float coast=1.-clamp(abs(sd)/fw-.35,0.,1.);
  float nor=clamp(sn/fn+.5,0.,1.)*land;
  float nedge=(1.-clamp(abs(sn)/fn-.4,0.,1.))*step(-3.9,sn);
  float border=(1.-clamp(max(bd-.2,0.)/fb*1.3-.15,0.,1.))*land;
  border*=smoothstep(34.,37.5,lat)*(1.-smoothstep(36.,44.,lon))*smoothstep(-13.,-10.,lon);
  float lit=.75;
  vec3 oc=vec3(.026,.036,.074)*1.1;
  oc+=vec3(.04,.09,.34)*exp(min(sn,0.)*.55)*(1.-land)*.35;
  float rel=.62*n3(w*26.)+.38*n3(w*83.);
  vec3 lc=mix(vec3(.06,.07,.11),vec3(.2,.22,.3),lit)*(.55+.9*g)*(.85+.3*rel);
  lc+=vec3(.5,.6,.95)*border*.06;
  vec3 nc=mix(vec3(.1,.15,.4),vec3(.3,.43,.95),.35+.65*lit)*(.6+.8*g)*(.85+.3*rel);
  lc=mix(lc,nc,nor);
  col=mix(oc,lc,land);
  col+=vec3(.6,.7,1.)*coast*.1*(1.-nor*.5);
  col+=vec3(.62,.76,1.)*nedge*.22;
  col=mix(BG,col,uIn*fade);
 }
 col+=(g-.5)*.02;
 gl_FragColor=vec4(col,1.);
}`;
let gl=null,prog,U={},tex,ready=false,t0=performance.now(),dirty=true;
function initGL(){
  try{gl=gl_c.getContext('webgl',{antialias:false,alpha:false,premultipliedAlpha:false,powerPreference:'high-performance'})}catch(e){}
  if(!gl||!gl.getExtension('OES_standard_derivatives')){gl=null;hero.classList.add('nomap');return}
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(o);return o};
  try{prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog)}
  catch(e){console.warn(e);gl=null;hero.classList.add('nomap');return}
  gl.useProgram(prog);
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const a=gl.getAttribLocation(prog,'p');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  ['uRes','uS','uRot','uIn','uNor','uF','uMap'].forEach(k=>U[k]=gl.getUniformLocation(prog,k));
  tex=gl.createTexture();
  const img=new Image();
  img.onload=()=>{gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    ready=true;dirty=true;t0=performance.now();hero.classList.add('map-on');kick()};
  img.onerror=()=>{gl=null;hero.classList.add('nomap')};
  img.src='assets/europe.webp';
  gl.uniform1i(U.uMap,0);
}

/* ---------------- sizing ---------------- */
let scale=Math.min(devicePixelRatio||1,2),dpr2=Math.min(devicePixelRatio||1,2);
function size(){
  layout();
  if(gl){gl_c.width=Math.round(W*scale);gl_c.height=Math.round(H*scale);gl.viewport(0,0,gl_c.width,gl_c.height)}
  ov.width=Math.round(W*dpr2);ov.height=Math.round(H*dpr2);
  dirty=true;kick();
}

/* ---------------- routes ---------------- */
const ctx=ov.getContext('2d');
const nor=vec(NOR[0],NOR[1]);
const cities=CITIES.map(c=>({n:c[0],v:vec(c[1],c[2])}));
let live=[],rip=[],nextSpawn=0;
const ease=x=>1-Math.pow(1-x,3);
const N=40;
/* a route is a curve that bows up and away from Norway, like a flight path on a map */
function curve(a,b){
  const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
  let nx=-dy/len,ny=dx/len;const ux=Math.sign(a[0]-b[0])*.45,uy=-1;
  if(nx*ux+ny*uy<0){nx=-nx;ny=-ny}
  const k=len*.2,cx=(a[0]+b[0])/2+nx*k,cy=(a[1]+b[1])/2+ny*k,pts=[];
  for(let i=0;i<=N;i++){const t=i/N,u=1-t;pts.push([u*u*a[0]+2*u*t*cx+t*t*b[0],u*u*a[1]+2*u*t*cy+t*t*b[1]])}
  return pts;
}
function spawn(now){
  const free=cities.filter(c=>!live.some(l=>l.c===c)&&(()=>{const a=proj(c.v);return Math.hypot((a[0]-F[0])/F[2],(a[1]-F[1])/F[3])<.75})());const c=free[Math.random()*free.length|0];
  live.push({c,t:now,dur:2400+Math.random()*900,hit:false});
}
function drawRoutes(now,k){
  ctx.setTransform(dpr2,0,0,dpr2,0,0);ctx.clearRect(0,0,W,H);
  const q=proj(nor);
  loc.style.transform=`translate(${Math.round(q[0])}px,${Math.round(q[1])}px)`;
  if(k<=0)return;
  const P=cities.map(c=>{const a=proj(c.v);return {a,pts:curve(a,q)}});
  /* quiet network */
  ctx.lineWidth=.6;ctx.strokeStyle=`rgba(140,165,255,${.045*k})`;
  P.forEach(p=>{ctx.beginPath();p.pts.forEach((s,i)=>i?ctx.lineTo(s[0],s[1]):ctx.moveTo(s[0],s[1]));ctx.stroke()});
  /* cities */
  const vis=a=>1-Math.min(1,Math.max(0,(Math.hypot((a[0]-F[0])/F[2],(a[1]-F[1])/F[3])-.5)/.5));
  P.forEach(p=>{if(vis(p.a)<.3)return;ctx.fillStyle=`rgba(205,217,255,${.35*k})`;ctx.fillRect(p.a[0]-1,p.a[1]-1,2,2)});
  /* live routes */
  ctx.font='500 11px Geist,system-ui,sans-serif';ctx.textBaseline='middle';
  live=live.filter(l=>{
    const u=(now-l.t)/l.dur;if(u>1.5)return false;
    const p=P[cities.indexOf(l.c)],ps=p.pts;
    const grow=ease(Math.min(1,u/.5)),head=Math.min(1,Math.max(0,(u-.1)/.82)),fade=u>1?1-(u-1)/.5:1;
    ctx.lineWidth=.8;ctx.strokeStyle=`rgba(150,175,255,${.26*fade*k})`;ctx.beginPath();
    for(let i=0;i<=N*grow;i++){const s=ps[i];i?ctx.lineTo(s[0],s[1]):ctx.moveTo(s[0],s[1])}ctx.stroke();
    /* the city lights up and is named while its route runs */
    const la=Math.min(1,u/.15)*fade*k;
    ctx.fillStyle=`rgba(255,255,255,${la})`;ctx.fillRect(p.a[0]-1.5,p.a[1]-1.5,3,3);
    
    if(u<1.02&&head>0){
      const hi=head*N,tail=Math.max(0,hi-N*.24);ctx.lineWidth=1.5;
      for(let i=Math.floor(tail);i<Math.ceil(hi);i++){const a=ps[i],b=ps[Math.min(N,i+1)];
        const al=(i-tail)/(hi-tail);ctx.strokeStyle=`rgba(228,235,255,${al*.92*k})`;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()}
      const i0=Math.min(N-1,Math.floor(hi)),f=hi-i0,a=ps[i0],b=ps[i0+1],x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f;
      ctx.fillStyle=`rgba(255,255,255,${k})`;ctx.fillRect(x-1.25,y-1.25,2.5,2.5);
    }
    if(!l.hit&&head>=1){l.hit=true;rip.push(now)}
    return true});
  /* each arrival sends a ring out from Norway */
  rip=rip.filter(t=>now-t<1500);
  rip.forEach(t=>{const u=(now-t)/1500;ctx.strokeStyle=`rgba(170,192,255,${(1-u)*.4*k})`;ctx.lineWidth=1;ctx.beginPath();ctx.arc(q[0],q[1],5+ease(u)*22,0,7);ctx.stroke()});
}

/* ---------------- interaction: drag to look around, it eases home ---------------- */
const free=e=>!e.target.closest('a,button,h1,p,.strip,.loc');
hero.addEventListener('pointerdown',e=>{if(!free(e)||e.pointerType==='touch')return;
  drag={lx:e.clientX,ly:e.clientY};hero.setPointerCapture(e.pointerId);hero.classList.add('dragging')});
hero.addEventListener('pointermove',e=>{
  const r=hero.getBoundingClientRect();mx=(e.clientX-r.left)/r.width-.5;my=(e.clientY-r.top)/r.height-.5;
  hero.classList.toggle('grab',!drag&&free(e)&&e.pointerType!=='touch');
  if(drag){const k=57.3/(S.r*zoom),dx=e.clientX-drag.lx,dy=e.clientY-drag.ly;drag.lx=e.clientX;drag.ly=e.clientY;
    vLon=-dx*k/Math.cos(lat0*D);vLat=dy*k;offLon=Math.max(-6,Math.min(6,offLon+vLon));offLat=Math.max(-3.5,Math.min(3.5,offLat+vLat));lastInput=performance.now()}
  kick()});
const end=()=>{if(!drag)return;drag=null;hero.classList.remove('dragging');lastInput=performance.now()};
hero.addEventListener('pointerup',end);hero.addEventListener('pointercancel',end);
hero.addEventListener('pointerleave',()=>{mx=0;my=0});

/* ---------------- loop ---------------- */
let raf=0,onscreen=true,last=0,slow=0,pLat=0,pLon=0,pZoom=0,pIn=-1;
function frame(now){
  raf=0;
  const t=(now-t0)/1000;
  const ik=RM?1:1-Math.pow(1-Math.min(1,t/2.4),4);
  if(!drag){offLon+=vLon;offLat+=vLat;vLon*=.9;vLat*=.9;
    if(now-lastInput>900){offLon*=.93;offLat*=.93}
    offLon=Math.max(-6,Math.min(6,offLon));offLat=Math.max(-3.5,Math.min(3.5,offLat))}
  if(!RM){px_+=(mx-px_)*.06;py_+=(my-py_)*.06}
  lat0=HOME.lat+offLat+py_*1.2;lon0=HOME.lon+offLon-px_*2.4;zoom=1+(1-ik)*.06;
  const uIn=!ready?0:RM?1:Math.min(1,t/1.2);
  if(gl&&ready&&(dirty||Math.abs(lat0-pLat)+Math.abs(lon0-pLon)>2e-4||zoom!==pZoom||uIn!==pIn)){
    gl.uniform2f(U.uRes,gl_c.width,gl_c.height);gl.uniform3f(U.uS,S.x*scale,S.y*scale,S.r*zoom*scale);
    {const o=laea(lat0,lon0);gl.uniform2f(U.uRot,o[0],o[1])}gl.uniform1f(U.uIn,uIn);gl.uniform4f(U.uF,F[0]*scale,F[1]*scale,F[2]*scale,F[3]*scale);gl.uniform3f(U.uNor,nor[0],nor[1],nor[2]);gl.drawArrays(gl.TRIANGLES,0,3);
    /* drop resolution if the machine struggles while the map is moving */
    if(last&&!dirty){const dt=now-last;slow=dt>34?slow+1:Math.max(0,slow-1);if(slow>24&&scale>1){scale=Math.max(1,scale-.5);slow=0;size()}}
    pLat=lat0;pLon=lon0;pZoom=zoom;pIn=uIn;dirty=false;
  }
  const rk=RM?1:Math.max(0,Math.min(1,(t-1.2)/1));
  if(!RM&&t>1.7&&now>nextSpawn&&live.length<3){spawn(now);nextSpawn=now+1100+Math.random()*1200}
  drawRoutes(now,gl?rk:rk*.9);
  last=now;
  if(onscreen&&!document.hidden&&(!RM||drag))raf=requestAnimationFrame(frame);else last=0;
}
function kick(){if(!raf)raf=requestAnimationFrame(frame)}

initGL();size();
new ResizeObserver(()=>size()).observe(hero);
new IntersectionObserver(es=>{onscreen=es[0].isIntersecting;if(onscreen)kick()}).observe(hero);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)kick()});
(document.fonts?document.fonts.ready:Promise.resolve()).then(()=>kick());
}
