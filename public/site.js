/* The design lives here; every word, image and link comes from content (see content.default.json). */
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const safe=u=>{u=String(u||'').trim();return /^(https?:|mailto:|tel:|#|\/|[\w.-]+(\/|$))/i.test(u)&&!/^\s*(javascript|data|vbscript):/i.test(u)?u:'';};
const link=(label,url,cls)=>{const a=el('a',label,cls),u=safe(url);a.href=u||'#';if(/^https?:/i.test(u)){a.target='_blank';a.rel='noopener';}return a;};
const PREVIEW=new URLSearchParams(location.search).has('preview');
async function getContent(){
  if(PREVIEW&&window.parent!==window)return new Promise(ok=>{addEventListener('message',e=>{if(e.origin===location.origin&&e.data&&e.data.content)ok(e.data.content);});parent.postMessage({ready:true},location.origin);});
  try{const r=await fetch('/api/content',{cache:'no-store'});if(r.ok){const c=await r.json();if(c&&c.hero)return c;}}catch(e){}
  return (await fetch('/content.default.json')).json();
}
function render(C){
  document.title=C.siteTitle;$('mark').textContent=C.brand;
  C.nav.forEach(n=>$('nav').append(link(n.label,n.url)));
  if(C.background){const b=$('bg');b.style.backgroundImage=`linear-gradient(rgba(4,16,15,.55),rgba(4,16,15,.55)),url("${encodeURI(safe(C.background))}")`;document.body.classList.add('hasbg');}
  const img=(src,cls,alt)=>{if(!safe(src))return '';const i=el('img',null,cls);i.src=safe(src);i.alt=alt||'';return i;};
  const fill=(id,...nodes)=>$(id).replaceChildren(...nodes.filter(Boolean));
  const H=C.hero,cta=el('div',null,'cta');H.buttons.forEach((b,i)=>cta.append(link(b.label,b.url,'big '+(['watch','insta'][i]||'plain'))));
  fill('top',img(H.photo,'avatar',H.title),el('h1',H.title),el('p',H.text),cta,el('div',H.hint,'hint'));
  const E=C.edits;$('edits-title').textContent=E.title;
  for(const [id,x] of [['badge',E.badge],['follow',E.follow]]){const a=$(id),u=safe(x.url);a.textContent=x.label;a.href=u||'#';a.hidden=!x.label||!u;}
  $('prev').textContent=E.previous;$('next').textContent=E.next;$('full').textContent=E.fullScreen;$('snd').textContent=E.tapSound;
  if(!E.videos.some(v=>v.src))$('edits').hidden=true;
  const facts=el('ul',null,'facts');C.about.facts.forEach(f=>{const li=el('li');li.append(el('b',f.big),el('span',f.small));facts.append(li);});
  fill('about',el('h2',C.about.title),el('p',C.about.text),facts,img(C.about.photo,'aboutimg',C.about.title));
  const S=C.shop,tick=el('div',null,'ticker'),run=el('div',S.ticker.length?(S.ticker.join('  ✦  ')+'  ✦  ').repeat(2):'');
  run.style.whiteSpace='pre';tick.setAttribute('aria-hidden','true');tick.append(run);
  const offers=el('div',null,'offers');S.offers.forEach(o=>{const a=link('',o.url,'offer');a.append(img(o.image,'',o.title),el('b',o.title),el('span',o.text),el('em',o.label));offers.append(a);});
  fill('shop',S.ticker.length&&tick,el('h2',S.title),el('p',S.text),offers);
  const chips=el('ul',null,'chips');C.skills.items.forEach(x=>chips.append(el('li',x)));fill('lab',el('h2',C.skills.title),chips);
  const sheet=el('div',null,'sheet');sheet.append(el('h2',C.resume.title));
  C.resume.groups.forEach(g=>{sheet.append(el('h3',g.title));g.items.forEach(it=>{const a=el('article');
    if(it.title)a.append(el('h4',it.title));if(it.when)a.append(el('div',it.when,'when'));if(it.text)a.append(el('p',it.text));
    if(it.bullets&&it.bullets.length){const u=el('ul');it.bullets.forEach(b=>u.append(el('li',b)));a.append(u);}sheet.append(a);});});
  fill('resume',sheet);
  const K=C.contact,mail=el('div',null,'mail'),code=el('code',K.email),copy=el('button',K.copyLabel);code.id='addr';copy.id='copy';mail.append(code,copy);mail.hidden=!K.email;
  const links=el('ul',null,'links');K.links.forEach(l=>{const li=el('li');li.append(link(l.label,l.url));links.append(li);});
  fill('contact',el('h2',K.title),el('p',K.text),mail,links,K.footer&&el('footer',K.footer));
  $('slabel').textContent=C.sound.off;
}
function run(C){
render(C);
const PROJECTS=C.projects;
let cur=-1;
function show(i){const p=PROJECTS[i];if(!p||i===cur)return;cur=i;
  $('pname').textContent=p.title;$('pkind').textContent=p.kind;$('pdesc').textContent=p.text;
  const a=$('plink'),u=safe(p.url);a.hidden=!u;a.href=u||'#';a.textContent=p.linkLabel||u;
  [...$('dots').children].forEach((d,k)=>d.setAttribute('aria-pressed',k===i));}
const workEl=$('work');
if(!PROJECTS.length)workEl.hidden=true;else workEl.style.minHeight=(120+PROJECTS.length*100)+'vh';
PROJECTS.forEach((p,i)=>{const b=el('button');b.setAttribute('aria-label',p.title);
  b.onclick=()=>scrollTo({top:workEl.offsetTop+(workEl.offsetHeight-innerHeight)*i/Math.max(1,PROJECTS.length-1),behavior:'smooth'});$('dots').appendChild(b);});
show(0);
$('copy').onclick=()=>{const t=C.contact.email,b=$('copy');
  const fail=()=>{getSelection().selectAllChildren($('addr'));};
  navigator.clipboard?navigator.clipboard.writeText(t).then(()=>b.textContent=C.contact.copiedLabel,fail):fail();};
/* scroll → station number: 0 hero, 1 about, 2 work, 3 lab, 4 contact */
const secs=['top','about','work','shop','lab','resume','contact'].map($);
function station(){
  const y=scrollY,h=innerHeight,wa=workEl.offsetTop,wb=wa+workEl.offsetHeight-h;
  const top=e=>e.hidden?null:e.offsetTop;
  const stops=[[0,0],[secs[1].offsetTop,1],...(workEl.hidden?[]:[[wa,2],[wb,2]]),[secs[3].offsetTop,2.5],[secs[4].offsetTop,3],[secs[5].offsetTop,3],[secs[6].offsetTop-h,3],[secs[6].offsetTop,4]];
  const work=Math.min(1,Math.max(0,(y-wa)/Math.max(1,wb-wa)));
  let s=4;
  for(let i=0;i<stops.length-1;i++){const[a,va]=stops[i],[b,vb]=stops[i+1];
    if(y<=b){s=va+(vb-va)*Math.max(0,(y-a)/Math.max(1,b-a));break;}}
  const current=[secs[0],$('edits'),...secs.slice(1)].filter(e=>!e.hidden&&e.offsetTop<=y+h/2).pop().id;
  document.querySelectorAll('nav a').forEach(l=>l.setAttribute('aria-current',l.hash==='#'+current));
  return{s,work};
}
addEventListener('scroll',()=>show(Math.round(station().work*(PROJECTS.length-1))),{passive:true});

const glow=$('glow');
addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;glow.style.opacity=1;glow.style.transform=`translate(${e.clientX}px,${e.clientY}px)`;},{passive:true});
document.querySelectorAll('.offer').forEach(c=>{
  c.onpointermove=e=>{if(e.pointerType!=='mouse')return;const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;c.style.transform=`perspective(600px) rotateY(${x*10}deg) rotateX(${-y*10}deg)`;};
  c.onpointerleave=()=>c.style.transform='';});
const io=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('in',e.isIntersecting)),{threshold:.2});
document.querySelectorAll('section:not(#work):not(#resume)').forEach(e=>io.observe(e));
const bar=()=>$('progress').style.transform=`scaleX(${scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)})`;
addEventListener('scroll',bar,{passive:true});bar();

