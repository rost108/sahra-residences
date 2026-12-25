(() => { 'use strict';
const {T, num:N, lang:LANG, page} = window.SAHRA_I18N, EN = LANG === 'en', M2 = EN ? 'm²' : 'м²'; page();
/* three.js is only needed for the 3D view: it loads on demand, so the tower, floors and plans never depend on it */
let THREE, OrbitControls, RoomEnvironment, RoundedBoxGeometry, EffectComposer, RenderPass, GTAOPass, OutputPass, _lib3d = null;
const LIB3D = ['three', ...['controls/OrbitControls', 'environments/RoomEnvironment', 'geometries/RoundedBoxGeometry', 'postprocessing/EffectComposer', 'postprocessing/RenderPass', 'postprocessing/GTAOPass', 'postprocessing/OutputPass'].map(f => `three/addons/${f}.js`)];
/* a failed import() is remembered until the page is reloaded, so the files (and what they import) are fetched first:
   while the network is down import() is never called, and the next try starts clean */
async function fetch3D(signal){
  const map = JSON.parse(document.querySelector('script[type=importmap]').textContent).imports, seen = new Set();
  const get = async url => { if(seen.has(url)) return; seen.add(url);
    const r = await fetch(url, {signal}); if(!r.ok) throw new Error(`${r.status} ${url}`);
    await Promise.all([...(await r.text()).matchAll(/from\s*['"](\.[^'"]+)['"]/g)].map(m => get(new URL(m[1], url).href))); };
  await Promise.all(LIB3D.map(m => get(map[m] || m.replace('three/addons/', map['three/addons/']))));
}
/* opened as a file, the browser does not give local pictures to WebGL: take the same textures from a script instead */
const fileTextures = () => location.protocol !== 'file:' || window.SAHRA_TEX ? null : new Promise(ok => { const s = document.createElement('script'); s.src = 'offline/tex.js'; s.onload = s.onerror = ok; document.head.append(s); });
const load3D = () => _lib3d ??= (async () => {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(new Error('3D library timed out')), 15000);
  try{ await Promise.all([fetch3D(stop.signal), fileTextures()]); } finally { clearTimeout(t); }
  const [three, ...m] = await Promise.all(LIB3D.map(f => import(f)));
  THREE = three; ({OrbitControls, RoomEnvironment, RoundedBoxGeometry, EffectComposer, RenderPass, GTAOPass, OutputPass} = Object.assign({}, ...m));
})().catch(e => { _lib3d = null; throw e; });

const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const NS = 'http://www.w3.org/2000/svg';
const STATUS = {a:['Available','var(--av)'], r:['Reserved','var(--rs)'], s:['Sold','var(--sd)']};
const G = () => window.gsap;
/* ---------------- apartment layouts (metres; facade y=0, corridor y=8) ---------------- */
function studio(){const W=5;return{W,rooms:[['Living & sleeping',0,0,5,5.2,'wood',2.95,3.5],['Bath',0,5.2,2.2,2.8,'tile',1.5,6.5],['Kitchen',2.2,5.2,2.8,2.8,'wood',3.25,6.3]],
 walls:[[0,5.2,2.2,5.2],[2.2,5.2,2.2,8]],doors:[[2.2,6.1,.75,'v',-1],[3.2,8,.9,'h',-1]],windows:[[.5,4.5]],
 items:[['bed',.14,.85,2,1.6,'w'],['ns',.14,.32,.45,.45],['ns',.14,2.53,.45,.45],['ward',.14,4.57,2,.55,'s'],['rug',2.4,.7,1.6,2.2],['sofa',4.02,.8,.85,2,'e'],['ctable',3.05,1.3,.55,1],['plant',4.42,.2,.4,.4],['rtable',3.6,3.85,.75,.75,'n',2],['counter',4.27,5.3,.6,2.55,'e'],['shower',.13,5.28,.9,.9],['basin',.13,6.45,.45,.6,'w'],['wc',1.3,7.27,.4,.6,'s'],['washer',.13,7.27,.6,.6,'s']]}}
function oneBed(){const W=6;return{W,rooms:[['Bedroom',0,0,3,5.4,'wood',1.6,3.95],['Living & kitchen',3,0,3,8,'wood',4.35,4.35],['Bath',0,5.4,2,2.6,'tile',1.42,5.95],['Hall',2,5.4,1,2.6,'hall',2.5,5.9]],
 walls:[[3,0,3,5.4],[0,5.4,3,5.4],[2,5.4,2,8]],doors:[[2.1,5.4,.8,'h',-1],[2,6.3,.7,'v',-1],[2.05,8,.9,'h',-1]],windows:[[.4,2.6],[3.4,5.6]],
 items:[['bed',.14,1.2,2,1.6,'w'],['ns',.14,.68,.45,.45],['ns',.14,2.87,.45,.45],['ward',.14,4.77,1.86,.55,'s'],['rug',3.75,.9,1.5,2.4],['sofa',3.08,1,.85,2.1,'w'],['ctable',4.25,1.5,.55,1.1],['tv',5.5,1.2,.35,1.7,'e'],['plant',5.42,.25,.4,.4],['counter',5.27,4.97,.6,2.9,'e'],['rtable',3.75,5.4,.85,.85,'n',2],['shower',.13,5.48,.9,.9],['basin',.13,6.55,.45,.55,'w'],['washer',.13,7.27,.6,.6,'s'],['wc',1.45,7.27,.4,.6,'s']]}}
function twoBed(W){const L=W<10?3:3.2,R=W-2.8,m=(L+R)/2;return{W,rooms:[['Bedroom 1',0,0,L,5,'wood',L/2+.1,3.75],['Living, dining & kitchen',L,0,R-L,8,'wood',m+.05,4.1],['Bath',0,5,L,3,'tile',1.75,6.45],['Bedroom 2',R,0,2.8,5,'wood',R+1.5,3.75],['Shower & laundry',R,5,2.8,3,'tile',R+1.2,6.55]],
 walls:[[L,0,L,8],[R,0,R,8],[0,5,L,5],[R,5,W,5]],doors:[[L,3.5,.8,'v',-1],[L,6.65,.7,'v',-1],[R,3.5,.8,'v',1],[R,5.1,.7,'v',1],[L+.75,8,.9,'h',-1]],windows:[[.4,L-.4],[L+.4,R-.4],[R+.4,W-.4]],
 items:[['bed',.14,1.2,2,1.6,'w'],['ns',.14,.68,.45,.45],['ns',.14,2.87,.45,.45],['ward',.14,4.37,2,.55,'s'],
  ['tub',.14,5.08,1.7,.75],['vanity',.13,6.02,.5,1.15,'w'],['wc',1.2,7.27,.4,.6,'s'],
  ['rug',L+.75,.75,1.6,2.4],['sofa',L+.08,.9,.85,2.1,'w'],['ctable',L+1.25,1.45,.55,1],['tv',R-.43,1.1,.35,1.7,'e'],['plant',R-.48,.25,.4,.4],
  ['table',L+.45,4.95,1.1,.85,'n',4],['counter',R-.67,5.95,.6,1.92,'e'],
  ['bed',W-2.14,1.2,2,1.4,'e'],['ns',W-.59,.68,.45,.45],['ns',W-.59,2.67,.45,.45],['ward',W-1.95,4.37,1.8,.55,'s'],
  ['basin',W-.58,5.2,.45,.6,'e'],['wc',W-.73,6.12,.6,.4,'e'],['shower',W-1.03,6.97,.9,.9],['washer',R+.1,7.27,.6,.6,'s']]}}
function threeBed(){const W=15;return{W,rooms:[['Main bedroom',0,0,4.2,5,'wood',2.75,3.95],['En-suite',0,5,4.2,3,'tile',1.95,6.4],['Living, dining & kitchen',4.2,0,5.6,8,'wood',6.3,4.65],['Bedroom 2',9.8,0,2.6,5,'wood',11.3,3.75],['Bedroom 3',12.4,0,2.6,5,'wood',13.55,3.75],['Hall',9.8,5,5.2,1.2,'hall',12.3,5.6],['Bath',9.8,6.2,2.6,1.8,'tile',10.95,6.85],['Storage',12.4,6.2,2.6,1.8,'tile',14.2,6.75]],
 walls:[[4.2,0,4.2,8],[0,5,4.2,5],[9.8,0,9.8,5],[9.8,6.2,9.8,8],[12.4,0,12.4,5],[9.8,5,15,5],[9.8,6.2,15,6.2],[12.4,6.2,12.4,8]],
 doors:[[4.2,3.5,.8,'v',-1],[2.8,5,.8,'h',1],[10.6,5,.8,'h',-1],[13.2,5,.8,'h',-1],[10.2,6.2,.7,'h',1],[13,6.2,.7,'h',1],[4.4,8,.9,'h',-1]],
 windows:[[.5,3.7],[4.8,9.2],[10.2,12],[12.8,14.6]],
 items:[['bed',.14,1.1,2,1.8,'w'],['ns',.14,.55,.45,.5],['ns',.14,2.95,.45,.5],['ward',.14,4.37,2.6,.55,'s'],['arm',3.2,.4,.75,.75,'n'],
  ['vanity',.13,5.2,.55,1.4,'w'],['tub',.14,7.12,1.8,.75,'s'],['wc',2.3,7.27,.4,.6,'s'],['shower',3.23,6.97,.9,.9],
  ['ward',4.28,5.1,.55,1.6,'w'],
  ['rug',5.2,.9,2.4,2],['sofa',5.1,3.05,2.6,.85,'s'],['ctable',5.85,1.75,1.1,.6],['arm',4.45,.3,.7,.7,'w'],['table',8,2.6,1.6,.95,'n',6],['plant',9.2,.25,.4,.4],['island',6.6,5.5,2.2,.75],['counter',6,7.27,3.7,.6,'s'],
  ['bed',9.87,1,1.2,2,'s'],['ward',9.87,3.03,1.2,.55,'n'],['desk',11.79,1.2,.55,1.2,'e'],
  ['bed',13.67,1,1.2,2,'s'],['ward',13.67,3.03,1.2,.55,'n'],['desk',12.47,1.2,.55,1.2,'w'],
  ['shower',11.42,6.28,.9,.9],['basin',9.95,7.42,.55,.45,'s'],['wc',10.75,7.27,.4,.6,'s'],['shelf',12.5,7.47,1.5,.4,'s'],['washer',14.25,7.27,.6,.6,'s']]}}
const LAYOUT = {L5:studio(), L6:oneBed(), L9:twoBed(9), L10:twoBed(10), L15:threeBed()};
for (const L of Object.values(LAYOUT)) L.items.push(['rtable',.7,-1.15,.6,.6,'n',2],['plant',L.W-.6,-1.15,.4,.4]);

/* units on a typical floor: footprint 36 x 18 m, core x 15-21, corridor y 8-10 */
const TEMPLATE = [
 {k:'01',side:'N',x:0, W:9, type:'2 bed',lay:'L9', mir:false,net:68},
 {k:'02',side:'N',x:9, W:6, type:'1 bed',lay:'L6', mir:false,net:45},
 {k:'03',side:'N',x:21,W:6, type:'1 bed',lay:'L6', mir:true, net:45},
 {k:'04',side:'N',x:27,W:9, type:'2 bed',lay:'L9', mir:true, net:68},
 {k:'05',side:'S',x:0, W:15,type:'3 bed',lay:'L15',mir:false,net:112},
 {k:'06',side:'S',x:21,W:5, type:'Studio',lay:'L5',mir:false,net:38},
 {k:'07',side:'S',x:26,W:10,type:'2 bed',lay:'L10',mir:true, net:76}];
const FLOORS = Array.from({length:22},(_,i)=>i+3);           // residential floors 3-24
const rng = s => () => (s = (s*16807) % 2147483647) / 2147483647;
const DATA = {}, LIVE = window.SAHRA_LIVE;   // LIVE is written into the page by the server (statuses, prices, sending); without it the page is a concept on its own data
const r = rng(6756); r(); r(); r();   // one sequence for the whole tower: a seed per floor made columns repeat (.01 sold on every floor)
for (const f of FLOORS){
  DATA[f] = TEMPLATE.map(t=>{ const x=r(), sold = .18 + f*.012; return {...t, id:`${f}.${t.k}`, floor:f, st: LIVE?.units[`${f}.${t.k}`] ?? (x<sold?'s':x<sold+.16?'r':'a'), view: t.side==='S'?'Lagoon & park':'City', balc:+(t.W*1.5).toFixed(1)}; }); }
let filter = window.SAHRA_I18N.state.filter;
const LANGLINK = '<a class="lang" hidden><span></span></a>';
const match = u => filter==='all' || u.type===filter;
const avail = f => DATA[f].filter(u=>u.st==='a'&&match(u));

/* ---------------- 2D drawing ---------------- */
const el = (n,a={},p) => { const e=document.createElementNS(NS,n); for(const k in a) e.setAttribute(k,a[k]); p&&p.appendChild(e); return e; };
const ROT = {n:0,e:90,s:180,w:-90};
const canon = (o,w,h) => (o==='e'||o==='w') ? [h,w] : [w,h];
function draw2D(g,it){
  const [t,x,y,w,h,o='n',opt] = it, [cw,cl] = canon(o,w,h), cx=x+w/2, cy=y+h/2;
  const G = el('g',{transform:`translate(${cx} ${cy}) rotate(${ROT[o]||0})`},g);
  const S = {fill:'#fff',stroke:'#7d7871','stroke-width':.025};
  const R = (x0,y0,ww,hh,a={}) => el('rect',{x:x0,y:y0,width:ww,height:hh,rx:a.rx??.04,...S,...a},G);
  const X0=-cw/2, Y0=-cl/2;
  switch(t){
    case 'bed': { R(X0,Y0,cw,cl); const n=cw>=1.3?2:1, pw=cw/n-.16; for(let i=0;i<n;i++) R(X0+.08+i*(cw/n),Y0+.1,pw,.38,{rx:.08});
      R(X0+.04,Y0+cl*.42,cw-.08,cl*.56,{fill:'#e7e2d6'}); el('line',{x1:X0+.04,y1:Y0+cl*.52,x2:-X0-.04,y2:Y0+cl*.52,stroke:'#7d7871','stroke-width':.02},G); break; }
    case 'sofa': case 'arm': R(X0,Y0,cw,cl,{rx:.08,fill:'#ece6da'}); R(X0+.16,Y0+.2,cw-.32,cl-.24,{rx:.06}); break;
    case 'ctable': R(X0,Y0,cw,cl,{rx:.06,fill:'#efe9df'}); break;
    case 'rug': R(X0,Y0,cw,cl,{fill:'#efe7da',stroke:'#c9bfae','stroke-dasharray':'.08 .06',rx:0}); break;
    case 'ns': R(X0,Y0,cw,cl); el('circle',{cx:0,cy:0,r:.1,...S},G); break;
    case 'ward': R(X0,Y0,cw,cl,{rx:.02}); el('line',{x1:X0+.05,y1:0,x2:-X0-.05,y2:0,stroke:'#7d7871','stroke-width':.02,'stroke-dasharray':'.12 .06'},G); break;
    case 'tv': R(X0,Y0,cw,cl,{fill:'#d9d3c8'}); R(X0+.15,Y0+.02,cw-.3,.06,{fill:'#3a3835',rx:0}); break;
    case 'desk': R(X0,Y0,cw,cl); R(-.22,Y0+cl+.08,.44,.42,{rx:.08}); break;
    case 'counter': case 'island': R(X0,Y0,cw,cl,{rx:.02,fill:'#f2f0ec'}); if(t==='counter'){ R(X0+cw*.18,Y0+.1,.5,.38,{rx:.08}); for(const [dx,dy] of [[.12,.12],[.38,.12],[.12,.36],[.38,.36]]) el('circle',{cx:X0+cw*.62+dx,cy:Y0+.02+dy,r:.08,...S},G);} break;
    case 'tub': R(X0,Y0,cw,cl,{rx:.08}); R(X0+.08,Y0+.08,cw-.16,cl-.16,{rx:.25,fill:'#eef3f4'}); break;
    case 'shower': R(X0,Y0,cw,cl,{rx:.02,fill:'#eef3f4'}); el('path',{d:`M${X0} ${Y0}L${-X0} ${-Y0}M${-X0} ${Y0}L${X0} ${-Y0}`,stroke:'#9db0b4','stroke-width':.02},G); break;
    case 'wc': R(-.19,Y0,.38,.17,{rx:.03}); el('ellipse',{cx:0,cy:Y0+.17+.2,rx:.18,ry:.22,...S},G); break;
    case 'basin': R(X0,Y0,cw,cl,{rx:.04}); el('ellipse',{cx:0,cy:.04,rx:cw*.3,ry:cl*.28,...S,fill:'#eef3f4'},G); break;
    case 'vanity': R(X0,Y0,cw,cl,{rx:.04}); for(const dx of [-cw/4,cw/4]) el('ellipse',{cx:dx,cy:.04,rx:cw*.17,ry:cl*.28,...S,fill:'#eef3f4'},G); break;
    case 'plant': el('circle',{cx:0,cy:0,r:cw/2,fill:'#dfe6d6',stroke:'#8fa07f','stroke-width':.025},G); el('circle',{cx:0,cy:0,r:cw/5,fill:'#c9d6bb'},G); break;
    case 'washer': R(X0,Y0,cw,cl,{rx:.04}); el('circle',{cx:0,cy:0,r:cw*.3,...S},G); break;
    case 'shelf': R(X0,Y0,cw,cl,{rx:.01}); for(let i=1;i<4;i++) el('line',{x1:X0+i*cw/4,y1:Y0,x2:X0+i*cw/4,y2:-Y0,stroke:'#7d7871','stroke-width':.015},G); break;
    case 'table': { R(X0,Y0,cw,cl,{rx:.03,fill:'#efe9df'}); const n=opt||4, per=n/2; for(let i=0;i<per;i++){ const px=X0+cw*(i+.5)/per; R(px-.2,Y0-.47,.4,.4,{rx:.08}); R(px-.2,-Y0+.07,.4,.4,{rx:.08}); } break; }
    case 'rtable': { el('circle',{cx:0,cy:0,r:cw/2,...S,fill:'#efe9df'},G); const n=opt||2; for(let i=0;i<n;i++){ const a=i*2*Math.PI/n; el('rect',{x:Math.cos(a)*(cw/2+.25)-.2,y:Math.sin(a)*(cw/2+.25)-.2,width:.4,height:.4,rx:.08,...S},G);} break; }
  }
}
function drawLayout(g, L, {furn=true, labels=true, fills=true} = {}){
  const W=L.W, FILL={wood:'#f3ede3',tile:'#e9eeee',hall:'#f1eee8'};
  el('rect',{x:0,y:-1.5,width:W,height:1.5,fill:'#ebe7df',class:'fp'},g);
  el('line',{x1:0,y1:-1.5,x2:W,y2:-1.5,stroke:'#8c877f','stroke-width':.05},g);
  for(const r of L.rooms) el('rect',{x:r[1],y:r[2],width:r[3],height:r[4],fill:fills?FILL[r[5]]:'#fff',class:'fp'},g);
  if(furn){ const fg=el('g',{class:'furn'},g); for(const it of L.items) draw2D(fg,it); }
  const wl=el('g',{stroke:'#2b2a28','stroke-linecap':'square'},g);
  for(const [a,b,c,d] of L.walls) el('line',{x1:a,y1:b,x2:c,y2:d,'stroke-width':.12},wl);
  el('rect',{x:0,y:0,width:W,height:8,fill:'none','stroke-width':.24},wl);
  for(const [a,b] of L.windows){ el('line',{x1:a,y1:0,x2:b,y2:0,stroke:'#fff','stroke-width':.2},g); for(const dy of [-.08,0,.08]) el('line',{x1:a,y1:dy,x2:b,y2:dy,stroke:'#6f8f99','stroke-width':.025},g);
    const m=(a+b)/2; el('path',{d:`M${m} .17H${Math.min(b,m+1)}M${m+.12} .11L${m} .17L${m+.12} .23`,stroke:'#6f8f99','stroke-width':.035,fill:'none'},g); }
  for(const [x,y,len,ax,s] of L.doors){
    if(ax==='h'){ el('line',{x1:x,y1:y,x2:x+len,y2:y,stroke:fills?'#f3ede3':'#fff','stroke-width':y===8?.28:.16},g); el('path',{d:`M${x} ${y}L${x} ${y+s*len}M${x+len} ${y}A${len} ${len} 0 0 ${s>0?1:0} ${x} ${y+s*len}`,fill:'none',stroke:'#5d5a55','stroke-width':.025},g); }
    else { el('line',{x1:x,y1:y,x2:x,y2:y+len,stroke:fills?'#f3ede3':'#fff','stroke-width':.16},g); el('path',{d:`M${x} ${y}L${x+s*len} ${y}M${x} ${y+len}A${len} ${len} 0 0 ${s>0?0:1} ${x+s*len} ${y}`,fill:'none',stroke:'#5d5a55','stroke-width':.025},g); }
  }
  return g;
}
const flipped = u => u.side === 'S' ? !u.mir : !!u.mir;
/* draws a home facade-up with the same handedness as on the floor; returns x-mapper for labels */
function drawHome(svg, u, opt){ const L = LAYOUT[u.lay], f = flipped(u); drawLayout(el('g', f ? {transform:`translate(${L.W} 0) scale(-1 1)`} : {}, svg), L, opt); return x => f ? L.W - x : x; }
const unitTransform = u => { const W=u.W; if(u.side==='N') return u.mir?`translate(${u.x+W} 0) scale(-1 1)`:`translate(${u.x} 0)`; return u.mir?`translate(${u.x+W} 18) scale(-1 -1)`:`translate(${u.x} 18) scale(1 -1)`; };


const MAP = window.SAHRA_MAP;
const PHOTO = {L5:'type_06', L6:'type_02', L9:'type_01', L10:'type_07', L15:'great'};
let U = null, mode = '2d', furnished = true;
const state = {view:'tower', floor:null, unit:null};
const viewMsg = t => { const m=$('#exMsg'); m.textContent=t||''; m.hidden=!t; EX.view.classList.toggle('has-msg',!!t); EX.view.classList.remove('no3d'); };
function markMode(){ $$('#exView [data-mode]').forEach(x => x.setAttribute('aria-pressed', x.dataset.mode === mode)); }
/* the plan stays on screen while 3D loads, and comes back with a message if 3D cannot start */
async function show3D(u){
  const here=()=>state.unit===u&&mode==='3d'&&!EX.view.hidden, cv=$('#cvU');
  try{
    if(!THREE){ viewMsg(T('Loading the 3D view…')); drawPlan(u); await load3D(); if(!here()) return; viewMsg(''); }
    $('#svgUnit').style.display='none'; cv.style.display='block'; build3DUnit(u);
  }catch(e){ if(!here()) return; console.warn('3D view:', e); cv.style.display='none'; mode='2d'; markMode(); viewMsg(T('The 3D view could not load. Here is the floor plan instead.')); EX.view.classList.add('no3d'); drawPlan(u);
    $('#exView [data-mode="2d"]').focus({preventScroll:true}); }
}
function showUnitStage(){
  const u=state.unit; if(!u) return; viewMsg(''); const svg=$('#svgUnit'), cv=$('#cvU');
  svg.style.display=mode==='2d'?'block':'none'; cv.style.display=mode==='3d'?'block':'none';
  const ph=$('#exPhoto'); ph.hidden=mode!=='photo'; $('#furnBtn').hidden=mode==='photo';
  if(mode==='photo'){ const im=ph.querySelector('img'); im.src=`img/real/${PHOTO[u.lay]}.webp?r=3`; im.alt=T('{0} home, living room',T(u.type)); ph.querySelector('figcaption').textContent=T('{0} home · visualisation of this type',EN?u.type.replace(' bed','-bedroom'):T(u.type));
    const g=G(); if(g&&!RM) g.fromTo(im,{scale:1.12},{scale:1.02,duration:6,ease:'power2.out',overwrite:true}); return; }
  if(mode==='2d') drawPlan(u); else show3D(u);
}
function drawPlan(u){
    const L=LAYOUT[u.lay], svg=$('#svgUnit'); svg.style.display='block'; svg.innerHTML=''; const W=L.W; const m=innerWidth<900?.3:1.2, vb=[-m,-3.4,W+2*m,innerWidth<900?13.5:13.1]; svg.setAttribute('viewBox',vb.join(' ')); svg.setAttribute('aria-label',T('Furnished plan of apartment {0}',u.id));
    const mx=drawHome(svg,u,{furn:furnished});
    // font sizes are in metres: keep names >= 11.5 px and areas >= 11 px on screen whatever the plan is scaled to
    const px=1/Math.min(svg.clientWidth/vb[2],svg.clientHeight/vb[3]), minN=11.5*px, minA=11*px;
    const halo={stroke:'#f5f1e9','stroke-width':.09,'paint-order':'stroke','stroke-linejoin':'round'};
    const put=(str,x,y,fs,a={})=>{ const e=el('text',{x,y,'font-size':fs,'text-anchor':'middle',...halo,...a},svg); e.textContent=str; return e; };
    const areas=[];
    // №71: a name that is wider or taller than its room gets its short form, then gives way (the panel lists every room)
    const SHORT={'Main bedroom':'Main bed','Storage':'Store'}, brief=n=>SHORT[n]||n.replace('Bedroom','Bed').replace(/(,| &) .*/,'');
    for(const r of L.rooms) for(const name of new Set([T(r[0]),T(brief(r[0])),''])){ if(!name) break; const sm=r[3]*r[4]<9.5, inW=r[3]-.3, inH=r[4]-.3, fs=Math.max(minN,Math.min(sm?.21:.27,(r[3]-.25)/(name.length*.5))), fa=Math.max(minA,sm?.18:.22);
      const lines=[], els=[]; for(const w of name.split(' ')){ const t=lines.length?lines.at(-1)+' '+w:w; if(lines.length&&t.length*fs*.52<=inW) lines[lines.length-1]=t; else lines.push(w); }
      const lh=fs*1.08, rows=lines.length*lh, area=rows+fa*1.1<=inH, cx=mx(r[1]+r[3]/2);
      const y0=Math.max(r[2]+.15+fs*.8,Math.min((r[7]??r[2]+r[4]/2)-(lines.length-1)*lh/2,r[2]+r[4]-.15-(lines.length-1)*lh-(area?fa*1.2:0)));
      lines.forEach((t,i)=>els.push(put(t,0,y0+i*lh,fs,{'font-weight':innerWidth<900?400:500})));
      if(Math.max(...els.map(e=>e.getComputedTextLength()))>r[3]||rows>r[4]){ els.forEach(e=>e.remove()); continue; }
      if(area){ els.push(put(N((r[3]*r[4]).toFixed(1))+' '+M2,0,y0+rows-lh+fa*1.15,fa,{class:'mut'})); if(els.at(-1).getComputedTextLength()>r[3]-.1) els.pop().remove(); else areas.push([els.at(-1),r[3]*r[4]]); }   // №72
      const half=Math.max(...els.map(e=>e.getComputedTextLength()))/2, free=Math.max(0,r[3]/2-.1-half), lx=Math.max(cx-free,Math.min(cx+free,mx(r[6]??r[1]+r[3]/2)));
      els.forEach(e=>e.setAttribute('x',lx)); break; }
    // two areas side by side with no gap read as one number: the smaller room gives way (the list has all areas)
    const gap=6*px, boxes=areas.sort((a,b)=>b[1]-a[1]).map(([e])=>[e,e.getBBox()]), kept=[];
    for(const [e,b] of boxes) kept.some(k=>b.x<k.x+k.width+gap&&k.x<b.x+b.width+gap&&b.y<k.y+k.height&&k.y<b.y+b.height) ? e.remove() : kept.push(b);
    put(T('Balcony {0} m² · {1} · {2}',N(u.balc),T(u.view+' view'),T(u.side==='S'?'facing south':'facing north')),W/2,-1.75,Math.max(minA,.25),{class:'mut'});
    el('path',{d:`M0 8.9V9.2M${W} 8.9V9.2M0 9.05H${W}`,stroke:'#8c877f','stroke-width':.025,fill:'none'},svg);
    put(`${N(W.toFixed(1))} ${EN?'m':'м'}`,W/2,9.2+Math.max(minA,.26),Math.max(minA,.26),{class:'mut'});
}
// labels are fitted by their real width, so fit them again when the typeface arrives
document.fonts?.addEventListener?.('loadingdone',()=>{ if(state.unit&&mode==='2d'&&!EX.view.hidden) drawPlan(state.unit); });
function build3DUnit(u){
  const L=LAYOUT[u.lay], cv=$('#cvU');
  if(!U){ const r=new THREE.WebGLRenderer({canvas:cv,antialias:true}); r.setPixelRatio(Math.min(devicePixelRatio,2)); r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFSoftShadowMap;
    r.toneMapping=THREE.ACESFilmicToneMapping; r.toneMappingExposure=1.05; r.outputColorSpace=THREE.SRGBColorSpace;
    const sc=new THREE.Scene(); sc.background=bgGrad(); const pm=new THREE.PMREMGenerator(r); sc.environment=pm.fromScene(new RoomEnvironment(),.04).texture;
    sc.add(new THREE.HemisphereLight('#fff9f0','#b8ab98',.55));
    const s=new THREE.DirectionalLight('#ffe9cc',3.1); s.position.set(-7,13,-11); s.castShadow=true; s.shadow.mapSize.set(4096,4096);
    Object.assign(s.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:1,far:40}); s.shadow.bias=-.0003; s.shadow.normalBias=.015; sc.add(s); sc.add(s.target);
    const fill=new THREE.DirectionalLight('#dfe8f2',.35); fill.position.set(8,6,9); sc.add(fill);
    const ground=new THREE.Mesh(new THREE.PlaneGeometry(80,80),new THREE.ShadowMaterial({opacity:.16})); ground.rotation.x=-Math.PI/2; ground.position.y=-.34; ground.receiveShadow=true; sc.add(ground);
    const cam=new THREE.PerspectiveCamera(30,1,.1,200); const ctl=new OrbitControls(cam,cv); ctl.enableDamping=true; ctl.dampingFactor=.07; ctl.maxPolarAngle=Math.PI*.46; ctl.minDistance=4; ctl.maxDistance=40;
    ctl.autoRotate=!matchMedia('(prefers-reduced-motion: reduce)').matches; ctl.autoRotateSpeed=.35; ctl.addEventListener('start',()=>{ctl.autoRotate=false;});
    let comp=null; if(innerWidth>700){ comp=new EffectComposer(r,new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,samples:devicePixelRatio>1.5?0:4})); comp.addPass(new RenderPass(sc,cam)); const ao=new GTAOPass(sc,cam,cv.clientWidth||800,cv.clientHeight||600);
      ao.updateGtaoMaterial({radius:.35,distanceExponent:1.5,thickness:1,scale:1.15,samples:16}); ao.blendIntensity=.85; const ov=ao.overrideVisibility.bind(ao), rv=ao.restoreVisibility.bind(ao), bg=sc.background; ao.restoreVisibility=()=>{ rv(); sc.background=bg; }; ao.overrideVisibility=()=>{ ov(); sc.background=null; sc.traverse(o=>{ if(o.isMesh&&o.material.transparent) o.visible=false; }); }; comp.addPass(ao); comp.addPass(new OutputPass()); }
    U={r,sc,cam,ctl,comp,group:null,running:false,sun:s}; new ResizeObserver(()=>sizeU()).observe(cv); }
  if(U.group){ const shared=new Set(_TX?[...Object.values(_TX),...Object.values(_TX.fab)]:[]); U.sc.remove(U.group); U.group.traverse(o=>{o.geometry&&o.geometry.dispose(); if(o.material&&!shared.has(o.material)) o.material.dispose();}); }
  U.ctl.autoRotate=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G=new THREE.Group(); U.group=G; U.sc.add(G); const W=L.W, T=texLib();
  const mat={}; const M=(c,o={})=>mat[c+JSON.stringify(o)]??=new THREE.MeshStandardMaterial({color:c,roughness:.8,...o});
  const add=(geo,m,x,y,z,parent=G)=>{const o=new THREE.Mesh(geo,m); o.position.set(x,y,z); o.castShadow=true; o.receiveShadow=true; parent.add(o); return o;};
  const bx=(w,h,d,m,x,y,z,p)=>add(new THREE.BoxGeometry(w,h,d),m,x,y,z,p);
  const rb=(w,h,d,r,m,x,y,z,p)=>add(new RoundedBoxGeometry(w,h,d,3,Math.min(r,w/2-.001,h/2-.001,d/2-.001)),m,x,y,z,p);
  const uvs=(geo,sx,sy)=>{const a=geo.attributes.uv; for(let i=0;i<a.count;i++) a.setXY(i,a.getX(i)*sx,a.getY(i)*sy); return geo;};
  const plane=(w,d,m,x,y,z,k=1)=>{const g=uvs(new THREE.PlaneGeometry(w,d),w/k,d/k); const o=add(g,m,x,y,z); o.rotation.x=-Math.PI/2; o.castShadow=false; return o;};
  // slab + floors
  const conc=M('#d6d0c6',{roughness:.95}); bx(W+.3,.3,9.8,conc,W/2,-.18,3.4);
  const FM={wood:T.wood, tile:T.tile, hall:T.hall};
  for(const r of L.rooms) plane(r[3],r[4],FM[r[5]],r[1]+r[3]/2,.002,r[2]+r[4]/2,FM[r[5]].userData.k);
  plane(W,1.5,T.deck,W/2,.002,-.75,1.2);
  // balcony glass balustrade + rail
  const glass=new THREE.MeshPhysicalMaterial({color:'#e4eef0',transparent:true,opacity:.22,roughness:.04,metalness:0,envMapIntensity:1.4});
  const alu=M('#3b3d3f',{roughness:.35,metalness:.7});
  bx(W,1.0,.025,glass,W/2,.5,-1.47); bx(W,.04,.06,alu,W/2,1.02,-1.47);
  // walls with openings
  const H=1.32, cutTop=M('#45423e',{roughness:.9});
  const segs=[...L.walls.map(s=>[...s,.12]),[0,0,W,0,.25],[W,0,W,8,.25],[0,8,W,8,.25],[0,0,0,8,.25]];
  const openings=[...L.doors.map(d=>({ax:d[3],x:d[0],y:d[1],len:d[2],win:false})),...L.windows.map(w=>({ax:'h',x:w[0],y:0,len:w[1]-w[0],win:true}))];
  const wbx=(w,h,d,x,y,z)=>{const g=uvs(new THREE.BoxGeometry(w,h,d),Math.max(w,d)/1.5,h/1.5); return add(g,T.wall,x,y,z);};
  for(const [x1,y1,x2,y2,t] of segs){ const hor=y1===y2, a=hor?Math.min(x1,x2):Math.min(y1,y2), b=hor?Math.max(x1,x2):Math.max(y1,y2);
    const ops=openings.filter(o=>hor?(o.ax==='h'&&Math.abs(o.y-y1)<.01&&o.x>=a-.01&&o.x+o.len<=b+.01):(o.ax==='v'&&Math.abs(o.x-x1)<.01&&o.y>=a-.01&&o.y+o.len<=b+.01)).sort((p,q)=>(hor?p.x-q.x:p.y-q.y));
    let cur=a; const piece=(s,e,h)=>{ if(e-s<.02) return; const L2=e-s, c=(s+e)/2; if(hor){wbx(L2,h,t,c,h/2,y1); bx(L2,.012,t,cutTop,c,h+.006,y1);} else {wbx(t,h,L2,x1,h/2,c); bx(t,.012,L2,cutTop,x1,h+.006,c);} };
    for(const o of ops){ const s=hor?o.x:o.y; piece(cur,s,H);
      if(o.win){ const c=s+o.len/2; bx(o.len,.05,t+.04,M('#ece7df',{roughness:.6}),c,.025,y1); const n=Math.max(2,Math.round(o.len/1.4)), pw=o.len/n; bx(o.len-pw,H-.05,.02,glass,s+(o.len-pw)/2,.05+(H-.05)/2,y1); bx(pw,H-.05,.02,glass,s+o.len-pw*1.5+.06,.05+(H-.05)/2,y1+.06);
        for(let i=0;i<=n;i++) bx(.03,H,.05,alu,s+o.len*i/n,H/2,y1); }
      else { const c=s+o.len/2; if(hor) bx(o.len,.004,t,M('#d9cdb9',{roughness:.5}),c,.004,y1); else bx(t,.004,o.len,M('#d9cdb9',{roughness:.5}),x1,.004,c); }
      cur=s+o.len; }
    piece(cur,b,H); }
  // furniture
  if(furnished){ for(const it of L.items){ const [t,x,y,w,h,o='n',opt]=it, [cw,cl]=canon(o,w,h); const g=new THREE.Group(); furn3D(g,t,cw,cl,opt,{bx,rb,add,M,T}); g.rotation.y=-(ROT[o]||0)*Math.PI/180; g.position.set(x+w/2,0,y+h/2); G.add(g);} }
  if(flipped(u)){ G.scale.x=-1; G.position.set(W/2,0,-3.25); } else G.position.set(-W/2,0,-3.25);
  U.sun.target.position.set(0,0,0);
  sizeU();const d=Math.max(W*1.5,13.2); U.cam.position.set(d*.55,d*.8,d*.95); U.ctl.target.set(0,-.2,0); U.pts=[]; G.updateMatrixWorld(true);
  G.traverse(o=>{ if(!o.isMesh) return; o.geometry.boundingBox||o.geometry.computeBoundingBox(); const b=o.geometry.boundingBox; for(let k=0;k<8;k++) U.pts.push(new THREE.Vector3(k&1?b.max.x:b.min.x,k&2?b.max.y:b.min.y,k&4?b.max.z:b.min.z).applyMatrix4(o.matrixWorld)); }); fitU(); U.ctl.update();
  sizeU(); if(!U.running){U.running=true; loopU();}
}
function bgGrad(){ const c=document.createElement('canvas'); c.width=2; c.height=256; const x=c.getContext('2d'); const g=x.createLinearGradient(0,0,0,256); g.addColorStop(0,'#f3f1ec'); g.addColorStop(1,'#e2ddd4'); x.fillStyle=g; x.fillRect(0,0,2,256); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t; }

