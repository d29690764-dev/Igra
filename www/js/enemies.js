// www/js/enemies.js — крупные читаемые твари (×1.6), спокойные скорости, долгие замахи,
// честный контакт по внутреннему контуру, безопасный вход в комнату, мини-босс и Матерь.
'use strict';
const FOE={
 crawler:{w:42,h:22,hp:2,sp:2},
 hopper:{w:40,h:42,hp:3,sp:4},
 spitter:{w:42,h:52,hp:3,sp:3},
 brute:{w:70,h:80,hp:9,sp:8},
 flyer:{w:34,h:27,hp:2,sp:3},
 stump:{w:78,h:90,hp:30,sp:26}};
FOE_SIZE.crawler=[42,22];FOE_SIZE.hopper=[40,42];FOE_SIZE.spitter=[42,52];
FOE_SIZE.brute=[70,80];FOE_SIZE.flyer=[34,27];FOE_SIZE.stump=[78,90];
const AMANITA={hopper:1,spitter:1,brute:1};
const TOUCH_INSET=5;
function ensureRun(){if(!run)return;
 if(!run.owned)run.owned=run.relics.slice();
 if(!run.notches)run.notches=3+(save.met.notchBonus|0);
 if(!run.slowT)run.slowT=0;
 if(!run.chain)run.chain=0;
 if(!run.bestChain)run.bestChain=0;}
function notchCost(id){const r=RELICS.filter(function(q){return q.id===id;})[0];return r?r.cost:1;}
function usedNotches(){if(!run)return 0;let n=0;for(let i=0;i<run.relics.length;i++)n+=notchCost(run.relics[i]);return n;}
function canEquip(id){return usedNotches()+notchCost(id)<=run.notches;}
function equipCharm(id){ensureRun();
 if(run.relics.indexOf(id)>=0)return false;
 if(!canEquip(id))return false;
 run.relics.push(id);if(id==='shell'){player.max++;player.hp=Math.min(player.max,player.hp+1);}
 questProgress('equip',run.relics.length,true);return true;}
function unequipCharm(id){ensureRun();const i=run.relics.indexOf(id);if(i<0)return false;
 run.relics.splice(i,1);
 if(id==='shell'){player.max=Math.max(1,player.max-1);player.hp=Math.min(player.hp,player.max);}
 questProgress('equip',run.relics.length,true);return true;}
function spawnFoe(type,x,y,i,opt){const d=FOE[type],m=DIFF[save.cfg.diff];
 opt=opt||{};const elite=!!opt.elite,variant=opt.variant||null;
 let hp=Math.max(1,Math.round(d.hp*m.ehp*(1+(run.depth-1)*.12)));
 if(elite)hp=Math.round(hp*2.2);
 if(variant==='mine')hp=Math.max(1,Math.round(hp*.8));
 const sc=elite?1.22:1;
 return{uid:UID++,type:type,i:i,x:x-d.w*sc/2,y:y-d.h*sc,w:Math.round(d.w*sc),h:Math.round(d.h*sc),
 vx:0,vy:0,hp:hp,mhp:hp,face:rnd()<.5?-1:1,elite:elite,variant:variant,
 t:ri(0,60),st:0,tt:ri(40,90),tt2:0,flash:0,iframe:0,dead:false,ground:false,wall:0,bounce:0,drop:0,dashT:0,
 seed:ri(0,999),anim:ri(0,30),agro:0};}
function foeFrame(f){
 if(f.type==='stump')return 'stump'+(f.st===1?2:(f.st===2?3:(f.st===4?4:(f.st===5?5:Math.floor(f.anim/22)%2))));
 if(f.type==='crawler')return 'crawler'+(Math.floor(f.anim/6)%4);
 if(f.type==='hopper')return 'hopper'+(f.ground?(f.tt>38?2:(Math.floor(f.anim/14)%2)):3);
 if(f.type==='spitter')return 'spitter'+(f.st>0?clamp(2+Math.floor((34-f.st)/11),2,4):(Math.floor(f.anim/22)%2));
 if(f.type==='brute')return 'brute'+(f.st===1?3:(f.st===2?4+(Math.floor(f.anim/5)%2):(f.st===3?5:Math.floor(f.anim/12)%2)));
 return 'flyer'+(Math.floor(f.anim/5)%4);}
function touchPlayer(f){
 if(!player||player.dead)return;
 const box={x:f.x+TOUCH_INSET,y:f.y+TOUCH_INSET,w:Math.max(2,f.w-TOUCH_INSET*2),h:Math.max(2,f.h-TOUCH_INSET*2)};
 if(overlap(box,player)){hurtPlayer(1,f.x+f.w/2);player.inv=Math.max(player.inv,96);}}
function chainTick(){
 if(!run||!player)return;
 if(player.atkDir===-1&&!player.ground){
  run.chain++;if(run.chain>run.bestChain)run.bestChain=run.chain;
  if(run.chain===3||run.chain===5||run.chain===8||run.chain===12){
   const bonus=run.chain*2;run.spores+=bonus;
   SFX.heal();shake=Math.max(shake,2.2);
   burst(player.x+player.w/2,player.y+player.h,10,PAL.gold,2.2,.03);
   toast('ПОГО-ЦЕПОЧКА ×'+run.chain+'  +'+bonus+' СПОР');
   if(run.chain>=8)player.charge=player.maxCharge;
   questProgress('spores',run.spores,true);}}}
