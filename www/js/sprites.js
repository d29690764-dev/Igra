// www/js/sprites.js — запекание покадровых спрайтов: герой, твари, босс, NPC, объекты, иконки
'use strict';
function sheet(list,fw,fh,cols,fn){const rows=Math.ceil(list.length/cols),o=mk(cols*fw*ART,rows*fh*ART),g=o.g,map={};
 list.forEach(function(d,i){const cx=(i%cols)*fw*ART,cy=Math.floor(i/cols)*fh*ART;
  g.save();g.translate(cx,cy);g.scale(ART,ART);fn(g,d,i);g.restore();
  map[d.n]={sx:cx,sy:cy};});
 return{c:o.c,map:map,fw:fw,fh:fh};}
function blit(sh,name,x,y,w,h,flip,alpha){const f=sh.map[name];if(!f)return;
 ctx.save();if(alpha!==undefined)ctx.globalAlpha=alpha;
 ctx.translate(x+w/2,y+h);if(flip)ctx.scale(-1,1);
 ctx.drawImage(sh.c,f.sx,f.sy,sh.fw*ART,sh.fh*ART,-w/2,-h,w,h);ctx.restore();}

/* ---------- ГЕРОЙ: Шампиньонус ---------- */
function heroDraw(g,d){
 const P=d.p,ph=d.ph||0,cx=22,fy=54;
 let bob=0,lean=0,lA=0,lB=0,cl=0,capT=0,armA=null,eye=1;
 if(P==='idle'){bob=Math.sin(ph/4*TAU)*.9;cl=Math.sin(ph/4*TAU)*1.4;eye=ph===3?.15:1;}
 else if(P==='run'){const a=ph/8*TAU;bob=Math.abs(Math.sin(a))*1.8;lA=Math.sin(a)*6;lB=-lA;cl=Math.sin(a)*3.4;lean=2.4;capT=1;}
 else if(P==='jump'){bob=-2;lA=-4;lB=3;cl=-4;capT=-1;}
 else if(P==='fall'){bob=1;lA=3;lB=-3;cl=5;capT=1;}
 else if(P==='dash'){lean=7;cl=-8;lA=-6;lB=-2;capT=-3;bob=-1;}
 else if(P==='hurt'){lean=-5;cl=6;lA=4;lB=-4;eye=.3;}
 else if(P==='climb'){const a=ph/4*TAU;lA=Math.sin(a)*4;lB=-lA;cl=Math.sin(a)*1.6;bob=Math.sin(a)*.8;}
 else if(P==='land'){bob=3;cl=3;lA=2;lB=-2;}
 else if(P==='atkS'){armA=[-1.15,-.15,.95][ph]||0;lean=[-2,3,1][ph]||0;cl=[-3,5,2][ph]||0;}
 else if(P==='atkU'){armA=[-2.5,-1.7,-.9][ph]||0;bob=[1,-2,0][ph]||0;cl=[2,-4,1][ph]||0;}
 else if(P==='atkD'){armA=[.4,1.35,2.2][ph]||0;bob=[-2,2,1][ph]||0;cl=[-4,4,2][ph]||0;}
 g.save();g.translate(lean*.3,0);
 // плащ (задняя часть)
 const cg=g.createLinearGradient(cx-14,fy-34,cx+14,fy);
 cg.addColorStop(0,PAL.ink3);cg.addColorStop(.5,PAL.ink2);cg.addColorStop(1,PAL.ink);
 g.fillStyle=cg;g.beginPath();g.moveTo(cx-9,fy-32+bob);
 g.quadraticCurveTo(cx-17-cl,fy-18,cx-14-cl*1.3,fy-1);
 g.lineTo(cx-7,fy-5);g.lineTo(cx-1,fy);g.lineTo(cx+5,fy-5);
 g.lineTo(cx+13-cl*1.3,fy-1);g.quadraticCurveTo(cx+16-cl,fy-18,cx+9,fy-32+bob);
 g.closePath();g.fill();g.strokeStyle=PAL.ink;g.lineWidth=2.2;g.stroke();
 g.strokeStyle='rgba(182,224,140,.35)';g.lineWidth=1.6;g.beginPath();
 g.moveTo(cx-8,fy-30+bob);g.quadraticCurveTo(cx-14-cl,fy-18,cx-12-cl*1.2,fy-3);g.stroke();
 // ноги
 g.fillStyle=PAL.cream3;g.strokeStyle=PAL.ink;g.lineWidth=1.8;
 [[cx-6+lA,fy-7],[cx+1+lB,fy-7]].forEach(function(L){rr(g,L[0],L[1],5.4,8,2.4);g.fill();g.stroke();});
 // тело
 g.fillStyle=PAL.ink2;rr(g,cx-7,fy-34+bob,14,16,5);g.fill();
 // капюшон
 g.fillStyle=PAL.ink;g.beginPath();g.moveTo(cx-11,fy-33+bob);
 g.quadraticCurveTo(cx-13,fy-46+bob,cx,fy-47+bob);
 g.quadraticCurveTo(cx+13,fy-46+bob,cx+11,fy-33+bob);
 g.quadraticCurveTo(cx,fy-29+bob,cx-11,fy-33+bob);g.closePath();g.fill();
 g.strokeStyle=PAL.ink3;g.lineWidth=1.6;g.stroke();
 // лицо
 g.fillStyle='#0c1512';ell(g,cx+capT*.4,fy-38+bob,7.4,6);g.fill();
 g.fillStyle=PAL.glow;g.globalAlpha=.9;
 ell(g,cx-3+capT*.5,fy-38.5+bob,2.1,2.6*eye);g.fill();
 ell(g,cx+3.2+capT*.5,fy-38.5+bob,2.1,2.6*eye);g.fill();g.globalAlpha=1;
 g.fillStyle=PAL.spore;ell(g,cx-3+capT*.5,fy-38.5+bob,.9,1.1*eye);g.fill();ell(g,cx+3.2+capT*.5,fy-38.5+bob,.9,1.1*eye);g.fill();
 // шляпка
 const capY=fy-46+bob,capX=cx+capT;
 const kg=g.createRadialGradient(capX-5,capY-5,2,capX,capY,15);
 kg.addColorStop(0,PAL.cream);kg.addColorStop(.65,PAL.cream2);kg.addColorStop(1,PAL.cream3);
 g.fillStyle=kg;g.beginPath();g.moveTo(capX-14,capY+2);
 g.bezierCurveTo(capX-14,capY-10,capX+14,capY-10,capX+14,capY+2);
 g.quadraticCurveTo(capX,capY+6,capX-14,capY+2);g.closePath();g.fill();
 g.strokeStyle=PAL.ink;g.lineWidth=2.4;g.stroke();
 g.fillStyle='rgba(120,96,66,.30)';
 [[-7,-2,3],[2,-4,2.4],[8,-1,2.2],[-2,1,1.8]].forEach(function(s){ell(g,capX+s[0],capY+s[1],s[2],s[2]*.7);g.fill();});
 g.fillStyle='rgba(255,255,255,.55)';ell(g,capX-6,capY-4,4.6,2.2);g.fill();
 g.fillStyle='rgba(0,0,0,.22)';g.beginPath();g.moveTo(capX-13,capY+2);
 g.quadraticCurveTo(capX,capY+6,capX+13,capY+2);g.quadraticCurveTo(capX,capY+3,capX-13,capY+2);g.closePath();g.fill();
 // серп
 if(armA!==null){g.save();g.translate(cx+7,fy-28+bob);g.rotate(armA);
  g.strokeStyle=PAL.bark;g.lineWidth=3.4;g.beginPath();g.moveTo(0,0);g.lineTo(13,0);g.stroke();
  const bg2=g.createLinearGradient(10,-14,26,4);bg2.addColorStop(0,PAL.cream);bg2.addColorStop(1,PAL.steel);
  g.fillStyle=bg2;g.beginPath();g.moveTo(12,1);g.quadraticCurveTo(28,-4,24,-18);
  g.quadraticCurveTo(20,-6,11,-3);g.closePath();g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=1.8;g.stroke();
  g.strokeStyle=PAL.spore;g.lineWidth=1.4;g.beginPath();g.moveTo(13,0);g.quadraticCurveTo(27,-4,23.4,-17);g.stroke();
  g.restore();}
 g.restore();}
