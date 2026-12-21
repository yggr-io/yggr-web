/* "Hosted in Norway": a dot map of Scandinavia drawn from the hero's texture (assets/europe.webp,
   lon -60..75, lat 24..84 at 15 px a degree; R > 128 is land, G > 128 is mainland Norway).
   Land is faint dots, Norway is lit in YGGR blue, and on first view Norway lights up from south to
   north. Drawn once per size, so an idle page costs nothing. */
{
const cv=document.getElementById('nmap'),tag=document.getElementById('ntag');
if(cv){
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const box=cv.parentElement,cx=cv.getContext('2d');
const LON0=-11,LON1=34,LAT0=35.5,LAT1=71.6,LATC=54,K=Math.cos(LATC*Math.PI/180);
let tex=null,dots=[],W=0,H=0,D=1,t0=0,raf=0,seen=false;

const img=new Image();img.src='assets/europe.webp';
img.onload=()=>{const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
  const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);tex=g.getImageData(0,0,c.width,c.height);build()};

/* lon/lat -> css px, fitted into the box with the map's own aspect */
let sc=1,ox=0,oy=0;
const fit=()=>{const mw=(LON1-LON0)*K,mh=LAT1-LAT0;sc=Math.min(W/mw,H/mh)*.84;ox=(W-mw*sc)/2;oy=(H-mh*sc)/2+H*.03};
const px=(lo,la)=>[ox+(lo-LON0)*K*sc,oy+(LAT1-la)*sc];

function build(){
  if(!tex)return;
  D=Math.min(devicePixelRatio||1,2);W=box.clientWidth;H=box.clientHeight;if(!W||!H)return;
  cv.width=W*D;cv.height=H*D;fit();dots=[];
  const step=4;
  for(let y=step/2;y<H;y+=step)for(let x=step/2;x<W;x+=step){
    const lo=LON0+(x-ox)/(K*sc),la=LAT1-(y-oy)/sc;
    if(lo<-60||lo>75||la<24||la>84)continue;
    const tx=Math.round((lo+60)*15),ty=Math.round((84-la)*15),i=(ty*tex.width+tx)*4;
    const land=tex.data[i]>128,nor=tex.data[i+1]>128;
    if(land||nor)dots.push([x,y,nor,la,Math.random()]);
  }
  const [tx,ty]=px(10.2,60.2);tag.style.transform=`translate(${tx}px,${ty}px)`;
  if(RM||seen&&!raf)draw(1e9);else if(!seen)draw(0);
}

/* k: ms since Norway started to light up */
function draw(k){
  cx.setTransform(D,0,0,D,0,0);cx.clearRect(0,0,W,H);
  for(const d of dots){
    if(!d[2]){cx.fillStyle='rgba(110,122,155,.3)';cx.fillRect(d[0]-.75,d[1]-.75,1.5,1.5);continue}
    const delay=(d[3]-57.8)*70+d[4]*220,a=Math.max(0,Math.min(1,(k-delay)/420));
    if(a<1){cx.fillStyle='rgba(110,122,155,.3)';cx.fillRect(d[0]-.75,d[1]-.75,1.5,1.5)}
    if(a>0){cx.globalAlpha=a;cx.fillStyle=d[4]>.85?'#7d9cff':'#3a66e8';cx.beginPath();cx.arc(d[0],d[1],1.1,0,6.283);cx.fill();cx.globalAlpha=1}
  }
}
const tick=now=>{const k=now-t0;draw(k);raf=k<2600?requestAnimationFrame(tick):0};

new ResizeObserver(build).observe(box);
new IntersectionObserver(es=>{if(es[0].isIntersecting&&!seen){seen=true;box.classList.add('on');
  if(RM)draw(1e9);else{t0=performance.now();raf=requestAnimationFrame(tick)}}},{threshold:.3}).observe(box);
}
}
