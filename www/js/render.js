// www/js/render.js — читаемый бой: контур и подсветка тварей, телеграфы атак, стрелки направления,
// указатели угроз за экраном, крупный силуэт, чанковый террейн, трава из земли, барьеры дверей.
'use strict';
let renderErr='',IALPHA=1;
const PERF={avg:16.7,last:0,level:0,res:1,slow:0,fast:0,fps:60,cool:0};
const FREEZE={ok:false};
const TERR={dirty:false,flag:null};
const GLOWC={},OOBP={},FONTS={};
let RAY=null,RAYH=0,VIG=null,VIGK='',HUDG=null,HUDGW=0,DANGER=null,DANGERK='',FOES_OUT=null;
const GLOWS=[];
const EVT={bi:-1,chain:0,stump:{},mini:{},hp:99};
const FOREFREE=[false,false,false];
function num(v,d){return (typeof v==='number'&&isFinite(v))?v:d;}
function note(e){if(!renderErr)renderErr=((e&&e.message)?e.message:String(e)).slice(0,110);}
function safe(fn){try{fn();}catch(e){note(e);}}
try{for(let bi=0;bi<3;bi++)getBG(bi);}catch(e){note(e);}
function ix(e){return e.px===undefined?e.x:(Math.abs(e.x-e.px)>240?e.x:e.px+(e.x-e.px)*IALPHA);}
function iy(e){return e.py===undefined?e.y:(Math.abs(e.y-e.py)>240?e.y:e.py+(e.y-e.py)*IALPHA);}
function camIX(){return num(cam.px===undefined?cam.x:(Math.abs(cam.x-cam.px)>240?cam.x:cam.px+(cam.x-cam.px)*IALPHA),0);}
function camIY(){return num(cam.py===undefined?cam.y:(Math.abs(cam.y-cam.py)>240?cam.y:cam.py+(cam.y-cam.py)*IALPHA),0);}
function bakeFoeOutline(){
 if(FOES_OUT||!FOES)return;
 try{
  const src=FOES.c,fw=FOES.fw*ART,fh=FOES.fh*ART;
  const o=mk(src.width,src.height),t=mk(fw,fh);
  for(const name in FOES.map){
   const f=FOES.map[name];
   t.g.setTransform(1,0,0,1,0,0);
   t.g.globalCompositeOperation='source-over';
   t.g.clearRect(0,0,fw,fh);
   t.g.drawImage(src,f.sx,f.sy,fw,fh,0,0,fw,fh);
   t.g.globalCompositeOperation='source-in';
   t.g.fillStyle='#e8ffe9';
   t.g.fillRect(0,0,fw,fh);
   t.g.globalCompositeOperation='source-over';
   o.g.drawImage(t.c,f.sx,f.sy);
  }
  FOES_OUT={c:o.c,map:FOES.map,fw:FOES.fw,fh:FOES.fh};
 }catch(e){note(e);FOES_OUT=null;}
}
(function stumpIcon(){
 try{
  const o=mk(32*ART,32*ART),g=o.g;g.scale(ART,ART);
  const cx=16,by=29;
  g.strokeStyle=PAL.bark;g.lineWidth=3.4;g.lineCap='round';
  [-1,1].forEach(function(s){g.beginPath();g.moveTo(cx+s*8,by-13);
   g.quadraticCurveTo(cx+s*14,by-10,cx+s*15,by-3);g.stroke();});
  g.beginPath();g.moveTo(cx-9,by);g.bezierCurveTo(cx-8,by-11,cx-7.5,by-19,cx-7,by-21);
  g.lineTo(cx+7,by-21);g.bezierCurveTo(cx+7.5,by-19,cx+8,by-11,cx+9,by);g.closePath();
  const q=g.createLinearGradient(cx-9,0,cx+9,0);
  q.addColorStop(0,PAL.bark);q.addColorStop(.36,mixHex(PAL.bark3,'#ffffff',.16));q.addColorStop(1,PAL.bark);
  g.fillStyle=q;g.fill();g.strokeStyle=PAL.ink;g.lineWidth=1.8;g.stroke();
  g.fillStyle=PAL.cream3;ell(g,cx,by-21,7.6,2.8);g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=1.4;ell(g,cx,by-21,7.6,2.8);g.stroke();
  g.fillStyle=PAL.moss2;for(let i=0;i<5;i++)ell(g,cx-6+i*3,by-22.4,1.8,1.1);
  g.fillStyle=PAL.cream;ell(g,cx+.5,by-14,4.2,3.6);g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=1.3;ell(g,cx+.5,by-14,4.2,3.6);g.stroke();
  g.fillStyle=PAL.amber;ell(g,cx+1.2,by-14,2,2.4);g.fill();
  g.fillStyle=PAL.ink;ell(g,cx+1.4,by-14,1,1.4);g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=1.8;
  g.beginPath();g.moveTo(cx-3.4,by-18.4);g.lineTo(cx+.6,by-17);g.stroke();
  g.beginPath();g.moveTo(cx+4.6,by-18);g.lineTo(cx+1.8,by-16.9);g.stroke();
  g.fillStyle='#160f0a';g.beginPath();g.moveTo(cx-4,by-7);
  g.quadraticCurveTo(cx+.5,by-4.4,cx+5,by-7);g.quadraticCurveTo(cx+.5,by-6,cx-4,by-7);g.closePath();g.fill();
  ICONS.stump=o.c;
 }catch(e){note(e);}
})();
function glowCanvas(key,inner,mid,r){
 const q=Math.max(6,Math.min(220,Math.round(num(r,8)))),k=key+'|'+q;
 let c=GLOWC[k];
 if(!c){const s=q*2,o=mk(s,s),g=o.g;
  const rg=g.createRadialGradient(s/2,s/2,.5,s/2,s/2,s/2);
  rg.addColorStop(0,inner);rg.addColorStop(.42,mid);rg.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=rg;g.fillRect(0,0,s,s);c=o.c;GLOWC[k]=c;}
 return c;}
function pushGlow(key,inner,mid,x,y,r,a){
 if(!isFinite(x)||!isFinite(y)||!isFinite(r)||r<=0)return;
 const rr2=Math.min(220,r);
 GLOWS.push([glowCanvas(key,inner,mid,rr2),x,y,rr2,a===undefined?1:a]);}
function flushGlows(){
 if(!GLOWS.length)return;
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(let i=0;i<GLOWS.length;i++){const g=GLOWS[i];
  ctx.globalAlpha=g[4];ctx.drawImage(g[0],g[1]-g[3],g[2]-g[3],g[3]*2,g[3]*2);}
 ctx.restore();GLOWS.length=0;}
function blitGlow(key,inner,mid,x,y,r,a){pushGlow(key,inner,mid,x,y,r,a);flushGlows();}
function rayStrip(){
 if(RAY&&RAYH===VH)return RAY;
 const o=mk(300,VH),g=o.g;
 const rg=g.createLinearGradient(0,0,170,VH);
 rg.addColorStop(0,'rgba(255,214,160,.5)');rg.addColorStop(1,'rgba(255,214,160,0)');
 g.fillStyle=rg;g.beginPath();g.moveTo(0,0);g.lineTo(84,0);g.lineTo(236,VH);g.lineTo(112,VH);g.closePath();g.fill();
 RAY=o.c;RAYH=VH;return RAY;}
function vigCanvas(bi){
 const k=VW+'x'+VH+'|'+bi;
 if(VIG&&VIGK===k)return VIG;
 const o=mk(VW,VH),g=o.g;
 const fg=g.createLinearGradient(0,VH-110,0,VH);
 fg.addColorStop(0,'rgba(0,0,0,0)');fg.addColorStop(1,bi===0?'rgba(22,8,24,.5)':'rgba(52,24,40,.28)');
 g.fillStyle=fg;g.fillRect(0,VH-110,VW,110);
 const vg=g.createRadialGradient(VW/2,VH/2,Math.min(VW,VH)*.36,VW/2,VH/2,Math.max(VW,VH)*.70);
 vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,bi===0?'rgba(14,4,18,.66)':'rgba(44,16,34,.40)');
 g.fillStyle=vg;g.fillRect(0,0,VW,VH);
 VIG=o.c;VIGK=k;return VIG;}
function dangerCanvas(){
 const k=VW+'x'+VH;
 if(DANGER&&DANGERK===k)return DANGER;
 const o=mk(VW,VH),g=o.g;
 const rg=g.createRadialGradient(VW/2,VH/2,Math.min(VW,VH)*.28,VW/2,VH/2,Math.max(VW,VH)*.62);
 rg.addColorStop(0,'rgba(217,80,63,0)');rg.addColorStop(1,'rgba(217,80,63,.62)');
 g.fillStyle=rg;g.fillRect(0,0,VW,VH);
 DANGER=o.c;DANGERK=k;return DANGER;}
function oobPat(bi){
 if(OOBP[bi])return OOBP[bi];
 const p=BIOMES[bi],o=mk(160,160),g=o.g;
 g.fillStyle=vgrad(g,0,0,160,p.soil1,p.soil2);g.fillRect(0,0,160,160);
 for(let i=0;i<40;i++){const h=hash2(i,bi+3)%1000/1000,h2=hash2(i+77,bi+9)%1000/1000;
  g.fillStyle=i%3?p.soil3:p.soil2;g.globalAlpha=.25+h*.35;
  ell(g,h*160,h2*160,3+h*6,2+h2*4);g.fill();}
 g.globalAlpha=1;
 g.globalCompositeOperation='source-atop';g.globalAlpha=.6;
 g.fillStyle=noisePat('mottle',6,4,11,150,120,true);g.fillRect(0,0,160,160);
 g.globalAlpha=1;g.globalCompositeOperation='source-over';
 OOBP[bi]=ctx.createPattern(o.c,'repeat');return OOBP[bi];}
function renderRoomCanvas(r){
 const cols=Math.ceil(RW*TILE/CH),rows=Math.ceil(RH*TILE/CH);
 r.ccols=cols;r.crows=rows;r.chunks=new Array(cols*rows);
 if(!TERR.flag)TERR.flag=mk(1,1).c;
 r.canvas=TERR.flag;
 if(world)for(const k in world.cells){const c=world.cells[k];
  if(c!==r&&c.chunks){for(let i=0;i<c.chunks.length;i++){const ch2=c.chunks[i];
    if(ch2&&ch2.c){try{ch2.c.width=1;ch2.c.height=1;}catch(e){}}}
   c.chunks=null;c.canvas=null;}}
 TERR.dirty=true;}
function chunkVisible(r,i,cx,cy){
 const cc=i%r.ccols,cr=(i/r.ccols)|0,x=cc*CH,y=cr*CH;
 return !(x+CH<cx-CH||x>cx+VW+CH||y+CH<cy-CH||y>cy+VH+CH);}
