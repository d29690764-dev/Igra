// www/js/sprites.js — детализированный mr. Дрондариус: 56 кадров, отдельные циклы покоя, ходьбы,
// лазания, стены, скольжения, приземления, удара. Плюс твари, Матерь, NPC, объекты, иконки.
'use strict';
function sheet(list,fw,fh,cols,fn){const rows=Math.ceil(list.length/cols),o=mk(cols*fw*ART,rows*fh*ART),g=o.g,map={};
 list.forEach(function(d,i){const cx=(i%cols)*fw*ART,cy=Math.floor(i/cols)*fh*ART;
  g.save();g.beginPath();g.rect(cx,cy,fw*ART,fh*ART);g.clip();
  g.translate(cx,cy);g.scale(ART,ART);fn(g,d,i);g.restore();
  map[d.n]={sx:cx,sy:cy};});
 return{c:o.c,map:map,fw:fw,fh:fh};}
function blit(sh,name,x,y,w,h,flip,alpha){const f=sh.map[name];if(!f)return;
 ctx.save();if(alpha!==undefined)ctx.globalAlpha=alpha;
 ctx.translate(x+w/2,y+h);if(flip)ctx.scale(-1,1);
 ctx.drawImage(sh.c,f.sx,f.sy,sh.fw*ART,sh.fh*ART,-w/2,-h,w,h);ctx.restore();}
function dome(g,cx,by,w,h,c1,c2,seed){for(let r=0;r<h;r++){const t=h>1?r/(h-1):1;
 const ww=Math.max(2,Math.round(w*Math.sqrt(1-(1-t)*(1-t)))),x0=Math.round(cx-ww/2),y=by-h+r;
 g.fillStyle=c1;g.fillRect(x0,y,ww,1);
 if(c2)for(let i=1;i<ww-1;i+=3){if(hash2(seed+i,r)%6===0){g.fillStyle=c2;g.fillRect(x0+i,y,2,1);}}}}

