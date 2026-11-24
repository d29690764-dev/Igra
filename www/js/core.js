// www/js/core.js — ранняя раскладка на весь экран, безопасный доступ к DOM, ловушка ошибок,
// константы, палитра, шум, звук по биомам, сохранение, ввод, плавающий джойстик.
'use strict';

/* ---------- 1. КАРКАС ВИДИМ ВСЕГДА, даже если остальные модули не загрузились ---------- */
(function shell(){
 const s=document.createElement('style');s.id='shellStyle';
 s.textContent=
 'html,body{margin:0;padding:0;height:100%;background:#0d1a18;overflow:hidden}'+
 '#stage{position:fixed!important;inset:0!important;width:100%!important;height:100%!important;'+
 'display:flex;align-items:center;justify-content:center;'+
 'background:radial-gradient(120% 90% at 50% 0%,#1a3129 0%,#0d1a18 62%,#070f0d 100%)}'+
 '#frame{position:absolute!important;inset:0!important;width:100%;height:100%;overflow:hidden;'+
 'background:#0d1a18;border-radius:0;box-shadow:none}'+
 '#screen{display:block;width:100%;height:100%}'+
 '#shampDiag{position:fixed;left:10px;bottom:10px;z-index:999;max-width:min(560px,92vw);'+
 'font:700 12px/1.45 Nunito,system-ui,sans-serif;color:#f7f2e2;'+
 'background:linear-gradient(160deg,rgba(22,40,31,.97),rgba(11,22,18,.97));'+
 'border:2px solid #f5c455;border-radius:12px;padding:10px 34px 10px 12px;'+
 'box-shadow:0 12px 30px rgba(0,0,0,.55);display:none}'+
 '#shampDiag.on{display:block}'+
 '#shampDiag b{color:#f5c455;letter-spacing:.08em;display:block;margin-bottom:4px}'+
 '#shampDiag i{color:#b6e08c;font-style:normal;display:block;opacity:.85;margin-top:3px}'+
 '#shampDiag button{position:absolute;top:6px;right:6px;width:22px;height:22px;border-radius:7px;'+
 'border:2px solid #5fa85c;background:#0d1a18;color:#b6e08c;font:700 12px Nunito,sans-serif;cursor:pointer}'+
 '#shampDiag button:hover{background:#5fa85c;color:#0d1a18}'+
 '*{scrollbar-width:thin;scrollbar-color:#5fa85c #0f1f1a}'+
 '*::-webkit-scrollbar{width:10px;height:10px}'+
 '*::-webkit-scrollbar-track{background:#0f1f1a;border-radius:8px}'+
 '*::-webkit-scrollbar-thumb{background:linear-gradient(#5fa85c,#3e7d4c);border-radius:8px;border:2px solid #0f1f1a}'+
 '*::-webkit-scrollbar-thumb:hover{background:#b6e08c}';
 document.head.appendChild(s);
 function fit(){
  const st=document.getElementById('stage'),f=document.getElementById('frame');
  const w=window.innerWidth||document.documentElement.clientWidth||960;
  const h=window.innerHeight||document.documentElement.clientHeight||540;
  if(st){st.style.width=w+'px';st.style.height=h+'px';}
  if(f){f.style.width=w+'px';f.style.height=h+'px';}
 }
 fit();
 window.addEventListener('resize',fit);
 window.addEventListener('orientationchange',function(){setTimeout(fit,150);setTimeout(fit,600);});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fit);
 window.__shampFit=fit;
 window.__shampErrors=[];
 function panel(){
  let p=document.getElementById('shampDiag');
  if(p)return p;
  p=document.createElement('div');p.id='shampDiag';
  const b=document.createElement('button');b.textContent='✕';b.title='Скрыть';
  b.onclick=function(){p.classList.remove('on');};
  p.appendChild(b);
  const t=document.createElement('div');t.id='shampDiagBody';p.appendChild(t);
  document.body.appendChild(p);return p;
 }
 window.__shampFail=function(msg,src,line){
  const key=msg+'|'+src+'|'+line;
  if(window.__shampErrors.indexOf(key)>=0)return;
  window.__shampErrors.push(key);
  if(window.__shampErrors.length>4)return;
  try{
   const p=panel(),body=document.getElementById('shampDiagBody');
   const row=document.createElement('div');
   row.innerHTML='<b>ЛЕС СПОТЫКНУЛСЯ</b>'+String(msg).slice(0,180)+
    (src?'<i>'+String(src).split('/').slice(-2).join('/')+(line?':'+line:'')+'</i>':'');
   body.appendChild(row);p.classList.add('on');
  }catch(e){}
 };
 window.addEventListener('error',function(e){
  if(e&&e.message)window.__shampFail(e.message,e.filename,e.lineno);
  else if(e&&e.target&&e.target.tagName==='SCRIPT')
   window.__shampFail('Не загрузился модуль',(e.target.src||''),0);
 },true);
 window.addEventListener('unhandledrejection',function(e){
  const r=e&&e.reason;window.__shampFail((r&&r.message)||String(r),'promise',0);
 });
})();