let _TX=null;
function texLib(){ if(_TX) return _TX;
  const ld=new THREE.TextureLoader(), base='img/tex/';
  const drop=t=>{ for(const m of Object.values(_TX||{})) if(m&&m.isMaterial){ for(const k of ['map','normalMap']) if(m[k]===t){ m[k]=null; m.needsUpdate=true; } } for(const m of Object.values((_TX&&_TX.fab)||{})) if(m.normalMap===t){ m.normalMap=null; m.needsUpdate=true; } };
  const tx=(f,srgb=true)=>{const t=new THREE.Texture(); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; if(srgb) t.colorSpace=THREE.SRGBColorSpace;
    const go=n=>ld.load(window.SAHRA_TEX?.[f]||base+f+'.webp',im=>{t.image=im.image; t.needsUpdate=true;},undefined,()=>{ n>0?setTimeout(()=>go(n-1),400+Math.random()*600):drop(t); }); go(2); return t;};
  const S=(o,k)=>{const m=new THREE.MeshStandardMaterial(o); m.userData.k=k; return m;};
  const linD=tx('rough_dif'), linN=tx('rough_nor',false);
  _TX={
    wood:S({map:tx('laminate_dif'),normalMap:tx('laminate_nor',false),normalScale:new THREE.Vector2(.6,.6),roughness:.48,color:'#f6eadb'},2.2),
    tile:S({map:tx('long_dif'),normalMap:tx('long_nor',false),normalScale:new THREE.Vector2(.5,.5),roughness:.22,color:'#f7f4ef'},1.2),
    hall:S({map:tx('marble_dif'),normalMap:tx('marble_nor',false),roughness:.25,color:'#efe3d2'},2.4),
    deck:S({map:tx('long_dif'),roughness:.6,color:'#d8cdbd'},1.2),
    wall:S({color:'#f6f3ee',roughness:.93,normalMap:tx('white_nor',false),normalScale:new THREE.Vector2(.35,.35)},1.5),
    oak:S({map:tx('oak_dif'),roughness:.5,color:'#f2e4cf'},1),
    walnut:S({map:tx('oak_dif'),roughness:.45,color:'#8a6248'},1),
    marble:S({map:tx('marble_dif'),normalMap:tx('marble_nor',false),roughness:.15,color:'#ffffff'},1),
    fab:{}, linD, linN };
  _TX.fabric=(c,r=.95)=>_TX.fab[c]??=new THREE.MeshPhysicalMaterial({color:c,normalMap:linN,normalScale:new THREE.Vector2(.8,.8),roughness:r,sheen:.5,sheenRoughness:.8,sheenColor:new THREE.Color('#ffffff')});
  return _TX;
}
function furn3D(g,t,cw,cl,opt,K){
  const {bx,rb,add,M,T}=K, Z0=-cl/2;
  const F=T.fabric, oak=T.oak, walnut=T.walnut, marble=T.marble;
  const white=M('#f5f3ef',{roughness:.35}), ceramic=M('#fbfaf7',{roughness:.12}), metal=M('#a9adb0',{roughness:.25,metalness:.9}), black=M('#161616',{roughness:.2,metalness:.2});
  const sofaF=F('#ded6c8'), clay=M('#b07a55',{roughness:.55}), linen=F('#f4f0e8',.9), sage=F('#9aa58a'), sand=F('#cdb89a');
  const R=(w,h,d,r,m,x,y,z)=>rb(w,h,d,r,m,x,y,z,g);
  const leg=(x,z,h,m=walnut,s=.035)=>add(new THREE.CylinderGeometry(s,s*.8,h,10),m,x,h/2,z,g);
  const chair=(x,z,rot)=>{const c=new THREE.Group(); rb(.44,.07,.44,.03,F('#d9cfbf'),0,.47,0,c); rb(.42,.36,.06,.03,F('#d9cfbf'),0,.72,-.2,c);
    for(const [a,b] of [[-.18,-.18],[.18,-.18],[-.18,.18],[.18,.18]]) add(new THREE.CylinderGeometry(.018,.015,.44,8),walnut,a,.22,b,c); c.position.set(x,0,z); c.rotation.y=rot; g.add(c);};
  const lamp=(x,z,y)=>{ add(new THREE.CylinderGeometry(.02,.06,.22,14),M('#d8cfc0',{roughness:.4}),x,y+.11,z,g); add(new THREE.CylinderGeometry(.09,.13,.18,20,1,true),M('#fff4e2',{emissive:'#ffdcae',emissiveIntensity:.6,side:THREE.DoubleSide,roughness:.9}),x,y+.3,z,g); };
  switch(t){
    case 'bed': { R(cw,.26,cl,.03,oak,0,.13,0); R(cw-.04,.2,cl-.08,.06,linen,0,.36,.02);
      R(cw+.03,.08,cl*.68,.04,F('#ebe5da'),0,.47,cl/2-cl*.34); R(cw+.05,.05,cl*.26,.025,sage,0,.53,cl/2-cl*.36);
      R(cw+.04,1.0,.1,.04,F('#cbbba3'),0,.5,Z0+.05);
      const n=cw>=1.3?2:1, pw=cw/n-.16; for(let i=0;i<n;i++){ const p=R(pw,.13,.4,.06,linen,-cw/2+(i+.5)*cw/n,.53,Z0+.32); p.rotation.x=-.25; }
      if(n===2){ const p=R(.42,.1,.32,.05,sand,0,.55,Z0+.6); p.rotation.x=-.4; } break; }
    case 'sofa': case 'arm': { const m=t==='arm'?clay:sofaF, arm=.16, seatW=cw-arm*2, n=t==='arm'?1:Math.max(2,Math.round(seatW/.8));
      R(cw,.2,cl,.04,m,0,.17,0); for(const s of [-1,1]) R(arm,.38,cl,.06,m,s*(cw/2-arm/2),.38,0);
      for(let i=0;i<n;i++){ const x=-seatW/2+(i+.5)*seatW/n; R(seatW/n-.02,.14,cl-.24,.06,m,x,.34,.08); const b=R(seatW/n-.04,.42,.18,.08,m,x,.58,Z0+.14); b.rotation.x=-.12; }
      R(cw,.36,.14,.05,m,0,.46,Z0+.07); for(const s of [-1,1]) leg(s*(cw/2-.08),0,.07,walnut,.025);
      if(t==='sofa'){ for(const [x,c] of [[-seatW/2+.25,'#9aa58a'],[seatW/2-.25,'#c7a07c']]){ const p=R(.4,.38,.12,.06,F(c),x,.6,Z0+.3); p.rotation.set(-.2,x<0?.25:-.25,0);} } break; }
    case 'ctable': { const top=R(cw,.05,cl,.025,walnut,0,.38,0); R(cw-.2,.33,cl-.2,.03,walnut,0,.18,0); add(new THREE.CylinderGeometry(.07,.07,.08,18),M('#e7ddcf',{roughness:.3}),cw*.2,.45,0,g); break; }
    case 'rug': R(cw,.015,cl,.007,F('#ddd0bb',1),0,.008,0); break;
    case 'ns': R(cw,.46,cl,.025,oak,0,.23,0); bx(cw-.06,.006,.01,M('#6e5442'),0,.3,cl/2+.001,g); lamp(0,-.02,.46); break;
    case 'ward': { R(cw,1.24,cl,.01,M('#e9e1d3',{roughness:.6}),0,.62,0); bx(cw,.012,cl,M('#45423e'),0,1.246,0,g); const n=Math.max(2,Math.round(cw/.5)); for(let i=1;i<n;i++) bx(.006,1.2,.006,M('#b9ae9c'),-cw/2+cw*i/n,.62,cl/2+.001,g); break; }
    case 'tv': R(cw,.42,cl,.02,walnut,0,.25,0); leg(-cw/2+.1,0,.06); leg(cw/2-.1,0,.06); R(cw*.8,.6,.035,.01,black,0,.78,Z0+.07); break;
    case 'desk': R(cw,.035,cl,.012,oak,0,.745,0); for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]]) leg(a*(cw/2-.05),b*(cl/2-.05),.73,oak,.02); lamp(cw/2-.18,Z0+.15,.76); chair(0,cl/2+.28,Math.PI); break;
    case 'counter': { R(cw,.84,cl,.008,white,0,.44,0); bx(cw,.08,cl-.06,M('#d8d2c8'),0,.04,.03,g); const n=Math.max(2,Math.round(cw/.6)); for(let i=1;i<n;i++) bx(.005,.74,.005,M('#cfc8bd'),-cw/2+cw*i/n,.47,cl/2+.001,g);
      R(cw+.02,.04,cl+.02,.008,marble,0,.9,0); R(.5,.02,.36,.01,metal,-cw*.25,.925,0); add(new THREE.CylinderGeometry(.012,.012,.28,8),metal,-cw*.25,1.06,Z0+.08,g); R(.6,.012,.5,.004,black,cw*.22,.925,0); break; }
    case 'island': R(cw,.86,cl,.02,oak,0,.43,0); R(cw+.08,.05,cl+.08,.012,marble,0,.9,0); for(let i=0;i<3;i++){ const x=-cw/2+cw*(i+.5)/3; add(new THREE.CylinderGeometry(.17,.17,.05,22),F('#c9b79f'),x,.66,Z0-.3,g); leg(x,Z0-.3,.64,metal,.018); } break;
    case 'tub': { R(cw,.56,cl,.12,ceramic,0,.28,0); R(cw-.14,.04,cl-.14,.1,M('#dfeef0',{roughness:.05,metalness:.1}),0,.54,0); add(new THREE.CylinderGeometry(.015,.015,.3,8),metal,cw/2-.12,.7,0,g); break; }
    case 'shower': R(cw,.04,cl,.02,M('#ecefee',{roughness:.3}),0,.02,0); bx(cw,1.24,.015,new THREE.MeshPhysicalMaterial({color:'#e3eef0',transparent:true,opacity:.22,roughness:.03}),0,.62,cl/2,g); bx(.012,1.1,.012,metal,0,.65,Z0+.02,g); add(new THREE.CylinderGeometry(.06,.06,.01,20),metal,0,1.2,Z0+.08,g); break;
    case 'wc': R(.38,.7,.16,.04,ceramic,0,.37,Z0+.09); { const b=add(new THREE.CylinderGeometry(.19,.15,.4,24),ceramic,0,.2,Z0+.38,g); b.scale.z=1.3; R(.38,.025,.5,.1,ceramic,0,.41,Z0+.38); } break;
    case 'basin': case 'vanity': { R(cw,.5,cl,.015,oak,0,.55,0); R(cw,.04,cl,.01,marble,0,.82,0); const n=t==='vanity'?2:1; for(let i=0;i<n;i++){ const x=-cw/2+(i+.5)*cw/n; add(new THREE.CylinderGeometry(.17,.13,.11,24),ceramic,x,.9,.04,g); add(new THREE.CylinderGeometry(.012,.012,.22,8),metal,x,.95,Z0+.07,g); }
      R(cw*.86,.32,.015,.004,M('#dfe7ea',{roughness:.05,metalness:.6}),0,1.12,Z0+.02); break; }
    case 'plant': { add(new THREE.CylinderGeometry(cw*.32,cw*.24,.4,24),M('#c9b8a2',{roughness:.7}),0,.2,0,g); add(new THREE.CylinderGeometry(cw*.3,cw*.3,.02,24),M('#5a4636'),0,.39,0,g);
      const lf=[M('#5f7d4f',{roughness:.6}),M('#6f8f5a',{roughness:.6}),M('#4f6c44',{roughness:.6})]; let s=7;
      for(let i=0;i<14;i++){ s=(s*9301+49297)%233280; const r=s/233280, a=i*2.4, tilt=.35+.7*((i*37)%10)/10, len=.38+.25*r;
        const l=add(new THREE.SphereGeometry(1,10,8),lf[i%3],0,0,0,g); l.scale.set(.06*cw/.4,.025,len*cw/.4*.55); l.position.set(Math.cos(a)*.12*cw/.4,.55+.35*r,Math.sin(a)*.12*cw/.4); l.rotation.set(0,-a+Math.PI/2,0); l.rotateX(-tilt); }
      add(new THREE.CylinderGeometry(.012,.015,.35,6),M('#6b5a44'),0,.55,0,g); break; }
    case 'washer': R(cw,.85,cl,.03,white,0,.425,0); add(new THREE.CylinderGeometry(.18,.18,.02,26),M('#2d3134',{roughness:.1}),0,.5,cl/2,g).rotation.x=Math.PI/2; break;
    case 'shelf': { R(cw,1.24,cl,.01,oak,0,.62,0); for(let i=1;i<4;i++) bx(cw-.04,.02,cl-.02,walnut,0,i*.31,.01,g); break; }
    case 'table': { R(cw,.04,cl,.015,oak,0,.745,0); for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]]) leg(a*(cw/2-.08),b*(cl/2-.08),.73,walnut,.025);
      add(new THREE.CylinderGeometry(.06,.05,.14,16),M('#c8b39a',{roughness:.4}),0,.84,0,g);
      const n=opt||4, per=n/2; for(let i=0;i<per;i++){ const px=-cw/2+cw*(i+.5)/per; chair(px,Z0-.28,0); chair(px,-Z0+.28,Math.PI);} break; }
    case 'rtable': { add(new THREE.CylinderGeometry(cw/2,cw/2,.035,36),oak,0,.74,0,g); add(new THREE.CylinderGeometry(.04,.04,.7,12),walnut,0,.36,0,g); add(new THREE.CylinderGeometry(.2,.22,.03,24),walnut,0,.015,0,g);
      const n=opt||2; for(let i=0;i<n;i++){ const a=i*2*Math.PI/n; chair(Math.cos(a)*(cw/2+.26),Math.sin(a)*(cw/2+.26),-a-Math.PI/2);} break; }
  }
}
/* step the camera back until the whole home is inside the frame */
function fitU(){ if(!U||!U.pts) return; const t=U.ctl.target, p=new THREE.Vector3();
  for(let i=0;i<30;i++){ U.cam.lookAt(t); U.cam.updateMatrixWorld(); let m=0;
    for(const v of U.pts){ p.copy(v).project(U.cam); m=Math.max(m,Math.abs(p.x)/.9,Math.abs(p.y)/.9); }
    if(m<=1.005) break; U.cam.position.sub(t).multiplyScalar(Math.min(m,1.25)**.4).add(t); }
  U.ctl.maxDistance=Math.max(40,U.cam.position.distanceTo(t)*1.3); }