function decorateChunk(g,r,p,tx0,tx1,ty0,ty1){
 const grid=r.grid,own=r.owner;
 for(let ty=Math.max(1,ty0-2);ty<=Math.min(RH-3,ty1+2);ty++)for(let tx=Math.max(1,tx0-1);tx<=Math.min(RW-2,tx1+1);tx++){
  if(grid[ty][tx]!=='#'||own[ty][tx]>=0)continue;
  const h=hash2(tx*17+r.seed%61,ty*5),px=tx*TILE+6+h%20;
  if(grid[ty-1][tx]==='.'&&h%3===0){const py=ty*TILE+3;
   for(let i=0;i<3;i++){const x=px+(i-1)*7,y=py-7-((h>>>(i+3))%11);
    g.strokeStyle=p.grass2;g.lineWidth=1.6;g.beginPath();g.moveTo(px,py);g.quadraticCurveTo(x,py-5,x,y);g.stroke();
    g.fillStyle=p.caps[(h+i)%3];ell(g,x,y,3.6,3);g.fill();
    g.fillStyle=PAL.cream;ell(g,x,y,1.3,1.2);g.fill();}}
  if(grid[ty+1][tx]==='.'&&grid[ty+2][tx]==='.'&&h%4===1){const py=(ty+1)*TILE-2,L=18+h%28;
   g.strokeStyle=p.soil3;g.lineWidth=2;g.beginPath();g.moveTo(px,py);g.quadraticCurveTo(px+9,py+L*.6,px,py+L);g.stroke();
   lushLeaves(g,px+2,py+L*.6,8,L*.45,p.leaves,h,9);}}}
function drawAmbient(cx,cy){
 if(!room||PERF.level>1)return;
 const bi=room.bi,p=BIOMES[bi],n=PERF.level>0?18:38,W=VW+40,H=VH+40;
 const vy=bi===2?0.7:(bi===0?-0.3:0.45),vx=bi===0?0:-0.35;
 ctx.save();
 for(let i=0;i<n;i++){const h=hash2(i,91),par=0.45+(i%4)*0.15;
  let x=(h%1700+tickN*vx-cx*par+Math.sin(tickN*.02+i)*28)%W,y=((h>>>9)%1100+tickN*vy*(1+(i%3)*.3)-cy*par)%H;
  if(x<0)x+=W;if(y<0)y+=H;x-=20;y-=20;
  if(bi>0){ctx.globalAlpha=.85;ctx.fillStyle=p.leaves[i%2];
   ctx.beginPath();ctx.ellipse(x,y,6,2.8,Math.sin(tickN*.04+i)*1.6,0,TAU);ctx.fill();}
  else{const a=.5+Math.sin(tickN*.05+i)*.35;ctx.fillStyle=p.pollen;
   ctx.globalAlpha=a*.25;ell(ctx,x,y,6,6);ctx.fill();ctx.globalAlpha=a;ell(ctx,x,y,1.8,1.8);ctx.fill();}}
 ctx.restore();}
function bakeChunk(r,i){
 const cc=i%r.ccols,cr=(i/r.ccols)|0,x0=cc*CH,y0=cr*CH;
 const w=Math.min(CH,RW*TILE-x0),h=Math.min(CH,RH*TILE-y0);
 if(w<=0||h<=0){r.chunks[i]={c:null,empty:true};return;}
 const bi=r.bi,p=BIOMES[bi],grid=r.grid,own=r.owner,atlas=getTiles(bi);
 const o=mk(w,h),g=o.g;
 try{
  g.translate(-x0,-y0);
  const at=function(tx,ty){return(tx<0||ty<0||tx>=RW||ty>=RH)?'#':grid[ty][tx];};
  const solid=function(tx,ty){return solidChar(at(tx,ty));};
  const put=function(idx,dx,dy){const c=cellRect(idx);g.drawImage(atlas,c.sx,c.sy,TS,TS,dx,dy,TILE,TILE);};
  const tx0=Math.max(0,Math.floor(x0/TILE)),tx1=Math.min(RW-1,Math.ceil((x0+w)/TILE));
  const ty0=Math.max(0,Math.floor(y0/TILE)),ty1=Math.min(RH-1,Math.ceil((y0+h)/TILE));
  for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){
   if(grid[ty][tx]!=='#'||own[ty][tx]>=0)continue;
   let m=0;if(!solid(tx,ty-1))m|=1;if(!solid(tx+1,ty))m|=2;if(!solid(tx,ty+1))m|=4;if(!solid(tx-1,ty))m|=8;
   put(m*2+(hash2(tx+r.seed%97,ty)%2),tx*TILE,ty*TILE);}
  g.globalCompositeOperation='destination-out';
  const RC=13;
  for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){
   if(grid[ty][tx]!=='#'||own[ty][tx]>=0)continue;
   const px=tx*TILE,py=ty*TILE;
   const U=solid(tx,ty-1),D=solid(tx,ty+1),L=solid(tx-1,ty),Rt=solid(tx+1,ty);
   if(!U&&!L){g.beginPath();g.moveTo(px,py);g.lineTo(px+RC,py);g.arc(px+RC,py+RC,RC,-Math.PI/2,Math.PI,true);g.closePath();g.fill();}
   if(!U&&!Rt){g.beginPath();g.moveTo(px+TILE,py);g.lineTo(px+TILE,py+RC);g.arc(px+TILE-RC,py+RC,RC,0,-Math.PI/2,true);g.closePath();g.fill();}
   if(!D&&!L){g.beginPath();g.moveTo(px,py+TILE);g.lineTo(px,py+TILE-RC);g.arc(px+RC,py+TILE-RC,RC,Math.PI,Math.PI/2,true);g.closePath();g.fill();}
   if(!D&&!Rt){g.beginPath();g.moveTo(px+TILE,py+TILE);g.lineTo(px+TILE-RC,py+TILE);g.arc(px+TILE-RC,py+TILE-RC,RC,Math.PI/2,0,true);g.closePath();g.fill();}}
  g.globalCompositeOperation='source-over';
  const feats=r.feats||[];
  for(let n=0;n<feats.length;n++){const f=feats[n];
   let fx0,fy0,fx1,fy1;
   if(f.k==='boulder'){fx0=f.cx-f.rx-16;fx1=f.cx+f.rx+16;fy0=f.cy-f.ry-16;fy1=f.cy+f.ry+20;}
   else if(f.k==='log'){const dx=Math.abs(Math.cos(f.a)*f.L/2)+f.r+16,dy=Math.abs(Math.sin(f.a)*f.L/2)+f.r+20;
    fx0=f.cx-dx;fx1=f.cx+dx;fy0=f.cy-dy;fy1=f.cy+dy;}
   else if(f.k==='trunk'){fx0=f.cx-f.w*2.6;fx1=f.cx+f.w*2.6;fy0=f.y2-f.h-60;fy1=f.y2+12;}
   else if(f.k==='mushroom'){fx0=f.cx-f.rx-20;fx1=f.cx+f.rx+20;fy0=f.capY-f.ry*2-20;fy1=f.base+12;}
   else if(f.k==='arch'){fx0=f.x1-20;fx1=f.x2+20;fy0=f.top-f.h*.4-20;fy1=f.base+12;}
   else if(f.k==='shelf'){fx0=f.x1-16;fx1=f.x2+16;fy0=f.y-20;fy1=f.y+f.th+24;}
   else if(f.k==='stalag'){fx0=f.cx-f.rx-12;fx1=f.cx+f.rx+12;fy0=f.base-f.h-14;fy1=f.base+8;}
   else if(f.k==='fern'){fx0=f.cx-f.L-8;fx1=f.cx+f.L+8;fy0=f.base-f.L-8;fy1=f.base+8;}
   else{fx0=f.x1-8;fx1=f.x2+8;fy0=f.y-40;fy1=f.y+f.h+8;}
   if(fx1<x0||fx0>x0+w||fy1<y0||fy0>y0+h)continue;
   try{paintFeature(g,f,p);}catch(e){note(e);}}
  for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){
   if(grid[ty][tx]!=='#'||own[ty][tx]>=0)continue;
   const px=tx*TILE,py=ty*TILE;
   const U=solid(tx,ty-1),D=solid(tx,ty+1),L=solid(tx-1,ty),Rt=solid(tx+1,ty);
   if(!U){try{grassRun(g,px,py,TILE,p,tx*31+ty,!L,!Rt);}catch(e){note(e);}}
   if(!L){g.fillStyle=PAL.ink;g.fillRect(px,py+(U?0:8),2.6,TILE-(U?0:8));
    g.fillStyle=rgba(p.grass1,.5);for(let y=py+10;y<py+TILE;y+=11)g.fillRect(px+2,y,3,6);}
   if(!Rt){g.fillStyle=PAL.ink;g.fillRect(px+TILE-2.6,py+(U?0:8),2.6,TILE-(U?0:8));
    g.fillStyle=rgba(p.grass1,.5);for(let y=py+14;y<py+TILE;y+=11)g.fillRect(px+TILE-5,y,3,6);}
   if(!D){g.fillStyle=PAL.ink;g.fillRect(px,py+TILE-2.6,TILE,2.6);
    g.strokeStyle=p.soil3;g.lineWidth=2;
    for(let n=0;n<3;n++){const x=px+6+n*10,l=5+hash2(tx+n,ty)%12;
     g.beginPath();g.moveTo(x,py+TILE-2);g.quadraticCurveTo(x+3,py+TILE+l*.6,x-1,py+TILE+l);g.stroke();}}}
  for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){
   const t=grid[ty][tx];if(own[ty][tx]>=0)continue;
   const px=tx*TILE,py=ty*TILE,hh=hash2(tx+r.seed%89,ty+r.seed%53);
   if(t==='=')put(TIDX.plat+(hh%3),px,py);
   else if(t==='^')put(TIDX.spike+(hh%2),px,py);
   else if(t==='~')put(TIDX.vine+(hh%2),px,py);
   else if(t==='U')put(TIDX.up,px,py);}
  for(let ty=Math.max(2,ty0);ty<=Math.min(RH-3,ty1);ty++)for(let tx=Math.max(2,tx0);tx<=Math.min(RW-3,tx1);tx++){
   if(grid[ty][tx]!=='#'||own[ty][tx]>=0)continue;
   if(solid(tx,ty-1)||grid[ty-1][tx]!=='.')continue;
   const hh=hash2(tx*7+r.seed%41,ty);
   if(hh%9===0)put(TIDX.deco+(hh%6),tx*TILE,(ty-1)*TILE);}
  decorateChunk(g,r,p,tx0,tx1,ty0,ty1);
 }catch(e){note(e);}
 try{
  g.setTransform(1,0,0,1,0,0);
  g.globalCompositeOperation='source-atop';g.globalAlpha=.34;
  g.fillStyle=noisePat('broad',3,3,53,110,90,false);g.fillRect(0,0,w,h);
 }catch(e){note(e);}
 g.globalAlpha=1;g.globalCompositeOperation='source-over';
 r.chunks[i]={c:o.c,x:x0,y:y0,w:w,h:h};}