let ac,master,on=false,lastSec='top';
function tone(f,dur,vol,type='sine',delay=0){if(!on)return;const t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();
  o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  o.connect(g).connect(master);o.start(t);o.stop(t+dur);}
function initAudio(){ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=0;master.connect(ac.destination);
  const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=600;const pad=ac.createGain();pad.gain.value=.11;lp.connect(pad).connect(master);
  [110,164.81,220.6,277.2].forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();
    o.type='triangle';o.frequency.value=f;g.gain.value=.35;l.frequency.value=.05+i*.03;lg.gain.value=.3;l.connect(lg).connect(g.gain);o.connect(g).connect(lp);o.start();l.start();});}
$('sound').onclick=()=>{try{if(!ac)initAudio();}catch(e){$('slabel').textContent=C.sound.off;return;}
  on=!on;ac.resume();duck();
  $('sound').setAttribute('aria-pressed',on);$('slabel').textContent=on?C.sound.on:C.sound.off;};
addEventListener('click',e=>{if(!e.target.closest('#sound,#edits')){tone(660,.5,.12);tone(990,.7,.07,'sine',.07);}});
document.querySelectorAll('a,.dots button,#copy').forEach(el=>el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')tone(1320,.12,.04);}));
addEventListener('scroll',()=>{const id=secs.filter(e=>e.offsetTop<=scrollY+innerHeight/2).pop().id;
  if(id!==lastSec){lastSec=id;[329.6,440,554.4].forEach((f,i)=>tone(f,1.1,.06,'sine',i*.09));}},{passive:true});
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():on&&ac.resume();});

