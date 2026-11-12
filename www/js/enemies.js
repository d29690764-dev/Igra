// www/js/enemies.js
// Мокрицы, мухоморы-прыгуны, плеваки, стражи, споромотыльки, Матерь Мухоморов,
// снаряды, добыча, реликвии, костры/святилища/тайники, переходы между локациями.
'use strict';
const FOE={crawler:{w:14,h:8,hp:2,sp:2},hopper:{w:13,h:14,hp:3,sp:4},spitter:{w:14,h:17,hp:3,sp:3},
 brute:{w:24,h:26,hp:9,sp:8},flyer:{w:11,h:9,hp:2,sp:3}};
function spawnFoe(type,x,y,i){const d=FOE[type],m=DIFF[save.cfg.diff];
 const hp=Math.max(1,Math.round(d.hp*m.ehp*(1+(run.depth-1)*0.12)));
 return{uid:UID++,type:type,i:i,x:x-d.w/2,y:y-d.h,w:d.w,h:d.h,vx:0,vy:0,hp:hp,mhp:hp,face:rnd()<0.5?-1:1,
 t:ri(0,60),st:0,tt:0,flash:0,iframe:0,dead:false,ground:false,wall:0,bounce:0,drop:0,dashT:0,seed:ri(0,999),anim:0};}
function hurtFoe(f,dmg,kx){f.hp-=dmg;f.flash=8;f.vx+=kx*1.8;if(f.type!=='spitter')f.vy=-1.7;
 addCharge(1);freeze=Math.max(freeze,3);shake=Math.max(shake,2.4);SFX.hit();
 burst(f.x+f.w/2,f.y+f.h/2,6,G,2);burst(f.x+f.w/2,f.y+f.h/2,3,W,1.6);if(f.hp<=0)killFoe(f);}
function killFoe(f){f.dead=true;run.kills++;if(room&&f.i>=0)room.killed[f.i]=1;
 SFX.kill();shake=Math.max(shake,4);freeze=Math.max(freeze,4);
 burst(f.x+f.w/2,f.y+f.h/2,16,G,3);burst(f.x+f.w/2,f.y+f.h/2,8,W,2.4);
 const n=Math.round(FOE[f.type].sp*luckMul());
 for(let i=0;i<n;i++)drops.push({x:f.x+f.w/2,y:f.y+f.h/2,vx:(rnd()-0.5)*2.6,vy:-1-rnd()*2,t:'spore',l:600,ph:ri(0,60)});
 if(rnd()<0.13)drops.push({x:f.x+f.w/2,y:f.y+f.h/2,vx:0,vy:-2,t:'dew',l:600,ph:0});}
function foeShoot(f,tx,ty,sp,arc){const dx=tx-(f.x+f.w/2),dy=ty-(f.y+f.h*0.35),d=Math.max(1,Math.sqrt(dx*dx+dy*dy));
 projs.push({x:f.x+f.w/2,y:f.y+f.h*0.35,vx:dx/d*sp,vy:dy/d*sp-arc,r:3,l:200,g:0.055,hostile:true,t:0});SFX.spore();}
