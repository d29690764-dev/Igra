// www/js/render.js — один аддитивный проход, кэш градиентов/шрифтов, стоп-кадр под меню,
// адаптивное разрешение, интерполяция кадров. Никаких per-frame записей в DOM.
'use strict';
let renderErr='',IALPHA=1;
const PERF={avg:16.7,last:0,level:0,res:1,slow:0,fast:0,fps:60};
const FREEZE={c:null,g:null,ok:false};
const GLOWC={},OOBP={},FONTS={};
let RAY=null,RAYH=0,VIG=null,VIGK='',HUDG=null,HUDGW=0;
const GLOWS=[];
function ix(e){return e.px===undefined?e.x:(Math.abs(e.x-e.px)>240?e.x:e.px+(e.x-e.px)*IALPHA);}
function iy(e){return e.py===undefined?e.y:(Math.abs(e.y-e.py)>240?e.y:e.py+(e.y-e.py)*IALPHA);}
function camIX(){return cam.px===undefined?cam.x:(Math.abs(cam.x-cam.px)>240?cam.x:cam.px+(cam.x-cam.px)*IALPHA);}
function camIY(){return cam.py===undefined?cam.y:(Math.abs(cam.y-cam.py)>240?cam.y:cam.py+(cam.y-cam.py)*IALPHA);}
function glowCanvas(key,inner,mid,r){
 const q=Math.max(6,Math.round(r)),k=key+'|'+q;
 let c=GLOWC[k];
 if(!c){const s=q*2,o=mk(s,s),g=o.g;
  const rg=g.createRadialGradient(s/2,s/2,.5,s/2,s/2,s/2);
  rg.addColorStop(0,inner);rg.addColorStop(.42,mid);rg.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=rg;g.fillRect(0,0,s,s);c=o.c;GLOWC[k]=c;}
 return c;}
function pushGlow(key,inner,mid,x,y,r,a){GLOWS.push([glowCanvas(key,inner,mid,r),x,y,r,a===undefined?1:a]);}
function flushGlows(){
 if(!GLOWS.length)return;
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(let i=0;i<GLOWS.length;i++){const g=GLOWS[i];
  ctx.globalAlpha=g[4];ctx.drawImage(g[0],g[1]-g[3],g[2]-g[3],g[3]*2,g[3]*2);}
 ctx.restore();GLOWS.length=0;}
function blitGlow(key,inner,mid,x,y,r,a){pushGlow(key,inner,mid,x,y,r,a);flushGlows();}
function rayStrip(){
 if(RAY&&RAYH===VH)return RAY;
 const o=mk(320,VH),g=o.g;
 const rg=g.createLinearGradient(0,0,180,VH);
 rg.addColorStop(0,'rgba(255,246,208,.55)');rg.addColorStop(1,'rgba(255,246,208,0)');
 g.fillStyle=rg;g.beginPath();g.moveTo(0,0);g.lineTo(90,0);g.lineTo(250,VH);g.lineTo(120,VH);g.closePath();g.fill();
 RAY=o.c;RAYH=VH;return RAY;}
function vigCanvas(bi){
 const k=VW+'x'+VH+'|'+bi;
 if(VIG&&VIGK===k)return VIG;
 const o=mk(VW,VH),g=o.g;
 const fg=g.createLinearGradient(0,VH-120,0,VH);
 fg.addColorStop(0,'rgba(0,0,0,0)');fg.addColorStop(1,bi===0?'rgba(8,20,17,.55)':'rgba(30,52,38,.30)');
 g.fillStyle=fg;g.fillRect(0,VH-120,VW,120);
 const vg=g.createRadialGradient(VW/2,VH/2,Math.min(VW,VH)*.34,VW/2,VH/2,Math.max(VW,VH)*.72);
 vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,bi===0?'rgba(4,10,9,.70)':'rgba(16,30,24,.44)');
 g.fillStyle=vg;g.fillRect(0,0,VW,VH);
 VIG=o.c;VIGK=k;return VIG;}
function oobPat(bi){
 if(OOBP[bi])return OOBP[bi];
 const p=BIOMES[bi],o=mk(128,128),g=o.g;
 g.fillStyle=p.soil1;g.fillRect(0,0,128,128);
 for(let i=0;i<64;i++){const h=hash2(i,bi+3)%1000/1000,h2=hash2(i+77,bi+9)%1000/1000;
  g.fillStyle=i%3?p.soil3:p.soil2;g.globalAlpha=.22+h*.4;
  ell(g,h*128,h2*128,2+h*5,1.5+h2*4);g.fill();}
 g.globalAlpha=1;OOBP[bi]=ctx.createPattern(o.c,'repeat');return OOBP[bi];}