const HERO_LIST=[];
['idle','run','jump','fall','dash','hurt','climb','land'].forEach(function(p){
 const n=p==='idle'?4:(p==='run'?8:(p==='climb'?4:1));
 for(let i=0;i<n;i++)HERO_LIST.push({n:p+i,p:p,ph:i});});
['atkS','atkU','atkD'].forEach(function(p){for(let i=0;i<3;i++)HERO_LIST.push({n:p+i,p:p,ph:i});});
let HERO=null;

/* ---------- ТВАРИ ---------- */
function amanita(g,cx,by,cw,ch,sw,sh,p,spots,eyes,sq){
 g.fillStyle=PAL.cream2;rr(g,cx-sw/2,by-sh,sw,sh,sw*.3);g.fill();
 g.strokeStyle=PAL.ink;g.lineWidth=2;rr(g,cx-sw/2,by-sh,sw,sh,sw*.3);g.stroke();
 g.fillStyle='rgba(0,0,0,.16)';rr(g,cx-sw/2,by-sh*.35,sw,sh*.35,3);g.fill();
 const cy=by-sh+sq,rx=cw/2,ry=ch;
 const kg=g.createRadialGradient(cx-rx*.35,cy-ry*.5,2,cx,cy,rx);
 kg.addColorStop(0,PAL.cream);kg.addColorStop(.7,PAL.cream2);kg.addColorStop(1,PAL.cream3);
 g.fillStyle=kg;g.beginPath();g.moveTo(cx-rx,cy);
 g.bezierCurveTo(cx-rx,cy-ry*1.7,cx+rx,cy-ry*1.7,cx+rx,cy);
 g.quadraticCurveTo(cx,cy+ry*.35,cx-rx,cy);g.closePath();g.fill();
 g.strokeStyle=PAL.ink;g.lineWidth=2.4;g.stroke();
 g.fillStyle=p;for(let i=0;i<spots;i++){const a=(i/spots)*Math.PI-Math.PI;
  ell(g,cx+Math.cos(a)*rx*.62,cy-ry*.55+Math.sin(a)*ry*.3,rx*.16,ry*.20);g.fill();}
 g.fillStyle='rgba(255,255,255,.5)';ell(g,cx-rx*.4,cy-ry*.85,rx*.28,ry*.2);g.fill();
 g.fillStyle=PAL.ink;ell(g,cx-sw*.22+eyes,by-sh*.62,1.9,2.4);g.fill();ell(g,cx+sw*.22+eyes,by-sh*.62,1.9,2.4);g.fill();
 g.fillStyle=PAL.spore;ell(g,cx-sw*.22+eyes,by-sh*.66,.9,1);g.fill();ell(g,cx+sw*.22+eyes,by-sh*.66,.9,1);g.fill();}