/* ================= ГЕРОЙ ================= */
const HFX=22,HFY=56;
function heroDraw(g,d){
 const P=d.p,ph=d.ph,A=ph/(d.N||1)*TAU,cx=HFX,fy=HFY,sn=Math.sin(A);
 let bob=0,lean=0,la=0,lb=0,ay=0,by=0,flow=3,arm=0.7,atk=false,eye=1;
 if(P==='idle'){bob=sn*0.9;flow=3+sn*1.5;eye=ph===6?0.15:1;}
 else if(P==='walk'){la=sn*6;lb=-la;ay=-Math.max(0,sn)*4;by=-Math.max(0,-sn)*4;bob=-Math.abs(Math.cos(A))*1.4;lean=2;flow=9+Math.sin(A*2)*2;}
 else if(P==='climb'){ay=sn*4;by=-ay;arm=-1.2+sn*0.5;}
 else if(P==='jump'){la=-3;lb=4;ay=-6;by=-3;flow=8;arm=-0.7;}
 else if(P==='fall'){la=-4;lb=4;ay=-3;flow=5;arm=-1.1;}
 else if(P==='dash'){lean=4;la=-7;lb=5;ay=-4;flow=14;bob=2;}
 else if(P==='land'){bob=[6,4,2][ph];la=-4;lb=4;}
 else if(P==='hurt'){lean=-4;eye=0;arm=-1.4;}
 else if(P==='skid'){lean=-4;la=6;lb=2;flow=10;}
 else if(P==='wall'){arm=-1.3;by=-5;}
 else{atk=true;lean=2;la=5;lb=-4;arm=(P==='atkS'?[-1.9,-0.5,0.35,0.8]:(P==='atkU'?[0.6,-0.7,-1.7,-2.2]:[-1,0.4,1.45,1.8]))[ph];}
 const line=function(){g.strokeStyle=PAL.ink;g.lineWidth=1.8;g.stroke();};
 const shape=function(col,fn){g.fillStyle=col;g.beginPath();fn();g.closePath();g.fill();line();};
 const bx=cx+lean*0.5,hx=cx+lean,y=bob;
 g.save();g.lineCap='round';g.lineJoin='round';
/* плоский силуэт: без обводки, два тона и тёплый блик */
 const poly=function(col,p){g.fillStyle=col;g.beginPath();g.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=4)g.quadraticCurveTo(p[i],p[i+1],p[i+2],p[i+3]);g.closePath();g.fill();};
 const stroke=function(col,w,p){g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(p[0],p[1]);g.quadraticCurveTo(p[2],p[3],p[4],p[5]);g.stroke();};
 /* пухлый додо в длинном плаще: складки живут от скорости и высоты */
 const Wd=d.wind||{x:clamp((flow-3)/10,0,1.1),y:P==='fall'?0.8:(P==='jump'?-0.5:0),t:A*2};
 const tr=Wd.x,lift=Wd.y,t=Wd.t,back=Math.max(0,tr),amp=0.5+Math.abs(tr)*1.8+Math.abs(lift)*0.8;
 const H=[];for(let i=0;i<6;i++){const u=i/5;H.push([bx+6-u*(18+tr*11),
  50.5-back*u*u*13-lift*(3+u*8)+Math.sin(t-i*1.25)*amp*(0.35+u)]);}
 const dot=function(col,x,yy,rx,ry){g.fillStyle=col;ell(g,x,yy,rx,ry);g.fill();};
 const leg=function(dx,dy,col){const ex=cx+dx*0.9,ey=fy-1.5+dy;
  stroke(col,2.4,[bx+dx*0.1,45+y*0.5,bx+dx*0.5-2.5,50.5+dy*0.5,ex,ey]);
  stroke(col,1.7,[ex,ey,ex+3,ey-0.4,ex+5.5,ey+1]);stroke(col,1.5,[ex,ey,ex+2,ey+1,ex+3,ey+1.4]);stroke(col,1.5,[ex,ey,ex-1.5,ey,ex-3,ey+1]);};
 leg(lb-1,by,'#8e5a32');leg(la+2,ay,'#d99a48');
 const tx=bx-12-back*3,ty=37+y-lift*4,sw=Math.sin(t)*amp*0.5;
 stroke('#b9c2d0',3.6,[bx-7,39+y,tx-3,ty+4+sw,tx-2,ty-4+sw]);
 stroke('#e9e4da',3.2,[bx-7,41+y,tx-7,ty+7,tx-7,ty+sw]);
 /* подкладка */
 poly('#2f171c',[bx,27+y, bx-13-back*6,34+y,H[5][0]-2-back*3,H[5][1]-3-Math.sin(t+1.6)*amp, H[4][0],H[4][1]+1,H[3][0],H[3][1], bx,44,bx,27+y]);
 /* шея и круглое тело */
 stroke('#7f8ca4',8.6,[bx+1,30+y,hx-1,23+y,hx+2,15+y]);
 dot('#8d9ab1',bx+1,36+y*0.8,11,11.5);dot('#d3d9e2',bx+5,38+y*0.8,6.8,8.6);
 /* плащ */
 g.fillStyle='#6b3628';g.beginPath();g.moveTo(bx+5,25+y);g.quadraticCurveTo(bx+9,37+y,H[0][0],H[0][1]);
 for(let i=1;i<6;i++)g.quadraticCurveTo((H[i-1][0]+H[i][0])/2,(H[i-1][1]+H[i][1])/2+2.4-lift,H[i][0],H[i][1]);
 g.quadraticCurveTo(bx-15-back*5,32+y-lift*6,bx-3,23+y);g.closePath();g.fill();
 poly('#8e4c31',[bx+2,26+y, bx+4,38+y,H[1][0],H[1][1], (H[0][0]+H[1][0])/2,(H[0][1]+H[1][1])/2+2.4-lift,H[0][0],H[0][1], bx+9,37+y,bx+5,25+y, bx+3,25+y,bx+2,26+y]);
 for(let i=2;i<5;i++){const s=Math.sin(t-i*1.25),x0=bx+2-i*1.4,px=H[i][0],py=H[i][1],wd=1.3+(s+1)*0.9;
  poly('#4a2420',[x0,28+y, (x0+px)/2-wd+s*2,(28+py)/2,px-wd,py, px,py+1,px+wd*0.5,py, (x0+px)/2+s*2,(28+py)/2,x0,28+y]);
  stroke('#a9603a',0.8,[x0+1.6,30+y,(x0+px)/2+3-s*2,(30+py)/2,(px+H[i-1][0])/2,(py+H[i-1][1])/2]);}
 stroke('#ffb874',0.9,[bx+5,25.6+y,bx+9,37+y,H[0][0],H[0][1]-0.5]);
 /* ворот и застёжка */
 poly('#a65f3a',[bx-6,23+y, bx-2,20+y,bx+1,24+y, bx+4,21+y,bx+8,24+y, bx+5,29+y,bx+2,27+y, bx-2,29.5+y,bx-6,23+y]);
 dot('#ffd48a',bx+2,27.5+y,1.3,1.3);
 /* голова */
 const ky=13+y;
 stroke('#e9e4da',1.7,[hx-1,ky-5,hx-4,ky-12,hx-8,ky-9]);
 stroke('#b9c2d0',1.5,[hx+1,ky-5.5,hx,ky-12,hx-4,ky-12.4]);
 dot('#8d9ab1',hx+2,ky,7.4,7.2);
 dot('#d9dde4',hx+4.4,ky+0.4,3.8,4.2);
 /* крючковатый клюв */
 poly('#c9a06a',[hx+6,ky+3, hx+10,ky+4,hx+13,ky+6, hx+9,ky+7.4,hx+5,ky+5, hx+5,ky+4,hx+6,ky+3]);
 poly('#efd39a',[hx+6,ky-1.6, hx+10,ky-0.6,hx+13,ky-1.6, hx+17,ky-0.4,hx+16.4,ky+4, hx+15.6,ky+6.6,hx+13.6,ky+6, hx+13.6,ky+3.4,hx+12,ky+3.6, hx+8,ky+4.4,hx+6,ky+3, hx+5.4,ky+0.6,hx+6,ky-1.6]);
 poly('#b8603a',[hx+12.6,ky-1.4, hx+17,ky-0.4,hx+16.4,ky+4, hx+15.6,ky+6.6,hx+13.6,ky+6, hx+13.6,ky+3.4,hx+12,ky+3.6, hx+14,ky+1.4,hx+12.6,ky-1.4]);
 dot('#5a3a30',hx+9.6,ky+0.6,0.8,0.5);
 if(eye<0.5)stroke('#1d1420',0.9,[hx+2.6,ky-1,hx+4,ky,hx+5.4,ky-1]);
 else{dot('#1d1420',hx+4,ky-1.2,1.5,1.7);dot('#ffffff',hx+4.5,ky-1.8,0.5,0.5);}
 /* крыло вместо руки и серп */
 const sx=bx+1,sy=32+y,ex=sx+Math.cos(arm)*8,ey=sy+Math.sin(arm)*8;
 if(atk){g.save();g.translate(ex,ey);g.rotate(arm);
  stroke('#341a22',1.8,[-2,0,1,0,4,0]);
  poly('#fff3dc',[3,0.6, 15,-1,12,-11, 10,-3,3,-1.4, 2.6,-0.4,3,0.6]);g.restore();}
 g.save();g.translate(sx,sy);g.rotate(arm);g.scale(1.12,1.2);
 poly('#7f8ca4',[-1,-3, 6,-3.4,10.5,0, 8,0.6,9,2.2, 6,1.8,6.4,3.6, 1,4,-1,-3]);
 stroke('#c3cad6',0.8,[0,-2,6,-2.4,9.4,-0.2]);
 g.restore();
 g.restore();}
