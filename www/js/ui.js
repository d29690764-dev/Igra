// www/js/ui.js
// Игровой цикл, титульная сцена, меню, пауза, настройки, мицелий, кодекс,
// привязка кнопок, масштабирование под экран и запуск игры.
'use strict';
function ambTick(){for(let i=0;i<amb.length;i++){const a=amb[i];a.y-=a.s;a.x+=Math.sin((tickN+a.ph)*0.012)*0.22;
  if(a.y<-4){a.y=VH+4;a.x=Math.random()*VW;}if(a.x<-4)a.x=VW+4;else if(a.x>VW+4)a.x=-4;}
 if(A.ready&&A.on){A.bell--;if(A.bell<=0){A.bell=ri(340,820);SFX.bell();}}}
function titleTick(){player.anim++;player.ground=true;cam.x=clamp(cam.x+0.09,0,RW*TILE-VW);
 if(cam.x>=RW*TILE-VW-1)cam.x=0;cam.y=lerp(cam.y,RH*TILE-VH,0.05);updParts();}
function tick(){tickN++;readEdges();ambTick();
 if(banner){banner.t--;if(banner.t<=0||EDGE.jump||EDGE.atk||EDGE.dash)banner=null;return;}
 if(mode==='title'){titleTick();return;}
 if(mode!=='play'||overlay)return;
 if(trans>0){trans++;if(trans===12)loadRoom(transTo,transDir);if(trans>24)trans=0;return;}
 if(freeze>0){freeze--;updParts();return;}
 run.time++;updPlayer();
 if(mode!=='play')return;
 updFoes();if(boss)updBoss();updProjs();updDrops();updProps();updParts();updCam();
 if(roomNameT>0)roomNameT--;if(toastT>0)toastT--;
 if(shake>0.05&&!save.cfg.shake)shake=0;else if(shake>0.05)shake*=0.86;else shake=0;
 if(flash>0)flash--;}
let last=0,acc=0;
function loop(now){requestAnimationFrame(loop);if(!last)last=now;
 let dt=(now-last)/1000;last=now;if(dt>0.25)dt=0.25;acc+=dt;let n=0;
 while(acc>=1/60&&n<5){tick();acc-=1/60;n++;}render();}
const OVS={title:'ovTitle',pause:'ovPause',cfg:'ovCfg',myc:'ovMyc',codex:'ovCodex',relic:'ovRelic',dead:'ovDead',win:'ovWin',map:'ovMap'};
function show(name){for(const k in OVS)$(OVS[k]).classList.toggle('on',k===name);
 overlay=name||null;document.body.classList.toggle('play',mode==='play');
 $('btnPause').style.display=mode==='play'?'flex':'none';}
function togglePause(){if(mode!=='play')return;
 if(overlay==='pause')show(null);
 else if(!overlay){SFX.ui();$('pauseInfo').textContent='СПОРЫ: '+run.spores+'   РЕЛИКВИИ: '+run.relics.length+'   '+DIFF[save.cfg.diff].n;show('pause');}
 else if(overlay==='map'||overlay==='cfg')show('pause');}
function toggleMap(){if(mode!=='play')return;if(overlay==='map')show(null);
 else if(!overlay||overlay==='pause'){SFX.ui();show('map');}}
function startRun(){aInit();aResume();world=genWorld(save.depth);newRun();mode='play';
 loadRoom('0,0','spawn');show(null);SFX.fire();toast('НАЙДИ СЕРДЦЕ МИЦЕЛИЯ И ПОВЕРГНИ МАТЕРЬ');}
function buildTitle(){world=genWorld(1);room=buildRoom(world.start);run=null;boss=null;
 foes=[];projs=[];drops=[];parts=[];player=makePlayer(0,0);
 const f=room.props.filter(function(o){return o.t==='fire';})[0];
 const sx=f?f.x:19*TILE,sy=f?f.y:24*TILE;
 player.x=safeSpawn(sx,sy)-5;player.y=sy-player.h;player.face=-1;
 cam.x=clamp(player.x-VW/2,0,RW*TILE-VW);cam.y=RH*TILE-VH;mode='title';}
function titleInfo(){$('titleInfo').innerHTML='ГЛУБИНА '+save.depth+' &nbsp; МИЦЕЛИЙ '+save.myc+' &nbsp; ПОБЕД '+save.wins+
 '<br>СЛОЖНОСТЬ: '+DIFF[save.cfg.diff].n+'<br><span class="tg">ЦЕЛЬ:</span> пройти лес вглубь и вверх и найти Матерь Мухоморов.';}