function sizeU(){ if(!U) return; const cv=$('#cvU'), w=cv.clientWidth, h=cv.clientHeight; if(!w||!h) return; U.r.setSize(w,h,false); U.comp&&U.comp.setSize(w,h); U.cam.aspect=w/h; U.cam.updateProjectionMatrix(); }
function loopU(){ if(state.view!=='unit'||mode!=='3d'){U.running=false;return;} U.ctl.update(); U.comp?U.comp.render():U.r.render(U.sc,U.cam); requestAnimationFrame(loopU); }



const centroid = pts => { let x = 0, y = 0; pts.forEach(p => { x += p[0]; y += p[1]; }); return [x/pts.length, y/pts.length]; };
const cover = (el, iw, ih, box, fx) => {
  const W = box.clientWidth, H = box.clientHeight, s = Math.max(W/iw, H/ih), w = iw*s, h = ih*s;
  const l = Math.min(0, Math.max(W-w, W*.5 - fx*w));
  Object.assign(el.style, {width:w+'px', height:h+'px', left:l+'px', top:(H-h)/2+'px'});
};
const contain = (el, iw, ih, box, pad = 0) => {
  const W = box.clientWidth - pad*2, H = box.clientHeight - pad*2, s = Math.min(W/iw, H/ih), w = iw*s, h = ih*s;
  Object.assign(el.style, {width:w+'px', height:h+'px', left:(box.clientWidth-w)/2+'px', top:(box.clientHeight-h)/2+'px'});
};
const plural = n => n === 1 ? 'home' : 'homes';
const KIND = {'Studio':'studio', '1 bed':'one-bedroom', '2 bed':'two-bedroom', '3 bed':'three-bedroom'};

