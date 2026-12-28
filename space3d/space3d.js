/* Seven images placed through the landing page and reused on sign-in and Elite Portal. */
(()=>{
// The signed-in workspace skips this art layer: it animates every frame and causes stutter.
if(document.getElementById('appShell'))return;
const base=new URL('img/',document.currentScript.src).href;
const landing=[['rocket','.hero',1],['comet','#markets',-1],['sunrise','#approach',1],['blackhole','#platform',-1],['ring','#preview-gallery',1],['astronaut','#membership',-1],['ascend','#faq',1]];
const app=[
 ['rocket','#authScreen .auth-brand',-1],['comet','#authScreen .auth-card',1],
 ['ascend','#hud .view.active:not(#view-elite)',1],
 ['sunrise','#view-elite .ep-grid .ep-card:nth-child(1)',-1],['blackhole','#view-elite .ep-grid .ep-card:nth-child(2)',1],
 ['ring','#view-elite .ep-grid .ep-card:nth-child(3)',-1],['astronaut','#view-elite .ep-grid .ep-card:nth-child(4)',1],
 ['ascend','#view-elite .ep-lock',1]
];
const css=document.createElement('style');
css.textContent=`body.gd3d-art-layer{isolation:isolate}
.gd3d{position:absolute;left:0;top:0;width:100%;overflow:hidden;z-index:-1;pointer-events:none}
.gd3d figure{position:absolute;margin:0;width:min(44vw,580px);aspect-ratio:9/16;opacity:.78}
.gd3d img{display:block;width:100%;height:100%;object-fit:cover;-webkit-mask-image:radial-gradient(ellipse closest-side,#000 58%,transparent);mask-image:radial-gradient(ellipse closest-side,#000 58%,transparent)}
@media(min-width:900px){.gd3d{mix-blend-mode:screen}}
@media(max-width:720px){.gd3d figure{width:82vw;opacity:.52}}
.hero-celestial{display:none}`;
document.head.appendChild(css);
document.body.classList.add('gd3d-art-layer');
const layer=document.createElement('div');layer.className='gd3d';layer.setAttribute('aria-hidden','true');
const items=[...landing,...app].map(([name,sel,side],i)=>{const el=document.createElement('figure'),img=new Image();img.alt='';img.loading=i<2?'eager':'lazy';img.decoding='async';img.src=base+name+'.webp?v=2';el.appendChild(img);layer.appendChild(el);return{el,sel,side,mid:0,index:i};});
document.body.appendChild(layer);
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const s={x:0,y:0,vx:0,vy:0,tx:0,ty:0};
const clamp=(v,a=1)=>Math.max(-a,Math.min(a,v));
function layout(){
 const top=document.body.getBoundingClientRect().top,end=document.querySelector('footer')||document.querySelector('main')||document.body;
 layer.style.height=Math.max(end.getBoundingClientRect().bottom-top,document.body.scrollHeight)+'px';
 for(const it of items){
  const sec=document.querySelector(it.sel),r=sec&&sec.getBoundingClientRect();
  it.el.hidden=!sec||!r.width||!r.height;if(it.el.hidden)continue;
  const w=it.el.offsetWidth,off=innerWidth<=720?.2:.08;
  it.mid=r.top+scrollY+r.height/2;
  it.el.style.top=r.top-top+r.height/2-w*8/9+'px';
  it.el.style.left=(it.side<0?-w*off:layer.clientWidth-w*(1-off))+'px';
 }
 draw(0);
}
function draw(t){
 items.forEach(it=>{
  if(it.el.hidden)return;
  const p=(it.mid-scrollY-innerHeight/2)/innerHeight;if(Math.abs(p)>2.5)return;
  const c=still?0:clamp(p),a=Math.abs(c),float=still?0:Math.sin(t/2400+it.index*1.7)*12;
  it.el.style.transform=`perspective(1100px) translate3d(${it.side*a*70+s.x*36}px,${c*90+float+s.y*24}px,${90-a*150}px) rotateX(${c*24-s.y*12}deg) rotateY(${-it.side*(12+a*26)+s.x*18}deg) rotateZ(${c*it.side*5}deg)`;
 });
}
function tick(t){
 for(const k of ['x','y']){const v='v'+k;s[v]=(s[v]+(s['t'+k]-s[k])*.04)*.88;s[k]=clamp(s[k]+s[v],1.4);}
 draw(t);requestAnimationFrame(tick);
}
if(!still){
 let px=0,py=0,last=scrollY;
 addEventListener('touchstart',e=>{px=e.touches[0].clientX;py=e.touches[0].clientY;},{passive:true});
 addEventListener('touchmove',e=>{const t=e.touches[0];s.vx+=clamp((t.clientX-px)*.003,.15);s.vy+=clamp((t.clientY-py)*.0015,.1);px=t.clientX;py=t.clientY;},{passive:true});
 addEventListener('scroll',()=>{s.vy-=clamp((scrollY-last)*.0006,.06);last=scrollY;draw(performance.now());},{passive:true});
 addEventListener('mousemove',e=>{if(matchMedia('(pointer:fine)').matches){s.tx=e.clientX/innerWidth-.5;s.ty=e.clientY/innerHeight-.5;}},{passive:true});
 requestAnimationFrame(tick);
}else addEventListener('scroll',()=>draw(0),{passive:true});
addEventListener('resize',layout);
if('ResizeObserver'in window){const ro=new ResizeObserver(layout);[document.body,document.querySelector('main'),document.querySelector('.auth-wrap'),document.getElementById('elitePortalRoot')].filter(Boolean).forEach(el=>ro.observe(el));}
const observe=[document.getElementById('authScreen'),...document.querySelectorAll('#hud .view')].filter(Boolean);
if('MutationObserver'in window){const mo=new MutationObserver(layout);observe.forEach(el=>mo.observe(el,{attributes:true,attributeFilter:['class','style']}));const portal=document.getElementById('elitePortalRoot');if(portal)mo.observe(portal,{childList:true,subtree:true});}
layout();
})();
