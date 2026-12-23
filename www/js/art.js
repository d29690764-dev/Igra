// www/js/art.js — лес, а не камень: земля с корневыми волокнами и мицелием, моховые кромки,
// свисающие корни с потолка, грибы-трутовики на стенах, живые стволы, пни, корневые арки.
'use strict';
const TS=TILE*ART,BGW=1600,BGH=760;
const TILES=[null,null,null],BGS=[null,null,null];
const TIDX={plat:32,spike:35,vine:37,bounce:39,up:41,gate:42,deco:43};
function cellRect(i){return{sx:(i%16)*TS,sy:Math.floor(i/16)*TS};}

(function forestTones(){
 const T=[
  {e1:'#55303a',e2:'#21121a',e3:'#7a4a48',fiber:'#a8705c',humus:'#160a10',lichen:'#c9805a'},
  {e1:'#85503a',e2:'#3a221e',e3:'#ad7248',fiber:'#d49a62',humus:'#271612',lichen:'#e0a850'},
  {e1:'#6e4538',e2:'#2c1d22',e3:'#9a6650',fiber:'#c8946a',humus:'#1e1216',lichen:'#d9a95a'}
 ];
 BIOMES.forEach(function(p,i){const t=T[i];
  p.earth1=t.e1;p.earth2=t.e2;p.earth3=t.e3;p.fiber=t.fiber; p.humus=t.humus;p.lichen=t.lichen;
  p.caps=[['#e8964c','#c2567a','#9a6ab0'],['#d9773c','#e8b04a','#9a5a80'],['#8a5a9e','#e0763c','#d9b44a']][i];
  p.leaves=[['#8a3450','#c2566a'],['#d0702c','#eeb040'],['#c2643a','#e39a45']][i];});
})();

function blobR(a,s){return 1+.13*Math.sin(3*a+s)+.07*Math.sin(5*a+s*1.7)+.04*Math.sin(8*a+s*.6);}
function blobPath(g,cx,cy,rx,ry,s){g.beginPath();
 for(let i=0;i<=32;i++){const a=i/32*TAU,k=blobR(a,s);
  const x=cx+Math.cos(a)*rx*k,y=cy+Math.sin(a)*ry*k;
  if(i===0)g.moveTo(x,y);else g.lineTo(x,y);}g.closePath();}
function blobHit(x,y,cx,cy,rx,ry,s){const dx=(x-cx)/rx,dy=(y-cy)/ry;
 return Math.sqrt(dx*dx+dy*dy)<=blobR(Math.atan2(dy,dx),s);}
function segDist(x,y,x1,y1,x2,y2){const dx=x2-x1,dy=y2-y1,L=dx*dx+dy*dy;
 let t=L?((x-x1)*dx+(y-y1)*dy)/L:0;t=clamp(t,0,1);
 return Math.hypot(x-(x1+dx*t),y-(y1+dy*t));}
function trunkW(f,y){const t=clamp((f.y2-y)/f.h,0,1);
 let w=f.w*(1-.30*t);
 if(y>f.y2-f.h*.14)w+=f.w*.75*Math.pow((y-(f.y2-f.h*.14))/(f.h*.14),1.6);
 return w;}
function grain(g,x,y,w,h,a){
 g.save();g.globalCompositeOperation='source-atop';g.globalAlpha=a===undefined?.55:a;
 g.fillStyle=noisePat('mottle',6,4,11,150,120,true);g.fillRect(x,y,w,h);
 g.globalAlpha=(a===undefined?.55:a)*.5;
 g.fillStyle=noisePat('fine',24,2,29,90,80,true);g.fillRect(x,y,w,h);
 g.restore();}
function rimTop(g,x,y,w,col,a){g.save();g.globalCompositeOperation='source-atop';
 const q=g.createLinearGradient(0,y,0,y+16);q.addColorStop(0,rgba(col,a));q.addColorStop(1,rgba(col,0));
 g.fillStyle=q;g.fillRect(x,y,w,16);g.restore();}
function aoTop(g,x,y,w,a){g.save();g.globalCompositeOperation='source-atop';
 const q=g.createLinearGradient(0,y,0,y+22);q.addColorStop(0,'rgba(6,12,9,'+a+')');q.addColorStop(1,'rgba(6,12,9,0)');
 g.fillStyle=q;g.fillRect(x,y,w,22);g.restore();}
function inkPath(g,w){g.strokeStyle=PAL.ink;g.lineWidth=w;g.lineJoin='round';g.stroke();}
function mossClump(g,x,y,s,p,seed){
 g.fillStyle=p.grass1;ell(g,x,y,s,s*.55);g.fill();
 g.fillStyle=p.grass2;ell(g,x-s*.2,y-s*.18,s*.7,s*.4);g.fill();
 g.fillStyle=rgba(p.grass3,.8);
 for(let i=0;i<4;i++){const a=-Math.PI+i/3*Math.PI;
  ell(g,x+Math.cos(a)*s*.6,y+Math.sin(a)*s*.3,s*.22,s*.16);g.fill();}}
function rootFinger(g,x,y,len,w,col,tip,seed){
 g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';
 const bend=(hash2(seed,3)%100/100-.5)*len*.5;
 g.beginPath();g.moveTo(x,y);
 g.quadraticCurveTo(x+bend*.6,y+len*.6,x+bend,y+len);g.stroke();
 g.lineWidth=Math.max(1,w*.45);
 g.beginPath();g.moveTo(x+bend*.5,y+len*.55);
 g.quadraticCurveTo(x+bend*.5+w,y+len*.75,x+bend*.5+w*1.4,y+len*.9);g.stroke();
 if(tip){g.fillStyle=tip;ell(g,x+bend,y+len,w*.5,w*.7);g.fill();}}

/* ---------- земля: корни, мицелий, подстилка, кромки ---------- */
function soilTile(g,mask,v,p){
 const S=TS,h=function(n){return hash2(mask*31+v*7,n)%1000/1000;};
 g.fillStyle=vgrad(g,0,0,S,p.earth1,p.earth2);g.fillRect(0,0,S,S);
 g.strokeStyle=rgba(p.fiber,.34);g.lineWidth=2.4;
 for(let i=0;i<4;i++){const y=S*(.12+i*.24)+h(i+11)*6;
  g.beginPath();g.moveTo(-2,y);
  g.bezierCurveTo(S*.28,y-5-h(i)*5,S*.62,y+5+h(i+3)*5,S+2,y-1);g.stroke();
  const bx=S*(.2+h(i+21)*.6);
  g.lineWidth=1.4;g.beginPath();g.moveTo(bx,y);
  g.quadraticCurveTo(bx+6,y+7,bx+3,y+13);g.stroke();g.lineWidth=2.4;}
 g.strokeStyle=rgba(p.fiber,.20);g.lineWidth=1.1;
 for(let i=0;i<5;i++){const x=h(i+31)*S,y=h(i+41)*S;
  g.beginPath();g.moveTo(x,y);
  g.bezierCurveTo(x+7,y+4,x-5,y+10,x+4,y+16);g.stroke();}
 g.strokeStyle=rgba(PAL.cream,p.light<.8?.22:.12);g.lineWidth=.9;
 for(let i=0;i<3;i++){const x=h(i+51)*S,y=h(i+61)*S;
  g.beginPath();g.moveTo(x,y);
  g.quadraticCurveTo(x+9,y+3,x+15,y+9);g.stroke();}
 for(let i=0;i<4;i++){const x=6+h(i+200)*(S-12),y=8+h(i+240)*(S-16),r=2.4+h(i+280)*3.6;
  const q=g.createRadialGradient(x-r*.35,y-r*.45,.5,x,y,r);
  q.addColorStop(0,mixHex(p.earth3,'#ffffff',.22));q.addColorStop(.72,p.earth3);q.addColorStop(1,p.earth2);
  g.fillStyle=q;ell(g,x,y,r,r*.74);g.fill();
  g.strokeStyle=rgba(p.humus,.55);g.lineWidth=1.1;ell(g,x,y,r,r*.74);g.stroke();}
 g.fillStyle=rgba(p.humus,.42);
 for(let i=0;i<7;i++){const x=h(i+300)*S,y=h(i+340)*S;
  g.save();g.translate(x,y);g.rotate(h(i+360)*TAU);
  ell(g,0,0,3.2,1.5);g.fill();g.restore();}
 if(mask&1){const q=g.createLinearGradient(0,0,0,16);
  q.addColorStop(0,rgba(p.humus,.6));q.addColorStop(1,rgba(p.humus,0));
  g.fillStyle=q;g.fillRect(0,0,S,16);}
 if(mask&8){
  g.fillStyle=rgba(p.humus,.45);g.fillRect(0,0,8,S);
  g.fillStyle=PAL.ink;g.fillRect(0,0,3.2,S);
  g.fillStyle=rgba(p.fiber,.34);g.fillRect(3.2,0,1.6,S);
  for(let y=4;y<S;y+=13){const w=4+h(y)*6;
   mossClump(g,4+w*.4,y+3,3.4+h(y+5)*2.4,p,y);}
  g.strokeStyle=rgba(p.fiber,.5);g.lineWidth=1.6;
  for(let i=0;i<2;i++){const y=8+i*22;
   g.beginPath();g.moveTo(3,y);g.quadraticCurveTo(11,y+5,7,y+13);g.stroke();}
  if(h(700)>.55){const y=S*(.3+h(710)*.4);
   g.fillStyle=PAL.cream3;g.beginPath();g.moveTo(3,y);
   g.quadraticCurveTo(13,y-2,12,y+5);g.quadraticCurveTo(7,y+7,3,y+5);g.closePath();g.fill();
   g.strokeStyle=PAL.ink;g.lineWidth=1.2;g.stroke();
   g.fillStyle=rgba(p.accent,.7);ell(g,8,y+2,3,1.6);g.fill();}}
 if(mask&2){
  g.fillStyle=rgba(p.humus,.45);g.fillRect(S-8,0,8,S);
  g.fillStyle=PAL.ink;g.fillRect(S-3.2,0,3.2,S);
  g.fillStyle=rgba(p.fiber,.24);g.fillRect(S-4.8,0,1.6,S);
  for(let y=9;y<S;y+=13){const w=4+h(y+9)*6;
   mossClump(g,S-4-w*.4,y+3,3.2+h(y+15)*2.2,p,y+9);}
  if(h(720)>.6){const y=S*(.25+h(730)*.45);
   g.fillStyle=PAL.cream3;g.beginPath();g.moveTo(S-3,y);
   g.quadraticCurveTo(S-13,y-2,S-12,y+5);g.quadraticCurveTo(S-7,y+7,S-3,y+5);g.closePath();g.fill();
   g.strokeStyle=PAL.ink;g.lineWidth=1.2;g.stroke();
   g.fillStyle=rgba(p.accent,.7);ell(g,S-8,y+2,3,1.6);g.fill();}}
 if(mask&4){
  g.fillStyle=rgba(p.humus,.5);g.fillRect(0,S-9,S,9);
  g.fillStyle=PAL.ink;g.fillRect(0,S-3.2,S,3.2);
  for(let i=0;i<3;i++){const x=7+i*(S-14)/2,l=7+h(i+600)*13;
   rootFinger(g,x,S-4,l,3.2,p.fiber,p.light<.8?rgba(p.accent,.85):null,i*7+mask);}
  for(let i=0;i<2;i++){const x=12+i*22,l=5+h(i+640)*8;
   g.strokeStyle=rgba(p.grass1,.75);g.lineWidth=2.4;g.lineCap='round';
   g.beginPath();g.moveTo(x,S-5);g.quadraticCurveTo(x+3,S-5+l*.6,x-1,S-5+l);g.stroke();
   g.fillStyle=rgba(p.grass2,.8);ell(g,x-1,S-5+l,2.4,1.8);g.fill();}}
 grain(g,0,0,S,S,.5);}