/* ================= tower hero ================= */
const TW = {sec:$('#choose'), canvas:$('#twCanvas'), svg:$('#twSvg'), tip:$('#twTip'), list:$('#twList'), chips:$('#twChips')};
const TR = MAP.tower.res;
const upright = () => innerWidth <= 1024 && innerHeight > innerWidth;
const ROOF = .125, BASE = .819, TL = .5389, TRR = .7295;   // the tower inside the picture
const offX = n => { let x = 0; while(n && n !== TW.sec){ x += n.offsetLeft; n = n.offsetParent; } return x; };
const offY = n => { let y = 0; while(n && n !== TW.sec){ y += n.offsetTop; n = n.offsetParent; } return y; };
const lying = () => innerWidth < 1025 && innerHeight < 481 && innerWidth > innerHeight;
/* phone: the whole tower stands clear. Upright: under the words, to the right of the filters. On its side: at the right edge, under the header */
function layoutPhone(){
  if(!(window.__rise?.p > 0)){ const go = $('.rise').classList.contains('go'); if(lying() && go) TW.sec.style.setProperty('--bar', TW.sec.clientHeight - innerHeight + 'px'); else TW.sec.style.removeProperty('--bar'); }   // Safari may have hidden its own bars
  { const side = $('.tw-side'); TW.sec.classList.toggle('tight', lying() && offY(side) + side.offsetHeight + 8 < 305); }   // under 305px the tour button needs room
  const lay = lying(), lead = $('.tw-lead'), W = TW.sec.clientWidth, side = $('.tw-side'), base = offY(side) - (lay ? 4 : 8);
  const top = lay ? 74 : offY(lead) + lead.offsetHeight + (innerWidth > 600 ? 60 : 30), col = Math.max(112, TW.chips.offsetWidth) + 24, ratio = TR[0]/TR[1], part = (TRR - TL)*ratio;
  const h = Math.max(1, Math.min((base - top)/(BASE - ROOF), lay ? 1e4 : (W - col - 14)/part)), w = h*ratio, y = base - BASE*h;
  const l = lay ? W - 22 - TRR*w : (col + W)/2 - (TL + TRR)/2*w;
  Object.assign(TW.canvas.style, {width:w + 'px', height:h + 'px', left:l + 'px', top:y + 'px'});
  TW.canvas.classList.toggle('short', y + h < TW.sec.clientHeight - 1);
  const under = offY(lead) + lead.offsetHeight, gt = $('.rise').classList.contains('go') ? Math.min(y + 2, under - 4) : y + 2;
  for(const [k, v] of [['--gt', Math.max(0, gt)], ['--gr', y + ROOF*h], ['--gl', Math.max(gt + 10, under)], ['--gx', Math.max(0, l + 2)], ['--tl', l + TL*w]]) TW.sec.style.setProperty(k, v + 'px');
}
const layoutTower = () => { if(upright() || lying()) layoutPhone(); else { TW.canvas.classList.remove('short'); cover(TW.canvas, TR[0], TR[1], TW.sec, innerWidth < 900 ? .66 : .5); } layoutPick(); };
let hoverF = null;
function setHover(f){
  hoverF = f;
  TW.svg.querySelectorAll('.fl').forEach(p => p.classList.toggle('on', +p.dataset.f === f));
  TW.svg.querySelectorAll('.tu').forEach(p => p.classList.toggle('lit', +p.dataset.f === f));
  TW.list.querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.f === f));
}
/* the number of a floor rolls the way the change goes: up for a higher floor. While a finger runs over many floors at once the numbers simply change */
let rolled = 0;
function rollFloor(el, f, old){
  const [a, b] = T('Floor {0}', '|').split('|'), box = document.createElement('span'), now = document.createElement('i'), t = performance.now(), quick = t - rolled < 140;
  now.textContent = f; box.className = 'roll'; box.append(now); el.replaceChildren(a, box, b); if(!old || old === f) return; rolled = t; if(RM || quick || !now.animate) return;
  const was = document.createElement('i'), d = f > old ? 1 : -1, o = {duration:300, easing:'cubic-bezier(.2,.8,.2,1)'}; was.textContent = old; was.setAttribute('aria-hidden', 'true'); box.append(was);
  now.animate([{transform:`translateY(${75*d}%)`, opacity:0, filter:'blur(4px)'}, {transform:'none', opacity:1, filter:'none'}], o);
  const w = was.animate([{transform:'none', opacity:1}, {transform:`translateY(${-75*d}%)`, opacity:0, filter:'blur(4px)'}], {...o, duration:200, fill:'forwards'}); w.onfinish = w.oncancel = () => was.remove();
}
let tipF = null;
function towerTip(f, e){
  if(!f || !e){ TW.tip.style.opacity = 0; tipF = null; return; }
  const n = avail(f).length, b = TW.sec.getBoundingClientRect();
  if(tipF !== f || !TW.tip.querySelector('.roll')){ TW.tip.innerHTML = `<b></b><span>${n ? `${T('{0} {1} available', n, plural(n))}${filter !== 'all' ? ' · '+T(filter) : ''}` : filter === 'all' ? T('Fully reserved') : T('No {0} homes available', T(filter))}</span>`; rollFloor(TW.tip.firstChild, f, tipF); tipF = f; }
  TW.tip.style.left = (e.clientX - b.left + 18)+'px'; TW.tip.style.top = (e.clientY - b.top + 14)+'px'; TW.tip.style.opacity = 1;
}
/* illustrative "from" price of each type: the only table. The question "How much…" and <noscript> in index.html repeat it as text */
const FROM = {'Studio':950000, '1 bed':1125000, '2 bed':1700000, '3 bed':2800000};
if(LIVE){   // prices written in the page's own text follow the base
  const was = {...FROM}; Object.assign(FROM, LIVE.from);
  const w = document.createTreeWalker($('main'), NodeFilter.SHOW_TEXT), sp = s => s.replaceAll(',', '\u00a0'), en = n => n.toLocaleString('en-US');
  while(w.nextNode()) if(/\d{3}/.test(w.currentNode.data)) w.currentNode.data = w.currentNode.data.replace(/\d{1,3}(?:[,\u00a0]\d{3})+/g, m => { const t = Object.keys(was).find(k => en(was[k]) === m || sp(en(was[k])) === m); return !t ? m : m.includes(',') ? en(FROM[t]) : sp(en(FROM[t])); });
}
const aed = n => EN ? `AED\u00a0${n.toLocaleString('en-US')}` : `${n.toLocaleString('en-US').replaceAll(',', '\u00a0')}\u00a0AED`;
/* "Interested in" of the viewing form follows the last thing done: a size filter, an available apartment opened, the tour. A choice made in the list itself stays */
function interest(v){ const t = $('#t'); if(!t.dataset.own) t.value = v; }
function interestUnit(u){
  if(u.st !== 'a') return;
  const t = $('#t'), v = `Apartment ${u.id} · ${u.type}`; let o = t.querySelector('[data-unit]');
  if(o && o.selected && t.dataset.own) return;
  if(!o){ o = new Option(v); o.dataset.unit = ''; const keep = t.value; t.prepend(o); t.value = keep; }
  o.value = v; o.textContent = T('Apartment {0} · {1}', u.id, T(u.type)); interest(v);
}
function drawTower(){ window.SAHRA_I18N.state.filter = filter; PICK.card.hidden = PICK.say.hidden = true;
  TW.svg.innerHTML = '';
  for(const f of FLOORS){
    const n = avail(f).length;
    const p = el('polygon', {points: MAP.tower.floors[f].map(q => q.join(',')).join(' '), class:'fl'+(n ? '' : ' none'), 'data-f':f,
      'vector-effect':'non-scaling-stroke', tabindex:-1, role:'button', 'aria-label':T('Floor {0}: {1} {2} available', f, n, plural(n))}, TW.svg);
    p.addEventListener('mousemove', e => { if(hoverF !== f) setHover(f); towerTip(f, e); });
    p.addEventListener('mouseleave', () => { setHover(null); towerTip(null); });
    p.addEventListener('focus', () => setHover(f));
    p.addEventListener('click', () => flyIn(f));
    p.addEventListener('keydown', e => { if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); flyIn(f); } });
  }
  const UL = el('g', {class:'tu-layer'}, TW.svg);
  for(const f of FLOORS) for(const [k, pts] of Object.entries(MAP.tower.units[f] || {})){
    const u = DATA[f].find(x => x.k === k); if(!u) continue;
    const p = el('polygon', {points:pts.map(q => q.join(',')).join(' '), class:`tu st-${u.st}${match(u) ? '' : ' off'}`, 'data-f':f,
      'vector-effect':'non-scaling-stroke', tabindex:-1, role:'button', 'aria-label':T('Apartment {0}, {1}, {2}', u.id, T(u.type), T(STATUS[u.st][0]))}, UL);
    p.addEventListener('mousemove', e => { if(hoverF !== f) setHover(f); unitCard(u, e); });
    p.addEventListener('mouseleave', () => { setHover(null); unitCard(null); });
    p.addEventListener('click', () => flyToUnit(u));
  }
  TW.list.innerHTML = FLOORS.slice().reverse().map(f => { const n = avail(f).length;
    return `<li><button data-f="${f}" class="${n ? '' : 'none'}"><span class="sr">${T('Floor')} </span><b>${String(f).padStart(2,'0')}</b><span class="dots">${DATA[f].map(u => `<i class="${match(u) ? u.st : ''}"></i>`).join('')}</span><em>${n}</em><span class="sr"> ${T('available')}</span></button></li>`; }).join('');
  TW.list.querySelectorAll('button').forEach(b => { const f = +b.dataset.f;
    b.onmouseenter = () => setHover(f); b.onmouseleave = () => setHover(null); b.onfocus = () => setHover(f); b.onclick = () => flyIn(f); });
  TW.chips.innerHTML = ['all','Studio','1 bed','2 bed','3 bed'].map(t => `<button class="chip" data-f="${t}" aria-pressed="${filter === t}">${T(t === 'all' ? 'All homes' : t)}</button>`).join('');
  TW.chips.querySelectorAll('.chip').forEach(b => b.onclick = () => { filter = b.dataset.f; drawTower(); TW.chips.querySelector(`[data-f="${filter}"]`).focus({preventScroll:true}); calm(); if(upright() || matchMedia('(pointer:coarse)').matches){ setHover(null); towerTip(null); wave(); } });
  interest({'Studio':'Studio','1 bed':'One bedroom','2 bed':'Two bedrooms','3 bed':'Three bedrooms'}[filter] || 'Not sure yet');
  const tot = FLOORS.reduce((a, f) => a + avail(f).length, 0);
  $('#twCount').textContent = tot;
  if(LANG === 'uk') $('#twWord').textContent = `${tot % 10 === 1 && tot % 100 !== 11 ? 'вільна квартира' : tot % 10 > 1 && tot % 10 < 5 && (tot % 100 < 12 || tot % 100 > 14) ? 'вільні квартири' : 'вільних квартир'} у вежі A`;
  const free = FLOORS.flatMap(f => avail(f)), ar = free.map(u => u.net), lo = Math.floor(Math.min(...ar)), hi = Math.ceil(Math.max(...ar));
  $('#twArea').textContent = !ar.length ? T('all are reserved or sold') : T('{0}{1}, from {2} (illustrative)', lo === hi ? '' : T('{0} to ', lo), `${hi}\u00a0${M2}`, aed(Math.min(...free.map(u => FROM[u.type])))).replace(/(from|від|AED) (?=AED|\d|\()/g, '$1\u00a0');
}