/* video player: one element, so sound stays allowed as it moves to the next clip */
const VIDEOS=C.edits.videos.filter(v=>v.src),COUNT=VIDEOS.length,vid=$('vid'),strip=$('strip'),snd=$('snd');
let at=0,seen=false,loaded=false;
const thumbs=VIDEOS.map((v,i)=>{const b=el('button');b.setAttribute('aria-label',v.title||'Video '+(i+1));
  const im=el('img');im.loading='lazy';im.alt='';if(v.poster)im.src=safe(v.poster);b.append(im,el('b',String(i+1)));b.onclick=()=>load(i);strip.appendChild(b);return b;});
function duck(){if(master)master.gain.setTargetAtTime(on&&!(seen&&!vid.muted)?.8:0,ac.currentTime,.2);}
function label(){snd.setAttribute('aria-pressed',!vid.muted);snd.textContent=vid.muted?C.edits.tapSound:C.edits.soundOn;duck();}
function play(){if(!seen||document.hidden)return;vid.play().catch(()=>{if(!vid.muted){vid.muted=true;label();vid.play().catch(()=>{});}});}
function mark(){if(!COUNT)return;$('count').textContent=(at+1)+' / '+COUNT;thumbs.forEach((b,i)=>b.setAttribute('aria-current',i===at));
  const b=thumbs[at];strip.scrollTo({left:b.offsetLeft-strip.offsetLeft-strip.clientWidth/2+b.offsetWidth/2,behavior:'smooth'});}