function pumpBakes(r,budget){
 if(!r||!r.chunks)return;
 const cx=camIX(),cy=camIY();
 const fresh=!r.chunks.some(Boolean);
 const bake=function(i){try{bakeChunk(r,i);}catch(e){note(e);r.chunks[i]={c:null,empty:true};}};
 /* при входе готовится всё рядом с экраном, на ходу не больше одного куска за кадр */
 for(let i=0;i<r.chunks.length;i++){
  if(r.chunks[i]||!chunkVisible(r,i,cx,cy))continue;
  bake(i);
  if(!fresh)break;}}
function drawTerrain(r,cx,cy,k,ox,oy){
 const cols=r.ccols,rows=r.crows;
 const c0=Math.max(0,Math.floor(cx/CH)),c1=Math.min(cols-1,Math.floor((cx+VW)/CH));
 const r0=Math.max(0,Math.floor(cy/CH)),r1=Math.min(rows-1,Math.floor((cy+VH)/CH));
 const grid=r.grid,p=BIOMES[r.bi];
 for(let cr=r0;cr<=r1;cr++)for(let cc=c0;cc<=c1;cc++){
  const i=cr*cols+cc,ch2=r.chunks[i],wx=cc*CH,wy=cr*CH;
  if(ch2&&ch2.c){
   const dx=Math.round(wx*k+ox),dy=Math.round(wy*k+oy);
   const dx2=Math.round((wx+ch2.w)*k+ox),dy2=Math.round((wy+ch2.h)*k+oy);
   ctx.drawImage(ch2.c,0,0,ch2.w,ch2.h,dx,dy,dx2-dx,dy2-dy);
  }else{
   const t0=Math.max(0,Math.floor(wx/TILE)),t1=Math.min(RW-1,Math.ceil((wx+CH)/TILE));
   const u0=Math.max(0,Math.floor(wy/TILE)),u1=Math.min(RH-1,Math.ceil((wy+CH)/TILE));
   const s=Math.max(1,Math.round(TILE*k));
   for(let ty=u0;ty<=u1;ty++)for(let tx=t0;tx<=t1;tx++){
    const t=grid[ty][tx];if(t==='.')continue;
    const px=Math.round(tx*TILE*k+ox),py=Math.round(ty*TILE*k+oy);
    if(t==='#'){ctx.fillStyle=p.soil1;ctx.fillRect(px,py,s,s);
     if(!solidChar(grid[ty-1]?grid[ty-1][tx]:'#')){ctx.fillStyle=p.grass2;ctx.fillRect(px,py,s,Math.max(1,Math.round(6*k)));}}
    else if(t==='='){ctx.fillStyle=PAL.bark2;ctx.fillRect(px,py+Math.round(4*k),s,Math.max(1,Math.round(9*k)));}
    else if(t==='~'){ctx.fillStyle=p.grass2;ctx.fillRect(px+Math.round(13*k),py,Math.max(1,Math.round(6*k)),s);}
    else if(t==='^'){ctx.fillStyle=PAL.cream;ctx.fillRect(px+Math.round(4*k),py+Math.round(10*k),s-Math.round(8*k),Math.round(14*k));}
    else if(t==='B'){ctx.fillStyle=PAL.cream;ctx.fillRect(px+2,py+Math.round(8*k),s-4,Math.round(14*k));}}}}}
function drawStrip(img,par,W,H,cx,cy){
 if(!img)return;
 const t=clamp(cy/Math.max(1,RH*TILE-VH),0,1),oy=-(H-VH)*(1-(1-t)*par);
 let x=-((cx*par)%W);if(x>0)x-=W;
 for(;x<VW;x+=W)ctx.drawImage(img,Math.round(x),Math.round(oy),W,H);}
function drawBG(){const bi=room?room.bi:1,p=BIOMES[bi],B=getBG(bi),cx=camIX(),cy=camIY();
 drawStrip(B.deep,.16,B.W,B.H,cx,cy);
 drawStrip(B.near,.40,B.W,B.H,cx,cy);
 if(p.ray>0&&PERF.level<2){const n=PERF.level>0?2:3,strip=rayStrip();
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=p.ray;
  for(let i=0;i<n;i++){const bx=((tickN*.18+i*(VW/n))%(VW+520))-260;
   ctx.drawImage(strip,Math.round(bx),0);}
  ctx.restore();}}
function drawOOB(cx,cy){if(!room)return;
 const rw=RW*TILE,rh=RH*TILE;
 if(cx>=0&&cy>=0&&cx+VW<=rw&&cy+VH<=rh)return;
 const bi=room.bi,p=BIOMES[bi],M=760;
 const vx0=cx-8,vy0=cy-8,vx1=cx+VW+8,vy1=cy+VH+8;
 const bands=[[-M,-M,M,rh+2*M,'L'],[rw,-M,M,rh+2*M,'R'],[-M,-M,rw+2*M,M,'T'],[-M,rh,rw+2*M,M,'B']];
 const pat=oobPat(bi);
 for(let i=0;i<bands.length;i++){const b=bands[i],x=b[0],y=b[1],w=b[2],h=b[3],side=b[4];
  if(x+w<vx0||x>vx1||y+h<vy0||y>vy1)continue;
  const dx=Math.max(x,vx0),dy=Math.max(y,vy0);
  const dw=Math.min(x+w,vx1)-dx,dh=Math.min(y+h,vy1)-dy;
  if(dw<=0||dh<=0)continue;
  ctx.fillStyle=pat;ctx.fillRect(dx,dy,dw,dh);
  let g;
  if(side==='L'||side==='R')g=ctx.createLinearGradient(x,0,x+w,0);
  else g=ctx.createLinearGradient(0,y,0,y+h);
  if(side==='L'||side==='T'){g.addColorStop(0,'rgba(10,17,13,.78)');g.addColorStop(1,'rgba(10,17,13,0)');}
  else{g.addColorStop(0,'rgba(10,17,13,0)');g.addColorStop(1,'rgba(10,17,13,.78)');}
  ctx.fillStyle=g;ctx.fillRect(dx,dy,dw,dh);
  ctx.fillStyle=PAL.ink;
  if(side==='L')ctx.fillRect(x+w-2.5,dy,2.5,dh);
  else if(side==='R')ctx.fillRect(x,dy,2.5,dh);
  else if(side==='T')ctx.fillRect(dx,y+h-2.5,dw,2.5);
  else ctx.fillRect(dx,y,dw,2.5);}}
function drawLockBars(){
 if(!room||!room.locked)return;
 const rects=[];
 if(room.exits.left)rects.push([0,11*TILE,TILE,4*TILE]);
 if(room.exits.right)rects.push([(RW-1)*TILE,11*TILE,TILE,4*TILE]);
 if(room.exits.up)rects.push([18*TILE,0,4*TILE,TILE]);
 if(room.exits.down)rects.push([18*TILE,(RH-1)*TILE,4*TILE,TILE]);
 if(!rects.length)return;
 ctx.save();
 ctx.globalAlpha=.5+Math.sin(tickN*.12)*.16;
 for(let i=0;i<rects.length;i++){const b=rects[i];
  ctx.fillStyle='rgba(217,80,63,.22)';ctx.fillRect(b[0],b[1],b[2],b[3]);
  ctx.strokeStyle=PAL.danger;ctx.lineWidth=3;ctx.lineCap='round';
  const step=TILE;
  for(let y=b[1];y<b[1]+b[3];y+=step){
   for(let x=b[0];x<b[0]+b[2];x+=step){
    ctx.beginPath();ctx.moveTo(x+5,y+5);ctx.lineTo(x+step-5,y+step-5);ctx.stroke();
    ctx.beginPath();ctx.moveTo(x+step-5,y+5);ctx.lineTo(x+5,y+step-5);ctx.stroke();}}
  ctx.strokeStyle=PAL.cream;ctx.lineWidth=2;
  ctx.strokeRect(b[0]+2,b[1]+2,b[2]-4,b[3]-4);}
 ctx.restore();}
function drawForeTufts(){
 if(!room||!room.surf||!room.grid)return;
 const p=BIOMES[room.bi],grid=room.grid,surf=room.surf;
 const cx=camIX(),cy=camIY();
 const t0=Math.max(1,Math.floor(cx/TILE)-1);
 const t1=Math.min(RW-2,Math.ceil((cx+VW)/TILE)+1);
 if(t1<t0)return;
 const blocked={};
 for(let i=0;i<room.npcs.length;i++){
  const tx=Math.floor(room.npcs[i].x/TILE);
  blocked[tx-1]=1;blocked[tx]=1;blocked[tx+1]=1;}
 for(let i=0;i<room.props.length;i++){
  const o=room.props[i];
  if(o.t==='cache')continue;
  const tx=Math.floor(o.x/TILE);
  blocked[tx-1]=1;blocked[tx]=1;blocked[tx+1]=1;}
 if(boss){const tx=Math.floor((boss.x+boss.w/2)/TILE);
  for(let d=-2;d<=2;d++)blocked[tx+d]=1;}
 ctx.save();ctx.lineCap='round';
 for(let tx=t0;tx<=t1;tx++){
  if(blocked[tx])continue;
  const h=hash2(tx*13+(room.seed%77),7);
  if(h%3!==0)continue;
  const sy=surf[tx];
  if(sy<2||sy>=RH)continue;
  if(grid[sy][tx]!=='#')continue;
  if(grid[sy-1][tx]!=='.')continue;
  const by=sy*TILE+3;
  if(by<cy-40||by>cy+VH+50)continue;
  const bx=tx*TILE+16+((h>>4)%13)-6;
  const n=3+((h>>6)%3),L=16+((h>>8)%13);
  const phase=tickN*.021+tx*.73;
  ctx.globalAlpha=.86;
  for(let i=0;i<n;i++){
   const a=-Math.PI/2+(i-(n-1)/2)*.44+(((h>>10)%7)-3)*.035;
   const ang=a+Math.sin(phase+i*.6)*.075;
   const ex=bx+Math.cos(ang)*L,ey=by+Math.sin(ang)*L;
   ctx.strokeStyle=p.fore;ctx.lineWidth=3.6;
   ctx.beginPath();ctx.moveTo(bx,by);
   ctx.quadraticCurveTo(bx+Math.cos(ang)*L*.45,by+Math.sin(ang)*L*.62,ex,ey);ctx.stroke();
   ctx.globalAlpha=.26;ctx.strokeStyle=p.grass3;ctx.lineWidth=1.1;
   ctx.beginPath();ctx.moveTo(bx+Math.cos(ang)*L*.55,by+Math.sin(ang)*L*.6);
   ctx.lineTo(ex,ey);ctx.stroke();
   ctx.globalAlpha=.86;}
  if(h%7===0){
   const mx=bx+(((h>>12)%9)-4),my=by-L*.55;
   ctx.globalAlpha=.9;
   ctx.fillStyle=PAL.cream2;ctx.fillRect(mx-1.3,my,2.6,L*.55);
   ctx.fillStyle=p.accent;ell(ctx,mx,my,4.6,3.1);ctx.fill();
   ctx.strokeStyle=PAL.ink;ctx.lineWidth=1.1;ell(ctx,mx,my,4.6,3.1);ctx.stroke();}}
 ctx.globalAlpha=1;ctx.restore();}