function drawLayer(img,par,W,H){
 const oy=-(H-VH)-40-camIY()*par*.34;
 let x=-((camIX()*par)%W);if(x>0)x-=W;
 for(;x<VW;x+=W)ctx.drawImage(img,Math.round(x),Math.round(oy),W,H);}
function drawFore(B){
 const W=B.W,cx=camIX(),cy=camIY();
 let x=-((cx*1.22)%W);if(x>0)x-=W;
 const oy=VH-150-cy*.10,ty=-24-cy*.06;
 ctx.globalAlpha=.92;
 for(let xx=x;xx<VW;xx+=W)ctx.drawImage(B.fore,0,120,W,140,Math.round(xx),Math.round(oy),W,140);
 if(PERF.level<2){ctx.globalAlpha=.5;
  let x2=-((cx*1.34)%W);if(x2>0)x2-=W;
  for(let xx=x2;xx<VW;xx+=W)ctx.drawImage(B.fore,0,0,W,120,Math.round(xx),Math.round(ty),W,120);}
 ctx.globalAlpha=1;}
function drawBG(){const bi=room?room.bi:1,p=BIOMES[bi],B=getBG(bi);
 ctx.drawImage(B.sky,0,0,VW,VH);
 drawLayer(B.far,.10,B.W,B.H);
 ctx.globalAlpha=.30;ctx.fillStyle=p.fog;ctx.fillRect(0,0,VW,VH);ctx.globalAlpha=1;
 drawLayer(B.mid,.26,B.W,B.H);
 if(PERF.level<2){ctx.globalAlpha=.18;ctx.fillStyle=p.fog;ctx.fillRect(0,0,VW,VH);ctx.globalAlpha=1;}
 drawLayer(B.near,.46,B.W,B.H);
 if(p.ray>0&&PERF.level<2){const n=PERF.level>0?2:3,strip=rayStrip();
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=p.ray;
  for(let i=0;i<n;i++){const bx=((tickN*.18+i*(VW/n))%(VW+520))-260;
   ctx.drawImage(strip,Math.round(bx),0);}
  ctx.restore();}}
function drawOOB(){if(!room)return;
 const cx=camIX(),cy=camIY(),rw=RW*TILE,rh=RH*TILE;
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
  if(side==='L'||side==='T'){g.addColorStop(0,'rgba(12,20,16,.72)');g.addColorStop(1,'rgba(12,20,16,0)');}
  else{g.addColorStop(0,'rgba(12,20,16,0)');g.addColorStop(1,'rgba(12,20,16,.72)');}
  ctx.fillStyle=g;ctx.fillRect(dx,dy,dw,dh);
  ctx.fillStyle=p.grass1;
  if(side==='L'){ctx.fillRect(x+w-7,dy,7,dh);for(let yy=dy-26;yy<dy+dh;yy+=26)ctx.fillRect(x+w-13,yy,6,13);}
  else if(side==='R'){ctx.fillRect(x,dy,7,dh);for(let yy=dy-26;yy<dy+dh;yy+=26)ctx.fillRect(x+7,yy+11,6,13);}
  else if(side==='T'){ctx.fillRect(dx,y+h-7,dw,7);for(let xx=dx-26;xx<dx+dw;xx+=26)ctx.fillRect(xx,y+h-13,13,6);}
  else{ctx.fillRect(dx,y,dw,7);for(let xx=dx-26;xx<dx+dw;xx+=26)ctx.fillRect(xx+11,y+7,13,6);}
  ctx.fillStyle=PAL.ink;
  if(side==='L')ctx.fillRect(x+w-2.5,dy,2.5,dh);
  else if(side==='R')ctx.fillRect(x,dy,2.5,dh);
  else if(side==='T')ctx.fillRect(dx,y+h-2.5,dw,2.5);
  else ctx.fillRect(dx,y,dw,2.5);}}
function drawFG(){ctx.drawImage(vigCanvas(room?room.bi:1),0,0,VW,VH);}
function drawShadows(list){
 if(!list.length)return;
 ctx.save();ctx.globalAlpha=.26;ctx.fillStyle='#000';ctx.beginPath();
 for(let i=0;i<list.length;i++){const s=list[i];
  ctx.moveTo(s[0]+s[2],s[1]);ctx.ellipse(s[0],s[1],s[2],s[2]*.28,0,0,TAU);}
 ctx.fill();ctx.restore();}