/* ---------- 2. БЕЗОПАСНЫЙ DOM: отсутствующий узел не роняет загрузку ---------- */
const __stub={};
const $=function(id){
 const el=document.getElementById(id);
 if(el)return el;
 if(!__stub[id]){const c=document.createElement('canvas');c.width=8;c.height=8;__stub[id]=c;}
 return __stub[id];
};

/* ---------- 3. КОНСТАНТЫ И ЭКРАН ---------- */
let VW=960,VH=540;
const TILE=32,RW=80,RH=48,ART=2,MAXVW=1440,CH=512;
const cv=document.getElementById('screen'),ctx=cv.getContext('2d',{alpha:false});
let RQ=1,RS=1,LASTVW=0,LASTVH=0;
const PIXEL_BUDGET=620000;
const clamp=function(v,a,b){return v<a?a:(v>b?b:v);};
const lerp=function(a,b,t){return a+(b-a)*t;};
const sgn=function(v){return v<0?-1:(v>0?1:0);};
const dist=function(a,b,c,d){const x=a-c,y=b-d;return Math.sqrt(x*x+y*y);};
const TAU=Math.PI*2;
function applyViewport(){
 const w=Math.max(320,window.innerWidth||960),h=Math.max(240,window.innerHeight||540);
 let ar=w/h;if(ar<1.2)ar=1.2;
 let vw,vh;
 if(ar<=MAXVW/540){vh=540;vw=Math.round(540*ar);}
 else{vw=MAXVW;vh=Math.round(MAXVW/ar);}
 VW=clamp(vw,640,MAXVW);VH=clamp(vh,320,540);
 const qf=clamp(RQ,.5,1.6),pf=(typeof PERF!=='undefined'&&PERF.res)?PERF.res:1;
 RS=clamp(Math.sqrt(PIXEL_BUDGET*qf*qf*pf*pf/(VW*VH)),.45,1.5);
 const bw=Math.max(2,Math.round(VW*RS)),bh=Math.max(2,Math.round(VH*RS));
 if(cv.width!==bw||cv.height!==bh){cv.width=bw;cv.height=bh;}
 if(window.__shampFit)window.__shampFit();
 ctx.imageSmoothingEnabled=true;
 const changed=(VW!==LASTVW||VH!==LASTVH);LASTVW=VW;LASTVH=VH;
 if(typeof amb!=='undefined'){
  const target=clamp(Math.round(VW*VH/6400),50,140);
  while(amb.length<target)amb.push({x:Math.random()*VW,y:Math.random()*VH,s:.2+Math.random()*.7,ph:Math.random()*99,sz:Math.random()<.25?3:2});
  while(amb.length>target)amb.pop();
  if(changed)for(let i=0;i<amb.length;i++){amb[i].x=Math.random()*VW;amb[i].y=Math.random()*VH;}}
 if(typeof TERR!=='undefined')TERR.dirty=true;
}
function setQuality(q){RQ=clamp(+q||1,.5,1.6);applyViewport();}
let SEED=1;
function srand(s){SEED=(s>>>0)||1;}
function rnd(){SEED=(SEED+0x6D2B79F5)>>>0;let t=SEED;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;}
function ri(a,b){return a+Math.floor(rnd()*(b-a+1));}
function pick(a){return a[Math.floor(rnd()*a.length)];}
function hash2(x,y){let h=Math.imul(x,374761393)+Math.imul(y,668265263);h=Math.imul(h^(h>>>13),1274126177);return(h^(h>>>16))>>>0;}
function mk(w,h){
 const W=Math.max(1,Math.min(4096,Math.round(isFinite(w)?w:1)));
 const H=Math.max(1,Math.min(4096,Math.round(isFinite(h)?h:1)));
 const c=document.createElement('canvas');c.width=W;c.height=H;
 const g=c.getContext('2d');g.imageSmoothingEnabled=true;return{c:c,g:g};}