/* ---------- кромка пола ---------- */
function grassRun(g,px,py,w,p,seed,inL,inR){
 const x0=px+(inL?11:0),x1=px+w-(inR?11:0),ww=x1-x0;if(ww<=2)return;
 const h=function(n){return hash2(seed,n)%1000/1000;};
 aoTop(g,x0,py+9,ww,.36);
 g.fillStyle=vgrad(g,x0,py,17,p.grass2,p.grass1);
 g.beginPath();g.moveTo(x0,py);g.lineTo(x1,py);g.lineTo(x1,py+10);
 for(let x=x1;x>=x0;x-=5)g.lineTo(x,py+8+h(x)*8);
 g.closePath();g.fill();
 const n=Math.max(3,Math.round(ww/5));
 for(let i=0;i<n;i++){
  const x=x0+2+i*(ww-4)/n,bh=6+h(i+340)*13,lean=(h(i+380)-.5)*7;
  g.fillStyle=i%3===0?p.grass1:(i%3===1?p.grass2:p.grass3);
  g.beginPath();g.moveTo(x-2.2,py+7);
  g.quadraticCurveTo(x+lean*.6,py+7-bh*.6,x+lean,py+7-bh);
  g.quadraticCurveTo(x+lean*.4+2,py+7-bh*.5,x+2.6,py+7);g.closePath();g.fill();
  g.fillStyle=rgba(PAL.leaf2,.5);
  g.beginPath();g.moveTo(x+lean-.8,py+7-bh);g.lineTo(x+lean+.8,py+7-bh+2.5);g.lineTo(x+lean+.2,py+7-bh+3);g.closePath();g.fill();}
 for(let i=0;i<3;i++){const x=x0+4+h(i+800)*(ww-8),l=5+h(i+820)*11;
  g.fillStyle=rgba(p.grass1,.75);
  g.beginPath();g.moveTo(x-1.6,py+9);g.quadraticCurveTo(x+1.4,py+9+l*.6,x-.6,py+9+l);
  g.lineTo(x+1.8,py+9+l*.8);g.quadraticCurveTo(x+2.6,py+9+l*.4,x+1.6,py+9);g.closePath();g.fill();}
 g.fillStyle=rgba(p.humus,.5);
 for(let i=0;i<3;i++){const x=x0+3+h(i+850)*(ww-6);
  g.save();g.translate(x,py+3);g.rotate(h(i+870)*TAU);ell(g,0,0,3.4,1.5);g.fill();g.restore();}
 g.fillStyle='rgba(255,255,255,.20)';g.fillRect(x0,py,ww,1.8);
 g.fillStyle=rgba(p.lichen,.30);g.fillRect(x0,py+1.8,ww,1.2);
 if(h(500)>.58){const fx=x0+ww*(.2+h(510)*.6);
  g.strokeStyle=p.grass1;g.lineWidth=1.6;g.beginPath();g.moveTo(fx,py+3);g.lineTo(fx,py-5);g.stroke();
  g.fillStyle=p.accent;for(let i=0;i<5;i++){const a=i/5*TAU;ell(g,fx+Math.cos(a)*3.4,py-6+Math.sin(a)*3.4,2.2,2.2);g.fill();}
  g.fillStyle=PAL.cream;ell(g,fx,py-6,1.5,1.5);g.fill();}
 if(h(520)>.74){const mx=x0+ww*(.15+h(530)*.7);
  g.fillStyle=PAL.cream2;g.fillRect(mx-1.5,py-8,3,9);
  const q=g.createRadialGradient(mx-2,py-11,.5,mx,py-9,6);
  q.addColorStop(0,PAL.cream);q.addColorStop(1,p.accent);
  g.fillStyle=q;ell(g,mx,py-9,5.2,3.6);g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=1.1;ell(g,mx,py-9,5.2,3.6);g.stroke();}
 if(p.light<.8&&h(560)>.8){g.save();g.globalCompositeOperation='lighter';
  const gx=x0+ww*(.3+h(570)*.4);
  const rg=g.createRadialGradient(gx,py-3,.5,gx,py-3,9);
  rg.addColorStop(0,rgba(p.accent,.5));rg.addColorStop(1,rgba(p.accent,0));
  g.fillStyle=rg;g.fillRect(gx-9,py-12,18,18);g.restore();}
 g.strokeStyle=rgba(PAL.ink,.85);g.lineWidth=2.2;g.beginPath();g.moveTo(x0,py+1);g.lineTo(x1,py+1);g.stroke();}

/* ---------- тонкие тайлы ---------- */
function platTile(g,v,p){const S=TS;
 g.fillStyle=vgrad(g,0,4,S*.44,PAL.bark3,PAL.bark);rr(g,0,5,S,S*.42,8);g.fill();
 g.strokeStyle=PAL.ink;g.lineWidth=2.4;rr(g,0,5,S,S*.42,8);g.stroke();
 g.strokeStyle='rgba(0,0,0,.24)';g.lineWidth=1.3;
 for(let i=0;i<4;i++){const y=9+i*3.4;g.beginPath();g.moveTo(2,y);g.bezierCurveTo(S*.3,y-2,S*.6,y+2,S-2,y);g.stroke();}
 g.fillStyle=p.grass2;g.beginPath();g.moveTo(0,7);
 for(let x=0;x<=S;x+=4)g.lineTo(x,5+Math.sin(x*.6+v)*1.8);
 g.lineTo(S,11);g.lineTo(0,11);g.closePath();g.fill();
 g.fillStyle=p.grass3;for(let i=0;i<8;i++){const x=2+i*(S-4)/7;g.fillRect(x,3+(i%2),2,4);}
 g.fillStyle=p.grass1;ell(g,S*.2+v*4,S*.46,5,3.4);g.fill();ell(g,S*.75-v*3,S*.48,4,3);g.fill();
 grain(g,0,0,S,S,.45);}