function foeDraw(g,d){const p=PAL.amber,cx=d.w/2,by=d.h-2;
 if(d.t==='crawler'){const a=d.ph/4*TAU;
  for(let s=0;s<3;s++){const ox=cx-9+s*9,oy=by-7+Math.sin(a+s)*1.2;
   g.fillStyle=PAL.cream2;ell(g,ox,oy,5.4,4.4);g.fill();g.strokeStyle=PAL.ink;g.lineWidth=1.8;ell(g,ox,oy,5.4,4.4);g.stroke();
   g.strokeStyle=PAL.ink;g.lineWidth=1.6;g.beginPath();g.moveTo(ox-2,oy+3);g.lineTo(ox-3+Math.sin(a+s)*2,by);g.stroke();
   g.beginPath();g.moveTo(ox+2,oy+3);g.lineTo(ox+3-Math.sin(a+s)*2,by);g.stroke();}
  g.fillStyle=PAL.spore;ell(g,cx+11,by-9,2,2);g.fill();}
 else if(d.t==='hopper'){const sq=d.ph===2?4:0;amanita(g,cx,by,20+sq,9-sq*.4,9,11-sq*.5,p,4,0,sq);}
 else if(d.t==='spitter'){const inf=d.ph>=2?(d.ph-1)*2:0;
  amanita(g,cx,by,22+inf,11+inf*.5,11,15,PAL.danger,5,0,0);
  if(d.ph>=2){g.fillStyle=PAL.spore;ell(g,cx,by-11,3+inf*.4,2.6);g.fill();}}
 else if(d.t==='brute'){const w=d.ph>=4?2:0;
  amanita(g,cx,by,40,19,20,25,d.ph===3?PAL.danger:p,7,0,w);
  g.fillStyle=PAL.cream;for(let s=-1;s<=1;s+=2){g.beginPath();g.moveTo(cx+s*13,by-40);
   g.lineTo(cx+s*16,by-50);g.lineTo(cx+s*18,by-39);g.closePath();g.fill();
   g.strokeStyle=PAL.ink;g.lineWidth=1.6;g.stroke();}
  g.fillStyle=PAL.ink;rr(g,cx-6,by-13,12,4,2);g.fill();
  g.fillStyle=PAL.cream;for(let i=0;i<4;i++)g.fillRect(cx-5+i*3,by-13,1.6,2);}
 else{const fl=d.ph%2,byy=by-4;
  g.fillStyle=PAL.cream;g.globalAlpha=.9;
  ell(g,cx-8,byy-4+fl*3,7,3.4);g.fill();ell(g,cx+8,byy-4+fl*3,7,3.4);g.fill();g.globalAlpha=1;
  g.strokeStyle=PAL.ink;g.lineWidth=1.4;ell(g,cx-8,byy-4+fl*3,7,3.4);g.stroke();ell(g,cx+8,byy-4+fl*3,7,3.4);g.stroke();
  g.fillStyle=PAL.moss2;ell(g,cx,byy,4.4,5.4);g.fill();g.strokeStyle=PAL.ink;g.lineWidth=1.8;ell(g,cx,byy,4.4,5.4);g.stroke();
  g.fillStyle=PAL.spore;ell(g,cx+1.4,byy-1.4,1.6,1.6);g.fill();}}