function updFoes(){const p=player,pcx=p.x+p.w/2,pcy=p.y+p.h/2;
 for(let i=foes.length-1;i>=0;i--){const f=foes[i];if(f.dead){foes.splice(i,1);continue;}
  f.t++;f.anim++;if(f.flash>0)f.flash--;if(f.iframe>0)f.iframe--;
  const cx=f.x+f.w/2,cy=f.y+f.h/2,dd=dist(cx,cy,pcx,pcy);
  if(f.type==='crawler'){f.vx=f.face*(dd<80&&Math.abs(cy-pcy)<24?1.7:0.85);f.vy+=GRAV;
   f.wall=moveX(f);if(f.wall)f.face=-f.wall;f.ground=moveY(f)===1;
   if(f.ground){const ax2=Math.floor((f.x+(f.face>0?f.w+2:-2))/TILE),ay=Math.floor((f.y+f.h+2)/TILE),c=tchar(ax2,ay);
    if(c!=='#'&&c!=='='&&c!=='B')f.face=-f.face;}}
  else if(f.type==='hopper'){f.vy+=GRAV;
   if(f.ground){f.vx*=0.8;f.tt++;if(f.tt>44){f.tt=0;f.face=pcx<cx?-1:1;f.vy=-5.6;f.vx=f.face*2.2;f.ground=false;dust(cx,f.y+f.h,4);SFX.wall();}}
   f.wall=moveX(f);if(f.wall)f.vx=0;const g2=moveY(f);if(g2===1&&!f.ground)dust(cx,f.y+f.h,3);f.ground=g2===1;
   if(f.ground&&f.bounce){f.vy=-8;f.ground=false;}}
  else if(f.type==='spitter'){f.vy+=GRAV;moveY(f);f.face=pcx<cx?-1:1;f.tt++;
   if(dd<190&&f.tt>96){f.tt=0;f.st=26;}
   if(f.st>0){f.st--;if(f.st===0){const n=1+(run.depth>1?1:0);
    for(let k=0;k<n;k++)foeShoot(f,pcx+ri(-14,14),pcy-10,2.5,0.9);burst(cx,f.y+3,6,G,1.4);}}}
  else if(f.type==='brute'){f.vy+=GRAV;
   if(f.st===0){f.face=pcx<cx?-1:1;f.vx=f.face*0.55;if(dd<110&&Math.abs(cy-pcy)<40){f.st=1;f.tt=34;f.vx=0;}}
   else if(f.st===1){f.vx=0;f.tt--;if(f.tt<=0){f.st=2;f.tt=52;SFX.boss();}}
   else if(f.st===2){f.vx=f.face*3.3;f.tt--;if(rnd()<0.4)dust(cx,f.y+f.h,1);if(f.tt<=0)f.st=0;}
   else if(f.st===3){f.vx=0;f.tt--;if(f.tt<=0)f.st=0;}
   f.wall=moveX(f);if(f.wall&&f.st===2){f.st=3;f.tt=46;shake=4;SFX.hit();burst(cx+f.wall*10,cy,10,W,2.4);}
   f.ground=moveY(f)===1;}
  else if(f.type==='flyer'){const bob=Math.sin(f.t*0.07)*0.5;
   if(f.st===0){f.vx=lerp(f.vx,sgn(pcx-cx)*0.75,0.03);f.vy=lerp(f.vy,sgn(pcy-14-cy)*0.5+bob,0.04);
    if(dd<86&&f.t>40){f.st=1;f.tt=30;const d=Math.max(1,dd);f.vx=(pcx-cx)/d*3.1;f.vy=(pcy-cy)/d*3.1;}}
   else{f.tt--;if(f.tt<=0){f.st=0;f.t=0;f.vx*=0.3;f.vy*=0.3;}}
   f.face=f.vx<0?-1:1;if(moveX(f))f.vx*=-0.5;if(moveY(f))f.vy*=-0.5;}
  if(f.y>RH*TILE+30){f.dead=true;continue;}
  if(!p.dead&&overlap(f,p))hurtPlayer(1,cx);}}
function lockDoors(on){const g=room.grid,ex=room.exits,set=function(x,y){g[y][x]=on?'X':'.';};
 if(ex.left)for(let y=11;y<=14;y++)set(0,y);
 if(ex.right)for(let y=11;y<=14;y++)set(RW-1,y);
 if(ex.up)for(let x=18;x<=21;x++)set(0,x);
 if(ex.down)for(let x=18;x<=21;x++)set(RH-1,x);}
function spawnBoss(){const hp=Math.round((58+run.depth*16)*DIFF[save.cfg.diff].ehp);
 boss={x:20*TILE-22,y:24*TILE-52,w:44,h:52,vx:0,vy:0,hp:hp,mhp:hp,face:-1,st:'idle',tt:70,flash:0,
 dead:false,ground:false,wall:0,bounce:0,drop:0,dashT:0,phase:1,anim:0,uid:'boss'};
 room.locked=true;lockDoors(true);SFX.boss();shake=8;
 banner={t:170,title:'МАТЕРЬ МУХОМОРОВ',sub:'СЕРДЦЕ МИЦЕЛИЯ',icon:'boss'};}
function hurtBoss(d){if(!boss||boss.dead)return;boss.hp-=d;boss.flash=7;addCharge(1);
 freeze=Math.max(freeze,3);shake=Math.max(shake,3);SFX.hit();burst(boss.x+boss.w/2,boss.y+boss.h/2,8,G,2.4);
 const r=boss.hp/boss.mhp,np=r<0.34?3:(r<0.67?2:1);
 if(np!==boss.phase){boss.phase=np;boss.st='roar';boss.tt=54;SFX.boss();shake=7;burst(boss.x+boss.w/2,boss.y+boss.h/2,26,G,3.4);}
 if(boss.hp<=0){boss.dead=true;bossDeadT=110;room.locked=false;lockDoors(false);room.cleared=true;
  run.kills++;SFX.kill();SFX.boss();shake=12;freeze=10;}}