function spikeTile(g,v,p){const S=TS;
 g.fillStyle=p.earth2;rr(g,0,S*.74,S,S*.26,4);g.fill();
 for(let i=0;i<3;i++){const bx=3+i*(S-6)/3,w=(S-8)/3;
  const q=g.createLinearGradient(bx,S*.78,bx+w*.5,S*.08);
  q.addColorStop(0,PAL.cream3);q.addColorStop(.55,PAL.cream);q.addColorStop(1,p.accent);
  g.fillStyle=q;g.beginPath();g.moveTo(bx,S*.80);g.lineTo(bx+w*.5,S*(.08+v*.05));g.lineTo(bx+w,S*.80);g.closePath();g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=2;g.stroke();
  g.fillStyle='rgba(255,255,255,.5)';g.beginPath();g.moveTo(bx+w*.42,S*.72);g.lineTo(bx+w*.5,S*.2);g.lineTo(bx+w*.56,S*.72);g.closePath();g.fill();}
 grain(g,0,0,S,S,.4);}
function vineTile(g,v,p){const S=TS;
 g.strokeStyle=p.grass1;g.lineWidth=7.5;g.beginPath();
 g.moveTo(S*.5+Math.sin(v)*3,0);g.bezierCurveTo(S*.5+7,S*.35,S*.5-7,S*.65,S*.5+Math.cos(v)*3,S);g.stroke();
 g.strokeStyle=p.grass3;g.lineWidth=2.6;g.beginPath();
 g.moveTo(S*.5-1+Math.sin(v)*3,0);g.bezierCurveTo(S*.5+5,S*.35,S*.5-9,S*.65,S*.5-1+Math.cos(v)*3,S);g.stroke();
 for(let i=0;i<3;i++){const y=S*(.18+i*.32),s=i%2?1:-1;
  g.save();g.translate(S*.5+s*8,y);g.rotate(s*.5);
  const q=g.createLinearGradient(-7,0,7,0);q.addColorStop(0,p.grass1);q.addColorStop(1,p.grass3);
  g.fillStyle=q;ell(g,0,0,7.5,3.8);g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=1.3;ell(g,0,0,7.5,3.8);g.stroke();
  g.strokeStyle=rgba(PAL.leaf2,.6);g.lineWidth=.9;g.beginPath();g.moveTo(-6,0);g.lineTo(6,0);g.stroke();g.restore();}
 g.fillStyle=p.accent;ell(g,S*.5,S*.5,2.4,2.4);g.fill();}
function bounceTile(g,sq,p){const S=TS,cy=S*(.62+sq*.14);
 g.fillStyle=PAL.cream2;rr(g,S*.40,cy,S*.20,S*.36-sq*6,4);g.fill();
 g.strokeStyle=PAL.ink;g.lineWidth=2.2;rr(g,S*.40,cy,S*.20,S*.36-sq*6,4);g.stroke();
 const rx=S*(.44+sq*.10),ry=S*(.26-sq*.10);
 const q=g.createRadialGradient(S*.4,cy-ry*.5,2,S*.5,cy,rx);
 q.addColorStop(0,PAL.cream);q.addColorStop(.7,PAL.cream2);q.addColorStop(1,PAL.cream3);
 g.fillStyle=q;ell(g,S*.5,cy,rx,ry);g.fill();
 g.strokeStyle=PAL.ink;g.lineWidth=2.6;ell(g,S*.5,cy,rx,ry);g.stroke();
 g.fillStyle=p.accent;[[.32,-.3],[.62,-.45],[.5,-.05],[.75,-.15]].forEach(function(s){
  ell(g,S*(.5+s[0]-.5),cy+ry*s[1],3.4,2.6);g.fill();});
 g.fillStyle='rgba(255,255,255,.45)';ell(g,S*.38,cy-ry*.5,rx*.28,ry*.22);g.fill();
 grain(g,0,0,S,S,.35);}
function upTile(g,p){const S=TS;const q=g.createLinearGradient(0,S,0,0);
 q.addColorStop(0,'rgba(121,242,180,.05)');q.addColorStop(.5,'rgba(121,242,180,.22)');q.addColorStop(1,'rgba(200,255,226,.05)');
 g.fillStyle=q;g.fillRect(S*.14,0,S*.72,S);
 g.strokeStyle='rgba(200,255,226,.5)';g.lineWidth=2;
 for(let i=0;i<3;i++){g.beginPath();const x=S*(.3+i*.2);
  g.moveTo(x,S);g.bezierCurveTo(x+8,S*.66,x-8,S*.33,x,S);g.stroke();}}
function gateTile(g,p){const S=TS;
 g.fillStyle='rgba(62,125,76,.42)';g.fillRect(S*.08,0,S*.84,S);
 g.strokeStyle=p.accent;g.lineWidth=2.4;
 for(let i=0;i<4;i++){g.beginPath();g.moveTo(S*.12,i*S/4+4);g.lineTo(S*.88,i*S/4+4);g.stroke();}
 g.strokeStyle=PAL.cream;g.lineWidth=2;g.strokeRect(S*.08,1,S*.84,S-2);
 g.fillStyle=p.accent;ell(g,S*.5,S*.5,4,6);g.fill();}
function decoTile(g,k,p){const S=TS;
 if(k===0){for(let i=0;i<3;i++){const x=S*(.28+i*.22),hgt=S*(.22+(i%2)*.12);
  g.fillStyle=PAL.cream2;rr(g,x-2,S-hgt,4,hgt,2);g.fill();
  const q=g.createRadialGradient(x-2,S-hgt-1,.5,x,S-hgt,6);
  q.addColorStop(0,PAL.cream);q.addColorStop(1,i%2?p.accent:PAL.cream3);
  g.fillStyle=q;ell(g,x,S-hgt,6,4);g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=1.4;ell(g,x,S-hgt,6,4);g.stroke();}}
 else if(k===1){for(let i=0;i<5;i++){const a=-Math.PI/2+(i-2)*.34;
  g.strokeStyle=i%2?p.grass1:p.grass2;g.lineWidth=2.6;
  g.beginPath();g.moveTo(S*.5,S);
  g.quadraticCurveTo(S*.5+Math.cos(a)*10,S*.6,S*.5+Math.cos(a)*20,S*.34+Math.abs(i-2)*4);g.stroke();
  g.fillStyle=p.grass3;for(let t=1;t<=4;t++){const u=t/4;
   ell(g,S*.5+Math.cos(a)*20*u,S-(S*.66)*u,3.2*(1-u*.4),1.8);g.fill();}}}
 else if(k===2){const q=g.createRadialGradient(S*.42,S*.76,1,S*.5,S*.82,S*.26);
  q.addColorStop(0,mixHex(p.earth3,'#ffffff',.25));q.addColorStop(1,p.earth2);
  g.fillStyle=q;ell(g,S*.5,S*.82,S*.24,S*.16);g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=1.6;ell(g,S*.5,S*.82,S*.24,S*.16);g.stroke();
  mossClump(g,S*.44,S*.72,4,p,k);}
 else if(k===3){g.strokeStyle=p.grass1;g.lineWidth=2;g.beginPath();g.moveTo(S*.5,S);g.lineTo(S*.5,S*.5);g.stroke();
  g.fillStyle=PAL.gold;for(let i=0;i<5;i++){const a=i/5*TAU;ell(g,S*.5+Math.cos(a)*5,S*.46+Math.sin(a)*5,3.4,3.4);g.fill();}
  g.fillStyle=PAL.cream;ell(g,S*.5,S*.46,2.6,2.6);g.fill();}
 else if(k===4){for(let i=0;i<7;i++){const x=4+i*(S-8)/6;
  g.fillStyle=i%2?p.grass1:p.grass2;
  g.beginPath();g.moveTo(x,S);g.quadraticCurveTo(x+2,S*.6,x-1,S*.42);g.quadraticCurveTo(x+4,S*.7,x+4,S);g.closePath();g.fill();}}
 else{g.fillStyle='rgba(121,242,180,.22)';ell(g,S*.5,S*.6,10,10);g.fill();
  g.fillStyle=p.accent;ell(g,S*.5,S*.6,4.4,5.4);g.fill();
  g.fillStyle=PAL.cream;ell(g,S*.46,S*.55,1.8,2);g.fill();}}
