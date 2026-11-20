// www/js/art.js — органическая графика: почва, валуны, брёвна, стволы, грибы, арки, полки, пейзаж
'use strict';
const TS=TILE*ART,BGW=1280,BGH=720;
const TILES=[null,null,null],BGS=[null,null,null];
const TIDX={plat:32,spike:35,vine:37,bounce:39,up:41,gate:42,deco:43};
function cellRect(i){return{sx:(i%16)*TS,sy:Math.floor(i/16)*TS};}
function blobR(a,s){return 1+.13*Math.sin(3*a+s)+.07*Math.sin(5*a+s*1.7)+.04*Math.sin(8*a+s*.6);}
function blobPath(g,cx,cy,rx,ry,s){g.beginPath();
 for(let i=0;i<=30;i++){const a=i/30*TAU,k=blobR(a,s);
  const x=cx+Math.cos(a)*rx*k,y=cy+Math.sin(a)*ry*k;
  if(i===0)g.moveTo(x,y);else g.lineTo(x,y);}g.closePath();}
function blobHit(x,y,cx,cy,rx,ry,s){const dx=(x-cx)/rx,dy=(y-cy)/ry;
 return Math.sqrt(dx*dx+dy*dy)<=blobR(Math.atan2(dy,dx),s);}
function segDist(x,y,x1,y1,x2,y2){const dx=x2-x1,dy=y2-y1,L=dx*dx+dy*dy;
 let t=L?((x-x1)*dx+(y-y1)*dy)/L:0;t=clamp(t,0,1);
 return Math.hypot(x-(x1+dx*t),y-(y1+dy*t));}
function trunkW(f,y){const t=clamp((f.y2-y)/f.h,0,1);
 let w=f.w*(1-.42*t);
 if(y>f.y2-f.h*.12)w+=f.w*.55*((y-(f.y2-f.h*.12))/(f.h*.12));
 return w;}

/* ---- почва: 32 варианта по маске соседей, без травы (трава рисуется поверх) ---- */
function soilTile(g,mask,v,p){
 const S=TS,h=function(n){return hash2(mask*31+v*7,n)%1000/1000;};
 g.fillStyle=vgrad(g,0,0,S,p.soil1,p.soil2);g.fillRect(0,0,S,S);
 for(let i=0;i<30;i++){const x=h(i)*S,y=h(i+40)*S,r=1+h(i+80)*2.6;
  g.fillStyle=i%3?p.soil3:p.soil2;g.globalAlpha=.3+h(i+120)*.4;ell(g,x,y,r,r*.7);g.fill();}
 g.globalAlpha=1;
 for(let i=0;i<3;i++){const x=6+h(i+200)*(S-12),y=8+h(i+240)*(S-16),r=3+h(i+280)*4.5;
  g.fillStyle=p.soil3;ell(g,x,y,r,r*.72);g.fill();
  g.fillStyle='rgba(255,255,255,.13)';ell(g,x-r*.25,y-r*.3,r*.5,r*.3);g.fill();
  g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=1.2;ell(g,x,y,r,r*.72);g.stroke();}
 g.strokeStyle='rgba(0,0,0,.16)';g.lineWidth=1.6;
 for(let i=0;i<2;i++){const y=S*(.25+i*.4)+h(i+300)*6;
  g.beginPath();g.moveTo(0,y);g.bezierCurveTo(S*.3,y-5,S*.6,y+5,S,y-2);g.stroke();}
 if(mask&8){g.fillStyle='rgba(0,0,0,.34)';g.fillRect(0,0,6,S);}
 if(mask&2){g.fillStyle='rgba(0,0,0,.34)';g.fillRect(S-6,0,6,S);}
 if(mask&4){g.fillStyle='rgba(0,0,0,.30)';g.fillRect(0,S-6,S,6);}
}
/* ---- трава по кромке (рисуется процедурно, с отступом на скруглениях) ---- */
function grassRun(g,px,py,w,p,seed,inL,inR){
 const x0=px+(inL?11:0),x1=px+w-(inR?11:0),ww=x1-x0;if(ww<=2)return;
 const h=function(n){return hash2(seed,n)%1000/1000;};
 g.fillStyle=vgrad(g,x0,py,15,p.grass2,p.grass1);
 g.beginPath();g.moveTo(x0,py);g.lineTo(x1,py);g.lineTo(x1,py+9);
 for(let x=x1;x>=x0;x-=5)g.lineTo(x,py+7+h(x)*7);
 g.closePath();g.fill();
 g.fillStyle=p.grass3;
 for(let i=0;i<Math.max(2,ww/6|0);i++){const x=x0+2+i*6,bh=5+h(i+340)*11;
  g.beginPath();g.moveTo(x-2,py+6);g.quadraticCurveTo(x+(h(i+380)-.5)*6,py+6-bh,x+1,py+6-bh-1);
  g.quadraticCurveTo(x+2.5,py+6-bh*.4,x+3,py+6);g.closePath();g.fill();}
 g.fillStyle='rgba(255,255,255,.22)';g.fillRect(x0,py,ww,2);
 if(h(500)>.6){const fx=x0+ww*(.2+h(510)*.6);
  g.fillStyle=p.accent;ell(g,fx,py-2,3.4,3.4);g.fill();g.fillStyle=PAL.cream;ell(g,fx,py-2,1.4,1.4);g.fill();}
 if(h(520)>.78){const mx=x0+ww*(.15+h(530)*.7);
  g.fillStyle=PAL.cream2;g.fillRect(mx-1.4,py-7,2.8,7);
  g.fillStyle=p.accent;ell(g,mx,py-8,4.4,3);g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=1.1;ell(g,mx,py-8,4.4,3);g.stroke();}
 g.strokeStyle=PAL.ink;g.lineWidth=2.2;g.beginPath();g.moveTo(x0,py+1);g.lineTo(x1,py+1);g.stroke();
}
/* ---- тонкие тайлы ---- */
function platTile(g,v,p){const S=TS;
 g.fillStyle=vgrad(g,0,4,S*.42,PAL.bark3,PAL.bark);rr(g,0,5,S,S*.40,8);g.fill();
 g.strokeStyle=PAL.ink;g.lineWidth=2.4;rr(g,0,5,S,S*.40,8);g.stroke();
 g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=1.3;
 for(let i=0;i<4;i++){const y=9+i*4;g.beginPath();g.moveTo(2,y);g.bezierCurveTo(S*.3,y-2,S*.6,y+2,S-2,y);g.stroke();}
 g.fillStyle=p.grass2;g.beginPath();g.moveTo(0,7);
 for(let x=0;x<=S;x+=4)g.lineTo(x,5+Math.sin(x*.6+v)*1.7);
 g.lineTo(S,10);g.lineTo(0,10);g.closePath();g.fill();
 g.fillStyle=p.grass3;for(let i=0;i<7;i++){const x=2+i*(S-4)/6;g.fillRect(x,3+(i%2),2,4);}
 g.fillStyle=p.grass1;ell(g,S*.2+v*4,S*.45,5,3.4);g.fill();ell(g,S*.75-v*3,S*.47,4,3);g.fill();}
