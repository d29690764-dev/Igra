// www/js/render.js
// Параллакс-бор, год-реи, туман, дизер-виньетка, HUD, мини-карта,
// большая карта леса, баннер способности и итоговый кадр.
'use strict';
function treeLayer(par,patn,count,so,minH){ctx.save();ctx.translate(Math.round(-cam.x*par),Math.round(-cam.y*par*0.45));
 ctx.fillStyle=patn;
 for(let i=0;i<count;i++){const h=hash2(room.seed%997+i*13,so),x=((h%1500)+i*151)%(RW*TILE+520)-260;
  const w=5+(h>>3)%13,th=minH+(h>>7)%130,by=VH+60;ctx.fillRect(x,by-th,w,th);
  for(let b=0;b<4;b++){const yy=by-th+18+b*30,dir=((h>>b)&1)?1:-1,len=12+(h>>(b+2))%24;
   ctx.fillRect(dir>0?x+w:x-len,yy,len,3);ctx.fillRect(dir>0?x+w+len-3:x-len,yy-6,3,8);}
  ctx.fillRect(x-12,by-th-9,w+24,11);ctx.fillRect(x-6,by-th-15,w+12,7);}
 ctx.restore();}
function drawBG(){px(0,0,VW,VH,K);
 const gx=Math.round(VW*0.62-cam.x*0.05),gy=Math.round(52-cam.y*0.03);
 disc(gx,gy,52,P.g1);disc(gx,gy,34,P.g2);disc(gx,gy,15,P.g3);
 ctx.fillStyle=P.g2;
 for(let i=0;i<3;i++){const bx=((tickN*0.12+i*190)%(VW+300))-150;
  for(let y=0;y<VH;y+=2)ctx.fillRect(Math.round(bx+y*0.42),y,34,2);}
 treeLayer(0.10,P.g2,9,11,150);treeLayer(0.26,P.w2,7,29,190);treeLayer(0.44,P.g3,5,47,230);
 ctx.save();ctx.translate(Math.round(-cam.x*0.5)%4,0);ctx.fillStyle=PT.w1;ctx.fillRect(-4,VH-56,VW+8,56);ctx.restore();}
function ring(w){ctx.fillRect(0,0,VW,w);ctx.fillRect(0,VH-w,VW,w);ctx.fillRect(0,w,w,VH-2*w);ctx.fillRect(VW-w,w,w,VH-2*w);}
function drawFG(){const dr=Math.round(Math.sin(tickN*0.006)*3);
 px(-8+dr,-4,20,VH+8,K);px(11+dr,-4,1,VH+8,P.w4);px(9+dr,-4,2,VH+8,P.g3);
 px(VW-12-dr,-4,20,VH+8,K);px(VW-12-dr,-4,1,VH+8,P.w4);px(VW-11-dr,-4,2,VH+8,P.g3);
 ctx.save();ctx.translate(Math.round(tickN*0.25)%4,0);ctx.fillStyle=PT.g1;ctx.fillRect(-4,VH-26,VW+8,26);ctx.restore();
 ctx.fillStyle=PT.k2;ring(36);ctx.fillStyle=PT.k3;ring(22);ctx.fillStyle=PT.k4;ring(12);ctx.fillStyle=PT.k5;ring(5);}
function maskIcon(x,y,full){if(full){dome(x+5,y+6,10,5,W,G,x);px(x,y+5,10,1,W);px(x+3,y+6,4,2,W);px(x+4,y+6,2,1,G);}
 else{dome(x+5,y+6,10,5,P.w3,null,x);px(x,y+5,10,1,P.w4);px(x+3,y+6,4,2,P.w3);}}
function drawMini(){const cw=9,ch=7;
 for(let i=0;i<world.list.length;i++){const r=world.list[i];if(!r.seen&&!r.visited)continue;
  const bx=VW-56+r.gx*cw,by=52+r.gy*ch;if(bx<2||bx>VW-9||by<2||by>VH-9)continue;
  px(bx,by,cw-1,ch-1,r.visited?P.w4:P.g3);
  if(r.visited){px(bx,by,cw-1,1,W);px(bx,by+ch-2,cw-1,1,W);px(bx,by,1,ch-1,W);px(bx+cw-2,by,1,ch-1,W);}
  if(r===room)px(bx+1,by+1,cw-3,ch-3,G);
  else if(r.kind==='boss')px(bx+2,by+2,3,3,W);
  else if(r.kind==='fire'||r.kind==='hub'||r.kind==='chest'||r.kind==='shrine')px(bx+3,by+2,2,2,G);}}