function updBoss(){const b=boss,p=player,pcx=p.x+p.w/2,pcy=p.y+p.h/2;
 if(b.dead){bossDeadT--;if(bossDeadT%7===0)burst(b.x+ri(4,b.w-4),b.y+ri(4,b.h-4),8,rnd()<0.5?G:W,3);
  shake=Math.max(shake,2);if(bossDeadT<=0)win();return;}
 b.anim++;if(b.flash>0)b.flash--;b.tt--;
 const cx=b.x+b.w/2,cy=b.y+b.h/2;
 if(b.st!=='charge')b.face=pcx<cx?-1:1;
 b.vy+=GRAV*0.9;
 if(b.st==='idle'){b.vx=lerp(b.vx,b.face*(0.5+b.phase*0.22),0.06);
  if(b.tt<=0){const opts=b.phase===1?['spit','slam','spit']:(b.phase===2?['spit','slam','rain','summon']:['charge','rain','slam','spit','charge']);
   b.st=pick(opts);b.tt=b.st==='spit'?34:(b.st==='slam'?30:(b.st==='rain'?46:(b.st==='summon'?40:36)));}}
 else if(b.st==='roar'){b.vx=0;if(b.tt%6===0)burst(cx,cy,6,G,2.6);if(b.tt<=0){b.st='idle';b.tt=30;}}
 else if(b.st==='spit'){b.vx*=0.85;
  if(b.tt<=0){const n=2+b.phase;
   for(let i=0;i<n;i++){const a=Math.atan2(pcy-cy,pcx-cx)+(i-(n-1)/2)*0.22;
    projs.push({x:cx,y:b.y+16,vx:Math.cos(a)*3,vy:Math.sin(a)*3-0.5,r:4,l:220,g:0.045,hostile:true,t:0});}
   SFX.spore();burst(cx,b.y+16,10,G,2);b.st='idle';b.tt=48-b.phase*8;}}
 else if(b.st==='slam'){b.vx*=0.8;if(b.tt===14){b.vy=-8.4;b.vx=b.face*2.2;}
  if(b.tt<14&&b.ground&&b.vy===0){shake=9;SFX.hit();burst(cx,b.y+b.h,20,W,3);
   for(let s=-1;s<=1;s+=2)projs.push({x:cx,y:b.y+b.h-6,vx:s*3.4,vy:0,r:6,l:120,g:0,hostile:true,t:0,wave:true});
   b.st='idle';b.tt=44-b.phase*6;}
  if(b.tt<-60){b.st='idle';b.tt=30;}}
 else if(b.st==='rain'){b.vx*=0.8;
  if(b.tt>0&&b.tt%7===0){const x=ri(40,RW*TILE-40);
   projs.push({x:x,y:20,vx:0,vy:2.6,r:4,l:260,g:0.03,hostile:true,t:0});
   parts.push({x:x,y:26,vx:0,vy:0,l:16,m:16,c:G,s:0,g:0,ring:1});}
  if(b.tt<=0){b.st='idle';b.tt=40;}}
 else if(b.st==='summon'){b.vx*=0.8;
  if(b.tt<=0){for(let s=-1;s<=1;s+=2){const f=spawnFoe('hopper',cx+s*40,b.y+b.h,-1);foes.push(f);
   burst(f.x+f.w/2,f.y+f.h/2,10,G,2.4);}SFX.boss();b.st='idle';b.tt=60;}}
 else if(b.st==='charge'){if(b.tt>0){b.vx=0;if(b.tt%5===0)burst(cx,b.y+b.h-4,3,W,1.4);}
  else{b.vx=b.face*(4.2+b.phase*0.4);if(rnd()<0.6)dust(cx,b.y+b.h,2);
   if(b.wall!==0||b.x<24||b.x>RW*TILE-24-b.w){b.st='idle';b.tt=52;shake=8;SFX.hit();burst(cx+b.face*20,cy,16,W,3);}}}
 b.wall=moveX(b);b.ground=moveY(b)===1;b.x=clamp(b.x,16,RW*TILE-16-b.w);
 if(!p.dead&&overlap(b,p))hurtPlayer(1,cx);}