function spikeTile(g,v,p){const S=TS;
 g.fillStyle=p.soil2;rr(g,0,S*.74,S,S*.26,4);g.fill();
 for(let i=0;i<3;i++){const bx=3+i*(S-6)/3,w=(S-8)/3;
  const grd=g.createLinearGradient(bx,S*.78,bx+w*.5,S*.08);
  grd.addColorStop(0,PAL.cream3);grd.addColorStop(.55,PAL.cream);grd.addColorStop(1,p.accent);
  g.fillStyle=grd;g.beginPath();g.moveTo(bx,S*.80);g.lineTo(bx+w*.5,S*(.08+v*.05));g.lineTo(bx+w,S*.80);g.closePath();g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=2;g.stroke();
  g.fillStyle='rgba(255,255,255,.5)';g.beginPath();g.moveTo(bx+w*.42,S*.72);g.lineTo(bx+w*.5,S*.2);g.lineTo(bx+w*.56,S*.72);g.closePath();g.fill();}}
function vineTile(g,v,p){const S=TS;
 g.strokeStyle=p.grass1;g.lineWidth=7;g.beginPath();
 g.moveTo(S*.5+Math.sin(v)*3,0);g.bezierCurveTo(S*.5+7,S*.35,S*.5-7,S*.65,S*.5+Math.cos(v)*3,S);g.stroke();
 g.strokeStyle=p.grass3;g.lineWidth=2.6;g.beginPath();
 g.moveTo(S*.5-1+Math.sin(v)*3,0);g.bezierCurveTo(S*.5+5,S*.35,S*.5-9,S*.65,S*.5-1+Math.cos(v)*3,S);g.stroke();
 for(let i=0;i<3;i++){const y=S*(.18+i*.32),s=i%2?1:-1;
  g.save();g.translate(S*.5+s*8,y);g.rotate(s*.5);
  g.fillStyle=p.grass2;ell(g,0,0,7,3.6);g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=1.3;ell(g,0,0,7,3.6);g.stroke();g.restore();}
 g.fillStyle=p.accent;ell(g,S*.5,S*.5,2.4,2.4);g.fill();}
function bounceTile(g,sq,p){const S=TS,cy=S*(.62+sq*.14);
 g.fillStyle=PAL.cream2;rr(g,S*.40,cy,S*.20,S*.36-sq*6,4);g.fill();
 g.strokeStyle=PAL.ink;g.lineWidth=2.2;rr(g,S*.40,cy,S*.20,S*.36-sq*6,4);g.stroke();
 const rx=S*(.44+sq*.10),ry=S*(.26-sq*.10);
 const grd=g.createRadialGradient(S*.4,cy-ry*.5,2,S*.5,cy,rx);
 grd.addColorStop(0,PAL.cream);grd.addColorStop(1,PAL.cream3);
 g.fillStyle=grd;ell(g,S*.5,cy,rx,ry);g.fill();
 g.strokeStyle=PAL.ink;g.lineWidth=2.6;ell(g,S*.5,cy,rx,ry);g.stroke();
 g.fillStyle=p.accent;[[.32,-.3],[.62,-.45],[.5,-.05],[.75,-.15]].forEach(function(s){
  ell(g,S*(.5+s[0]-.5),cy+ry*s[1],3.4,2.6);g.fill();});
 g.fillStyle='rgba(255,255,255,.45)';ell(g,S*.38,cy-ry*.5,rx*.28,ry*.22);g.fill();}