/* ---- the chosen floor: a card over the bar of floors. Drawing a finger only chooses, the button opens ---- */
const PICK = {card:$('#twPick'), say:$('#twSay'), f:14};
function layoutPick(){
  const narrow = upright() || lying(), on = narrow || matchMedia('(pointer:coarse)').matches; TW.sec.classList.toggle('hand', on); if(!on) return;
  const c = TW.canvas, side = $('.tw-side'), at = narrow ? [offX(side), offY(side), side.offsetWidth, side.offsetHeight]
    : [c.offsetLeft + (TL + TRR)/2*c.offsetWidth - 160, TW.sec.clientHeight - 74, 320, 60];   // a tablet on its side keeps its list of floors at the right
  for(const n of [PICK.card, PICK.say]) ['left', 'top', 'width', 'height'].forEach((k, i) => n.style[k] = at[i] + 'px');
}
function barTo(f){ const s = $('.tw-side'), b = TW.list.querySelector(`[data-f="${f}"]`); if(!b) return; const a = s.getBoundingClientRect(), q = b.getBoundingClientRect();
  s.scrollLeft += q.left + q.width/2 - a.left - a.width/2; s.scrollTop += q.top + q.height/2 - a.top - a.height/2; }
function pick(f){
  const c = PICK.card, n = avail(f).length; PICK.f = f; towerTip(null); barTo(f);
  c.querySelector('b').textContent = T('Floor {0}', f); c.querySelector('p span').textContent = n ? T('{0} {1} available', n, plural(n)) : filter === 'all' ? T('Fully reserved') : T('No {0} homes available', T(filter));
  c.querySelector('.open span').textContent = T('Open'); c.querySelector('.x').setAttribute('aria-label', T('Back to the list of floors')); c.hidden = false;
}
function unpick(){ if(PICK.card.hidden) return; PICK.card.hidden = true; setHover(null); }
PICK.card.querySelector('.open').onclick = () => flyIn(PICK.f);
const shut = () => { const f = PICK.f; unpick(); TW.list.querySelector(`[data-f="${f}"]`)?.focus({preventScroll:true}); setHover(null); };
PICK.card.querySelector('.x').onclick = shut;
PICK.card.addEventListener('keydown', e => { if(e.key === 'Escape') shut(); });
PICK.say.onclick = () => { calm(); setHover(null); };

/* ---- fingers on the tower: a tap opens the floor, a finger drawn along it chooses one at once, a quick flick up scrolls on ---- */
function floorAt(x, y, held){   // held: the finger is already choosing and may leave the tower
  const b = TW.canvas.getBoundingClientRect(), px = (x - b.left)/b.width, py = (y - b.top)/b.height, pad = 14/b.width;
  if(!held && (px < TL - pad || px > TRR + pad)) return null;
  const q = Math.min(TRR, Math.max(TL, px)), F = MAP.tower.floors;
  const at = (a, m, z) => q <= m[0] ? a[1] + (m[1] - a[1])*(q - a[0])/(m[0] - a[0]) : m[1] + (z[1] - m[1])*(q - m[0])/(z[0] - m[0]);
  const top = f => at(F[f][0], F[f][1], F[f][2]), low = f => at(F[f][5], F[f][4], F[f][3]);
  if(!held && (py < top(24) - .05 || py > low(3) + .03)) return null;
  const gap = f => Math.abs(py - (top(f) + low(f))/2);   // the bands overlap at the corner of the house: the nearest middle wins
  return FLOORS.reduce((a, f) => gap(f) < gap(a) ? f : a, FLOORS[0]);
}
function fingerTip(f, title, text, old){
  const t = TW.tip, n = avail(f).length; t.classList.remove('ucard');
  t.innerHTML = `<b>${title || ''}</b><span>${text ? text.trim() : (n ? T('{0} {1} available', n, plural(n)) : filter === 'all' ? T('Fully reserved') : T('No {0} homes available', T(filter)))}</span>`; if(!title) rollFloor(t.firstChild, f, old);
  const c = TW.canvas, x = c.offsetLeft + TL*c.offsetWidth - t.offsetWidth - 8, y = c.offsetTop + centroid(MAP.tower.floors[f])[1]*c.offsetHeight - t.offsetHeight/2;
  t.style.left = Math.max(8, x) + 'px'; t.style.top = Math.max(70, y) + 'px'; t.style.opacity = 1;
}
{ let t0 = null;
  const mine = e => [...e.changedTouches].find(p => t0 && p.identifier === t0.id);
  const still = e => { if(t0 && e.cancelable) e.preventDefault(); };   // while a floor is being chosen no finger scrolls the page
  const drop = () => { t0 = null; removeEventListener('touchmove', still); };
  const show = f => { if(f !== hoverF){ const old = hoverF; setHover(f); fingerTip(f, null, null, old); barTo(f); } };
  TW.svg.addEventListener('touchstart', e => {
    if(t0) return; calm(); unpick(); if(e.touches.length > 1 || state.view !== 'tower') return;
    const p = e.changedTouches[0], f = floorAt(p.clientX, p.clientY); if(!f) return;
    t0 = {id:p.identifier, x:p.clientX, y:p.clientY, f, t:e.timeStamp, way:[[e.timeStamp, p.clientY]], moved:false}; addEventListener('touchmove', still, {passive:false}); show(f);
  }, {passive:true});
  TW.svg.addEventListener('touchmove', e => {
    const p = mine(e); if(!p) return; if(e.cancelable) e.preventDefault();
    if(!t0.moved && Math.hypot(p.clientX - t0.x, p.clientY - t0.y) > 9) t0.moved = true;   // a tremble is still a tap
    t0.way.push([e.timeStamp, p.clientY]); if(t0.moved) show(t0.f = floorAt(p.clientX, p.clientY, true));
  }, {passive:false});
  TW.svg.addEventListener('touchend', e => {
    const p = mine(e); if(!p) return; if(e.cancelable) e.preventDefault(); const t = t0, dt = e.timeStamp - t.t, dy = t.y - p.clientY; drop();
    if(!t.moved) return flyIn(t.f);
    const from = t.way.filter(w => e.timeStamp - w[0] <= 80)[0], speed = from ? (from[1] - p.clientY)/Math.max(16, e.timeStamp - from[0]) : 0;   // px per ms over the last 80 ms
    if(dt < 500 && dy > 60 && speed > .35){   // let go at full speed: a swipe. Whoever chooses slows down first
      setHover(null); towerTip(null); const to = window.__rise ? window.__rise.end : $('#film').getBoundingClientRect().top + scrollY, l = window.__lenis;
      setTimeout(() => l ? l.scrollTo(to, {duration:1.1}) : scrollTo({top:to, behavior:RM ? 'auto' : 'smooth'}));   // after this event: Lenis drops its movement on touchend
      return; }
    pick(t.f);
  }, {passive:false});
  TW.svg.addEventListener('touchcancel', e => { if(!mine(e)) return; const t = t0; drop(); if(t.moved) pick(t.f); else { setHover(null); towerTip(null); } });
  TW.svg.addEventListener('contextmenu', e => { if(matchMedia('(pointer:coarse)').matches) e.preventDefault(); });
}
/* a wave of light climbs the tower: at the opening, after a filter is chosen, and twice more until somebody touches it */
let waveT = [], waveNext = 0, touched = false;
function waveStop(){ waveT.forEach(clearTimeout); waveT = []; TW.svg.querySelectorAll('.wave').forEach(p => p.classList.remove('wave')); }
function calm(){ touched = true; PICK.say.hidden = true; clearTimeout(waveNext); waveStop(); }
function wave(then){
  waveStop(); if(RM || state.view !== 'tower') return;
  FLOORS.forEach((f, i) => { if(!avail(f).length) return; const p = TW.svg.querySelector(`.fl[data-f="${f}"]`);
    waveT.push(setTimeout(() => p.classList.add('wave'), i*42), setTimeout(() => p.classList.remove('wave'), i*42 + 190)); });
  if(then) waveT.push(setTimeout(then, FLOORS.length*42 + 350));
}
addEventListener('sahra:rest', () => { if(lying()) layoutTower(); });
addEventListener('sahra:rise', () => { if(state.view !== 'tower') return; waveStop(); PICK.card.hidden = PICK.say.hidden = true; setHover(null); towerTip(null); });
function waveOpen(){
  const onHand = () => upright() || matchMedia('(pointer:coarse)').matches;
  if(!onHand()) return;
  const tip = () => { if(touched || state.view !== 'tower' || window.__rise?.p > .05) return; 
    const s = PICK.say; s.querySelector('b').textContent = T('Slide a finger along the tower'); s.querySelector('span').textContent = T('or tap a floor'); s.hidden = false;
    const path = RM ? [14] : [14,15,16,17,18,19,19,18,17,16,15,14,13,12,11,10,10,11,12,13,14];   // the light shows the gesture: up, down and back
    path.forEach((f, i) => waveT.push(setTimeout(() => setHover(f), i*95)));
    waveT.push(setTimeout(() => { s.hidden = true; if(!touched) setHover(null); }, 4200)); };
  let n = 0; const go = () => { if(touched || state.view !== 'tower' || n > 2) return;
    if(document.hidden || window.__rise?.p > .05 || TW.sec.getBoundingClientRect().bottom < innerHeight*.5){ waveNext = setTimeout(go, 2000); return; }
    wave(n++ ? null : tip); waveNext = setTimeout(go, 9000); };
  if(RM){ tip(); return; }
  const t = setInterval(() => { if(document.body.classList.contains('locked')) return; clearInterval(t); waveNext = setTimeout(go, 1100); }, 120);
}

let _cardU = null;
function unitCard(u, e){
  const t = TW.tip;
  if(!u){ t.style.opacity = 0; t.classList.remove('ucard'); _cardU = null; return; }
  if(_cardU !== u){ _cardU = u; t.classList.add('ucard');
    t.innerHTML = `<svg class="tc-plan" viewBox="-.6 -2 ${LAYOUT[u.lay].W + 1.2} 10.6"></svg><div><b>${T('Apartment {0}', u.id)}</b><span>${T(u.type)} · ${u.net} ${M2} · ${T(u.view)}</span><i class="st" data-s="${u.st}" style="--c:${STATUS[u.st][1]}">${T(STATUS[u.st][0])}</i><em>${T(u.st === 'a' ? 'Click to open the plan' : 'Click to view')}</em></div>`;
    drawHome(t.querySelector('svg'), u, {furn:true});
  }
  const b = TW.sec.getBoundingClientRect(), w = t.offsetWidth || 340, h = t.offsetHeight || 160;
  let x = e.clientX - b.left + 22, y = e.clientY - b.top - h/2;
  if(x + w > b.width - 12) x = e.clientX - b.left - w - 22;
  if(x < 12){ x = Math.max(12, Math.min(b.width - w - 12, x + w/2 + 22)); y = e.clientY - b.top - h - 22; if(y < 70) y = e.clientY - b.top + 22; }   // no room on either side: above the pointer, or under it
  t.style.left = x + 'px'; t.style.top = Math.max(70, Math.min(Math.min(b.height, innerHeight - b.top) - h - 12, y)) + 'px'; t.style.opacity = 1;
}
function flyToUnit(u){
  unitCard(null); flyIn(u.floor);
  setTimeout(() => { if(state.view === 'floor' && state.floor === u.floor){ selectUnit(u); } }, RM || !G() ? 0 : 1700);
}

