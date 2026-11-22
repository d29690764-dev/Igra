// www/js/art.js — органичные текстуры на бесшовном шуме + прекомпозитный пейзаж (2 слоя вместо 8)
'use strict';
const TS=TILE*ART,BGW=1600,BGH=760;
const TILES=[null,null,null],BGS=[null,null,null];
const TIDX={plat:32,spike:35,vine:37,bounce:39,up:41,gate:42,deco:43};
function cellRect(i){return{sx:(i%16)*TS,sy:Math.floor(i/16)*TS};}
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
 let w=f.w*(1-.42*t);
 if(y>f.y2-f.h*.12)w+=f.w*.55*((y-(f.y2-f.h*.12))/(f.h*.12));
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

/* ---------- почва ---------- */
function soilTile(g,mask,v,p){
 const S=TS,h=function(n){return hash2(mask*31+v*7,n)%1000/1000;};
 g.fillStyle=vgrad(g,0,0,S,mixHex(p.soil1,p.soil3,.25),p.soil2);g.fillRect(0,0,S,S);
 for(let i=0;i<5;i++){const x=6+h(i+200)*(S-12),y=8+h(i+240)*(S-16),r=3.5+h(i+280)*5;
  const q=g.createRadialGradient(x-r*.35,y-r*.45,.5,x,y,r);
  q.addColorStop(0,mixHex(p.soil3,'#ffffff',.22));q.addColorStop(.7,p.soil3);q.addColorStop(1,p.soil2);
  g.fillStyle=q;ell(g,x,y,r,r*.74);g.fill();
  g.strokeStyle='rgba(0,0,0,.30)';g.lineWidth=1.3;ell(g,x,y,r,r*.74);g.stroke();}
 g.strokeStyle='rgba(0,0,0,.16)';g.lineWidth=1.5;
 for(let i=0;i<3;i++){const y=S*(.2+i*.3)+h(i+300)*7;
  g.beginPath();g.moveTo(0,y);g.bezierCurveTo(S*.3,y-6,S*.6,y+6,S,y-2);g.stroke();}
 g.strokeStyle=rgba(p.soil3,.5);g.lineWidth=1.2;
 for(let i=0;i<4;i++){const x=h(i+400)*S,y=h(i+440)*S;
  g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+5,y+7,x+2,y+14);g.stroke();}
 if(mask&8){g.fillStyle='rgba(0,0,0,.34)';g.fillRect(0,0,7,S);}
 if(mask&2){g.fillStyle='rgba(0,0,0,.34)';g.fillRect(S-7,0,7,S);}
 if(mask&4){g.fillStyle='rgba(0,0,0,.30)';g.fillRect(0,S-7,S,7);}
 grain(g,0,0,S,S,.5);}
function grassRun(g,px,py,w,p,seed,inL,inR){
 const x0=px+(inL?11:0),x1=px+w-(inR?11:0),ww=x1-x0;if(ww<=2)return;
 const h=function(n){return hash2(seed,n)%1000/1000;};
 aoTop(g,x0,py+9,ww,.34);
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
 g.fillStyle='rgba(255,255,255,.20)';g.fillRect(x0,py,ww,1.8);
 if(h(500)>.58){const fx=x0+ww*(.2+h(510)*.6);
  g.strokeStyle=p.grass1;g.lineWidth=1.6;g.beginPath();g.moveTo(fx,py+3);g.lineTo(fx,py-5);g.stroke();
  g.fillStyle=p.accent;for(let i=0;i<5;i++){const a=i/5*TAU;ell(g,fx+Math.cos(a)*3.4,py-6+Math.sin(a)*3.4,2.2,2.2);g.fill();}
  g.fillStyle=PAL.cream;ell(g,fx,py-6,1.5,1.5);g.fill();}
 if(h(520)>.76){const mx=x0+ww*(.15+h(530)*.7);
  g.fillStyle=PAL.cream2;g.fillRect(mx-1.5,py-8,3,9);
  const q=g.createRadialGradient(mx-2,py-11,.5,mx,py-9,6);
  q.addColorStop(0,PAL.cream);q.addColorStop(1,p.accent);
  g.fillStyle=q;ell(g,mx,py-9,5.2,3.6);g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=1.1;ell(g,mx,py-9,5.2,3.6);g.stroke();}
 g.strokeStyle=rgba(PAL.ink,.85);g.lineWidth=2.2;g.beginPath();g.moveTo(x0,py+1);g.lineTo(x1,py+1);g.stroke();}

