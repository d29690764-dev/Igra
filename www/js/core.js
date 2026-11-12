// www/js/core.js
// Константы, утилиты, генератор случайностей, дизеринг, растровый шрифт,
// процедурный звук, сохранение прогресса, клавиатура и сенсорное управление.
'use strict';
const VW=480,VH=270,TILE=16,RW=40,RH=26,K='#000000',W='#ffffff',G='#39ff6a';
const cv=document.getElementById('screen'),ctx=cv.getContext('2d',{alpha:false});
ctx.imageSmoothingEnabled=false;
const $=function(id){return document.getElementById(id);};
const clamp=function(v,a,b){return v<a?a:(v>b?b:v);};
const lerp=function(a,b,t){return a+(b-a)*t;};
const sgn=function(v){return v<0?-1:(v>0?1:0);};
const dist=function(a,b,c,d){const x=a-c,y=b-d;return Math.sqrt(x*x+y*y);};
let SEED=1;
function srand(s){SEED=(s>>>0)||1;}
function rnd(){SEED=(SEED+0x6D2B79F5)>>>0;let t=SEED;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;}
function ri(a,b){return a+Math.floor(rnd()*(b-a+1));}
function pick(a){return a[Math.floor(rnd()*a.length)];}
function hash2(x,y){let h=Math.imul(x,374761393)+Math.imul(y,668265263);h=Math.imul(h^(h>>>13),1274126177);return(h^(h>>>16))>>>0;}

/* ---- дизеринг: три цвета, оттенки собираются узором 4x4 ---- */
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
function mkpat(a,b,lvl){const c=document.createElement('canvas');c.width=4;c.height=4;const x=c.getContext('2d');
 if(a){x.fillStyle=a;x.fillRect(0,0,4,4);}x.fillStyle=b;
 for(let i=0;i<16;i++){if(BAYER[i]<lvl)x.fillRect(i&3,i>>2,1,1);}return ctx.createPattern(c,'repeat');}
const P={g1:mkpat(K,G,1),g2:mkpat(K,G,3),g3:mkpat(K,G,6),g4:mkpat(K,G,10),g5:mkpat(K,G,13),
 w1:mkpat(K,W,1),w2:mkpat(K,W,3),w3:mkpat(K,W,6),w4:mkpat(K,W,10),w5:mkpat(K,W,13)};
const PT={k2:mkpat(null,K,4),k3:mkpat(null,K,8),k4:mkpat(null,K,12),k5:mkpat(null,K,14),
 w1:mkpat(null,W,1),w8:mkpat(null,W,9),g1:mkpat(null,G,1),g2:mkpat(null,G,3),g3:mkpat(null,G,5)};
const FADE=[];for(let i=0;i<17;i++)FADE.push(mkpat(null,K,i));

