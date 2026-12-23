// www/js/player.js — дальний серп (82 px), полное перекрытие по высоте, притяжение удара,
// короткий выпад при атаке, серия из трёх ударов, +1 маска и dłużшая неуязвимость после урона.
'use strict';
const GRAV=.84,MAXFALL=14.8,ACC=1.24,FRIC=.55,AIRF=.13,RUN=4.7,JMP=-13.2,DJMP=-11.8,
 WJX=7.2,WJY=-12.6,DASHV=13,DASHT=11,DASHCD=30,SUB=10,REACH=82,HITMAG=7;
let mode='title',overlay=null,cfgFrom='title',tickN=0,freeze=0,shake=0,flash=0;
let room=null,player=null,foes=[],projs=[],drops=[],parts=[],boss=null,bossDeadT=0;
let cam={x:0,y:0},run=null,trans=0,transDir=null,transTo=null,banner=null,toastTxt='',toastT=0,roomNameT=0,UID=1;
const amb=[];for(let i=0;i<110;i++)amb.push({x:Math.random()*960,y:Math.random()*540,s:.2+Math.random()*.7,ph:Math.random()*99,sz:Math.random()<.25?3:2});
function makePlayer(x,y){const d=DIFF[save.cfg.diff],mx=d.hp+save.up.hp+1;
 return{x:x,y:y,w:20,h:42,vx:0,vy:0,face:1,ground:false,coyote:0,buf:0,dj:false,dashT:0,dashCd:0,airDash:false,
 wall:0,wallT:0,wallSlide:false,climb:false,climbTx:0,climbGait:0,vineLock:0,drop:0,
 atkT:0,atkCd:0,atkDir:0,atkStage:0,atkTotal:9,combo:0,comboT:0,hitList:[],inv:0,hurtT:0,hp:mx,max:mx,
 charge:0,maxCharge:9,anim:0,gait:0,skidT:0,landT:0,bounceCd:0,dead:false,trail:[],bounce:0};}
function newRun(){run={spores:0,kills:0,rooms:0,time:0,relics:[],second:true,depth:save.depth,
 has:{dash:save.up.dash>0,djump:save.up.jump>0,burst:false},check:'0,0',seed:SEED};
 player=makePlayer(0,0);boss=null;bossDeadT=0;parts.length=0;projs.length=0;drops.length=0;}
function hasRelic(id){return !!(run&&run.relics.indexOf(id)>=0);}
function pDmg(){return 1+save.up.dmg+(hasRelic('sharp')?1:0);}
function luckMul(){return(1+save.up.luck*.25)*(hasRelic('greed')?1.5:1);}
const PPOOL=[];
function spawnPart(x,y,vx,vy,l,c,s,gg){
 if(parts.length>300)return null;
 let p=PPOOL.pop();
 if(!p)p={x:0,y:0,vx:0,vy:0,l:0,m:0,c:'',s:0,g:0,ring:0,px:0,py:0};
 p.x=x;p.y=y;p.px=x;p.py=y;p.vx=vx;p.vy=vy;p.l=l;p.m=l;p.c=c;p.s=s;p.g=gg;p.ring=0;
 parts.push(p);return p;}
function burst(x,y,n,col,pow,gg){
 for(let i=0;i<n;i++){const a=rnd()*TAU,sp=(pow||2)*(.3+rnd())*2;
  if(!spawnPart(x,y,Math.cos(a)*sp,Math.sin(a)*sp-.8,16+ri(0,20),col||PAL.spore,rnd()<.3?4:2.5,gg===undefined?.12:gg))break;}}
function dust(x,y,n){
 for(let i=0;i<n;i++)if(!spawnPart(x+ri(-8,8),y,(rnd()-.5)*2.2,-rnd()*1.5,10+ri(0,11),PAL.cream2,2.5,.04))break;}