function bakeTiles(bi){const p=BIOMES[bi],o=mk(16*TS,4*TS),g=o.g;
 for(let m=0;m<16;m++)for(let v=0;v<2;v++){const i=m*2+v,r=cellRect(i);
  g.save();g.translate(r.sx,r.sy);soilTile(g,m,v,p);g.restore();}
 const put=function(i,fn){const r=cellRect(i);g.save();g.translate(r.sx,r.sy);fn(g);g.restore();};
 for(let v=0;v<3;v++)put(TIDX.plat+v,function(q){platTile(q,v,p);});
 for(let v=0;v<2;v++)put(TIDX.spike+v,function(q){spikeTile(q,v,p);});
 for(let v=0;v<2;v++)put(TIDX.vine+v,function(q){vineTile(q,v,p);});
 put(TIDX.bounce,function(q){bounceTile(q,0,p);});put(TIDX.bounce+1,function(q){bounceTile(q,1,p);});
 put(TIDX.up,function(q){upTile(q,p);});put(TIDX.gate,function(q){gateTile(q,p);});
 for(let k=0;k<6;k++)put(TIDX.deco+k,function(q){decoTile(q,k,p);});
 TILES[bi]=o.c;}
function getTiles(bi){if(!TILES[bi])bakeTiles(bi);return TILES[bi];}

/* ================= ЖИВОЙ ЛЕС ================= */
function paintTrunk(g,f,p){
 const cx=f.cx,bot=f.y2,top=f.y2-f.h,crown=f.crown!==false;
 g.save();
 g.fillStyle='rgba(0,0,0,.30)';ell(g,cx,bot+3,f.w*.85,7);g.fill();
 const path=function(){g.beginPath();
  const steps=22;
  for(let i=0;i<=steps;i++){const y=bot-(f.h*i/steps),w=trunkW(f,y)/2;
   const x=cx-w+Math.sin(i*.55+f.s)*2.6;if(i===0)g.moveTo(x,y);else g.lineTo(x,y);}
  if(crown){g.lineTo(cx+trunkW(f,top)/2,top);}
  else{const wt=trunkW(f,top)/2;
   g.lineTo(cx+wt*.55,top-7);g.lineTo(cx+wt*.15,top+4);
   g.lineTo(cx-wt*.3,top-9);g.lineTo(cx-wt*.7,top+2);}
  for(let i=steps;i>=0;i--){const y=bot-(f.h*i/steps),w=trunkW(f,y)/2;
   g.lineTo(cx+w+Math.sin(i*.55+f.s)*2.6,y);}
  g.closePath();};
 path();
 const q=g.createLinearGradient(cx-f.w*.8,0,cx+f.w*.8,0);
 q.addColorStop(0,PAL.bark);q.addColorStop(.30,mixHex(PAL.bark3,'#ffffff',.16));
 q.addColorStop(.62,PAL.bark2);q.addColorStop(1,PAL.bark);
 g.fillStyle=q;g.fill();inkPath(g,3.4);
 g.save();path();g.clip();
 g.strokeStyle='rgba(0,0,0,.26)';g.lineWidth=2.2;
 for(let i=0;i<9;i++){const ox=cx-f.w*.62+i*f.w*.155;
  g.beginPath();g.moveTo(ox,bot);
  g.bezierCurveTo(ox+7,bot-f.h*.35,ox-7,bot-f.h*.7,ox+3,top);g.stroke();}
 g.strokeStyle=rgba(PAL.bark3,.42);g.lineWidth=1.2;
 for(let i=0;i<7;i++){const ox=cx-f.w*.55+i*f.w*.18;
  g.beginPath();g.moveTo(ox,bot);
  g.bezierCurveTo(ox-5,bot-f.h*.4,ox+5,bot-f.h*.75,ox-2,top);g.stroke();}
 g.fillStyle=rgba(p.grass1,.55);
 g.beginPath();g.moveTo(cx-f.w*.9,bot);g.lineTo(cx-f.w*.28,bot);
 g.lineTo(cx-f.w*.24,top);g.lineTo(cx-f.w*.9,top);g.closePath();g.fill();
 for(let i=0;i<5;i++){const y=bot-f.h*(.12+i*.17),x=cx-f.w*.5+((f.id*7+i*13)%9);
  mossClump(g,x,y,5+((f.id+i)%4),p,f.id*3+i);}
 g.fillStyle=rgba(p.lichen,.30);
 for(let i=0;i<4;i++){const y=bot-f.h*(.2+i*.2),x=cx+f.w*.2+((f.id*5+i*11)%11);
  ell(g,x,y,6,4);g.fill();}
 const ky=bot-f.h*(.34+f.knot*.28);
 g.fillStyle='rgba(18,12,9,.82)';ell(g,cx+f.w*.14,ky,f.w*.15,f.w*.21);g.fill();
 g.strokeStyle=PAL.bark;g.lineWidth=3;ell(g,cx+f.w*.14,ky,f.w*.19,f.w*.26);g.stroke();
 g.strokeStyle=rgba(PAL.bark3,.5);g.lineWidth=1.4;ell(g,cx+f.w*.14,ky,f.w*.10,f.w*.15);g.stroke();
 grain(g,cx-f.w,top-14,f.w*2,f.h+24,.6);
 rimTop(g,cx-f.w,top-10,f.w*2,PAL.cream,.14);
 g.restore();
 g.strokeStyle=PAL.bark2;g.lineWidth=Math.max(6,f.w*.22);g.lineCap='round';
 for(let i=0;i<3;i++){
  const dir=i%2?1:-1,y=bot-6-i*7,L=f.w*(1.1+i*.35);
  g.beginPath();g.moveTo(cx+dir*f.w*.3,y);
  g.quadraticCurveTo(cx+dir*L*.7,y+4,cx+dir*L,y+12);g.stroke();}
 g.strokeStyle=rgba(PAL.ink,.5);g.lineWidth=1.6;
 for(let i=0;i<3;i++){const dir=i%2?1:-1,y=bot-6-i*7,L=f.w*(1.1+i*.35);
  g.beginPath();g.moveTo(cx+dir*f.w*.3,y);
  g.quadraticCurveTo(cx+dir*L*.7,y+4,cx+dir*L,y+12);g.stroke();}
 if(crown){
  g.strokeStyle=PAL.bark2;g.lineWidth=Math.max(5,f.w*.16);
  for(let i=0;i<4;i++){
   const dir=i%2?1:-1,y=top+f.h*(.03+i*.06),L=f.w*(1.6+i*.45);
   g.beginPath();g.moveTo(cx,y);
   g.quadraticCurveTo(cx+dir*L*.55,y-16,cx+dir*L,y-34);g.stroke();
   g.fillStyle=i%2?p.grass2:p.grass1;
   for(let k=0;k<5;k++){
    ell(g,cx+dir*L*(.42+k*.15),y-26-k*5,f.w*(.52-k*.06),f.w*(.32-k*.035));g.fill();}
   g.fillStyle=rgba(p.grass3,.7);
   for(let k=0;k<3;k++){ell(g,cx+dir*L*(.5+k*.2),y-32-k*5,f.w*.24,f.w*.15);g.fill();}}
  g.fillStyle=rgba(p.grass1,.85);
  for(let i=0;i<5;i++){const x=cx-f.w*.5+i*f.w*.25,l=10+((f.id*5+i*9)%16);
   g.beginPath();g.moveTo(x-1.6,top+8);g.quadraticCurveTo(x+1.4,top+8+l*.6,x-.6,top+8+l);
   g.lineTo(x+1.8,top+8+l*.8);g.quadraticCurveTo(x+2.6,top+8+l*.4,x+1.6,top+8);g.closePath();g.fill();}
 }else{
  g.fillStyle=PAL.cream3;ell(g,cx,top-2,trunkW(f,top)/2*.9,5);g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=2;ell(g,cx,top-2,trunkW(f,top)/2*.9,5);g.stroke();
  g.strokeStyle='rgba(90,70,50,.6)';g.lineWidth=1.4;
  for(let i=1;i<=3;i++){ell(g,cx,top-2,trunkW(f,top)/2*.9*i/4,5*i/4);g.stroke();}
  mossClump(g,cx-f.w*.28,top-3,6,p,f.id);
  mossClump(g,cx+f.w*.3,top-1,5,p,f.id+5);
  g.strokeStyle=p.grass2;g.lineWidth=2.4;
  for(let i=0;i<3;i++){const x=cx-f.w*.2+i*f.w*.22;
   g.beginPath();g.moveTo(x,top-2);g.quadraticCurveTo(x+3,top-14,x-1,top-22);g.stroke();
   g.fillStyle=p.grass3;ell(g,x-1,top-22,3.4,2.2);g.fill();}
 }
 g.restore();}