function hurtFoe(f,dmg,kx){
 if(f.type==='stump'&&f.st===4)dmg*=2;
 f.hp-=dmg;f.flash=9;
 if(f.type!=='spitter'&&f.type!=='stump'){f.vx+=kx*3.2;f.vy=-3.2;}
 addCharge(1);freeze=Math.max(freeze,3);shake=Math.max(shake,f.type==='stump'?3.4:2.6);SFX.hit();
 burst(f.x+f.w/2,f.y+f.h/2,7,PAL.gold,2);burst(f.x+f.w/2,f.y+f.h/2,4,PAL.cream,1.6);
 chainTick();
 if(f.hp<=0)killFoe(f);}
function mineBlast(f){const cx=f.x+f.w/2,cy=f.y+f.h/2,R=112;
 SFX.burst();shake=Math.max(shake,7);flash=Math.max(flash,4);
 burst(cx,cy,26,PAL.amber,3.6,.03);burst(cx,cy,12,PAL.cream,2.6,.02);
 const ring=spawnPart(cx,cy,0,0,16,PAL.gold,0,0);if(ring)ring.ring=1;
 if(player&&dist(cx,cy,player.x+player.w/2,player.y+player.h/2)<R){hurtPlayer(1,cx);player.inv=Math.max(player.inv,96);}
 for(let i=0;i<foes.length;i++){const o=foes[i];
  if(o!==f&&!o.dead&&dist(cx,cy,o.x+o.w/2,o.y+o.h/2)<R)hurtFoe(o,2,sgn(o.x+o.w/2-cx));}}
function killFoe(f){if(f.dead)return;f.dead=true;run.kills++;if(room&&f.i>=0)room.killed[f.i]=1;
 SFX.kill();shake=Math.max(shake,f.type==='stump'?11:4);freeze=Math.max(freeze,f.type==='stump'?9:4);
 burst(f.x+f.w/2,f.y+f.h/2,f.type==='stump'?40:18,PAL.spore,3);
 burst(f.x+f.w/2,f.y+f.h/2,f.type==='stump'?20:10,PAL.cream,2.4);
 if(f.variant==='mine')mineBlast(f);
 let n=Math.round(FOE[f.type].sp*luckMul());if(f.elite)n=Math.round(n*2.5);
 for(let i=0;i<n;i++)drops.push({x:f.x+f.w/2,y:f.y+f.h/2,vx:(rnd()-.5)*5.2,vy:-2-rnd()*4,t:'spore',l:600,ph:ri(0,60)});
 if(rnd()<(f.elite?.4:.13))drops.push({x:f.x+f.w/2,y:f.y+f.h/2,vx:0,vy:-4,t:'dew',l:600,ph:0});
 if(AMANITA[f.type])questProgress('amanita',f.elite?2:1);
 if(f.variant==='weaver')questProgress('weaver',1);
 if(f.type==='stump'){
  room.miniCleared=true;
  save.myc+=20;save.met.stumps=(save.met.stumps|0)+1;persist();
  drops.push({x:f.x+f.w/2,y:f.y+f.h/2-10,vx:0,vy:-5,t:'dew',l:900,ph:0});
  banner={t:190,title:'ПЕНЁК УСПОКОЕН',sub:'+20 МИЦЕЛИЯ · ГРИБНИЦА ОТКРЫЛА ДАР',icon:'stump'};
  run.pendingRelic=true;}}
function foeShoot(f,tx,ty,sp,arc){const dx=tx-(f.x+f.w/2),dy=ty-(f.y+f.h*.35),d=Math.max(1,Math.sqrt(dx*dx+dy*dy));
 projs.push({x:f.x+f.w/2,y:f.y+f.h*.35,vx:dx/d*sp*2,vy:dy/d*sp*2-arc*2,r:7,l:230,g:.10,hostile:true,t:0});SFX.spore();}
function webShoot(f,tx,ty){const dx=tx-(f.x+f.w/2),dy=ty-(f.y+f.h*.5),d=Math.max(1,Math.sqrt(dx*dx+dy*dy));
 projs.push({x:f.x+f.w/2,y:f.y+f.h*.5,vx:dx/d*5.2,vy:dy/d*5.2,r:10,l:170,g:.02,hostile:true,t:0,web:true});
 tone(520,240,.16,'triangle',.09);}
function stumpWave(f,dir){
 projs.push({x:f.x+f.w/2+dir*24,y:f.y+f.h-14,vx:dir*4.6,vy:0,r:13,l:170,g:0,hostile:true,t:0,wave:true});}