/* ================= explorer (floor + unit) ================= */
const EX = {root:$('#ex'), stage:$('#exStage'), canvas:$('#exCanvas'), svg:$('#exSvg'), panel:$('#exPanel'), tip:$('#exTip'), view:$('#exView')};
const FR = MAP.floor.res;
const layoutFloor = () => contain(EX.canvas, FR[0], FR[1], EX.stage, innerWidth < 900 ? 8 : 36);
const lockScroll = on => { for(const n of $$('#hdr,#mmenu,main,footer')) n.inert = on; document.documentElement.classList.toggle('ex-lock', on); const l = window.__lenis; if(l) on ? l.stop() : l.start(); };

let opener = null;   // the button of a lower section that opened the plans: the visitor comes back to it
function flyIn(f, instant){
  if(state.view !== 'tower') return;
  calm(); state.floor = f; state.view = 'floor'; state.unit = null;
  history.pushState({f}, '', '#floor='+f);
  PICK.card.hidden = true; setHover(null); towerTip(null); floorImg(f);   // starts loading during the flight, ready on landing
  const g = G(); if(g) g.killTweensOf([TW.canvas, EX.root, ...$$('.tw-ui')]);
  if(instant || RM || !g){ openExplorer(instant !== 'near'); return; }
  if(scrollY > 4 && window.__lenis){ window.__lenis.scrollTo(0, {immediate:true, force:true}); window.__rise?.update(true); }   // the hero is the top of the page
  const c = TW.canvas, [cx, cy] = centroid(MAP.tower.floors[f]);
  const px = c.offsetLeft + cx*c.offsetWidth, py = c.offsetTop + cy*c.offsetHeight;
  c.style.transformOrigin = `${cx*100}% ${cy*100}%`; G()?.set(c, {transformOrigin:`${cx*100}% ${cy*100}%`});
  const S = innerWidth < 900 ? 3.4 : 4.6;
  g.timeline()
    .to('.tw-ui', {opacity:0, y:-10, duration:.35, ease:'power2.in'}, 0)
    .to(c, {x:innerWidth/2 - px, y:innerHeight/2 - py, scale:S, duration:1.45, ease:'power3.inOut'}, 0)
    .to(c, {filter:'blur(10px) brightness(1.25)', duration:.45, ease:'power1.in'}, 1.0)
    .add(() => { if(state.view !== 'tower') openExplorer(false); }, 1.05);
}
function openExplorer(instant){
  const g0 = G(); if(g0) g0.killTweensOf(EX.root);
  EX.root.hidden = false; lockScroll(true); layoutFloor(); renderFloor(); floorPanel(); $('#exBackT').focus({preventScroll:true});
  const g = G();
  if(instant || RM || !g){ EX.root.style.opacity = 1; return; }
  g.fromTo(EX.root, {opacity:0}, {opacity:1, duration:.6, ease:'power2.out'});
  g.fromTo(EX.canvas, {scale:1.35, filter:'blur(8px)'}, {scale:1, filter:'blur(0px)', duration:1.15, ease:'power3.out'});
  g.from('#exCanvas .tag', {opacity:0, duration:.45, stagger:.06, delay:.75, ease:'power1.out', clearProps:'opacity'});   // labels settle after landing
  g.fromTo('.ex-panel > *', {y:18, opacity:0}, {y:0, opacity:1, duration:.6, stagger:.04, delay:.35, ease:'power2.out'});
}
function closeExplorer(fromPop){
  if(state.view === 'tower') return;
  if(!fromPop) nav({}, location.pathname);
  closeView(); state.view = 'tower'; state.unit = null;
  const g = G(), c = TW.canvas;
  const done = () => { EX.root.hidden = true; lockScroll(false); EX.canvas.style.transform = ''; (opener || TW.list.querySelector(`[data-f="${state.floor}"]`))?.focus({preventScroll:true}); opener = null; };
  if(RM || !g){ done(); c.style.transform = ''; c.style.filter = ''; $$('.tw-ui').forEach(e => { e.style.opacity = 1; e.style.transform = ''; }); return; }
  g.killTweensOf([c, EX.root, ...$$('.tw-ui')]);
  g.to(EX.root, {opacity:0, duration:.45, ease:'power2.in', onComplete:done});
  g.timeline().to(c, {x:0, y:0, scale:1, filter:'blur(0px) brightness(1)', duration:1.25, ease:'power3.inOut'}, .1)
    .to('.tw-ui', {opacity:1, y:0, duration:.6, ease:'power2.out'}, .9);
}

function floorImg(f){
  const im = EX.canvas.querySelector('img'), src = `img/floors/${String(f).padStart(2,'0')}.webp`;
  if(im.getAttribute('src') === src) return;
  im.onerror = () => { im.onerror = null; im.src = 'img/floor.webp'; };
  im.src = src; im.alt = T('Floor {0}, furnished cut-away', f);
  const n = f + 1 <= 24 ? f + 1 : f - 1; const pre = new Image(); pre.src = `img/floors/${String(n).padStart(2,'0')}.webp`;
}
function renderFloor(){
  const f = state.floor, svg = EX.svg; svg.innerHTML = ''; floorImg(f);
  const dim = el('path', {class:'dim', 'fill-rule':'evenodd', d:''}, svg);
  for(const u of DATA[f]){
    const pts = MAP.floor.units[u.k];
    const p = el('polygon', {points:pts.map(q => q.join(',')).join(' '), class:`un st-${u.st}${match(u) ? '' : ' off'}${state.unit && state.unit.id === u.id ? ' sel' : ''}`,
      'vector-effect':'non-scaling-stroke', 'data-u':u.id, tabindex:0, role:'button',
      'aria-label':T('Apartment {0}, {1}, {2} square metres, {3}', u.id, T(u.type), u.net, T(STATUS[u.st][0]))}, svg);
    const [cx, cy] = centroid(pts);
    const lb = el('g', {class:'lbl', transform:`translate(${cx} ${cy})`}, svg);
    lb.dataset.u = u.id;
    p.addEventListener('mousemove', e => { unitHover(u.id, true); const b = EX.stage.getBoundingClientRect();
      EX.tip.innerHTML = `<b>${u.id}</b><span>${T(u.type)} · ${u.net} ${M2} · ${T(STATUS[u.st][0])}</span>`;
      EX.tip.style.left = (e.clientX-b.left+16)+'px'; EX.tip.style.top = (e.clientY-b.top+14)+'px'; EX.tip.style.opacity = 1; });
    p.addEventListener('mouseleave', () => { unitHover(u.id, false); EX.tip.style.opacity = 0; });
    p.addEventListener('focus', () => unitHover(u.id, true)); p.addEventListener('blur', () => unitHover(u.id, false));
    p.addEventListener('click', () => selectUnit(u));
    p.addEventListener('keydown', e => { if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); selectUnit(u); } });
  }
  // HTML labels (crisp text) positioned over polygons
  $$('#exCanvas .tag').forEach(t => t.remove());
  for(const u of DATA[f]){
    const [cx, cy] = centroid(MAP.floor.units[u.k]);
    const t = document.createElement('span'); t.className = `tag st-${u.st}${match(u) ? '' : ' off'}`; t.dataset.u = u.id;
    t.style.left = cx*100+'%'; t.style.top = cy*100+'%';
    t.innerHTML = `<b>${u.id}</b><i>${T(u.type)} · ${u.net} ${M2}</i>`; EX.canvas.appendChild(t);
  }
  setDim();
}
function unitHover(id, on){
  EX.svg.querySelector(`[data-u="${id}"]`)?.classList.toggle('hov', on);
  EX.panel.querySelector(`[data-u="${id}"]`)?.classList.toggle('hov', on);
}
function setDim(){
  const d = EX.svg.querySelector('.dim'); if(!d) return;
  if(!state.unit){ d.setAttribute('d', ''); return; }
  const pts = MAP.floor.body[state.unit.k];   // whole volume stays lit: units = wall tops, body = tops + visible facades
  d.setAttribute('d', `M-3 -3H4V4H-3Z M${pts.map(q => q.join(' ')).join(' L')} Z`);
}
function zoomTo(u){
  const g = G(), c = EX.canvas;
  if(!u){ g ? g.to(c, {x:0, y:0, scale:1, duration:.9, ease:'power3.inOut'}) : (c.style.transform = ''); return; }
  const [cx, cy] = centroid(MAP.floor.units[u.k]);
  const S = innerWidth < 900 ? 1.9 : 2.1;
  c.style.transformOrigin = `${cx*100}% ${cy*100}%`; G()?.set(c, {transformOrigin:`${cx*100}% ${cy*100}%`});
  const sr = EX.stage.getBoundingClientRect();
  const px = c.offsetLeft + cx*c.offsetWidth, py = c.offsetTop + cy*c.offsetHeight;
  const tx = sr.width/2 - px, ty = sr.height/2 - py;
  g && !RM ? g.to(c, {x:tx, y:ty, scale:S, duration:1, ease:'power3.inOut'}) : (c.style.transform = `translate(${tx}px,${ty}px) scale(${S})`);
}
/* the open plan/3D/photo has its own history step; moving on from it replaces that step instead of leaving it behind */
const nav = (st, url) => history[history.state?.view ? 'replaceState' : 'pushState'](st, '', url);
const toTop = () => { EX.root.scrollTop = 0; EX.panel.scrollTop = 0; };   // phone: plan sits above the panel in one scroller
function selectUnit(u, fromPop){
  closeView(); EX.tip.style.opacity = 0; state.unit = u; interestUnit(u);
  if(state.seen && state.seen !== u) state.prev = state.seen; state.seen = u;   // "Last viewed", until the page is reloaded
  if(!fromPop) nav({u:u.id}, '#unit='+u.id);
  EX.svg.querySelectorAll('.un').forEach(p => p.classList.toggle('sel', p.dataset.u === u.id));
  EX.canvas.classList.add('focus'); EX.canvas.querySelectorAll('.tag').forEach(t => t.classList.toggle('sel', t.dataset.u === u.id));
  setDim(); zoomTo(u); unitPanel(); toTop(); $('#exBackF').focus({preventScroll:true});
}
function deselect(fromPop){
  if(!state.unit) return;
  if(!fromPop) nav({f:state.floor}, '#floor='+state.floor);
  const id = state.unit.id; closeView(); state.unit = null; EX.canvas.classList.remove('focus');
  EX.svg.querySelectorAll('.un').forEach(p => p.classList.remove('sel')); EX.canvas.querySelectorAll('.tag').forEach(t => t.classList.remove('sel'));
  setDim(); zoomTo(null); floorPanel(); toTop(); EX.panel.querySelector(`.units [data-u="${id}"]`)?.focus({preventScroll:true});
}
const chipsHTML = () => `<div class="chips" role="group" aria-label="${T('Filter by size')}">${['all','Studio','1 bed','2 bed','3 bed'].map(t => `<button class="chip" data-f="${t}" aria-pressed="${filter === t}">${T(t === 'all' ? 'All' : t)}</button>`).join('')}</div>`;
function floorPanel(){
  const f = state.floor, n = avail(f).length;
  EX.panel.innerHTML = `${LANGLINK}<button class="ex-back" id="exBackT">${T('← Tower')}</button>
    <span class="eyebrow">${T('Tower A')} · ${T(f > 20 ? 'Sky floors' : f > 10 ? 'Mid floors' : 'Garden floors')}</span>
    <div class="ex-fl"><h2 class="serif" id="exFl">${T('Floor {0}', f)}</h2><span class="step"><button id="fUp" aria-label="${T('Floor above')}" ${f >= 24 ? 'disabled' : ''}>↑</button><button id="fDn" aria-label="${T('Floor below')}" ${f <= 3 ? 'disabled' : ''}>↓</button></span></div>
    <p class="lead">${filter === 'all' ? T('{0} of 7 homes available.', n) : T('{0} {1} {2} available on this floor.', n || T('No'), EN ? KIND[filter] : T(filter), plural(n))} ${T('North side looks over the city, south side over the lagoon and park.')}</p>
    ${chipsHTML()}
    <ul class="units">${DATA[f].map(u => `<li><button data-u="${u.id}" class="${match(u) ? '' : 'off'}${u.st === 's' ? ' sold' : ''}"><b>${u.id}</b><span>${T(u.type)} · ${u.net}\u00a0${M2}<small>${T(u.view)} · ${EN ? `balcony\u00a0${u.balc}\u00a0m²` : T('balcony {0} m²', N(u.balc))}</small></span><span class="st" style="--c:${STATUS[u.st][1]}">${T(STATUS[u.st][0])}</span></button></li>`).join('')}</ul>
    <p class="note">${T('Typical floor shown furnished. Concept for a portfolio: building, layouts and availability are fictional.')}</p>`;
  window.SAHRA_I18N.links(EX.panel); $('#exBackT').onclick = () => closeExplorer();
  $('#fUp').onclick = () => changeFloor(1); $('#fDn').onclick = () => changeFloor(-1);
  EX.panel.querySelectorAll('.chip').forEach(b => b.onclick = () => { filter = b.dataset.f; renderFloor(); floorPanel(); drawTower(); EX.panel.querySelector(`.chip[data-f="${filter}"]`).focus({preventScroll:true}); });
  EX.panel.querySelectorAll('.units button').forEach(b => { const u = DATA[f].find(x => x.id === b.dataset.u);
    b.onmouseenter = () => unitHover(u.id, true); b.onmouseleave = () => unitHover(u.id, false);
    b.onclick = () => selectUnit(u); });
}
function changeFloor(d){
  const old = state.floor, f = Math.min(24, Math.max(3, old + d)); if(f === old) return;
  state.floor = f; history.replaceState({f}, '', '#floor='+f);
  const g = G();
  if(g && !RM){ g.fromTo(EX.canvas, {y:d > 0 ? 40 : -40, opacity:.4}, {y:0, opacity:1, duration:.6, ease:'power3.out'}); }
  renderFloor(); floorPanel(); rollFloor($('#exFl'), f, old); const b = $(d > 0 ? '#fUp' : '#fDn'); (b.disabled ? $(d > 0 ? '#fDn' : '#fUp') : b).focus({preventScroll:true});
}
/* nearest available home of the same type */
function similar(u){ let best = null; for(const f of FLOORS) for(const x of DATA[f]) if(x.type === u.type && x.st === 'a' && x.id !== u.id){ const d = Math.abs(f - u.floor) + (x.k === u.k ? 0 : .5); if(!best || d < best.d) best = {x, d}; } return best && best.x; }
function goUnit(u){ closeView(); if(state.floor !== u.floor){ state.floor = u.floor; renderFloor(); } selectUnit(u); }
function unitPanel(){
  const u = state.unit, L = LAYOUT[u.lay], sim = u.st === 'a' ? null : similar(u);
  const rooms = L.rooms.map(r => [T(r[0]), +(r[3]*r[4]).toFixed(1)]);
  const kind = u.type === 'Studio' ? 'Studio' : u.type === '1 bed' ? 'One-bedroom home' : u.type === '2 bed' ? 'Two-bedroom home' : 'Three-bedroom home';
  EX.panel.innerHTML = `${LANGLINK}<button class="ex-back" id="exBackF">${T('← Floor {0}', u.floor)}</button>
    <span class="eyebrow">${T('Floor {0}', u.floor)} · ${T(u.view + ' view')}</span>
    <h2 class="serif">${T('Apartment {0}', u.id)}</h2>
    <p class="lead">${T('{0} with a {1} m² balcony.', T(kind), N(u.balc))}</p>
    <div class="views"><button class="vbtn" data-v="2d">${T('Floor plan')}</button><button class="vbtn" data-v="3d">${T('3D view')}</button>${u.type === '3 bed' ? '<button class="vbtn" data-tour="0">' + T('Walk through') + '</button>' : '<button class="vbtn" data-v="photo">' + T('Photo') + '</button>'}</div>
    <dl class="specs"><div><dt>${T('Status')}</dt><dd><span class="st" style="--c:${STATUS[u.st][1]}">${T(STATUS[u.st][0])}</span></dd></div><div><dt>${T('Net area')}</dt><dd>${u.net} ${M2}</dd></div><div><dt>${T('Balcony')}</dt><dd>${N(u.balc)} ${M2}</dd></div><div><dt>${T('Facade width')}</dt><dd>${u.W} ${EN ? 'm' : 'м'}</dd></div><div><dt>${T('Ceiling height')}</dt><dd>${N('3.0')} ${EN ? 'm' : 'м'}</dd></div><div><dt>${T('{0} from (illustrative)', !EN ? T(u.type) : u.type === 'Studio' ? 'Studios' : `${u.type} homes`)}</dt><dd>${aed(FROM[u.type])}</dd></div>${u.st === 'a' ? `<div><dt>${T('Price of this home')}</dt><dd>${T('On request')}</dd></div>` : ''}</dl>
    ${state.prev ? `<button class="lnk" id="prevBtn">${T('Last viewed: {0}', `${state.prev.id} · ${T(state.prev.type)} · ${state.prev.net}\u00a0${M2} · ${T(state.prev.view)}`)}</button>` : ''}
    <div class="rooms"><h3>${T('Rooms (gross)')}</h3>${rooms.map(([n, a]) => `<div><span>${n}</span><span>${N(a)} ${M2}</span></div>`).join('')}</div>
    ${u.st === 'r' && sim ? `<button class="lnk" id="simBtn">${T('Or see a similar available home · {0}', sim.id)}</button>` : ''}
    <div class="ex-foot"><button class="btn wide" id="req">${u.st === 'a' ? T('Get price and viewing') : u.st === 'r' ? T('Join the waiting list') : sim ? T('See a similar home · {0}', sim.id) : T('Ask about similar homes')}</button></div>`;
  window.SAHRA_I18N.links(EX.panel); $('#exBackF').onclick = () => deselect();
  EX.panel.querySelectorAll('.vbtn[data-v]').forEach(b => b.onclick = () => openView(b.dataset.v));
  const b3 = EX.panel.querySelector('.vbtn[data-v="3d"]'), warm = () => load3D().catch(() => {}); b3.onpointerenter = warm; b3.onfocus = warm;
  if($('#prevBtn')) $('#prevBtn').onclick = () => goUnit(state.prev);
  if($('#simBtn')) $('#simBtn').onclick = () => goUnit(sim);
  $('#req').onclick = () => { if(u.st === 's' && sim){ goUnit(sim); return; } $('#dlgTitle').textContent = T(u.st === 'a' ? 'Price and viewing' : u.st === 'r' ? 'Join the waiting list' : 'Ask about similar homes'); $('#dlgUnit').textContent = `${T('Apartment {0} · {1}', u.id, T(u.type))} · ${u.net} ${M2}${u.st === 'a' ? ` · ${T(u.view + ' view')}` : ''}`; $('#dlgNote').hidden = $('#dlgHow').hidden = u.st !== 'a'; if($('#dlg').dataset.u !== u.id){ $('#dlg').dataset.u = u.id; $('#dlgForm').how.value = 'viewing'; $('#dlgErr').textContent = ''; window.SAHRA_SEND?.free($('#dlgForm')); } $('#dlgForm').hidden = false; $('#dlgOk').hidden = true; $('#dlg').showModal(); };
  const g = G(); if(g && !RM) g.fromTo('.ex-panel > *', {y:14, opacity:0}, {y:0, opacity:1, duration:.5, stagger:.035, ease:'power2.out'});
}
/* the selected apartment's outline on the floor, as an inset() of the view: the view opens out of it */
function unitFrame(){
  const p = EX.svg.querySelector('.un.sel'), s = EX.stage.getBoundingClientRect(), pad = Math.min(26, Math.max(10, innerWidth * .02)); if(!p) return 'inset(40% 40% 40% 40% round 20px)';
  const r = p.getBoundingClientRect(), W = s.width - pad*2, H = s.height - pad*2, pc = (v, t) => Math.max(0, Math.min(48, v / t * 100)).toFixed(1) + '%';
  return `inset(${pc(r.top - s.top - pad, H)} ${pc(s.right - pad - r.right, W)} ${pc(s.bottom - pad - r.bottom, H)} ${pc(r.left - s.left - pad, W)} round 20px)`;
}
function openView(v, fromPop){
  if(!fromPop) nav({u:state.unit.id, view:v}, '#unit='+state.unit.id);
  const door = unitFrame(); mode = v; EX.view.hidden = false; state.view = 'unit'; toTop();
  $$('#exView [data-mode]').forEach(x => x.setAttribute('aria-pressed', x.dataset.mode === mode));
  showUnitStage();
  const g = G(); if(g && !RM) g.fromTo(EX.view, {clipPath:door, opacity:.2}, {clipPath:'inset(0% 0% 0% 0% round 20px)', opacity:1, duration:.7, ease:'power3.inOut', overwrite:true, clearProps:'clipPath,opacity'});
  $(`#exView [data-mode="${v}"]`).focus({preventScroll:true});
}
function closeView(){ if(EX.view.hidden) return; const v = mode; EX.view.hidden = true; state.view = 'floor'; mode = '2d'; EX.panel.querySelector(`.vbtn[data-v="${v}"]`)?.focus({preventScroll:true}); }
let goingBack = false;
function leaveView(){ if(goingBack) return; closeView(); if(history.state?.view){ goingBack = true; history.back(); } }   // close button and Escape: same as "back"
$$('#exView [data-mode]').forEach(b => b.onclick = () => { mode = b.dataset.mode; history.replaceState({u:state.unit.id, view:mode}, ''); $$('#exView [data-mode]').forEach(x => x.setAttribute('aria-pressed', x === b)); showUnitStage(); });
$('#furnBtn').onclick = () => { furnished = !furnished; $('#furnBtn').setAttribute('aria-pressed', furnished); showUnitStage(); };
$('#viewClose').onclick = leaveView;
$('#dlgClose').onclick = () => $('#dlg').close(); $('#dlgDone').onclick = () => $('#dlg').close();
$('#dlgForm').addEventListener('submit', async e => { e.preventDefault(); const c = e.target.c, v = c.value.trim(); c.setCustomValidity(/^\S+@\S+\.\S+$/.test(v) || v.replace(/\D/g,'').length >= 9 ? '' : T('Enter a phone number or an email')); c.oninput = () => c.setCustomValidity(''); if(!e.target.reportValidity()) return; const f = e.target, id = state.unit.id, st = state.unit.st;
  if(LIVE && !await window.SAHRA_SEND(f, $('#dlgErr'), {name:f.n.value, contact:v, how:f.how.value, unit:id})) return;
  $('#dlgOkText').textContent = st !== 'a' ? T('An advisor will get back to you about Apartment {0} within one working day.', id) : T(`An advisor will send you the price of Apartment {0} and agree a ${f.how.value === 'viewing' ? 'viewing time' : 'time for your video tour'} within one working day.`, id);
  f.hidden = true; $('#dlgOk').hidden = false; $('#dlgDone').focus(); });