function load(i){if(!COUNT)return;at=(i+COUNT)%COUNT;loaded=true;vid.poster=safe(VIDEOS[at].poster);vid.src=safe(VIDEOS[at].src);mark();play();}
vid.onended=()=>load(at+1);
$('prev').onclick=()=>load(at-1);$('next').onclick=()=>load(at+1);
snd.onclick=()=>{vid.muted=!vid.muted;label();if(!loaded)load(at);else play();};
vid.onclick=()=>vid.paused?play():vid.pause();
$('full').onclick=()=>{const f=vid.requestFullscreen||vid.webkitEnterFullscreen;if(f)Promise.resolve(f.call(vid)).catch(()=>{});};
let x0=null;vid.addEventListener('touchstart',e=>x0=e.touches[0].clientX,{passive:true});
vid.addEventListener('touchend',e=>{if(x0===null)return;const d=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(d)>60)load(at+(d<0?1:-1));},{passive:true});
new IntersectionObserver(es=>{seen=es[0].intersectionRatio>=.35;document.body.classList.toggle('watching',seen);
  if(seen){loaded?play():load(at);}else vid.pause();duck();},{threshold:[0,.35,.7]}).observe($('edits').querySelector('.screen'));
document.addEventListener('visibilitychange',()=>document.hidden?vid.pause():play());
if(COUNT&&VIDEOS[0].poster)vid.poster=safe(VIDEOS[0].poster);
mark();

try{ start(); }catch(e){ console.warn(e); $('stage').style.background='radial-gradient(circle at 60% 35%,#135e57,#04100f 60%)'; }

function start(){
const T=THREE, calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const renderer=new T.WebGLRenderer({canvas:$('stage'),antialias:false,powerPreference:'high-performance'});
const scene=new T.Scene(), cam=new T.PerspectiveCamera(48,1,.1,120);
const GAP=18, uni={t:{value:0},s:{value:0},mouse:{value:new T.Vector3(99,99,0)},px:{value:1},hit:{value:new T.Vector3()},age:{value:9}};

/* ---- particles: one cloud that reshapes per chapter ---- */
const N=innerWidth<700?14000:32000;
const shapes=[[],[],[],[],[]].map(()=>new Float32Array(N*3)), seed=new Float32Array(N);
const R=()=>Math.random(), G=()=>(R()+R()+R()-1.5);
for(let i=0;i<N;i++){
  seed[i]=R(); const a=R()*6.283, u=R()*2-1, q=Math.sqrt(1-u*u), k=i*3;
  const set=(n,x,y,z)=>{shapes[n][k]=x;shapes[n][k+1]=y;shapes[n][k+2]=z;};
  const r=R()<.6?3.1+G()*.25:3+R()*9;                                   // halo
  set(0,Math.cos(a)*q*r,u*r*.75,Math.sin(a)*q*r*.7);
  const arm=(i%3)*2.094, d=Math.pow(R(),.6)*9;                          // spiral galaxy
  set(1,Math.cos(arm+d*.6)*d+G()*.7,G()*.5+Math.sin(d)*.35,Math.sin(arm+d*.6)*d*.6+G()*.7);
  const h=R()*16-8, w=h*.9+(i%2)*3.1416;                                // double helix
  set(2,Math.cos(w)*1.5+G()*.35,h,Math.sin(w)*1.5+G()*.35-1);
  const ring=2.4+(i%4)*1.1;                                             // floor rings
  set(3,Math.cos(a)*ring+G()*.12,-3+G()*.1,Math.sin(a)*ring+G()*.12);
  const t=a, sx=16*Math.pow(Math.sin(t),3), sy=13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t);
  const lem=t, den=1+Math.sin(lem)**2;                                  // infinity loop
  set(4,5*Math.cos(lem)/den+G()*.3,3.4*Math.sin(lem)*Math.cos(lem)/den+1.2+G()*.3,G()*.6);
}
const pg=new T.BufferGeometry();
pg.setAttribute('position',new T.BufferAttribute(shapes[0],3));
for(let n=1;n<5;n++)pg.setAttribute('p'+n,new T.BufferAttribute(shapes[n],3));
pg.setAttribute('seed',new T.BufferAttribute(seed,1));
const dust=new T.Points(pg,new T.ShaderMaterial({uniforms:uni,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`attribute vec3 p1,p2,p3,p4;attribute float seed;uniform float t,s,px;uniform vec3 mouse,hit;uniform float age;varying vec3 c;varying float al;
 void main(){
  float k=clamp(s+(seed-.5)*.35,0.,4.);
  vec3 p=mix(position,p1,smoothstep(0.,1.,k));
  p=mix(p,p2,smoothstep(1.,2.,k));p=mix(p,p3,smoothstep(2.,3.,k));p=mix(p,p4,smoothstep(3.,4.,k));
  p+=.18*vec3(sin(t*.7+seed*40.+p.y),cos(t*.5+seed*71.+p.x),sin(t*.6+seed*23.));
  p.y-=s*${GAP}.;
  vec2 d=p.xy-mouse.xy;float f=exp(-dot(d,d)*.7);p.xy+=normalize(d+.001)*f*1.3;
  vec2 h=p.xy-hit.xy;float hl=length(h),wave=exp(-pow(hl-age*9.,2.)*1.5)*exp(-age*1.6);p.xy+=h/(hl+.001)*wave*1.8;
  vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
  gl_PointSize=(1.2+pow(seed,8.)*7.)*px*(11./-mv.z);
  c=mix(vec3(.25,.88,.77),vec3(1.,.7,.33),smoothstep(.45,.55,fract(seed*7.31)));
  c=mix(c,vec3(1.,.37,.49),smoothstep(.86,.88,fract(seed*3.77)))+f*.6+wave*1.2;
  al=.35+.5*fract(seed*13.+t*.12);}`,
 fragmentShader:`varying vec3 c;varying float al;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c,al*smoothstep(.5,.05,d));}`}));
