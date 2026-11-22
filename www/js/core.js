// www/js/core.js — константы, палитра, утилиты, звук, сохранение, ввод + ПЛАВАЮЩИЙ ДЖОЙСТИК (+75%)
'use strict';
let VW=960,VH=540;
const TILE=32,RW=80,RH=48,ART=2,MAXVW=1440;
const cv=document.getElementById('screen'),ctx=cv.getContext('2d',{alpha:false});
let RQ=1,DPR=1;
function applyViewport(){
 const w=Math.max(320,window.innerWidth||960),h=Math.max(240,window.innerHeight||540);
 let ar=w/h;if(ar<1.2)ar=1.2;
 let vw,vh;
 if(ar<=MAXVW/540){vh=540;vw=Math.round(540*ar);}
 else{vw=MAXVW;vh=Math.round(MAXVW/ar);}
 VW=clamp(vw,640,MAXVW);VH=clamp(vh,320,900);
 DPR=Math.min(window.devicePixelRatio||1,1.75);
 cv.width=Math.max(2,Math.round(VW*RQ*DPR));cv.height=Math.max(2,Math.round(VH*RQ*DPR));
 const f=document.getElementById('frame');
 if(f){f.style.width=w+'px';f.style.height=h+'px';f.style.borderRadius='0';f.style.boxShadow='none';}
 ctx.imageSmoothingEnabled=true;
 if(typeof amb!=='undefined'){
  const target=clamp(Math.round(VW*VH/5200),70,190);
  while(amb.length<target)amb.push({x:Math.random()*VW,y:Math.random()*VH,s:.2+Math.random()*.7,ph:Math.random()*99,sz:Math.random()<.25?3:2});
  while(amb.length>target)amb.pop();
  for(let i=0;i<amb.length;i++){amb[i].x=Math.random()*VW;amb[i].y=Math.random()*VH;}}
 if(typeof stickLayout==='function')stickLayout();
}
function setQuality(q){RQ=clamp(+q||1,.5,1.6);applyViewport();}
const $=function(id){return document.getElementById(id);};
const clamp=function(v,a,b){return v<a?a:(v>b?b:v);};
const lerp=function(a,b,t){return a+(b-a)*t;};
const sgn=function(v){return v<0?-1:(v>0?1:0);};
const dist=function(a,b,c,d){const x=a-c,y=b-d;return Math.sqrt(x*x+y*y);};
const TAU=Math.PI*2;
let SEED=1;
function srand(s){SEED=(s>>>0)||1;}
function rnd(){SEED=(SEED+0x6D2B79F5)>>>0;let t=SEED;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;}
function ri(a,b){return a+Math.floor(rnd()*(b-a+1));}
function pick(a){return a[Math.floor(rnd()*a.length)];}
function hash2(x,y){let h=Math.imul(x,374761393)+Math.imul(y,668265263);h=Math.imul(h^(h>>>13),1274126177);return(h^(h>>>16))>>>0;}
function mk(w,h){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));
 const g=c.getContext('2d');g.imageSmoothingEnabled=true;return{c:c,g:g};}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function ell(g,x,y,rx,ry){g.beginPath();g.ellipse(x,y,Math.max(.4,rx),Math.max(.4,ry),0,0,TAU);}
function vgrad(g,x,y,h,c1,c2){const q=g.createLinearGradient(x,y,x,y+h);q.addColorStop(0,c1);q.addColorStop(1,c2);return q;}

/* ---------- ПАЛИТРА ---------- */
const PAL={ink:'#16241d',ink2:'#24382c',ink3:'#3a5443',cream:'#f7f2e2',cream2:'#e8dfc6',cream3:'#cfc2a2',
 bark:'#5b4632',bark2:'#7a6047',bark3:'#9c8163',moss:'#3e7d4c',moss2:'#5fa85c',moss3:'#8ccb78',
 leaf:'#b6e08c',leaf2:'#d6efb2',gold:'#f5c455',amber:'#e8963c',spore:'#79f2b4',glow:'#c8ffe2',
 danger:'#d9503f',steel:'#c9d6cf',violet:'#8f7bd6'};