function rr(g,x,y,w,h,r){
 if(!isFinite(x)||!isFinite(y)||!isFinite(w)||!isFinite(h))return;
 w=Math.max(0,w);h=Math.max(0,h);r=Math.max(0,Math.min(isFinite(r)?r:0,Math.min(w,h)/2));
 g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);
 g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
function ell(g,x,y,rx,ry){
 if(!isFinite(x)||!isFinite(y))return;
 g.beginPath();g.ellipse(x,y,Math.max(.4,isFinite(rx)?rx:.4),Math.max(.4,isFinite(ry)?ry:.4),0,0,TAU);}
function vgrad(g,x,y,h,c1,c2){
 const q=g.createLinearGradient(x,y,x,y+(isFinite(h)?h:1));
 q.addColorStop(0,c1);q.addColorStop(1,c2);return q;}
function hex2rgb(h){return [parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];}
function rgba(h,a){const c=hex2rgb(h);return 'rgba('+c[0]+','+c[1]+','+c[2]+','+a+')';}
function mixHex(a,b,t){const A2=hex2rgb(a),B2=hex2rgb(b);
 return 'rgb('+Math.round(A2[0]+(B2[0]-A2[0])*t)+','+Math.round(A2[1]+(B2[1]-A2[1])*t)+','+Math.round(A2[2]+(B2[2]-A2[2])*t)+')';}
function lat(ix,iy,per,sd){const x=((ix%per)+per)%per,y=((iy%per)+per)%per;return (hash2(x+sd*131,y+sd*71)%10000)/10000;}
function pnoise(x,y,per,sd){
 const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
 const ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);
 const a=lat(ix,iy,per,sd),b=lat(ix+1,iy,per,sd),c=lat(ix,iy+1,per,sd),d=lat(ix+1,iy+1,per,sd);
 return (a+(b-a)*ux)+((c+(d-c)*ux)-(a+(b-a)*ux))*uy;}
function fbm(x,y,per,sd,oct){let v=0,amp=.5,f=1,norm=0;
 for(let o=0;o<oct;o++){v+=pnoise(x*f,y*f,per*f,sd+o*17)*amp;norm+=amp;amp*=.5;f*=2;}
 return v/norm;}
const NPAT={};
function noisePat(key,per,oct,sd,lo,hi,grain){
 if(NPAT[key])return NPAT[key];
 const N=256,o=mk(N,N),g=o.g,img=g.createImageData(N,N),d=img.data;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const u=x/N*per,v=y/N*per;
  let n=fbm(u,v,per,sd,oct);
  if(grain)n=n*.72+fbm(u*4,v*4,per*4,sd+91,2)*.28;
  const t=(n-.5)*2,i=(y*N+x)*4;
  if(t>=0){d[i]=255;d[i+1]=255;d[i+2]=245;d[i+3]=Math.round(t*hi);}
  else{d[i]=8;d[i+1]=14;d[i+2]=10;d[i+3]=Math.round(-t*lo);}}
 g.putImageData(img,0,0);
 NPAT[key]=ctx.createPattern(o.c,'repeat');return NPAT[key];}

/* ---------- ПАЛИТРА ---------- */
const PAL={ink:'#16241d',ink2:'#24382c',ink3:'#3a5443',cream:'#f7f2e2',cream2:'#e8dfc6',cream3:'#cfc2a2',
 bark:'#5b4632',bark2:'#7a6047',bark3:'#9c8163',moss:'#3e7d4c',moss2:'#5fa85c',moss3:'#8ccb78',
 leaf:'#b6e08c',leaf2:'#d6efb2',gold:'#f5c455',amber:'#e8963c',spore:'#79f2b4',glow:'#c8ffe2',
 danger:'#d9503f',steel:'#c9d6cf',violet:'#8f7bd6'};