function updStump(f,pcx,pcy){
 const cx=f.x+f.w/2,cy=f.y+f.h/2,dd=dist(cx,cy,pcx,pcy);
 f.vy+=GRAV;f.ground=moveY(f)===1;f.vx=0;
 if(f.st!==2&&f.st!==4)f.face=pcx<cx?-1:1;
 f.tt--;
 if(f.st===0){
  if(f.tt<=0){
   const roll=rnd();
   if(dd<200&&roll<.45){f.st=1;f.tt=46;}
   else if(roll<.78){f.st=3;f.tt=40;}
   else{f.st=5;f.tt=54;}
   SFX.wall();}}
 else if(f.st===1){
  if(f.tt===18){shake=Math.max(shake,4);SFX.stumpWind();}
  if(f.tt<=0){f.st=2;f.tt=28;
   shake=Math.max(shake,9);SFX.stumpSlam();
   burst(cx,f.y+f.h,22,PAL.cream,3,.05);
   stumpWave(f,-1);stumpWave(f,1);
   for(let s=-1;s<=1;s+=2){
    const spot=room.spots.length?room.spots[Math.floor(rnd()*room.spots.length)]:null;
    const mx=spot?spot.x:cx+s*110;
    const mf=spawnFoe('spitter',mx,(spot?spot.y:f.y+f.h),-1,{variant:'mine'});
    mf.hp=Math.max(1,Math.round(mf.hp*.7));mf.mhp=mf.hp;foes.push(mf);
    burst(mf.x+mf.w/2,mf.y+mf.h/2,8,PAL.amber,2);}}}
 else if(f.st===2){if(f.tt<=0){f.st=4;f.tt=92;toast('ПЕНЁК ОГЛУШЁН — БЕЙ ВДВОЕ СИЛЬНЕЕ');}}
 else if(f.st===3){
  if(f.tt===22||f.tt===12||f.tt===2){
   for(let i=0;i<3;i++)foeShoot(f,pcx+ri(-60,60),pcy-30,2.0,1.1);
   burst(cx,f.y+8,8,PAL.spore,1.6);}
  if(f.tt<=0){f.st=0;f.tt=ri(56,86);}}
 else if(f.st===4){
  if(f.tt%10===0)burst(cx+ri(-18,18),f.y+10,2,PAL.cream2,.8,-.02);
  if(f.tt<=0){f.st=0;f.tt=ri(34,60);}}
 else if(f.st===5){
  if(f.tt===26){SFX.stumpRoar();shake=Math.max(shake,6);
   for(let i=0;i<8;i++){const a=-Math.PI+i/7*Math.PI;
    projs.push({x:cx,y:f.y+16,vx:Math.cos(a)*3.4,vy:Math.sin(a)*3.4-1.2,r:8,l:210,g:.07,hostile:true,t:0});}
   burst(cx,f.y+16,16,PAL.spore,2.4);}
  if(f.tt<=0){f.st=0;f.tt=ri(46,74);}}
}
function updFoes(){const p=player,pcx=p.x+p.w/2,pcy=p.y+p.h/2;ensureRun();
 if(p.ground&&run.chain>0)run.chain=0;
 if(run.slowT>0){run.slowT--;p.vx*=.66;
  if(tickN%4===0)spawnPart(pcx,pcy,(rnd()-.5)*.6,-.3,18,PAL.cream2,2.5,.02);}
 for(let i=foes.length-1;i>=0;i--){const f=foes[i];
  if(f.dead){const last=foes.pop();if(i<foes.length)foes[i]=last;continue;}
  f.t++;f.anim++;if(f.flash>0)f.flash--;if(f.iframe>0)f.iframe--;
  const cx=f.x+f.w/2,cy=f.y+f.h/2,dd=dist(cx,cy,pcx,pcy);
  f.agro=dd<300?Math.min(1,f.agro+.05):Math.max(0,f.agro-.03);
  if(f.elite&&tickN%8===0)
   spawnPart(cx+ri(-f.w/2,f.w/2),cy+ri(-f.h/2,f.h/2),(rnd()-.5)*.5,-.6,22,PAL.gold,2.5,-.01);
  if(f.type==='stump'){updStump(f,pcx,pcy);touchPlayer(f);continue;}
  if(f.variant==='mine'){f.vy+=GRAV;moveY(f);f.face=pcx<cx?-1:1;
   if(dd<130){f.st=Math.min(34,f.st+1);if(f.st>=34){killFoe(f);continue;}}
   else f.st=Math.max(0,f.st-1);
   if(f.st>12&&tickN%5===0)spawnPart(cx,f.y+6,(rnd()-.5)*.5,-.6,16,PAL.amber,2.5,.02);
   if(!p.dead&&overlap(f,p)){killFoe(f);continue;}
   continue;}
  if(f.type==='crawler'){
   const near=dd<150&&Math.abs(cy-pcy)<40;
   f.vx=f.face*(near?2.3:1.15)*(f.elite?1.2:1);f.vy+=GRAV;
   if(f.tele>0){f.vx=0;if(--f.tele===0){f.vx=f.face*5;f.vy=-6;f.leap=true;f.cd=90;}}
   else if(f.leap)f.vx=f.face*5;
   else if(f.cd>0)f.cd--;
   else if(near&&f.ground&&(pcx-cx)*f.face>0){f.tele=22;}
   f.wall=moveX(f);if(f.wall)f.face=-f.wall;f.ground=moveY(f)===1;
   if(f.ground)f.leap=false;
   if(f.ground&&!f.tele){const ax2=Math.floor((f.x+(f.face>0?f.w+4:-4))/TILE),ay=Math.floor((f.y+f.h+4)/TILE),c=tchar(ax2,ay);
    if(c!=='#'&&c!=='='&&c!=='B')f.face=-f.face;}}
  else if(f.type==='hopper'){f.vy+=GRAV;
   if(f.ground){f.vx*=.8;f.tt++;
    if(f.tt>(f.elite?44:56)){f.tt=0;f.face=pcx<cx?-1:1;f.vy=-9.4;f.vx=f.face*clamp(Math.abs(pcx-cx)/22,2,4.4);f.ground=false;
     dust(cx,f.y+f.h,5);SFX.wall();}}
   f.wall=moveX(f);if(f.wall)f.vx=0;
   const g2=moveY(f);if(g2===1&&!f.ground)dust(cx,f.y+f.h,4);f.ground=g2===1;
   if(f.ground&&f.bounce){f.vy=-14;f.ground=false;}}
  else if(f.type==='spitter'){f.vy+=GRAV;moveY(f);f.face=pcx<cx?-1:1;f.tt++;
   if(dd<360&&f.tt>(f.elite?96:124)){f.tt=0;f.st=34;}
   if(f.st>0){f.st--;if(f.st===0){const n=(f.elite?2:1)+(run.depth>2?1:0);
    for(let k=0;k<n;k++)foeShoot(f,pcx+p.vx*16+ri(-18,18),pcy-20,2.0,.9);burst(cx,f.y+6,7,PAL.spore,1.4);}}}
  else if(f.type==='brute'){f.vy+=GRAV;
   if(f.st===0){f.face=pcx<cx?-1:1;f.vx=f.face*.8;
    if(dd<230&&Math.abs(cy-pcy)<90){f.st=1;f.tt=f.elite?38:48;f.vx=0;SFX.stumpWind();}}
   else if(f.st===1){f.vx=0;f.tt--;if(f.tt<=0){f.st=2;f.tt=48;SFX.boss();}}
   else if(f.st===2){f.vx=f.face*(f.elite?5.4:4.6);f.tt--;
    if(rnd()<.35)dust(cx,f.y+f.h,1);if(f.tt<=0)f.st=0;}
   else if(f.st===3){f.vx=0;f.tt--;if(f.tt<=0)f.st=0;}
   f.wall=moveX(f);
   if(f.wall&&f.st===2){f.st=3;f.tt=62;shake=4;SFX.hit();burst(cx+f.wall*24,cy,12,PAL.cream,2.4);}
   f.ground=moveY(f)===1;}
  else{const bob=Math.sin(f.t*.06);
   if(f.variant==='weaver'){
    if(f.st===0){f.vx=lerp(f.vx,sgn(pcx-cx)*.85,.03);f.vy=lerp(f.vy,sgn(pcy-80-cy)*.7+bob,.04);
     f.tt++;if(dd<320&&f.tt>(f.elite?86:112)){f.tt=0;f.st=1;f.tt2=30;webShoot(f,pcx,pcy);}}
    else{f.tt2--;f.vx*=.9;f.vy*=.9;if(f.tt2<=0)f.st=0;}}
   else if(f.st===0){f.vx=lerp(f.vx,sgn(pcx-cx)*1.0,.03);f.vy=lerp(f.vy,sgn(pcy-34-cy)*.75+bob,.04);
    if(dd<150&&f.t>66){f.st=2;f.tele=22;}}
   else if(f.st===2){f.vx*=.8;f.vy*=.8;if(--f.tele<=0){f.st=1;f.tt=34;const d=Math.max(1,dd);f.vx=(pcx-cx)/d*4.8;f.vy=(pcy-cy)/d*4.8;}}
   else{f.tt--;if(f.tt<=0){f.st=0;f.t=0;f.vx*=.3;f.vy*=.3;}}
   f.face=f.vx<0?-1:1;if(moveX(f))f.vx*=-.5;if(moveY(f))f.vy*=-.5;}
  if(f.y>RH*TILE+60){f.dead=true;continue;}
  touchPlayer(f);}}