function drawFG(){
 const bi=room?room.bi:1;
 if(!FOREFREE[bi]){FOREFREE[bi]=true;
  try{const B=getBG(bi);if(B&&B.fore)B.fore=null;}catch(e){}}
 ctx.drawImage(vigCanvas(bi),0,0,VW,VH);}
function drawShadows(list){
 if(!list.length)return;
 ctx.save();ctx.globalAlpha=.3;ctx.fillStyle='#000';ctx.beginPath();
 for(let i=0;i<list.length;i++){const s=list[i];
  if(!isFinite(s[0])||!isFinite(s[1])||!isFinite(s[2]))continue;
  ctx.moveTo(s[0]+s[2],s[1]);ctx.ellipse(s[0],s[1],Math.max(.5,s[2]),Math.max(.2,s[2]*.28),0,0,TAU);}
 ctx.fill();ctx.restore();}
function posed(fx,fy,sx,sy,rot,fn){
 ctx.save();ctx.translate(fx,fy);ctx.rotate(rot);ctx.scale(sx,sy);ctx.translate(-fx,-fy);fn();ctx.restore();}
function heroPose(p){
 let sx=1,sy=1;const vx=num(p.vx,0),vy=num(p.vy,0);
 if(p.dashT>0){sx=1.18;sy=0.86;}
 else if(p.landT>0){const k=Math.min(1,p.landT/8);sx=1+0.18*k;sy=1-0.16*k;}
 else if(!p.ground&&!p.climb){sy=1+Math.min(0.14,Math.abs(vy)*0.012);sx=1/sy;}
 else if(Math.abs(vx)<0.3){sy=1+Math.sin(tickN*0.06)*0.018;}
 return[sx,sy,p.climb?0:clamp(vx*0.022,-0.11,0.11)];}
function foePose(f){
 if(f.ph===undefined)f.ph=Math.random()*TAU;
 const vx=num(f.vx,0),vy=num(f.vy,0),av=Math.abs(vy);
 if(av>3)f.fall=true;
 else if(f.fall&&av<0.5){f.fall=false;f.landAt=tickN;}
 let sx=1,sy=1+Math.sin(tickN*0.08+f.ph)*0.035;
 const land=tickN-num(f.landAt,-99);
 if(av>1){sy=1+Math.min(0.2,av*0.022);sx=1/sy;}
 else if(Math.abs(vx)>0.2){const st=Math.sin(tickN*Math.min(0.5,0.16+Math.abs(vx)*0.1)+f.ph);
  sy=1+st*0.08;sx=1-st*0.06;}
 if(land>=0&&land<12){const k=1-land/12;sx=1+0.22*k;sy=1-0.2*k;}
 if(f.flash>0){sx*=1.12;sy*=0.88;}
 if(f.tele>0){sx*=1.14;sy*=0.82;return[sx,sy,Math.sin(tickN*1.3)*0.12];}
 return[sx,sy,clamp(vx*0.04,-0.16,0.16)];}
function drawTitle(){
 const W=VW,H=VH,t=tickN,g=ctx,sky=g.createLinearGradient(0,0,0,H);
 sky.addColorStop(0,'#2b1b4e');sky.addColorStop(0.45,'#9a4a7a');sky.addColorStop(0.75,'#f07a5a');sky.addColorStop(1,'#ffd07a');
 g.fillStyle=sky;g.fillRect(0,0,W,H);
 const sun=g.createRadialGradient(W*.66,H*.6,0,W*.66,H*.6,H*.6);
 sun.addColorStop(0,'#fff6c8');sun.addColorStop(0.16,'#ffd98a');sun.addColorStop(0.18,'rgba(255,190,110,.55)');sun.addColorStop(1,'rgba(255,150,110,0)');
 g.fillStyle=sun;g.fillRect(0,0,W,H);
 const hill=function(y,a,col,ph){g.fillStyle=col;g.beginPath();g.moveTo(0,H);
  for(let x=0;x<=W+20;x+=20)g.lineTo(x,H*y+Math.sin(x*.009+ph)*a+Math.sin(x*.023+ph*2)*a*.4);g.lineTo(W,H);g.fill();};
 hill(.68,26,'#a8577a',1);
 lushShroom(g,W*.52,H*.84,H*.32,H*.07,'#8a4a80','#b8607a',.35,false);
 lushShroom(g,W*.9,H*.86,H*.5,H*.12,'#c2567a','#a8577a',.3,false);
 hill(.76,22,'#6e3562',3);
 lushShroom(g,W*.08,H*.98,H*.66,H*.24,'#e0763c','#6e3562',.12,true);
 lushShroom(g,W*.3,H*.9,H*.26,H*.09,'#e8b04a','#6e3562',.1,true);
 hill(.86,16,'#3d1c40',5);
 const hx=W*.74,hy=H*.9;
 g.fillStyle='#24102a';ell(g,hx,hy+H*.16,H*.42,H*.17);g.fill();
 g.save();g.translate(hx,hy);g.scale(-4,4);g.translate(-HFX,-HFY);
 heroDraw(g,{p:'idle',ph:Math.floor(t/9)%8,N:8,wind:{x:0.35,y:0,t:t*0.07}});g.restore();
 lushLeaves(g,W*.02,0,150,70,['#c2643a','#e39a45','#7a2f4a'],7,110);
 lushLeaves(g,W*.98,0,170,80,['#c2643a','#e39a45','#7a2f4a'],19,120);
 for(let i=0;i<30;i++){const h=hash2(i,57),x=(h%1600+t*.3+Math.sin(t*.02+i)*20)%(W+20)-10,y=((h>>>9)%900+t*(i%2?0.35:-0.2)+90000)%H;
  g.globalAlpha=.5+Math.sin(t*.05+i)*.4;g.fillStyle=i%2?'#ffb45e':'#fff0b0';ell(g,x,y,i%2?5:2,2);g.fill();}
 g.globalAlpha=1;}
/* пружина плаща: догоняет скорость героя и качается при остановке */
function heroWind(p){
 const c=p.cl||(p.cl={x:0,y:0,vx:0,vy:0,t:0,last:tickN});
 const n=Math.min(4,Math.max(0,tickN-c.last));c.last=tickN;
 const tx=p.dashT>0?1.3:clamp(num(p.vx,0)*p.face/4.5,-0.3,1),ty=(p.ground||p.climb)?0:clamp(num(p.vy,0)/8,-0.7,1);
 for(let i=0;i<n;i++){c.vx=(c.vx+(tx-c.x)*0.1)*0.8;c.x+=c.vx;c.vy=(c.vy+(ty-c.y)*0.1)*0.8;c.y+=c.vy;c.t+=0.07+Math.abs(c.x)*0.26;}
 return{x:clamp(c.x,-0.3,1.35),y:clamp(c.y,-0.8,1.1),t:c.t};}
function drawHeroSprite(p,ghost){
 if(!HERO)return;
 const px=ix(p),py=iy(p),w=44,h=58,x=px+p.w/2-w/2,y=py+p.h-h+2;
 if(!ghost&&p.inv>0&&p.hurtT<=0&&Math.floor(tickN/3)%2===0)return;
 const q=ghost?[1,1,0]:heroPose(p);
 posed(px+p.w/2,py+p.h,q[0],q[1],q[2],function(){
  if(ghost){blit(HERO,'dash0',x,y,w,h,p.face<0,0.32);return;}
  const nm=heroFrameName(p),d=HERO_LIST.find(function(z){return z.n===nm;})||HERO_LIST[0];
  ctx.save();ctx.translate(x+w/2,y+h);if(p.face<0)ctx.scale(-1,1);
  ctx.scale(w/HERO.fw,h/HERO.fh);ctx.translate(-HERO.fw/2,-HERO.fh);
  heroDraw(ctx,{p:d.p,ph:d.ph,N:d.N,wind:heroWind(p)});ctx.restore();});}
function drawChainBadge(){
 if(!run||!player)return;
 const n=run.chain;
 if(!isFinite(n)||n<2)return;
 const px=ix(player)+player.w/2,py=iy(player)-26;
 const pulse=1+Math.sin(tickN*.3)*.06;
 pushGlow('chain','rgba(245,196,85,.5)','rgba(245,196,85,.18)',px,py,20+n*1.4,.8);
 ctx.save();ctx.translate(px,py);ctx.scale(pulse,pulse);
 const label='×'+n;
 ctx.font='700 17px Comfortaa, Nunito, sans-serif';
 const w=ctx.measureText(label).width+18;
 ctx.fillStyle='rgba(9,20,17,.82)';rr(ctx,-w/2,-11,w,22,11);ctx.fill();
 ctx.strokeStyle=n>=8?PAL.gold:(n>=5?PAL.amber:PAL.leaf);ctx.lineWidth=2;
 rr(ctx,-w/2,-11,w,22,11);ctx.stroke();
 ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillStyle=n>=8?PAL.gold:PAL.cream;ctx.fillText(label,0,1);
 ctx.restore();ctx.textBaseline='alphabetic';}
function drawComboPips(p){
 if(!isFinite(p.comboT))return;
 if(p.comboT<=0&&p.atkT<=0)return;
 const px=ix(p)+p.w/2,py=iy(p)+p.h+9;
 const fade=p.atkT>0?1:clamp(p.comboT/28,0,1);
 ctx.save();ctx.globalAlpha=.35+fade*.55;
 for(let i=0;i<3;i++){
  const x=px-9+i*9,on=i<=(p.combo|0);
  ctx.fillStyle=on?(p.combo===2?PAL.gold:PAL.leaf):'rgba(247,242,226,.22)';
  ctx.beginPath();ctx.arc(x,py,on?3.1:2.1,0,TAU);ctx.fill();}
 ctx.restore();}