const BIOMES=[
{id:'roots',skyTop:'#0b1614',skyBot:'#173229',sun:'#2f6b52',far:'#1a352d',mid:'#22443a',near:'#2b5145',fore:'#0e1f1a',
 soil1:'#4a3f2e',soil2:'#241d16',soil3:'#63553d',grass1:'#2f6b45',grass2:'#3f8a55',grass3:'#63b473',
 accent:'#79f2b4',fog:'#1d3b33',light:.62,ray:.10,pollen:'#79f2b4',sky2:'#12261f'},
{id:'under',skyTop:'#b9d7de',skyBot:'#ece5cb',sun:'#fff2c6',far:'#a3bfa8',mid:'#719c74',near:'#4b7c56',fore:'#2c563a',
 soil1:'#7a6244',soil2:'#42352a',soil3:'#9c8158',grass1:'#3e7d4c',grass2:'#5fa85c',grass3:'#8ccb78',
 accent:'#a8e06a',fog:'#d3e2d0',light:1,ray:.20,pollen:'#f7f2e2',sky2:'#d8e6d4'},
{id:'canopy',skyTop:'#a4d6ef',skyBot:'#f6f1d9',sun:'#fff8d6',far:'#c2dac7',mid:'#96c390',near:'#6da669',fore:'#4a8b54',
 soil1:'#8b7350',soil2:'#53422f',soil3:'#ad9268',grass1:'#57994f',grass2:'#7fc46a',grass3:'#b6e08c',
 accent:'#ffd479',fog:'#eaf5e4',light:1.18,ray:.30,pollen:'#fff3c4',sky2:'#cfe9f2'}];
function biomeOf(gy){return gy>0?0:(gy<0?2:1);}

/* ---------- ЗВУК ---------- */
const SCALES=[[196,233,262,311,349],[294,330,392,440,523],[392,440,523,587,659,784]];
const A={ctx:null,master:null,on:true,nb:null,bell:200,ready:false,bi:1,lp:null,wbp:null,dg:null,scale:SCALES[1]};
function aInit(){if(A.ctx)return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 try{A.ctx=new AC();}catch(e){return;}
 A.master=A.ctx.createGain();A.master.gain.value=A.on?.5:0;A.master.connect(A.ctx.destination);
 const len=Math.floor(A.ctx.sampleRate*1.2);A.nb=A.ctx.createBuffer(1,len,A.ctx.sampleRate);
 const d=A.nb.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
 A.lp=A.ctx.createBiquadFilter();A.lp.type='lowpass';A.lp.frequency.value=520;
 A.dg=A.ctx.createGain();A.dg.gain.value=.085;A.lp.connect(A.dg);A.dg.connect(A.master);
 [65.4,98,130.8,196].forEach(function(f,i){const o=A.ctx.createOscillator();o.type=i>1?'sine':'triangle';o.frequency.value=f;
  const g=A.ctx.createGain();g.gain.value=i>1?.16:.3;o.connect(g);g.connect(A.lp);o.start();
  const l=A.ctx.createOscillator();l.type='sine';l.frequency.value=.04+i*.027;
  const lg=A.ctx.createGain();lg.gain.value=1.2+i;l.connect(lg);lg.connect(o.frequency);l.start();});
 const src=A.ctx.createBufferSource();src.buffer=A.nb;src.loop=true;
 A.wbp=A.ctx.createBiquadFilter();A.wbp.type='bandpass';A.wbp.frequency.value=900;A.wbp.Q.value=.9;
 const wg=A.ctx.createGain();wg.gain.value=.04;src.connect(A.wbp);A.wbp.connect(wg);wg.connect(A.master);src.start();
 const wl=A.ctx.createOscillator();wl.type='sine';wl.frequency.value=.06;
 const wlg=A.ctx.createGain();wlg.gain.value=420;wl.connect(wlg);wlg.connect(A.wbp.frequency);wl.start();
 A.ready=true;aSetBiome(A.bi);}