const BIOMES=[
{id:'roots',skyTop:'#0b1614',skyBot:'#173229',sun:'#2f6b52',far:'#1a352d',mid:'#22443a',near:'#2b5145',fore:'#0e1f1a',
 soil1:'#403628',soil2:'#241d16',soil3:'#564934',grass1:'#2f6b45',grass2:'#3f8a55',grass3:'#63b473',
 accent:'#79f2b4',fog:'#1d3b33',light:.62,ray:.10,pollen:'#79f2b4',sky2:'#12261f'},
{id:'under',skyTop:'#b9d7de',skyBot:'#ece5cb',sun:'#fff2c6',far:'#a3bfa8',mid:'#719c74',near:'#4b7c56',fore:'#2c563a',
 soil1:'#6d583d',soil2:'#42352a',soil3:'#8d7452',grass1:'#3e7d4c',grass2:'#5fa85c',grass3:'#8ccb78',
 accent:'#a8e06a',fog:'#d3e2d0',light:1,ray:.20,pollen:'#f7f2e2',sky2:'#d8e6d4'},
{id:'canopy',skyTop:'#a4d6ef',skyBot:'#f6f1d9',sun:'#fff8d6',far:'#c2dac7',mid:'#96c390',near:'#6da669',fore:'#4a8b54',
 soil1:'#7f6849',soil2:'#53422f',soil3:'#a08863',grass1:'#57994f',grass2:'#7fc46a',grass3:'#b6e08c',
 accent:'#ffd479',fog:'#eaf5e4',light:1.18,ray:.30,pollen:'#fff3c4',sky2:'#cfe9f2'}];
function biomeOf(gy){return gy>0?0:(gy<0?2:1);}

/* ---------- ЗВУК ---------- */
const A={ctx:null,master:null,on:true,nb:null,bell:200,ready:false};
function aInit(){if(A.ctx)return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 try{A.ctx=new AC();}catch(e){return;}
 A.master=A.ctx.createGain();A.master.gain.value=A.on?.5:0;A.master.connect(A.ctx.destination);
 const len=Math.floor(A.ctx.sampleRate*1.2);A.nb=A.ctx.createBuffer(1,len,A.ctx.sampleRate);
 const d=A.nb.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
 const lp=A.ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=520;
 const dg=A.ctx.createGain();dg.gain.value=.085;lp.connect(dg);dg.connect(A.master);
 [65.4,98,130.8,196].forEach(function(f,i){const o=A.ctx.createOscillator();o.type=i>1?'sine':'triangle';o.frequency.value=f;
  const g=A.ctx.createGain();g.gain.value=i>1?.16:.3;o.connect(g);g.connect(lp);o.start();
  const l=A.ctx.createOscillator();l.type='sine';l.frequency.value=.04+i*.027;
  const lg=A.ctx.createGain();lg.gain.value=1.2+i;l.connect(lg);lg.connect(o.frequency);l.start();});
 const src=A.ctx.createBufferSource();src.buffer=A.nb;src.loop=true;
 const bp=A.ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=900;bp.Q.value=.9;
 const wg=A.ctx.createGain();wg.gain.value=.04;src.connect(bp);bp.connect(wg);wg.connect(A.master);src.start();
 const wl=A.ctx.createOscillator();wl.type='sine';wl.frequency.value=.06;
 const wlg=A.ctx.createGain();wlg.gain.value=420;wl.connect(wlg);wlg.connect(bp.frequency);wl.start();A.ready=true;}
function aResume(){if(A.ctx&&A.ctx.state==='suspended')A.ctx.resume();}
function tone(f0,f1,dur,type,vol,delay){if(!A.ctx||!A.on)return;const t=A.ctx.currentTime+(delay||0);
 const o=A.ctx.createOscillator(),g=A.ctx.createGain();o.type=type||'sine';
 o.frequency.setValueAtTime(Math.max(20,f0),t);
 if(f1&&f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.008);
 g.gain.exponentialRampToValueAtTime(.0005,t+dur);o.connect(g);g.connect(A.master);o.start(t);o.stop(t+dur+.03);}