/* ---------- тонкие тайлы ---------- */
function platTile(g,v,p){const S=TS;
 g.fillStyle=vgrad(g,0,4,S*.44,PAL.bark3,PAL.bark);rr(g,0,5,S,S*.42,9);g.fill();
 g.strokeStyle=PAL.ink;g.lineWidth=2.4;rr(g,0,5,S,S*.42,9);g.stroke();
 g.strokeStyle='rgba(0,0,0,.24)';g.lineWidth=1.3;
 for(let i=0;i<5;i++){const y=9+i*3.4;g.beginPath();g.moveTo(2,y);g.bezierCurveTo(S*.3,y-2,S*.6,y+2,S-2,y);g.stroke();}
 g.fillStyle=p.grass2;g.beginPath();g.moveTo(0,7);
 for(let x=0;x<=S;x+=4)g.lineTo(x,5+Math.sin(x*.6+v)*1.8);
 g.lineTo(S,11);g.lineTo(0,11);g.closePath();g.fill();
 g.fillStyle=p.grass3;for(let i=0;i<8;i++){const x=2+i*(S-4)/7;g.fillRect(x,3+(i%2),2,4);}
 g.fillStyle=p.grass1;ell(g,S*.2+v*4,S*.46,5,3.4);g.fill();ell(g,S*.75-v*3,S*.48,4,3);g.fill();
 grain(g,0,0,S,S,.45);}
function spikeTile(g,v,p){const S=TS;
 g.fillStyle=p.soil2;rr(g,0,S*.74,S,S*.26,4);g.fill();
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
  q.addColorStop(0,mixHex(p.soil3,'#ffffff',.25));q.addColorStop(1,p.soil2);
  g.fillStyle=q;ell(g,S*.5,S*.82,S*.24,S*.16);g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=1.6;ell(g,S*.5,S*.82,S*.24,S*.16);g.stroke();}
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