function updParts(){
 for(let i=parts.length-1;i>=0;i--){const p=parts[i];
  p.x+=p.vx;p.y+=p.vy;p.vy+=p.g;p.vx*=.98;p.l--;
  if(p.l<=0){const last=parts.pop();if(i<parts.length)parts[i]=last;if(PPOOL.length<340)PPOOL.push(p);}}}
function toast(t){toastTxt=t;toastT=170;}
function tchar(tx,ty){if(tx<0||ty<0||tx>=RW||ty>=RH)return '.';return room.grid[ty][tx];}
function tileAtPx(x,y){return tchar(Math.floor(x/TILE),Math.floor(y/TILE));}
function safeSpawn(sx,sy){const offs=[-48,48,-80,80,-112,112,0];
 for(let i=0;i<offs.length;i++){const x=sx+offs[i],tx=Math.floor(x/TILE),ty=Math.floor(sy/TILE),c=tchar(tx,ty);
  if((c==='#'||c==='=')&&tchar(tx,ty-1)==='.'&&tchar(tx,ty-2)==='.')return x;}return sx;}
function solidTile(tx,ty,e){if(tx<0||ty<0||tx>=RW||ty>=RH)return false;const c=room.grid[ty][tx];
 if(c==='G')return !(e&&e.dashT>0);return c==='#'||c==='X';}
function moveX(e){
 const n=Math.max(1,Math.ceil(Math.abs(e.vx)/SUB)),sv=e.vx/n;let hit=0;
 for(let s=0;s<n;s++){
  e.x+=sv;
  const y0=Math.floor((e.y+3)/TILE),y1=Math.floor((e.y+e.h-4)/TILE);
  if(sv>0){const tx=Math.floor((e.x+e.w-1)/TILE);
   for(let ty=y0;ty<=y1;ty++)if(solidTile(tx,ty,e)){e.x=tx*TILE-e.w;e.vx=0;hit=1;s=n;break;}}
  else if(sv<0){const tx=Math.floor(e.x/TILE);
   for(let ty=y0;ty<=y1;ty++)if(solidTile(tx,ty,e)){e.x=(tx+1)*TILE;e.vx=0;hit=-1;s=n;break;}}}
 return hit;}
function moveY(e){
 const n=Math.max(1,Math.ceil(Math.abs(e.vy)/SUB)),sv=e.vy/n;let hit=0;e.bounce=0;
 for(let s=0;s<n;s++){
  const pb=e.y+e.h;
  e.y+=sv;
  if(sv>0){
   const ty=Math.floor((e.y+e.h-1)/TILE);
   const x0=Math.floor((e.x+1)/TILE),x1=Math.floor((e.x+e.w-2)/TILE);
   for(let tx=x0;tx<=x1;tx++){
    const c=tchar(tx,ty),one=(c==='='||c==='B');
    if(solidTile(tx,ty,e)||(one&&pb<=ty*TILE+5&&!(e.drop>0))){
     e.y=ty*TILE-e.h;e.vy=0;hit=1;if(c==='B')e.bounce=1;s=n;break;}}
  }else if(sv<0){
   const ty=Math.floor(e.y/TILE);
   const x0=Math.floor((e.x+2)/TILE),x1=Math.floor((e.x+e.w-3)/TILE);
   for(let tx=x0;tx<=x1;tx++)if(solidTile(tx,ty,e)){
    const overR=e.x+e.w-tx*TILE,overL=(tx+1)*TILE-e.x;
    let nudged=false;
    if(overR>0&&overR<=8){const nx=tx*TILE-e.w-.01;
     if(!solidTile(Math.floor((nx+2)/TILE),ty,e)&&!solidTile(Math.floor((nx+e.w-3)/TILE),ty,e)){e.x=nx;nudged=true;}}
    else if(overL>0&&overL<=8){const nx=(tx+1)*TILE+.01;
     if(!solidTile(Math.floor((nx+2)/TILE),ty,e)&&!solidTile(Math.floor((nx+e.w-3)/TILE),ty,e)){e.x=nx;nudged=true;}}
    if(nudged){tx=x1+1;continue;}
    e.y=(ty+1)*TILE;e.vy=0;hit=-1;s=n;break;}}}
 return hit;}