function drawSlash(p){
 if(p.atkT<=0)return;
 const total=p.atkTotal||9;
 const prog=clamp(1-p.atkT/total,0,1);
 const R=atkReach(p),fin=p.atkStage===2;
 const cx=ix(p)+p.w/2,cy=iy(p)+p.h/2;
 let base,outer,inner,spread,sweep;
 if(p.atkDir===0){base=p.face>0?0:Math.PI;outer=R+p.w/2;inner=outer*.40;spread=2.05;
  sweep=(p.face>0?1:-1)*(p.atkStage===1?-1:1);}
 else{base=p.atkDir===1?-Math.PI/2:Math.PI/2;outer=R+p.h/2;inner=outer*.42;spread=1.2;
  sweep=(p.atkDir===1?1:-1)*(p.atkStage===1?-1:1);}
 const a0=base-sweep*spread/2,a1=base+sweep*spread/2;
 const t=clamp(prog*1.18,0,1);
 const head=a0+(a1-a0)*t,tail=a0+(a1-a0)*Math.max(0,t-.62);
 const lo=Math.min(tail,head),hi=Math.max(tail,head);
 if(hi-lo<.02)return;
 const fade=1-prog*.5;
 ctx.save();ctx.globalCompositeOperation='lighter';
 const rg=ctx.createRadialGradient(cx,cy,inner,cx,cy,outer);
 rg.addColorStop(0,'rgba(200,255,226,0)');
 rg.addColorStop(.55,fin?'rgba(245,196,85,'+(.20*fade)+')':'rgba(121,242,180,'+(.16*fade)+')');
 rg.addColorStop(.88,fin?'rgba(255,236,180,'+(.62*fade)+')':'rgba(200,255,226,'+(.52*fade)+')');
 rg.addColorStop(1,'rgba(255,255,255,'+(.10*fade)+')');
 ctx.fillStyle=rg;
 ctx.beginPath();ctx.arc(cx,cy,outer,lo,hi,false);ctx.arc(cx,cy,inner,hi,lo,true);ctx.closePath();ctx.fill();
 ctx.strokeStyle=fin?'rgba(255,232,170,'+(.92*fade)+')':'rgba(226,255,240,'+(.85*fade)+')';
 ctx.lineWidth=fin?5:3.4;ctx.lineCap='round';
 ctx.beginPath();ctx.arc(cx,cy,outer-2,lo,hi,false);ctx.stroke();
 ctx.strokeStyle='rgba(255,255,255,'+(.75*fade)+')';ctx.lineWidth=2;
 ctx.beginPath();ctx.arc(cx,cy,outer-2,Math.max(lo,hi-.34),hi,false);ctx.stroke();
 const hx=cx+Math.cos(head)*outer*.82,hy=cy+Math.sin(head)*outer*.82;
 pushGlow(fin?'slashF':'slash','rgba(255,246,214,'+(.55*fade)+')',
  fin?'rgba(245,196,85,.24)':'rgba(121,242,180,.22)',hx,hy,fin?30:22,fade);
 ctx.strokeStyle='rgba(200,255,226,'+(.4*fade)+')';ctx.lineWidth=1.6;
 for(let i=0;i<3;i++){const a=head-sweep*(.10+i*.13),r0=inner+8+i*5,r1=outer-4-i*3;
  ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0);
  ctx.lineTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1);ctx.stroke();}
 ctx.restore();}
/* ---- телеграфы: видно, куда и когда пойдёт тварь ---- */
function arrowHead(x,y,a,s,col){
 ctx.fillStyle=col;ctx.beginPath();
 ctx.moveTo(x+Math.cos(a)*s,y+Math.sin(a)*s);
 ctx.lineTo(x+Math.cos(a+2.5)*s,y+Math.sin(a+2.5)*s);
 ctx.lineTo(x+Math.cos(a-2.5)*s,y+Math.sin(a-2.5)*s);
 ctx.closePath();ctx.fill();}
function drawTelegraphs(){
 if(!room||!player)return;
 const cx=camIX(),cy=camIY();
 const pcx=ix(player)+player.w/2,pcy=iy(player)+player.h/2;
 ctx.save();ctx.lineCap='round';
 for(let i=0;i<foes.length;i++){
  const f=foes[i];if(f.dead)continue;
  const fx=ix(f)+f.w/2,fy=iy(f)+f.h/2;
  if(fx<cx-160||fx>cx+VW+160||fy<cy-160||fy>cy+VH+160)continue;
  const puls=.45+Math.abs(Math.sin(tickN*.14))*.4;
  if(f.type==='hopper'&&f.ground&&f.tt>38){
   const k=clamp((f.tt-38)/18,0,1);
   let sx=fx,sy=iy(f)+f.h,vx=f.face*3.0,vy=-9.4;
   ctx.strokeStyle='rgba(245,196,85,'+(.30+k*.45)+')';ctx.lineWidth=2.4;
   ctx.setLineDash([5,7]);ctx.beginPath();ctx.moveTo(sx,sy);
   for(let s=0;s<30;s++){vy+=GRAV;sx+=vx;sy+=vy;ctx.lineTo(sx,sy);
    if(sy>iy(f)+f.h+6&&s>6)break;}
   ctx.stroke();ctx.setLineDash([]);
   ctx.strokeStyle='rgba(245,196,85,'+(.4+k*.5)+')';ctx.lineWidth=2.6;
   ctx.beginPath();ctx.ellipse(sx,sy,16,5,0,0,TAU);ctx.stroke();
   arrowHead(sx,sy-12,Math.PI/2,7,'rgba(245,196,85,'+(.5+k*.4)+')');}
  else if(f.type==='brute'&&f.st===1){
   const k=1-clamp(f.tt/48,0,1);
   const x0=fx,y0=iy(f)+f.h*.55,len=250;
   ctx.fillStyle='rgba(217,80,63,'+(.10+k*.16)+')';
   ctx.fillRect(f.face>0?x0:x0-len,y0-f.h*.42,len,f.h*.84);
   ctx.strokeStyle='rgba(217,80,63,'+(.45+k*.45)+')';ctx.lineWidth=2.6;
   ctx.strokeRect(f.face>0?x0:x0-len,y0-f.h*.42,len,f.h*.84);
   for(let a=0;a<3;a++){
    const t=((tickN*.02+a/3)%1);
    arrowHead(x0+f.face*(30+t*(len-40)),y0,f.face>0?0:Math.PI,9,
     'rgba(255,220,190,'+(.35+k*.45)*(1-t*.5)+')');}}
  else if(f.type==='brute'&&f.st===2){
   ctx.strokeStyle='rgba(255,220,190,.4)';ctx.lineWidth=2;
   for(let a=1;a<=3;a++){ctx.beginPath();
    ctx.moveTo(fx-f.face*a*16,fy-10+a*6);ctx.lineTo(fx-f.face*(a*16+22),fy-10+a*6);ctx.stroke();}}
  else if(f.type==='spitter'&&f.st>0){
   const k=1-clamp(f.st/34,0,1);
   const a=Math.atan2(pcy-fy,pcx-fx);
   ctx.strokeStyle='rgba(121,242,180,'+(.25+k*.5)+')';ctx.lineWidth=2;
   ctx.setLineDash([4,8]);ctx.beginPath();ctx.moveTo(fx,fy);
   ctx.lineTo(fx+Math.cos(a)*220,fy+Math.sin(a)*220);ctx.stroke();ctx.setLineDash([]);
   arrowHead(fx+Math.cos(a)*220,fy+Math.sin(a)*220,a,8,'rgba(121,242,180,'+(.35+k*.5)+')');}
  else if(f.type==='crawler'&&f.agro>.5){
   for(let a=0;a<2;a++){
    const t=((tickN*.03+a/2)%1);
    arrowHead(fx+f.face*(f.w*.5+10+t*30),iy(f)+f.h*.6,f.face>0?0:Math.PI,6,
     'rgba(182,224,140,'+(.3*(1-t))+')');}}
  else if(f.type==='flyer'&&f.st===1){
   const a=Math.atan2(f.vy,f.vx);
   ctx.strokeStyle='rgba(217,80,63,.5)';ctx.lineWidth=2.4;
   ctx.setLineDash([6,6]);ctx.beginPath();ctx.moveTo(fx,fy);
   ctx.lineTo(fx+Math.cos(a)*130,fy+Math.sin(a)*130);ctx.stroke();ctx.setLineDash([]);
   arrowHead(fx+Math.cos(a)*130,fy+Math.sin(a)*130,a,8,'rgba(217,80,63,.6)');}
  else if(f.variant==='weaver'&&f.st===0&&f.tt>86){
   const a=Math.atan2(pcy-fy,pcx-fx);
   ctx.strokeStyle='rgba(232,223,198,'+(.2+puls*.35)+')';ctx.lineWidth=2;
   ctx.setLineDash([3,9]);ctx.beginPath();ctx.moveTo(fx,fy);
   ctx.lineTo(fx+Math.cos(a)*200,fy+Math.sin(a)*200);ctx.stroke();ctx.setLineDash([]);}
  else if(f.variant==='mine'&&f.st>12){
   const k=clamp(f.st/34,0,1);
   ctx.strokeStyle='rgba(232,150,60,'+(.3+k*.6)+')';ctx.lineWidth=2.6;
   ctx.beginPath();ctx.arc(fx,fy,112*k,0,TAU);ctx.stroke();
   ctx.fillStyle='rgba(232,150,60,'+(.05+k*.10)+')';
   ctx.beginPath();ctx.arc(fx,fy,112*k,0,TAU);ctx.fill();}
  else if(f.type==='stump'&&f.st===1){
   const k=1-clamp(f.tt/46,0,1);
   ctx.strokeStyle='rgba(217,80,63,'+(.35+k*.5)+')';ctx.lineWidth=3;
   ctx.beginPath();ctx.ellipse(fx,iy(f)+f.h,150*k+20,20*k+6,0,0,TAU);ctx.stroke();
   for(let s=-1;s<=1;s+=2){
    ctx.fillStyle='rgba(217,80,63,'+(.08+k*.14)+')';
    ctx.fillRect(s>0?fx:fx-260,iy(f)+f.h-26,260,26);
    arrowHead(fx+s*(60+k*180),iy(f)+f.h-13,s>0?0:Math.PI,10,'rgba(255,220,190,'+(.4+k*.4)+')');}}
  else if(f.type==='stump'&&f.st===5&&f.tt>26){
   ctx.strokeStyle='rgba(121,242,180,'+(.25+puls*.4)+')';ctx.lineWidth=2.4;
   ctx.beginPath();ctx.arc(fx,fy,70+Math.sin(tickN*.2)*8,Math.PI,TAU);ctx.stroke();}
 }
 ctx.setLineDash([]);ctx.restore();}