function nz(dur,vol,f0,f1,q){if(!A.ctx||!A.on||!A.nb)return;const t=A.ctx.currentTime;
 const s=A.ctx.createBufferSource();s.buffer=A.nb;const bp=A.ctx.createBiquadFilter();bp.type='bandpass';bp.Q.value=q||1.4;
 bp.frequency.setValueAtTime(f0,t);bp.frequency.exponentialRampToValueAtTime(Math.max(40,f1),t+dur);
 const g=A.ctx.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0004,t+dur);
 s.connect(bp);bp.connect(g);g.connect(A.master);s.start(t);s.stop(t+dur+.02);}
const SFX={jump:function(){tone(320,600,.13,'triangle',.15);},
 djump:function(){tone(460,820,.16,'sine',.16);nz(.16,.08,1100,2600);},
 dash:function(){nz(.22,.17,2400,320,.9);tone(200,110,.18,'sine',.07);},
 slash:function(){nz(.1,.15,2800,800,1.9);tone(820,340,.08,'triangle',.06);},
 hit:function(){nz(.1,.2,1500,280,1.2);tone(220,120,.1,'square',.1);},
 kill:function(){nz(.26,.19,1000,140,.8);tone(170,70,.28,'sine',.1);},
 hurt:function(){tone(360,80,.34,'sawtooth',.19);nz(.24,.14,760,180);},
 spore:function(){tone(940,1580,.09,'sine',.12);},
 heal:function(){tone(560,840,.16,'sine',.15);tone(840,1260,.22,'sine',.11,.09);},
 door:function(){tone(180,360,.18,'sine',.11);nz(.2,.06,420,1500);},
 fire:function(){[294,370,440,587].forEach(function(f,i){tone(f,f,.55,'sine',.1,i*.09);});},
 burst:function(){tone(140,980,.28,'sawtooth',.16);nz(.36,.2,340,3200,.7);},
 bounce:function(){tone(260,760,.16,'triangle',.15);},
 wall:function(){nz(.08,.08,1900,950);},
 boss:function(){tone(96,46,1.1,'sawtooth',.23);nz(1,.16,240,100,.6);},
 die:function(){[494,392,311,208,131].forEach(function(f,i){tone(f,f*.7,.42,'triangle',.15,i*.13);});},
 win:function(){[294,370,440,587,740,880].forEach(function(f,i){tone(f,f,.5,'triangle',.13,i*.11);});},
 ui:function(){tone(700,940,.05,'sine',.08);},lock:function(){tone(190,130,.12,'square',.09);},
 talk:function(){tone(420+Math.random()*180,300,.05,'triangle',.05);},
 page:function(){nz(.14,.07,1600,600,.8);},
 bell:function(){const f=pick([440,523,587,659,784,880]);tone(f,f,1.8,'sine',.05);tone(f*2,f*2,1.2,'sine',.018,.02);}};
function vibe(ms){if(save.cfg.vibe&&navigator.vibrate){try{navigator.vibrate(ms);}catch(e){}}}

/* ---------- СОХРАНЕНИЕ ---------- */
const SKEY='shampignonus.save.v2',OLDKEY='sporecloak.save.v1';
const DEF={v:2,myc:0,up:{hp:0,dmg:0,dash:0,jump:0,luck:0},depth:1,wins:0,runs:0,best:0,
 lore:[],met:{},cfg:{diff:1,sound:1,vibe:1,touch:1,shake:1,qual:1}};
function copy(o){return JSON.parse(JSON.stringify(o));}
function normalize(s){const b=copy(DEF);if(!s||typeof s!=='object')return b;
 b.myc=s.myc|0;b.depth=Math.max(1,s.depth|0||1);b.wins=s.wins|0;b.runs=s.runs|0;b.best=s.best|0;
 if(s.up)for(const k in b.up)b.up[k]=clamp(s.up[k]|0,0,9);
 if(Array.isArray(s.lore))b.lore=s.lore.slice(0,60);
 if(s.met&&typeof s.met==='object')b.met=s.met;
 if(s.quest&&typeof s.quest==='object')b.quest=s.quest;
 if(s.cfg)for(const k in b.cfg){if(s.cfg[k]!==undefined)b.cfg[k]=s.cfg[k];}
 b.cfg.qual=clamp(+b.cfg.qual||1,.6,1.5);return b;}