function lockDoors(on){const g=room.grid,ex=room.exits,set=function(x,y){g[y][x]=on?'X':'.';};
 if(ex.left)for(let y=11;y<=14;y++)set(0,y);
 if(ex.right)for(let y=11;y<=14;y++)set(RW-1,y);
 if(ex.up)for(let x=18;x<=21;x++)set(0,x);
 if(ex.down)for(let x=18;x<=21;x++)set(RH-1,x);}
function spawnBoss(){const hp=Math.round((58+run.depth*16)*DIFF[save.cfg.diff].ehp);
 boss={x:20*TILE-44,y:24*TILE-104,w:88,h:104,vx:0,vy:0,hp:hp,mhp:hp,face:-1,st:'idle',tt:80,flash:0,
 dead:false,ground:false,wall:0,bounce:0,drop:0,dashT:0,phase:1,anim:0,uid:'boss'};
 room.locked=true;lockDoors(true);SFX.boss();shake=9;
 banner={t:180,title:'МАТЕРЬ МУХОМОРОВ',sub:'ОНА ПРОСТО ХОТЕЛА ТИШИНЫ',icon:'boss'};}
function hurtBoss(d){if(!boss||boss.dead)return;boss.hp-=d;boss.flash=8;addCharge(1);
 freeze=Math.max(freeze,3);shake=Math.max(shake,3);SFX.hit();burst(boss.x+boss.w/2,boss.y+boss.h/2,9,PAL.gold,2.4);
 chainTick();
 const r=boss.hp/boss.mhp,np=r<.34?3:(r<.67?2:1);
 if(np!==boss.phase){boss.phase=np;boss.st='roar';boss.tt=60;SFX.boss();shake=8;burst(boss.x+boss.w/2,boss.y+boss.h/2,30,PAL.danger,3.4);}
 if(boss.hp<=0){boss.dead=true;bossDeadT=120;room.locked=false;lockDoors(false);room.cleared=true;
  run.kills++;SFX.kill();SFX.boss();shake=13;freeze=10;questProgress('mother',1);}}