function drawFoeSprite(f){
 const s=FOE_SIZE[f.type];if(!s||!FOES)return;
 if(!FOES_OUT)bakeFoeOutline();
 const sc=1.06,w=s[0]*sc,h=s[1]*sc;
 const px=ix(f),py=iy(f),x=px+f.w/2-w/2,y=py+f.h-h+2,nm=foeFrame(f);
 const big=f.type==='brute'||f.type==='stump';
 const warm=f.elite?'rgba(245,196,85,.34)':(big?'rgba(217,80,63,.26)':'rgba(121,242,180,.22)');
 const warm2=f.elite?'rgba(245,196,85,.13)':(big?'rgba(217,80,63,.10)':'rgba(121,242,180,.09)');
 pushGlow(f.elite?'foeE':(big?'foeB':'foeS'),warm,warm2,px+f.w/2,py+f.h*.55,Math.max(30,f.w*.85),.85);
 if(f.type==='stump'&&(f.st===1||f.st===5)&&Math.floor(tickN/5)%2===0)
  pushGlow('stel','rgba(245,196,85,.40)','rgba(217,80,63,.16)',px+f.w/2,py+f.h*.45,96);
 if(f.type==='stump'&&f.st===4)
  pushGlow('sstun','rgba(200,255,226,.34)','rgba(121,242,180,.14)',px+f.w/2,py+f.h*.4,84,.8);
 ctx.save();ctx.globalAlpha=.55;ctx.strokeStyle=f.elite?PAL.gold:'rgba(200,255,226,.75)';
 ctx.lineWidth=2;ctx.beginPath();
 ctx.ellipse(px+f.w/2,py+f.h+1,f.w*.44,4.5,0,0,TAU);ctx.stroke();ctx.restore();
 const q=foePose(f);
 posed(px+f.w/2,py+f.h,q[0],q[1],q[2],function(){
  if(FOES_OUT)blit(FOES_OUT,nm,x-2.2,y-4.4,w+4.4,h+4.4,f.face<0,f.elite?.72:.55);
  blit(FOES,nm,x,y,w,h,f.face<0);
  if(f.flash>0){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.85;
   blit(FOES,nm,x,y,w,h,f.face<0);ctx.restore();}
 });
 const ax=px+f.w/2+f.face*(f.w*.5+9),ay=py+f.h*.34;
 ctx.save();ctx.globalAlpha=.5+f.agro*.4;
 arrowHead(ax,ay,f.face>0?0:Math.PI,5.5,f.elite?PAL.gold:PAL.leaf);ctx.restore();
 if(f.type==='stump')return;
 if(f.hp<f.mhp||f.elite){
  const bw=Math.max(30,f.w),bx=px+f.w/2-bw/2,by=py-12;
  ctx.fillStyle='rgba(9,20,17,.85)';rr(ctx,bx-1,by-1,bw+2,7,3.5);ctx.fill();
  ctx.fillStyle=f.elite?PAL.gold:PAL.spore;
  rr(ctx,bx,by,Math.max(2,bw*f.hp/f.mhp),5,2.5);ctx.fill();}}
function drawBossSprite(b){if(!BOSSS)return;
 const w=170,h=198,px=ix(b),py=iy(b),x=px+b.w/2-w/2,y=py+b.h-h+4,nm=bossFrame(b);
 const tel=(b.st==='charge'&&b.tt>0)||(b.st==='slam'&&b.tt>18)||(b.st==='spit'&&b.tt<14);
 pushGlow('bossA','rgba(217,80,63,.24)','rgba(217,80,63,.09)',px+b.w/2,py+b.h*.55,120,.9);
 if(tel&&Math.floor(tickN/5)%2===0)
  pushGlow('boss','rgba(245,196,85,.46)','rgba(245,196,85,.18)',px+b.w/2,py+b.h/2,150);
 if(b.st==='charge'&&b.tt>0){
  const k=1-clamp(b.tt/44,0,1);
  ctx.save();ctx.fillStyle='rgba(217,80,63,'+(.10+k*.16)+')';
  const len=320;ctx.fillRect(b.face>0?px+b.w:px-len,py+b.h*.35,len,b.h*.6);
  ctx.strokeStyle='rgba(255,220,190,'+(.4+k*.4)+')';ctx.lineWidth=2.4;
  ctx.strokeRect(b.face>0?px+b.w:px-len,py+b.h*.35,len,b.h*.6);ctx.restore();}
 blit(BOSSS,nm,x,y,w,h,b.face<0);
 if(b.flash>0){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.75;
  blit(BOSSS,nm,x,y,w,h,b.face<0);ctx.restore();}}
function drawThreatMarkers(){
 if(!room||mode!=='play'||overlay||dialogue)return;
 const cx=camIX(),cy=camIY(),m=30;
 ctx.save();
 for(let i=0;i<foes.length;i++){
  const f=foes[i];if(f.dead)continue;
  const fx=ix(f)+f.w/2-cx,fy=iy(f)+f.h/2-cy;
  if(fx>-30&&fx<VW+30&&fy>-30&&fy<VH+30)continue;
  const dx=fx-VW/2,dy=fy-VH/2,d=Math.sqrt(dx*dx+dy*dy);
  if(d>1200)continue;
  const a=Math.atan2(dy,dx);
  const px=clamp(VW/2+Math.cos(a)*(VW/2-m),m,VW-m);
  const py=clamp(VH/2+Math.sin(a)*(VH/2-m),m,VH-m);
  const al=clamp(1-(d-260)/900,.22,.8);
  const col=f.elite?PAL.gold:(f.type==='brute'||f.type==='stump'?PAL.danger:PAL.leaf);
  ctx.globalAlpha=al;
  ctx.fillStyle='rgba(9,20,17,.72)';
  ctx.beginPath();ctx.arc(px,py,13,0,TAU);ctx.fill();
  ctx.strokeStyle=col;ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(px,py,13,0,TAU);ctx.stroke();
  arrowHead(px+Math.cos(a)*3,py+Math.sin(a)*3,a,7,col);
 }
 ctx.globalAlpha=1;ctx.restore();}
function drawPropSprite(o){if(!PROPS)return;const fr=Math.floor(tickN/9)%4;
 blit(PROPS,o.t+(o.used?'u':'')+fr,o.x-24,o.y-46,48,48,false);
 if(o.t==='fire'){
  pushGlow('fire','rgba(245,196,85,.34)','rgba(232,150,60,.13)',o.x,o.y-18,92);
  if(tickN%12===0)spawnPart(o.x+ri(-14,14),o.y-24,(rnd()-.5)*.8,-1.2-rnd(),44,PAL.gold,2.5,-.01);}}
function drawNpc(n){if(!NPCS)return;blit(NPCS,n.t+(Math.floor(tickN/18)%3),n.x-28,n.y-56,56,58,n.t==='pugovka');}
function drawBouncer(b){if(!room)return;if(b.sq>0)b.sq--;
 const atlas=getTiles(room.bi),c=cellRect(TIDX.bounce+(b.sq>0?1:0));
 ctx.drawImage(atlas,c.sx,c.sy,TS,TS,b.x,b.y,TILE,TILE);}
function drawGate(g){if(!room)return;const atlas=getTiles(room.bi),c=cellRect(TIDX.gate);
 ctx.save();ctx.globalAlpha=.75+Math.sin(tickN*.08+g.y)*.2;
 ctx.drawImage(atlas,c.sx,c.sy,TS,TS,g.x,g.y,TILE,TILE);ctx.restore();}
function ctext(s,x,y,size,col,align,weight){
 const w=weight||700,k=w+'|'+size;
 let f=FONTS[k];if(!f){f=w+' '+size+'px Comfortaa, Nunito, sans-serif';FONTS[k]=f;}
 ctx.font=f;ctx.textAlign=align||'left';ctx.textBaseline='alphabetic';
 ctx.fillStyle='rgba(8,16,13,.75)';ctx.fillText(s,x+2,y+2);ctx.fillStyle=col;ctx.fillText(s,x,y);}
function drawMini(){if(!world||!room)return;
 const cw=17,ch=13,ox=VW-140,oy=104;
 ctx.save();ctx.globalAlpha=.9;
 for(let i=0;i<world.list.length;i++){const r=world.list[i];if(!r.seen&&!r.visited)continue;
  const bx=ox+r.gx*cw,by=oy+r.gy*ch;if(bx<2||bx>VW-18||by<2||by>VH-14)continue;
  ctx.fillStyle=r.visited?'rgba(247,242,226,.22)':'rgba(121,242,180,.12)';
  rr(ctx,bx,by,cw-3,ch-3,3);ctx.fill();
  ctx.strokeStyle=r.visited?'rgba(247,242,226,.6)':'rgba(121,242,180,.4)';ctx.lineWidth=1.4;
  rr(ctx,bx,by,cw-3,ch-3,3);ctx.stroke();
  if(r===room){ctx.fillStyle=PAL.leaf;rr(ctx,bx+2,by+2,cw-7,ch-7,2);ctx.fill();}
  else if(r.kind==='boss'){ctx.fillStyle=PAL.danger;ell(ctx,bx+7,by+5,3,3);ctx.fill();}
  else if(r.mini&&!r.miniCleared){ctx.fillStyle=PAL.amber;ell(ctx,bx+7,by+5,2.8,2.8);ctx.fill();}
  else if(r.kind!=='combat'){ctx.fillStyle=PAL.gold;ell(ctx,bx+7,by+5,2.4,2.4);ctx.fill();}}
 ctx.restore();}
function findStump(){for(let i=0;i<foes.length;i++)if(foes[i].type==='stump'&&!foes[i].dead)return foes[i];return null;}
function drawStumpBar(f){
 const bw=Math.min(360,VW-200),bx=VW/2-bw/2,by=VH-40;
 const stun=f.st===4;
 ctext(stun?'ПЕНЁК ОГЛУШЁН · УРОН ×2':'ПЕНЁК-ВОРЧУН',VW/2,by-10,15,stun?PAL.glow:PAL.cream,'center');
 ctx.fillStyle='rgba(9,20,17,.82)';rr(ctx,bx-2,by-2,bw+4,14,7);ctx.fill();
 ctx.strokeStyle=stun?PAL.glow:PAL.cream3;ctx.lineWidth=2;rr(ctx,bx-2,by-2,bw+4,14,7);ctx.stroke();
 const g2=ctx.createLinearGradient(bx,0,bx+bw,0);
 if(stun){g2.addColorStop(0,PAL.spore);g2.addColorStop(1,PAL.glow);}
 else{g2.addColorStop(0,PAL.bark);g2.addColorStop(.55,PAL.amber);g2.addColorStop(1,PAL.gold);}
 ctx.fillStyle=g2;rr(ctx,bx,by,Math.max(0,bw*f.hp/f.mhp),10,5);ctx.fill();
 if(stun){const t=clamp(f.tt/92,0,1);
  ctx.fillStyle='rgba(200,255,226,.35)';rr(ctx,bx,by+12,bw*t,3,2);ctx.fill();}}