function load(){try{
 const raw=localStorage.getItem(SKEY);if(raw)return normalize(JSON.parse(raw));
 const old=localStorage.getItem(OLDKEY);
 if(old){const m=normalize(JSON.parse(old));m.v=2;localStorage.setItem(SKEY,JSON.stringify(m));return m;}
}catch(e){}return copy(DEF);}
let save=load();
function persist(){try{localStorage.setItem(SKEY,JSON.stringify(save));}catch(e){}}
const QUALS=[{n:'ЭКОНОМ',v:.7},{n:'ОБЫЧНОЕ',v:1},{n:'ВЫСОКОЕ',v:1.4}];
const DIFF=[{n:'РОСТОК',hp:6,ehp:.8,cnt:.8,rev:true,myc:.7,d:'6 масок. Костёр возвращает тебя, но сжигает четверть спор.'},
{n:'ШЛЯПКА',hp:5,ehp:1,cnt:1,rev:false,myc:1,d:'5 масок. Смерть завершает забег. Половина спор становится мицелием.'},
{n:'ГНИЛЬ',hp:4,ehp:1.45,cnt:1.35,rev:false,myc:1.7,d:'4 маски, злые и многочисленные твари. Мицелия +70%.'}];
const UPG=[{id:'hp',n:'ТОЛСТАЯ ШЛЯПКА',d:'+1 маска здоровья навсегда',max:3,ic:'cap',cost:function(l){return 25+l*30;}},
{id:'dmg',n:'ТОЧЕННЫЙ СЕРП',d:'+1 урон серпа навсегда',max:2,ic:'sickle',cost:function(l){return 70+l*80;}},
{id:'dash',n:'ТЕНЬ ПОДЛЕСКА',d:'Паническое скольжение с первой комнаты',max:1,ic:'dash',cost:function(){return 60;}},
{id:'jump',n:'ЛЁГКИЕ СПОРЫ',d:'Гравитационный бунт с первой комнаты',max:1,ic:'wing',cost:function(){return 110;}},
{id:'luck',n:'ЖАДНАЯ ГРИБНИЦА',d:'+25% собранных спор',max:3,ic:'spore',cost:function(l){return 35+l*35;}}];

/* ---------- ВВОД ---------- */
const BTN={left:0,right:0,up:0,down:0,jump:0,atk:0,dash:0,spec:0},PREV={},EDGE={};
for(const k in BTN){PREV[k]=0;EDGE[k]=0;}
const KEYMAP={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',
Space:'jump',KeyK:'jump',KeyZ:'jump',KeyJ:'atk',KeyX:'atk',ShiftLeft:'dash',ShiftRight:'dash',KeyL:'dash',KeyC:'dash',KeyI:'spec',KeyV:'spec'};
window.addEventListener('keydown',function(e){if(e.repeat){if(KEYMAP[e.code])e.preventDefault();return;}
 aInit();aResume();const m=KEYMAP[e.code];if(m){BTN[m]=1;e.preventDefault();}
 if(e.code==='Escape'){togglePause();e.preventDefault();}
 if(e.code==='KeyM'){toggleMap();e.preventDefault();}
 if(e.code==='Enter'){if(dialogue)advDialogue();else if(mode==='title'||mode==='dead')startRun();}},{passive:false});
window.addEventListener('keyup',function(e){const m=KEYMAP[e.code];if(m){BTN[m]=0;e.preventDefault();}},{passive:false});
window.addEventListener('blur',function(){for(const k in BTN)BTN[k]=0;stickRelease();});
function readEdges(){for(const k in BTN){EDGE[k]=BTN[k]&&!PREV[k]?1:0;PREV[k]=BTN[k];}}