dust.frustumCulled=false;scene.add(dust);

/* ---- iridescent glass material ---- */
const glass=(tint,op)=>new T.ShaderMaterial({uniforms:{t:uni.t,tint:{value:new T.Color(tint)},op:{value:op}},
 transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:`varying vec3 n,v,w;void main(){vec4 wp=modelMatrix*vec4(position,1.);w=wp.xyz;n=normalize(mat3(modelMatrix)*normal);v=normalize(cameraPosition-wp.xyz);gl_Position=projectionMatrix*viewMatrix*wp;}`,
 fragmentShader:`uniform float t,op;uniform vec3 tint;varying vec3 n,v,w;void main(){
  vec3 N=normalize(n);if(dot(N,v)<0.)N=-N;float f=pow(1.-max(dot(N,v),0.),2.);vec3 r=reflect(-v,N);
  vec3 iri=.5+.5*cos(6.283*(f*.9+r.y*.35+t*.04+vec3(0.,.33,.67)));
  float strip=pow(max(0.,sin(r.x*5.+r.y*3.+t*.3)),18.)+pow(max(dot(r,normalize(vec3(.4,.8,.5))),0.),30.)*2.;
  vec3 c=tint*.18+iri*f*1.2+vec3(strip)*.8;
  gl_FragColor=vec4(c,clamp(op+f*.8+strip,0.,1.));}`});

/* hero: knot around a crystal */
const hero=new T.Group();
const knot=new T.Mesh(new T.TorusKnotGeometry(1.45,.28,220,32,2,3),glass('#3fe0c5',.28));
const core=new T.Mesh(new T.IcosahedronGeometry(.55,0),glass('#ffb454',.6));
hero.add(knot,core);scene.add(hero);

/* about: drifting lenses */
const lenses=new T.Group();lenses.position.y=-GAP;
for(let i=0;i<9;i++){const m=new T.Mesh(new T.TorusGeometry(.35+(i%3)*.28,.09,20,64),glass(i%2?'#ff5f7e':'#3fe0c5',.3));
  const a=i*2.4;m.position.set(Math.cos(a)*(2+i*.45),Math.sin(a)*2.2+.8,Math.sin(a*1.7)*2);lenses.add(m);}
scene.add(lenses);