function drawHeroSprite(p,ghost){
 const px=ix(p),py=iy(p),w=44,h=58,x=px+p.w/2-w/2,y=py+p.h-h+2;
 if(!ghost&&p.inv>0&&p.hurtT<=0&&Math.floor(tickN/3)%2===0)return;
 blit(HERO,ghost?'dash0':heroFrameName(p),x,y,w,h,p.face<0,ghost?.32:1);}
function drawSlash(p){if(p.atkT<=0)return;
 const prog=1-p.atkT/9,cx=ix(p)+p.w/2,cy=iy(p)+p.h/2,reach=46*(hasRelic('reach')?1.4:1);
 let base=p.face>0?0:Math.PI;if(p.atkDir===1)base=-Math.PI/2;else if(p.atkDir===-1)base=Math.PI/2;
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
 const spread=1.8,a0=base-spread/2,a1=a0+spread*Math.min(1,prog+.1);
 ctx.strokeStyle='rgba(200,255,226,'+(.85*(1-prog*.5))+')';ctx.lineWidth=7;
 ctx.beginPath();ctx.arc(cx,cy,reach*.82,a0,a1);ctx.stroke();
 ctx.strokeStyle='rgba(245,196,85,'+(.5*(1-prog))+')';ctx.lineWidth=3;
 ctx.beginPath();ctx.arc(cx,cy,reach*.98,a0,a1);ctx.stroke();
 ctx.restore();}
function drawFoeSprite(f){const s=FOE_SIZE[f.type];if(!s)return;
 const sc=f.type==='brute'?1.05:1.15,w=s[0]*sc,h=s[1]*sc;
 const px=ix(f),py=iy(f),x=px+f.w/2-w/2,y=py+f.h-h+2,nm=foeFrame(f);
 blit(FOES,nm,x,y,w,h,f.face<0);
 if(f.flash>0){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.8;
  blit(FOES,nm,x,y,w,h,f.face<0);ctx.restore();}
 if(f.hp<f.mhp){const bw=f.w+8,bx=px+f.w/2-bw/2,by=py-10;
  ctx.fillStyle='rgba(12,21,18,.8)';rr(ctx,bx,by,bw,5,2.5);ctx.fill();
  ctx.fillStyle=PAL.spore;rr(ctx,bx,by,Math.max(2,bw*f.hp/f.mhp),5,2.5);ctx.fill();}}
function drawBossSprite(b){const w=170,h=198,px=ix(b),py=iy(b),x=px+b.w/2-w/2,y=py+b.h-h+4,nm=bossFrame(b);
 const tel=(b.st==='charge'&&b.tt>0)||(b.st==='slam'&&b.tt>14)||(b.st==='spit'&&b.tt<12);
 if(tel&&Math.floor(tickN/5)%2===0)
  pushGlow('boss','rgba(245,196,85,.42)','rgba(245,196,85,.16)',px+b.w/2,py+b.h/2,130);
 blit(BOSSS,nm,x,y,w,h,b.face<0);
 if(b.flash>0){ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.75;
  blit(BOSSS,nm,x,y,w,h,b.face<0);ctx.restore();}}
function drawPropSprite(o){const fr=Math.floor(tickN/9)%4;
 blit(PROPS,o.t+(o.used?'u':'')+fr,o.x-24,o.y-46,48,48,false);
 if(o.t==='fire'){
  pushGlow('fire','rgba(245,196,85,.34)','rgba(232,150,60,.13)',o.x,o.y-18,92);
  if(tickN%10===0&&parts.length<300)parts.push({x:o.x+ri(-14,14),y:o.y-24,vx:(rnd()-.5)*.8,vy:-1.2-rnd(),l:44,m:44,c:PAL.gold,s:2.5,g:-.01});}}