const FOE_LIST=[];
[['crawler',18,12,4],['hopper',24,26,4],['spitter',28,32,5],['brute',48,54,6],['flyer',26,20,4]].forEach(function(f){
 for(let i=0;i<f[3];i++)FOE_LIST.push({n:f[0]+i,t:f[0],ph:i,w:f[1],h:f[2]});});
const FOE_SIZE={crawler:[18,12],hopper:[24,26],spitter:[28,32],brute:[48,54],flyer:[26,20]};
let FOES=null;

/* ---------- БОСС ---------- */
function bossDraw(g,d){const cx=60,by=136,ph=d.ph,tel=ph>=4;
 const bodyG=g.createLinearGradient(cx-26,by-60,cx+26,by);
 bodyG.addColorStop(0,PAL.ink3);bodyG.addColorStop(1,PAL.ink);
 g.fillStyle=bodyG;g.beginPath();g.moveTo(cx-24,by-56);
 g.quadraticCurveTo(cx-34,by-24,cx-30,by-2);
 g.lineTo(cx-16,by-8);g.lineTo(cx-4,by);g.lineTo(cx+8,by-8);g.lineTo(cx+28,by-2);
 g.quadraticCurveTo(cx+34,by-24,cx+24,by-56);g.closePath();g.fill();
 g.strokeStyle=PAL.ink;g.lineWidth=3;g.stroke();
 g.strokeStyle='rgba(182,224,140,.25)';g.lineWidth=2;
 for(let i=0;i<4;i++){g.beginPath();g.moveTo(cx-22+i*12,by-52);g.quadraticCurveTo(cx-26+i*13,by-26,cx-24+i*13,by-4);g.stroke();}
 const cy=by-58+(ph===2?4:0),rx=54+(ph===3?4:0),ry=30;
 const kg=g.createRadialGradient(cx-20,cy-16,4,cx,cy,rx);
 kg.addColorStop(0,tel?PAL.gold:PAL.cream);kg.addColorStop(.7,PAL.cream2);kg.addColorStop(1,PAL.cream3);
 g.fillStyle=kg;g.beginPath();g.moveTo(cx-rx,cy);
 g.bezierCurveTo(cx-rx,cy-ry*1.8,cx+rx,cy-ry*1.8,cx+rx,cy);
 g.quadraticCurveTo(cx,cy+ry*.4,cx-rx,cy);g.closePath();g.fill();
 g.strokeStyle=PAL.ink;g.lineWidth=3.4;g.stroke();
 g.fillStyle=tel?PAL.danger:PAL.amber;
 for(let i=0;i<7;i++){const a=Math.PI+i/6*Math.PI;
  ell(g,cx+Math.cos(a)*rx*.66,cy-ry*.6+Math.sin(a)*ry*.34,6,4.4);g.fill();}
 g.fillStyle='rgba(255,255,255,.45)';ell(g,cx-22,cy-20,16,6);g.fill();
 g.fillStyle=PAL.ink;for(let i=-5;i<6;i++)g.fillRect(cx+i*8,cy+1,3,7);
 g.fillStyle='#0c1512';ell(g,cx-15,by-46,9,8);g.fill();ell(g,cx+15,by-46,9,8);g.fill();
 g.fillStyle=ph>=6?PAL.danger:PAL.spore;ell(g,cx-14,by-46,4,4.6);g.fill();ell(g,cx+16,by-46,4,4.6);g.fill();
 g.fillStyle=PAL.cream;ell(g,cx-15.5,by-48,1.6,1.6);g.fill();ell(g,cx+14.5,by-48,1.6,1.6);g.fill();
 g.fillStyle=PAL.ink;rr(g,cx-12,by-32,24,9,4);g.fill();
 g.fillStyle=PAL.cream;for(let i=0;i<6;i++)g.fillRect(cx-10+i*4,by-32,2.2,3.4);
 g.strokeStyle=PAL.moss2;g.lineWidth=3;
 for(let s=-1;s<=1;s+=2)for(let i=0;i<3;i++){g.beginPath();g.moveTo(cx+s*(rx-6),cy-4);
  g.quadraticCurveTo(cx+s*(rx+12+i*6),cy-14-i*6,cx+s*(rx+18+i*8),cy-4-i*10);g.stroke();}}