function overlap(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;}
function spikeHit(e){
 const x0=Math.floor((e.x+5)/TILE),x1=Math.floor((e.x+e.w-6)/TILE),
  y0=Math.floor((e.y+5)/TILE),y1=Math.floor((e.y+e.h-4)/TILE);
 for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++)if(tchar(tx,ty)==='^')return true;
 return false;}
function addCharge(n){player.charge=clamp(player.charge+n*(hasRelic('symb')?2:1),0,player.maxCharge);}
function atkReach(p){
 const base=REACH*(hasRelic('reach')?1.4:1);
 return Math.round(base*(p.atkStage===2?1.25:1));}
function atkBox(p){
 const R=atkReach(p);
 if(p.atkDir===1)return{x:p.x-18,y:p.y-R,w:p.w+36,h:R+14};
 if(p.atkDir===-1)return{x:p.x-18,y:p.y+p.h-6,w:p.w+36,h:R+8};
 return{x:p.face>0?p.x+p.w-8:p.x-R+8,y:p.y-4,w:R,h:p.h+8};}
function pogo(strong){const p=player;p.vy=strong?-15.4:-13;p.dj=false;p.airDash=false;
 p.dashCd=Math.min(p.dashCd,6);p.landT=0;SFX.bounce();dust(p.x+p.w/2,p.y+p.h,strong?7:5);}
function heroFrameName(p){
 if(p.hurtT>0)return 'hurt'+(p.hurtT>9?0:1);
 if(p.atkT>0){const i=clamp(Math.floor((p.atkTotal-p.atkT)/(p.atkTotal/4)),0,3);
  return (p.atkDir===1?'atkU':(p.atkDir===-1?'atkD':'atkS'))+i;}
 if(p.dashT>0)return 'dash'+clamp(Math.floor((DASHT-p.dashT)/4),0,2);
 if(p.climb)return 'climb'+(Math.floor(p.climbGait)%8);
 if(p.wallSlide)return 'wall'+(Math.floor(p.anim/7)%2);
 if(!p.ground)return p.vy<-1.2?('jump'+(p.vy<-7.5?0:1)):('fall'+(p.vy>7.5?1:0));
 if(p.landT>0)return 'land'+clamp(Math.floor((9-p.landT)/3),0,2);
 if(p.skidT>0)return 'skid'+(Math.floor(p.anim/4)%2);
 if(Math.abs(p.vx)>.45)return 'walk'+(Math.floor(p.gait)%12);
 return 'idle'+(Math.floor(p.anim/9)%8);}