function syncSound(){A.on=!!save.cfg.sound;if(A.master)A.master.gain.value=A.on?0.55:0;
 const b=$('btnSound');b.classList.toggle('off',!A.on);b.innerHTML=A.on?'&#9834;':'&#10005;';}
function buildCfg(){const sd=$('segDiff');sd.innerHTML='';
 DIFF.forEach(function(d,i){const b=document.createElement('button');b.textContent=d.n;
  b.className=save.cfg.diff===i?'sel':'';
  b.addEventListener('click',function(){save.cfg.diff=i;persist();SFX.ui();buildCfg();titleInfo();
   if(mode==='play')toast('СЛОЖНОСТЬ ИЗМЕНИТСЯ СО СЛЕДУЮЩЕГО ЗАБЕГА');});sd.appendChild(b);});
 $('diffDesc').textContent=DIFF[save.cfg.diff].d;
 const st=$('segToggles');st.innerHTML='';
 [['sound','ЗВУК'],['vibe','ВИБРО'],['touch','СЕНСОР'],['shake','ТРЯСКА']].forEach(function(t){
  const b=document.createElement('button');b.textContent=t[1]+(save.cfg[t[0]]?' ВКЛ':' ВЫКЛ');
  b.className=save.cfg[t[0]]?'sel':'';
  b.addEventListener('click',function(){save.cfg[t[0]]=save.cfg[t[0]]?0:1;persist();SFX.ui();syncSound();buildCfg();
   $('pad').classList.toggle('touch',!!save.cfg.touch);});st.appendChild(b);});}
function buildMyc(){$('mycBal').textContent='МИЦЕЛИЙ: '+save.myc;const box=$('upList');box.innerHTML='';
 UPG.forEach(function(u){const lv=save.up[u.id],cost=u.cost(lv),maxed=lv>=u.max;
  const row=document.createElement('div');row.className='up';
  const c=document.createElement('canvas');c.width=16;c.height=16;
  c.style.width='32px';c.style.height='32px';c.style.imageRendering='pixelated';
  const x=c.getContext('2d');x.fillStyle=K;x.fillRect(0,0,16,16);drawIcon(x,u.ic);row.appendChild(c);
  const t=document.createElement('div');t.className='txt';
  t.innerHTML='<div class="nm">'+u.n+'</div><div class="ds">'+u.d+'</div>';
  const pips=document.createElement('div');pips.className='pips';
  for(let i=0;i<u.max;i++){const s=document.createElement('div');s.className='pip'+(i<lv?' f':'');pips.appendChild(s);}
  t.appendChild(pips);row.appendChild(t);
  const b=document.createElement('button');b.className='btn sm';b.textContent=maxed?'ПРЕДЕЛ':(cost+' МЦ');
  if(maxed||save.myc<cost)b.setAttribute('disabled','');
  b.addEventListener('click',function(){if(save.myc<cost||maxed)return;
   save.myc-=cost;save.up[u.id]++;persist();SFX.heal();buildMyc();titleInfo();});
  row.appendChild(b);box.appendChild(row);});}