const BOSS_LIST=[];for(let i=0;i<8;i++)BOSS_LIST.push({n:'b'+i,ph:i});
let BOSSS=null;

/* ---------- NPC ---------- */
function npcDraw(g,d){const cx=28,by=54,ph=d.ph,b=Math.sin(ph/3*TAU)*1;
 if(d.t==='truffle'){
  g.fillStyle=PAL.bark;rr(g,cx-16,by-12,32,12,4);g.fill();g.strokeStyle=PAL.ink;g.lineWidth=2;rr(g,cx-16,by-12,32,12,4);g.stroke();
  g.fillStyle=PAL.ink2;g.beginPath();g.moveTo(cx-13,by-12);g.quadraticCurveTo(cx-16,by-34,cx,by-36);
  g.quadraticCurveTo(cx+16,by-34,cx+13,by-12);g.closePath();g.fill();g.strokeStyle=PAL.ink;g.lineWidth=2;g.stroke();
  g.fillStyle=PAL.cream2;ell(g,cx,by-38+b,10,8);g.fill();g.strokeStyle=PAL.ink;g.lineWidth=2;ell(g,cx,by-38+b,10,8);g.stroke();
  g.fillStyle=PAL.cream;for(let i=0;i<7;i++){const x=cx-8+i*2.7;
   g.beginPath();g.moveTo(x,by-34+b);g.quadraticCurveTo(x+1,by-24+b,x-1,by-18+b);g.lineWidth=2.4;g.strokeStyle=PAL.cream;g.stroke();}
  const kg=g.createRadialGradient(cx-6,by-50+b,2,cx,by-46+b,18);
  kg.addColorStop(0,PAL.cream3);kg.addColorStop(1,'#a89272');
  g.fillStyle=kg;g.beginPath();g.moveTo(cx-17,by-44+b);
  g.bezierCurveTo(cx-17,by-58+b,cx+17,by-58+b,cx+17,by-44+b);
  g.quadraticCurveTo(cx,by-40+b,cx-17,by-44+b);g.closePath();g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=2.4;g.stroke();
  g.strokeStyle=PAL.gold;g.lineWidth=1.8;ell(g,cx-4.4,by-39+b,3.6,3.2);g.stroke();ell(g,cx+4.4,by-39+b,3.6,3.2);g.stroke();
  g.beginPath();g.moveTo(cx-.8,by-39+b);g.lineTo(cx+.8,by-39+b);g.stroke();
  g.fillStyle=PAL.ink;ell(g,cx-4.4,by-39+b,1.4,1.6);g.fill();ell(g,cx+4.4,by-39+b,1.4,1.6);g.fill();
  g.fillStyle=PAL.cream;rr(g,cx+10,by-24,14,10,2);g.fill();g.strokeStyle=PAL.ink;g.lineWidth=1.6;rr(g,cx+10,by-24,14,10,2);g.stroke();
  g.strokeStyle=PAL.moss;g.lineWidth=1;for(let i=0;i<3;i++){g.beginPath();g.moveTo(cx+12,by-21+i*3);g.lineTo(cx+22,by-21+i*3);g.stroke();}}
 else{g.fillStyle=PAL.moss;rr(g,cx-11,by-26,22,20,6);g.fill();g.strokeStyle=PAL.ink;g.lineWidth=2;rr(g,cx-11,by-26,22,20,6);g.stroke();
  g.fillStyle=PAL.bark2;rr(g,cx+8,by-24,9,14,3);g.fill();g.strokeStyle=PAL.ink;g.lineWidth=1.6;rr(g,cx+8,by-24,9,14,3);g.stroke();
  g.fillStyle=PAL.cream3;rr(g,cx-7,by-7,5,7,2);g.fill();rr(g,cx+2,by-7,5,7,2);g.fill();
  const kg=g.createRadialGradient(cx-5,by-34+b,2,cx,by-30+b,15);
  kg.addColorStop(0,PAL.cream);kg.addColorStop(1,PAL.gold);
  g.fillStyle=kg;g.beginPath();g.moveTo(cx-14,by-28+b);
  g.bezierCurveTo(cx-14,by-42+b,cx+14,by-42+b,cx+14,by-28+b);
  g.quadraticCurveTo(cx,by-24+b,cx-14,by-28+b);g.closePath();g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=2.2;g.stroke();
  g.fillStyle=PAL.danger;ell(g,cx-6,by-33+b,2.6,2);g.fill();ell(g,cx+5,by-35+b,2.2,1.8);g.fill();
  g.fillStyle=PAL.ink;ell(g,cx-3.4,by-24+b,1.8,2.2);g.fill();ell(g,cx+3.4,by-24+b,1.8,2.2);g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=1.4;g.beginPath();g.arc(cx,by-21+b,3,.2,Math.PI-.2);g.stroke();}}
