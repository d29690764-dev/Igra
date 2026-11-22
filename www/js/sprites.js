// www/js/sprites.js — детализированный Шампиньонус: 56 кадров, отдельные циклы покоя, ходьбы,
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
 const P=d.p,ph=d.ph,N=d.n||1,t=N>1?ph/N:0,A=t*TAU;
 let bob=0,lean=0,capT=0,capR=0,cl=0,hem=0,sq=1,st=1,
  fAx=0,fAy=0,fBx=0,fBy=0,kA=0,kB=0,armA=.35,armB=-.35,
  eye=1,eyeX=0,eyeY=0,back=false,blade=null,hood=0,motes=false,wallPress=0;
 if(P==='idle'){
  bob=Math.sin(A)*.9;cl=Math.sin(A)*1.5;hem=Math.sin(A+.6)*1.2;capR=Math.sin(A)*.035;
  armA=.34+Math.sin(A)*.06;armB=-.34-Math.sin(A)*.06;
  eye=(ph===6)?.12:1;eyeX=ph>=4&&ph<=6?1.1:0;motes=true;
 }else if(P==='walk'){
  bob=Math.abs(Math.sin(A*1))*.9-.4;lean=2.6;capT=.9;capR=.05+Math.sin(A)*.03;
  fAx=Math.sin(A)*6.4;fBx=Math.sin(A+Math.PI)*6.4;
  fAy=-Math.max(0,Math.sin(A))*5.2;fBy=-Math.max(0,Math.sin(A+Math.PI))*5.2;
  kA=Math.max(0,-Math.sin(A))*2.6;kB=Math.max(0,-Math.sin(A+Math.PI))*2.6;
  cl=-3.4-Math.sin(A)*2.2;hem=Math.sin(A+.9)*2.4;
  armA=.3-Math.sin(A)*.5;armB=-.3+Math.sin(A)*.5;hood=Math.sin(A)*1.6;
 }else if(P==='climb'){
  back=true;lean=0;capR=-.12;capT=-.6;bob=Math.sin(A)*.7;
  armA=-1.35+Math.sin(A)*.62;armB=-1.35+Math.sin(A+Math.PI)*.62;
  fAx=Math.sin(A)*2.4;fBx=Math.sin(A+Math.PI)*2.4;
  fAy=-3.2-Math.max(0,Math.sin(A))*3.4;fBy=-3.2-Max(0,Math.sin(A+Math.PI))*3.4;
  kA=3.4;kB=3.4;cl=Math.sin(A)*1.1;hem=Math.sin(A+1)*1.4;
 }else if(P==='jump'){
  bob=ph===0?-1.4:-2.2;st=ph===0?1.06:1.02;cl=-5.4;hem=-3;capT=-1.2;capR=-.07;
  fAx=-3.4;fBx=2.6;fAy=-4.4;fBy=-2.2;kA=2.4;kB=1.2;armA=-.7;armB=.5;
 }else if(P==='fall'){
  bob=ph===0?.6:1.2;cl=6.2;hem=4.4;capT=1.1;capR=.06;
  fAx=3.6;fBx=-3.2;fAy=-1.6;fBy=-3;kA=1;kB=2.2;armA=-.95;armB=.95;
 }else if(P==='dash'){
  lean=8+ph*1.4;st=1.12;sq=.92;cl=-10-ph*2;hem=-5;capT=-3.4;capR=-.14;
  fAx=-7;fBx=-3;fAy=-3;fBy=-1.4;kA=2;kB=1;armA=-1.1;armB=.9;eye=.7;
 }else if(P==='land'){
  const k=[0,1,2][ph]||0;sq=[.82,.93,1][k];st=[1.14,1.05,1][k];
  bob=[3.4,1.4,0][k];cl=[5,2.4,0][k];hem=[3.4,1.4,0][k];
  fAx=[-4,-2,0][k];fBx=[4,2,0][k];kA=[3.4,1.6,0][k];kB=kA;armA=[.8,.5,.34][k];armB=-armA;
 }else if(P==='hurt'){
  lean=-6;cl=7;hem=4;capT=-1.6;capR=-.16;eye=.22;
  fAx=4;fBx=-4;fAy=-2;fBy=-1;armA=1.1;armB=-1.1;
 }else if(P==='skid'){
  lean=-5.4;cl=8.4;hem=5;capT=-1.4;capR=-.09;sq=.95;st=1.05;
  fAx=-5.4;fBx=4.2;fAy=-1.4;kA=2.6;kB=1.4;armA=1;armB=-.6;
 }else if(P==='wall'){
  wallPress=1;lean=-2;cl=2.2;hem=1.2;capT=-.6;capR=-.05;
  bob=Math.sin(A)*.5;fAx=-2.4;fBx=1.6;fAy=-3;kA=3;kB=2;
  armA=-1.15;armB=.2;eyeX=-1.2;
 }else if(P==='atkS'){
  const k=ph;lean=[-3.2,4.4,2.6,.8][k];cl=[-4.4,6.2,3.4,1][k];hem=[-2.4,3.6,1.8,.4][k];
  capT=[-1.4,1.8,1,.2][k];capR=[-.1,.12,.06,.01][k];
  armA=[-1.5,-.15,1.05,.5][k];armB=[.5,-.4,-.2,-.3][k];
  fAx=[-3.4,4.2,2.4,.6][k];fBx=[2.6,-2.4,-1.2,-.2][k];kA=[1.6,2.4,1.2,0][k];
  blade=[-.95,.15,1.15,.55][k];eyeX=1.2;
 }else if(P==='atkU'){
  const k=ph;bob=[1.2,-2.4,-1,0][k];cl=[2.4,-5,-2.4,-.6][k];hem=[1.4,-3,-1.4,-.2][k];
  capT=[.6,-1.6,-.8,0][k];capR=[.06,-.14,-.07,0][k];
  armA=[-1.9,-2.5,-2.9,-2.2][k];armB=[.4,.6,.3,.3][k];
  fAx=[-1.6,-2.6,-1.2,0][k];fBx=[1.6,2.2,1,0][k];fAy=[0,-2.4,-1,0][k];
  blade=[-2.1,-2.6,-3.05,-2.4][k];eyeY=-1.2;
 }else if(P==='atkD'){
  const k=ph;bob=[-2.2,2.4,1.2,0][k];cl=[-5,5.4,2.6,.6][k];hem=[-3,3.4,1.6,.2][k];
  capT=[-1.4,1.6,.8,0][k];capR=[-.12,.12,.06,0][k];
  armA=[.5,1.35,2.1,1.5][k];armB=[-.5,-.8,-.4,-.3][k];
  fAx=[-3,-1.6,-.8,0][k];fBx=[3,1.6,.8,0][k];fAy=[-3.4,-1.4,-.6,0][k];
  blade=[.7,1.5,2.25,1.7][k];eyeY=1.2;
 }
 function Max(a,b){return a>b?a:b;}
 const cx=HFX+lean*.34,fy=HFY;
 g.save();
 g.translate(cx,fy);g.scale(sq,st);g.translate(-cx,-fy);
 /* --- задний хвост плаща --- */
 const cg=g.createLinearGradient(cx-15,26,cx+13,fy-4);
 cg.addColorStop(0,mixHex(PAL.ink3,'#7fb98c',.22));cg.addColorStop(.45,PAL.ink2);cg.addColorStop(1,PAL.ink);
 g.fillStyle=cg;g.beginPath();
 g.moveTo(cx-9,28+bob);
 g.bezierCurveTo(cx-16-cl*.55,36,cx-17-cl,46,cx-14-cl*1.25,fy-6+hem);
 g.lineTo(cx-8-cl*.5,fy-10+hem*.6);g.lineTo(cx-2,fy-5+hem*.3);
 g.lineTo(cx+4,fy-10+hem*.6);g.lineTo(cx+11-cl*1.25,fy-6+hem);
 g.bezierCurveTo(cx+15-cl,46,cx+14-cl*.55,36,cx+9,28+bob);
 g.closePath();g.fill();
 g.strokeStyle=PAL.ink;g.lineWidth=2.1;g.stroke();
 /* подкладка плаща */
 g.save();g.clip();
 const lg=g.createLinearGradient(cx-14,34,cx+6,fy);
 lg.addColorStop(0,rgba(PAL.moss,.55));lg.addColorStop(1,rgba(PAL.ink,.1));
 g.fillStyle=lg;g.beginPath();g.moveTo(cx-13,32);g.lineTo(cx-2,34);g.lineTo(cx-4,fy);g.lineTo(cx-14,fy);g.closePath();g.fill();
 g.strokeStyle=rgba(PAL.leaf,.30);g.lineWidth=1.5;
 g.beginPath();g.moveTo(cx-8.5,29+bob);g.bezierCurveTo(cx-14-cl*.6,37,cx-15-cl,47,cx-12.5-cl*1.2,fy-7+hem);g.stroke();
 g.strokeStyle=rgba(PAL.ink,.55);g.lineWidth=1.2;
 for(let i=0;i<3;i++){const ox=cx-6+i*5;
  g.beginPath();g.moveTo(ox,32+bob);g.quadraticCurveTo(ox-cl*.5,44,ox-cl*.9,fy-8+hem*.7);g.stroke();}
 g.restore();
 /* --- ноги --- */
 function leg(fx,fy2,knee,front){
  const hipx=cx+(front?3.4:-3.4),hipy=42+bob;
  const kx=hipx+fx*.45,ky=hipy+7-knee*.4;
  const ax=hipx+fx,ay=fy+fy2;
  g.strokeStyle=front?mixHex(PAL.cream3,'#ffffff',.12):PAL.cream3;
  g.lineWidth=4.6;g.lineCap='round';
  g.beginPath();g.moveTo(hipx,hipy);g.quadraticCurveTo(kx,ky,ax,ay-2.4);g.stroke();
  g.strokeStyle=rgba(PAL.ink,.85);g.lineWidth=1.3;
  g.beginPath();g.moveTo(hipx,hipy);g.quadraticCurveTo(kx,ky,ax,ay-2.4);g.stroke();
  g.fillStyle=front?PAL.bark2:PAL.bark;
  rr(g,ax-3.4,ay-3.4,7.4,4.2,1.8);g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=1.3;rr(g,ax-3.4,ay-3.4,7.4,4.2,1.8);g.stroke();
  g.fillStyle=rgba(PAL.cream,.35);g.fillRect(ax-2.6,ay-3,3.4,1);
 }
 leg(fBx,fBy,kB,false);
 /* --- торс + сумка --- */
 g.fillStyle=PAL.ink2;rr(g,cx-7,29+bob,14,15,5);g.fill();
 g.strokeStyle=PAL.ink;g.lineWidth=1.6;rr(g,cx-7,29+bob,14,15,5);g.stroke();
 if(!back){
  g.fillStyle=PAL.bark;rr(g,cx+3.4,34+bob,7,7,2.2);g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=1.3;rr(g,cx+3.4,34+bob,7,7,2.2);g.stroke();
  g.fillStyle=PAL.gold;g.fillRect(cx+4.4,36.4+bob,5,1.3);
  g.fillStyle=PAL.spore;ell(g,cx+6.8,39.4+bob,1.5,1.5);g.fill();
  g.strokeStyle=rgba(PAL.leaf,.5);g.lineWidth=1.4;
  g.beginPath();g.moveTo(cx-6,31+bob);g.lineTo(cx+4,37+bob);g.stroke();
 }
 leg(fAx,fAy,kA,true);
 /* --- капюшон --- */
 const hx=cx+capT*.4,hy=24+bob;
 g.fillStyle=PAL.ink;g.beginPath();
 g.moveTo(hx-11,hy+7);
 g.bezierCurveTo(hx-13,hy-8,hx+13,hy-8,hx+11,hy+7);
 g.quadraticCurveTo(hx,hy+11,hx-11,hy+7);g.closePath();g.fill();
 g.strokeStyle=PAL.ink3;g.lineWidth=1.5;g.stroke();
 g.fillStyle=PAL.ink2;g.beginPath();
 g.moveTo(hx-10,hy+2);g.quadraticCurveTo(hx-15-cl*.4-hood,hy+9+hood,hx-9-cl*.5,hy+13+hood);
 g.quadraticCurveTo(hx-6,hy+7,hx-8,hy+1);g.closePath();g.fill();
 g.strokeStyle=rgba(PAL.leaf,.22);g.lineWidth=1.2;g.stroke();
 if(back){
  g.strokeStyle=rgba(PAL.ink3,.9);g.lineWidth=1.6;
  g.beginPath();g.moveTo(hx,hy-7);g.lineTo(hx,hy+8);g.stroke();
  g.fillStyle=rgba(PAL.spore,.5);ell(g,hx+7.5,hy+1,1.6,2.2);g.fill();
 }else{
  g.fillStyle='#0b1310';ell(g,hx+eyeX*.3,hy+1.6,7.4,6.1);g.fill();
  const ez=eye;
  g.fillStyle=rgba(PAL.glow,.92);
  ell(g,hx-3.2+eyeX,hy+1.2+eyeY,2.2,2.8*ez);g.fill();
  ell(g,hx+3.3+eyeX,hy+1.2+eyeY,2.2,2.8*ez);g.fill();
  g.fillStyle=PAL.spore;
  ell(g,hx-3.2+eyeX,hy+1.4+eyeY,1,1.3*ez);g.fill();
  ell(g,hx+3.3+eyeX,hy+1.4+eyeY,1,1.3*ez);g.fill();
  if(ez>.5){g.fillStyle=rgba('#ffffff',.8);
   ell(g,hx-3.9+eyeX,hy+.3+eyeY,.7,.8);g.fill();ell(g,hx+2.6+eyeX,hy+.3+eyeY,.7,.8);g.fill();}
  g.strokeStyle=rgba(PAL.ink3,.8);g.lineWidth=1.1;
  g.beginPath();g.moveTo(hx-6,hy-3.4);g.quadraticCurveTo(hx,hy-5.4,hx+6,hy-3.4);g.stroke();
 }
 /* --- шляпка --- */
 const cpx=cx+capT,cpy=19+bob;
 g.save();g.translate(cpx,cpy);g.rotate(capR);
 g.fillStyle=rgba(PAL.cream3,.95);
 g.beginPath();g.moveTo(-14.6,1.4);g.quadraticCurveTo(0,7.4,14.6,1.4);
 g.quadraticCurveTo(0,4.2,-14.6,1.4);g.closePath();g.fill();
 g.strokeStyle=rgba(PAL.ink,.6);g.lineWidth=1;
 for(let i=-5;i<=5;i++){const x=i*2.6;
  g.beginPath();g.moveTo(x,2.2);g.lineTo(x*.92,4.6);g.stroke();}
 const kg=g.createRadialGradient(-5.5,-4.5,1.5,0,.5,15.5);
 kg.addColorStop(0,'#fffdf4');kg.addColorStop(.42,PAL.cream);kg.addColorStop(.78,PAL.cream2);kg.addColorStop(1,PAL.cream3);
 g.fillStyle=kg;g.beginPath();
 g.moveTo(-14.6,1.6);g.bezierCurveTo(-14.2,-9.6,14.2,-9.6,14.6,1.6);
 g.quadraticCurveTo(0,4.6,-14.6,1.6);g.closePath();g.fill();
 g.strokeStyle=PAL.ink;g.lineWidth=2.3;g.stroke();
 g.save();g.clip();
 g.fillStyle=rgba(PAL.amber,.72);
 [[-7.4,-3.2,2.9,2],[-1.2,-5.4,2.2,1.5],[5.6,-3.6,2.6,1.8],[9.4,-.6,1.8,1.3],[-10.6,-.4,1.7,1.2],[2.4,-1,1.5,1.1]]
  .forEach(function(s){ell(g,s[0],s[1],s[2],s[3]);g.fill();});
 g.fillStyle=rgba('#8a7150',.22);
 for(let i=0;i<7;i++){const a=-2.9+i*.42;ell(g,Math.cos(a)*11,Math.sin(a)*5.4-1,1.5,1);g.fill();}
 g.fillStyle=rgba('#ffffff',.5);ell(g,-5.6,-4.6,4.8,2.1);g.fill();
 g.fillStyle=rgba('#ffffff',.28);ell(g,4.2,-5.2,2.6,1.1);g.fill();
 const ug=g.createLinearGradient(0,-1,0,4.6);
 ug.addColorStop(0,'rgba(0,0,0,0)');ug.addColorStop(1,'rgba(70,54,36,.42)');
 g.fillStyle=ug;g.fillRect(-15,-1,30,6);
 g.restore();
 g.strokeStyle=rgba(PAL.leaf2,.5);g.lineWidth=1.1;
 g.beginPath();g.moveTo(-11,-4.6);g.bezierCurveTo(-6,-8.4,6,-8.4,11,-4.6);g.stroke();
 g.restore();
 /* --- руки и серп --- */
 function arm(ang,front){
  const sx=cx+(front?6.4:-6.4),sy=31+bob;
  const ex=sx+Math.cos(ang)*9.4,ey=sy+Math.sin(ang)*9.4;
  g.strokeStyle=front?PAL.ink3:PAL.ink2;g.lineWidth=4.2;g.lineCap='round';
  g.beginPath();g.moveTo(sx,sy);g.quadraticCurveTo((sx+ex)/2+1,(sy+ey)/2+1.6,ex,ey);g.stroke();
  g.fillStyle=PAL.cream3;ell(g,ex,ey,2.5,2.5);g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=1.1;ell(g,ex,ey,2.5,2.5);g.stroke();
  return[ex,ey];
 }
 arm(armB,false);
 const hand=arm(armA,true);
 if(blade!==null){
  g.save();g.translate(hand[0],hand[1]);g.rotate(blade);
  g.strokeStyle=PAL.bark;g.lineWidth=3.2;g.lineCap='round';
  g.beginPath();g.moveTo(-3,0);g.lineTo(10,0);g.stroke();
  g.strokeStyle=rgba(PAL.ink,.7);g.lineWidth=1;g.beginPath();g.moveTo(-3,0);g.lineTo(10,0);g.stroke();
  const bg2=g.createLinearGradient(9,-15,24,3);
  bg2.addColorStop(0,'#ffffff');bg2.addColorStop(.45,PAL.cream);bg2.addColorStop(1,PAL.steel);
  g.fillStyle=bg2;g.beginPath();
  g.moveTo(9,1.4);g.quadraticCurveTo(25,-3.4,21.4,-17);
  g.quadraticCurveTo(17.6,-6,8,-2.6);g.closePath();g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=1.7;g.stroke();
  g.strokeStyle=rgba(PAL.spore,.95);g.lineWidth=1.4;
  g.beginPath();g.moveTo(10,.4);g.quadraticCurveTo(24,-3.6,20.8,-16);g.stroke();
  g.fillStyle=rgba('#ffffff',.6);g.beginPath();
  g.moveTo(11,-1);g.quadraticCurveTo(19,-5,19.6,-12);g.quadraticCurveTo(15,-5,11,-2.6);g.closePath();g.fill();
  g.restore();
 }
 if(wallPress){g.fillStyle=rgba(PAL.ink,.35);g.fillRect(cx+9,26+bob,3,22);}
 /* --- блик по кромке плаща --- */
 g.strokeStyle=rgba(PAL.leaf,.34);g.lineWidth=1.4;
 g.beginPath();g.moveTo(cx+8.6,29+bob);g.bezierCurveTo(cx+13-cl*.5,37,cx+13-cl,46,cx+10.4-cl*1.2,fy-7+hem);g.stroke();
 if(motes){g.save();g.globalCompositeOperation='lighter';
  for(let i=0;i<3;i++){const a=A+i*2.1,r=13+Math.sin(A*1.3+i)*2.4;
   g.fillStyle=rgba(PAL.spore,.55);ell(g,cx+Math.cos(a)*r,34+Math.sin(a)*7,1.3,1.3);g.fill();}
  g.restore();}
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
