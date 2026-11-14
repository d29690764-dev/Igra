// www/js/player.js — состояние мира, физика, Шампиньонус, бой, смерть и победа
'use strict';
const GRAV=.84,MAXFALL=14.8,ACC=1.24,FRIC=.55,AIRF=.13,RUN=4.7,JMP=-13.2,DJMP=-11.8,
 WJX=7.2,WJY=-12.6,DASHV=13,DASHT=11,DASHCD=30;
let mode='title',overlay=null,cfgFrom='title',tickN=0,freeze=0,shake=0,flash=0;
let room=null,player=null,foes=[],projs=[],drops=[],parts=[],boss=null,bossDeadT=0;
let cam={x:0,y:0},run=null,trans=0,transDir=null,transTo=null,banner=null,toastTxt='',toastT=0,roomNameT=0,UID=1;
const amb=[];for(let i=0;i<110;i++)amb.push({x:Math.random()*VW,y:Math.random()*VH,s:.2+Math.random()*.7,ph:Math.random()*99,sz:Math.random()<.25?3:2});
function makePlayer(x,y){const d=DIFF[save.cfg.diff],mx=d.hp+save.up.hp;
 return{x:x,y:y,w:20,h:34,vx:0,vy:0,face:1,ground:false,coyote:0,buf:0,dj:false,dashT:0,dashCd:0,airDash:false,
 wall:0,wallT:0,climb:false,vineLock:0,drop:0,atkT:0,atkCd:0,atkDir:0,hitList:[],inv:0,hurtT:0,hp:mx,max:mx,
 charge:0,maxCharge:9,anim:0,dead:false,trail:[],bounce:0,landT:0};}
function newRun(){run={spores:0,kills:0,rooms:0,time:0,relics:[],second:true,depth:save.depth,
 has:{dash:save.up.dash>0,djump:save.up.jump>0,burst:false},check:'0,0',seed:SEED};
 player=makePlayer(0,0);boss=null;bossDeadT=0;parts=[];projs=[];drops=[];}
function hasRelic(id){return !!(run&&run.relics.indexOf(id)>=0);}
function pDmg(){return 1+save.up.dmg+(hasRelic('sharp')?1:0);}
function luckMul(){return(1+save.up.luck*.25)*(hasRelic('greed')?1.5:1);}
function burst(x,y,n,col,pow,g){for(let i=0;i<n;i++){if(parts.length>420)break;
 const a=rnd()*TAU,sp=(pow||2)*(.3+rnd());
 parts.push({x:x,y:y,vx:Math.cos(a)*sp*2,vy:Math.sin(a)*sp*2-.8,l:16+ri(0,22),m:38,c:col||PAL.spore,s:rnd()<.3?4:2.5,g:g===undefined?.12:g});}}
function dust(x,y,n){for(let i=0;i<n;i++){if(parts.length>420)break;
 parts.push({x:x+ri(-8,8),y:y,vx:(rnd()-.5)*2.4,vy:-rnd()*1.6,l:10+ri(0,12),m:22,c:PAL.cream2,s:2.5,g:.04});}}
function updParts(){for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.x+=p.vx;p.y+=p.vy;p.vy+=p.g;p.vx*=.98;p.l--;if(p.l<=0)parts.splice(i,1);}}
function toast(t){toastTxt=t;toastT=170;}
function tchar(tx,ty){if(tx<0||ty<0||tx>=RW||ty>=RH)return '.';return room.grid[ty][tx];}
function tileAtPx(x,y){return tchar(Math.floor(x/TILE),Math.floor(y/TILE));}
function safeSpawn(sx,sy){const offs=[-48,48,-80,80,-112,112,0];
 for(let i=0;i<offs.length;i++){const x=sx+offs[i],tx=Math.floor(x/TILE),ty=Math.floor(sy/TILE),c=tchar(tx,ty);
  if((c==='#'||c==='=')&&tchar(tx,ty-1)==='.'&&tchar(tx,ty-2)==='.')return x;}return sx;}
function solidTile(tx,ty,e){if(tx<0||ty<0||tx>=RW||ty>=RH)return false;const c=room.grid[ty][tx];
 if(c==='G')return !(e&&e.dashT>0);return c==='#'||c==='X';}