const NPC_LIST=[];['truffle','pugovka'].forEach(function(t){for(let i=0;i<3;i++)NPC_LIST.push({n:t+i,t:t,ph:i});});
let NPCS=null;

/* ---------- ОБЪЕКТЫ ---------- */
function propDraw(g,d){const cx=24,by=46,t=d.ph;
 if(d.t==='fire'){
  g.fillStyle=PAL.bark;for(let i=-2;i<=2;i++){rr(g,cx+i*8-4,by-6,8,6,2);g.fill();}
  g.strokeStyle=PAL.ink;g.lineWidth=1.6;for(let i=-2;i<=2;i++){rr(g,cx+i*8-4,by-6,8,6,2);g.stroke();}
  for(let i=0;i<3;i++){const fx=cx-8+i*8,h=16+Math.sin(t/4*TAU+i*2)*6+i%2*4;
   const fg=g.createLinearGradient(fx,by-6,fx,by-6-h);
   fg.addColorStop(0,PAL.amber);fg.addColorStop(.5,PAL.gold);fg.addColorStop(1,PAL.cream);
   g.fillStyle=fg;g.beginPath();g.moveTo(fx-5,by-6);
   g.quadraticCurveTo(fx-6,by-6-h*.6,fx,by-6-h);g.quadraticCurveTo(fx+6,by-6-h*.6,fx+5,by-6);g.closePath();g.fill();}}
 else if(d.t==='shrine'){
  g.fillStyle=PAL.cream3;rr(g,cx-14,by-8,28,8,3);g.fill();g.strokeStyle=PAL.ink;g.lineWidth=2;rr(g,cx-14,by-8,28,8,3);g.stroke();
  g.fillStyle=PAL.cream2;rr(g,cx-10,by-20,20,13,3);g.fill();g.strokeStyle=PAL.ink;g.lineWidth=2;rr(g,cx-10,by-20,20,13,3);g.stroke();
  if(!d.used){const fy=by-32+Math.sin(t/4*TAU)*2;
   const rg=g.createRadialGradient(cx,fy,1,cx,fy,13);rg.addColorStop(0,PAL.glow);rg.addColorStop(.4,PAL.spore);rg.addColorStop(1,'rgba(121,242,180,0)');
   g.fillStyle=rg;ell(g,cx,fy,13,13);g.fill();
   g.fillStyle=PAL.cream;ell(g,cx,fy,3.4,3.4);g.fill();
   for(let i=0;i<4;i++){const a=t/4*TAU+i*1.57;g.fillStyle=PAL.leaf;
    ell(g,cx+Math.cos(a)*13,fy+Math.sin(a)*8,2,2);g.fill();}}}
 else if(d.t==='chest'){
  if(d.used){g.fillStyle=PAL.bark2;rr(g,cx-13,by-12,26,12,3);g.fill();g.strokeStyle=PAL.ink;g.lineWidth=2;rr(g,cx-13,by-12,26,12,3);g.stroke();
   g.fillStyle=PAL.bark3;rr(g,cx-14,by-26,28,8,3);g.fill();g.stroke();}
  else{g.fillStyle=PAL.bark2;rr(g,cx-13,by-20,26,20,4);g.fill();g.strokeStyle=PAL.ink;g.lineWidth=2.2;rr(g,cx-13,by-20,26,20,4);g.stroke();
   g.fillStyle=PAL.gold;g.fillRect(cx-13,by-13,26,3);g.fillRect(cx-2.6,by-20,5.2,20);
   g.fillStyle=PAL.ink;ell(g,cx,by-11,2.4,3);g.fill();
   g.fillStyle='rgba(255,255,255,.2)';rr(g,cx-11,by-18,10,4,2);g.fill();}}
 else if(d.t==='lore'){
  g.fillStyle=PAL.cream3;g.beginPath();g.moveTo(cx-10,by);g.lineTo(cx-8,by-26);
  g.quadraticCurveTo(cx,by-32,cx+8,by-26);g.lineTo(cx+10,by);g.closePath();g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=2.2;g.stroke();
  g.strokeStyle=d.used?PAL.ink3:PAL.spore;g.lineWidth=1.8;
  for(let i=0;i<4;i++){g.beginPath();g.moveTo(cx-5,by-22+i*5);g.lineTo(cx+5,by-22+i*5);g.stroke();}
  if(!d.used){g.fillStyle='rgba(121,242,180,.25)';ell(g,cx,by-16,15,18);g.fill();}}
 else{const fy=by-16+Math.sin(t/4*TAU)*2;
  const rg=g.createRadialGradient(cx,fy,1,cx,fy,11);rg.addColorStop(0,PAL.glow);rg.addColorStop(1,'rgba(121,242,180,0)');
  g.fillStyle=rg;ell(g,cx,fy,11,11);g.fill();
  g.fillStyle=PAL.spore;g.beginPath();g.moveTo(cx,fy-6);g.lineTo(cx+5,fy);g.lineTo(cx,fy+6);g.lineTo(cx-5,fy);g.closePath();g.fill();
  g.fillStyle=PAL.cream;ell(g,cx-1,fy-1,1.6,1.6);g.fill();}}
