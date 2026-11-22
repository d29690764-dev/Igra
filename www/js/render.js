// www/js/render.js — пейзаж на весь экран, свет, атмосфера, спрайты, HUD, карта, баннер
'use strict';
let renderErr='';
function drawLayer(img,par,W,H){
 const oy=-(H-VH)-40-cam.y*par*.34;
 let x=-((cam.x*par)%W);if(x>0)x-=W;
 for(;x<VW;x+=W)ctx.drawImage(img,Math.round(x),Math.round(oy),W,H);}
function drawFore(B){
 const W=B.W;let x=-((cam.x*1.22)%W);if(x>0)x-=W;
 const oy=VH-150-cam.y*.10,ty=-24-cam.y*.06;
 ctx.globalAlpha=.92;
 for(let xx=x;xx<VW;xx+=W)ctx.drawImage(B.fore,0,120,W,140,Math.round(xx),Math.round(oy),W,140);
 ctx.globalAlpha=.5;
 let x2=-((cam.x*1.34)%W);if(x2>0)x2-=W;
 for(let xx=x2;xx<VW;xx+=W)ctx.drawImage(B.fore,0,0,W,120,Math.round(xx),Math.round(ty),W,120);
 ctx.globalAlpha=1;}
function drawBG(){const bi=room?room.bi:1,p=BIOMES[bi],B=getBG(bi);
 ctx.drawImage(B.sky,0,0,VW,VH);
 drawLayer(B.far,.10,B.W,B.H);
 ctx.globalAlpha=.30;ctx.fillStyle=p.fog;ctx.fillRect(0,0,VW,VH);ctx.globalAlpha=1;
 drawLayer(B.mid,.26,B.W,B.H);
 ctx.globalAlpha=.18;ctx.fillStyle=p.fog;ctx.fillRect(0,0,VW,VH);ctx.globalAlpha=1;
 drawLayer(B.near,.46,B.W,B.H);
 if(p.ray>0){ctx.save();ctx.globalCompositeOperation='lighter';
  const n=Math.max(3,Math.round(VW/300));
  for(let i=0;i<n;i++){const bx=((tickN*.18+i*(VW/n))%(VW+520))-260;
   const rg=ctx.createLinearGradient(bx,0,bx+180,VH);
   rg.addColorStop(0,'rgba(255,246,208,'+(p.ray*.5)+')');rg.addColorStop(1,'rgba(255,246,208,0)');
   ctx.fillStyle=rg;ctx.beginPath();ctx.moveTo(bx,0);ctx.lineTo(bx+90,0);
   ctx.lineTo(bx+250,VH);ctx.lineTo(bx+120,VH);ctx.closePath();ctx.fill();}
  ctx.restore();}}
function drawOOB(){if(!room)return;
 const p=BIOMES[room.bi],M=760,rw=RW*TILE,rh=RH*TILE;
 const bands=[[-M,-M,M,rh+2*M,'L'],[rw,-M,M,rh+2*M,'R'],[-M,-M,rw+2*M,M,'T'],[-M,rh,rw+2*M,M,'B']];
 for(let i=0;i<bands.length;i++){const b=bands[i],x=b[0],y=b[1],w=b[2],h=b[3],side=b[4];
  let g;
  if(side==='L'||side==='R')g=ctx.createLinearGradient(x,0,x+w,0);
  else g=ctx.createLinearGradient(0,y,0,y+h);
  if(side==='L'||side==='T'){g.addColorStop(0,p.soil2);g.addColorStop(1,p.soil1);}
  else{g.addColorStop(0,p.soil1);g.addColorStop(1,p.soil2);}
  ctx.fillStyle=g;ctx.fillRect(x,y,w,h);
  ctx.fillStyle=p.soil3;
  const step=54,nx=Math.max(1,Math.floor(w/step)),ny=Math.max(1,Math.floor(h/step));
  for(let k=0;k<70;k++){
   const hx=x+(hash2(k+i*31,7)%nx)*step,hy=y+(hash2(k+i*17,13)%ny)*step;
   ctx.globalAlpha=.22+(k%4)*.06;ell(ctx,hx,hy,4+(k%3)*2,3+(k%2)*2);ctx.fill();}
  ctx.globalAlpha=1;
  ctx.fillStyle=p.grass1;
  if(side==='L'){ctx.fillRect(x+w-7,y,7,h);for(let yy=y;yy<y+h;yy+=26)ctx.fillRect(x+w-13,yy,6,13);}
  else if(side==='R'){ctx.fillRect(x,y,7,h);for(let yy=y;yy<y+h;yy+=26)ctx.fillRect(x+7,yy+11,6,13);}
  else if(side==='T'){ctx.fillRect(x,y+h-7,w,7);for(let xx=x;xx<x+w;xx+=26)ctx.fillRect(xx,y+h-13,13,6);}
  else{ctx.fillRect(x,y,w,7);for(let xx=x;xx<x+w;xx+=26)ctx.fillRect(xx+11,y+7,13,6);}
  ctx.fillStyle=PAL.ink;
  if(side==='L')ctx.fillRect(x+w-2.5,y,2.5,h);
  else if(side==='R')ctx.fillRect(x,y,2.5,h);
  else if(side==='T')ctx.fillRect(x,y+h-2.5,w,2.5);
  else ctx.fillRect(x,y,w,2.5);}}