/* ---------- объекты биома ---------- */
function paintBoulder(g,f,p){
 const s=f.s;
 g.save();
 blobPath(g,f.cx,f.cy+9,f.rx+9,f.ry+8,s);g.fillStyle='rgba(0,0,0,.30)';g.fill();
 blobPath(g,f.cx,f.cy,f.rx+6,f.ry+6,s);
 const q=g.createLinearGradient(f.cx-f.rx,f.cy-f.ry,f.cx+f.rx*.4,f.cy+f.ry);
 q.addColorStop(0,mixHex(p.soil3,'#ffffff',.18));q.addColorStop(.5,p.soil1);q.addColorStop(1,p.soil2);
 g.fillStyle=q;g.fill();g.strokeStyle=PAL.ink;g.lineWidth=3.4;g.stroke();
 g.save();blobPath(g,f.cx,f.cy,f.rx+6,f.ry+6,s);g.clip();
 g.strokeStyle='rgba(0,0,0,.26)';g.lineWidth=2.4;
 for(let i=0;i<4;i++){const h=hash2(f.id,i+90)%1000/1000;
  g.beginPath();g.moveTo(f.cx-f.rx*.8,f.cy+(h-.5)*f.ry);
  g.bezierCurveTo(f.cx-f.rx*.2,f.cy+(h-.7)*f.ry,f.cx+f.rx*.3,f.cy+(h-.2)*f.ry,f.cx+f.rx*.9,f.cy+(h-.6)*f.ry);g.stroke();}
 g.fillStyle=rgba(p.grass1,.85);
 g.beginPath();g.moveTo(f.cx-f.rx-4,f.cy-f.ry*.3);
 for(let x=-f.rx;x<=f.rx;x+=7)g.lineTo(f.cx+x,f.cy-f.ry*.66+Math.sin(x*.07+s)*5);
 g.lineTo(f.cx+f.rx+4,f.cy-f.ry*.05);g.lineTo(f.cx-f.rx-4,f.cy-f.ry*.05);g.closePath();g.fill();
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
 g.fillStyle=p.grass2;
 for(let i=0;i<9;i++){const t=i/8,px=x1+(x2-x1)*t,py=y1+(y2-y1)*t-r*.82;ell(g,px,py,7,4);g.fill();}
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
function paintTrunk(g,f,p){
 g.save();
 const steps=24,top=f.y2-f.h;
 g.beginPath();
 for(let i=0;i<=steps;i++){const y=f.y2-(f.h*i/steps),w=trunkW(f,y)/2+6;
  const x=f.cx-w+Math.sin(i*.5+f.s)*3;if(i===0)g.moveTo(x,y);else g.lineTo(x,y);}
 for(let i=steps;i>=0;i--){const y=f.y2-(f.h*i/steps),w=trunkW(f,y)/2+6;
  g.lineTo(f.cx+w+Math.sin(i*.5+f.s)*3,y);}
 g.closePath();
 const q=g.createLinearGradient(f.cx-f.w*.6,0,f.cx+f.w*.6,0);
 q.addColorStop(0,PAL.bark);q.addColorStop(.32,mixHex(PAL.bark3,'#ffffff',.12));
 q.addColorStop(.66,PAL.bark2);q.addColorStop(1,PAL.bark);
 g.fillStyle=q;g.fill();g.strokeStyle=PAL.ink;g.lineWidth=3.6;g.stroke();
 g.save();g.clip();
 g.strokeStyle='rgba(0,0,0,.24)';g.lineWidth=2.2;
 for(let i=0;i<8;i++){const ox=f.cx-f.w*.44+i*f.w*.125;
  g.beginPath();g.moveTo(ox,f.y2);
  g.bezierCurveTo(ox+7,f.y2-f.h*.35,ox-7,f.y2-f.h*.7,ox+3,top);g.stroke();}
 g.strokeStyle=rgba(PAL.bark3,.45);g.lineWidth=1.2;
 for(let i=0;i<6;i++){const ox=f.cx-f.w*.4+i*f.w*.16;
  g.beginPath();g.moveTo(ox,f.y2);g.bezierCurveTo(ox-5,f.y2-f.h*.4,ox+5,f.y2-f.h*.75,ox-2,top);g.stroke();}
 g.fillStyle=rgba(p.grass1,.5);
 g.beginPath();g.moveTo(f.cx-f.w*.6,f.y2);g.lineTo(f.cx-f.w*.26,f.y2);
 g.lineTo(f.cx-f.w*.22,top);g.lineTo(f.cx-f.w*.6,top);g.closePath();g.fill();
 const ky=f.y2-f.h*(.35+f.knot*.3);
 g.fillStyle='rgba(18,12,9,.8)';ell(g,f.cx+f.w*.12,ky,f.w*.16,f.w*.22);g.fill();
 g.strokeStyle=PAL.bark;g.lineWidth=3;ell(g,f.cx+f.w*.12,ky,f.w*.2,f.w*.27);g.stroke();
 grain(g,f.cx-f.w,top-10,f.w*2,f.h+20,.6);
 g.restore();
 g.strokeStyle=PAL.bark2;g.lineWidth=Math.max(5,f.w*.14);g.lineCap='round';
 for(let i=0;i<3;i++){const y=top+f.h*(.06+i*.11),dir=i%2?1:-1,L=f.w*(1.5+i*.5);
  g.beginPath();g.moveTo(f.cx,y);g.quadraticCurveTo(f.cx+dir*L*.6,y-14,f.cx+dir*L,y-30);g.stroke();
  g.fillStyle=p.grass2;
  for(let k=0;k<5;k++){ell(g,f.cx+dir*L*(.45+k*.14),y-24-k*4,f.w*(.5-k*.06),f.w*(.3-k*.03));g.fill();}}
 g.restore();}
function paintMushroom(g,f,p){
 g.save();
 const capY=f.capY,rx=f.rx+8,ry=f.ry+6;
 g.beginPath();g.moveTo(f.cx-f.sw/2-4,f.base);
 g.quadraticCurveTo(f.cx-f.sw/2-9,(f.base+capY)/2,f.cx-f.sw/2+2,capY+ry*.4);
 g.lineTo(f.cx+f.sw/2-2,capY+ry*.4);
 g.quadraticCurveTo(f.cx+f.sw/2+9,(f.base+capY)/2,f.cx+f.sw/2+4,f.base);
 g.closePath();
 const sq=g.createLinearGradient(f.cx-f.sw,0,f.cx+f.sw,0);
 sq.addColorStop(0,PAL.cream3);sq.addColorStop(.38,PAL.cream);sq.addColorStop(1,PAL.cream3);
 g.fillStyle=sq;g.fill();g.strokeStyle=PAL.ink;g.lineWidth=3;g.stroke();
 g.fillStyle='rgba(0,0,0,.15)';
 g.beginPath();g.moveTo(f.cx-f.sw/2-2,capY+ry*.4);g.lineTo(f.cx+f.sw/2+2,capY+ry*.4);
 g.lineTo(f.cx+f.sw/2,capY+ry*.95);g.lineTo(f.cx-f.sw/2,capY+ry*.95);g.closePath();g.fill();
 g.beginPath();g.moveTo(f.cx-rx,capY+ry*.30);
 g.bezierCurveTo(f.cx-rx,capY-ry*1.35,f.cx+rx,capY-ry*1.35,f.cx+rx,capY+ry*.30);
 g.quadraticCurveTo(f.cx,capY+ry*.95,f.cx-rx,capY+ry*.30);g.closePath();
 const cq=g.createRadialGradient(f.cx-rx*.35,capY-ry*.55,3,f.cx,capY,rx);
 cq.addColorStop(0,PAL.cream);cq.addColorStop(.6,PAL.cream2);cq.addColorStop(1,PAL.cream3);
 g.fillStyle=cq;g.fill();g.strokeStyle=PAL.ink;g.lineWidth=3.6;g.stroke();
 g.save();g.clip();
 g.fillStyle=f.glow?p.accent:PAL.amber;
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
  rg.addColorStop(0,'rgba(121,242,180,.26)');rg.addColorStop(1,'rgba(121,242,180,0)');
  g.fillStyle=rg;g.fillRect(f.cx-rx*1.5,capY-rx*1.5,rx*3,rx*3);g.restore();}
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
 g.strokeStyle='rgba(0,0,0,.22)';g.lineWidth=2;
 for(let i=0;i<6;i++){const t=i/5,x=f.x1+f.w*.12+(f.w*.76)*t,y=f.top+f.h*.35-Math.sin(t*Math.PI)*f.h*.5;
  g.beginPath();g.moveTo(x,y);g.lineTo(x,y+f.th*.42);g.stroke();}
 grain(g,f.x1-10,f.top-f.h*.3,f.w+20,f.h+f.th+20,.55);
 g.fillStyle=p.grass2;
 for(let i=0;i<10;i++){const t=i/9,x=f.x1+f.w*.12+(f.w*.76)*t;
  const y=f.top+f.h*.35-Math.sin(t*Math.PI)*f.h*.5-f.th*.45;ell(g,x,y,8,4.5);g.fill();}
 g.strokeStyle=p.grass1;g.lineWidth=3;
 for(let i=0;i<5;i++){const t=(i+.5)/5,x=f.x1+f.w*.12+(f.w*.76)*t;
  const y=f.top+f.h*.35-Math.sin(t*Math.PI)*f.h*.5+f.th*.4;
  g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+5,y+16,x-2,y+30+i*5);g.stroke();}
 g.restore();}