/* work: cards use the uploaded image, or generated art when there is none */
const PALETTE=[['#0e6f77','#3fe0c5'],['#3b1d52','#ff5f7e'],['#7a3d10','#ffb454'],['#142a6b','#7ab8ff'],['#1d4a22','#b6f06a']];
function art(p,i,img){const c=document.createElement('canvas');c.width=768;c.height=480;const g=c.getContext('2d'),col=PALETTE[i%5];
  const bg=g.createLinearGradient(0,0,768,480);bg.addColorStop(0,col[0]);bg.addColorStop(1,'#04100f');g.fillStyle=bg;g.fillRect(0,0,768,480);
  if(img){const k=Math.max(768/img.width,480/img.height);g.drawImage(img,(768-img.width*k)/2,(480-img.height*k)/2,img.width*k,img.height*k);
    const sh=g.createLinearGradient(0,300,0,480);sh.addColorStop(0,'transparent');sh.addColorStop(1,'rgba(4,16,15,.85)');g.fillStyle=sh;g.fillRect(0,300,768,180);}
  else{g.strokeStyle=col[1];g.lineWidth=3;for(let k=0;k<34;k++){g.globalAlpha=.3+k/48;g.beginPath();g.ellipse(520,210,12+k*13,5+k*6,i*.5,0,7);g.stroke();}}
  g.globalAlpha=1;g.fillStyle='#e9fbf4';g.shadowColor='#04100f';g.shadowBlur=18;
  g.font="600 58px Unbounded, 'Trebuchet MS', sans-serif";g.fillText(p.title||'',44,420,690);
  const tx=new T.CanvasTexture(c);tx.anisotropy=4;return tx;}