function bossFrame(b){if(b.st==='roar')return 'b6';if(b.st==='charge')return b.tt>0?'b4':'b5';
 if(b.st==='slam')return b.tt>14?'b2':'b3';if(b.st==='spit')return b.tt<12?'b7':'b1';
 return 'b'+(Math.floor(b.anim/22)%2);}
function updBoss(){const b=boss,p=player,pcx=p.x+p.w/2,pcy=p.y+p.h/2;
 if(b.dead){bossDeadT--;if(bossDeadT%6===0)burst(b.x+ri(8,b.w-8),b.y+ri(8,b.h-8),9,rnd()<.5?PAL.spore:PAL.cream,3);
  shake=Math.max(shake,2);if(bossDeadT<=0)win();return;}
 b.anim++;if(b.flash>0)b.flash--;b.tt--;
 const cx=b.x+b.w/2,cy=b.y+b.h/2;
 if(b.st!=='charge')b.face=pcx<cx?-1:1;
 b.vy+=GRAV*.9;
 if(b.st==='idle'){b.vx=lerp(b.vx,b.face*(.75+b.phase*.3),.05);
  if(b.tt<=0){const opts=b.phase===1?['spit','slam','spit']:(b.phase===2?['spit','slam','rain','summon']:['charge','rain','slam','spit','charge']);
   b.st=pick(opts);b.tt=b.st==='spit'?42:(b.st==='slam'?38:(b.st==='rain'?54:(b.st==='summon'?46:44)));}}
 else if(b.st==='roar'){b.vx=0;if(b.tt%6===0)burst(cx,cy,7,PAL.danger,2.6);if(b.tt<=0){b.st='idle';b.tt=36;}}
 else if(b.st==='spit'){b.vx*=.85;
  if(b.tt<=0){const n=2+b.phase;
   for(let i=0;i<n;i++){const a=Math.atan2(pcy-cy,pcx-cx)+(i-(n-1)/2)*.22;
    projs.push({x:cx,y:b.y+32,vx:Math.cos(a)*4.6,vy:Math.sin(a)*4.6-1,r:9,l:240,g:.09,hostile:true,t:0});}
   SFX.spore();burst(cx,b.y+32,12,PAL.spore,2);b.st='idle';b.tt=56-b.phase*8;}}
 else if(b.st==='slam'){b.vx*=.8;if(b.tt===18){b.vy=-16.8;b.vx=b.face*3.4;}
  if(b.tt<18&&b.ground&&b.vy===0){shake=10;SFX.hit();burst(cx,b.y+b.h,24,PAL.cream,3);
   for(let s=-1;s<=1;s+=2)projs.push({x:cx,y:b.y+b.h-12,vx:s*5.2,vy:0,r:13,l:140,g:0,hostile:true,t:0,wave:true});
   b.st='idle';b.tt=52-b.phase*6;}
  if(b.tt<-70){b.st='idle';b.tt=36;}}
 else if(b.st==='rain'){b.vx*=.8;
  if(b.tt>0&&b.tt%8===0){const x=ri(80,RW*TILE-80);
   projs.push({x:x,y:40,vx:0,vy:4.2,r:9,l:280,g:.06,hostile:true,t:0});
   const ring=spawnPart(x,52,0,0,18,PAL.gold,0,0);if(ring)ring.ring=1;}
  if(b.tt<=0){b.st='idle';b.tt=46;}}
 else if(b.st==='summon'){b.vx*=.8;
  if(b.tt<=0){for(let s=-1;s<=1;s+=2){const f=spawnFoe('hopper',cx+s*90,b.y+b.h,-1,{elite:b.phase===3});foes.push(f);
   burst(f.x+f.w/2,f.y+f.h/2,12,PAL.spore,2.4);}SFX.boss();b.st='idle';b.tt=68;}}
 else if(b.st==='charge'){if(b.tt>0){b.vx=0;if(b.tt%5===0)burst(cx,b.y+b.h-8,4,PAL.gold,1.4);}
  else{b.vx=b.face*(6.2+b.phase*.6);if(rnd()<.6)dust(cx,b.y+b.h,2);
   if(b.wall!==0||b.x<48||b.x>RW*TILE-48-b.w){b.st='idle';b.tt=60;shake=9;SFX.hit();burst(cx+b.face*40,cy,18,PAL.cream,3);}}}
 b.wall=moveX(b);b.ground=moveY(b)===1;b.x=clamp(b.x,32,RW*TILE-32-b.w);
 if(!p.dead&&overlap({x:b.x+8,y:b.y+8,w:b.w-16,h:b.h-16},p)){hurtPlayer(1,cx);p.inv=Math.max(p.inv,96);}}