const PROP_LIST=[];['fire','shrine','chest','lore','cache'].forEach(function(t){
 for(let i=0;i<4;i++){PROP_LIST.push({n:t+i,t:t,ph:i,used:false});PROP_LIST.push({n:t+'u'+i,t:t,ph:i,used:true});}});
let PROPS=null;

/* ---------- ИКОНКИ ---------- */
const ICONS={};
function iconDraw(g,id){const S=32,c=16;
 g.clearRect(0,0,S,S);
 const stroke=function(){g.strokeStyle=PAL.ink;g.lineWidth=2;g.stroke();};
 if(id==='sickle'){g.strokeStyle=PAL.bark;g.lineWidth=4;g.beginPath();g.moveTo(7,26);g.lineTo(15,17);g.stroke();
  g.fillStyle=PAL.steel;g.beginPath();g.moveTo(14,18);g.quadraticCurveTo(29,12,24,3);g.quadraticCurveTo(20,12,12,15);g.closePath();g.fill();stroke();
  g.strokeStyle=PAL.spore;g.lineWidth=1.6;g.beginPath();g.moveTo(15,17);g.quadraticCurveTo(28,12,23.4,4);g.stroke();}
 else if(id==='cap'||id==='hp'){const kg=g.createRadialGradient(11,10,2,16,14,15);
  kg.addColorStop(0,PAL.cream);kg.addColorStop(1,PAL.cream3);
  g.fillStyle=PAL.cream2;rr(g,12,17,8,11,3);g.fill();stroke();
  g.fillStyle=kg;g.beginPath();g.moveTo(3,18);g.bezierCurveTo(3,4,29,4,29,18);g.quadraticCurveTo(16,22,3,18);g.closePath();g.fill();stroke();
  g.fillStyle=PAL.amber;[[9,12],[20,10],[15,16]].forEach(function(s){ell(g,s[0],s[1],2.6,2);g.fill();});}
 else if(id==='dash'){g.fillStyle=PAL.leaf;g.beginPath();g.moveTo(4,16);g.lineTo(18,7);g.lineTo(15,14);g.lineTo(28,14);
  g.lineTo(14,25);g.lineTo(17,18);g.closePath();g.fill();stroke();}
 else if(id==='wing'){g.fillStyle=PAL.cream;
  [-1,1].forEach(function(s){g.beginPath();g.moveTo(16,20);g.quadraticCurveTo(16+s*15,14,16+s*12,4);
   g.quadraticCurveTo(16+s*5,12,16,20);g.closePath();g.fill();stroke();});
  g.fillStyle=PAL.spore;ell(g,16,21,3.4,5);g.fill();stroke();}
 else if(id==='spore'||id==='luck'){const rg=g.createRadialGradient(16,16,1,16,16,14);
  rg.addColorStop(0,PAL.glow);rg.addColorStop(.5,PAL.spore);rg.addColorStop(1,'rgba(121,242,180,.1)');
  g.fillStyle=rg;ell(g,16,16,14,14);g.fill();
  g.fillStyle=PAL.spore;g.beginPath();g.moveTo(16,5);g.lineTo(24,16);g.lineTo(16,27);g.lineTo(8,16);g.closePath();g.fill();stroke();
  g.fillStyle=PAL.cream;ell(g,14,13,2.4,2.4);g.fill();}
 else if(id==='burst'){g.fillStyle=PAL.gold;
  for(let i=0;i<8;i++){const a=i/8*TAU;g.beginPath();g.moveTo(16,16);
   g.lineTo(16+Math.cos(a-.2)*7,16+Math.sin(a-.2)*7);g.lineTo(16+Math.cos(a)*15,16+Math.sin(a)*15);
   g.lineTo(16+Math.cos(a+.2)*7,16+Math.sin(a+.2)*7);g.closePath();g.fill();}
  g.fillStyle=PAL.cream;ell(g,16,16,5,5);g.fill();stroke();}
 else if(id==='cloak'){g.fillStyle=PAL.ink2;g.beginPath();g.moveTo(10,6);g.quadraticCurveTo(3,20,5,29);
  g.lineTo(16,25);g.lineTo(27,29);g.quadraticCurveTo(29,20,22,6);g.closePath();g.fill();stroke();
  g.fillStyle=PAL.leaf;g.fillRect(14,14,4,3);}
 else if(id==='claw'){g.strokeStyle=PAL.cream;g.lineWidth=3.4;
  for(let i=0;i<3;i++){g.beginPath();g.moveTo(8+i*8,5);g.quadraticCurveTo(6+i*8,16,10+i*8,26);g.stroke();}
  g.strokeStyle=PAL.ink;g.lineWidth=1.2;for(let i=0;i<3;i++){g.beginPath();g.moveTo(8+i*8,5);g.quadraticCurveTo(6+i*8,16,10+i*8,26);g.stroke();}}
 else if(id==='blade'){g.fillStyle=PAL.steel;g.beginPath();g.moveTo(4,28);g.lineTo(26,4);g.lineTo(29,8);g.lineTo(8,30);g.closePath();g.fill();stroke();
  g.fillStyle=PAL.spore;g.fillRect(5,26,5,3);}
 else if(id==='orb'){g.fillStyle=PAL.moss2;ell(g,16,16,12,12);g.fill();stroke();
  g.fillStyle=PAL.glow;ell(g,16,16,6,6);g.fill();g.fillStyle=PAL.cream;ell(g,13,13,2.4,2.4);g.fill();}
 else if(id==='heart'){g.fillStyle=PAL.danger;g.beginPath();g.moveTo(16,28);
  g.bezierCurveTo(2,18,4,6,16,12);g.bezierCurveTo(28,6,30,18,16,28);g.closePath();g.fill();stroke();
  g.fillStyle='rgba(255,255,255,.4)';ell(g,11,13,3,2);g.fill();}
 else if(id==='thorn'){g.fillStyle=PAL.cream;
  for(let i=0;i<3;i++){g.beginPath();g.moveTo(4+i*10,28);g.lineTo(9+i*10,6);g.lineTo(14+i*10,28);g.closePath();g.fill();stroke();}
  g.fillStyle=PAL.moss;g.fillRect(2,26,28,4);}
 else if(id==='boss'){amanita(g,16,30,28,13,12,14,PAL.danger,5,0,0);}
 else if(id==='fire'){propDraw(g,{t:'fire',ph:1});}
 else if(id==='shrine'){propDraw(g,{t:'shrine',ph:1,used:false});}
 else if(id==='chest'){propDraw(g,{t:'chest',ph:0,used:false});}
 else if(id==='lore'){propDraw(g,{t:'lore',ph:0,used:false});}
 else{g.fillStyle=PAL.leaf;ell(g,16,16,11,11);g.fill();stroke();}}
function icon(id){if(ICONS[id])return ICONS[id];const o=mk(32*ART,32*ART);
 o.g.scale(ART,ART);iconDraw(o.g,id);ICONS[id]=o.c;return o.c;}
function bakeSprites(){HERO=sheet(HERO_LIST,44,58,8,heroDraw);
 FOES=sheet(FOE_LIST,48,56,6,foeDraw);
 BOSSS=sheet(BOSS_LIST,120,140,4,bossDraw);
 NPCS=sheet(NPC_LIST,56,58,3,npcDraw);
 PROPS=sheet(PROP_LIST,48,48,8,propDraw);}