function updProjs(){const p=player;
 for(let i=projs.length-1;i>=0;i--){const q=projs[i];q.t++;q.l--;q.vy+=q.g;q.x+=q.vx;q.y+=q.vy;
  if(q.t%3===0&&parts.length<300)parts.push({x:q.x,y:q.y,vx:0,vy:0,l:9,m:9,c:G,s:1,g:0});
  const tx=Math.floor(q.x/TILE),ty=Math.floor(q.y/TILE);
  let hit=solidTile(tx,ty,p);if(q.wave&&!solidTile(tx,ty+1,p))hit=true;
  if(hit||q.l<=0||q.x<0||q.x>RW*TILE||q.y>RH*TILE){burst(q.x,q.y,5,G,1.6);projs.splice(i,1);continue;}
  if(overlap({x:q.x-q.r,y:q.y-q.r,w:q.r*2,h:q.r*2},p)){hurtPlayer(1,q.x);burst(q.x,q.y,7,W,2);projs.splice(i,1);}}}
function updDrops(){const p=player,pcx=p.x+p.w/2,pcy=p.y+p.h/2;
 for(let i=drops.length-1;i>=0;i--){const d=drops[i];d.l--;d.ph++;d.vy+=0.16;d.vx*=0.99;
  const dd=Math.max(0.01,dist(d.x,d.y,pcx,pcy));
  if(dd<52){const s=dd<20?0.55:0.3;d.vx+=(pcx-d.x)/dd*s;d.vy+=(pcy-d.y)/dd*s;}
  d.x+=d.vx;d.y+=d.vy;
  const tx=Math.floor(d.x/TILE),ty=Math.floor((d.y+3)/TILE),c=tchar(tx,ty);
  if((c==='#'||c==='='||c==='B')&&d.vy>0){d.y=ty*TILE-3;d.vy*=-0.42;d.vx*=0.7;}
  if(d.x<4||d.x>RW*TILE-4)d.vx*=-0.6;
  if(dd<12){if(d.t==='spore'){run.spores++;SFX.spore();burst(d.x,d.y,3,G,1);}
   else if(player.hp<player.max){player.hp++;SFX.heal();toast('РОСА ГРИБНИЦЫ: +1 МАСКА');burst(d.x,d.y,8,W,1.6);}
   else{run.spores+=5;SFX.spore();}drops.splice(i,1);}
  else if(d.l<=0)drops.splice(i,1);}}
const RELICS=[{id:'sharp',n:'ОСТРЫЙ СЕРП',d:'+1 к урону серпа',ic:'sickle'},
{id:'light',n:'ЛЁГКИЙ ПЛАЩ',d:'Рывок перезаряжается вдвое быстрее',ic:'cloak'},
{id:'grip',n:'ЦЕПКИЕ СПОРЫ',d:'Удар вниз возвращает рывок и двойной прыжок',ic:'claw'},
{id:'shell',n:'ПАНЦИРЬ ШЛЯПКИ',d:'+1 маска и полное исцеление',ic:'cap'},
{id:'reach',n:'ДЛИННЫЙ СЕРП',d:'Дальность удара +40%',ic:'blade'},
{id:'symb',n:'СИМБИОЗ',d:'Удары дают вдвое больше зарядов',ic:'orb'},
{id:'greed',n:'ЖАДНАЯ ГРИБНИЦА',d:'+50% спор с поверженных тварей',ic:'spore'},
{id:'second',n:'ВТОРОЕ ДЫХАНИЕ',d:'Один раз за забег спасает от смерти',ic:'heart'},
{id:'thorn',n:'ШИПАСТЫЙ ПЛАЩ',d:'Рывок наносит 2 урона тварям',ic:'thorn'}];
function openRelic(){const pool=RELICS.filter(function(r){return run.relics.indexOf(r.id)<0;}),opts=[];
 while(opts.length<3&&pool.length)opts.push(pool.splice(Math.floor(rnd()*pool.length),1)[0]);
 if(!opts.length){run.spores+=40;toast('ТАЙНИК ПУСТ: +40 СПОР');return;}
 const box=$('relicCards');box.innerHTML='';
 opts.forEach(function(r){const el=document.createElement('div');el.className='card';
  const c=document.createElement('canvas');c.width=16;c.height=16;drawIcon(c.getContext('2d'),r.ic);el.appendChild(c);
  const n=document.createElement('div');n.className='nm';n.textContent=r.n;el.appendChild(n);
  const d=document.createElement('div');d.className='ds';d.textContent=r.d;el.appendChild(d);
  el.addEventListener('click',function(){takeRelic(r.id);});box.appendChild(el);});
 SFX.fire();show('relic');}