/* ---- растровый шрифт 5x7 ---- */
const F={' ':[0,0,0,0,0,0,0],'0':[14,17,19,21,25,17,14],'1':[4,12,4,4,4,4,14],'2':[14,17,1,2,4,8,31],
'3':[31,2,4,2,1,17,14],'4':[2,6,10,18,31,2,2],'5':[31,16,30,1,1,17,14],'6':[6,8,16,30,17,17,14],
'7':[31,1,2,4,8,8,8],'8':[14,17,17,14,17,17,14],'9':[14,17,17,15,1,2,12],'.':[0,0,0,0,0,12,12],
',':[0,0,0,0,12,4,8],':':[0,12,12,0,12,12,0],'!':[4,4,4,4,4,0,4],'?':[14,17,1,2,4,0,4],
'-':[0,0,0,31,0,0,0],'+':[0,4,4,31,4,4,0],'/':[1,1,2,4,8,16,16],'(':[2,4,8,8,8,4,2],')':[8,4,2,2,2,4,8],
'%':[17,18,4,4,8,9,17],'*':[0,10,4,31,4,10,0],'^':[4,14,21,4,4,4,4],
'А':[14,17,17,31,17,17,17],'Б':[31,16,16,30,17,17,30],'В':[30,17,17,30,17,17,30],'Г':[31,16,16,16,16,16,16],
'Д':[6,10,10,10,10,31,17],'Е':[31,16,16,30,16,16,31],'Ё':[10,0,31,16,30,16,31],'Ж':[21,21,21,14,21,21,21],
'З':[30,1,1,14,1,1,30],'И':[17,17,19,21,25,17,17],'Й':[10,4,17,19,21,25,17],'К':[17,18,20,24,20,18,17],
'Л':[7,9,9,9,9,9,17],'М':[17,27,21,21,17,17,17],'Н':[17,17,17,31,17,17,17],'О':[14,17,17,17,17,17,14],
'П':[31,17,17,17,17,17,17],'Р':[30,17,17,30,16,16,16],'С':[14,17,16,16,16,17,14],'Т':[31,4,4,4,4,4,4],
'У':[17,17,17,15,1,1,14],'Ф':[4,14,21,21,21,14,4],'Х':[17,17,10,4,10,17,17],'Ц':[18,18,18,18,18,31,1],
'Ч':[17,17,17,15,1,1,1],'Ш':[21,21,21,21,21,21,31],'Щ':[21,21,21,21,21,31,1],'Ъ':[24,8,8,14,9,9,14],
'Ы':[17,17,17,25,21,21,25],'Ь':[16,16,16,30,17,17,30],'Э':[14,17,1,7,1,17,14],'Ю':[18,21,21,29,21,21,18],
'Я':[15,17,17,15,5,9,17]};
const ALIAS={A:'А',B:'В',C:'С',E:'Е',H:'Н',K:'К',M:'М',O:'О',P:'Р',T:'Т',X:'Х',Y:'У'};
function tw(s,sc){return String(s).length*6*sc-sc;}
function txt(s,x,y,col,sc,align){sc=sc||1;s=String(s);
 if(align==='center')x=Math.round(x-tw(s,sc)/2);else if(align==='right')x=Math.round(x-tw(s,sc));
 x=Math.round(x);y=Math.round(y);ctx.fillStyle=col||W;
 for(let i=0;i<s.length;i++){let ch=s[i].toUpperCase();if(ALIAS[ch])ch=ALIAS[ch];const g=F[ch]||F['?'];
  for(let r=0;r<7;r++){const row=g[r];if(!row)continue;
   for(let b=0;b<5;b++){if(row&(1<<(4-b)))ctx.fillRect(x+i*6*sc+b*sc,y+r*sc,sc,sc);}}}}
function txtS(s,x,y,col,sc,align){sc=sc||1;txt(s,x+sc,y+sc,K,sc,align);txt(s,x,y,col,sc,align);}

/* ---- звук: дрон леса, ветер, колокольчики и эффекты ---- */
const A={ctx:null,master:null,on:true,nb:null,bell:200,ready:false};
function aInit(){if(A.ctx)return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 try{A.ctx=new AC();}catch(e){return;}
 A.master=A.ctx.createGain();A.master.gain.value=A.on?0.55:0;A.master.connect(A.ctx.destination);
 const len=Math.floor(A.ctx.sampleRate*1.2);A.nb=A.ctx.createBuffer(1,len,A.ctx.sampleRate);
 const d=A.nb.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
 const lp=A.ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=420;
 const dg=A.ctx.createGain();dg.gain.value=0.10;lp.connect(dg);dg.connect(A.master);
 [55,82.4,110.5].forEach(function(f,i){const o=A.ctx.createOscillator();o.type=i===2?'sine':'triangle';o.frequency.value=f;
  const g=A.ctx.createGain();g.gain.value=i===2?0.2:0.42;o.connect(g);g.connect(lp);o.start();
  const l=A.ctx.createOscillator();l.type='sine';l.frequency.value=0.05+i*0.031;
  const lg=A.ctx.createGain();lg.gain.value=1.6+i;l.connect(lg);lg.connect(o.frequency);l.start();});
 const src=A.ctx.createBufferSource();src.buffer=A.nb;src.loop=true;
 const bp=A.ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=680;bp.Q.value=1.1;
 const wg=A.ctx.createGain();wg.gain.value=0.05;src.connect(bp);bp.connect(wg);wg.connect(A.master);src.start();
 const wl=A.ctx.createOscillator();wl.type='sine';wl.frequency.value=0.07;
 const wlg=A.ctx.createGain();wlg.gain.value=380;wl.connect(wlg);wlg.connect(bp.frequency);wl.start();A.ready=true;}
