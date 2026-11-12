// www/js/player.js
// Состояние мира, физика тайлов, шампиньон в плаще, серп, пого, рывок,
// споровый взрыв, урон, возрождение, смерть и победа.
'use strict';
const GRAV=0.42,MAXFALL=7.4,ACC=0.62,FRIC=0.55,AIRF=0.13,RUN=2.35,JMP=-6.6,DJMP=-5.9,
      WJX=3.6,WJY=-6.3,DASHV=6.5,DASHT=11,DASHCD=30;
let mode='title',overlay=null,cfgFrom='title',tickN=0,freeze=0,shake=0,flash=0;
let room=null,player=null,foes=[],projs=[],drops=[],parts=[],boss=null,bossDeadT=0;
let cam={x:0,y:0},run=null,trans=0,transDir=null,transTo=null,banner=null,toastTxt='',toastT=0,roomNameT=0,UID=1;
const amb=[];for(let i=0;i<80;i++)amb.push({x:Math.random()*VW,y:Math.random()*VH,s:0.15+Math.random()*0.5,ph:Math.random()*99,sz:Math.random()<0.2?2:1});
function makePlayer(x,y){const d=DIFF[save.cfg.diff],mx=d.hp+save.up.hp;
 return{x:x,y:y,w:10,h:17,vx:0,vy:0,face:1,ground:false,coyote:0,buf:0,dj:false,dashT:0,dashCd:0,airDash:false,
 wall:0,wallT:0,climb:false,vineLock:0,drop:0,atkT:0,atkCd:0,atkDir:0,hitList:[],inv:0,hurtT:0,hp:mx,max:mx,
 charge:0,maxCharge:9,anim:0,dead:false,trail:[],bounce:0};}
function newRun(){run={spores:0,kills:0,rooms:0,time:0,relics:[],second:true,depth:save.depth,
 has:{dash:save.up.dash>0,djump:save.up.jump>0,burst:false},check:'0,0',seed:SEED};
 player=makePlayer(0,0);boss=null;bossDeadT=0;parts=[];projs=[];drops=[];}
function hasRelic(id){return !!(run&&run.relics.indexOf(id)>=0);}
function pDmg(){return 1+save.up.dmg+(hasRelic('sharp')?1:0);}
function luckMul(){return(1+save.up.luck*0.25)*(hasRelic('greed')?1.5:1);}
function burst(x,y,n,col,pow,g){for(let i=0;i<n;i++){if(parts.length>340)break;
 const a=rnd()*6.283,sp=(pow||2)*(0.3+rnd());
 parts.push({x:x,y:y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-0.4,l:16+ri(0,20),m:36,c:col||G,s:rnd()<0.3?2:1,g:g===undefined?0.06:g});}}
function dust(x,y,n){for(let i=0;i<n;i++){if(parts.length>340)break;
 parts.push({x:x+ri(-4,4),y:y,vx:(rnd()-0.5)*1.2,vy:-rnd()*0.8,l:10+ri(0,10),m:20,c:W,s:1,g:0.02});}}
function updParts(){for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.x+=p.vx;p.y+=p.vy;p.vy+=p.g;p.vx*=0.98;p.l--;if(p.l<=0)parts.splice(i,1);}}
function toast(t){toastTxt=t;toastT=150;}
function tchar(tx,ty){if(tx<0||ty<0||tx>=RW||ty>=RH)return '.';return room.grid[ty][tx];}
function tileAtPx(x,y){return tchar(Math.floor(x/TILE),Math.floor(y/TILE));}
function safeSpawn(sx,sy){const offs=[-24,24,-40,40,-56,56,0];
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
   if(solidTile(tx,ty,e)||(one&&pb<=ty*TILE+3&&!(e.drop>0))){e.y=ty*TILE-e.h;e.vy=0;if(c==='B')e.bounce=1;return 1;}}}
 else if(e.vy<0){const ty=Math.floor(e.y/TILE);for(let tx=x0;tx<=x1;tx++)if(solidTile(tx,ty,e)){e.y=(ty+1)*TILE;e.vy=0;return -1;}}
 return 0;}
function overlap(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;}
function spikeHit(e){const x0=Math.floor(e.x/TILE),x1=Math.floor((e.x+e.w-1)/TILE),y0=Math.floor(e.y/TILE),y1=Math.floor((e.y+e.h-1)/TILE);
 for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++)if(tchar(tx,ty)==='^')return true;return false;}