function updProjs(){const p=player;
 for(let i=projs.length-1;i>=0;i--){const q=projs[i];q.t++;q.l--;q.vy+=q.g;q.x+=q.vx;q.y+=q.vy;
  if(q.t%3===0)spawnPart(q.x,q.y,0,0,10,q.web?PAL.cream2:PAL.spore,2.5,0);
  const tx=Math.floor(q.x/TILE),ty=Math.floor(q.y/TILE);
  let hit=solidTile(tx,ty,p);if(q.wave&&!solidTile(tx,ty+1,p))hit=true;
  if(hit||q.l<=0||q.x<0||q.x>RW*TILE||q.y>RH*TILE){
   burst(q.x,q.y,6,q.web?PAL.cream2:PAL.spore,1.6);
   const last=projs.pop();if(i<projs.length)projs[i]=last;continue;}
  if(overlap({x:q.x-q.r+2,y:q.y-q.r+2,w:q.r*2-4,h:q.r*2-4},p)){
   if(q.web){run.slowT=90;toast('ПАУТИНА: ПЛАЩ ОТЯЖЕЛЕЛ');SFX.lock();burst(q.x,q.y,12,PAL.cream2,2);}
   else{hurtPlayer(1,q.x);p.inv=Math.max(p.inv,96);}
   burst(q.x,q.y,8,PAL.cream,2);
   const last=projs.pop();if(i<projs.length)projs[i]=last;}}}
function updDrops(){const p=player,pcx=p.x+p.w/2,pcy=p.y+p.h/2;
 for(let i=drops.length-1;i>=0;i--){const d=drops[i];d.l--;d.ph++;d.vy+=.32;d.vx*=.99;
  const dd=Math.max(.01,dist(d.x,d.y,pcx,pcy));
  if(dd<118){const s=dd<46?1.2:.66;d.vx+=(pcx-d.x)/dd*s;d.vy+=(pcy-d.y)/dd*s;}
  d.x+=d.vx;d.y+=d.vy;
  const tx=Math.floor(d.x/TILE),ty=Math.floor((d.y+6)/TILE),c=tchar(tx,ty);
  if((c==='#'||c==='='||c==='B')&&d.vy>0){d.y=ty*TILE-6;d.vy*=-.42;d.vx*=.7;}
  if(d.x<8||d.x>RW*TILE-8)d.vx*=-.6;
  let taken=false;
  if(dd<28){taken=true;
   if(d.t==='spore'){run.spores++;SFX.spore();burst(d.x,d.y,3,PAL.spore,1);questProgress('spores',run.spores,true);}
   else if(player.hp<player.max){player.hp++;SFX.heal();toast('РОСА ГРИБНИЦЫ: +1 МАСКА');burst(d.x,d.y,9,PAL.glow,1.6);}
   else{run.spores+=5;SFX.spore();questProgress('spores',run.spores,true);}}
  else if(d.l<=0)taken=true;
  if(taken){const last=drops.pop();if(i<drops.length)drops[i]=last;}}}
const RELICS=[
{id:'sharp',n:'ЗАТОЧЕННЫЙ ЗУБ БАБУШКИ',d:'+1 урон. Она говорила, это для орехов.',ic:'sickle',cost:2},
{id:'light',n:'ПЛАЩ НА ДВА РАЗМЕРА МЕНЬШЕ',d:'Рывок перезаряжается вдвое быстрее',ic:'cloak',cost:2},
{id:'grip',n:'ПРИЛИПАЛА-ПРИСТАЛА',d:'Удар вниз возвращает рывок и двойной прыжок',ic:'claw',cost:2},
{id:'shell',n:'ШЛЯПКА С ПОДКЛАДКОЙ',d:'+1 маска, пока клятва надета',ic:'cap',cost:3},
{id:'reach',n:'СЕРП ДЛИНОЙ В СЛУХ',d:'Дальность удара +40%',ic:'blade',cost:1},
{id:'symb',n:'СИМБИОЗ ПО РАСЧЁТУ',d:'Удары дают вдвое больше зарядов',ic:'orb',cost:2},
{id:'greed',n:'ЖАДНАЯ ГРИБНИЦА',d:'+50% спор с поверженных тварей',ic:'spore',cost:1},
{id:'second',n:'ВТОРОЕ ДЫХАНИЕ',d:'Один раз за забег спасает от смерти',ic:'heart',cost:3},
{id:'thorn',n:'КОЛЮЧИЙ ХАРАКТЕР',d:'Рывок наносит 2 урона тварям',ic:'thorn',cost:2}];
function openRelic(){ensureRun();
 const pool=RELICS.filter(function(r){return run.owned.indexOf(r.id)<0;}),opts=[];
 while(opts.length<3&&pool.length)opts.push(pool.splice(Math.floor(rnd()*pool.length),1)[0]);
 if(!opts.length){run.spores+=40;toast('ТАЙНИК ПУСТ: +40 СПОР');return;}
 const box=$('relicCards');box.innerHTML='';
 opts.forEach(function(r){const el=document.createElement('div');el.className='card';
  const c=document.createElement('canvas');c.width=64;c.height=64;
  c.getContext('2d').drawImage(icon(r.ic),0,0,64,64);el.appendChild(c);
  const n=document.createElement('div');n.className='nm';n.textContent=r.n;el.appendChild(n);
  const d=document.createElement('div');d.className='ds';d.textContent=r.d;el.appendChild(d);
  const k=document.createElement('div');k.className='ds';k.style.color='#f5c455';k.style.marginTop='6px';
  k.textContent='УЗЛОВ: '+r.cost;el.appendChild(k);
  el.addEventListener('click',function(){takeRelic(r.id);});box.appendChild(el);});
 SFX.fire();show('relic');}