/* ---------- ПЛАВАЮЩИЙ ДЖОЙСТИК: база встаёт под палец, размер +75% ---------- */
const STK={el:null,knob:null,zone:null,id:-1,cx:0,cy:0,r:90,size:180,restX:0,restY:0,on:false,frame:null};
const PADG={sx:0,sy:0,sr:90,ax:0,ay:0,ar:90,ok:false};
function stickStyle(){
 if(document.getElementById('stickStyle'))return;
 const s=document.createElement('style');s.id='stickStyle';
 s.textContent=
 '#pad #zone{position:absolute;left:0;top:0;width:54%;height:100%;pointer-events:auto;touch-action:none;z-index:1}'+
 '#pad #stick{position:absolute;left:0;top:0;right:auto;bottom:auto;width:180px;height:180px;'+
 'margin-left:-90px;margin-top:-90px;pointer-events:none;z-index:2;opacity:.36;transform:scale(.9);'+
 'border:2px solid rgba(182,224,140,.55);border-radius:50%;display:flex;align-items:center;justify-content:center;'+
 'background:radial-gradient(circle at 50% 42%,rgba(95,168,92,.22),rgba(13,26,24,.44));'+
 'box-shadow:0 0 0 1px rgba(9,20,17,.5),0 10px 30px rgba(0,0,0,.35),0 0 34px rgba(121,242,180,.10) inset;'+
 'backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);'+
 'transition:left .26s cubic-bezier(.2,.85,.25,1),top .26s cubic-bezier(.2,.85,.25,1),opacity .2s ease,transform .2s cubic-bezier(.2,.9,.3,1.25)}'+
 '#pad #stick.on{opacity:1;transform:scale(1);transition:opacity .12s ease,transform .12s ease;'+
 'border-color:rgba(200,255,226,.8);box-shadow:0 0 0 1px rgba(9,20,17,.5),0 12px 34px rgba(0,0,0,.4),0 0 46px rgba(121,242,180,.20) inset}'+
 '#pad #stick:before{content:"";position:absolute;inset:23%;border:2px dashed rgba(247,242,226,.20);border-radius:50%}'+
 '#pad #stick.on:before{border-color:rgba(247,242,226,.34)}'+
 '#pad #knob{width:38%;height:38%;border-radius:50%;border:2px solid var(--leaf);'+
 'background:radial-gradient(circle at 34% 28%,rgba(200,255,226,.72),rgba(62,125,76,.42));'+
 'box-shadow:0 0 22px rgba(121,242,180,.45),0 4px 12px rgba(0,0,0,.35);transition:transform .07s linear}'+
 '#pad #stick.on #knob{transition:transform .03s linear}';
 document.head.appendChild(s);}
function stickPlace(x,y){STK.cx=x;STK.cy=y;if(STK.el){STK.el.style.left=x.toFixed(1)+'px';STK.el.style.top=y.toFixed(1)+'px';}}
function stickLayout(){
 const f=$('frame');if(!f||!STK.el)return;
 const r=f.getBoundingClientRect();STK.frame=r;
 const size=Math.round(clamp(Math.min(r.width,r.height)*.4725,182,294));
 STK.size=size;STK.r=size/2;
 STK.el.style.width=size+'px';STK.el.style.height=size+'px';
 STK.el.style.marginLeft=(-size/2)+'px';STK.el.style.marginTop=(-size/2)+'px';
 const m=size/2+6;
 STK.restX=clamp(r.width*.035+size/2,m,Math.max(m,r.width-m));
 STK.restY=clamp(r.height-r.height*.05-size/2,m,Math.max(m,r.height-m));
 if(!STK.on)stickPlace(STK.restX,STK.restY);
 else stickPlace(clamp(STK.cx,m,Math.max(m,r.width-m)),clamp(STK.cy,m,Math.max(m,r.height-m)));
 padGeomRefresh();}
function padGeomRefresh(){
 const f=$('frame'),a=$('acts');if(!f||!a)return;
 STK.frame=f.getBoundingClientRect();
 const ar=a.getBoundingClientRect();
 if(ar.width>4){PADG.ax=ar.left+ar.width/2;PADG.ay=ar.top+ar.height/2;
  PADG.ar=Math.max(28,Math.max(ar.width,ar.height)*.72);PADG.ok=true;}}