function updPlayer(){
 const p=player;p.anim++;
 if(p.dashCd>0)p.dashCd--;if(p.atkCd>0)p.atkCd--;if(p.inv>0)p.inv--;if(p.hurtT>0)p.hurtT--;
 if(p.wallT>0)p.wallT--;if(p.drop>0)p.drop--;if(p.vineLock>0)p.vineLock--;
 if(p.landT>0)p.landT--;if(p.skidT>0)p.skidT--;if(p.bounceCd>0)p.bounceCd--;
 if(p.comboT>0){p.comboT--;if(p.comboT===0)p.combo=0;}
 const ax=(BTN.right?1:0)-(BTN.left?1:0);
 if(ax!==0&&p.dashT<=0&&p.wallT<=0){
  if(p.ground&&p.vx*ax<-2.6&&p.skidT<=0){p.skidT=11;dust(p.x+p.w/2,p.y+p.h,4);}
  p.face=ax;}
 if(EDGE.dash&&run.has.dash&&p.dashCd<=0&&p.dashT<=0&&(p.ground||!p.airDash)){
  p.dashT=DASHT;p.dashCd=Math.round(DASHCD*(hasRelic('light')?.5:1));if(!p.ground)p.airDash=true;
  p.climb=false;p.vineLock=15;p.vy=0;p.vx=p.face*DASHV;p.landT=0;
  SFX.dash();vibe(12);burst(p.x+p.w/2,p.y+p.h/2,7,PAL.leaf,1.6,0);}
 if(p.dashT>0){
  p.dashT--;p.vx=p.face*DASHV;p.vy=0;
  if(p.trail.length<10)p.trail.push({x:p.x,y:p.y,f:p.face,l:9});
  if(hasRelic('thorn')){const hb={x:p.x-8,y:p.y-4,w:p.w+16,h:p.h+8};
   for(let i=0;i<foes.length;i++){const f=foes[i];if(!f.dead&&f.iframe<=0&&overlap(hb,f)){f.iframe=14;hurtFoe(f,2,p.face);}}}
  if(p.dashT===0)p.vx*=.42;
 }else{
  const vcx=p.x+p.w/2;
  const onVine=tileAtPx(vcx,p.y+p.h*.42)==='~'||tileAtPx(vcx,p.y+p.h-8)==='~';
  if(onVine&&(BTN.up||BTN.down)&&p.vineLock<=0){
   if(!p.climb){p.climb=true;p.vy*=.22;p.climbTx=Math.floor(vcx/TILE);p.climbGait=0;}
  }
  if(!onVine&&p.climb)p.climb=false;
  if(p.climb){
   const want=(BTN.down?4.4:0)-(BTN.up?4.4:0);
   p.vy=lerp(p.vy,want,.34);
   p.drop=3;p.ground=false;p.coyote=0;p.dj=false;p.airDash=false;p.wallSlide=false;
   if(ax===0){const tx2=p.climbTx*TILE+(TILE-p.w)/2;p.x=lerp(p.x,tx2,.32);p.vx=0;}
   else p.vx=ax*2.2;
   p.climbGait+=Math.abs(p.vy)*.085+.012;
   if(rnd()<.10)spawnPart(vcx+ri(-5,5),p.y+ri(6,p.h-6),(rnd()-.5)*.5,-.35,20,PAL.spore,2.5,.01);
   if(EDGE.jump){p.climb=false;p.vineLock=15;p.vy=JMP*.92;p.vx=ax*5.2;SFX.jump();dust(vcx,p.y+p.h*.7,4);}
  }else{
   const a=p.ground?ACC:ACC*.72;
   if(ax!==0&&p.wallT<=0)p.vx+=ax*a;
   else if(p.ground)p.vx*=1-FRIC;else p.vx*=1-AIRF;
   p.vx=clamp(p.vx,-RUN,RUN);
   p.vy+=GRAV*(BTN.jump&&Math.abs(p.vy)<2.6?0.6:(p.vy>0?1.12:1));
   if(tileAtPx(vcx,p.y+p.h*.6)==='U'){
    p.vy=lerp(p.vy,-7,.22);p.dj=false;p.airDash=false;
    if(rnd()<.28)spawnPart(vcx+ri(-10,10),p.y+p.h,(rnd()-.5)*.6,-1.4,22,PAL.glow,2.5,-.04);}
   if(p.vy>MAXFALL)p.vy=MAXFALL;
   p.wallSlide=false;
   if(!p.ground&&p.wall!==0&&ax===p.wall&&p.vy>0){
    p.vy=Math.min(p.vy,3.1);p.wallSlide=true;
    if(rnd()<.22)dust(p.x+(p.wall>0?p.w:0),p.y+p.h*.55,1);}
   if(EDGE.jump)p.buf=10;
   if(p.buf>0)p.buf--;if(p.coyote>0)p.coyote--;
   if(p.buf>0){
    const footTx=Math.floor(vcx/TILE),footTy=Math.floor((p.y+p.h+1)/TILE);
    if(p.ground&&BTN.down&&tchar(footTx,footTy)==='='){p.drop=11;p.ground=false;p.buf=0;p.y+=3;p.vy=1.2;}
    else if(p.ground||p.coyote>0){p.vy=JMP;p.ground=false;p.coyote=0;p.buf=0;p.dj=false;p.landT=0;
      SFX.jump();dust(vcx,p.y+p.h,6);}
    else if(p.wall!==0){p.vy=WJY;p.vx=-p.wall*WJX;p.face=-p.wall;p.wallT=12;p.buf=0;p.dj=false;p.wallSlide=false;
      SFX.wall();SFX.jump();dust(p.x+(p.wall>0?p.w:0),p.y+p.h*.5,6);}
    else if(run.has.djump&&!p.dj){p.vy=DJMP;p.dj=true;p.buf=0;SFX.djump();
      burst(vcx,p.y+p.h,10,PAL.leaf,1.5,.04);}}
   if(!BTN.jump&&p.vy<-4.4)p.vy*=.52;
  }}
 if(EDGE.atk&&p.atkCd<=0){
  p.atkStage=p.comboT>0?(p.combo+1)%3:0;
  p.combo=p.atkStage;p.comboT=0;
  p.atkTotal=p.atkStage===2?11:9;
  p.atkT=p.atkTotal;
  p.atkCd=p.atkStage===2?22:15;
  p.hitList.length=0;
  p.atkDir=BTN.up?1:((!p.ground&&BTN.down&&!p.climb)?-1:0);
  if(p.atkDir===0&&p.ground)p.vx+=p.face*1.5;
  SFX.slash();
  if(p.atkStage===2){tone(660,300,.12,'triangle',.09);
   burst(p.x+p.w/2+p.face*16,p.y+p.h*.45,5,PAL.gold,1.8,.02);}
 }
 if(p.atkT>0){p.atkT--;doAttack(p);if(p.atkT===0)p.comboT=28;}
 if(EDGE.spec){if(!run.has.burst){SFX.lock();toast('ЧИХАНИЕ ГРИБНИЦЫ ЕЩЁ НЕ ПРОСНУЛОСЬ');}
  else if(p.charge<3){SFX.lock();toast('НУЖНО 3 ЗАРЯДА СПОР');}else{p.charge-=3;sporeBurst();}}
 const wasG=p.ground,wasVy=p.vy;
 p.wall=moveX(p);
 if(p.wall===0&&!p.climb){
  const my=Math.floor((p.y+p.h*.5)/TILE);
  if(solidTile(Math.floor((p.x+p.w+1)/TILE),my,p))p.wall=1;
  else if(solidTile(Math.floor((p.x-1)/TILE),my,p))p.wall=-1;
  else p.wall=0;}
 const hv=moveY(p);
 p.ground=hv===1;
 if(p.climb){p.ground=false;p.coyote=0;}
 if(p.ground){
  if(!wasG){dust(p.x+p.w/2,p.y+p.h,wasVy>9?7:4);
   if(wasVy>7.5){p.landT=9;shake=Math.max(shake,1.6);}}
  p.coyote=8;p.dj=false;p.airDash=false;
  if(p.bounce&&p.bounceCd<=0){p.vy=-19.2;p.ground=false;p.bounceCd=9;p.landT=0;SFX.bounce();
   const btx=Math.floor((p.x+p.w/2)/TILE);
   for(let i=0;i<room.bouncers.length;i++)if(room.bouncers[i].tx===btx)room.bouncers[i].sq=9;
   burst(p.x+p.w/2,p.y+p.h,9,PAL.gold,2,.06);}}
 if(p.dashT>0&&hv!==0)p.dashT=0;
 if(p.ground)p.gait+=Math.abs(p.vx)*.088+.004;
 else if(p.climb){}else p.gait+=.02;
 if(spikeHit(p))hurtPlayer(1,p.x+p.w/2+(p.face>0?-40:40));
 for(let i=p.trail.length-1;i>=0;i--){p.trail[i].l--;
  if(p.trail[i].l<=0){const last=p.trail.pop();if(i<p.trail.length)p.trail[i]=last;}}
 const cx=p.x+p.w/2,cy=p.y+p.h/2;
 if(cx<10&&room.exits.left)goRoom('left');else if(cx>RW*TILE-10&&room.exits.right)goRoom('right');
 else if(cy<10&&room.exits.up)goRoom('up');else if(cy>RH*TILE-10&&room.exits.down)goRoom('down');
 if(room.locked)p.x=clamp(p.x,32,RW*TILE-32-p.w);}