function moveX(e){e.x+=e.vx;const y0=Math.floor(e.y/TILE),y1=Math.floor((e.y+e.h-1)/TILE);
 if(e.vx>0){const tx=Math.floor((e.x+e.w-1)/TILE);for(let ty=y0;ty<=y1;ty++)if(solidTile(tx,ty,e)){e.x=tx*TILE-e.w;e.vx=0;return 1;}}
 else if(e.vx<0){const tx=Math.floor(e.x/TILE);for(let ty=y0;ty<=y1;ty++)if(solidTile(tx,ty,e)){e.x=(tx+1)*TILE;e.vx=0;return -1;}}
 return 0;}
function moveY(e){const pb=e.y+e.h;e.y+=e.vy;e.bounce=0;
 const x0=Math.floor(e.x/TILE),x1=Math.floor((e.x+e.w-1)/TILE);
 if(e.vy>0){const ty=Math.floor((e.y+e.h-1)/TILE);
  for(let tx=x0;tx<=x1;tx++){const c=tchar(tx,ty),one=(c==='='||c==='B');
   if(solidTile(tx,ty,e)||(one&&pb<=ty*TILE+6&&!(e.drop>0))){e.y=ty*TILE-e.h;e.vy=0;if(c==='B')e.bounce=1;return 1;}}}
 else if(e.vy<0){const ty=Math.floor(e.y/TILE);for(let tx=x0;tx<=x1;tx++)if(solidTile(tx,ty,e)){e.y=(ty+1)*TILE;e.vy=0;return -1;}}
 return 0;}
function overlap(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;}
function spikeHit(e){const x0=Math.floor(e.x/TILE),x1=Math.floor((e.x+e.w-1)/TILE),y0=Math.floor(e.y/TILE),y1=Math.floor((e.y+e.h-1)/TILE);
 for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++)if(tchar(tx,ty)==='^')return true;return false;}
function addCharge(n){player.charge=clamp(player.charge+n*(hasRelic('symb')?2:1),0,player.maxCharge);}
function atkBox(p){const r=Math.round(46*(hasRelic('reach')?1.4:1));
 if(p.atkDir===1)return{x:p.x-14,y:p.y-r,w:p.w+28,h:r+8};
 if(p.atkDir===-1)return{x:p.x-14,y:p.y+p.h-4,w:p.w+28,h:r+4};
 return{x:p.face>0?p.x+p.w-4:p.x-r+4,y:p.y+2,w:r,h:28};}
function pogo(){const p=player;p.vy=-13;p.dj=false;p.airDash=false;p.dashCd=Math.min(p.dashCd,6);SFX.bounce();dust(p.x+p.w/2,p.y+p.h,5);}
function heroFrameName(p){
 if(p.hurtT>0)return 'hurt0';
 if(p.atkT>0){const i=clamp(2-Math.floor(p.atkT/3),0,2);return (p.atkDir===1?'atkU':(p.atkDir===-1?'atkD':'atkS'))+i;}
 if(p.dashT>0)return 'dash0';
 if(p.climb)return 'climb'+(Math.floor(p.anim/6)%4);
 if(!p.ground)return p.vy<0?'jump0':'fall0';
 if(p.landT>0)return 'land0';
 if(Math.abs(p.vx)>.6)return 'run'+(Math.floor(p.anim/4)%8);
 return 'idle'+(Math.floor(p.anim/16)%4);}