function drawFG(){const bi=room?room.bi:1,B=getBG(bi);
 drawFore(B);
 const fg=ctx.createLinearGradient(0,VH-120,0,VH);
 fg.addColorStop(0,'rgba(0,0,0,0)');fg.addColorStop(1,bi===0?'rgba(8,20,17,.55)':'rgba(30,52,38,.30)');
 ctx.fillStyle=fg;ctx.fillRect(0,VH-120,VW,120);
 const vg=ctx.createRadialGradient(VW/2,VH/2,Math.min(VW,VH)*.34,VW/2,VH/2,Math.max(VW,VH)*.72);
 vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,bi===0?'rgba(4,10,9,.70)':'rgba(16,30,24,.44)');
 ctx.fillStyle=vg;ctx.fillRect(0,0,VW,VH);}
function shadow(x,y,w){ctx.save();ctx.globalAlpha=.28;ctx.fillStyle='#000';
 ctx.beginPath();ctx.ellipse(x,y,w,w*.28,0,0,TAU);ctx.fill();ctx.restore();}
function drawHeroSprite(p,ghost){
 const w=44,h=58,x=p.x+p.w/2-w/2,y=p.y+p.h-h+2;
 if(!ghost&&p.inv>0&&p.hurtT<=0&&Math.floor(tickN/3)%2===0)return;
 if(!ghost)shadow(p.x+p.w/2,p.y+p.h+2,12);
 blit(HERO,ghost?'dash0':heroFrameName(p),x,y,w,h,p.face<0,ghost?.35:1);}
function drawSlash(p){if(p.atkT<=0)return;
 const prog=1-p.atkT/9,cx=p.x+p.w/2,cy=p.y+p.h/2,reach=46*(hasRelic('reach')?1.4:1);
 let base=p.face>0?0:Math.PI;if(p.atkDir===1)base=-Math.PI/2;else if(p.atkDir===-1)base=Math.PI/2;
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
 const spread=1.8,a0=base-spread/2,a1=a0+spread*Math.min(1,prog+.1);
 ctx.strokeStyle='rgba(200,255,226,'+(.85*(1-prog*.5))+')';ctx.lineWidth=7;
 ctx.beginPath();ctx.arc(cx,cy,reach*.82,a0,a1);ctx.stroke();
 ctx.strokeStyle='rgba(245,196,85,'+(.5*(1-prog))+')';ctx.lineWidth=3;
 ctx.beginPath();ctx.arc(cx,cy,reach*.98,a0,a1);ctx.stroke();
 ctx.restore();}
function drawFoeSprite(f){const s=FOE_SIZE[f.type];if(!s)return;
 const sc=f.type==='brute'?1.05:1.15,w=s[0]*sc,h=s[1]*sc,x=f.x+f.w/2-w/2,y=f.y+f.h-h+2;
 shadow(f.x+f.w/2,f.y+f.h+2,f.w*.45);
 if(f.flash>0){ctx.save();ctx.filter='brightness(2.2) saturate(0.3)';blit(FOES,foeFrame(f),x,y,w,h,f.face<0);ctx.restore();}
 else blit(FOES,foeFrame(f),x,y,w,h,f.face<0);
 if(f.hp<f.mhp){const bw=f.w+8,bx=f.x+f.w/2-bw/2,by=f.y-10;
  ctx.fillStyle='rgba(12,21,18,.8)';rr(ctx,bx,by,bw,5,2.5);ctx.fill();
  ctx.fillStyle=PAL.spore;rr(ctx,bx,by,Math.max(2,bw*f.hp/f.mhp),5,2.5);ctx.fill();}}