function doAttack(p){
 const hb=atkBox(p),fin=p.atkStage===2;
 const dmg=pDmg()+(fin?1:0),kb=fin?1.9:1;
 let hitAny=false;
 for(let i=0;i<foes.length;i++){const f=foes[i];
  if(f.dead||p.hitList.indexOf(f.uid)>=0)continue;
  if(overlap(hb,{x:f.x-HITMAG,y:f.y-HITMAG,w:f.w+HITMAG*2,h:f.h+HITMAG*2})){
   p.hitList.push(f.uid);
   const dir=p.atkDir===0?p.face:sgn(f.x+f.w/2-(p.x+p.w/2));
   hurtFoe(f,dmg,dir*kb);hitAny=true;}}
 if(boss&&!boss.dead&&p.hitList.indexOf('boss')<0&&
  overlap(hb,{x:boss.x-HITMAG,y:boss.y-HITMAG,w:boss.w+HITMAG*2,h:boss.h+HITMAG*2})){
  p.hitList.push('boss');hurtBoss(dmg);hitAny=true;}
 for(let i=projs.length-1;i>=0;i--){const q=projs[i];
  if(q.hostile&&overlap(hb,{x:q.x-q.r-4,y:q.y-q.r-4,w:q.r*2+8,h:q.r*2+8})){
   const last=projs.pop();if(i<projs.length)projs[i]=last;
   burst(q.x,q.y,6,PAL.cream,1.6);addCharge(1);SFX.hit();hitAny=true;}}
 if(p.atkDir===-1){
  const x0=Math.floor(hb.x/TILE),x1=Math.floor((hb.x+hb.w)/TILE),
   y0=Math.floor(hb.y/TILE),y1=Math.floor((hb.y+hb.h)/TILE);
  let hard=false;
  for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){const c=tchar(tx,ty);if(c==='^'||c==='B')hard=true;}
  if(hitAny||hard){pogo(fin);if(hasRelic('grip')){p.dashCd=0;p.dj=false;}}}
 if(hitAny){
  freeze=Math.max(freeze,fin?5:3);
  shake=Math.max(shake,fin?4.6:2.6);
  if(fin)flash=Math.max(flash,3);
  if(p.atkDir===0)p.vx-=p.face*(fin?2.4:1.4);}}