function aResume(){if(A.ctx&&A.ctx.state==='suspended')A.ctx.resume();}
function tone(f0,f1,dur,type,vol,delay){if(!A.ctx||!A.on)return;const t=A.ctx.currentTime+(delay||0);
 const o=A.ctx.createOscillator(),g=A.ctx.createGain();o.type=type||'square';
 o.frequency.setValueAtTime(Math.max(20,f0),t);
 if(f1&&f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
 g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(vol,t+0.006);
 g.gain.exponentialRampToValueAtTime(0.0006,t+dur);o.connect(g);g.connect(A.master);o.start(t);o.stop(t+dur+0.03);}
function nz(dur,vol,f0,f1,q){if(!A.ctx||!A.on||!A.nb)return;const t=A.ctx.currentTime;
 const s=A.ctx.createBufferSource();s.buffer=A.nb;const bp=A.ctx.createBiquadFilter();bp.type='bandpass';bp.Q.value=q||1.4;
 bp.frequency.setValueAtTime(f0,t);bp.frequency.exponentialRampToValueAtTime(Math.max(40,f1),t+dur);
 const g=A.ctx.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.0005,t+dur);
 s.connect(bp);bp.connect(g);g.connect(A.master);s.start(t);s.stop(t+dur+0.02);}
const SFX={jump:function(){tone(300,560,0.13,'square',0.16);},
 djump:function(){tone(420,760,0.15,'triangle',0.16);nz(0.16,0.1,900,2400);},
 dash:function(){nz(0.22,0.2,2200,300,0.9);tone(180,90,0.18,'sawtooth',0.08);},
 slash:function(){nz(0.11,0.17,2600,700,1.8);tone(760,300,0.08,'triangle',0.07);},
 hit:function(){nz(0.1,0.22,1400,260,1.2);tone(200,110,0.1,'square',0.13);},
 kill:function(){nz(0.26,0.22,900,120,0.8);tone(150,60,0.28,'sawtooth',0.1);},
 hurt:function(){tone(340,70,0.34,'sawtooth',0.22);nz(0.24,0.16,700,160);},
 spore:function(){tone(880,1500,0.09,'sine',0.13);},
 heal:function(){tone(520,780,0.16,'sine',0.16);tone(780,1170,0.22,'sine',0.12,0.09);},
 door:function(){tone(160,320,0.18,'sine',0.12);nz(0.2,0.07,400,1400);},
 fire:function(){[262,330,392,523].forEach(function(f,i){tone(f,f,0.5,'sine',0.11,i*0.09);});},
 burst:function(){tone(120,900,0.28,'sawtooth',0.18);nz(0.36,0.24,300,3000,0.7);},
 bounce:function(){tone(240,700,0.16,'square',0.16);},
 wall:function(){nz(0.08,0.09,1800,900);},
 boss:function(){tone(90,42,1.1,'sawtooth',0.26);nz(1,0.18,220,90,0.6);},
 die:function(){[440,330,262,175,110].forEach(function(f,i){tone(f,f*0.7,0.4,'triangle',0.16,i*0.13);});},
 win:function(){[262,330,392,523,659,784].forEach(function(f,i){tone(f,f,0.45,'triangle',0.14,i*0.11);});},
 ui:function(){tone(660,880,0.05,'square',0.09);},lock:function(){tone(180,120,0.12,'square',0.1);},
 bell:function(){const f=pick([392,466,523,622,698]);tone(f,f,1.6,'sine',0.055);tone(f*2,f*2,1.1,'sine',0.02,0.02);}};
function vibe(ms){if(save.cfg.vibe&&navigator.vibrate){try{navigator.vibrate(ms);}catch(e){}}}

/* ---- сохранение, сложности, постоянные улучшения ---- */
const SKEY='sporecloak.save.v1';
const DEF={myc:0,up:{hp:0,dmg:0,dash:0,jump:0,luck:0},depth:1,wins:0,runs:0,best:0,cfg:{diff:1,sound:1,vibe:1,touch:1,shake:1}};
function copy(o){return JSON.parse(JSON.stringify(o));}
function load(){try{const raw=localStorage.getItem(SKEY);if(raw){const s=JSON.parse(raw),b=copy(DEF);
 b.myc=s.myc|0;b.depth=Math.max(1,s.depth|0||1);b.wins=s.wins|0;b.runs=s.runs|0;b.best=s.best|0;
 if(s.up)for(const k in b.up)b.up[k]=clamp(s.up[k]|0,0,9);
 if(s.cfg)for(const k in b.cfg){if(s.cfg[k]!==undefined)b.cfg[k]=s.cfg[k];}return b;}}catch(e){}return copy(DEF);}