function drawNpc(n){blit(NPCS,n.t+(Math.floor(tickN/18)%3),n.x-28,n.y-56,56,58,n.t==='pugovka');}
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
  else if(r.kind!=='combat'){ctx.fillStyle=PAL.gold;ell(ctx,bx+7,by+5,2.4,2.4);ctx.fill();}}
 ctx.restore();}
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
 for(let i=0;i<run.relics.length;i++){const r=RELICS.filter(function(q){return q.id===run.relics[i];})[0];
  if(r)ctx.drawImage(icon(r.ic),14+i*30,92,26,26);}
 drawMini();
 if(roomNameT>0){ctx.globalAlpha=clamp(roomNameT/50,0,1);
  ctext(room.name||'ЛЕС',VW/2,42,25,PAL.cream,'center');
  ctext(room.sub||'',VW/2,64,13,PAL.leaf,'center');ctx.globalAlpha=1;}
 if(boss&&!boss.dead){const bw=Math.min(420,VW-160),bx=VW/2-bw/2,by=VH-40;
  ctext('МАТЕРЬ МУХОМОРОВ',VW/2,by-10,16,PAL.cream,'center');
  ctx.fillStyle='rgba(9,20,17,.8)';rr(ctx,bx-2,by-2,bw+4,14,7);ctx.fill();
  ctx.strokeStyle=PAL.cream3;ctx.lineWidth=2;rr(ctx,bx-2,by-2,bw+4,14,7);ctx.stroke();
  const bg2=ctx.createLinearGradient(bx,0,bx+bw,0);
  bg2.addColorStop(0,PAL.danger);bg2.addColorStop(.6,PAL.amber);bg2.addColorStop(1,PAL.gold);
  ctx.fillStyle=bg2;rr(ctx,bx,by,Math.max(0,bw*boss.hp/boss.mhp),10,5);ctx.fill();
  for(let i=1;i<3;i++){ctx.fillStyle='rgba(9,20,17,.9)';ctx.fillRect(bx+bw*i/3,by,2,10);}}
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
  const ic=r.kind==='hub'||r.kind==='fire'?'fire':(r.kind==='shrine'?'shrine':(r.kind==='chest'?'chest':(r.kind==='boss'?'boss':null)));
  const isz=Math.min(32,h*.8);
  if(ic)ctx.drawImage(icon(ic),x+w/2-isz/2,y+h/2-isz/2,isz,isz);
  if(r===room)ctext('ТЫ',x+w/2,y+h-3,Math.min(11,h*.3),PAL.gold,'center');});
 ctext('КОСТЁР · СВЯТИЛИЩЕ · ТАЙНИК · МАТЕРЬ',VW/2,VH-46,14,PAL.cream2,'center');
 ctext('M ИЛИ КНОПКА ВНИЗУ — ЗАКРЫТЬ',VW/2,VH-24,12,PAL.leaf,'center');}
function drawBanner(){const w=Math.min(560,VW-60),h=140,x=VW/2-w/2,y=VH/2-h/2;
 ctx.fillStyle='rgba(6,14,11,.62)';ctx.fillRect(0,0,VW,VH);
 ctx.fillStyle=vgrad(ctx,x,y,h,'#1a2e23','#0f1f19');rr(ctx,x,y,w,h,18);ctx.fill();
 ctx.strokeStyle=PAL.gold;ctx.lineWidth=3;rr(ctx,x,y,w,h,18);ctx.stroke();
 ctx.drawImage(icon(banner.icon),x+24,y+h/2-32,64,64);
 ctext(banner.title,x+108,y+58,Math.min(22,(w-130)/Math.max(8,banner.title.length)*1.7),PAL.cream,'left');
 ctext(banner.sub,x+108,y+88,14,PAL.leaf,'left');
 if(Math.floor(tickN/14)%2===0)ctext('ПРЫЖОК — ПРОДОЛЖИТЬ',VW/2,y+h-16,12,PAL.cream3,'center');}
let padLastS=-1,padLastA=-1;
function updatePadFade(){
 if(tickN%4!==0)return;
 const stick=$('stick'),acts=$('acts');if(!stick||!acts)return;
 let op=1;
 if(mode==='play'&&!overlay&&!dialogue&&!banner&&player&&room){
  const G=padGeom(),fx=window.innerWidth/VW,fy=window.innerHeight/VH;
  const px=(ix(player)+player.w/2-camIX())*fx,py=(iy(player)+player.h/2-camIY())*fy;
  const d1=dist(px,py,G.sx,G.sy),d2=dist(px,py,G.ax,G.ay);
  op=Math.min(clamp((d1-G.sr*.42)/(G.sr*.7),0,1),clamp((d2-G.ar*.45)/(G.ar*.75),0,1));
  op=.12+op*.88;}
 const sOp=STK.on?1:(.34*op+.08);
 if(Math.abs(sOp-padLastS)>.035){stick.style.opacity=sOp.toFixed(2);padLastS=sOp;}
 if(Math.abs(op-padLastA)>.035){acts.style.opacity=op.toFixed(2);padLastA=op;}
 STK.on?stick.classList.add('on'):stick.classList.remove('on');}