function drawHUD(){const p=player;
 for(let i=0;i<p.max;i++)maskIcon(7+i*11,6,i<p.hp);
 for(let i=0;i<p.maxCharge;i++){const x=8+i*8,y=19;
  if(i<p.charge){px(x+1,y,3,5,G);px(x,y+1,5,3,G);px(x+2,y+2,1,1,W);}
  else{px(x+1,y,3,1,P.w3);px(x+1,y+4,3,1,P.w3);px(x,y+1,1,3,P.w3);px(x+4,y+1,1,3,P.w3);}}
 px(8,29,2,6,G);px(6,31,6,2,G);txtS(String(run.spores),16,29,W,1);
 txtS('ГЛУБИНА '+run.depth,7,40,G,1);
 for(let i=0;i<run.relics.length;i++){const r=RELICS.filter(function(q){return q.id===run.relics[i];})[0];
  if(r)ctx.drawImage(iconCanvas(r.ic),6+i*17,50);}
 drawMini();
 if(roomNameT>0&&(roomNameT>40||Math.floor(tickN/4)%2===0)){const s=room.name||'ЛЕС';
  txtS(s,VW/2,10,W,1,'center');px(Math.round(VW/2-tw(s,1)/2),19,tw(s,1),1,G);}
 if(boss&&!boss.dead){const bw=210,bx=Math.round(VW/2-bw/2),by=VH-16;
  txtS('МАТЕРЬ МУХОМОРОВ',VW/2,by-10,W,1,'center');px(bx-1,by-1,bw+2,7,W);px(bx,by,bw,5,K);
  px(bx,by,Math.max(0,Math.round(bw*boss.hp/boss.mhp)),5,G);
  for(let i=1;i<3;i++)px(bx+Math.round(bw*i/3),by,1,5,K);}
 if(toastT>0&&(toastT>40||Math.floor(tickN/4)%2===0))txtS(toastTxt,VW/2,VH-34,G,1,'center');
 if(room.nearProp){const o=room.nearProp,lbl=o.t==='fire'?'ОТДОХНУТЬ':(o.t==='shrine'?'ПРИНЯТЬ ДАР':'ОТКРЫТЬ');
  txtS('^ '+lbl,Math.round(o.x-cam.x),Math.round(o.y-cam.y)-36,G,1,'center');}}
function drawMapScreen(){px(0,0,VW,VH,K);ctx.fillStyle=PT.g1;ctx.fillRect(0,0,VW,VH);
 txtS('КАРТА ЛЕСА',VW/2,12,W,2,'center');txtS('ГЛУБИНА '+run.depth+'   СПОРЫ '+run.spores,VW/2,30,G,1,'center');
 let mnx=9,mxx=-9,mny=9,mxy=-9;
 world.list.forEach(function(r){mnx=Math.min(mnx,r.gx);mxx=Math.max(mxx,r.gx);mny=Math.min(mny,r.gy);mxy=Math.max(mxy,r.gy);});
 const cw=34,chh=24,ox=Math.round(VW/2-((mnx+mxx+1)/2)*cw),oy=Math.round(VH/2-((mny+mxy+1)/2)*chh)+8;
 world.list.forEach(function(r){if(!r.seen&&!r.visited)return;const x=ox+r.gx*cw,y=oy+r.gy*chh;
  for(const d in r.exits){const n=world.cells[r.exits[d]];if(!n.seen&&!n.visited)continue;
   const nx=ox+n.gx*cw,ny=oy+n.gy*chh;ctx.fillStyle=P.g4;
   if(n.gx!==r.gx)ctx.fillRect(Math.min(x,nx)+28,y+8,Math.abs(nx-x)-20,3);
   else ctx.fillRect(x+14,Math.min(y,ny)+18,3,Math.abs(ny-y)-12);}});
 world.list.forEach(function(r){if(!r.seen&&!r.visited)return;
  const x=ox+r.gx*cw,y=oy+r.gy*chh,w=28,h=18;px(x,y,w,h,K);
  ctx.fillStyle=r.visited?P.w2:P.g2;ctx.fillRect(x+1,y+1,w-2,h-2);
  const ec=r.visited?W:G;px(x,y,w,1,ec);px(x,y+h-1,w,1,ec);px(x,y,1,h,ec);px(x+w-1,y,1,h,ec);
  if(r.kind==='hub'||r.kind==='fire')ctx.drawImage(iconCanvas('fire'),x+6,y+1);
  else if(r.kind==='shrine')ctx.drawImage(iconCanvas('shrine'),x+6,y+1);
  else if(r.kind==='chest')ctx.drawImage(iconCanvas('chest'),x+6,y+1);
  else if(r.kind==='boss')ctx.drawImage(iconCanvas('boss'),x+6,y+1);
  if(r===room){if(Math.floor(tickN/8)%2===0){ctx.fillStyle=PT.g3;ctx.fillRect(x+2,y+2,w-4,h-4);}
   txtS('ТЫ',x+w/2,y+6,G,1,'center');}});
 txtS('КОСТЁР  СВЯТИЛИЩЕ  ТАЙНИК  МАТЕРЬ',VW/2,VH-24,W,1,'center');
 txtS('M — ЗАКРЫТЬ КАРТУ',VW/2,VH-13,G,1,'center');}