function addCharge(n){player.charge=clamp(player.charge+n*(hasRelic('symb')?2:1),0,player.maxCharge);}
function atkBox(p){const r=Math.round(22*(hasRelic('reach')?1.4:1));
 if(p.atkDir===1)return{x:p.x-7,y:p.y-r,w:p.w+14,h:r+4};
 if(p.atkDir===-1)return{x:p.x-7,y:p.y+p.h-2,w:p.w+14,h:r+2};
 return{x:p.face>0?p.x+p.w-2:p.x-r+2,y:p.y+1,w:r,h:14};}
function pogo(){const p=player;p.vy=-6.5;p.dj=false;p.airDash=false;p.dashCd=Math.min(p.dashCd,6);SFX.bounce();dust(p.x+p.w/2,p.y+p.h,4);}
function updPlayer(){const p=player;p.anim++;
 if(p.dashCd>0)p.dashCd--;if(p.atkCd>0)p.atkCd--;if(p.inv>0)p.inv--;if(p.hurtT>0)p.hurtT--;
 if(p.wallT>0)p.wallT--;if(p.drop>0)p.drop--;if(p.vineLock>0)p.vineLock--;
 const ax=(BTN.right?1:0)-(BTN.left?1:0);
 if(ax!==0&&p.dashT<=0&&p.wallT<=0)p.face=ax;
 if(EDGE.dash&&run.has.dash&&p.dashCd<=0&&p.dashT<=0&&(p.ground||!p.airDash)){
  p.dashT=DASHT;p.dashCd=Math.round(DASHCD*(hasRelic('light')?0.5:1));if(!p.ground)p.airDash=true;
  p.climb=false;p.vineLock=14;p.vy=0;p.vx=p.face*DASHV;SFX.dash();vibe(12);burst(p.x+p.w/2,p.y+p.h/2,7,G,1.6,0);}
 if(p.dashT>0){p.dashT--;p.vx=p.face*DASHV;p.vy=0;p.trail.push({x:p.x,y:p.y,f:p.face,l:9});
  if(hasRelic('thorn')){const hb={x:p.x-4,y:p.y-2,w:p.w+8,h:p.h+4};
   for(let i=0;i<foes.length;i++){const f=foes[i];if(!f.dead&&f.iframe<=0&&overlap(hb,f)){f.iframe=14;hurtFoe(f,2,p.face);}}}
  if(p.dashT===0)p.vx*=0.42;}
 else{const onVine=tileAtPx(p.x+p.w/2,p.y+p.h*0.5)==='~'||tileAtPx(p.x+p.w/2,p.y+p.h-2)==='~';
  if(onVine&&(BTN.up||BTN.down)&&p.vineLock<=0){if(!p.climb)p.vy=0;p.climb=true;}
  if(!onVine)p.climb=false;
  if(p.climb){p.vy=(BTN.down?2.1:0)-(BTN.up?2.1:0);p.vx=ax*1.3;p.dj=false;p.airDash=false;
   if(EDGE.jump){p.climb=false;p.vineLock=14;p.vy=JMP*0.9;p.vx=ax*2.4;SFX.jump();}
   if(rnd()<0.12)burst(p.x+p.w/2,p.y+ri(0,p.h),1,G,0.5,0.01);}
  else{const a=p.ground?ACC:ACC*0.72;
   if(ax!==0&&p.wallT<=0)p.vx+=ax*a;else if(p.ground)p.vx*=1-FRIC;else p.vx*=1-AIRF;
   p.vx=clamp(p.vx,-RUN,RUN);p.vy+=GRAV;
   if(tileAtPx(p.x+p.w/2,p.y+p.h*0.6)==='U'){p.vy-=0.78;if(p.vy<-3.5)p.vy=-3.5;p.dj=false;p.airDash=false;
    if(rnd()<0.3)burst(p.x+p.w/2+ri(-5,5),p.y+p.h,1,G,0.4,-0.02);}
   if(p.vy>MAXFALL)p.vy=MAXFALL;
   if(!p.ground&&p.wall!==0&&ax===p.wall&&p.vy>0){p.vy=Math.min(p.vy,1.5);if(rnd()<0.25)dust(p.x+(p.wall>0?p.w:0),p.y+p.h*0.6,1);}
   if(EDGE.jump)p.buf=7;
   if(p.buf>0)p.buf--;if(p.coyote>0)p.coyote--;
   if(p.buf>0){
    if(p.ground&&BTN.down&&tchar(Math.floor((p.x+p.w/2)/TILE),Math.floor((p.y+p.h)/TILE))==='='){p.drop=10;p.ground=false;p.buf=0;p.y+=2;}
    else if(p.ground||p.coyote>0){p.vy=JMP;p.ground=false;p.coyote=0;p.buf=0;p.dj=false;SFX.jump();dust(p.x+p.w/2,p.y+p.h,5);}
    else if(p.wall!==0){p.vy=WJY;p.vx=-p.wall*WJX;p.face=-p.wall;p.wallT=11;p.buf=0;p.dj=false;SFX.wall();SFX.jump();dust(p.x+(p.wall>0?p.w:0),p.y+p.h*0.5,5);}
    else if(run.has.djump&&!p.dj){p.vy=DJMP;p.dj=true;p.buf=0;SFX.djump();burst(p.x+p.w/2,p.y+p.h,9,G,1.5,0.02);}}
   if(!BTN.jump&&p.vy<-2.2)p.vy*=0.52;}}
 if(EDGE.atk&&p.atkCd<=0){p.atkT=9;p.atkCd=17;p.hitList=[];
  p.atkDir=BTN.up?1:((!p.ground&&BTN.down&&!p.climb)?-1:0);SFX.slash();}
 if(p.atkT>0){p.atkT--;doAttack(p);}
 if(EDGE.spec){if(!run.has.burst){SFX.lock();toast('СПОРОВЫЙ ВЗРЫВ ЕЩЁ НЕ ПРОБУЖДЁН');}
  else if(p.charge<3){SFX.lock();toast('НУЖНО 3 ЗАРЯДА СПОР');}else{p.charge-=3;sporeBurst();}}
 const wasG=p.ground;p.wall=moveX(p);
 if(p.wall===0){if(solidTile(Math.floor((p.x+p.w)/TILE),Math.floor((p.y+p.h*0.5)/TILE),p))p.wall=1;
  else if(solidTile(Math.floor((p.x-1)/TILE),Math.floor((p.y+p.h*0.5)/TILE),p))p.wall=-1;}
 const hv=moveY(p);p.ground=hv===1;
 if(p.ground){if(!wasG)dust(p.x+p.w/2,p.y+p.h,4);p.coyote=6;p.dj=false;p.airDash=false;
  if(p.bounce){p.vy=-9.6;p.ground=false;SFX.bounce();
   const btx=Math.floor((p.x+p.w/2)/TILE);
   for(let i=0;i<room.bouncers.length;i++)if(room.bouncers[i].tx===btx)room.bouncers[i].sq=9;
   burst(p.x+p.w/2,p.y+p.h,8,G,2,0.03);}}
 if(p.dashT>0&&hv!==0)p.dashT=0;
 if(spikeHit(p))hurtPlayer(1,p.x+p.w/2+(p.face>0?-20:20));
 for(let i=p.trail.length-1;i>=0;i--){p.trail[i].l--;if(p.trail[i].l<=0)p.trail.splice(i,1);}
 const cx=p.x+p.w/2,cy=p.y+p.h/2;
 if(cx<5&&room.exits.left)goRoom('left');else if(cx>RW*TILE-5&&room.exits.right)goRoom('right');
 else if(cy<5&&room.exits.up)goRoom('up');else if(cy>RH*TILE-5&&room.exits.down)goRoom('down');
 if(room.locked)p.x=clamp(p.x,16,RW*TILE-16-p.w);}