function updPlayer(){const p=player;p.anim++;
 if(p.dashCd>0)p.dashCd--;if(p.atkCd>0)p.atkCd--;if(p.inv>0)p.inv--;if(p.hurtT>0)p.hurtT--;
 if(p.wallT>0)p.wallT--;if(p.drop>0)p.drop--;if(p.vineLock>0)p.vineLock--;if(p.landT>0)p.landT--;
 const ax=(BTN.right?1:0)-(BTN.left?1:0);
 if(ax!==0&&p.dashT<=0&&p.wallT<=0)p.face=ax;
 if(EDGE.dash&&run.has.dash&&p.dashCd<=0&&p.dashT<=0&&(p.ground||!p.airDash)){
  p.dashT=DASHT;p.dashCd=Math.round(DASHCD*(hasRelic('light')?.5:1));if(!p.ground)p.airDash=true;
  p.climb=false;p.vineLock=14;p.vy=0;p.vx=p.face*DASHV;SFX.dash();vibe(12);burst(p.x+p.w/2,p.y+p.h/2,8,PAL.leaf,1.6,0);}
 if(p.dashT>0){p.dashT--;p.vx=p.face*DASHV;p.vy=0;p.trail.push({x:p.x,y:p.y,f:p.face,l:9});
  if(hasRelic('thorn')){const hb={x:p.x-8,y:p.y-4,w:p.w+16,h:p.h+8};
   for(let i=0;i<foes.length;i++){const f=foes[i];if(!f.dead&&f.iframe<=0&&overlap(hb,f)){f.iframe=14;hurtFoe(f,2,p.face);}}}
  if(p.dashT===0)p.vx*=.42;}
 else{const onVine=tileAtPx(p.x+p.w/2,p.y+p.h*.5)==='~'||tileAtPx(p.x+p.w/2,p.y+p.h-4)==='~';
  if(onVine&&(BTN.up||BTN.down)&&p.vineLock<=0){if(!p.climb)p.vy=0;p.climb=true;}
  if(!onVine)p.climb=false;
  if(p.climb){p.vy=(BTN.down?4.2:0)-(BTN.up?4.2:0);p.vx=ax*2.6;p.dj=false;p.airDash=false;
   if(EDGE.jump){p.climb=false;p.vineLock=14;p.vy=JMP*.9;p.vx=ax*4.8;SFX.jump();}
   if(rnd()<.12)burst(p.x+p.w/2,p.y+ri(0,p.h),1,PAL.spore,.5,.02);}
  else{const a=p.ground?ACC:ACC*.72;
   if(ax!==0&&p.wallT<=0)p.vx+=ax*a;else if(p.ground)p.vx*=1-FRIC;else p.vx*=1-AIRF;
   p.vx=clamp(p.vx,-RUN,RUN);p.vy+=GRAV;
   if(tileAtPx(p.x+p.w/2,p.y+p.h*.6)==='U'){p.vy-=1.56;if(p.vy<-7)p.vy=-7;p.dj=false;p.airDash=false;
    if(rnd()<.3)burst(p.x+p.w/2+ri(-10,10),p.y+p.h,1,PAL.glow,.4,-.04);}
   if(p.vy>MAXFALL)p.vy=MAXFALL;
   if(!p.ground&&p.wall!==0&&ax===p.wall&&p.vy>0){p.vy=Math.min(p.vy,3);if(rnd()<.25)dust(p.x+(p.wall>0?p.w:0),p.y+p.h*.6,1);}
   if(EDGE.jump)p.buf=7;
   if(p.buf>0)p.buf--;if(p.coyote>0)p.coyote--;
   if(p.buf>0){
    if(p.ground&&BTN.down&&tchar(Math.floor((p.x+p.w/2)/TILE),Math.floor((p.y+p.h)/TILE))==='='){p.drop=10;p.ground=false;p.buf=0;p.y+=4;}
    else if(p.ground||p.coyote>0){p.vy=JMP;p.ground=false;p.coyote=0;p.buf=0;p.dj=false;SFX.jump();dust(p.x+p.w/2,p.y+p.h,6);}
    else if(p.wall!==0){p.vy=WJY;p.vx=-p.wall*WJX;p.face=-p.wall;p.wallT=11;p.buf=0;p.dj=false;SFX.wall();SFX.jump();dust(p.x+(p.wall>0?p.w:0),p.y+p.h*.5,6);}
    else if(run.has.djump&&!p.dj){p.vy=DJMP;p.dj=true;p.buf=0;SFX.djump();burst(p.x+p.w/2,p.y+p.h,12,PAL.leaf,1.5,.04);}}
   if(!BTN.jump&&p.vy<-4.4)p.vy*=.52;}}
 if(EDGE.atk&&p.atkCd<=0){p.atkT=9;p.atkCd=17;p.hitList=[];
  p.atkDir=BTN.up?1:((!p.ground&&BTN.down&&!p.climb)?-1:0);SFX.slash();}
 if(p.atkT>0){p.atkT--;doAttack(p);}
 if(EDGE.spec){if(!run.has.burst){SFX.lock();toast('ЧИХАНИЕ ГРИБНИЦЫ ЕЩЁ НЕ ПРОСНУЛОСЬ');}
  else if(p.charge<3){SFX.lock();toast('НУЖНО 3 ЗАРЯДА СПОР');}else{p.charge-=3;sporeBurst();}}
 const wasG=p.ground,wasVy=p.vy;p.wall=moveX(p);
 if(p.wall===0){if(solidTile(Math.floor((p.x+p.w)/TILE),Math.floor((p.y+p.h*.5)/TILE),p))p.wall=1;
  else if(solidTile(Math.floor((p.x-1)/TILE),Math.floor((p.y+p.h*.5)/TILE),p))p.wall=-1;}
 const hv=moveY(p);p.ground=hv===1;
 if(p.ground){if(!wasG){dust(p.x+p.w/2,p.y+p.h,5);if(wasVy>8){p.landT=8;shake=Math.max(shake,2);}}
  p.coyote=6;p.dj=false;p.airDash=false;
  if(p.bounce){p.vy=-19.2;p.ground=false;SFX.bounce();
   const btx=Math.floor((p.x+p.w/2)/TILE);
   for(let i=0;i<room.bouncers.length;i++)if(room.bouncers[i].tx===btx)room.bouncers[i].sq=9;
   burst(p.x+p.w/2,p.y+p.h,10,PAL.gold,2,.06);}}
 if(p.dashT>0&&hv!==0)p.dashT=0;
 if(spikeHit(p))hurtPlayer(1,p.x+p.w/2+(p.face>0?-40:40));
 for(let i=p.trail.length-1;i>=0;i--){p.trail[i].l--;if(p.trail[i].l<=0)p.trail.splice(i,1);}
 const cx=p.x+p.w/2,cy=p.y+p.h/2;
 if(cx<10&&room.exits.left)goRoom('left');else if(cx>RW*TILE-10&&room.exits.right)goRoom('right');
 else if(cy<10&&room.exits.up)goRoom('up');else if(cy>RH*TILE-10&&room.exits.down)goRoom('down');
 if(room.locked)p.x=clamp(p.x,32,RW*TILE-32-p.w);}