function aSetBiome(bi){
 A.bi=bi;A.scale=SCALES[clamp(bi,0,2)];
 if(!A.ready)return;
 const t=A.ctx.currentTime;
 const lp=[300,520,900][bi],wind=[520,900,1500][bi],vol=[.10,.085,.062][bi];
 A.lp.frequency.cancelScheduledValues(t);A.lp.frequency.setTargetAtTime(lp,t,1.4);
 A.wbp.frequency.cancelScheduledValues(t);A.wbp.frequency.setTargetAtTime(wind,t,1.4);
 A.dg.gain.cancelScheduledValues(t);A.dg.gain.setTargetAtTime(vol,t,1.4);}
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
 chain:function(n){const f=440*Math.pow(1.0595,Math.min(24,n*3));
  tone(f,f*1.5,.16,'triangle',.13);tone(f*2,f*2,.1,'sine',.05,.03);},
 stumpWind:function(){tone(150,300,.42,'sawtooth',.13);nz(.4,.09,300,900,.8);},
 stumpSlam:function(){tone(120,44,.5,'sawtooth',.24);nz(.44,.24,700,90,.7);},
 stumpStun:function(){[660,520,440,392].forEach(function(f,i){tone(f,f*.86,.2,'triangle',.11,i*.08);});},
 stumpRoar:function(){tone(84,52,.8,'sawtooth',.2);nz(.7,.15,260,120,.6);},
 mini:function(){[196,262,311,392].forEach(function(f,i){tone(f,f,.6,'triangle',.14,i*.13);});nz(.7,.12,200,90,.5);},
 bell:function(){const f=pick(A.scale);tone(f,f,1.8,'sine',.05);tone(f*2,f*2,1.2,'sine',.018,.02);}};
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
 if(e.code==='Escape'){if(typeof togglePause==='function')togglePause();e.preventDefault();}
 if(e.code==='KeyM'){if(typeof toggleMap==='function')toggleMap();e.preventDefault();}
 if(e.code==='Enter'){if(typeof dialogue!=='undefined'&&dialogue)advDialogue();
  else if(mode==='title'||mode==='dead')startRun();}},{passive:false});
window.addEventListener('keyup',function(e){const m=KEYMAP[e.code];if(m){BTN[m]=0;e.preventDefault();}},{passive:false});
window.addEventListener('blur',function(){for(const k in BTN)BTN[k]=0;stickRelease();});
function readEdges(){for(const k in BTN){EDGE[k]=BTN[k]&&!PREV[k]?1:0;PREV[k]=BTN[k];}}

/* ---------- ПЛАВАЮЩИЙ ДЖОЙСТИК ---------- */
const STK={el:null,knob:null,zone:null,id:-1,cx:0,cy:0,r:90,size:180,restX:0,restY:0,on:false,
 fl:0,ft:0,fw:0,fh:0,lastW:0,lastH:0};
const PADG={sx:0,sy:0,sr:90,ax:0,ay:0,ar:90,ok:false};
function stickStyle(){
 if(document.getElementById('stickStyle'))return;
 const s=document.createElement('style');s.id='stickStyle';
 s.textContent=
 '.ov,.tb,#dlg,#pad #stick,#pad #acts .ab,.panel{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}'+
 '.ov{background:rgba(7,16,13,.82)!important;background-image:'+
 'repeating-linear-gradient(45deg,rgba(121,242,180,.045) 0 2px,transparent 2px 5px),'+
 'radial-gradient(120% 90% at 50% 0%,rgba(62,125,76,.20),rgba(7,16,13,.88) 70%)!important}'+
 '.ov.clear{background:none!important;background-image:none!important}'+
 '#ovTitle{background:none!important;background-image:linear-gradient(90deg,rgba(7,16,13,.86) 0%,rgba(7,16,13,.5) 46%,rgba(7,16,13,0) 78%)!important}'+
 '.tb{background:linear-gradient(180deg,rgba(22,40,31,.94),rgba(11,22,18,.94))!important}'+
 '#dlg{background:linear-gradient(160deg,rgba(22,40,31,.97),rgba(11,22,18,.97))!important}'+
 '#pad #acts .ab{background:linear-gradient(180deg,rgba(20,36,28,.74),rgba(10,20,17,.74))!important}'+
 '#pad #zone{position:absolute;left:0;top:0;width:54%;height:100%;pointer-events:auto;touch-action:none;z-index:1}'+
 '#pad #stick{position:absolute;left:0;top:0;right:auto;bottom:auto;width:180px;height:180px;'+
 'margin-left:-90px;margin-top:-90px;pointer-events:none;z-index:2;opacity:.4;'+
 'border:2px solid rgba(182,224,140,.55);border-radius:50%;display:flex;align-items:center;justify-content:center;'+
 'background:radial-gradient(circle at 50% 40%,rgba(95,168,92,.30),rgba(13,26,24,.58) 72%);'+
 'box-shadow:0 0 0 1px rgba(9,20,17,.55),0 8px 22px rgba(0,0,0,.32);'+
 'will-change:transform,opacity;transform:translate3d(0,0,0) scale(.9);'+
 'transition:transform .26s cubic-bezier(.2,.85,.25,1),opacity .2s linear}'+
 '#pad #stick.on{border-color:rgba(200,255,226,.85);'+
 'background:radial-gradient(circle at 50% 38%,rgba(121,242,180,.34),rgba(13,26,24,.62) 72%);'+
 'transition:opacity .16s linear}'+
 '#pad #stick:before{content:"";position:absolute;inset:23%;border:2px dashed rgba(247,242,226,.22);border-radius:50%}'+
 '#pad #stick.on:before{border-color:rgba(247,242,226,.36)}'+
 '#pad #knob{width:38%;height:38%;border-radius:50%;border:2px solid #b6e08c;'+
 'background:radial-gradient(circle at 34% 28%,rgba(200,255,226,.85),rgba(62,125,76,.5));'+
 'box-shadow:0 0 16px rgba(121,242,180,.4),0 3px 9px rgba(0,0,0,.3);will-change:transform}'+
 '#pad #acts{transition:opacity .2s linear;will-change:opacity}';
 document.head.appendChild(s);}