addEventListener('keydown', e => { if(e.key !== 'Escape' || $('#dlg').open || goingBack) return;
  if(!EX.view.hidden) leaveView(); else if(state.unit) deselect(); else if(state.view !== 'tower') closeExplorer(); });

addEventListener('keydown', e => { if(state.view !== 'floor' || state.unit || EX.root.hidden || $('#dlg').open || !TR_.root.hidden) return;
  if(e.key === 'ArrowUp'){ e.preventDefault(); changeFloor(1); } else if(e.key === 'ArrowDown'){ e.preventDefault(); changeFloor(-1); } });

/* routing */
function fromHash(pop){
  const h = location.hash.slice(1), p = Object.fromEntries(h.split('&').filter(Boolean).map(s => s.split('=')));
  if(p.unit){ const f = +p.unit.split('.')[0]; const u = DATA[f]?.find(x => x.id === p.unit);
    if(u){ if(state.view === 'tower'){ state.floor = f; state.view = 'floor'; openExplorer(true); }
      else if(state.floor !== f){ state.floor = f; renderFloor(); }
      const v = history.state?.view;
      if(state.unit !== u) selectUnit(u, true); else if(!v) closeView();
      if(v && (EX.view.hidden || mode !== v)) openView(v, true);
      return; } }
  if(p.floor && DATA[p.floor]){ const f = +p.floor;
    if(state.view === 'tower'){ state.floor = f; state.view = 'floor'; openExplorer(true); return; }
    if(state.unit) deselect(true);
    if(state.floor !== f){ state.floor = f; renderFloor(); floorPanel(); } return; }
  if(pop && state.view !== 'tower') closeExplorer(true);
}
addEventListener('popstate', () => { goingBack = false; const t = history.state?.tour; if(!TR_.root.hidden && !t) tourShut(); fromHash(true); if(t) tourOpen(0, true); });
addEventListener('resize', () => { layoutTower(); if(!EX.root.hidden){ layoutFloor(); if(state.unit) zoomTo(state.unit); if(!EX.view.hidden && mode === '3d'){ sizeU(); fitU(); } else if(!EX.view.hidden && mode === '2d') showUnitStage(); } });
{ const o = new ResizeObserver(() => layoutTower()); o.observe(TW.sec); o.observe($('.tw-lead')); o.observe(TW.chips); }
$('#t').addEventListener('change', e => { e.target.dataset.own = 1; });
drawTower(); layoutTower(); waveOpen();
if(/floor=|unit=/.test(location.hash)){   // opened from a link: focus moves for screen readers, the ring waits for the first key
  const de = document.documentElement, off = () => { de.classList.remove('from-link'); removeEventListener('keydown', off, true); removeEventListener('pointerdown', off, true); };
  de.classList.add('from-link'); addEventListener('keydown', off, true); addEventListener('pointerdown', off, true);
  fromHash(false);
}
window.__res = {load3D, U3:() => U, DATA, state, flyIn, MAP, LAYOUT, selectUnit, openView, closeView, changeFloor, info:() => U && {calls:U.r.info.render.calls, geo:U.r.info.memory.geometries, tex:U.r.info.memory.textures}};