function drawBossSprite(b){const w=170,h=198,x=b.x+b.w/2-w/2,y=b.y+b.h-h+4;
 shadow(b.x+b.w/2,b.y+b.h+4,44);
 const tel=(b.st==='charge'&&b.tt>0)||(b.st==='slam'&&b.tt>14)||(b.st==='spit'&&b.tt<12);
 if(tel&&Math.floor(tickN/5)%2===0){ctx.save();ctx.globalCompositeOperation='lighter';
  const rg=ctx.createRadialGradient(b.x+b.w/2,b.y+b.h/2,10,b.x+b.w/2,b.y+b.h/2,130);
  rg.addColorStop(0,'rgba(245,196,85,.35)');rg.addColorStop(1,'rgba(245,196,85,0)');
  ctx.fillStyle=rg;ctx.fillRect(b.x-120,b.y-120,b.w+240,b.h+240);ctx.restore();}
 if(b.flash>0){ctx.save();ctx.filter='brightness(2) saturate(.4)';blit(BOSSS,bossFrame(b),x,y,w,h,b.face<0);ctx.restore();}
 else blit(BOSSS,bossFrame(b),x,y,w,h,b.face<0);}
function drawPropSprite(o){const fr=Math.floor(tickN/9)%4;
 blit(PROPS,o.t+(o.used?'u':'')+fr,o.x-24,o.y-46,48,48,false);
 if(o.t==='fire'){ctx.save();ctx.globalCompositeOperation='lighter';
  const rg=ctx.createRadialGradient(o.x,o.y-18,4,o.x,o.y-18,90+Math.sin(tickN*.06)*8);
  rg.addColorStop(0,'rgba(245,196,85,.30)');rg.addColorStop(1,'rgba(245,196,85,0)');
  ctx.fillStyle=rg;ctx.fillRect(o.x-110,o.y-120,220,180);ctx.restore();
  if(tickN%8===0&&parts.length<380)parts.push({x:o.x+ri(-14,14),y:o.y-24,vx:(rnd()-.5)*.8,vy:-1.2-rnd(),l:44,m:44,c:PAL.gold,s:2.5,g:-.01});}}
function drawNpc(n){shadow(n.x,n.y+2,18);blit(NPCS,n.t+(Math.floor(tickN/18)%3),n.x-28,n.y-56,56,58,n.t==='pugovka');}
function drawBouncer(b){if(!room)return;if(b.sq>0)b.sq--;
 const atlas=getTiles(room.bi),c=cellRect(TIDX.bounce+(b.sq>0?1:0));
 ctx.drawImage(atlas,c.sx,c.sy,TS,TS,b.x,b.y,TILE,TILE);}
function drawGate(g){if(!room)return;const atlas=getTiles(room.bi),c=cellRect(TIDX.gate);
 ctx.save();ctx.globalAlpha=.75+Math.sin(tickN*.08+g.y)*.2;
 ctx.drawImage(atlas,c.sx,c.sy,TS,TS,g.x,g.y,TILE,TILE);ctx.restore();}