function stickPlace(x,y){
 STK.cx=x;STK.cy=y;
 if(STK.el)STK.el.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0) scale('+(STK.on?1:.9)+')';}
function stickLayout(){
 const f=document.getElementById('frame');if(!f||!STK.el)return;
 const w=f.clientWidth||window.innerWidth,h=f.clientHeight||window.innerHeight;
 if(w===STK.lastW&&h===STK.lastH&&STK.size>0)return;
 STK.lastW=w;STK.lastH=h;
 const size=Math.round(clamp(Math.min(w,h)*.4725,182,294));
 STK.size=size;STK.r=size/2;
 STK.el.style.width=size+'px';STK.el.style.height=size+'px';
 STK.el.style.marginLeft=(-size/2)+'px';STK.el.style.marginTop=(-size/2)+'px';
 const m=size/2+6;
 STK.restX=clamp(w*.035+size/2,m,Math.max(m,w-m));
 STK.restY=clamp(h-h*.05-size/2,m,Math.max(m,h-m));
 stickPlace(STK.on?clamp(STK.cx,m,Math.max(m,w-m)):STK.restX,STK.on?clamp(STK.cy,m,Math.max(m,h-m)):STK.restY);
 PADG.ok=false;}
function padGeomRefresh(){
 const f=document.getElementById('frame'),a=document.getElementById('acts');if(!f||!a)return;
 const fr=f.getBoundingClientRect();
 STK.fl=fr.left;STK.ft=fr.top;STK.fw=fr.width;STK.fh=fr.height;
 const ar=a.getBoundingClientRect();
 if(ar.width>4){PADG.ax=ar.left+ar.width/2;PADG.ay=ar.top+ar.height/2;
  PADG.ar=Math.max(28,Math.max(ar.width,ar.height)*.72);PADG.ok=true;}}
function padGeom(){
 if(!PADG.ok)padGeomRefresh();
 PADG.sx=STK.fl+STK.cx;PADG.sy=STK.ft+STK.cy;PADG.sr=Math.max(28,STK.r*1.02);
 return PADG;}
function stickSet(dx,dy){
 BTN.left=dx<-.26?1:0;BTN.right=dx>.26?1:0;BTN.up=dy<-.38?1:0;BTN.down=dy>.38?1:0;
 if(STK.knob)STK.knob.style.transform='translate3d('+(dx*STK.r*.56).toFixed(1)+'px,'+(dy*STK.r*.56).toFixed(1)+'px,0)';}
function stickRelease(){
 if(STK.id===-1&&!STK.on)return;
 STK.id=-1;STK.on=false;
 if(STK.el)STK.el.classList.remove('on');
 stickSet(0,0);stickPlace(STK.restX,STK.restY);}
function stickTrack(e){
 let dx=(e.clientX-STK.fl-STK.cx)/STK.r,dy=(e.clientY-STK.ft-STK.cy)/STK.r;
 let L=Math.sqrt(dx*dx+dy*dy);
 if(L>1.16){const m=STK.size/2+6;
  const nx=clamp(e.clientX-STK.fl,m,Math.max(m,STK.fw-m)),ny=clamp(e.clientY-STK.ft,m,Math.max(m,STK.fh-m));
  stickPlace(lerp(STK.cx,nx,.4),lerp(STK.cy,ny,.4));
  dx=(e.clientX-STK.fl-STK.cx)/STK.r;dy=(e.clientY-STK.ft-STK.cy)/STK.r;
  L=Math.sqrt(dx*dx+dy*dy);}
 if(L>1){dx/=L;dy/=L;}
 stickSet(dx,dy);}
function