function paintArch(g,f,p){
 g.save();g.lineCap='round';
 const legs=[[f.x1,f.base,f.x1+f.w*.12,f.top+f.h*.35],[f.x2,f.base,f.x2-f.w*.12,f.top+f.h*.35]];
 g.strokeStyle='rgba(0,0,0,.26)';g.lineWidth=f.th+8;
 legs.forEach(function(L){g.beginPath();g.moveTo(L[0]+4,L[1]+6);
  g.quadraticCurveTo(L[2]+4,(L[1]+L[3])/2+6,L[2]+4,L[3]+6);g.stroke();});
 g.strokeStyle=PAL.ink;g.lineWidth=f.th+8;
 legs.forEach(function(L){g.beginPath();g.moveTo(L[0],L[1]);g.quadraticCurveTo(L[2],(L[1]+L[3])/2,L[2],L[3]);g.stroke();});
 g.beginPath();g.moveTo(f.x1+f.w*.12,f.top+f.h*.35);
 g.quadraticCurveTo(f.cx,f.top-f.h*.28,f.x2-f.w*.12,f.top+f.h*.35);g.stroke();
 const q=g.createLinearGradient(f.x1,0,f.x2,0);
 q.addColorStop(0,PAL.bark);q.addColorStop(.4,PAL.bark3);q.addColorStop(1,PAL.bark2);
 g.strokeStyle=q;g.lineWidth=f.th;
 legs.forEach(function(L){g.beginPath();g.moveTo(L[0],L[1]);g.quadraticCurveTo(L[2],(L[1]+L[3])/2,L[2],L[3]);g.stroke();});
 g.beginPath();g.moveTo(f.x1+f.w*.12,f.top+f.h*.35);
 g.quadraticCurveTo(f.cx,f.top-f.h*.28,f.x2-f.w*.12,f.top+f.h*.35);g.stroke();
 g.strokeStyle='rgba(0,0,0,.24)';g.lineWidth=2;
 for(let i=0;i<7;i++){const t=i/6,x=f.x1+f.w*.12+(f.w*.76)*t;
  const y=f.top+f.h*.35-Math.sin(t*Math.PI)*f.h*.5;
  g.beginPath();g.moveTo(x,y-f.th*.3);g.lineTo(x,y+f.th*.3);g.stroke();}
 g.strokeStyle=rgba(PAL.bark3,.4);g.lineWidth=1.2;
 legs.forEach(function(L){g.beginPath();g.moveTo(L[0]-3,L[1]);
  g.quadraticCurveTo(L[2]-3,(L[1]+L[3])/2,L[2]-3,L[3]);g.stroke();});
 for(let i=0;i<9;i++){const t=i/8,x=f.x1+f.w*.12+(f.w*.76)*t;
  const y=f.top+f.h*.35-Math.sin(t*Math.PI)*f.h*.5-f.th*.45;
  mossClump(g,x,y,5+((f.id+i)%3),p,f.id*3+i);}
 for(let i=0;i<6;i++){const t=(i+.5)/6,x=f.x1+f.w*.12+(f.w*.76)*t;
  const y=f.top+f.h*.35-Math.sin(t*Math.PI)*f.h*.5+f.th*.4;
  rootFinger(g,x,y,16+((f.id*3+i*7)%20),2.6,p.grass1,
   p.light<.8?rgba(p.accent,.8):null,f.id+i);}
 g.fillStyle=rgba(p.grass2,.85);
 for(let i=0;i<5;i++){const t=.15+i*.18,x=f.x1+f.w*.12+(f.w*.76)*t;
  const y=f.top+f.h*.35-Math.sin(t*Math.PI)*f.h*.5-f.th*.6;
  ell(g,x,y-4,9,5);g.fill();}
 g.restore();}
function paintShelf(g,f,p){
 g.save();
 const y=f.y,x1=f.x1,x2=f.x2,th=f.th,side=f.side||1;
 const ax=side>0?x1:x2;
 g.fillStyle='rgba(0,0,0,.26)';
 g.beginPath();g.moveTo(x1+3,y+7);g.lineTo(x2+3,y+7);g.lineTo(x2+3,y+th+9);g.lineTo(x1+3,y+th+9);g.closePath();g.fill();
 const path=function(){g.beginPath();
  g.moveTo(ax,y-2);
  g.quadraticCurveTo((x1+x2)/2,y-6,side>0?x2:x1,y+th*.35);
  g.quadraticCurveTo((x1+x2)/2,y+th+6,ax,y+th);
  g.closePath();};
 path();
 const q=g.createLinearGradient(0,y-6,0,y+th+6);
 q.addColorStop(0,mixHex(PAL.bark3,'#ffffff',.18));q.addColorStop(.55,PAL.bark2);q.addColorStop(1,PAL.bark);
 g.fillStyle=q;g.fill();inkPath(g,3);
 g.save();path();g.clip();
 g.strokeStyle='rgba(0,0,0,.22)';g.lineWidth=1.6;
 for(let i=1;i<5;i++){const t=i/5;
  g.beginPath();g.moveTo(ax,y+th*.5);
  g.quadraticCurveTo((x1+x2)/2,y-6+t*10,side>0?x2:x1,y+th*.35+t*4);g.stroke();}
 grain(g,x1-4,y-8,x2-x1+8,th+16,.55);
 rimTop(g,x1-4,y-8,x2-x1+8,PAL.cream,.18);
 g.restore();
 g.fillStyle=PAL.cream3;
 g.beginPath();g.moveTo(ax,y-1);
 g.quadraticCurveTo((x1+x2)/2,y-5,side>0?x2:x1,y+th*.3);
 g.quadraticCurveTo((x1+x2)/2,y+2,ax,y+3);g.closePath();g.fill();
 g.strokeStyle=rgba(p.humus,.5);g.lineWidth=1.2;
 for(let i=1;i<4;i++){const t=i/4;
  g.beginPath();g.moveTo(ax,y+1);
  g.quadraticCurveTo((x1+x2)/2,y-4+t*6,side>0?x2:x1,y+th*.3+t*2);g.stroke();}
 mossClump(g,ax+side*6,y-2,6,p,f.id);
 mossClump(g,(x1+x2)/2,y-3,5,p,f.id+3);
 g.fillStyle=p.grass3;
 for(let i=0;i<4;i++){const x=x1+8+i*(x2-x1-16)/3;
  g.beginPath();g.moveTo(x-2,y-2);g.quadraticCurveTo(x+1,y-12,x+3,y-2);g.closePath();g.fill();}
 for(let i=0;i<3;i++){const x=x1+12+i*(x2-x1-24)/2,l=8+((f.id*5+i*9)%12);
  rootFinger(g,x,y+th,l,2.2,p.fiber,null,f.id+i);}
 g.restore();}
function paintStalag(g,f,p){
 g.save();
 g.fillStyle='rgba(0,0,0,.26)';ell(g,f.cx,f.base+2,f.rx*1.1,5);g.fill();
 const path=function(){g.beginPath();g.moveTo(f.cx-f.rx-5,f.base);
  g.bezierCurveTo(f.cx-f.rx*.5,f.base-f.h*.4,f.cx-f.rx*.3,f.base-f.h*.75,f.cx-2,f.base-f.h-6);
  g.bezierCurveTo(f.cx+f.rx*.3,f.base-f.h*.75,f.cx+f.rx*.5,f.base-f.h*.4,f.cx+f.rx+5,f.base);
  g.closePath();};
 path();
 const q=g.createLinearGradient(f.cx-f.rx,0,f.cx+f.rx,0);
 q.addColorStop(0,PAL.bark);q.addColorStop(.36,PAL.bark3);q.addColorStop(1,PAL.bark2);
 g.fillStyle=q;g.fill();inkPath(g,3);
 g.save();path();g.clip();
 g.strokeStyle='rgba(0,0,0,.26)';g.lineWidth=2;
 for(let i=0;i<4;i++){const ox=f.cx-f.rx*.6+i*f.rx*.4;
  g.beginPath();g.moveTo(ox,f.base);
  g.bezierCurveTo(ox+4,f.base-f.h*.4,ox-4,f.base-f.h*.7,ox,f.base-f.h);g.stroke();}
 g.fillStyle=rgba(p.grass1,.5);
 g.beginPath();g.moveTo(f.cx-f.rx,f.base);g.lineTo(f.cx-f.rx*.3,f.base);
  g.lineTo(f.cx-f.rx*.2,f.base-f.h);g.lineTo(f.cx-f.rx,f.base-f.h);g.closePath();g.fill();
 grain(g,f.cx-f.rx-6,f.base-f.h-10,f.rx*2+12,f.h+16,.6);
 g.restore();
 mossClump(g,f.cx-f.rx*.5,f.base-4,6,p,f.id);
 mossClump(g,f.cx+f.rx*.4,f.base-2,5,p,f.id+2);
 g.strokeStyle=p.grass2;g.lineWidth=2.2;
 g.beginPath();g.moveTo(f.cx-2,f.base-f.h-4);g.quadraticCurveTo(f.cx+4,f.base-f.h-14,f.cx,f.base-f.h-20);g.stroke();
 g.fillStyle=p.accent;ell(g,f.cx,f.base-f.h-20,3.2,4);g.fill();
 g.restore();}