let save=load();
function persist(){try{localStorage.setItem(SKEY,JSON.stringify(save));}catch(e){}}
const DIFF=[{n:'РОСТОК',hp:6,ehp:0.8,cnt:0.8,rev:true,myc:0.7,d:'6 масок. Смерть возвращает к костру, но сжигает четверть спор.'},
{n:'ШЛЯПКА',hp:5,ehp:1,cnt:1,rev:false,myc:1,d:'5 масок. Смерть завершает забег. Половина спор становится мицелием.'},
{n:'ГНИЛЬ',hp:4,ehp:1.45,cnt:1.35,rev:false,myc:1.7,d:'4 маски, живучие и многочисленные твари. Мицелия +70%.'}];
const UPG=[{id:'hp',n:'ТОЛСТАЯ ШЛЯПКА',d:'+1 маска здоровья навсегда',max:3,ic:'cap',cost:function(l){return 25+l*30;}},
{id:'dmg',n:'ТОЧЕННЫЙ СЕРП',d:'+1 урон серпа навсегда',max:2,ic:'sickle',cost:function(l){return 70+l*80;}},
{id:'dash',n:'ТЕНЬ ПОДЛЕСКА',d:'Рывок есть с первой комнаты',max:1,ic:'dash',cost:function(){return 60;}},
{id:'jump',n:'ЛЁГКИЕ СПОРЫ',d:'Двойной прыжок с первой комнаты',max:1,ic:'wing',cost:function(){return 110;}},
{id:'luck',n:'ЖАДНАЯ ГРИБНИЦА',d:'+25% собранных спор',max:3,ic:'spore',cost:function(l){return 35+l*35;}}];

/* ---- ввод ---- */
const BTN={left:0,right:0,up:0,down:0,jump:0,atk:0,dash:0,spec:0},PREV={},EDGE={};
for(const k in BTN){PREV[k]=0;EDGE[k]=0;}
const KEYMAP={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',
Space:'jump',KeyK:'jump',KeyZ:'jump',KeyJ:'atk',KeyX:'atk',ShiftLeft:'dash',ShiftRight:'dash',KeyL:'dash',KeyC:'dash',KeyI:'spec',KeyV:'spec'};
window.addEventListener('keydown',function(e){if(e.repeat){if(KEYMAP[e.code])e.preventDefault();return;}
 aInit();aResume();const m=KEYMAP[e.code];if(m){BTN[m]=1;e.preventDefault();}
 if(e.code==='Escape'){togglePause();e.preventDefault();}
 if(e.code==='KeyM'){toggleMap();e.preventDefault();}
 if(e.code==='Enter'&&(mode==='title'||mode==='dead'))startRun();},{passive:false});
window.addEventListener('keyup',function(e){const m=KEYMAP[e.code];if(m){BTN[m]=0;e.preventDefault();}},{passive:false});
window.addEventListener('blur',function(){for(const k in BTN)BTN[k]=0;});
function readEdges(){for(const k in BTN){EDGE[k]=BTN[k]&&!PREV[k]?1:0;PREV[k]=BTN[k];}}
(function(){const st=$('stick'),knob=$('knob');let id=-1,cx=0,cy=0,r=1;
 function set(dx,dy){BTN.left=dx<-0.3?1:0;BTN.right=dx>0.3?1:0;BTN.up=dy<-0.42?1:0;BTN.down=dy>0.42?1:0;
  knob.style.transform='translate('+Math.round(dx*r*0.55)+'px,'+Math.round(dy*r*0.55)+'px)';}
 function move(e){let dx=(e.clientX-cx)/r,dy=(e.clientY-cy)/r;const m=Math.sqrt(dx*dx+dy*dy);
  if(m>1){dx/=m;dy/=m;}set(dx,dy);}
 st.addEventListener('pointerdown',function(e){aInit();aResume();id=e.pointerId;st.setPointerCapture(id);
  const b=st.getBoundingClientRect();cx=b.left+b.width/2;cy=b.top+b.height/2;r=b.width/2;move(e);e.preventDefault();});
 st.addEventListener('pointermove',function(e){if(e.pointerId===id){move(e);e.preventDefault();}});
 function up(e){if(e.pointerId===id){id=-1;set(0,0);}}
 st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
 const map={bJump:'jump',bAtk:'atk',bDash:'dash',bSpec:'spec'};
 Object.keys(map).forEach(function(bid){const el=$(bid),key=map[bid];
  el.addEventListener('pointerdown',function(e){aInit();aResume();BTN[key]=1;el.classList.add('on');el.setPointerCapture(e.pointerId);e.preventDefault();});
  const rel=function(e){BTN[key]=0;el.classList.remove('on');if(e)e.preventDefault();};
  el.addEventListener('pointerup',rel);el.addEventListener('pointercancel',rel);
  el.addEventListener('lostpointercapture',function(){BTN[key]=0;el.classList.remove('on');});});})();