function ctext(s,x,y,size,col,align,weight){ctx.font=(weight||700)+' '+size+'px Comfortaa, Nunito, sans-serif';
 ctx.textAlign=align||'left';ctx.textBaseline='alphabetic';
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
 const hg=ctx.createLinearGradient(0,0,0,96);hg.addColorStop(0,'rgba(9,20,17,.55)');hg.addColorStop(1,'rgba(9,20,17,0)');
 ctx.fillStyle=hg;ctx.fillRect(0,0,VW,96);
 for(let i=0;i<p.max;i++){ctx.globalAlpha=i<p.hp?1:.28;ctx.drawImage(icon('cap'),16+i*30,10,28,28);}
 ctx.globalAlpha=1;
 for(let i=0;i<p.maxCharge;i++){const x=18+i*17,y=48;
  if(i<p.charge){ctx.save();ctx.globalCompositeOperation='lighter';
   const rg=ctx.createRadialGradient(x+5,y+5,1,x+5,y+5,10);
   rg.addColorStop(0,PAL.glow);rg.addColorStop(1,'rgba(121,242,180,0)');
   ctx.fillStyle=rg;ctx.fillRect(x-6,y-6,22,22);ctx.restore();
   ctx.fillStyle=PAL.spore;ctx.beginPath();ctx.moveTo(x+5,y);ctx.lineTo(x+10,y+5);
   ctx.lineTo(x+5,y+10);ctx.lineTo(x,y+5);ctx.closePath();ctx.fill();}
  else{ctx.strokeStyle='rgba(247,242,226,.28)';ctx.lineWidth=1.6;
   ctx.beginPath();ctx.moveTo(x+5,y);ctx.lineTo(x+10,y+5);ctx.lineTo(x+5,y+10);ctx.lineTo(x,y+5);ctx.closePath();ctx.stroke();}}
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
  ctx.fillStyle='rgba(9,20,17,.78)';rr(ctx,VW/2-w/2,VH-84,w,30,15);ctx.fill();
  ctx.strokeStyle='rgba(182,224,140,.4)';ctx.lineWidth=1.6;rr(ctx,VW/2-w/2,VH-84,w,30,15);ctx.stroke();
  ctext(toastTxt,VW/2,VH-64,15,PAL.leaf,'center');ctx.globalAlpha=1;}
 const near=room.nearNpc||room.nearProp;
 if(near){const lbl=room.nearNpc?'ПОГОВОРИТЬ':(near.t==='fire'?'ОТДОХНУТЬ':(near.t==='shrine'?'ПРИНЯТЬ ДАР':(near.t==='lore'?'ПРОЧЕСТЬ':'ОТКРЫТЬ')));
  const sx=clamp(near.x-cam.x,90,VW-90),sy=clamp(near.y-cam.y-70,120,VH-120);
  ctx.font='700 13px Nunito, sans-serif';const w=ctx.measureText(lbl).width+34;
  ctx.fillStyle='rgba(9,20,17,.8)';rr(ctx,sx-w/2,sy-18,w,26,13);ctx.fill();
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
function updatePadFade(){
 const stick=$('stick'),acts=$('acts');if(!stick||!acts)return;
 let op=1;
 if(mode==='play'&&!overlay&&!dialogue&&!banner&&player&&room){
  const fx=window.innerWidth/VW,fy=window.innerHeight/VH;
  const px=(player.x+player.w/2-cam.x)*fx,py=(player.y+player.h/2-cam.y)*fy;
  const a=stick.getBoundingClientRect(),b=acts.getBoundingClientRect();
  const d1=dist(px,py,a.left+a.width/2,a.top+a.height/2);
  const d2=dist(px,py,b.left+b.width/2,b.top+b.height/2);
  const r1=Math.max(20,a.width*.85),r2=Math.max(20,Math.max(b.width,b.height)*.72);
  op=Math.min(clamp((d1-r1*.45)/(r1*.75),0,1),clamp((d2-r2*.45)/(r2*.75),0,1));
  op=.14+op*.86;}
 stick.style.opacity=op.toFixed(3);acts.style.opacity=op.toFixed(3);}
function drawWorld(){
 const sx=shake>.3?(rnd()-.5)*shake*2:0,sy=shake>.3?(rnd()-.5)*shake*2:0;
 ctx.save();ctx.translate(-Math.round(cam.x)+sx,-Math.round(cam.y)+sy);
 drawOOB();
 if(!room.canvas&&typeof renderRoomCanvas==='function')renderRoomCanvas(room);
 if(room.canvas)ctx.drawImage(room.canvas,0,0);
 for(let i=0;i<room.bouncers.length;i++)drawBouncer(room.bouncers[i]);
 for(let i=0;i<room.gates.length;i++)drawGate(room.gates[i]);
 for(const d in room.exits){let dx,dy,w,h;
  if(d==='left'){dx=2;dy=11*TILE;w=6;h=4*TILE;}else if(d==='right'){dx=RW*TILE-8;dy=11*TILE;w=6;h=4*TILE;}
  else if(d==='up'){dx=18*TILE;dy=2;w=4*TILE;h=6;}else{dx=18*TILE;dy=RH*TILE-8;w=4*TILE;h=6;}
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.4+Math.sin(tickN*.07)*.2;
  ctx.fillStyle=PAL.spore;ctx.fillRect(dx,dy,w,h);ctx.restore();}
 for(let i=0;i<room.props.length;i++)drawPropSprite(room.props[i]);
 for(let i=0;i<room.npcs.length;i++)drawNpc(room.npcs[i]);
 for(let i=0;i<drops.length;i++){const d=drops[i];
  ctx.save();ctx.globalCompositeOperation='lighter';
  const rg=ctx.createRadialGradient(d.x,d.y,1,d.x,d.y,12);
  rg.addColorStop(0,d.t==='spore'?PAL.glow:PAL.cream);rg.addColorStop(1,'rgba(121,242,180,0)');
  ctx.fillStyle=rg;ctx.fillRect(d.x-12,d.y-12,24,24);ctx.restore();
  ctx.fillStyle=d.t==='spore'?PAL.spore:PAL.cream;
  ctx.beginPath();ctx.moveTo(d.x,d.y-5);ctx.lineTo(d.x+4,d.y);ctx.lineTo(d.x,d.y+5);ctx.lineTo(d.x-4,d.y);ctx.closePath();ctx.fill();}
 for(let i=0;i<foes.length;i++)drawFoeSprite(foes[i]);
 if(boss)drawBossSprite(boss);
 for(let i=0;i<projs.length;i++){const q=projs[i];
  if(q.wave){ctx.save();ctx.globalCompositeOperation='lighter';
   for(let kk=0;kk<12;kk++){ctx.fillStyle=kk%2?PAL.cream:PAL.gold;
    ctx.fillRect(q.x-12+kk*2,q.y-22+Math.sin((tickN+kk)*.4)*6,3,22);}ctx.restore();}
  else{ctx.save();ctx.globalCompositeOperation='lighter';
   const rg=ctx.createRadialGradient(q.x,q.y,1,q.x,q.y,q.r*2.4);
   rg.addColorStop(0,PAL.glow);rg.addColorStop(.4,PAL.spore);rg.addColorStop(1,'rgba(121,242,180,0)');
   ctx.fillStyle=rg;ctx.fillRect(q.x-q.r*2.4,q.y-q.r*2.4,q.r*4.8,q.r*4.8);ctx.restore();
   ctx.fillStyle=PAL.cream;ell(ctx,q.x-q.r*.25,q.y-q.r*.25,q.r*.4,q.r*.4);ctx.fill();}}
 if(player){for(let i=0;i<player.trail.length;i++){const tr=player.trail[i];
   drawHeroSprite({x:tr.x,y:tr.y,w:20,h:34,vx:0,vy:0,face:tr.f,ground:true,anim:0,inv:0,hurtT:0,atkT:0,dashT:1,climb:false,landT:0},true);}
  if(!player.dead)drawHeroSprite(player,false);drawSlash(player);}
 for(let i=0;i<parts.length;i++){const p=parts[i];
  if(p.ring){const r=(1-p.l/p.m)*96;ctx.save();ctx.globalCompositeOperation='lighter';
   ctx.strokeStyle=p.l>p.m/2?PAL.cream:PAL.spore;ctx.lineWidth=4;
   ctx.beginPath();ctx.arc(p.x,p.y,r,0,TAU);ctx.stroke();ctx.restore();continue;}
  ctx.globalAlpha=clamp(p.l/p.m*1.3,0,1);ctx.fillStyle=p.c;
  ctx.fillRect(p.x,p.y,p.s,p.s);ctx.globalAlpha=1;}
 ctx.restore();}
function render(){
 const k=RQ*DPR;
 ctx.setTransform(k,0,0,k,0,0);ctx.imageSmoothingEnabled=true;
 try{
  if(overlay==='map'&&mode==='play'){drawMapScreen();updatePadFade();return;}
  drawBG();
  if(room)drawWorld();
  const pc=BIOMES[room?room.bi:1].pollen;
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(let i=0;i<amb.length;i++){const a=amb[i];ctx.globalAlpha=.25+(i%5)*.12;
   ctx.fillStyle=i%9===0?PAL.cream:pc;ell(ctx,a.x,a.y,a.sz*.6,a.sz*.6);ctx.fill();}
  ctx.restore();ctx.globalAlpha=1;
  drawFG();
  if(flash>0){ctx.fillStyle='rgba(255,240,220,'+(flash/16)+')';ctx.fillRect(0,0,VW,VH);}
  if(mode==='play'&&player&&room&&!dialogue)drawHUD();
  if(banner)drawBanner();
  if(trans>0){const t=trans<=12?trans/12:(24-trans)/12;
   ctx.fillStyle='rgba(8,18,15,'+clamp(t,0,1)+')';ctx.fillRect(0,0,VW,VH);}
  if(mode==='title'){const tg=ctx.createLinearGradient(0,0,VW*.6,0);
   tg.addColorStop(0,'rgba(8,18,15,.72)');tg.addColorStop(1,'rgba(8,18,15,0)');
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