function paintBoulder(g,f,p){
 const s=f.s;
 g.save();
 blobPath(g,f.cx,f.cy+9,f.rx+9,f.ry+8,s);g.fillStyle='rgba(0,0,0,.30)';g.fill();
 blobPath(g,f.cx,f.cy,f.rx+6,f.ry+6,s);
 const q=g.createLinearGradient(f.cx-f.rx,f.cy-f.ry,f.cx+f.rx*.4,f.cy+f.ry);
 q.addColorStop(0,mixHex(p.earth3,'#ffffff',.20));q.addColorStop(.5,p.earth1);q.addColorStop(1,p.earth2);
 g.fillStyle=q;g.fill();inkPath(g,3.4);
 g.save();blobPath(g,f.cx,f.cy,f.rx+6,f.ry+6,s);g.clip();
 g.strokeStyle=rgba(p.humus,.45);g.lineWidth=2.4;
 for(let i=0;i<4;i++){const h=hash2(f.id,i+90)%1000/1000;
  g.beginPath();g.moveTo(f.cx-f.rx*.8,f.cy+(h-.5)*f.ry);
  g.bezierCurveTo(f.cx-f.rx*.2,f.cy+(h-.7)*f.ry,f.cx+f.rx*.3,f.cy+(h-.2)*f.ry,f.cx+f.rx*.9,f.cy+(h-.6)*f.ry);g.stroke();}
 g.strokeStyle=rgba(p.fiber,.4);g.lineWidth=1.8;
 for(let i=0;i<3;i++){const a=i/3*TAU+s;
  g.beginPath();g.moveTo(f.cx,f.cy);
  g.quadraticCurveTo(f.cx+Math.cos(a)*f.rx*.6,f.cy+Math.sin(a)*f.ry*.5,
   f.cx+Math.cos(a)*f.rx,f.cy+Math.sin(a)*f.ry);g.stroke();}
 g.fillStyle=rgba(p.grass1,.88);
 g.beginPath();g.moveTo(f.cx-f.rx-4,f.cy-f.ry*.3);
 for(let x=-f.rx;x<=f.rx;x+=7)g.lineTo(f.cx+x,f.cy-f.ry*.66+Math.sin(x*.07+s)*5);
 g.lineTo(f.cx+f.rx+4,f.cy-f.ry*.05);g.lineTo(f.cx-f.rx-4,f.cy-f.ry*.05);g.closePath();g.fill();
 for(let i=0;i<4;i++){const x=f.cx-f.rx*.6+i*f.rx*.4;
  mossClump(g,x,f.cy-f.ry*.6,6+((f.id+i)%4),p,f.id*3+i);}
 g.fillStyle=rgba(p.lichen,.32);
 for(let i=0;i<3;i++){ell(g,f.cx-f.rx*.3+i*f.rx*.35,f.cy+f.ry*.2,7,4.5);g.fill();}
 grain(g,f.cx-f.rx-10,f.cy-f.ry-10,f.rx*2+20,f.ry*2+20,.6);
 rimTop(g,f.cx-f.rx-10,f.cy-f.ry-8,f.rx*2+20,PAL.cream,.20);
 g.restore();
 g.fillStyle=p.grass3;
 for(let i=0;i<8;i++){const x=f.cx-f.rx*.82+i*f.rx*.235,y=f.cy-f.ry*.68+Math.sin(i+s)*4;
  g.beginPath();g.moveTo(x-2,y+4);g.quadraticCurveTo(x+1,y-9,x+3,y+4);g.closePath();g.fill();}
 g.restore();}
function paintLog(g,f,p){
 const dx=Math.cos(f.a)*f.L/2,dy=Math.sin(f.a)*f.L/2;
 const x1=f.cx-dx,y1=f.cy-dy,x2=f.cx+dx,y2=f.cy+dy,r=f.r+6;
 g.save();g.lineCap='round';
 g.strokeStyle='rgba(0,0,0,.30)';g.lineWidth=r*2;g.beginPath();g.moveTo(x1,y1+9);g.lineTo(x2,y2+9);g.stroke();
 const q=g.createLinearGradient(x1,y1-r,x2,y2+r);
 q.addColorStop(0,PAL.bark3);q.addColorStop(.5,PAL.bark2);q.addColorStop(1,PAL.bark);
 g.strokeStyle=PAL.ink;g.lineWidth=r*2+5;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();
 g.strokeStyle=q;g.lineWidth=r*2;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();
 g.strokeStyle='rgba(0,0,0,.22)';g.lineWidth=2;
 for(let i=-2;i<=2;i++){const ox=-Math.sin(f.a)*i*r*.36,oy=Math.cos(f.a)*i*r*.36;
  g.beginPath();g.moveTo(x1+ox,y1+oy);g.lineTo(x2+ox,y2+oy);g.stroke();}
 g.fillStyle=PAL.cream3;ell(g,x2,y2,r*.92,r*.92);g.fill();
 g.strokeStyle=PAL.ink;g.lineWidth=2.6;ell(g,x2,y2,r*.92,r*.92);g.stroke();
 g.strokeStyle='rgba(90,70,50,.55)';g.lineWidth=2;
 for(let i=1;i<=4;i++){ell(g,x2,y2,r*.92*i/5,r*.92*i/5);g.stroke();}
 const bx=Math.min(x1,x2)-r-8,by=Math.min(y1,y2)-r-8,bw=Math.abs(x2-x1)+r*2+16,bh=Math.abs(y2-y1)+r*2+16;
 grain(g,bx,by,bw,bh,.55);
 for(let i=0;i<6;i++){const t=(i+.5)/6,px=x1+(x2-x1)*t,py=y1+(y2-y1)*t-r*.82;
  mossClump(g,px,py,6+((f.id+i)%3),p,f.id*3+i);}
 g.fillStyle=p.grass3;
 for(let i=0;i<7;i++){const t=(i+.5)/7,px=x1+(x2-x1)*t,py=y1+(y2-y1)*t-r*.92;
  g.beginPath();g.moveTo(px-2,py+3);g.quadraticCurveTo(px+1,py-10,px+3,py+3);g.closePath();g.fill();}
 for(let i=0;i<3;i++){const t=.2+i*.28,px=x1+(x2-x1)*t,py=y1+(y2-y1)*t-r*.96;
  g.fillStyle=PAL.cream2;g.fillRect(px-1.6,py-8,3.2,8);
  const mq=g.createRadialGradient(px-2,py-11,.5,px,py-9,6);
  mq.addColorStop(0,PAL.cream);mq.addColorStop(1,i%2?p.accent:PAL.gold);
  g.fillStyle=mq;ell(g,px,py-9,5.4,3.6);g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=1.2;ell(g,px,py-9,5.4,3.6);g.stroke();}
 g.restore();}
function paintMushroom(g,f,p){
 g.save();
 const capY=f.capY,rx=f.rx+8,ry=f.ry+6;
 g.fillStyle='rgba(0,0,0,.26)';ell(g,f.cx,f.base+2,f.sw*.9,5);g.fill();
 g.beginPath();g.moveTo(f.cx-f.sw/2-4,f.base);
 g.quadraticCurveTo(f.cx-f.sw/2-9,(f.base+capY)/2,f.cx-f.sw/2+2,capY+ry*.4);
 g.lineTo(f.cx+f.sw/2-2,capY+ry*.4);
 g.quadraticCurveTo(f.cx+f.sw/2+9,(f.base+capY)/2,f.cx+f.sw/2+4,f.base);
 g.closePath();
 const sq=g.createLinearGradient(f.cx-f.sw,0,f.cx+f.sw,0);
 sq.addColorStop(0,PAL.cream3);sq.addColorStop(.38,PAL.cream);sq.addColorStop(1,PAL.cream3);
 g.fillStyle=sq;g.fill();inkPath(g,3);
 g.fillStyle='rgba(0,0,0,.15)';
 g.beginPath();g.moveTo(f.cx-f.sw/2-2,capY+ry*.4);g.lineTo(f.cx+f.sw/2+2,capY+ry*.4);
 g.lineTo(f.cx+f.sw/2,capY+ry*.95);g.lineTo(f.cx-f.sw/2,capY+ry*.95);g.closePath();g.fill();
 mossClump(g,f.cx-f.sw*.4,f.base-3,5,p,f.id);
 g.beginPath();g.moveTo(f.cx-rx,capY+ry*.30);
 g.bezierCurveTo(f.cx-rx,capY-ry*1.35,f.cx+rx,capY-ry*1.35,f.cx+rx,capY+ry*.30);
 g.quadraticCurveTo(f.cx,capY+ry*.95,f.cx-rx,capY+ry*.30);g.closePath();
 const cq=g.createRadialGradient(f.cx-rx*.35,capY-ry*.55,3,f.cx,capY,rx);
 const cc=p.caps[f.id%3];
 cq.addColorStop(0,mixHex(cc,'#ffffff',.45));cq.addColorStop(.55,cc);cq.addColorStop(1,mixHex(cc,PAL.ink,.35));
 g.fillStyle=cq;g.fill();inkPath(g,3.6);
 g.save();g.clip();
 g.fillStyle=f.glow?p.accent:PAL.cream;
 for(let i=0;i<f.spots;i++){const h=hash2(f.id,i)%1000/1000,h2=hash2(f.id,i+40)%1000/1000;
  ell(g,f.cx+(h-.5)*rx*1.6,capY-ry*.95+h2*ry*1.15,rx*(.06+h2*.07),ry*(.13+h*.12));g.fill();}
 grain(g,f.cx-rx-6,capY-ry*1.5,rx*2+12,ry*2.6,.45);
 g.fillStyle='rgba(255,255,255,.40)';ell(g,f.cx-rx*.38,capY-ry*.78,rx*.3,ry*.2);g.fill();
 g.restore();
 g.strokeStyle='rgba(120,96,66,.45)';g.lineWidth=2;
 for(let i=-6;i<=6;i++){const x=f.cx+i*rx/7;
  g.beginPath();g.moveTo(x,capY+ry*.34);g.lineTo(x,capY+ry*.64);g.stroke();}
 if(f.glow){g.save();g.globalCompositeOperation='lighter';
  const rg=g.createRadialGradient(f.cx,capY,4,f.cx,capY,rx*1.4);
  rg.addColorStop(0,'rgba(255,176,92,.30)');rg.addColorStop(1,'rgba(255,176,92,0)');
  g.fillStyle=rg;g.fillRect(f.cx-rx*1.5,capY-rx*1.5,rx*3,rx*3);g.restore();}
 g.restore();}