function drawWorld(){
 const cx=camIX(),cy=camIY();
 const sx=shake>.3?(rnd()-.5)*shake*2:0,sy=shake>.3?(rnd()-.5)*shake*2:0;
 ctx.save();ctx.translate(-Math.round(cx)+sx,-Math.round(cy)+sy);
 drawOOB();
 if(!room.canvas&&typeof renderRoomCanvas==='function')renderRoomCanvas(room);
 if(room.canvas){
  const rw=RW*TILE,rh=RH*TILE;
  const s0=clamp(Math.floor(cx)-6,0,rw-1),t0=clamp(Math.floor(cy)-6,0,rh-1);
  const sw=Math.min(rw-s0,Math.ceil(VW)+14),sh=Math.min(rh-t0,Math.ceil(VH)+14);
  if(sw>0&&sh>0)ctx.drawImage(room.canvas,s0,t0,sw,sh,s0,t0,sw,sh);}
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
 for(let i=0;i<room.props.length;i++)drawPropSprite(room.props[i]);
 for(let i=0;i<room.npcs.length;i++)drawNpc(room.npcs[i]);
 const shs=[];
 for(let i=0;i<foes.length;i++){const f=foes[i];shs.push([ix(f)+f.w/2,iy(f)+f.h+2,f.w*.45]);}
 if(boss)shs.push([ix(boss)+boss.w/2,iy(boss)+boss.h+4,44]);
 for(let i=0;i<room.npcs.length;i++){const n=room.npcs[i];shs.push([n.x,n.y+2,18]);}
 if(player&&!player.dead)shs.push([ix(player)+player.w/2,iy(player)+player.h+2,12]);
 drawShadows(shs);
 for(let i=0;i<drops.length;i++){const d=drops[i],dx=ix(d),dy=iy(d);
  pushGlow(d.t==='spore'?'sp':'dew','rgba(200,255,226,.9)','rgba(121,242,180,.35)',dx,dy,12);
  ctx.fillStyle=d.t==='spore'?PAL.spore:PAL.cream;
  ctx.beginPath();ctx.moveTo(dx,dy-5);ctx.lineTo(dx+4,dy);ctx.lineTo(dx,dy+5);ctx.lineTo(dx-4,dy);ctx.closePath();ctx.fill();}
 for(let i=0;i<foes.length;i++)drawFoeSprite(foes[i]);
 if(boss)drawBossSprite(boss);
 for(let i=0;i<projs.length;i++){const q=projs[i],qx=ix(q),qy=iy(q);
  if(q.wave){ctx.save();ctx.globalCompositeOperation='lighter';
   for(let kk=0;kk<12;kk++){ctx.fillStyle=kk%2?PAL.cream:PAL.gold;
    ctx.fillRect(qx-12+kk*2,qy-22+Math.sin((tickN+kk)*.4)*6,3,22);}ctx.restore();}
  else{pushGlow(q.web?'web':'prj',q.web?'rgba(232,223,198,.9)':'rgba(200,255,226,.95)',
    q.web?'rgba(207,194,162,.4)':'rgba(121,242,180,.4)',qx,qy,q.r*2.4);
   ctx.fillStyle=PAL.cream;ell(ctx,qx-q.r*.25,qy-q.r*.25,q.r*.4,q.r*.4);ctx.fill();}}
 if(player){for(let i=0;i<player.trail.length;i++){const tr=player.trail[i];
   drawHeroSprite({x:tr.x,y:tr.y,w:20,h:34,vx:0,vy:0,face:tr.f,ground:true,anim:0,inv:0,hurtT:0,atkT:0,dashT:1,climb:false,landT:0},true);}
  if(!player.dead)drawHeroSprite(player,false);drawSlash(player);}
 let lastC='';
 for(let i=0;i<parts.length;i++){const p=parts[i];
  if(p.ring){const r=(1-p.l/p.m)*96;ctx.save();ctx.globalCompositeOperation='lighter';
   ctx.strokeStyle=p.l>p.m/2?PAL.cream:PAL.spore;ctx.lineWidth=4;
   ctx.beginPath();ctx.arc(p.x,p.y,r,0,TAU);ctx.stroke();ctx.restore();continue;}
  if(p.c!==lastC){ctx.fillStyle=p.c;lastC=p.c;}
  ctx.globalAlpha=clamp(p.l/p.m*1.3,0,1);ctx.fillRect(ix(p),iy(p),p.s,p.s);}
 ctx.globalAlpha=1;
 flushGlows();
 ctx.restore();}