function doAttack(p){const hb=atkBox(p);let hitAny=false;
 for(let i=0;i<foes.length;i++){const f=foes[i];if(f.dead||p.hitList.indexOf(f.uid)>=0)continue;
  if(overlap(hb,f)){p.hitList.push(f.uid);hurtFoe(f,pDmg(),p.atkDir===0?p.face:0);hitAny=true;}}
 if(boss&&!boss.dead&&p.hitList.indexOf('boss')<0&&overlap(hb,boss)){p.hitList.push('boss');hurtBoss(pDmg());hitAny=true;}
 for(let i=projs.length-1;i>=0;i--){const q=projs[i];
  if(q.hostile&&overlap(hb,{x:q.x-q.r,y:q.y-q.r,w:q.r*2,h:q.r*2})){projs.splice(i,1);burst(q.x,q.y,5,W,1.6);addCharge(1);SFX.hit();hitAny=true;}}
 if(p.atkDir===-1){const x0=Math.floor(hb.x/TILE),x1=Math.floor((hb.x+hb.w)/TILE),y0=Math.floor(hb.y/TILE),y1=Math.floor((hb.y+hb.h)/TILE);
  let hard=false;for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){const c=tchar(tx,ty);if(c==='^'||c==='B')hard=true;}
  if(hitAny||hard){pogo();if(hasRelic('grip')){p.dashCd=0;p.dj=false;}}}
 if(hitAny&&p.atkDir===0)p.vx-=p.face*0.7;}