function doAttack(p){const hb=atkBox(p);let hitAny=false;
 for(let i=0;i<foes.length;i++){const f=foes[i];if(f.dead||p.hitList.indexOf(f.uid)>=0)continue;
  if(overlap(hb,f)){p.hitList.push(f.uid);hurtFoe(f,pDmg(),p.atkDir===0?p.face:0);hitAny=true;}}
 if(boss&&!boss.dead&&p.hitList.indexOf('boss')<0&&overlap(hb,boss)){p.hitList.push('boss');hurtBoss(pDmg());hitAny=true;}
 for(let i=projs.length-1;i>=0;i--){const q=projs[i];
  if(q.hostile&&overlap(hb,{x:q.x-q.r,y:q.y-q.r,w:q.r*2,h:q.r*2})){projs.splice(i,1);burst(q.x,q.y,6,PAL.cream,1.6);addCharge(1);SFX.hit();hitAny=true;}}
 if(p.atkDir===-1){const x0=Math.floor(hb.x/TILE),x1=Math.floor((hb.x+hb.w)/TILE),y0=Math.floor(hb.y/TILE),y1=Math.floor((hb.y+hb.h)/TILE);
  let hard=false;for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){const c=tchar(tx,ty);if(c==='^'||c==='B')hard=true;}
  if(hitAny||hard){pogo();if(hasRelic('grip')){p.dashCd=0;p.dj=false;}}}
 if(hitAny&&p.atkDir===0)p.vx-=p.face*1.4;}
function sporeBurst(){const p=player,cx=p.x+p.w/2,cy=p.y+p.h/2,R=116;
 SFX.burst();shake=8;flash=5;vibe(30);burst(cx,cy,40,PAL.spore,4.2,.02);burst(cx,cy,18,PAL.cream,3,.02);
 parts.push({x:cx,y:cy,vx:0,vy:0,l:16,m:16,c:PAL.glow,s:0,g:0,ring:1});
 for(let i=0;i<foes.length;i++){const f=foes[i];if(!f.dead&&dist(cx,cy,f.x+f.w/2,f.y+f.h/2)<R)hurtFoe(f,3+pDmg(),sgn(f.x+f.w/2-cx));}
 if(boss&&!boss.dead&&dist(cx,cy,boss.x+boss.w/2,boss.y+boss.h/2)<R+36)hurtBoss(3+pDmg());
 for(let i=projs.length-1;i>=0;i--){const q=projs[i];if(q.hostile&&dist(cx,cy,q.x,q.y)<R){projs.splice(i,1);burst(q.x,q.y,5,PAL.cream,1.5);}}}