function padGeom(){
 if(!PADG.ok)padGeomRefresh();
 const fr=STK.frame||{left:0,top:0};
 PADG.sx=fr.left+STK.cx;PADG.sy=fr.top+STK.cy;PADG.sr=Math.max(28,STK.r*1.02);
 return PADG;}
function stickSet(dx,dy){
 BTN.left=dx<-.26?1:0;BTN.right=dx>.26?1:0;BTN.up=dy<-.38?1:0;BTN.down=dy>.38?1:0;
 if(STK.knob)STK.knob.style.transform='translate('+(dx*STK.r*.56).toFixed(1)+'px,'+(dy*STK.r*.56).toFixed(1)+'px)';}
function stickRelease(){
 STK.id=-1;STK.on=false;
 if(STK.el)STK.el.classList.remove('on');
 stickSet(0,0);
 if(STK.knob)STK.knob.style.transform='translate(0px,0px)';
 stickPlace(STK.restX,STK.restY);}
function stickTrack(e){
 const r=STK.frame||$('frame').getBoundingClientRect();
 let dx=(e.clientX-r.left-STK.cx)/STK.r,dy=(e.clientY-r.top-STK.cy)/STK.r;
 let L=Math.sqrt(dx*dx+dy*dy);
 if(L>1.16){const m=STK.size/2+6;
  const nx=clamp(e.clientX-r.left,m,Math.max(m,r.width-m)),ny=clamp(e.clientY-r.top,m,Math.max(m,r.height-m));
  stickPlace(lerp(STK.cx,nx,.4),lerp(STK.cy,ny,.4));
  dx=(e.clientX-r.left-STK.cx)/STK.r;dy=(e.clientY-r.top-STK.cy)/STK.r;
  L=Math.sqrt(dx*dx+dy*dy);}
 if(L>1){dx/=L;dy/=L;}
 stickSet(dx,dy);}
function stickInit(){
 stickStyle();
 const pad=$('pad');if(!pad)return;
 STK.el=$('stick');STK.knob=$('knob');
 if(!STK.el||!STK.knob)return;
 const z=document.createElement('div');z.id='zone';pad.insertBefore(z,STK.el);STK.zone=z;
 z.addEventListener('pointerdown',function(e){
  aInit();aResume();
  if(STK.id!==-1)return;
  STK.id=e.pointerId;try{z.setPointerCapture(e.pointerId);}catch(err){}
  const r=$('frame').getBoundingClientRect();STK.frame=r;
  const m=STK.size/2+6;
  stickPlace(clamp(e.clientX-r.left,m,Math.max(m,r.width-m)),clamp(e.clientY-r.top,m,Math.max(m,r.height-m)));
  STK.on=true;STK.el.classList.add('on');
  stickTrack(e);padGeomRefresh();e.preventDefault();});
 z.addEventListener('pointermove',function(e){if(e.pointerId===STK.id){stickTrack(e);e.preventDefault();}});
 const up=function(e){if(e.pointerId===STK.id||e.type==='lostpointercapture')stickRelease();};
 z.addEventListener('pointerup',up);z.addEventListener('pointercancel',up);
 z.addEventListener('lostpointercapture',up);
 stickLayout();}
(function(){
 const map={bJump:'jump',bAtk:'atk',bDash:'dash',bSpec:'spec'};
 Object.keys(map).forEach(function(bid){const el=$(bid);if(!el)return;const key=map[bid];
  el.addEventListener('pointerdown',function(e){aInit();aResume();BTN[key]=1;el.classList.add('on');
   try{el.setPointerCapture(e.pointerId);}catch(err){}e.preventDefault();});
  const rel=function(e){BTN[key]=0;el.classList.remove('on');if(e)e.preventDefault();};
  el.addEventListener('pointerup',rel);el.addEventListener('pointercancel',rel);
  el.addEventListener('lostpointercapture',function(){BTN[key]=0;el.classList.remove('on');});});})();