/* ---------------- show-home walk-through (photo tour) ---------------- */
const TOUR = [
  {k:'great',   n:'Great room',       p:[8.9,7.0], l:[5.6,0.2], tags:[['Calacatta marble island',.46,.79],['Bouclé sofa',.64,.6],['Glass globe pendants',.28,.3],['Open water view',.43,.46]]},
  {k:'dining',  n:'Kitchen & dining', p:[4.9,0.9], l:[8.9,6.4], tags:[['Marble kitchen',.4,.44],['Walnut dining table',.82,.6],['Bouclé sofa',.63,.7],['Oak entrance door',.16,.36]]},
  {k:'terrace', n:'Terrace',          p:[4.6,-0.75], l:[14,-1.6], tags:[['Teak loungers',.46,.6],['Frameless glass balustrade',.86,.62],['Lagoon view',.72,.38],['Travertine deck',.42,.88]]},
  {k:'bedroom', n:'Main bedroom',     p:[3.8,4.3], l:[0.8,1.6], tags:[['Linen bedding',.55,.6],['Sheer linen curtains',.12,.38],['Lagoon-facing glass',.3,.52],['Oak wardrobe',.92,.42]]},
];
const TR_ = {root:$('#tour'), i:-1, busy:false, pan:0};
function tourBuild(){
  const r = TR_.root; if(r.dataset.built) return; r.dataset.built = 1;
  $('#tourImgs').innerHTML = TOUR.map((v, i) => `<figure class="tr-shot" data-i="${i}"><img src="img/real/${v.k}.webp?r=3" alt="${T('{0}, show apartment', T(v.n))}" draggable="false"></figure>`).join('');
  $('#tourSteps').innerHTML = TOUR.map((v, i) => `<button data-i="${i}" aria-label="${T(v.n)}"><b>${i + 1}</b><span>${T(v.n)}</span></button>`).join('');
  $$('#tourSteps button').forEach(b => b.onclick = () => tourGo(+b.dataset.i));
  const svg = $('#tourPlan'), L = LAYOUT.L15; svg.setAttribute('viewBox', `-.6 -2.1 ${L.W + 1.2} 10.7`);
  const mx = drawHome(svg, TEMPLATE.find(t => t.k === '05'), {furn:true});
  TOUR.forEach((v0, i) => { const v = {p:[mx(v0.p[0]), v0.p[1]], l:[mx(v0.l[0]), v0.l[1]]};
    const g = el('g', {class:'tr-cam', 'data-i':i, transform:`translate(${v.p[0]} ${v.p[1]})`}, svg);
    const a = Math.atan2(v.l[1] - v.p[1], v.l[0] - v.p[0]), s = .55, R = 2.6;
    el('path', {class:'cone', d:`M0 0L${R*Math.cos(a - s)} ${R*Math.sin(a - s)}A${R} ${R} 0 0 1 ${R*Math.cos(a + s)} ${R*Math.sin(a + s)}Z`}, g);
    el('circle', {r:.42}, g); const t = el('text', {y:.15, 'text-anchor':'middle', 'font-size':.42}, g); t.textContent = i + 1;
    g.addEventListener('click', () => tourGo(i));
  });
  let x0 = null, p0 = 0;
  const st = $('#tourImgs');
  st.addEventListener('pointerdown', e => { x0 = e.clientX; p0 = TR_.pan; st.setPointerCapture(e.pointerId); st.classList.add('drag'); });
  st.addEventListener('pointermove', e => { if(x0 === null) return; TR_.pan = Math.max(-1, Math.min(1, p0 + (e.clientX - x0) / (innerWidth * .35))); tourPan(); });
  const up = () => { x0 = null; st.classList.remove('drag'); };
  st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
  const from = () => TR_.want ?? TR_.i;
  $('#tourPrev').onclick = () => tourGo((from() + TOUR.length - 1) % TOUR.length);
  $('#tourNext').onclick = () => tourGo((from() + 1) % TOUR.length);
  $('#tourClose').onclick = tourClose;
  $('#tourPlay').hidden = RM; $('#tourPlay').onclick = () => { AUTO.on = !AUTO.on; $('#tourPlay').classList.toggle('off', !AUTO.on); $('#tourPlay').setAttribute('aria-label', T(AUTO.on ? 'Pause the walk-through' : 'Play the walk-through')); };
  $('#tourBook').onclick = () => { if(TR_.closing) return; TR_.after = EX.root.hidden ? () => setTimeout(toVisit, 80) : () => $('#req').focus(); tourClose(); };
}
function toVisit(){   // called a moment after "back": the browser first restores the old scroll position
  interest('Three bedrooms'); const s = $('#visit'), l = window.__lenis;
  l ? l.scrollTo(s, {offset:-70}) : s.scrollIntoView(); $('#form [name=how]:checked').focus({preventScroll:true});
}
function tourPan(){ const f = $(`.tr-shot[data-i="${TR_.i}"]`); if(f) f.style.setProperty('--pan', (TR_.pan * 6).toFixed(2) + '%'); }
function tourUI(i){
  const v = TOUR[i];
  $('#tourName').textContent = T(v.n); $('#tourIdx').textContent = String(i + 1).padStart(2, '0');
  $$('#tourSteps button').forEach(b => b.setAttribute('aria-current', +b.dataset.i === i));
  $$('#tourPlan .tr-cam').forEach(g => g.classList.toggle('on', +g.dataset.i === i));
  $('#tourTags').innerHTML = v.tags.map(([t, x, y]) => `<span class="tr-tag" data-x="${(-8 + x*116).toFixed(1)}" style="top:${(-4 + y*108).toFixed(1)}%">${T(t)}</span>`).join(''); tagsIn();
  // last room: the next step. Opened from an apartment, it leads back to that apartment's own button, so only where a viewing is on offer
  $('#tourBook').hidden = i !== TOUR.length - 1 || !(EX.root.hidden || state.unit?.st === 'a');
  const g = G(); if(g && !RM){ g.fromTo('#tourName', {yPercent:100, opacity:0}, {yPercent:0, opacity:1, duration:.7, ease:'power3.out'});
    if(v.tags.length) g.fromTo('.tr-tag', {y:10, opacity:0}, {y:0, opacity:1, duration:.5, stagger:.12, delay:.7, ease:'power2.out'}); }
}
/* the walk goes on by itself: 6 s in a room, 9 s in the last one, which has the button. It waits while the visitor looks around or is on that button */
const AUTO = {on:!RM, t:0, then:0, raf:0};
function tourTick(now){
  AUTO.raf = 0; if(TR_.root.hidden || TR_.closing) return;
  const dt = Math.min(.1, Math.max(0, (now - AUTO.then)/1000)), stay = TR_.i === TOUR.length - 1 ? 9 : 6; AUTO.then = now;
  if(AUTO.on && !TR_.busy && !document.hidden && !$('#tourImgs').classList.contains('drag') && !$('#tourBook').matches(':hover,:focus-visible')) AUTO.t += dt;
  $('#tourSteps [aria-current="true"]')?.style.setProperty('--t', Math.min(1, AUTO.t/stay).toFixed(3));
  if(AUTO.t >= stay) tourGo((TR_.i + 1) % TOUR.length);
  AUTO.raf = requestAnimationFrame(tourTick);
}
function tourGo(i, instant){
  if(TR_.busy){ TR_.want = i; return; }   // pressed during the change: go there right after it
  if(i === TR_.i && !instant) return;
  const prev = $(`.tr-shot[data-i="${TR_.i}"]`), next = $(`.tr-shot[data-i="${i}"]`);
  TR_.i = i; TR_.pan = 0; AUTO.t = 0; tourUI(i);
  const g = G();
  if(instant || RM || !g || !prev){ $$('.tr-shot').forEach(f => f.classList.toggle('on', f === next)); tourPan(); kenBurns(next); return; }
  TR_.busy = true; next.classList.add('on'); next.style.zIndex = 2; prev.style.zIndex = 1;
  // "walk": the old room rushes past the camera, the new one settles in
  g.timeline({onComplete:() => { prev.classList.remove('on'); prev.style.zIndex = next.style.zIndex = ''; g.set(prev, {clearProps:'transform,filter,opacity'}); TR_.busy = false; const w = TR_.want; TR_.want = null; if(w != null && w !== TR_.i && !TR_.closing) tourGo(w); else kenBurns(next); }})
    .fromTo(prev, {scale:1, filter:'blur(0px) brightness(1)'}, {scale:1.2, filter:'blur(14px) brightness(1.1)', duration:.9, ease:'power2.in'}, 0)
    .fromTo(next, {opacity:0, scale:1.14, filter:'blur(16px)'}, {opacity:1, scale:1, filter:'blur(0px)', duration:1.1, ease:'power3.out'}, .35);
  tourPan();
}
/* a label near the edge is moved in so that 16 px stay free */
function tagsIn(){ const W = $('#tourTags').clientWidth; $$('.tr-tag').forEach(t => { const h = t.offsetWidth/2 + 16; if(W) t.style.left = Math.max(h, Math.min(W - h, parseFloat(t.dataset.x)/100*W)) + 'px'; }); }
addEventListener('resize', tagsIn);
let _kb;
function kenBurns(f){ const g = G(); if(!g || RM || !f) return; _kb && _kb.kill(); _kb = g.fromTo(f.querySelector('img'), {scale:1.06}, {scale:1.13, duration:18, ease:'none', yoyo:true, repeat:-1}); }
function tourOpen(i = 0, fromPop){
  if(!TR_.root.hidden) return;
  TR_.from = document.activeElement; if(!fromPop) history.pushState({tour:1}, '', location.href);
  tourBuild(); const r = TR_.root; r.hidden = false; lockScroll(true);
  TR_.i = -1; TR_.want = null; tourGo(i, true); if(!RM && !AUTO.raf){ AUTO.then = performance.now(); AUTO.raf = requestAnimationFrame(tourTick); }
  const g = G(); if(g && !RM) g.fromTo(r, {clipPath:'inset(46% 46% 46% 46% round 24px)'}, {clipPath:'inset(0% 0% 0% 0% round 0px)', duration:1.1, ease:'power4.inOut'});
  EX.root.inert = true; $('#tourClose').focus();
}
// "back" in the browser closes the tour first, then the apartment under it
function tourClose(){ if(TR_.closing) return; if(history.state && history.state.tour) history.back(); else tourShut(); }
function tourShut(){
  if(TR_.closing) return; TR_.closing = true;
  const r = TR_.root, g = G(); _kb && _kb.kill();
  const done = () => { TR_.closing = false; r.hidden = true; EX.root.inert = false; if(EX.root.hidden) lockScroll(false); const next = TR_.after; TR_.after = null; if(next) next(); else TR_.from?.focus?.({preventScroll:true}); };
  if(g && !RM) g.to(r, {clipPath:'inset(46% 46% 46% 46% round 24px)', duration:.7, ease:'power3.in', onComplete:() => { g.set(r, {clearProps:'clipPath'}); done(); }}); else done();
}
addEventListener('keydown', e => { if(TR_.root.hidden) return;
  if(e.key === 'Escape'){ e.stopImmediatePropagation(); tourClose(); }
  else if(e.key === 'ArrowRight') $('#tourNext').click(); else if(e.key === 'ArrowLeft') $('#tourPrev').click();
  else if(/^[1-4]$/.test(e.key)) tourGo(+e.key - 1); }, true);
document.addEventListener('click', e => { const b = e.target.closest('[data-tour]'); if(!b) return; e.preventDefault(); tourOpen(+b.dataset.tour || 0); });
if(history.state?.tour) tourOpen(0, true);   // page reloaded inside the tour
window.__tour = {open:tourOpen, go:tourGo, TR_};

/* ---------------- the tower in parts: the page scrolls, the camera goes from the top floors to the ground ---------------- */
(() => {
  const $ = (s, c = document) => c.querySelector(s), sec = $('#parts'); if(!sec) return;
  const pic = $('.pt-pic', sec), cam = $('.pt-cam', sec), svg = $('svg', cam), li = [...sec.querySelectorAll('li')], F = MAP.tower.floors;
  const Z = li.map(e => { const [a, b] = (e.dataset.f || '').split('-').map(Number);
    const up = F[b], lo = F[a]; return {a, b, box:[...up.slice(0, 3), ...lo.slice(3)], x:.633, y:(up[1][1] + lo[4][1])/2}; });
  svg.innerHTML = Z.map(z => { const d = 'M' + z.box.map(q => q.join(' ')).join('L') + 'Z'; return `<g><path class="d" fill-rule="evenodd" d="M0 0H1V1H0Z${d}"/><path class="o" vector-effect="non-scaling-stroke" d="${d}"/></g>`; }).join('');
  const KIND = [['Studio', '{0} studio'], ['1 bed', '{0} one-bed'], ['2 bed', '{0} two-bed'], ['3 bed', '{0} three-bed']];
  li.forEach((e, i) => { const z = Z[i];
    const all = FLOORS.filter(f => f >= z.a && f <= z.b), free = all.flatMap(f => DATA[f]).filter(u => u.st === 'a'), top = Math.max(...(free.length ? free.map(u => u.floor) : all));
    $('.n', e).innerHTML = free.length ? T('{0} available: {1}', free.length, KIND.map(([t, k]) => [free.filter(u => u.type === t).length, k]).filter(x => x[0]).map(([n, k], j, a) => `<span class="nw">${T(k === '{0} studio' && n > 1 ? '{0} studios' : k, n)}${j < a.length - 1 ? ',' : ''}</span>`).join(' ')) : T('Fully reserved');
    const b = document.createElement('button'); b.className = 'btn light'; b.innerHTML = `${T('Plans of floor {0}', top)} <span aria-hidden="true">→</span>`; b.onclick = () => { opener = b; filter = 'all'; drawTower(); flyIn(top, 'near'); }; $('.in', e).append(b); });
  if(RM) return;
  sec.classList.add('live'); let cur = -1, ask = 0;
  const run = () => (sec.offsetHeight - pic.parentNode.offsetHeight), go = i => { const y = sec.getBoundingClientRect().top + scrollY + run()*(i + .5)/li.length, l = window.__lenis; l ? l.scrollTo(y, {duration:.9}) : scrollTo({top:y, behavior:'smooth'}); };
  const heads = li.map((e, i) => { const h = $('h3', e), b = document.createElement('button'); b.type = 'button'; b.append(...h.childNodes); h.append(b); $('.d', e).id = 'pt' + i; b.setAttribute('aria-controls', 'pt' + i); b.onclick = () => go(i); return b; });
  const look = () => { const w = pic.offsetWidth, h = pic.offsetHeight, z = Z[cur], slim = innerWidth <= 900 && innerHeight > 500, base = Math.max((slim ? 2.5 : 1.8)*h, w/TR[0]*TR[1]), bw = base*TR[0]/TR[1], s = Math.max(z.b - z.a > 5 ? (slim ? .72 : .84) : 1, w/bw, h/base), at = innerHeight <= 500 ? .77 : innerWidth > 900 ? .7 : .5, mid = h/2;
    cam.style.width = bw + 'px'; cam.style.height = base + 'px'; const c = (v, lo) => Math.min(0, Math.max(lo, v)); cam.style.transform = `translate3d(${c(w*at - z.x*bw*s, w - bw*s)}px,${c(mid - z.y*base*s, h - base*s)}px,0) scale(${s})`; };
  const show = i => { if(i === cur) return; cur = i; li.forEach((e, k) => { e.classList.toggle('on', k === i); heads[k].setAttribute('aria-expanded', k === i); svg.children[k].classList.toggle('on', k === i); }); look(); };
  const draw = () => { ask = 0; const p = -sec.getBoundingClientRect().top/Math.max(1, run()); show(Math.max(0, Math.min(li.length - 1, Math.floor(p*li.length)))); };
  const plan = () => { ask ||= requestAnimationFrame(draw); };
  addEventListener('scroll', plan, {passive:true}); new ResizeObserver(() => { if(cur >= 0) look(); plan(); }).observe(pic); draw();
})();
/* ---------------- home types (cards) ---------------- */
(function homeTypes(){
  const NAME = {'Studio':'Studio','1 bed':'One bedroom','2 bed':'Two bedrooms','3 bed':'Three bedrooms'};
  const LETTER = {'Studio':'Type S','1 bed':'Type A','2 bed':'Type B','3 bed':'Type C'};
  $$('#flats .card[data-k]').forEach(c => {
    const t = TEMPLATE.find(x => x.k === c.dataset.k), type = t.type, L = LAYOUT[t.lay];
    const same = TEMPLATE.filter(x => x.type === type), nets = same.map(x => x.net), bal = same.map(x => +(x.W*1.5).toFixed(1));
    const rng = a => Math.min(...a) === Math.max(...a) ? `${Math.min(...a)}` : `${Math.min(...a)}–${Math.max(...a)}`;
    const [big, ...next] = L.rooms.slice().sort((a, b) => b[3]*b[4] - a[3]*a[4]), room = (r, c = '') => `<li${c}><span>${T(r[0])}</span><span>${N((r[3]*r[4]).toFixed(1))} ${M2}</span></li>`;
    const sides = [...new Set(same.map(x => T(x.side === 'S' ? 'Lagoon & park' : 'City')))].reduce((a, b) => T('{0} or {1}', a, b[0].toLowerCase() + b.slice(1)));
    const avail = FLOORS.reduce((n, f) => n + DATA[f].filter(u => u.type === type && u.st === 'a').length, 0);
    const show = t.k === '05';
    c.insertAdjacentHTML('beforeend', `<div class="txt"><div><p class="eyebrow">${T(LETTER[type])}</p><h3 class="serif">${T(NAME[type])}</h3><p class="from">${T('from {0} · illustrative price', aed(FROM[type]))}</p>
      <ul><li><span>${T('Net area')}</span><span>${rng(nets)} ${M2}</span></li>${room(big)}${next.slice(0, 2).map(r => room(r, ' class="more"')).join('')}<li><span>${T('Balcony')}</span><span>${rng(bal).replace(/[\d.]+/g, N)} ${M2}</span></li><li><span>${T('View')}</span><span>${sides}</span></li></ul><p class="gross">${T('Room areas are gross')}</p></div>
      <div><p class="avail">${T('{0} available now', avail)}</p><div class="cta-row"><a href="#choose" class="btn" data-pick="${type}">${T('See them on the tower')}</a>${show ? `<button class="btn ghost" data-tour="0">${T('Walk the show home')}</button>` : ''}</div></div></div>
      <div class="plan"><img class="ph" loading="lazy" src="img/real/${c.dataset.img}.webp?r=3" alt="${T('{0} interior', T(NAME[type]))}"><svg class="lp" viewBox="-.6 -2 ${L.W + 1.2} 10.6" role="img" aria-label="${T('{0} plan', T(NAME[type]))}"></svg></div>`);
    const sv = c.querySelector('svg.lp'); sv.style.width = `min(46%, ${Math.round(250*(L.W+1.2)/10.6)}px)`; drawHome(sv, t, {furn:true});
  });
  window.ScrollTrigger?.refresh();   // cards were empty until now, so every position below them has moved
  document.addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if(!b) return; e.preventDefault();
    filter = b.dataset.pick; drawTower(); const l = window.__lenis; l ? l.scrollTo(0, {duration:1.4}) : scrollTo({top:0, behavior:'smooth'}); });
})();
/* №54: scroll anchoring back on once the page has its full height and the browser has restored the scroll position */
(() => { const on = () => setTimeout(() => document.documentElement.classList.remove('loading'), 800);
  document.readyState === 'complete' ? on() : addEventListener('load', on, {once:true}); })();
})();