const cardMat=map=>new T.ShaderMaterial({uniforms:{t:uni.t,map:{value:map},focus:{value:0}},transparent:true,side:T.DoubleSide,
 vertexShader:`uniform float t,focus;varying vec2 u;void main(){u=uv;vec3 p=position;p.z+=sin(p.x*2.+t)*.06-p.x*p.x*.05;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
 fragmentShader:`uniform sampler2D map;uniform float t,focus;varying vec2 u;void main(){
  vec2 q=abs(u-.5)*vec2(1.6,1.)-(vec2(.8,.5)-.06);float d=length(max(q,0.))-.06;if(d>0.)discard;
  float sh=(1.-focus)*.012+.002;vec2 uu=gl_FrontFacing?u:vec2(1.-u.x,u.y);
  vec3 c=vec3(texture2D(map,uu+vec2(sh,0.)).r,texture2D(map,uu).g,texture2D(map,uu-vec2(sh,0.)).b);
  float rim=smoothstep(-.012,0.,d);c+=rim*(.5+.5*cos(6.283*(u.x+u.y*.5+t*.08+vec3(0.,.33,.67))));
  c+=.12*smoothstep(.06,0.,abs(u.x+u.y*.4-fract(t*.12)*2.2+.3));
  gl_FragColor=vec4(c*(.85+.55*focus),.86+.14*focus);}`});
const cards=[], cardGeo=new T.PlaneGeometry(3.6,2.25,32,8);
PROJECTS.forEach((p,i)=>{const m=new T.Mesh(cardGeo,cardMat(art(p,i)));cards.push(m);scene.add(m);
  let img=null;const redraw=()=>{m.material.uniforms.map.value=art(p,i,img);};
  if(p.image){const x=new Image();x.onload=()=>{img=x;redraw();};x.src=safe(p.image);}
  document.fonts&&document.fonts.load('600 58px Unbounded').then(redraw).catch(()=>{});});

/* lab: suspended light machine */
const lab=new T.Group();lab.position.y=-3*GAP;
const orb=new T.Mesh(new T.IcosahedronGeometry(1,3),glass('#ff5f7e',.5));
const wire=new T.LineSegments(new T.WireframeGeometry(new T.IcosahedronGeometry(1.35,1)),new T.LineBasicMaterial({color:0xffb454,transparent:true,opacity:.45}));
lab.add(orb,wire);
const rings=[2,2.5,3].map((r,i)=>{const m=new T.Mesh(new T.TorusGeometry(r,.06+i*.01,16,120),glass(['#3fe0c5','#ffb454','#7ab8ff'][i],.45));lab.add(m);return m;});
for(let i=0;i<14;i++){const a=i/14*6.283;const curve=new T.QuadraticBezierCurve3(new T.Vector3(Math.cos(a)*1.3,.4,Math.sin(a)*1.3),new T.Vector3(Math.cos(a)*4.2,1,Math.sin(a)*4.2),new T.Vector3(Math.cos(a)*3.2,-3,Math.sin(a)*3.2));
  lab.add(new T.Line(new T.BufferGeometry().setFromPoints(curve.getPoints(30)),new T.LineBasicMaterial({color:i%2?0x3fe0c5:0x7ab8ff,transparent:true,opacity:.55})));}
scene.add(lab);

/* contact */
const end=new T.Mesh(new T.OctahedronGeometry(.8,0),glass('#ffb454',.45));end.position.y=-4*GAP+1.2;scene.add(end);

/* ---- bloom + colour fringe ---- */
const rtA=new T.WebGLRenderTarget(1,1,{samples:4}),rtB=new T.WebGLRenderTarget(1,1),rtC=new T.WebGLRenderTarget(1,1);
const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2)),post=new T.Scene();post.add(quad);
const vs=`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const blur=new T.ShaderMaterial({uniforms:{map:{value:null},dir:{value:new T.Vector2()},cut:{value:0}},vertexShader:vs,
 fragmentShader:`uniform sampler2D map;uniform vec2 dir;uniform float cut;varying vec2 u;void main(){vec3 s=vec3(0.);float W=0.;
  for(int i=-6;i<=6;i++){float w=exp(-float(i*i)/14.);s+=max(texture2D(map,u+dir*float(i)).rgb-cut,0.)*w;W+=w;}gl_FragColor=vec4(s/W,1.);}`});
const comp=new T.ShaderMaterial({uniforms:{a:{value:rtA.texture},b:{value:rtC.texture},t:uni.t,speed:{value:0}},vertexShader:vs,
 fragmentShader:`uniform sampler2D a,b;uniform float t,speed;varying vec2 u;void main(){
  vec2 d=u-.5;vec2 o=d*(.004+speed*.03)*dot(d,d)*4.;
  vec3 c=vec3(texture2D(a,u+o).r,texture2D(a,u).g,texture2D(a,u-o).b)+texture2D(b,u).rgb*1.5;
  vec3 bg=mix(vec3(.016,.063,.059),vec3(.03,.13,.12),max(0.,1.-length(d-vec2(.15,.12))*1.6));
  c=bg+c*(1.-bg);c*=1.-dot(d,d)*.5;
  c+=(fract(sin(dot(u*vec2(912.3,471.7)+fract(t),vec2(12.9898,78.233)))*43758.5453)-.5)*.035;
  gl_FragColor=vec4(c,1.);}`});
renderer.setClearColor(0x000000,1);
function pass(m,target){quad.material=m;renderer.setRenderTarget(target);renderer.render(post,ortho);}

let W=0,H=0,narrow=false;
function resize(){W=innerWidth;H=innerHeight;narrow=W/H<.85;const dpr=Math.min(devicePixelRatio||1,1.6);
  renderer.setPixelRatio(dpr);renderer.setSize(W,H,false);uni.px.value=dpr*Math.max(.7,H/900);
  cam.aspect=W/H;cam.updateProjectionMatrix();rtA.setSize(W*dpr,H*dpr);rtB.setSize(W/3,H/3);rtC.setSize(W/3,H/3);}
addEventListener('resize',resize);resize();

const ptr=new T.Vector2(), tgt=new T.Vector2();let moved=false;
addEventListener('pointermove',e=>{tgt.set(e.clientX/W*2-1,1-e.clientY/H*2);moved=true;},{passive:true});

let pop=0;
addEventListener('pointerdown',e=>{const d=narrow?15:11,h=Math.tan(cam.fov*Math.PI/360)*d,x=e.clientX/W*2-1,y=1-e.clientY/H*2;
  uni.hit.value.set(x*h*cam.aspect,-s*GAP+y*h,0);uni.age.value=0;pop=calm?0:1;},{passive:true});
let s=station().s,w=station().work,last=performance.now();
function frame(now){
  const r=$('edits').getBoundingClientRect();
  if(r.height&&r.top<=0&&r.bottom>=H){last=now;s=station().s;requestAnimationFrame(frame);return;}
  const dt=Math.min(.05,(now-last)/1000);last=now;const t=uni.t.value+=dt*(calm?.15:1);
  const st=station(),k=calm?1:1-Math.exp(-dt*5);const prev=s;s+=(st.s-s)*k;w+=(st.work-w)*k;uni.s.value=s;
  ptr.lerp(tgt,.06);uni.age.value+=dt;pop*=Math.exp(-dt*4);core.scale.setScalar(1+pop*.7);orb.scale.setScalar(1+pop*.35);end.scale.setScalar(1+pop*.5);
  const dist=narrow?15:11, y=-s*GAP;
  cam.position.set(ptr.x*.8+(calm?0:Math.sin(s*3.14159)*2.5),y+ptr.y*.5,dist);cam.lookAt(0,y,0);
  const hh=Math.tan(cam.fov*Math.PI/360)*dist;
  if(moved&&!calm)uni.mouse.value.set(ptr.x*hh*cam.aspect,y+ptr.y*hh,0);
  const side=narrow?0:2.6;
  hero.position.set(side,narrow?1.6:.5,0);hero.scale.setScalar(narrow?.8:1);
  knot.rotation.set(t*.17,t*.23,s*2);core.rotation.set(-t*.4,t*.3,0);
  lenses.children.forEach((m,i)=>m.rotation.set(t*.2+i,t*.3+i*2,0));lenses.rotation.z=(s-1)*.5;
  const f=w*Math.max(0,PROJECTS.length-1);
  cards.forEach((m,i)=>{const o=i-f,a=o*.95,r=narrow?3.4:4.6;
    m.position.set(Math.sin(a)*r,-2*GAP+(narrow?1.6:.7)-o*1.15,Math.cos(a)*r-r+1.6);m.rotation.y=a*.75;
    m.scale.setScalar(narrow?.95:1.15);m.material.uniforms.focus.value=Math.max(0,1-Math.abs(o));
    m.visible=Math.abs(s-2)<1.1;});
  lab.position.x=side;lab.position.y=-3*GAP+(narrow?2:.6);lab.scale.setScalar(narrow?.7:.95);
  orb.rotation.y=t*.4;wire.rotation.set(t*.2,-t*.3,0);
  rings.forEach((m,i)=>m.rotation.set(1.57+Math.sin(t*.5+i*2)*.5,Math.cos(t*.4+i)*.5,0));lab.rotation.y=t*.12;
  end.rotation.y=t*.5;end.position.x=0;end.position.y=-4*GAP+(narrow?2.6:2);

  renderer.setRenderTarget(rtA);renderer.render(scene,cam);
  blur.uniforms.map.value=rtA.texture;blur.uniforms.cut.value=.28;blur.uniforms.dir.value.set(1.6/rtB.width,0);pass(blur,rtB);
  blur.uniforms.map.value=rtB.texture;blur.uniforms.cut.value=0;blur.uniforms.dir.value.set(0,1.6/rtC.height);pass(blur,rtC);
  comp.uniforms.speed.value=calm?0:Math.min(1,Math.abs(s-prev)*6);pass(comp,null);
  requestAnimationFrame(frame);
}
show(Math.round(w*(PROJECTS.length-1)));
requestAnimationFrame(frame);
}

}
getContent().then(run);