function takeRelic(id){ensureRun();run.owned.push(id);
 const ok=equipCharm(id);
 if(id==='shell'&&ok)player.hp=player.max;
 SFX.heal();show(null);
 const nm=RELICS.filter(function(r){return r.id===id;})[0].n;
 toast(ok?('КЛЯТВА ПРИНЯТА: '+nm):('КЛЯТВА В СУМКЕ: '+nm+' — НЕ ХВАТАЕТ УЗЛОВ'));
 burst(player.x+player.w/2,player.y+player.h/2,22,PAL.gold,2.6);}
function updProps(){const p=player,pcx=p.x+p.w/2,pcy=p.y+p.h/2;room.nearProp=null;room.nearNpc=null;ensureRun();
 if(run.pendingRelic&&!overlay&&!banner){run.pendingRelic=false;openRelic();return;}
 for(let i=0;i<room.props.length;i++){const o=room.props[i];o.ph++;
  if(o.t==='cache'&&!o.used&&dist(pcx,pcy,o.x,o.y)<30){o.used=true;
   const n=Math.round(ri(5,11)*luckMul());run.spores+=n;SFX.spore();burst(o.x,o.y,16,PAL.spore,2.4);
   toast('+'+n+' СПОР');questProgress('spores',run.spores,true);}
  if(o.t==='lore'&&!o.used&&dist(pcx,pcy,o.x,o.y-16)<44)room.nearProp=o;
  if((o.t==='fire'||o.t==='shrine'||o.t==='chest')&&dist(pcx,pcy,o.x,o.y-16)<56&&(o.t==='fire'||!o.used))room.nearProp=o;}
 for(let i=0;i<room.npcs.length;i++){const n=room.npcs[i];
  if(dist(pcx,pcy,n.x,n.y-24)<68)room.nearNpc=n;}
 if(room.nearNpc&&EDGE.up&&!player.climb){openDialogue(room.nearNpc.id);return;}
 if(room.nearProp&&EDGE.up&&!player.climb){const o=room.nearProp;
  if(o.t==='fire'){player.hp=player.max;player.charge=player.maxCharge;run.check=key(room.gx,room.gy);
   for(const k in world.cells)world.cells[k].killed={};
   SFX.fire();burst(o.x,o.y-16,28,PAL.gold,2.6);
   toast('КОСТЁР: СИЛЫ ВОССТАНОВЛЕНЫ. КЛЯТВЫ — В ПАУЗЕ.');}
  else if(o.t==='lore'){o.used=true;const id=LORE[o.lore].id;
   if(save.lore.indexOf(id)<0){save.lore.push(id);persist();}
   questProgress('lore',save.lore.length,true);
   SFX.page();banner={t:210,title:'ЗАПИСЬ НАЙДЕНА',sub:LORE[o.lore].t,icon:'lore'};}
  else if(o.t==='shrine'){o.used=true;const ab=['dash','djump','burst'][o.idx];run.has[ab]=true;
   SFX.heal();shake=5;flash=4;burst(o.x,o.y-20,36,PAL.spore,3.2);
   const info={dash:['ПАНИЧЕСКОЕ СКОЛЬЖЕНИЕ','РЫВОК — СКВОЗЬ ТВАРЕЙ И ВРАТА','dash'],
    djump:['ГРАВИТАЦИОННЫЙ БУНТ ШЛЯПКИ','ПРЫЖОК В ВОЗДУХЕ ЕЩЁ РАЗ','wing'],
    burst:['ЧИХАНИЕ ГРИБНИЦЫ','3 ЗАРЯДА — ВЗРЫВ ВОКРУГ СЕБЯ','burst']}[ab];
   banner={t:210,title:info[0],sub:info[1],icon:info[2]};}
  else if(o.t==='chest'){o.used=true;openRelic();}}}
function goRoom(dir){if(trans>0||room.locked)return;const nk=room.exits[dir];if(!nk)return;
 transTo=nk;transDir=dir;trans=1;SFX.door();}