function rows(id,data){$(id).innerHTML=data.map(function(r){return '<tr><td>'+r[0]+'</td><td>'+r[1]+'</td></tr>';}).join('');}
function fillCodex(){
 rows('ctrlTable',[['ДВИЖЕНИЕ','WASD / стрелки · левый джойстик'],['ПРЫЖОК','ПРОБЕЛ, K · кнопка ПРЫЖОК (удерживай — выше)'],
 ['УДАР','J, X · кнопка УДАР'],['ВВЕРХ / ВНИЗ','W или S + удар · джойстик вверх/вниз + УДАР'],
 ['РЫВОК','SHIFT, L · кнопка РЫВОК'],['ВЗРЫВ','I, V · кнопка СПОРА (3 заряда)'],
 ['КОСТЁР / ДАР','W возле объекта · джойстик вверх'],['КАРТА / ПАУЗА','M / ESC · кнопки сверху']]);
 rows('tipTable',[['ПОГО','Удар вниз в воздухе отскакивает от тварей, шипов и батутов и возвращает рывок.'],
 ['СТЕНЫ','Держи направление к стене и жми прыжок — плащ оттолкнётся.'],
 ['НИТИ','Зелёные нити мицелия пронизывают локацию: по ним ползают вверх и вниз.'],
 ['ПОТОКИ','Светящиеся столбы спор поднимают вверх без прыжков.'],
 ['ВРАТА','Плотные зелёные врата пропускают только рывок. За ними тайники.'],
 ['КОСТЁР','Лечит и сохраняет точку возврата, но будит всех тварей леса.'],
 ['СМЕРТЬ','Забег кончается. Половина спор становится мицелием — вечной силой.'],
 ['ГЛУБИНА','Каждая победа открывает следующий слой: больше комнат, злее твари.']]);
 rows('foeTable',[['МОКРИЦА','Ползает и бросается в рывок, если почует шляпку рядом.'],
 ['ПРЫГУН','Приседает, копит силу и прыгает точно в тебя.'],
 ['ПЛЕВАКА','Врос в землю, раздувается и плюётся спорами. Плевки сбиваются серпом.'],
 ['СТРАЖ','Толстая шляпка, долгий замах, таран. После удара о стену долго отходит.'],
 ['МОТЫЛЁК','Кружит и пикирует. Отличная опора для пого-прыжков.'],
 ['МАТЕРЬ','Три фазы: плевки, спорный дождь, таран. Призывает прыгунов.']]);
 rows('abilTable',[['РЫВОК','Святилище I: скольжение сквозь тварей и врата, неуязвимость.'],
 ['ДВОЙНОЙ ПРЫЖОК','Святилище II: второй толчок в воздухе.'],
 ['ВЗРЫВ','Святилище III: три заряда спор — круговой взрыв.'],
 ['ЗАРЯДЫ','Каждый удар по живой твари и каждый сбитый плевок дают заряд.']]);}
function resize(){const w=window.innerWidth,h=window.innerHeight,ar=VW/VH;let fw=w,fh=w/ar;
 if(fh>h){fh=h;fw=h*ar;}const f=$('frame');f.style.width=Math.floor(fw)+'px';f.style.height=Math.floor(fh)+'px';
 document.body.classList.toggle('rot',h>w*1.15&&w<860);}
function on(id,fn){$(id).addEventListener('click',function(e){e.preventDefault();aInit();aResume();SFX.ui();fn();});}
on('bPlay',function(){startRun();});
on('bMyc',function(){buildMyc();show('myc');});
on('bCodex',function(){show('codex');});
on('bCfg',function(){buildCfg();cfgFrom='title';show('cfg');});
on('bCfg2',function(){buildCfg();cfgFrom='pause';show('cfg');});
on('bCfgBack',function(){show(cfgFrom);});
on('bMycBack',function(){show(mode==='dead'?'dead':'title');titleInfo();});
on('bCodexBack',function(){show('title');});
on('bResume',function(){show(null);});
on('bMap',function(){show('map');});
on('bMapBack',function(){show(null);});
on('bRestart',function(){startRun();});
on('bQuit',function(){buildTitle();titleInfo();show('title');});
on('bAgain',function(){startRun();});
on('bDeadMyc',function(){buildMyc();show('myc');});
on('bDeadMenu',function(){buildTitle();titleInfo();show('title');});
on('bDeeper',function(){save.depth++;persist();startRun();});
on('bWinMenu',function(){save.depth++;persist();buildTitle();titleInfo();show('title');});
on('bWipe',function(){if(window.confirm('Стереть весь прогресс грибницы?')){
 try{localStorage.removeItem(SKEY);}catch(e){}save=load();persist();buildCfg();buildMyc();titleInfo();syncSound();
 $('pad').classList.toggle('touch',!!save.cfg.touch);}});
$('btnSound').addEventListener('click',function(e){e.preventDefault();aInit();aResume();
 save.cfg.sound=save.cfg.sound?0:1;persist();syncSound();buildCfg();});
$('btnPause').addEventListener('click',function(e){e.preventDefault();aInit();aResume();togglePause();});
window.addEventListener('resize',resize);
window.addEventListener('orientationchange',function(){setTimeout(resize,180);});
document.addEventListener('contextmenu',function(e){e.preventDefault();});
document.addEventListener('pointerdown',function(){aInit();aResume();},{passive:true});
document.addEventListener('touchmove',function(e){if(e.touches.length>1)e.preventDefault();},{passive:false});
document.addEventListener('visibilitychange',function(){if(document.hidden&&mode==='play'&&!overlay)show('pause');});
resize();buildTitle();fillCodex();buildCfg();buildMyc();titleInfo();syncSound();
$('pad').classList.toggle('touch',!!save.cfg.touch);show('title');requestAnimationFrame(loop);