function paintFern(g,f,p){
 g.save();g.translate(f.cx,f.base);g.rotate(f.tilt);
 const n=f.n,L=f.L;
 for(let i=0;i<n;i++){const a=-Math.PI/2+(i-(n-1)/2)*.36;
  g.strokeStyle=i%2?p.grass1:p.grass2;g.lineWidth=Math.max(2,L*.055);
  g.beginPath();g.moveTo(0,0);
  g.quadraticCurveTo(Math.cos(a)*L*.4,Math.sin(a)*L*.6,Math.cos(a)*L,Math.sin(a)*L);g.stroke();
  for(let k=1;k<=6;k++){const t=k/6,px=Math.cos(a)*L*t,py=Math.sin(a)*L*t;
   g.fillStyle=k%2?p.grass3:p.grass2;
   g.save();g.translate(px,py);g.rotate(a);ell(g,0,0,L*.12*(1-t*.5),L*.05*(1-t*.4));g.fill();g.restore();}}
 g.restore();}
function paintPond(g,f,p){
 g.save();
 const q=g.createLinearGradient(0,f.y,0,f.y+f.h);
 q.addColorStop(0,'rgba(255,150,110,.45)');q.addColorStop(1,'rgba(60,24,52,.68)');
 g.fillStyle=q;
 g.beginPath();g.moveTo(f.x1,f.y);
 for(let x=f.x1;x<=f.x2;x+=12)g.lineTo(x,f.y+Math.sin(x*.06)*2);
 g.lineTo(f.x2,f.y+f.h);g.lineTo(f.x1,f.y+f.h);g.closePath();g.fill();
 g.strokeStyle='rgba(255,214,160,.60)';g.lineWidth=2.4;
 g.beginPath();g.moveTo(f.x1,f.y);
 for(let x=f.x1;x<=f.x2;x+=12)g.lineTo(x,f.y+Math.sin(x*.06)*2);g.stroke();
 g.strokeStyle='rgba(255,255,255,.20)';g.lineWidth=1.6;
 for(let i=0;i<4;i++){const y=f.y+8+i*7;
  g.beginPath();g.moveTo(f.x1+10+i*8,y);g.lineTo(f.x2-14-i*10,y);g.stroke();}
 g.strokeStyle=p.grass1;g.lineWidth=3;
 for(let i=0;i<6;i++){const x=f.x1+8+i*(f.x2-f.x1-16)/5;
  g.beginPath();g.moveTo(x,f.y+4);g.quadraticCurveTo(x+4,f.y-16,x-2,f.y-30);g.stroke();}
 g.restore();}
function paintFeature(g,f,p){
 if(f.k==='trunk')paintTrunk(g,f,p);
 else if(f.k==='arch')paintArch(g,f,p);
 else if(f.k==='shelf')paintShelf(g,f,p);
 else if(f.k==='stalag')paintStalag(g,f,p);
 else if(f.k==='boulder')paintBoulder(g,f,p);
 else if(f.k==='log')paintLog(g,f,p);
 else if(f.k==='mushroom')paintMushroom(g,f,p);
 else if(f.k==='fern')paintFern(g,f,p);
 else if(f.k==='pond')paintPond(g,f,p);}

/* ================= ПЫШНЫЙ ЛЕС ================= */
function lushLeaves(g,x,y,rx,ry,cols,seed,n){
 for(let i=0;i<n;i++){const h=hash2(seed,i),a=(h%628)/100,d=Math.sqrt((h%97)/97);
  g.fillStyle=cols[i%cols.length];g.beginPath();
  g.ellipse(x+Math.cos(a)*rx*d,y+Math.sin(a)*ry*d,9+h%7,4+h%3,a,0,TAU);g.fill();}}
function lushShroom(g,x,base,h,w,col,haze,fade,ink){
 const top=base-h,lean=(hash2(w|0,h|0)%41-20)*h/160,cc=mixHex(col,haze,fade),cream=mixHex('#eee0bc',haze,fade);
 g.lineCap='round';g.strokeStyle=cream;g.lineWidth=w*.34;
 g.beginPath();g.moveTo(x,base);g.quadraticCurveTo(x-lean,base-h*.5,x+lean,top);g.stroke();
 const tx=x+lean;
 g.fillStyle=cc;g.beginPath();g.moveTo(tx-w,top+4);
 g.bezierCurveTo(tx-w*.85,top-w*.95,tx+w*.85,top-w*.95,tx+w,top+4);
 g.quadraticCurveTo(tx,top+w*.32,tx-w,top+4);g.closePath();g.fill();
 if(ink){g.strokeStyle=PAL.ink;g.lineWidth=3;g.stroke();}
 g.strokeStyle=rgba(PAL.ink,.22);g.lineWidth=2;
 for(let i=-4;i<=4;i++){g.beginPath();g.moveTo(tx+i*w*.1,top+w*.06);g.lineTo(tx+i*w*.2,top+w*.12);g.stroke();}
 g.fillStyle=cream;
 for(let i=0;i<7;i++){const q=hash2(i,w|0);ell(g,tx+(q%120-60)*w/100,top-w*(.1+(q%37)/100),w*(.04+(q%5)/90),w*.05);g.fill();}}
function lushLayer(g,W,H,p,count,base,fade,haze,seed){
 for(let i=0;i<count;i++){const h=hash2(seed,i),x=(i+(h%80)/100)*W/count;
  const tall=90+h%170,w=30+(h>>>5)%42,ly=40+(h>>>7)%150;
  const cols=[mixHex(p.leaves[0],haze,fade),mixHex(p.leaves[1],haze,fade)];
  for(let o=-W;o<=W;o+=W){
   lushShroom(g,x+o,base,tall,w,p.caps[i%3],haze,fade,fade<.3);
   lushLeaves(g,x+o+60,ly,110,48,cols,seed+i,60);
   lushLeaves(g,x+o-50,base,80,30,cols,seed+i+50,34);}}}

/* ================= ДАЛЬНИЙ ЛЕС ================= */
function bgTrunk(g,x,base,w,h,p,detail,leafCol){
 const q=g.createLinearGradient(x-w/2,0,x+w/2,0);
 q.addColorStop(0,p);q.addColorStop(.42,leafCol||p);q.addColorStop(1,p);
 g.fillStyle=q;g.beginPath();g.moveTo(x-w*.78,base);
 g.bezierCurveTo(x-w*.44,base-h*.35,x-w*.5,base-h*.75,x-w*.32,base-h);
 g.lineTo(x+w*.32,base-h);g.bezierCurveTo(x+w*.5,base-h*.75,x+w*.44,base-h*.35,x+w*.78,base);
 g.closePath();g.fill();
 if(detail){g.strokeStyle='rgba(0,0,0,.20)';g.lineWidth=1.6;
  for(let i=0;i<5;i++){const ox=x-w*.3+i*w*.15;g.beginPath();g.moveTo(ox,base);
   g.bezierCurveTo(ox+3,base-h*.35,ox-3,base-h*.7,ox+1,base-h);g.stroke();}}
 for(let b=0;b<4;b++){const y=base-h*(.42+b*.16),dir=b%2?1:-1,len=w*(1.6+b*.4);
  g.strokeStyle=p;g.lineWidth=Math.max(2,w*.20);g.beginPath();g.moveTo(x,y);
  g.quadraticCurveTo(x+dir*len*.6,y-8,x+dir*len,y-16);g.stroke();
  if(leafCol)lushLeaves(g,x+dir*len*.8,y-20,w*1.3,w*.8,[leafCol,mixHex(leafCol,p,.4)],(x|0)+b,22);}
 if(leafCol)lushLeaves(g,x,base-h-8,w*3.2,w*1.3,[leafCol,mixHex(leafCol,p,.35),mixHex(leafCol,p,.6)],x|0,90);}