const HERO_LIST=[];
[['idle',8],['walk',12],['climb',8],['jump',2],['fall',2],['dash',3],['land',3],
 ['hurt',2],['skid',2],['wall',2],['atkS',4],['atkU',4],['atkD',4]].forEach(function(sp){
 for(let i=0;i<sp[1];i++)HERO_LIST.push({n:sp[0]+i,p:sp[0],ph:i,n2:sp[1]});});
HERO_LIST.forEach(function(d){d.n=d.n;d.N=({idle:8,walk:12,climb:8,jump:2,fall:2,dash:3,land:3,hurt:2,skid:2,wall:2,atkS:4,atkU:4,atkD:4})[d.p];});
let HERO=null;

/* ================= ТВАРИ ================= */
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
function npcDraw(g,d){const cx=28,by=54,ph=d.ph,b=Math.sin(ph/3*TAU)*1;
 if(d.t==='truffle'){
  g.fillStyle=PAL.bark;rr(g,cx-16,by-12,32,12,4);g.fill();g.strokeStyle=PAL.ink;g.lineWidth=2;rr(g,cx-16,by-12,32,12,4);g.stroke();
  g.fillStyle=PAL.ink2;g.beginPath();g.moveTo(cx-13,by-12);g.quadraticCurveTo(cx-16,by-34,cx,by-36);
  g.quadraticCurveTo(cx+16,by-34,cx+13,by-12);g.closePath();g.fill();g.strokeStyle=PAL.ink;g.lineWidth=2;g.stroke();
  g.fillStyle=PAL.cream2;ell(g,cx,by-38+b,10,8);g.fill();g.strokeStyle=PAL.ink;g.lineWidth=2;ell(g,cx,by-38+b,10,8);g.stroke();
  g.strokeStyle=PAL.cream;g.lineWidth=2.4;
  for(let i=0;i<7;i++){const x=cx-8+i*2.7;
   g.beginPath();g.moveTo(x,by-34+b);g.quadraticCurveTo(x+1,by-24+b,x-1,by-18+b);g.stroke();}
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
const ICONS={};
function iconDraw(g,id){const S=32;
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