function drawHUD(){if(!player||!room||!run)return;const p=player;
 ctx.save();
 if(!HUDG||HUDGW!==VW){HUDG=ctx.createLinearGradient(0,0,0,96);
  HUDG.addColorStop(0,'rgba(9,20,17,.55)');HUDG.addColorStop(1,'rgba(9,20,17,0)');HUDGW=VW;}
 ctx.fillStyle=HUDG;ctx.fillRect(0,0,VW,96);
 for(let i=0;i<p.max;i++){ctx.globalAlpha=i<p.hp?1:.28;ctx.drawImage(icon('cap'),16+i*30,10,28,28);}
 ctx.globalAlpha=1;
 for(let i=0;i<p.maxCharge;i++){const x=18+i*17,y=48;
  if(i<p.charge){pushGlow('chg','rgba(200,255,226,.85)','rgba(121,242,180,.35)',x+5,y+5,11);
   ctx.fillStyle=PAL.spore;ctx.beginPath();ctx.moveTo(x+5,y);ctx.lineTo(x+10,y+5);
   ctx.lineTo(x+5,y+10);ctx.lineTo(x,y+5);ctx.closePath();ctx.fill();}
  else{ctx.strokeStyle='rgba(247,242,226,.28)';ctx.lineWidth=1.6;
   ctx.beginPath();ctx.moveTo(x+5,y);ctx.lineTo(x+10,y+5);ctx.lineTo(x+5,y+10);ctx.lineTo(x,y+5);ctx.closePath();ctx.stroke();}}
 flushGlows();
 ctx.drawImage(icon('spore'),14,64,20,20);ctext(String(run.spores),40,80,17,PAL.cream,'left');
 ctext('ГЛУБИНА '+run.depth,120,80,13,PAL.leaf,'left');
 if(run.bestChain>=3)ctext('РЕКОРД ЦЕПИ ×'+run.bestChain,210,80,12,PAL.gold,'left');
 for(let i=0;i<run.relics.length;i++){const r=RELICS.filter(function(q){return q.id===run.relics[i];})[0];
  if(r)ctx.drawImage(icon(r.ic),14+i*30,92,26,26);}
 drawMini();
 if(roomNameT>0){ctx.globalAlpha=clamp(roomNameT/50,0,1);
  ctext(room.name||'ЛЕС',VW/2,42,25,PAL.cream,'center');
  ctext(room.sub||'',VW/2,64,13,room.mini&&!room.miniCleared?PAL.amber:PAL.leaf,'center');ctx.globalAlpha=1;}
 if(boss&&!boss.dead){const bw=Math.min(420,VW-160),bx=VW/2-bw/2,by=VH-40;
  ctext('МАТЕРЬ МУХОМОРОВ',VW/2,by-10,16,PAL.cream,'center');
  ctx.fillStyle='rgba(9,20,17,.8)';rr(ctx,bx-2,by-2,bw+4,14,7);ctx.fill();
  ctx.strokeStyle=PAL.cream3;ctx.lineWidth=2;rr(ctx,bx-2,by-2,bw+4,14,7);ctx.stroke();
  const bg2=ctx.createLinearGradient(bx,0,bx+bw,0);
  bg2.addColorStop(0,PAL.danger);bg2.addColorStop(.6,PAL.amber);bg2.addColorStop(1,PAL.gold);
  ctx.fillStyle=bg2;rr(ctx,bx,by,Math.max(0,bw*boss.hp/boss.mhp),10,5);ctx.fill();
  for(let i=1;i<3;i++){ctx.fillStyle='rgba(9,20,17,.9)';ctx.fillRect(bx+bw*i/3,by,2,10);}}
 else{const st=findStump();if(st)drawStumpBar(st);}
 if(toastT>0){ctx.globalAlpha=clamp(toastT/40,0,1);
  ctx.font='700 15px Nunito, sans-serif';const w=Math.min(VW-40,ctx.measureText(toastTxt).width+34);
  ctx.fillStyle='rgba(9,20,17,.86)';rr(ctx,VW/2-w/2,VH-84,w,30,15);ctx.fill();
  ctx.strokeStyle='rgba(182,224,140,.4)';ctx.lineWidth=1.6;rr(ctx,VW/2-w/2,VH-84,w,30,15);ctx.stroke();
  ctext(toastTxt,VW/2,VH-64,15,PAL.leaf,'center');ctx.globalAlpha=1;}
 const near=room.nearNpc||room.nearProp;
 if(near){const lbl=room.nearNpc?'ПОГОВОРИТЬ':(near.t==='fire'?'ОТДОХНУТЬ':(near.t==='shrine'?'ПРИНЯТЬ ДАР':(near.t==='lore'?'ПРОЧЕСТЬ':'ОТКРЫТЬ')));
  const sx=clamp(near.x-camIX(),90,VW-90),sy=clamp(near.y-camIY()-70,120,VH-120);
  ctx.font='700 13px Nunito, sans-serif';const w=ctx.measureText(lbl).width+34;
  ctx.fillStyle='rgba(9,20,17,.86)';rr(ctx,sx-w/2,sy-18,w,26,13);ctx.fill();
  ctx.strokeStyle=PAL.gold;ctx.lineWidth=1.6;rr(ctx,sx-w/2,sy-18,w,26,13);ctx.stroke();
  ctext('↑ '+lbl,sx,sy,13,PAL.gold,'center');}
 ctx.restore();}
function drawMapScreen(){if(!world||!room){drawBG();return;}
 ctx.fillStyle=vgrad(ctx,0,0,VH,'#0d1a18','#16302a');ctx.fillRect(0,0,VW,VH);
 ctext('КАРТА ЛЕСА',VW/2,52,30,PAL.cream,'center');
 ctext('ГЛУБИНА '+run.depth+'   ·   СПОРЫ '+run.spores+'   ·   '+room.name,VW/2,78,14,PAL.leaf,'center');
 let mnx=9,mxx=-9,mny=9,mxy=-9;
 world.list.forEach(function(r){mnx=Math.min(mnx,r.gx);mxx=Math.max(mxx,r.gx);mny=Math.min(mny,r.gy);mxy=Math.max(mxy,r.gy);});
 const spanX=(mxx-mnx+1),spanY=(mxy-mny+1);
 const cw=Math.min(76,(VW-80)/Math.max(1,spanX)),chh=Math.min(54,(VH-170)/Math.max(1,spanY));
 const ox=Math.round(VW/2-spanX*cw/2),oy=Math.round(VH/2-spanY*chh/2)+16;
 world.list.forEach(function(r){if(!r.seen&&!r.visited)return;const x=ox+(r.gx-mnx)*cw,y=oy+(r.gy-mny)*chh;
  for(const d in r.exits){const n=world.cells[r.exits[d]];if(!n||(!n.seen&&!n.visited))continue;
   const nx=ox+(n.gx-mnx)*cw,ny=oy+(n.gy-mny)*chh;ctx.strokeStyle='rgba(121,242,180,.35)';ctx.lineWidth=4;
   ctx.beginPath();ctx.moveTo(x+cw*.41,y+chh*.37);ctx.lineTo(nx+cw*.41,ny+chh*.37);ctx.stroke();}});
 world.list.forEach(function(r){if(!r.seen&&!r.visited)return;
  const x=ox+(r.gx-mnx)*cw,y=oy+(r.gy-mny)*chh,w=cw*.82,h=chh*.74,bp=BIOMES[r.bi];
  ctx.fillStyle=r.visited?bp.mid:'rgba(20,38,30,.7)';rr(ctx,x,y,w,h,8);ctx.fill();
  ctx.strokeStyle=r===room?PAL.gold:(r.visited?PAL.cream3:'rgba(121,242,180,.45)');
  ctx.lineWidth=r===room?3:2;rr(ctx,x,y,w,h,8);ctx.stroke();
  const ic=r.kind==='hub'||r.kind==='fire'?'fire':(r.kind==='shrine'?'shrine':(r.kind==='chest'?'chest':
   (r.kind==='boss'?'boss':((r.mini&&!r.miniCleared)?'stump':null))));
  const isz=Math.min(32,h*.8);
  if(ic)ctx.drawImage(icon(ic),x+w/2-isz/2,y+h/2-isz/2,isz,isz);
  if(r===room)ctext('ТЫ',x+w/2,y+h-3,Math.min(11,h*.3),PAL.gold,'center');});
 ctext('КОСТЁР · СВЯТИЛИЩЕ · ТАЙНИК · ВОРЧУН · МАТЕРЬ',VW/2,VH-46,13,PAL.cream2,'center');
 ctext('M ИЛИ КНОПКА ВНИЗУ — ЗАКРЫТЬ',VW/2,VH-24,12,PAL.leaf,'center');}
function drawBanner(){const w=Math.min(560,VW-60),h=140,x=VW/2-w/2,y=VH/2-h/2;
 ctx.fillStyle='rgba(6,14,11,.62)';ctx.fillRect(0,0,VW,VH);
 ctx.fillStyle=vgrad(ctx,x,y,h,'#1a2e23','#0f1f19');rr(ctx,x,y,w,h,18);ctx.fill();
 ctx.strokeStyle=PAL.gold;ctx.lineWidth=3;rr(ctx,x,y,w,h,18);ctx.stroke();
 ctx.drawImage(icon(banner.icon),x+24,y+h/2-32,64,64);
 ctext(banner.title,x+108,y+58,Math.min(22,(w-130)/Math.max(8,banner.title.length)*1.7),PAL.cream,'left');
 ctext(banner.sub,x+108,y+88,14,PAL.leaf,'left');
 if(Math.floor(tickN/14)%2===0)ctext('ПРЫЖОК — ПРОДОЛЖИТЬ',VW/2,y+h-16,12,PAL.cream3,'center');}
let padLastS=-1,padLastA=-1,padLastOn=null;
function updatePadFade(){
 if(tickN%5!==0)return;
 const stick=$('stick'),acts=$('acts');if(!stick||!acts)return;
 let op=1;
 if(mode==='play'&&!overlay&&!dialogue&&!banner&&player&&room){
  const G=padGeom(),fx=window.innerWidth/VW,fy=window.innerHeight/VH;
  const px=(ix(player)+player.w/2-camIX())*fx,py=(iy(player)+player.h/2-camIY())*fy;
  const d1=dist(px,py,G.sx,G.sy),d2=dist(px,py,G.ax,G.ay);
  op=Math.min(clamp((d1-G.sr*.42)/(G.sr*.7),0,1),clamp((d2-G.ar*.45)/(G.ar*.75),0,1));
  op=.12+op*.88;}
 const sOp=STK.on?1:(.34*op+.08);
 if(Math.abs(sOp-padLastS)>.04){stick.style.opacity=sOp.toFixed(2);padLastS=sOp;}
 if(Math.abs(op-padLastA)>.04){acts.style.opacity=op.toFixed(2);padLastA=op;}
 if(padLastOn!==STK.on){padLastOn=STK.on;stick.classList.toggle('on',STK.on);}}