function decorateRoom(r){
 const free=r.spots.filter(function(s){return s.ty>8&&s.tx>5&&s.tx<RW-6;});
 if(r.kind==='hub'&&free.length){const s=free[Math.min(2,free.length-1)];
  r.npcs.push({t:'mold',x:s.x,y:s.y,id:'mold'});}
 if(r.kind==='shrine'&&free.length){const s=free[free.length-1];
  r.npcs.push({t:'mokrius',x:s.x,y:s.y,id:'mokrius'});}
 if(r.kind==='combat'){
  const eliteChance=.07+Math.min(.16,r.dist*.025);
  for(let i=0;i<r.foes.length;i++){const d=r.foes[i];
   if(r.dist>=3&&rnd()<eliteChance)d.elite=true;
   if(d.type==='spitter'&&rnd()<.22)d.variant='mine';
   if(d.type==='flyer'&&r.gy<0&&rnd()<.38)d.variant='weaver';}
  if(r.gy<0&&r.dist>=2&&rnd()<.4&&r.air.length){const a=pick(r.air);
   r.foes.push({type:'flyer',x:a.x,y:a.y,i:r.foes.length,variant:'weaver'});}
  if(r.dist>=3&&(r.seed%5)===0&&!r.miniCleared){
   r.mini=true;
   const wide=free.filter(function(s){return s.ty>=RH-16;});
   const pool=wide.length?wide:free;
   if(pool.length){
    let best=pool[0],bs=1e9;
    for(let i=0;i<pool.length;i++){const sc=Math.abs(pool[i].tx-RW/2)+Math.abs(pool[i].ty-(RH-11))*.5;
     if(sc<bs){bs=sc;best=pool[i];}}
    while(r.foes.length>3)r.foes.pop();
    r.foes.push({type:'stump',x:best.x,y:best.y,i:r.foes.length});
    r.name='ГНЕЗДО ВОРЧУНА';r.sub='МИНИ-БОСС · ПЕНЁК-ВОРЧУН';}}}
}
function loadRoom(k,from){room=buildRoom(world.cells[k]);ensureRun();
 if(!room.decorated){decorateRoom(room);room.decorated=true;}
 if(!room.visited){room.visited=true;run.rooms++;}
 room.seen=true;for(const d in room.exits)world.cells[room.exits[d]].seen=true;
 foes.length=0;projs.length=0;drops.length=0;parts.length=0;boss=null;room.locked=false;
 const p=player;p.vx=0;p.vy=0;p.dashT=0;p.climb=false;p.trail.length=0;p.wallSlide=false;
 if(from==='left'){p.x=2*TILE;p.y=15*TILE-p.h;}
 else if(from==='right'){p.x=(RW-3)*TILE-p.w;p.y=15*TILE-p.h;}
 else if(from==='up'){p.x=19*TILE+6;p.y=2*TILE;p.vy=2;}
 else if(from==='down'){p.x=16*TILE+4;p.y=(RH-3)*TILE-p.h;}
 else{const s=room.props.filter(function(o){return o.t==='fire';})[0];
  const sx=s?s.x:19*TILE,sy=s?s.y:24*TILE;p.x=safeSpawn(sx,sy)-p.w/2;p.y=sy-p.h;}
 p.px=p.x;p.py=p.y;p.inv=Math.max(p.inv,50);
 for(let i=0;i<room.foes.length;i++){const s=room.foes[i];if(room.killed[s.i])continue;
  if(s.type!=='stump'&&dist(s.x,s.y,p.x+p.w/2,p.y+p.h/2)<230)continue;
  foes.push(spawnFoe(s.type,s.x,s.y,s.i,{elite:s.elite,variant:s.variant}));}
 cam.x=clamp(p.x-VW/2,-camPadX(),RW*TILE-VW+camPadX());
 cam.y=clamp(p.y-VH/2,-camPadY(),RH*TILE-VH+camPadY());
 cam.px=cam.x;cam.py=cam.y;roomNameT=190;
 if(room.kind==='boss'&&!room.cleared)spawnBoss();
 else if(room.mini&&!room.miniCleared){SFX.boss();shake=Math.max(shake,5);
  toast('ПЕНЁК-ВОРЧУН ПРОСНУЛСЯ. ДОЖДИСЬ ОГЛУШЕНИЯ И БЕЙ.');}}
function camPadX(){return Math.round(Math.min(300,VW*.22));}
function camPadY(){return Math.round(Math.min(220,VH*.20));}
function updCam(){const p=player,mx=camPadX(),my=camPadY();
 const loX=Math.min(0,-mx),hiX=Math.max(loX,RW*TILE-VW+mx);
 const loY=Math.min(0,-my),hiY=Math.max(loY,RH*TILE-VH+my);
 let lead=p.vx*13;
 if(boss&&!boss.dead)lead=lerp(lead,(boss.x+boss.w/2-(p.x+p.w/2))*.22,.5);
 cam.x=lerp(cam.x,clamp(p.x+p.w/2-VW/2+lead,loX,hiX),.13);
 cam.y=lerp(cam.y,clamp(p.y+p.h/2-VH/2+clamp(p.vy*5,-52,60),loY,hiY),.13);}