function sporeBurst(){const p=player,cx=p.x+p.w/2,cy=p.y+p.h/2,R=132;
 SFX.burst();shake=8;flash=5;vibe(30);burst(cx,cy,34,PAL.spore,4.2,.02);burst(cx,cy,14,PAL.cream,3,.02);
 const ring=spawnPart(cx,cy,0,0,16,PAL.glow,0,0);if(ring)ring.ring=1;
 for(let i=0;i<foes.length;i++){const f=foes[i];
  if(!f.dead&&dist(cx,cy,f.x+f.w/2,f.y+f.h/2)<R)hurtFoe(f,3+pDmg(),sgn(f.x+f.w/2-cx));}
 if(boss&&!boss.dead&&dist(cx,cy,boss.x+boss.w/2,boss.y+boss.h/2)<R+40)hurtBoss(3+pDmg());
 for(let i=projs.length-1;i>=0;i--){const q=projs[i];
  if(q.hostile&&dist(cx,cy,q.x,q.y)<R){const last=projs.pop();if(i<projs.length)projs[i]=last;burst(q.x,q.y,5,PAL.cream,1.5);}}}
function hurtPlayer(dmg,fromx){const p=player;
 if(p.inv>0||p.dashT>0||p.dead||mode!=='play')return;
 p.hp-=dmg;p.inv=96;p.hurtT=20;p.vx=(p.x+p.w/2<fromx?-1:1)*7.4;p.vy=-7;
 p.climb=false;p.dashT=0;p.wallSlide=false;p.landT=0;p.combo=0;p.comboT=0;p.atkT=0;
 freeze=6;shake=save.cfg.shake?7:0;flash=6;SFX.hurt();vibe(45);
 burst(p.x+p.w/2,p.y+p.h/2,12,PAL.danger,2.6);
 if(p.hp<=0)playerDown();}