function paintShelf(g,f,p){
 g.save();
 const y=f.y,x1=f.x1,x2=f.x2,th=f.th;
 g.beginPath();g.moveTo(x1,y+4);
 for(let x=x1;x<=x2;x+=9)g.lineTo(x,y+Math.sin(x*.05+f.s)*2.5);
 g.lineTo(x2,y+th);
 for(let x=x2;x>=x1;x-=9)g.lineTo(x,y+th+Math.sin(x*.07+f.s)*4);
 g.closePath();
 const q=g.createLinearGradient(0,y,0,y+th);
 q.addColorStop(0,mixHex(p.soil3,'#ffffff',.14));q.addColorStop(.5,p.soil1);q.addColorStop(1,p.soil2);
 g.fillStyle=q;g.fill();g.strokeStyle=PAL.ink;g.lineWidth=3;g.stroke();
 grain(g,x1-4,y-4,x2-x1+8,th+16,.55);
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
 const q=g.createLinearGradient(f.cx-f.rx,0,f.cx+f.rx,0);
 q.addColorStop(0,p.soil2);q.addColorStop(.38,mixHex(p.soil3,'#ffffff',.16));q.addColorStop(1,p.soil2);
 g.fillStyle=q;g.fill();g.strokeStyle=PAL.ink;g.lineWidth=3;g.stroke();
 g.save();g.clip();grain(g,f.cx-f.rx-6,f.base-f.h-10,f.rx*2+12,f.h+16,.6);g.restore();
 g.fillStyle=p.accent;ell(g,f.cx,f.base-f.h-4,3.4,4.4);g.fill();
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
 q.addColorStop(0,'rgba(121,242,180,.34)');q.addColorStop(1,'rgba(20,50,44,.62)');
 g.fillStyle=q;
 g.beginPath();g.moveTo(f.x1,f.y);
 for(let x=f.x1;x<=f.x2;x+=12)g.lineTo(x,f.y+Math.sin(x*.06)*2);
 g.lineTo(f.x2,f.y+f.h);g.lineTo(f.x1,f.y+f.h);g.closePath();g.fill();
 g.strokeStyle='rgba(200,255,226,.55)';g.lineWidth=2.4;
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
 if(f.k==='boulder')paintBoulder(g,f,p);
 else if(f.k==='log')paintLog(g,f,p);
 else if(f.k==='trunk')paintTrunk(g,f,p);
 else if(f.k==='mushroom')paintMushroom(g,f,p);
 else if(f.k==='arch')paintArch(g,f,p);
 else if(f.k==='shelf')paintShelf(g,f,p);
 else if(f.k==='stalag')paintStalag(g,f,p);
 else if(f.k==='fern')paintFern(g,f,p);
 else if(f.k==='pond')paintPond(g,f,p);}