function freezeCapture(){
 if(!FREEZE.c){const o=mk(cv.width,cv.height);FREEZE.c=o.c;FREEZE.g=o.g;}
 if(FREEZE.c.width!==cv.width||FREEZE.c.height!==cv.height){FREEZE.c.width=cv.width;FREEZE.c.height=cv.height;}
 FREEZE.g.setTransform(1,0,0,1,0,0);FREEZE.g.drawImage(cv,0,0);FREEZE.ok=true;}
function render(){
 const now=performance.now();
 if(PERF.last){const dt=now-PERF.last;
  if(dt<400){PERF.avg=PERF.avg*.88+dt*.12;PERF.fps=Math.round(1000/Math.max(1,PERF.avg));}
  if(PERF.avg>26){PERF.slow++;PERF.fast=0;
   if(PERF.slow>60){PERF.slow=0;
    if(PERF.level<2)PERF.level++;
    else if(PERF.res>.72){PERF.res=PERF.res>.86?.85:.72;applyViewport();}}}
  else if(PERF.avg<18){PERF.fast++;PERF.slow=0;
   if(PERF.fast>260){PERF.fast=0;
    if(PERF.res<1){PERF.res=PERF.res<.86?1:.85;applyViewport();}
    else if(PERF.level>0)PERF.level--;}}}
 PERF.last=now;
 const blocking=(overlay&&overlay!=='map'&&overlay!=='title')||!!dialogue;
 if(blocking){
  if(!FREEZE.ok)freezeCapture();
  ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;
  ctx.drawImage(FREEZE.c,0,0);
  updatePadFade();return;}
 FREEZE.ok=false;
 const k=cv.width/VW;
 ctx.setTransform(k,0,0,k,0,0);ctx.imageSmoothingEnabled=true;
 try{
  if(overlay==='map'&&mode==='play'){drawMapScreen();updatePadFade();return;}
  drawBG();
  if(room)drawWorld();
  const pc=BIOMES[room?room.bi:1].pollen;
  const nAmb=PERF.level>1?Math.floor(amb.length*.4):(PERF.level>0?Math.floor(amb.length*.65):amb.length);
  ctx.save();ctx.globalCompositeOperation='lighter';
  ctx.fillStyle=pc;ctx.globalAlpha=.42;
  for(let i=0;i<nAmb;i++){const a=amb[i];if(i%9===0)continue;ctx.fillRect(a.x,a.y,a.sz,a.sz);}
  ctx.fillStyle=PAL.cream;ctx.globalAlpha=.6;
  for(let i=0;i<nAmb;i+=9){const a=amb[i];ctx.fillRect(a.x,a.y,a.sz,a.sz);}
  ctx.restore();ctx.globalAlpha=1;
  drawFG();
  if(flash>0){ctx.fillStyle='rgba(255,240,220,'+(flash/16)+')';ctx.fillRect(0,0,VW,VH);}
  if(mode==='play'&&player&&room&&!dialogue)drawHUD();
  if(banner)drawBanner();
  if(trans>0){const t=trans<=12?trans/12:(24-trans)/12;
   ctx.fillStyle='rgba(8,18,15,'+clamp(t,0,1)+')';ctx.fillRect(0,0,VW,VH);}
  if(mode==='title'){const tg=ctx.createLinearGradient(0,0,VW*.6,0);
   tg.addColorStop(0,'rgba(8,18,15,.55)');tg.addColorStop(1,'rgba(8,18,15,0)');
   ctx.fillStyle=tg;ctx.fillRect(0,0,VW,VH);}
 }catch(e){
  renderErr=(e&&e.message)?e.message:String(e);
  ctx.setTransform(k,0,0,k,0,0);
  ctx.fillStyle='#0d1a18';ctx.fillRect(0,0,VW,VH);
  ctext('ЛЕС НЕ ПРОРИСОВАЛСЯ',VW/2,VH/2-16,22,PAL.gold,'center');
  ctext(renderErr.slice(0,90),VW/2,VH/2+14,14,PAL.cream2,'center');
  ctext('Покажи этот текст — и место поломки будет видно сразу.',VW/2,VH/2+42,12,PAL.leaf,'center');
 }
 updatePadFade();}