function playerDown(){const p=player;
 if(hasRelic('second')&&run.second){run.second=false;p.hp=3;p.inv=130;flash=8;SFX.heal();
  burst(p.x+p.w/2,p.y+p.h/2,30,PAL.gold,3.5);toast('ВТОРОЕ ДЫХАНИЕ: ГРИБНИЦА ДЕРЖИТ ТЕБЯ ЗА ШЛЯПКУ');return;}
 if(DIFF[save.cfg.diff].rev){p.hp=p.max;run.spores=Math.floor(run.spores*.75);p.inv=120;
  burst(p.x+p.w/2,p.y+p.h/2,26,PAL.spore,3);SFX.fire();loadRoom(run.check,'spawn');
  toast('КОСТЁР ВЕРНУЛ ТЕБЯ. ЧЕТВЕРТЬ СПОР СГОРЕЛА.');return;}
 p.dead=true;die();}
function statHTML(gain){const t=Math.floor(run.time/60),mm=Math.floor(t/60),ss=t%60;
 return '<span>ЛОКАЦИЙ ПРОЙДЕНО</span><b>'+run.rooms+'</b><span>ТВАРЕЙ ПОВЕРЖЕНО</span><b>'+run.kills+
 '</b><span>СПОР СОБРАНО</span><b>'+run.spores+'</b><span>РЕЛИКВИЙ</span><b>'+run.relics.length+
 '</b><span>ВРЕМЯ</span><b>'+mm+':'+(ss<10?'0':'')+ss+'</b><span>МИЦЕЛИЙ</span><b>+'+gain+
 '</b><span>СЛОЖНОСТЬ</span><b>'+DIFF[save.cfg.diff].n+'</b><span>СЕМЯ</span><b>'+run.seed.toString(16).toUpperCase().slice(0,6)+'</b>';}
function die(){mode='dead';SFX.die();shake=10;burst(player.x+player.w/2,player.y+player.h/2,40,PAL.cream,3.5);
 const gain=Math.floor(run.spores*.5*DIFF[save.cfg.diff].myc);
 save.myc+=gain;save.runs++;save.best=Math.max(save.best,run.kills);persist();
 $('deadSub').textContent=pick(['ПОДПИСКА НА ЖИЗНЬ ИСТЕКЛА','ШЛЯПКА СКЛОНИЛАСЬ. ВЕЖЛИВО.','ЛЕС ПРИНЯЛ ВАС В ШТАТ. БЕЗ ЗАРПЛАТЫ.','ГРИБНИЦА ПОСТАВИЛА ГАЛОЧКУ']);
 $('deadStats').innerHTML=statHTML(gain);show('dead');}
function win(){mode='win';SFX.win();
 const gain=Math.floor(run.spores*.6*DIFF[save.cfg.diff].myc)+40+run.depth*15;
 save.myc+=gain;save.wins++;save.runs++;save.best=Math.max(save.best,run.kills);
 if(save.lore.indexOf('mother')<0)save.lore.push('mother');persist();
 $('winSub').textContent='ГЛУБИНА '+run.depth+' ПРОЙДЕНА';$('winStats').innerHTML=statHTML(gain);show('win');}