function takeRelic(id){run.relics.push(id);if(id==='shell'){player.max++;player.hp=player.max;}
 SFX.heal();show(null);toast('РЕЛИКВИЯ: '+RELICS.filter(function(r){return r.id===id;})[0].n);
 burst(player.x+player.w/2,player.y+player.h/2,20,G,2.6);}
function updProps(){const p=player,pcx=p.x+p.w/2,pcy=p.y+p.h/2;room.nearProp=null;
 for(let i=0;i<room.props.length;i++){const o=room.props[i];o.ph++;
  if(o.t==='cache'&&!o.used&&dist(pcx,pcy,o.x,o.y)<14){o.used=true;
   const n=Math.round(ri(5,11)*luckMul());run.spores+=n;SFX.spore();burst(o.x,o.y,14,G,2.4);toast('+'+n+' СПОР');}
  if((o.t==='fire'||o.t==='shrine'||o.t==='chest')&&dist(pcx,pcy,o.x,o.y-8)<26&&(o.t==='fire'||!o.used))room.nearProp=o;}
 if(room.nearProp&&EDGE.up&&!player.climb){const o=room.nearProp;
  if(o.t==='fire'){player.hp=player.max;player.charge=player.maxCharge;run.check=key(room.gx,room.gy);
   for(const k in world.cells)world.cells[k].killed={};
   SFX.fire();burst(o.x,o.y-8,26,G,2.6);toast('КОСТЁР: СИЛЫ ВОССТАНОВЛЕНЫ, ЛЕС ПРОСНУЛСЯ');}
  else if(o.t==='shrine'){o.used=true;const ab=['dash','djump','burst'][o.idx];run.has[ab]=true;
   SFX.heal();shake=5;flash=4;burst(o.x,o.y-10,34,G,3.2);
   const info={dash:['РЫВОК','РЫВОК / SHIFT — СКВОЗЬ ТВАРЕЙ И ВРАТА','dash'],
    djump:['ДВОЙНОЙ ПРЫЖОК','ПРЫЖОК В ВОЗДУХЕ ЕЩЁ РАЗ','wing'],
    burst:['СПОРОВЫЙ ВЗРЫВ','3 ЗАРЯДА СПОР — ВЗРЫВ ВОКРУГ СЕБЯ','burst']}[ab];
   banner={t:200,title:info[0],sub:info[1],icon:info[2]};}
  else if(o.t==='chest'){o.used=true;openRelic();}}}
function goRoom(dir){if(trans>0||room.locked)return;const nk=room.exits[dir];if(!nk)return;
 transTo=nk;transDir=dir;trans=1;SFX.door();}
function loadRoom(k,from){room=buildRoom(world.cells[k]);
 if(!room.visited){room.visited=true;run.rooms++;}
 room.seen=true;for(const d in room.exits)world.cells[room.exits[d]].seen=true;
 foes=[];projs=[];drops=[];parts=[];boss=null;room.locked=false;
 for(let i=0;i<room.foes.length;i++){const s=room.foes[i];if(room.killed[s.i])continue;foes.push(spawnFoe(s.type,s.x,s.y,s.i));}
 const p=player;p.vx=0;p.vy=0;p.dashT=0;p.climb=false;p.trail=[];
 if(from==='left'){p.x=2*TILE;p.y=15*TILE-p.h;}
 else if(from==='right'){p.x=(RW-3)*TILE-p.w;p.y=15*TILE-p.h;}
 else if(from==='up'){p.x=19*TILE+3;p.y=2*TILE;p.vy=1;}
 else if(from==='down'){p.x=16*TILE+2;p.y=(RH-3)*TILE-p.h;}
 else{const s=room.props.filter(function(o){return o.t==='fire';})[0];
  const sx=s?s.x:19*TILE,sy=s?s.y:24*TILE;p.x=safeSpawn(sx,sy)-p.w/2;p.y=sy-p.h;}
 p.inv=Math.max(p.inv,30);
 cam.x=clamp(p.x-VW/2,0,RW*TILE-VW);cam.y=clamp(p.y-VH/2,0,RH*TILE-VH);roomNameT=150;
 if(room.kind==='boss'&&!room.cleared)spawnBoss();}
function updCam(){const p=player;
 cam.x=lerp(cam.x,clamp(p.x+p.w/2-VW/2+p.vx*13,0,RW*TILE-VW),0.13);
 cam.y=lerp(cam.y,clamp(p.y+p.h/2-VH/2+clamp(p.vy*5,-26,30),0,RH*TILE-VH),0.13);}