function eventAudio(){
 const bi=room?room.bi:1;
 if(bi!==EVT.bi){EVT.bi=bi;aSetBiome(bi);}
 if(!run)return;
 if(run.chain!==EVT.chain){if(run.chain>EVT.chain&&run.chain>=2)SFX.chain(run.chain);EVT.chain=run.chain;}
 for(let i=0;i<foes.length;i++){const f=foes[i];
  if(f.type!=='stump'||f.dead)continue;
  const prev=EVT.stump[f.uid];
  if(prev!==f.st){
   if(f.st===1)SFX.stumpWind();
   else if(f.st===2)SFX.stumpSlam();
   else if(f.st===4)SFX.stumpStun();
   else if(f.st===5)SFX.stumpRoar();
   EVT.stump[f.uid]=f.st;}}
 if(room&&room.mini){
  const k=room.gx+','+room.gy;
  if(room.miniCleared&&!EVT.mini[k]){EVT.mini[k]=1;SFX.mini();questProgress('stump',1);}}
 if(player&&player.hp<=1&&EVT.hp>1){SFX.lock();vibe(20);}
 EVT.hp=player?player.hp:99;}
function drawWorld(k){
 const cx=camIX(),cy=camIY();
 const shx=shake>.3?(rnd()-.5)*shake*2:0,shy=shake>.3?(rnd()-.5)*shake*2:0;
 const ox=Math.round(-cx*k+shx*k),oy=Math.round(-cy*k+shy*k);
 ctx.setTransform(k,0,0,k,ox,oy);
 safe(function(){drawOOB(cx,cy);});
 if(!room.chunks)renderRoomCanvas(room);
 ctx.setTransform(1,0,0,1,0,0);
 safe(function(){drawTerrain(room,cx,cy,k,ox,oy);});
 ctx.setTransform(k,0,0,k,0,0);
 safe(function(){drawAmbient(cx,cy);});
 ctx.setTransform(k,0,0,k,ox,oy);
 safe(function(){
  for(let i=0;i<room.bouncers.length;i++)drawBouncer(room.bouncers[i]);
  for(let i=0;i<room.gates.length;i++)drawGate(room.gates[i]);
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.4+Math.sin(tickN*.07)*.2;
  ctx.fillStyle=PAL.spore;
  for(const d in room.exits){
   if(d==='left')ctx.fillRect(2,11*TILE,6,4*TILE);
   else if(d==='right')ctx.fillRect(RW*TILE-8,11*TILE,6,4*TILE);
   else if(d==='up')ctx.fillRect(18*TILE,2,4*TILE,6);
   else ctx.fillRect(18*TILE,RH*TILE-8,4*TILE,6);}
  ctx.restore();
  drawLockBars();
  for(let i=0;i<room.props.length;i++)drawPropSprite(room.props[i]);
  for(let i=0;i<room.npcs.length;i++)drawNpc(room.npcs[i]);});
 safe(drawTelegraphs);
 const shs=[];
 for(let i=0;i<foes.length;i++){const f=foes[i];shs.push([ix(f)+f.w/2,iy(f)+f.h+2,f.w*.46]);}
 if(boss)shs.push([ix(boss)+boss.w/2,iy(boss)+boss.h+4,46]);
 for(let i=0;i<room.npcs.length;i++){const n=room.npcs[i];shs.push([n.x,n.y+2,18]);}
 if(player&&!player.dead)shs.push([ix(player)+player.w/2,iy(player)+player.h+2,12]);
 safe(function(){drawShadows(shs);});
 safe(function(){
  for(let i=0;i<drops.length;i++){const d=drops[i],dx=ix(d),dy=iy(d);
   pushGlow(d.t==='spore'?'sp':'dew','rgba(200,255,226,.9)','rgba(121,242,180,.35)',dx,dy,12);
   ctx.fillStyle=d.t==='spore'?PAL.spore:PAL.cream;
   ctx.beginPath();ctx.moveTo(dx,dy-5);ctx.lineTo(dx+4,dy);ctx.lineTo(dx,dy+5);ctx.lineTo(dx-4,dy);ctx.closePath();ctx.fill();}
  for(let i=0;i<foes.length;i++)drawFoeSprite(foes[i]);
  if(boss)drawBossSprite(boss);});
 safe(function(){
  for(let i=0;i<projs.length;i++){const q=projs[i],qx=ix(q),qy=iy(q),qr=num(q.r,7);
   if(q.wave){ctx.save();ctx.globalCompositeOperation='lighter';
    for(let kk=0;kk<12;kk++){ctx.fillStyle=kk%2?PAL.cream:PAL.gold;
     ctx.fillRect(qx-13+kk*2.2,qy-24+Math.sin((tickN+kk)*.4)*6,3,24);}ctx.restore();}
   else{pushGlow(q.web?'web':'prj',q.web?'rgba(232,223,198,.95)':'rgba(255,236,190,.95)',
     q.web?'rgba(207,194,162,.42)':'rgba(232,150,60,.42)',qx,qy,qr*2.6);
    ctx.fillStyle=q.web?PAL.cream2:PAL.cream;
    ell(ctx,qx,qy,qr*.62,qr*.62);ctx.fill();
    ctx.strokeStyle=PAL.ink;ctx.lineWidth=1.4;ell(ctx,qx,qy,qr*.62,qr*.62);ctx.stroke();}}});
 safe(function(){
  if(player){
   for(let i=0;i<player.trail.length;i++){const tr=player.trail[i];
    drawHeroSprite({x:tr.x,y:tr.y,w:20,h:42,vx:0,vy:0,face:tr.f,ground:true,anim:0,inv:0,hurtT:0,atkT:0,dashT:1,climb:false,landT:0},true);}
   if(!player.dead)drawHeroSprite(player,false);
   drawSlash(player);drawComboPips(player);drawChainBadge();}});
 safe(function(){
  let lastC='';
  for(let i=0;i<parts.length;i++){const p=parts[i];
   if(p.ring){const r=Math.max(0,(1-p.l/p.m)*96);
    ctx.save();ctx.globalCompositeOperation='lighter';
    ctx.strokeStyle=p.l>p.m/2?PAL.cream:PAL.spore;ctx.lineWidth=4;
    ctx.beginPath();ctx.arc(p.x,p.y,r,0,TAU);ctx.stroke();ctx.restore();continue;}
   if(p.c!==lastC){ctx.fillStyle=p.c;lastC=p.c;}
   ctx.globalAlpha=clamp(p.l/p.m*1.3,0,1);ctx.fillRect(ix(p),iy(p),p.s,p.s);}
  ctx.globalAlpha=1;});
 safe(drawForeTufts);
 flushGlows();
 ctx.setTransform(k,0,0,k,0,0);}
function drawDiag(){
 if(!renderErr)return;
 ctx.save();
 ctx.font='700 11px Nunito, sans-serif';ctx.textAlign='left';ctx.textBaseline='alphabetic';
 const s='⚠ '+renderErr.slice(0,56);
 const w=Math.min(VW-24,ctx.measureText(s).width+18);
 ctx.fillStyle='rgba(9,20,17,.78)';rr(ctx,10,VH-30,w,20,10);ctx.fill();
 ctx.strokeStyle='rgba(245,196,85,.55)';ctx.lineWidth=1.2;rr(ctx,10,VH-30,w,20,10);ctx.stroke();
 ctx.fillStyle=PAL.gold;ctx.fillText(s,19,VH-16);
 ctx.restore();}
function render(){
 const blocking=(overlay&&overlay!=='map'&&overlay!=='title')||!!dialogue;
 if(blocking){PERF.last=0;safe(updatePadFade);return;}
 GLOWS.length=0;
 const now=performance.now();
 if(PERF.last){const dt=now-PERF.last;
  if(dt<400){PERF.avg=PERF.avg*.86+dt*.14;PERF.fps=Math.round(1000/Math.max(1,PERF.avg));}
  if(PERF.cool>0)PERF.cool--;
  if(PERF.avg>27){PERF.slow++;PERF.fast=0;
   if(PERF.slow>50&&PERF.cool===0){PERF.slow=0;PERF.cool=200;
    if(PERF.level<2)PERF.level++;
    else if(PERF.res>.74){PERF.res=PERF.res>.87?.86:.74;safe(applyViewport);}}}
  else if(PERF.avg<17.5){PERF.fast++;PERF.slow=0;
   if(PERF.fast>320&&PERF.cool===0){PERF.fast=0;PERF.cool=260;
    if(PERF.level>0)PERF.level--;}}}
 PERF.last=now;
 const k=num(cv.width/VW,1)||1;
 ctx.setTransform(k,0,0,k,0,0);ctx.globalAlpha=1;ctx.imageSmoothingEnabled=true;
 ctx.fillStyle='#1c0f1a';ctx.fillRect(0,0,VW,VH);
 safe(eventAudio);
 if(mode==='title'){safe(drawTitle);safe(updatePadFade);return;}
 if(overlay==='map'&&mode==='play'){safe(drawMapScreen);drawDiag();safe(updatePadFade);return;}
 if(room&&room.chunks)safe(function(){pumpBakes(room,PERF.level>0?2.5:4);});
 safe(drawBG);
 if(room)safe(function(){drawWorld(k);});
 ctx.setTransform(k,0,0,k,0,0);ctx.globalAlpha=1;
 safe(function(){
  const pc=BIOMES[room?room.bi:1].pollen;
  const nAmb=PERF.level>1?Math.floor(amb.length*.4):(PERF.level>0?Math.floor(amb.length*.65):amb.length);
  ctx.save();ctx.globalCompositeOperation='lighter';
  ctx.fillStyle=pc;ctx.globalAlpha=.42;
  for(let i=0;i<nAmb;i++){const a=amb[i];if(i%9===0)continue;ctx.fillRect(a.x,a.y,a.sz,a.sz);}
  ctx.fillStyle=PAL.cream;ctx.globalAlpha=.6;
  for(let i=0;i<nAmb;i+=9){const a=amb[i];ctx.fillRect(a.x,a.y,a.sz,a.sz);}
  ctx.restore();ctx.globalAlpha=1;});
 safe(drawFG);
 safe(drawThreatMarkers);
 if(mode==='play'&&player&&player.hp<=1&&!player.dead){
  ctx.globalAlpha=.20+Math.abs(Math.sin(tickN*.055))*.26;
  ctx.drawImage(dangerCanvas(),0,0,VW,VH);ctx.globalAlpha=1;}
 if(flash>0){ctx.fillStyle='rgba(255,240,220,'+(flash/16)+')';ctx.fillRect(0,0,VW,VH);}
 if(mode==='play'&&player&&room&&!dialogue)safe(drawHUD);
 if(banner)safe(drawBanner);
 if(trans>0){const t=trans<=12?trans/12:(24-trans)/12;
  ctx.fillStyle='rgba(8,18,15,'+clamp(t,0,1)+')';ctx.fillRect(0,0,VW,VH);}
 if(mode==='title'){const tg=ctx.createLinearGradient(0,0,VW*.6,0);
  tg.addColorStop(0,'rgba(8,18,15,.5)');tg.addColorStop(1,'rgba(8,18,15,0)');
  ctx.fillStyle=tg;ctx.fillRect(0,0,VW,VH);}
 drawDiag();
 safe(updatePadFade);}