/* ---------- пейзаж: два прекомпозитных слоя ---------- */
function bgTrunk(g,x,base,w,h,p,detail,leafCol){
 const q=g.createLinearGradient(x-w/2,0,x+w/2,0);
 q.addColorStop(0,p);q.addColorStop(.42,leafCol||p);q.addColorStop(1,p);
 g.fillStyle=q;g.beginPath();g.moveTo(x-w*.7,base);
 g.bezierCurveTo(x-w*.42,base-h*.4,x-w*.5,base-h*.75,x-w*.3,base-h);
 g.lineTo(x+w*.3,base-h);g.bezierCurveTo(x+w*.5,base-h*.75,x+w*.42,base-h*.4,x+w*.7,base);
 g.closePath();g.fill();
 if(detail){g.strokeStyle='rgba(0,0,0,.20)';g.lineWidth=1.6;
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
 const deep=mk(W,H),d=deep.g;
 d.fillStyle=vgrad(d,0,0,H,p.skyTop,p.skyBot);d.fillRect(0,0,W,H);
 d.fillStyle=vgrad(d,0,H*.35,H*.65,p.sky2,'rgba(0,0,0,0)');d.globalAlpha=.55;d.fillRect(0,H*.35,W,H*.65);d.globalAlpha=1;
 const sx=W*(bi===0?.3:.72),sy=H*(bi===0?.76:.18),sr=bi===0?230:180;
 const rg=d.createRadialGradient(sx,sy,4,sx,sy,sr);
 rg.addColorStop(0,p.sun);rg.addColorStop(.35,bi===0?'rgba(47,107,82,.45)':'rgba(255,240,190,.55)');rg.addColorStop(1,'rgba(0,0,0,0)');
 d.fillStyle=rg;d.fillRect(0,0,W,H);
 if(bi>0){d.fillStyle=p.sun;ell(d,sx,sy,44,44);d.fill();
  for(let i=0;i<12;i++)cloud(d,90+i*135,60+((i*57)%170),52+(i%3)*18,'#ffffff',.26+(i%3)*.10);}
 else{for(let i=0;i<40;i++){const x=(i*137)%W,y=(i*89)%H;
  d.fillStyle='rgba(121,242,180,'+(.05+(i%4)*.03)+')';ell(d,x,y,22+(i%5)*11,15+(i%4)*9);d.fill();}}
 if(bi===0){d.fillStyle=p.far;d.beginPath();d.moveTo(0,H);
  for(let x=0;x<=W;x+=36)d.lineTo(x,H*.42+Math.sin(x*.008)*40+Math.sin(x*.021)*18);
  d.lineTo(W,H);d.closePath();d.fill();
  for(let i=0;i<30;i++){const x=(i*97)%W,l=110+(i*53)%210;
   d.beginPath();d.moveTo(x-14,0);d.lineTo(x+14,0);d.lineTo(x+3,l);d.lineTo(x-3,l);d.closePath();d.fill();}}
 else{for(let i=0;i<26;i++){const x=(i*118)%W,hh=250+(i*67)%180;bgTrunk(d,x,H*.86,16+(i%3)*6,hh,p.far,false,p.far);}
  d.fillStyle=p.far;d.globalAlpha=.7;d.fillRect(0,H*.84,W,H*.16);d.globalAlpha=1;}
 d.globalAlpha=.30;d.fillStyle=p.fog;d.fillRect(0,0,W,H);d.globalAlpha=1;
 if(bi===0){for(let i=0;i<16;i++){const x=(i*173)%W;
   d.strokeStyle=p.mid;d.lineWidth=18+(i%4)*8;d.beginPath();d.moveTo(x,-20);
   d.bezierCurveTo(x+50,H*.3,x-50,H*.6,x+20,H);d.stroke();}
  d.fillStyle=p.accent;d.globalAlpha=.32;
  for(let i=0;i<48;i++){ell(d,(i*211)%W,(i*137)%H,3,3);d.fill();}d.globalAlpha=1;}
 else{for(let i=0;i<15;i++){const x=(i*197)%W,hh=350+(i*83)%210;
   bgTrunk(d,x,H*.94,26+(i%4)*8,hh,p.mid,true,bi===2?PAL.leaf:PAL.moss3);}
  d.fillStyle=p.mid;d.globalAlpha=.5;d.fillRect(0,H*.92,W,H*.08);d.globalAlpha=1;}
 d.globalAlpha=.16;d.fillStyle=p.fog;d.fillRect(0,0,W,H);d.globalAlpha=1;
 d.save();d.globalCompositeOperation='source-atop';d.globalAlpha=.30;
 d.fillStyle=noisePat('broad',3,3,53,110,90,false);d.fillRect(0,0,W,H);d.restore();
 const near=mk(W,H),n=near.g;
 if(bi===0){for(let i=0;i<9;i++){const x=(i*331)%W;
   n.strokeStyle=p.near;n.lineWidth=34+(i%3)*14;n.beginPath();n.moveTo(x,-30);
   n.bezierCurveTo(x+70,H*.35,x-70,H*.7,x+30,H+30);n.stroke();
   n.strokeStyle='rgba(0,0,0,.22)';n.lineWidth=3;n.beginPath();n.moveTo(x-8,-30);
   n.bezierCurveTo(x+62,H*.35,x-78,H*.7,x+22,H+30);n.stroke();}
  n.fillStyle=p.grass1;for(let i=0;i<38;i++){ell(n,(i*167)%W,(i*271)%H,9,5);n.fill();}}
 else{for(let i=0;i<8;i++){const x=(i*367)%W,hh=470+(i*97)%190;
   bgTrunk(n,x,H+20,44+(i%3)*12,hh,p.near,true,bi===2?PAL.leaf2:PAL.moss2);
   n.fillStyle=p.grass1;n.globalAlpha=.55;
   for(let k=0;k<5;k++){ell(n,x-18+k*9,H-hh*(.2+k*.13),7,4);n.fill();}n.globalAlpha=1;}}
 n.save();n.globalCompositeOperation='source-atop';n.globalAlpha=.42;
 n.fillStyle=noisePat('mottle',6,4,11,150,120,true);n.fillRect(0,0,W,H);n.restore();
 const fore=mk(W,260),o=fore.g;
 o.fillStyle=p.fore;
 for(let i=0;i<38;i++){const x=(i*151)%W,s2=30+(i%5)*16;
  o.save();o.translate(x,240);o.rotate((i%7-3)*.22);
  o.beginPath();o.moveTo(0,20);o.quadraticCurveTo(-s2*.5,-s2*.4,0,-s2);o.quadraticCurveTo(s2*.5,-s2*.4,0,20);o.closePath();o.fill();o.restore();}
 for(let i=0;i<20;i++){const x=(i*271)%W,s2=26+(i%4)*14;
  o.save();o.translate(x,10);o.rotate(Math.PI+(i%5-2)*.2);
  o.beginPath();o.moveTo(0,20);o.quadraticCurveTo(-s2*.5,-s2*.4,0,-s2);o.quadraticCurveTo(s2*.5,-s2*.4,0,20);o.closePath();o.fill();o.restore();}
 BGS[bi]={deep:deep.c,near:near.c,fore:fore.c,W:W,H:H};}
function getBG(bi){if(!BGS[bi])bakeBG(bi);return BGS[bi];}
function bakeAllArt(){for(let i=0;i<3;i++)getTiles(i);getBG(1);}