function upTile(g,p){const S=TS;const grd=g.createLinearGradient(0,S,0,0);
 grd.addColorStop(0,'rgba(121,242,180,.05)');grd.addColorStop(.5,'rgba(121,242,180,.22)');grd.addColorStop(1,'rgba(200,255,226,.05)');
 g.fillStyle=grd;g.fillRect(S*.14,0,S*.72,S);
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
  g.fillStyle=i%2?p.accent:PAL.cream;ell(g,x,S-hgt,6,4);g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=1.4;ell(g,x,S-hgt,6,4);g.stroke();}}
 else if(k===1){g.strokeStyle=p.grass2;g.lineWidth=2.4;
  for(let i=0;i<5;i++){const a=-Math.PI/2+(i-2)*.34;g.beginPath();g.moveTo(S*.5,S);
   g.quadraticCurveTo(S*.5+Math.cos(a)*10,S*.6,S*.5+Math.cos(a)*20,S*.34+Math.abs(i-2)*4);g.stroke();}}
 else if(k===2){g.fillStyle=p.soil3;ell(g,S*.5,S*.82,S*.24,S*.16);g.fill();
  g.fillStyle='rgba(255,255,255,.16)';ell(g,S*.44,S*.77,S*.12,S*.07);g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=1.6;ell(g,S*.5,S*.82,S*.24,S*.16);g.stroke();}
 else if(k===3){g.strokeStyle=p.grass1;g.lineWidth=2;g.beginPath();g.moveTo(S*.5,S);g.lineTo(S*.5,S*.5);g.stroke();
  g.fillStyle=PAL.gold;for(let i=0;i<5;i++){const a=i/5*TAU;ell(g,S*.5+Math.cos(a)*5,S*.46+Math.sin(a)*5,3.4,3.4);g.fill();}
  g.fillStyle=PAL.cream;ell(g,S*.5,S*.46,2.6,2.6);g.fill();}
 else if(k===4){g.fillStyle=p.grass1;for(let i=0;i<7;i++){const x=4+i*(S-8)/6;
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

/* ================= ОБЪЕКТЫ БИОМА ================= */
function paintBoulder(g,f,p){
 const s=f.s;
 g.save();
 blobPath(g,f.cx,f.cy+7,f.rx+8,f.ry+8,s);g.fillStyle='rgba(0,0,0,.30)';g.fill();
 blobPath(g,f.cx,f.cy,f.rx+6,f.ry+6,s);
 const grd=g.createLinearGradient(f.cx-f.rx,f.cy-f.ry,f.cx+f.rx*.4,f.cy+f.ry);
 grd.addColorStop(0,p.soil3);grd.addColorStop(.55,p.soil1);grd.addColorStop(1,p.soil2);
 g.fillStyle=grd;g.fill();g.strokeStyle=PAL.ink;g.lineWidth=3.4;g.stroke();
 g.save();blobPath(g,f.cx,f.cy,f.rx+6,f.ry+6,s);g.clip();
 for(let i=0;i<16;i++){const h=hash2(f.id,i)%1000/1000,h2=hash2(f.id,i+50)%1000/1000;
  g.fillStyle=i%2?'rgba(255,255,255,.07)':'rgba(0,0,0,.16)';
  ell(g,f.cx+(h-.5)*f.rx*1.7,f.cy+(h2-.5)*f.ry*1.7,4+h*10,3+h2*7);g.fill();}
 g.strokeStyle='rgba(0,0,0,.32)';g.lineWidth=2.4;
 for(let i=0;i<3;i++){const h=hash2(f.id,i+90)%1000/1000;
  g.beginPath();g.moveTo(f.cx-f.rx*.7,f.cy+(h-.5)*f.ry);
  g.bezierCurveTo(f.cx-f.rx*.2,f.cy+(h-.7)*f.ry,f.cx+f.rx*.3,f.cy+(h-.2)*f.ry,f.cx+f.rx*.8,f.cy+(h-.6)*f.ry);g.stroke();}
 g.fillStyle=p.grass1;g.globalAlpha=.85;
 g.beginPath();g.moveTo(f.cx-f.rx,f.cy-f.ry*.35);
 for(let x=-f.rx;x<=f.rx;x+=8)g.lineTo(f.cx+x,f.cy-f.ry*.62+Math.sin(x*.07+s)*5);
 g.lineTo(f.cx+f.rx,f.cy-f.ry*.1);g.lineTo(f.cx-f.rx,f.cy-f.ry*.1);g.closePath();g.fill();
 g.globalAlpha=1;g.restore();
 g.fillStyle=p.grass3;
 for(let i=0;i<7;i++){const x=f.cx-f.rx*.8+i*f.rx*.27,y=f.cy-f.ry*.66+Math.sin(i+s)*4;
  g.beginPath();g.moveTo(x-2,y+4);g.quadraticCurveTo(x+1,y-8,x+3,y+4);g.closePath();g.fill();}
 g.fillStyle='rgba(255,255,255,.16)';ell(g,f.cx-f.rx*.35,f.cy-f.ry*.3,f.rx*.3,f.ry*.16);g.fill();
 g.restore();}
function paintLog(g,f,p){
 const dx=Math.cos(f.a)*f.L/2,dy=Math.sin(f.a)*f.L/2;
 const x1=f.cx-dx,y1=f.cy-dy,x2=f.cx+dx,y2=f.cy+dy,r=f.r+6;
 g.save();g.lineCap='round';
 g.strokeStyle='rgba(0,0,0,.3)';g.lineWidth=r*2;g.beginPath();g.moveTo(x1,y1+8);g.lineTo(x2,y2+8);g.stroke();
 const grd=g.createLinearGradient(x1,y1-r,x2,y2+r);
 grd.addColorStop(0,PAL.bark3);grd.addColorStop(.5,PAL.bark2);grd.addColorStop(1,PAL.bark);
 g.strokeStyle=PAL.ink;g.lineWidth=r*2+5;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();
 g.strokeStyle=grd;g.lineWidth=r*2;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();
 g.strokeStyle='rgba(0,0,0,.24)';g.lineWidth=2;
 for(let i=-2;i<=2;i++){const ox=-Math.sin(f.a)*i*r*.36,oy=Math.cos(f.a)*i*r*.36;
  g.beginPath();g.moveTo(x1+ox,y1+oy);g.lineTo(x2+ox,y2+oy);g.stroke();}
 g.fillStyle=PAL.cream3;ell(g,x2,y2,r*.92,r*.92);g.fill();
 g.strokeStyle=PAL.ink;g.lineWidth=2.6;ell(g,x2,y2,r*.92,r*.92);g.stroke();
 g.strokeStyle='rgba(90,70,50,.6)';g.lineWidth=2;
 for(let i=1;i<=3;i++){ell(g,x2,y2,r*.92*i/4,r*.92*i/4);g.stroke();}
 g.fillStyle=p.grass2;
 for(let i=0;i<8;i++){const t=i/7,px=x1+(x2-x1)*t,py=y1+(y2-y1)*t-r*.8;
  ell(g,px,py,7,4);g.fill();}
 g.fillStyle=p.grass3;
 for(let i=0;i<6;i++){const t=(i+.5)/6,px=x1+(x2-x1)*t,py=y1+(y2-y1)*t-r*.9;
  g.beginPath();g.moveTo(px-2,py+3);g.quadraticCurveTo(px+1,py-9,px+3,py+3);g.closePath();g.fill();}
 for(let i=0;i<3;i++){const t=.2+i*.28,px=x1+(x2-x1)*t,py=y1+(y2-y1)*t-r*.95;
  g.fillStyle=PAL.cream2;g.fillRect(px-1.6,py-8,3.2,8);
  g.fillStyle=i%2?p.accent:PAL.gold;ell(g,px,py-9,5.4,3.6);g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=1.2;ell(g,px,py-9,5.4,3.6);g.stroke();}
 g.restore();}
function paintTrunk(g,f,p){
 g.save();
 const steps=22,top=f.y2-f.h;
 g.beginPath();
 for(let i=0;i<=steps;i++){const y=f.y2-(f.h*i/steps),w=trunkW(f,y)/2+6;
  const x=f.cx-w+Math.sin(i*.5+f.s)*3;if(i===0)g.moveTo(x,y);else g.lineTo(x,y);}
 for(let i=steps;i>=0;i--){const y=f.y2-(f.h*i/steps),w=trunkW(f,y)/2+6;
  g.lineTo(f.cx+w+Math.sin(i*.5+f.s)*3,y);}
 g.closePath();
 const grd=g.createLinearGradient(f.cx-f.w*.6,0,f.cx+f.w*.6,0);
 grd.addColorStop(0,PAL.bark);grd.addColorStop(.35,PAL.bark3);grd.addColorStop(.7,PAL.bark2);grd.addColorStop(1,PAL.bark);
 g.fillStyle=grd;g.fill();g.strokeStyle=PAL.ink;g.lineWidth=3.6;g.stroke();
 g.save();g.clip();
 g.strokeStyle='rgba(0,0,0,.26)';g.lineWidth=2.2;
 for(let i=0;i<7;i++){const ox=f.cx-f.w*.42+i*f.w*.14;
  g.beginPath();g.moveTo(ox,f.y2);
  g.bezierCurveTo(ox+7,f.y2-f.h*.35,ox-7,f.y2-f.h*.7,ox+3,top);g.stroke();}
 g.fillStyle=p.grass1;g.globalAlpha=.55;
 g.beginPath();g.moveTo(f.cx-f.w*.6,f.y2);g.lineTo(f.cx-f.w*.24,f.y2);
 g.lineTo(f.cx-f.w*.2,top);g.lineTo(f.cx-f.w*.6,top);g.closePath();g.fill();g.globalAlpha=1;
 const ky=f.y2-f.h*(.35+f.knot*.3);
 g.fillStyle='rgba(20,14,10,.75)';ell(g,f.cx+f.w*.12,ky,f.w*.16,f.w*.22);g.fill();
 g.strokeStyle=PAL.bark;g.lineWidth=3;ell(g,f.cx+f.w*.12,ky,f.w*.2,f.w*.27);g.stroke();
 g.restore();
 g.strokeStyle=PAL.bark2;g.lineWidth=Math.max(5,f.w*.14);g.lineCap='round';
 for(let i=0;i<3;i++){const y=top+f.h*(.06+i*.11),dir=i%2?1:-1,L=f.w*(1.5+i*.5);
  g.beginPath();g.moveTo(f.cx,y);g.quadraticCurveTo(f.cx+dir*L*.6,y-14,f.cx+dir*L,y-30);g.stroke();
  g.fillStyle=p.grass2;
  for(let k=0;k<5;k++)
  {ell(g,f.cx+dir*L*(.45+k*.14),y-24-k*4,f.w*(.5-k*.06),f.w*(.3-k*.03));g.fill();}}
 g.restore();}
function paintMushroom(g,f,p){
 g.save();
 const capY=f.capY,rx=f.rx+8,ry=f.ry+6;
 g.fillStyle=PAL.cream2;
 g.beginPath();g.moveTo(f.cx-f.sw/2-4,f.base);
 g.quadraticCurveTo(f.cx-f.sw/2-9,(f.base+capY)/2,f.cx-f.sw/2+2,capY+ry*.4);
 g.lineTo(f.cx+f.sw/2-2,capY+ry*.4);
 g.quadraticCurveTo(f.cx+f.sw/2+9,(f.base+capY)/2,f.cx+f.sw/2+4,f.base);
 g.closePath();
 const sg=g.createLinearGradient(f.cx-f.sw,0,f.cx+f.sw,0);
 sg.addColorStop(0,PAL.cream3);sg.addColorStop(.4,PAL.cream);sg.addColorStop(1,PAL.cream3);
 g.fillStyle=sg;g.fill();g.strokeStyle=PAL.ink;g.lineWidth=3;g.stroke();
 g.fillStyle='rgba(0,0,0,.14)';
 g.beginPath();g.moveTo(f.cx-f.sw/2-2,capY+ry*.4);g.lineTo(f.cx+f.sw/2+2,capY+ry*.4);
 g.lineTo(f.cx+f.sw/2,capY+ry*.9);g.lineTo(f.cx-f.sw/2,capY+ry*.9);g.closePath();g.fill();
 g.fillStyle=PAL.cream3;
 g.beginPath();g.moveTo(f.cx-rx,capY+ry*.30);
 g.bezierCurveTo(f.cx-rx,capY-ry*1.35,f.cx+rx,capY-ry*1.35,f.cx+rx,capY+ry*.30);
 g.quadraticCurveTo(f.cx,capY+ry*.95,f.cx-rx,capY+ry*.30);g.closePath();
 const cg=g.createRadialGradient(f.cx-rx*.35,capY-ry*.5,4,f.cx,capY,rx);
 cg.addColorStop(0,PAL.cream);cg.addColorStop(.62,PAL.cream2);cg.addColorStop(1,PAL.cream3);
 g.fillStyle=cg;g.fill();g.strokeStyle=PAL.ink;g.lineWidth=3.6;g.stroke();
 g.save();g.clip();
 g.fillStyle=f.glow?p.accent:PAL.amber;
 for(let i=0;i<f.spots;i++){const h=hash2(f.id,i)%1000/1000,h2=hash2(f.id,i+40)%1000/1000;
  ell(g,f.cx+(h-.5)*rx*1.6,capY-ry*.9+h2*ry*1.1,rx*(.07+h2*.07),ry*(.14+h*.12));g.fill();}
 g.fillStyle='rgba(255,255,255,.42)';ell(g,f.cx-rx*.38,capY-ry*.75,rx*.3,ry*.22);g.fill();
 g.restore();
 g.strokeStyle='rgba(120,96,66,.5)';g.lineWidth=2;
 for(let i=-6;i<=6;i++){const x=f.cx+i*rx/7;
  g.beginPath();g.moveTo(x,capY+ry*.34);g.lineTo(x*1.0,capY+ry*.62);g.stroke();}
 if(f.glow){g.save();g.globalCompositeOperation='lighter';
  const rg=g.createRadialGradient(f.cx,capY,4,f.cx,capY,rx*1.5);
  rg.addColorStop(0,'rgba(121,242,180,.28)');rg.addColorStop(1,'rgba(121,242,180,0)');
  g.fillStyle=rg;g.fillRect(f.cx-rx*1.6,capY-rx*1.6,rx*3.2,rx*3.2);g.restore();}
 g.restore();}
function paintArch(g,f,p){
 g.save();g.lineCap='round';
 const legs=[[f.x1,f.base,f.x1+f.w*.12,f.top+f.h*.35],[f.x2,f.base,f.x2-f.w*.12,f.top+f.h*.35]];
 g.strokeStyle=PAL.ink;g.lineWidth=f.th+8;
 legs.forEach(function(L){g.beginPath();g.moveTo(L[0],L[1]);g.quadraticCurveTo(L[2],(L[1]+L[3])/2,L[2],L[3]);g.stroke();});
 g.beginPath();g.moveTo(f.x1+f.w*.12,f.top+f.h*.35);
 g.quadraticCurveTo(f.cx,f.top-f.h*.28,f.x2-f.w*.12,f.top+f.h*.35);g.stroke();
 g.strokeStyle=PAL.bark2;g.lineWidth=f.th;
 legs.forEach(function(L){g.beginPath();g.moveTo(L[0],L[1]);g.quadraticCurveTo(L[2],(L[1]+L[3])/2,L[2],L[3]);g.stroke();});
 g.beginPath();g.moveTo(f.x1+f.w*.12,f.top+f.h*.35);
 g.quadraticCurveTo(f.cx,f.top-f.h*.28,f.x2-f.w*.12,f.top+f.h*.35);g.stroke();
 g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=2;
 for(let i=0;i<5;i++){const t=i/4;
  g.beginPath();g.moveTo(f.x1+f.w*.12+(f.x2-f.x1-f.w*.24)*t,f.top+f.h*.35-Math.sin(t*Math.PI)*f.h*.5);
  g.lineTo(f.x1+f.w*.12+(f.x2-f.x1-f.w*.24)*t,f.top+f.h*.35-Math.sin(t*Math.PI)*f.h*.5+f.th*.4);g.stroke();}
 g.fillStyle=p.grass2;
 for(let i=0;i<9;i++){const t=i/8,x=f.x1+f.w*.12+(f.x2-f.x1-f.w*.24)*t;
  const y=f.top+f.h*.35-Math.sin(t*Math.PI)*f.h*.5-f.th*.45;
  ell(g,x,y,8,4.5);g.fill();}
 g.strokeStyle=p.grass1;g.lineWidth=3;
 for(let i=0;i<5;i++){const t=(i+.5)/5,x=f.x1+f.w*.12+(f.x2-f.x1-f.w*.24)*t;
  const y=f.top+f.h*.35-Math.sin(t*Math.PI)*f.h*.5+f.th*.4;
  g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+5,y+16,x-2,y+30+i*5);g.stroke();}
 g.restore();}
function paintShelf(g,f,p){
 g.save();
 const y=f.y,x1=f.x1,x2=f.x2,th=f.th;
 g.beginPath();g.moveTo(x1,y+4);
 for(let x=x1;x<=x2;x+=10)g.lineTo(x,y+Math.sin(x*.05+f.s)*2.5);
 g.lineTo(x2,y+th);
 for(let x=x2;x>=x1;x-=10)g.lineTo(x,y+th+Math.sin(x*.07+f.s)*4);
 g.closePath();
 const grd=g.createLinearGradient(0,y,0,y+th);
 grd.addColorStop(0,p.soil3);grd.addColorStop(.5,p.soil1);grd.addColorStop(1,p.soil2);
 g.fillStyle=grd;g.fill();g.strokeStyle=PAL.ink;g.lineWidth=3;g.stroke();
 grassRun(g,x1,y-2,x2-x1,p,f.id,false,false);
 g.strokeStyle=p.soil3;g.lineWidth=2;
 for(let i=0;i<4;i++){const x=x1+12+i*(x2-x1-24)/3;
  g.beginPath();g.moveTo(x,y+th);g.quadraticCurveTo(x+4,y+th+9,x-2,y+th+16);g.stroke();}
 g.restore();}
function paintStalag(g,f,p){
 g.save();
 g.beginPath();g.moveTo(f.cx-f.rx-5,f.base);
 g.quadraticCurveTo(f.cx-f.rx*.35,f.base-f.h*.55,f.cx,f.base-f.h-6);
 g.quadraticCurveTo(f.cx+f.rx*.35,f.base-f.h*.55,f.cx+f.rx+5,f.base);
 g.closePath();
 const grd=g.createLinearGradient(f.cx-f.rx,0,f.cx+f.rx,0);
 grd.addColorStop(0,p.soil2);grd.addColorStop(.4,p.soil3);grd.addColorStop(1,p.soil2);
 g.fillStyle=grd;g.fill();g.strokeStyle=PAL.ink;g.lineWidth=3;g.stroke();
 g.fillStyle='rgba(255,255,255,.12)';
 g.beginPath();g.moveTo(f.cx-f.rx*.3,f.base);g.lineTo(f.cx-2,f.base-f.h*.9);g.lineTo(f.cx+f.rx*.1,f.base);g.closePath();g.fill();
 g.fillStyle=p.accent;ell(g,f.cx,f.base-f.h-4,3.4,4.4);g.fill();
 g.restore();}
function paintFern(g,f,p){
 g.save();g.translate(f.cx,f.base);g.rotate(f.tilt);
 const n=f.n,L=f.L;
 for(let i=0;i<n;i++){const a=-Math.PI/2+(i-(n-1)/2)*.36;
  g.strokeStyle=i%2?p.grass1:p.grass2;g.lineWidth=Math.max(2,L*.055);
  g.beginPath();g.moveTo(0,0);
  g.quadraticCurveTo(Math.cos(a)*L*.4,Math.sin(a)*L*.6,Math.cos(a)*L,Math.sin(a)*L);g.stroke();
  g.fillStyle=i%2?p.grass2:p.grass3;
  for(let k=1;k<=5;k++){const t=k/5,px=Math.cos(a)*L*t,py=Math.sin(a)*L*t;
   ell(g,px,py,L*.11*(1-t*.5),L*.05*(1-t*.4));g.fill();}}
 g.restore();}
function paintPond(g,f,p){
 g.save();
 const grd=g.createLinearGradient(0,f.y,0,f.y+f.h);
 grd.addColorStop(0,'rgba(121,242,180,.34)');grd.addColorStop(1,'rgba(20,50,44,.62)');
 g.fillStyle=grd;
 g.beginPath();g.moveTo(f.x1,f.y);
 for(let x=f.x1;x<=f.x2;x+=12)g.lineTo(x,f.y+Math.sin(x*.06)*2);
 g.lineTo(f.x2,f.y+f.h);g.lineTo(f.x1,f.y+f.h);g.closePath();g.fill();
 g.strokeStyle='rgba(200,255,226,.55)';g.lineWidth=2.4;
 g.beginPath();g.moveTo(f.x1,f.y);
 for(let x=f.x1;x<=f.x2;x+=12)g.lineTo(x,f.y+Math.sin(x*.06)*2);g.stroke();
 g.strokeStyle='rgba(255,255,255,.22)';g.lineWidth=1.6;
 for(let i=0;i<4;i++){const y=f.y+8+i*7;
  g.beginPath();g.moveTo(f.x1+10+i*8,y);g.lineTo(f.x2-14-i*10,y);g.stroke();}
 g.strokeStyle=p.grass1;g.lineWidth=3;
 for(let i=0;i<6;i++){const x=f.x1+8+i*(f.x2-f.x1-16)/5;
  g.beginPath();g.moveTo(x,f.y+4);g.quadraticCurveTo(x+4,f.y-16,x-2,f.y-30);g.stroke();}
 g.restore();}
function paintFeature(g,f,p){
 if(f.k==='boulder')paintBoulder(g,f,p);
 else if(f.k==='log')paintLog(g,f,p);
 else if(f.k==='trunk')paintTrunk(g,f,p);
 else if(f.k==='mushroom')paintMushroom(g,f,p);
 else if(f.k==='arch')paintArch(g,f,p);
 else if(f.k==='shelf')paintShelf(g,f,p);
 else if(f.k==='stalag')paintStalag(g,f,p);
 else if(f.k==='fern')paintFern(g,f,p);
 else if(f.k==='pond')paintPond(g,f,p);}

/* ================= ПЕЙЗАЖ ================= */
function bgTrunk(g,x,base,w,h,p,detail,leafCol){
 const grd=g.createLinearGradient(x-w/2,0,x+w/2,0);
 grd.addColorStop(0,p);grd.addColorStop(.42,leafCol||p);grd.addColorStop(1,p);
 g.fillStyle=grd;g.beginPath();g.moveTo(x-w*.7,base);
 g.bezierCurveTo(x-w*.42,base-h*.4,x-w*.5,base-h*.75,x-w*.3,base-h);
 g.lineTo(x+w*.3,base-h);g.bezierCurveTo(x+w*.5,base-h*.75,x+w*.42,base-h*.4,x+w*.7,base);
 g.closePath();g.fill();
 if(detail){g.strokeStyle='rgba(0,0,0,.22)';g.lineWidth=1.6;
  for(let i=0;i<5;i++){const ox=x-w*.3+i*w*.15;g.beginPath();g.moveTo(ox,base);
   g.bezierCurveTo(ox+3,base-h*.35,ox-3,base-h*.7,ox+1,base-h);g.stroke();}}
 for(let b=0;b<4;b++){const y=base-h*(.42+b*.16),dir=b%2?1:-1,len=w*(1.6+b*.4);
  g.strokeStyle=p;g.lineWidth=Math.max(2,w*.20);g.beginPath();g.moveTo(x,y);
  g.quadraticCurveTo(x+dir*len*.6,y-8,x+dir*len,y-16);g.stroke();
  if(leafCol){g.fillStyle=leafCol;for(let k=0;k<4;k++){
   ell(g,x+dir*len*(.5+k*.16),y-14-k*3,w*(.7-k*.09),w*(.44-k*.05));g.fill();}}}
 if(leafCol){g.fillStyle=leafCol;
  for(let k=0;k<7;k++){ell(g,x+(k-3)*w*.62,base-h-6-Math.abs(k-3)*4,w*(1.5-Math.abs(k-3)*.14),w*(.86-Math.abs(k-3)*.07));g.fill();}}}
function cloud(g,x,y,s,col,a){g.globalAlpha=a;g.fillStyle=col;
 for(let i=0;i<6;i++){ell(g,x+(i-2.5)*s*.5,y+Math.sin(i*1.3)*s*.14,s*(.62-Math.abs(i-2.5)*.07),s*(.34-Math.abs(i-2.5)*.03));g.fill();}
 g.globalAlpha=1;}
function bakeBG(bi){
 const p=BIOMES[bi],W=BGW,H=BGH;
 const sky=mk(W,H),s=sky.g;
 s.fillStyle=vgrad(s,0,0,H,p.skyTop,p.skyBot);s.fillRect(0,0,W,H);
 s.fillStyle=vgrad(s,0,H*.4,H*.6,p.sky2,'rgba(0,0,0,0)');s.globalAlpha=.5;s.fillRect(0,H*.4,W,H*.6);s.globalAlpha=1;
 const sx=W*(bi===0?.3:.72),sy=H*(bi===0?.78:.20),sr=bi===0?210:160;
 const rg=s.createRadialGradient(sx,sy,4,sx,sy,sr);
 rg.addColorStop(0,p.sun);rg.addColorStop(.35,bi===0?'rgba(47,107,82,.45)':'rgba(255,240,190,.55)');rg.addColorStop(1,'rgba(0,0,0,0)');
 s.fillStyle=rg;s.fillRect(0,0,W,H);
 if(bi>0){s.fillStyle=p.sun;ell(s,sx,sy,44,44);s.fill();
  for(let i=0;i<10;i++)cloud(s,110+i*140,70+((i*57)%150),52+(i%3)*18,'#ffffff',.28+(i%3)*.10);}
 else{for(let i=0;i<34;i++){const x=(i*137)%W,y=(i*89)%H;
  s.fillStyle='rgba(121,242,180,'+(.05+(i%4)*.03)+')';ell(s,x,y,22+(i%5)*11,15+(i%4)*9);s.fill();}}
 const far=mk(W,H),f=far.g;
 if(bi===0){f.fillStyle=p.far;f.beginPath();f.moveTo(0,H);
  for(let x=0;x<=W;x+=40)f.lineTo(x,H*.42+Math.sin(x*.008)*40+Math.sin(x*.021)*18);
  f.lineTo(W,H);f.closePath();f.fill();
  f.fillStyle=p.far;for(let i=0;i<26;i++){const x=(i*97)%W,l=110+(i*53)%200;
   f.beginPath();f.moveTo(x-14,0);f.lineTo(x+14,0);f.lineTo(x+3,l);f.lineTo(x-3,l);f.closePath();f.fill();}}
 else{for(let i=0;i<22;i++){const x=(i*118)%W,hh=240+(i*67)%170;bgTrunk(f,x,H*.86,16+(i%3)*6,hh,p.far,false,p.far);}
  f.fillStyle=p.far;f.globalAlpha=.7;f.fillRect(0,H*.84,W,H*.16);f.globalAlpha=1;}
 const mid=mk(W,H),m=mid.g;
 if(bi===0){for(let i=0;i<14;i++){const x=(i*173)%W;
   m.strokeStyle=p.mid;m.lineWidth=18+(i%4)*8;m.beginPath();m.moveTo(x,-20);
   m.bezierCurveTo(x+50,H*.3,x-50,H*.6,x+20,H);m.stroke();}
  m.fillStyle=p.accent;m.globalAlpha=.35;
  for(let i=0;i<44;i++){ell(m,(i*211)%W,(i*137)%H,3,3);m.fill();}m.globalAlpha=1;}
 else{for(let i=0;i<13;i++){const x=(i*197)%W,hh=340+(i*83)%200;
   bgTrunk(m,x,H*.94,26+(i%4)*8,hh,p.mid,true,bi===2?PAL.leaf:PAL.moss3);}
  m.fillStyle=p.mid;m.globalAlpha=.55;m.fillRect(0,H*.92,W,H*.08);m.globalAlpha=1;}
 const near=mk(W,H),n=near.g;
 if(bi===0){for(let i=0;i<8;i++){const x=(i*331)%W;
   n.strokeStyle=p.near;n.lineWidth=34+(i%3)*14;n.beginPath();n.moveTo(x,-30);
   n.bezierCurveTo(x+70,H*.35,x-70,H*.7,x+30,H+30);n.stroke();
   n.strokeStyle='rgba(0,0,0,.25)';n.lineWidth=3;n.beginPath();n.moveTo(x-8,-30);
   n.bezierCurveTo(x+62,H*.35,x-78,H*.7,x+22,H+30);n.stroke();}
  n.fillStyle=p.grass1;for(let i=0;i<34;i++){ell(n,(i*167)%W,(i*271)%H,9,5);n.fill();}}
 else{for(let i=0;i<7;i++){const x=(i*367)%W,hh=460+(i*97)%180;
   bgTrunk(n,x,H+20,44+(i%3)*12,hh,p.near,true,bi===2?PAL.leaf2:PAL.moss2);
   n.fillStyle=p.grass1;n.globalAlpha=.6;
   for(let k=0;k<5;k++){ell(n,x-18+k*9,H-hh*(.2+k*.13),7,4);n.fill();}n.globalAlpha=1;}}
 const fore=mk(W,260),o=fore.g;
 o.fillStyle=p.fore;
 for(let i=0;i<34;i++){const x=(i*151)%W,s2=30+(i%5)*16;
  o.save();o.translate(x,240);o.rotate((i%7-3)*.22);
  o.beginPath();o.moveTo(0,20);o.quadraticCurveTo(-s2*.5,-s2*.4,0,-s2);o.quadraticCurveTo(s2*.5,-s2*.4,0,20);o.closePath();o.fill();o.restore();}
 for(let i=0;i<18;i++){const x=(i*271)%W,s2=26+(i%4)*14;
  o.save();o.translate(x,10);o.rotate(Math.PI+(i%5-2)*.2);
  o.beginPath();o.moveTo(0,20);o.quadraticCurveTo(-s2*.5,-s2*.4,0,-s2);o.quadraticCurveTo(s2*.5,-s2*.4,0,20);o.closePath();o.fill();o.restore();}
 BGS[bi]={sky:sky.c,far:far.c,mid:mid.c,near:near.c,fore:fore.c,W:W,H:H};}
function getBG(bi){if(!BGS[bi])bakeBG(bi);return BGS[bi];}
function bakeAllArt(){for(let i=0;i<3;i++){getTiles(i);getBG(i);}}