function drawBanner(){const w=284,h=78,x=Math.round(VW/2-w/2),y=Math.round(VH/2-h/2);
 ctx.fillStyle=PT.k5;ctx.fillRect(0,0,VW,VH);px(x,y,w,h,K);
 px(x,y,w,2,G);px(x,y+h-2,w,2,G);px(x,y,2,h,G);px(x+w-2,y,2,h,G);
 ctx.drawImage(iconCanvas(banner.icon),0,0,16,16,x+12,y+22,32,32);
 txtS(banner.title,x+54,y+22,W,2);txtS(banner.sub,x+54,y+44,G,1);
 if(Math.floor(tickN/12)%2===0)txtS('ПРЫЖОК — ПРОДОЛЖИТЬ',VW/2,y+h-12,G,1,'center');}
function render(){ctx.imageSmoothingEnabled=false;
 if(overlay==='map'&&mode==='play'){drawMapScreen();return;}
 drawBG();
 const sx=shake>0.3?Math.round((rnd()-0.5)*shake):0,sy=shake>0.3?Math.round((rnd()-0.5)*shake):0;
 ctx.save();ctx.translate(-Math.round(cam.x)-sx,-Math.round(cam.y)-sy);
 if(room.canvas)ctx.drawImage(room.canvas,0,0);
 for(let i=0;i<room.bouncers.length;i++)drawBouncer(room.bouncers[i]);
 for(let i=0;i<room.gates.length;i++)drawGate(room.gates[i]);
 for(const d in room.exits){let dx,dy,w,h;
  if(d==='left'){dx=2;dy=11*TILE;w=2;h=4*TILE;}else if(d==='right'){dx=RW*TILE-4;dy=11*TILE;w=2;h=4*TILE;}
  else if(d==='up'){dx=18*TILE;dy=2;w=4*TILE;h=2;}else{dx=18*TILE;dy=RH*TILE-4;w=4*TILE;h=2;}
  px(dx,dy,w,h,Math.floor(tickN/10)%2===0?G:P.g4);}
 for(let i=0;i<room.props.length;i++)drawProp(room.props[i]);
 for(let i=0;i<drops.length;i++){const d=drops[i],x=Math.round(d.x),y=Math.round(d.y);
  if(d.t==='spore'){px(x-1,y-2,2,4,G);px(x-2,y-1,4,2,G);if((tickN+d.ph)%20<4)px(x-1,y-1,1,1,W);}
  else{disc(x,y,6,PT.g3);px(x-1,y-3,2,5,W);px(x-2,y,4,2,W);}}
 for(let i=0;i<foes.length;i++)drawFoe(foes[i]);
 if(boss)drawBoss(boss);
 for(let i=0;i<projs.length;i++){const q=projs[i],x=Math.round(q.x),y=Math.round(q.y);
  if(q.wave){for(let k=0;k<10;k++)px(x-6+k,y-10+Math.round(Math.sin((tickN+k)*0.4)*3),2,10,k%2?W:G);}
  else{disc(x,y,q.r+2,PT.g3);disc(x,y,q.r,G);px(x-1,y-1,2,2,W);}}
 if(player){for(let i=0;i<player.trail.length;i++){const tr=player.trail[i];
   drawHero({x:tr.x,y:tr.y,w:10,h:17,vx:0,vy:0,face:tr.f,ground:true,anim:0,inv:0,hurtT:0},true);}
  if(!player.dead)drawHero(player,false);drawSlash(player);}
 for(let i=0;i<parts.length;i++){const p=parts[i];
  if(p.ring){const r=Math.round((1-p.l/p.m)*46);ctx.fillStyle=p.l>p.m/2?W:G;
   for(let a=0;a<28;a++){const an=a/28*6.283;ctx.fillRect(Math.round(p.x+Math.cos(an)*r),Math.round(p.y+Math.sin(an)*r),2,2);}continue;}
  const al=p.l/p.m;if(al<0.35&&Math.floor(tickN/2)%2===0)continue;
  px(Math.round(p.x),Math.round(p.y),p.s,p.s,al<0.5?P.g4:p.c);}
 ctx.restore();
 for(let i=0;i<amb.length;i++){const a=amb[i];px(Math.round(a.x),Math.round(a.y),a.sz,a.sz,i%7===0?W:G);}
 drawFG();
 if(flash>0){ctx.fillStyle=PT.w8;ctx.fillRect(0,0,VW,VH);}
 if(mode==='play'&&player)drawHUD();
 if(banner)drawBanner();
 if(trans>0){const t=trans<=12?trans/12:(24-trans)/12,lv=clamp(Math.round(t*16),0,16);
  if(lv>=15)px(0,0,VW,VH,K);else if(lv>0){ctx.fillStyle=FADE[lv];ctx.fillRect(0,0,VW,VH);}}
 if(mode==='title'){ctx.fillStyle=PT.k3;ring(46);ctx.fillStyle=PT.k4;ring(26);}}