function canopyMass(g,x,y,w,h,col,a){
 g.globalAlpha=a;g.fillStyle=col;
 for(let i=0;i<9;i++){
  const t=i/8,px=x+(t-.5)*w,py=y+Math.sin(t*Math.PI)*h*.35;
  ell(g,px,py,w*(.20-Math.abs(t-.5)*.12),h*(.5-Math.abs(t-.5)*.3));g.fill();}
 g.globalAlpha=1;}
function rootCurtain(g,x,y,w,h,col,a){
 g.globalAlpha=a;g.strokeStyle=col;g.lineCap='round';
 for(let i=0;i<7;i++){const px=x+(i/6-.5)*w,l=h*(.5+((i*37)%50)/100);
  g.lineWidth=3+((i*13)%4);
  g.beginPath();g.moveTo(px,y);
  g.quadraticCurveTo(px+((i%3)-1)*14,y+l*.6,px+((i%5)-2)*8,y+l);g.stroke();}
 g.globalAlpha=1;}
function cloud(g,x,y,s,col,a){g.globalAlpha=a;g.fillStyle=col;
 for(let i=0;i<6;i++){ell(g,x+(i-2.5)*s*.5,y+Math.sin(i*1.3)*s*.14,s*(.62-Math.abs(i-2.5)*.07),s*(.34-Math.abs(i-2.5)*.03));g.fill();}
 g.globalAlpha=1;}
function bakeBG(bi){
 const p=BIOMES[bi],W=BGW,H=BGH;
 const deep=mk(W,H),d=deep.g;
 d.fillStyle=vgrad(d,0,0,H,p.skyTop,p.skyBot);d.fillRect(0,0,W,H);
 d.fillStyle=vgrad(d,0,H*.35,H*.65,p.sky2,'rgba(0,0,0,0)');d.globalAlpha=.55;d.fillRect(0,H*.35,W,H*.65);d.globalAlpha=1;
 const sx=W*(bi===0?.3:.72),sy=H*(bi===0?.76:.18),sr=bi===0?230:180;
 const rg=d.createRadialGradient(sx,sy,4,sx,sy,sr);
 rg.addColorStop(0,p.sun);rg.addColorStop(.35,bi===0?'rgba(163,66,90,.45)':'rgba(255,240,190,.55)');rg.addColorStop(1,'rgba(0,0,0,0)');
 d.fillStyle=rg;d.fillRect(0,0,W,H);
 if(bi>0){d.fillStyle=p.sun;ell(d,sx,sy,44,44);d.fill();
  for(let i=0;i<12;i++)cloud(d,90+i*135,60+((i*57)%170),52+(i%3)*18,bi===2?'#ffc4a8':'#ffe0a8',.26+(i%3)*.10);}
 else{for(let i=0;i<40;i++){const x=(i*137)%W,y=(i*89)%H;
  d.fillStyle='rgba(255,160,100,'+(.05+(i%4)*.03)+')';ell(d,x,y,22+(i%5)*11,15+(i%4)*9);d.fill();}}
 if(bi===0){d.fillStyle=p.far;
  for(let i=0;i<32;i++){const x=(i*97)%W,l=110+(i*53)%210;
   d.beginPath();d.moveTo(x-15,0);d.lineTo(x+15,0);d.lineTo(x+3,l);d.lineTo(x-3,l);d.closePath();d.fill();}
  rootCurtain(d,W*.3,-10,260,300,p.far,.7);
  rootCurtain(d,W*.72,-10,300,260,p.far,.6);}
 else{for(let i=0;i<24;i++){const x=(i*118)%W,hh=250+(i*67)%180;
   bgTrunk(d,x,H*.86,16+(i%3)*6,hh,p.far,false,p.far);}
  for(let i=0;i<10;i++)canopyMass(d,80+i*160,90+((i*53)%110),300,120,p.far,.75);}
 d.fillStyle=p.far;d.globalAlpha=.7;d.fillRect(0,H*.84,W,H*.16);d.globalAlpha=1;
 d.globalAlpha=.30;d.fillStyle=p.fog;d.fillRect(0,0,W,H);d.globalAlpha=1;
 if(bi===0){for(let i=0;i<15;i++){const x=(i*173)%W;
   d.strokeStyle=p.mid;d.lineWidth=18+(i%4)*8;d.beginPath();d.moveTo(x,-20);
   d.bezierCurveTo(x+50,H*.3,x-50,H*.6,x+20,H);d.stroke();}
  rootCurtain(d,W*.2,-10,220,340,p.mid,.8);
  rootCurtain(d,W*.58,-10,260,300,p.mid,.75);
  rootCurtain(d,W*.88,-10,200,280,p.mid,.7);
  d.fillStyle=p.accent;d.globalAlpha=.32;
  for(let i=0;i<48;i++){ell(d,(i*211)%W,(i*137)%H,3,3);d.fill();}d.globalAlpha=1;}
 else{for(let i=0;i<7;i++){const x=(i*229)%W,hh=340+(i*83)%210;
   bgTrunk(d,x,H*.94,26+(i%4)*8,hh,p.mid,true,p.leaves[1]);}
  for(let i=0;i<3;i++)canopyMass(d,110+i*200,60+((i*67)%130),360,150,p.mid,.6);}
 lushLayer(d,W,H,p,7,H*.90,.42,p.far,31);
 d.fillStyle=p.mid;d.globalAlpha=.5;d.fillRect(0,H*.92,W,H*.08);d.globalAlpha=1;
 d.globalAlpha=.16;d.fillStyle=p.fog;d.fillRect(0,0,W,H);d.globalAlpha=1;
 d.save();d.globalCompositeOperation='source-atop';d.globalAlpha=.30;
 d.fillStyle=noisePat('broad',3,3,53,110,90,false);d.fillRect(0,0,W,H);d.restore();

 const near=mk(W,H),n=near.g;
 if(bi===0){
  for(let i=0;i<9;i++){const x=(i*331)%W;
   n.strokeStyle=p.near;n.lineWidth=34+(i%3)*14;n.beginPath();n.moveTo(x,-30);
   n.bezierCurveTo(x+70,H*.35,x-70,H*.7,x+30,H+30);n.stroke();
   n.strokeStyle='rgba(0,0,0,.22)';n.lineWidth=3;n.beginPath();n.moveTo(x-8,-30);
   n.bezierCurveTo(x+62,H*.35,x-78,H*.7,x+22,H+30);n.stroke();}
  rootCurtain(n,W*.15,-20,240,420,p.near,.9);
  rootCurtain(n,W*.48,-20,280,380,p.near,.85);
  rootCurtain(n,W*.8,-20,240,400,p.near,.85);
  n.fillStyle=p.grass1;for(let i=0;i<38;i++){ell(n,(i*167)%W,(i*271)%H,9,5);n.fill();}}
 else{
  for(let i=0;i<4;i++){const x=(i*401)%W,hh=470+(i*97)%190;
   bgTrunk(n,x,H+20,46+(i%3)*13,hh,p.near,true,p.leaves[0]);
   n.fillStyle=rgba(p.grass1,.55);
   for(let k=0;k<5;k++){ell(n,x-20+k*10,H+20-hh*(.2+k*.13),8,4.5);n.fill();}}
  for(let i=0;i<6;i++)lushLeaves(n,140+i*260,10,170,80,[p.near,p.mid,p.leaves[0]],i+5,110);}
 lushLayer(n,W,H,p,5,H+4,.16,p.near,77);
 n.save();n.globalCompositeOperation='source-atop';n.globalAlpha=.42;
 n.fillStyle=noisePat('mottle',6,4,11,150,120,true);n.fillRect(0,0,W,H);n.restore();

 const fore=mk(W,260),o=fore.g;
 o.fillStyle=p.fore;
 for(let i=0;i<38;i++){const x=(i*151)%W,s2=30+(i%5)*16;
  o.save();o.translate(x,240);o.rotate((i%7-3)*.22);
  o.beginPath();o.moveTo(0,20);o.quadraticCurveTo(-s2*.5,-s2*.4,0,-s2);o.quadraticCurveTo(s2*.5,-s2*.4,0,20);o.closePath();o.fill();o.restore();}
 BGS[bi]={deep:deep.c,near:near.c,fore:fore.c,W:W,H:H};}
function getBG(bi){if(!BGS[bi])bakeBG(bi);return BGS[bi];}
function bakeAllArt(){for(let i=0;i<3;i++)getTiles(i);getBG(1);}