function sporeBurst(){const p=player,cx=p.x+p.w/2,cy=p.y+p.h/2,R=58;
 SFX.burst();shake=7;flash=5;vibe(30);burst(cx,cy,34,G,4.2,0.01);burst(cx,cy,14,W,3,0.01);
 parts.push({x:cx,y:cy,vx:0,vy:0,l:14,m:14,c:G,s:0,g:0,ring:1});
 for(let i=0;i<foes.length;i++){const f=foes[i];if(!f.dead&&dist(cx,cy,f.x+f.w/2,f.y+f.h/2)<R)hurtFoe(f,3+pDmg(),sgn(f.x+f.w/2-cx));}
 if(boss&&!boss.dead&&dist(cx,cy,boss.x+boss.w/2,boss.y+boss.h/2)<R+18)hurtBoss(3+pDmg());
 for(let i=projs.length-1;i>=0;i--){const q=projs[i];if(q.hostile&&dist(cx,cy,q.x,q.y)<R){projs.splice(i,1);burst(q.x,q.y,4,W,1.5);}}}
function hurtPlayer(dmg,fromx){const p=player;if(p.inv>0||p.dashT>0||p.dead||mode!=='play')return;
 p.hp-=dmg;p.inv=74;p.hurtT=18;p.vx=(p.x+p.w/2<fromx?-1:1)*3.3;p.vy=-3.5;p.climb=false;p.dashT=0;
 freeze=6;shake=save.cfg.shake?6:0;flash=6;SFX.hurt();vibe(45);burst(p.x+p.w/2,p.y+p.h/2,12,W,2.6);
 if(p.hp<=0)playerDown();}
function playerDown(){const p=player;
 if(hasRelic('second')&&run.second){run.second=false;p.hp=3;p.inv=120;flash=8;SFX.heal();
  burst(p.x+p.w/2,p.y+p.h/2,30,G,3.5);toast('ВТОРОЕ ДЫХАНИЕ: ГРИБНИЦА ДЕРЖИТ ТЕБЯ');return;}
 if(DIFF[save.cfg.diff].rev){p.hp=p.max;run.spores=Math.floor(run.spores*0.75);p.inv=110;
  burst(p.x+p.w/2,p.y+p.h/2,26,G,3);SFX.fire();loadRoom(run.check,'spawn');
  toast('КОСТЁР ВЕРНУЛ ТЕБЯ. ЧЕТВЕРТЬ СПОР СГОРЕЛА.');return;}
 p.dead=true;die();}
function statHTML(gain){const t=Math.floor(run.time/60),mm=Math.floor(t/60),ss=t%60;
 return '<span>ЛОКАЦИЙ ПРОЙДЕНО</span><b>'+run.rooms+'</b><span>ТВАРЕЙ ПОВЕРЖЕНО</span><b>'+run.kills+
 '</b><span>СПОР СОБРАНО</span><b>'+run.spores+'</b><span>РЕЛИКВИЙ</span><b>'+run.relics.length+
 '</b><span>ВРЕМЯ</span><b>'+mm+':'+(ss<10?'0':'')+ss+'</b><span>МИЦЕЛИЙ</span><b>+'+gain+
 '</b><span>СЛОЖНОСТЬ</span><b>'+DIFF[save.cfg.diff].n+'</b><span>СЕМЯ</span><b>'+run.seed.toString(16).toUpperCase().slice(0,6)+'</b>';}
function die(){mode='dead';SFX.die();shake=9;burst(player.x+player.w/2,player.y+player.h/2,40,W,3.5);
 const gain=Math.floor(run.spores*0.5*DIFF[save.cfg.diff].myc);
 save.myc+=gain;save.runs++;save.best=Math.max(save.best,run.kills);persist();
 $('deadSub').textContent=pick(['ГНИЛЬ ПРИНЯЛА ТЕБЯ','ШЛЯПКА СКЛОНИЛАСЬ','ЛЕС ЗАБРАЛ СВОЁ']);
 $('deadStats').innerHTML=statHTML(gain);show('dead');}
function win(){mode='win';SFX.win();
 const gain=Math.floor(run.spores*0.6*DIFF[save.cfg.diff].myc)+40+run.depth*15;
 save.myc+=gain;save.wins++;save.runs++;save.best=Math.max(save.best,run.kills);persist();
 $('winSub').textContent='ГЛУБИНА '+run.depth+' ПРОЙДЕНА';$('winStats').innerHTML=statHTML(gain);show('win');}