function hurtPlayer(dmg,fromx){const p=player;if(p.inv>0||p.dashT>0||p.dead||mode!=='play')return;
 p.hp-=dmg;p.inv=74;p.hurtT=18;p.vx=(p.x+p.w/2<fromx?-1:1)*6.6;p.vy=-7;p.climb=false;p.dashT=0;
 freeze=6;shake=save.cfg.shake?7:0;flash=6;SFX.hurt();vibe(45);burst(p.x+p.w/2,p.y+p.h/2,14,PAL.danger,2.6);
 if(p.hp<=0)playerDown();}
function playerDown(){const p=player;
 if(hasRelic('second')&&run.second){run.second=false;p.hp=3;p.inv=120;flash=8;SFX.heal();
  burst(p.x+p.w/2,p.y+p.h/2,34,PAL.gold,3.5);toast('ВТОРОЕ ДЫХАНИЕ: ГРИБНИЦА ДЕРЖИТ ТЕБЯ ЗА ШЛЯПКУ');return;}
 if(DIFF[save.cfg.diff].rev){p.hp=p.max;run.spores=Math.floor(run.spores*.75);p.inv=110;
  burst(p.x+p.w/2,p.y+p.h/2,28,PAL.spore,3);SFX.fire();loadRoom(run.check,'spawn');
  toast('КОСТЁР ВЕРНУЛ ТЕБЯ. ЧЕТВЕРТЬ СПОР СГОРЕЛА.');return;}
 p.dead=true;die();}
function statHTML(gain){const t=Math.floor(run.time/60),mm=Math.floor(t/60),ss=t%60;
 return '<span>ЛОКАЦИЙ ПРОЙДЕНО</span><b>'+run.rooms+'</b><span>ТВАРЕЙ ПОВЕРЖЕНО</span><b>'+run.kills+
 '</b><span>СПОР СОБРАНО</span><b>'+run.spores+'</b><span>РЕЛИКВИЙ</span><b>'+run.relics.length+
 '</b><span>ВРЕМЯ</span><b>'+mm+':'+(ss<10?'0':'')+ss+'</b><span>МИЦЕЛИЙ</span><b>+'+gain+
 '</b><span>СЛОЖНОСТЬ</span><b>'+DIFF[save.cfg.diff].n+'</b><span>СЕМЯ</span><b>'+run.seed.toString(16).toUpperCase().slice(0,6)+'</b>';}
function die(){mode='dead';SFX.die();shake=10;burst(player.x+player.w/2,player.y+player.h/2,46,PAL.cream,3.5);
 const gain=Math.floor(run.spores*.5*DIFF[save.cfg.diff].myc);
 save.myc+=gain;save.runs++;save.best=Math.max(save.best,run.kills);persist();
 $('deadSub').textContent=pick(['ПОДПИСКА НА ЖИЗНЬ ИСТЕКЛА','ШЛЯПКА СКЛОНИЛАСЬ. ВЕЖЛИВО.','ЛЕС ПРИНЯЛ ВАС В ШТАТ. БЕЗ ЗАРПЛАТЫ.','ГРИБНИЦА ПОСТАВИЛА ГАЛОЧКУ']);
 $('deadStats').innerHTML=statHTML(gain);show('dead');}
function win(){mode='win';SFX.win();
 const gain=Math.floor(run.spores*.6*DIFF[save.cfg.diff].myc)+40+run.depth*15;
 save.myc+=gain;save.wins++;save.runs++;save.best=Math.max(save.best,run.kills);
 if(save.lore.indexOf('mother')<0)save.lore.push('mother');persist();
 $('winSub').textContent='ГЛУБИНА '+run.depth+' ПРОЙДЕНА';$('winStats').innerHTML=statHTML(gain);show('win');}
