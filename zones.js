// zones.js — атмосфера локаций, потоки ветра и осыпающиеся мостки.
'use strict';
(function(){
 const SKY=[['120,210,200','40,90,100'],['255,205,140','90,110,120'],['230,150,200','90,60,110']];

 function zonesOf(r){
  if(r.zones)return r.zones;
  const z=r.zones={wind:[],ledge:[]};
  if(r.kind==='boss')return z;
  const air=function(x0,x1,y0,y1){
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(!r.grid[y]||r.grid[y][x]!=='.')return false;
   return true;};
  const far=function(list,x,y,d){return list.every(function(o){return Math.abs(o.tx-x)+Math.abs(o.ty-y)>d;});};
  for(let i=0;i<2500&&(z.wind.length<5||z.ledge.length<8);i++){
   const x=3+hash2(i,r.seed)%(RW-9),y=10+hash2(r.seed,i+7)%(RH-16);
   if(z.wind.length<5&&r.grid[y][x]==='#'&&r.grid[y][x+1]==='#'&&air(x,x+1,y-9,y-1)&&far(z.wind,x,y,18))
    z.wind.push({tx:x,ty:y,x:x*TILE,y:(y-9)*TILE,w:2*TILE,h:9*TILE});
   else if(z.ledge.length<8&&air(x-1,x+3,y-3,y+2)&&far(z.ledge,x,y,10)&&far(z.wind,x,y,6))
    z.ledge.push({tx:x,ty:y,x:x*TILE,y:y*TILE,w:3*TILE,t:0,gone:0});
  }
  return z;
 }

 const upd=updPlayer;
 updPlayer=function(){
  const p=player,before=p.y+p.h,r0=room;
  upd();
  if(room!==r0)return;
  const z=zonesOf(room),mid=p.x+p.w/2;
  z.wind.forEach(function(w){
   if(mid>w.x&&mid<w.x+w.w&&p.y+p.h>w.y&&p.y<w.y+w.h){p.vy=Math.max(p.vy-1.15,-7.5);p.dj=false;p.airDash=false;}});
  z.ledge.forEach(function(l){
   if(l.gone){if(--l.gone===0)l.t=0;return;}
   const on=p.vy>=0&&p.drop<=0&&p.x+p.w>l.x&&p.x<l.x+l.w&&before<=l.y+2&&p.y+p.h>=l.y;
   if(on){p.y=l.y-p.h;p.vy=0;p.ground=true;p.coyote=8;p.dj=false;p.airDash=false;l.t=l.t||1;}
   if(l.t&&++l.t>45){l.gone=210;burst(l.x+l.w/2,l.y,10,PAL.gold,2,.08);}
  });
 };

 const bg=drawBG;
 drawBG=function(){
  bg();
  const bi=room?room.bi:1,c=SKY[bi]||SKY[1],cx=camIX(),low=PERF.level>1;
  ctx.save();
  const g=ctx.createRadialGradient(VW*.72,VH*.18,0,VW*.72,VH*.18,VH*.8);
  g.addColorStop(0,'rgba('+c[0]+',.38)');g.addColorStop(1,'rgba('+c[0]+',0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,VW,VH);
  for(let i=0;i<(low?1:3);i++){
   const par=.06+i*.09,base=VH*(.58+i*.13);
   ctx.fillStyle='rgba('+c[1]+','+(.2+i*.07)+')';
   ctx.beginPath();ctx.moveTo(0,VH);
   for(let x=0;x<=VW+24;x+=24){
    const u=x+cx*par;
    ctx.lineTo(x,base+Math.sin(u*.006+i*2)*38+Math.sin(u*.017+i*5)*14);}
   ctx.lineTo(VW+24,VH);ctx.fill();
   ctx.fillStyle='rgba('+c[0]+',.07)';ctx.fillRect(0,base+10,VW,46);
  }
  ctx.restore();
 };

 const world_=drawWorld;
 drawWorld=function(k){
  world_(k);
  if(!room)return;
  const z=zonesOf(room),cx=camIX(),cy=camIY();
  ctx.save();ctx.setTransform(k,0,0,k,Math.round(-cx*k),Math.round(-cy*k));
  ctx.lineCap='round';ctx.lineWidth=2;
  z.wind.forEach(function(w){
   if(w.x>cx+VW||w.x+w.w<cx||w.y>cy+VH||w.y+w.h<cy)return;
   for(let i=0;i<9;i++){
    const t=(tickN*3+i*61)%w.h,x=w.x+8+(i*23)%(w.w-16)+Math.sin((t+i*40)*.04)*5,y=w.y+w.h-t;
    ctx.strokeStyle='rgba(220,255,240,'+(.55*Math.sin(Math.PI*t/w.h))+')';
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+18);ctx.stroke();}
  });
  z.ledge.forEach(function(l){
   if(l.gone)return;
   const sh=l.t?Math.sin(l.t*1.7)*2:0;
   ctx.fillStyle=l.t>25?'#a8664a':'#8a6a4a';ctx.fillRect(l.x+sh,l.y,l.w,10);
   ctx.fillStyle='#b8d68a';ctx.fillRect(l.x+sh,l.y,l.w,3);
   ctx.strokeStyle='#3a241c';ctx.beginPath();
   for(let i=1;i<4;i++){ctx.moveTo(l.x+sh+i*24,l.y+3);ctx.lineTo(l.x+sh+i*24-6,l.y+10);}
   ctx.stroke();
  });
  ctx.restore();
 };
})();
