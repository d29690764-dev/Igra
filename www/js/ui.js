// www/js/ui.js — цикл, меню, кодекс, диалоги NPC, настройки, запуск
'use strict';
const LORE=[
{id:'l1',t:'О ЗОНТИКАХ',x:'Мухоморы уверены, что шляпка — это зонтик. Дождь они не видели ни разу, но зонтики у всех.'},
{id:'l2',t:'О ГРИБНИЦЕ',x:'Грибница — это одна большая память. Иногда она забывает, где оставила тебя. Обычно — в шипах.'},
{id:'l3',t:'О МАТЕРИ',x:'Матерь Мухоморов не злая. Она просто очень громко просит не топтаться по её детям.'},
{id:'l4',t:'О СВЕТЛЯЧКАХ',x:'Светлячки на кронах доживают пенсию. Светят по расписанию: с заката до второго зевака.'},
{id:'l5',t:'О СЕРПЕ',x:'Серп выкован из старого зонтика. Поэтому он так хорошо режет дождь и чужие планы.'},
{id:'l6',t:'О КОСТРАХ',x:'Костёр мицелия не греет. Он вспоминает тепло — и этого хватает.'},
{id:'l7',t:'О ПУГОВКЕ',x:'Пуговка торгует всем, что нашла. Однажды продала свой рюкзак. Потом выкупила. Потом снова продала.'},
{id:'mother',t:'ПОСЛЕ БИТВЫ',x:'Матерь опала тихо, как шляпка с ножки. Лес выдохнул. Кто-то внизу уже точит новый зонтик.'}];
const DIALOG={
truffle_start:{who:'ДЕДУШКА ТРЮФЕЛЬ',face:'truffle',text:'О, шляпка на ножках! Живая, представь. Я тут архив веду. Точнее, вёл. Теперь больше плесень веду.',next:'truffle_2'},
truffle_2:{who:'ДЕДУШКА ТРЮФЕЛЬ',face:'truffle',text:'Внизу, в Корневых Колодцах, живёт Матерь Мухоморов. Она не злая — она мама. А мамы, знаешь ли, кусаются основательно.',next:'truffle_3'},
truffle_3:{who:'ДЕДУШКА ТРЮФЕЛЬ',face:'truffle',text:'Возьми двадцать мицелия. Не спорь, я всё равно забуду, что давал. И читай таблички — лес любит, когда его читают.',
 set:{metTruffle:true},give:20,choices:[{t:'Что за таблички?',to:'truffle_lore'},{t:'Спасибо, дедушка.',to:'truffle_bye'}]},
truffle_lore:{who:'ДЕДУШКА ТРЮФЕЛЬ',face:'truffle',text:'Каменные таблички со светящимися буквами. Подойди и жми вверх. Всё, что прочтёшь, попадёт в Кодекс. Даже то, что не стоило читать.',next:'truffle_bye'},
truffle_bye:{who:'ДЕДУШКА ТРЮФЕЛЬ',face:'truffle',text:'Иди. И не наступай на мухоморов без крайней необходимости. Крайняя необходимость — это когда они первые начали.',end:true},
truffle_again:{who:'ДЕДУШКА ТРЮФЕЛЬ',face:'truffle',text:'Снова ты? Прекрасно. Я как раз забыл, кому дал двадцать мицелия. Надеюсь, не тебе.',
 choices:[{t:'Расскажи о Матери.',to:'truffle_2'},{t:'Просто постоять рядом.',to:'truffle_bye'}]},
pugovka_start:{who:'ПУГОВКА',face:'pugovka',text:'Тсс! Торговля! У меня есть всё: споры, дары, надежда. Надежда закончилась, остались дары.',next:'pugovka_2'},
pugovka_2:{who:'ПУГОВКА',face:'pugovka',text:'Тридцать спор — и грибница выдаст тебе случайный дар. Честно? Честно. Случайно? Очень.',
 set:{metPugovka:true},choices:[{t:'Купить дар (30 спор)',to:'pugovka_buy'},{t:'Дорого. Пойду.',to:'pugovka_bye'}]},
pugovka_buy:{who:'ПУГОВКА',face:'pugovka',text:'...',trade:true},
pugovka_bye:{who:'ПУГОВКА',face:'pugovka',text:'Как знаешь. Я всё равно тут стою. Меня буквально прибили к этому пню.',end:true},
pugovka_again:{who:'ПУГОВКА',face:'pugovka',text:'Опять ты! Товар тот же, цены те же, энтузиазм меньше.',
 choices:[{t:'Купить дар (30 спор)',to:'pugovka_buy'},{t:'Не сегодня.',to:'pugovka_bye'}]}};
let dialogue=null,dlgTimer=0,dlgShown=0;
function npcNode(id){if(id==='truffle')return save.met.metTruffle?'truffle_again':'truffle_start';
 return save.met.metPugovka?'pugovka_again':'pugovka_start';}
function openDialogue(id){dialogue={node:npcNode(id),npc:id};dlgShown=0;dlgTimer=0;SFX.page();renderDialogue();}
function renderDialogue(){
 const n=DIALOG[dialogue.node];if(!n){closeDialogue();return;}
 if(n.trade){doTrade();return;}
 $('dlg').classList.add('on');$('dlgName').textContent=n.who;
 const fc=$('dlgFace').getContext('2d');fc.clearRect(0,0,112,112);
 fc.fillStyle='#16302a';fc.fillRect(0,0,112,112);
 const f=NPCS.map[n.face+'0'];
 if(f)fc.drawImage(NPCS.c,f.sx,f.sy,NPCS.fw*ART,NPCS.fh*ART,4,4,104,108);
 $('dlgText').textContent=n.text.slice(0,dlgShown);
 const ch=$('dlgChoices');ch.innerHTML='';
 if(dlgShown>=n.text.length){
  if(n.choices)n.choices.forEach(function(c){const b=document.createElement('button');b.textContent=c.t;
   b.addEventListener('click',function(e){e.stopPropagation();SFX.ui();gotoNode(c.to);});ch.appendChild(b);});
  $('dlgHint').textContent=n.choices?'ВЫБЕРИ ОТВЕТ':(n.end?'↑ / тап — закончить':'↑ / тап — далее');
 }else $('dlgHint').textContent='';
 if(n.set){for(const k in n.set)save.met[k]=n.set[k];persist();}
 if(n.give){save.myc+=n.give;persist();toast('+'+n.give+' МИЦЕЛИЯ');n.give=0;}}
function gotoNode(id){dialogue.node=id;dlgShown=0;dlgTimer=0;SFX.page();renderDialogue();}
function advDialogue(){if(!dialogue)return;const n=DIALOG[dialogue.node];if(!n){closeDialogue();return;}
 if(dlgShown<n.text.length){dlgShown=n.text.length;renderDialogue();return;}
 if(n.choices)return;
 if(n.end||!n.next){closeDialogue();return;}
 gotoNode(n.next);}
function closeDialogue(){dialogue=null;$('dlg').classList.remove('on');persist();}
function doTrade(){
 if(!run||run.spores<30){$('dlgText').textContent='Тридцать спор, шляпка. У тебя '+((run&&run.spores)||0)+'. Грибница не работает в долг.';
  $('dlgChoices').innerHTML='';$('dlgHint').textContent='↑ / тап — закончить';
  dialogue.node='pugovka_bye';dlgShown=999;SFX.lock();return;}
 run.spores-=30;closeDialogue();openRelic();}
$('dlg').addEventListener('click',function(){advDialogue();});
function dlgTick(){if(!dialogue)return;const n=DIALOG[dialogue.node];if(!n)return;
 if(dlgShown<n.text.length){dlgTimer++;if(dlgTimer>=2){dlgTimer=0;dlgShown+=2;
  if(dlgShown%6===0)SFX.talk();renderDialogue();}}
 if(EDGE.up||EDGE.jump||EDGE.atk)advDialogue();}
function ambTick(){for(let i=0;i<amb.length;i++){const a=amb[i];a.y-=a.s;a.x+=Math.sin((tickN+a.ph)*.012)*.4;
  if(a.y<-6){a.y=VH+6;a.x=Math.random()*VW;}if(a.x<-6)a.x=VW+6;else if(a.x>VW+6)a.x=-6;}
 if(A.ready&&A.on){A.bell--;if(A.bell<=0){A.bell=ri(340,820);SFX.bell();}}}
function titleTick(){player.anim++;player.ground=true;
 const hi=Math.max(0,RW*TILE-VW);
 cam.x=clamp(cam.x+.16,-Math.round(VW*.10),hi+Math.round(VW*.10));
 if(cam.x>=hi+Math.round(VW*.10)-1)cam.x=-Math.round(VW*.10);
 cam.y=lerp(cam.y,RH*TILE-VH,.05);updParts();}
function tick(){tickN++;readEdges();ambTick();
 if(dialogue){dlgTick();return;}
 if(banner){banner.t--;if(banner.t<=0||EDGE.jump||EDGE.atk||EDGE.dash)banner=null;return;}
 if(mode==='title'){titleTick();return;}
 if(mode!=='play'||overlay)return;
 if(trans>0){trans++;if(trans===12)loadRoom(transTo,transDir);if(trans>24)trans=0;return;}
 if(freeze>0){freeze--;updParts();return;}
 run.time++;updPlayer();
 if(mode!=='play')return;
 updFoes();if(boss)updBoss();updProjs();updDrops();updProps();updParts();updCam();
 if(roomNameT>0)roomNameT--;if(toastT>0)toastT--;
 if(shake>.05&&!save.cfg.shake)shake=0;else if(shake>.05)shake*=.86;else shake=0;
 if(flash>0)flash--;}
let last=0,acc=0;
function loop(now){requestAnimationFrame(loop);if(!last)last=now;
 let dt=(now-last)/1000;last=now;if(dt>.25)dt=.25;acc+=dt;let n=0;
 while(acc>=1/60&&n<5){tick();acc-=1/60;n++;}render();}
const OVS={title:'ovTitle',pause:'ovPause',cfg:'ovCfg',myc:'ovMyc',codex:'ovCodex',relic:'ovRelic',dead:'ovDead',win:'ovWin',map:'ovMap'};
function show(name){for(const k in OVS)$(OVS[k]).classList.toggle('on',k===name);
 overlay=name||null;document.body.classList.toggle('play',mode==='play');
 $('btnPause').style.display=mode==='play'?'flex':'none';}
function togglePause(){if(mode!=='play')return;
 if(dialogue){closeDialogue();return;}
 if(overlay==='pause')show(null);
 else if(!overlay){SFX.ui();$('pauseInfo').textContent='СПОРЫ: '+run.spores+'   РЕЛИКВИИ: '+run.relics.length+'   '+DIFF[save.cfg.diff].n;show('pause');}
 else if(overlay==='map'||overlay==='cfg')show('pause');}
function toggleMap(){if(mode!=='play'||dialogue)return;if(overlay==='map')show(null);
 else if(!overlay||overlay==='pause'){SFX.ui();show('map');}}
function startRun(){aInit();aResume();world=genWorld(save.depth);newRun();mode='play';
 loadRoom('0,0','spawn');show(null);SFX.fire();toast('НАЙДИ СЕРДЦЕ МИЦЕЛИЯ. И ПОЗДОРОВАЙСЯ С ДЕДУШКОЙ.');}
function buildTitle(){world=genWorld(1);room=buildRoom(world.start);run=null;boss=null;
 foes=[];projs=[];drops=[];parts=[];player=makePlayer(0,0);
 const f=room.props.filter(function(o){return o.t==='fire';})[0];
 const sx=f?f.x:19*TILE,sy=f?f.y:24*TILE;
 player.x=safeSpawn(sx,sy)-10;player.y=sy-player.h;player.face=-1;
 cam.x=clamp(player.x-VW/2,0,Math.max(0,RW*TILE-VW));cam.y=RH*TILE-VH;mode='title';}
function titleInfo(){$('titleInfo').innerHTML='ГЛУБИНА '+save.depth+' &nbsp;·&nbsp; МИЦЕЛИЙ '+save.myc+' &nbsp;·&nbsp; ПОБЕД '+save.wins+
 '<br>СЛОЖНОСТЬ: '+DIFF[save.cfg.diff].n+' &nbsp;·&nbsp; ЗАПИСЕЙ: '+save.lore.length+'/'+LORE.length+
 '<br><span class="tg">ЦЕЛЬ:</span> пройти лес вглубь и вверх, разговориться с грибами и найти Матерь Мухоморов.';}
function syncSound(){A.on=!!save.cfg.sound;if(A.master)A.master.gain.value=A.on?.5:0;
 const b=$('btnSound');b.classList.toggle('off',!A.on);b.innerHTML=A.on?'&#9834;':'&#10005;';}
function buildCfg(){const sd=$('segDiff');sd.innerHTML='';
 DIFF.forEach(function(d,i){const b=document.createElement('button');b.textContent=d.n;
  b.className=save.cfg.diff===i?'sel':'';
  b.addEventListener('click',function(){save.cfg.diff=i;persist();SFX.ui();buildCfg();titleInfo();
   if(mode==='play')toast('СЛОЖНОСТЬ ИЗМЕНИТСЯ СО СЛЕДУЮЩЕГО ЗАБЕГА');});sd.appendChild(b);});
 $('diffDesc').textContent=DIFF[save.cfg.diff].d;
 const sq=$('segQual');sq.innerHTML='';
 QUALS.forEach(function(q){const b=document.createElement('button');b.textContent=q.n;
  b.className=Math.abs(save.cfg.qual-q.v)<.05?'sel':'';
  b.addEventListener('click',function(){save.cfg.qual=q.v;persist();setQuality(q.v);SFX.ui();buildCfg();});sq.appendChild(b);});
 const st=$('segToggles');st.innerHTML='';
 [['sound','ЗВУК'],['vibe','ВИБРО'],['touch','СЕНСОР'],['shake','ТРЯСКА']].forEach(function(t){
  const b=document.createElement('button');b.textContent=t[1]+(save.cfg[t[0]]?' ВКЛ':' ВЫКЛ');
  b.className=save.cfg[t[0]]?'sel':'';
  b.addEventListener('click',function(){save.cfg[t[0]]=save.cfg[t[0]]?0:1;persist();SFX.ui();syncSound();buildCfg();
   $('pad').classList.toggle('touch',!!save.cfg.touch);});st.appendChild(b);});}
function buildMyc(){$('mycBal').textContent='МИЦЕЛИЙ: '+save.myc;const box=$('upList');box.innerHTML='';
 UPG.forEach(function(u){const lv=save.up[u.id],cost=u.cost(lv),maxed=lv>=u.max;
  const row=document.createElement('div');row.className='up';
  const c=document.createElement('canvas');c.width=64;c.height=64;
  c.getContext('2d').drawImage(icon(u.ic),0,0,64,64);row.appendChild(c);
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
let codexTab='ctrl';
function rowsHTML(data){return '<table>'+data.map(function(r){return '<tr><td>'+r[0]+'</td><td>'+r[1]+'</td></tr>';}).join('')+'</table>';}
function buildCodex(){
 const tabs=[['ctrl','УПРАВЛЕНИЕ'],['tips','ОБЫЧАИ'],['foes','ТВАРИ'],['abil','СПОСОБНОСТИ'],['lore','ЗАПИСИ'],['relics','РЕЛИКВИИ']];
 const tb=$('codexTabs');tb.innerHTML='';
 tabs.forEach(function(t){const b=document.createElement('button');b.textContent=t[1];
  b.className=codexTab===t[0]?'sel':'';
  b.addEventListener('click',function(){codexTab=t[0];SFX.ui();buildCodex();});tb.appendChild(b);});
 const body=$('codexBody');
 if(codexTab==='ctrl')body.innerHTML=rowsHTML([['ДВИЖЕНИЕ','WASD / стрелки · левый джойстик'],
  ['ПРЫЖОК','ПРОБЕЛ, K · ПРЫЖ (удерживай — выше)'],['УДАР','J, X · УДАР'],
  ['ВВЕРХ / ВНИЗ','W или S + удар · джойстик ↑/↓ + УДАР'],['РЫВОК','SHIFT, L · РЫВОК'],
  ['ЧИХАНИЕ','I, V · ЧИХ (3 заряда)'],['РАЗГОВОР / КОСТЁР','W возле объекта · джойстик ↑'],
  ['КАРТА / ПАУЗА','M / ESC · кнопки сверху']]);
 else if(codexTab==='tips')body.innerHTML=rowsHTML([
  ['ПОГО','Удар вниз в воздухе отскакивает от тварей, шипов и батутов и возвращает рывок.'],
  ['СТЕНЫ','Держи направление к стене и жми прыжок — плащ оттолкнётся.'],
  ['НИТИ','Нити мицелия пронизывают локацию: по ним ползают вверх и вниз.'],
  ['ПОТОКИ','Светящиеся столбы спор поднимают вверх без прыжков.'],
  ['ВРАТА','Споровые врата пропускают только рывок. За ними тайники.'],
  ['КОСТЁР','Лечит и сохраняет точку возврата, но будит всех тварей леса.'],
  ['СМЕРТЬ','Забег кончается. Половина спор становится мицелием.'],
  ['ЗАПИСИ','Светящиеся таблички пополняют Кодекс. Читай — дедушка просил.']]);
 else if(codexTab==='foes')body.innerHTML=rowsHTML([
  ['МОКРИЦА-СПОРОВИК','Стажёр. Ползает и бросается в рывок, если почует шляпку рядом.'],
  ['МУХОМОР-ПРЫГУН','Приседает, копит обиду и прыгает точно в тебя.'],
  ['МУХОМОР-ПЛЕВАКА','Врос в землю. Раздувается и плюётся. Плевки сбиваются серпом.'],
  ['МУХОМОР-СТРАЖ','На самом деле очень добрый. Просто выражает это тараном.'],
  ['СПОРОМОТЫЛЁК','Кружит и пикирует. Отличная опора для пого-прыжков.'],
  ['МАТЕРЬ МУХОМОРОВ','Три фазы: плевки, спорный дождь, таран. Призывает прыгунов.']]);
 else if(codexTab==='abil')body.innerHTML=rowsHTML([
  ['ПАНИЧЕСКОЕ СКОЛЬЖЕНИЕ','Святилище I: рывок сквозь тварей и врата, неуязвимость.'],
  ['ГРАВИТАЦИОННЫЙ БУНТ','Святилище II: второй толчок в воздухе.'],
  ['ЧИХАНИЕ ГРИБНИЦЫ','Святилище III: три заряда спор — круговой взрыв.'],
  ['ЗАРЯДЫ','Каждый удар по живой твари и каждый сбитый плевок дают заряд.']]);
 else if(codexTab==='relics')body.innerHTML=rowsHTML(RELICS.map(function(r){return [r.n,r.d];}));
 else{let h='';LORE.forEach(function(l){const got=save.lore.indexOf(l.id)>=0;
   h+='<div class="lore'+(got?'':' locked')+'"><b>'+l.t+'</b><br>'+(got?l.x:'Запись ещё не найдена в лесу.')+'</div>';});
  body.innerHTML=h;}}
function resize(){applyViewport();
 const w=window.innerWidth,h=window.innerHeight;
 document.body.classList.toggle('rot',h>w*1.15&&w<860);}
let rsT=0;
function queueResize(){clearTimeout(rsT);rsT=setTimeout(resize,90);}
function on(id,fn){$(id).addEventListener('click',function(e){e.preventDefault();aInit();aResume();SFX.ui();fn();});}
on('bPlay',function(){startRun();});
on('bMyc',function(){buildMyc();show('myc');});
on('bCodex',function(){buildCodex();show('codex');});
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
 try{localStorage.removeItem(SKEY);localStorage.removeItem(OLDKEY);}catch(e){}
 save=load();persist();buildCfg();buildMyc();titleInfo();syncSound();
 $('pad').classList.toggle('touch',!!save.cfg.touch);}});
$('btnSound').addEventListener('click',function(e){e.preventDefault();aInit();aResume();
 save.cfg.sound=save.cfg.sound?0:1;persist();syncSound();buildCfg();});
$('btnPause').addEventListener('click',function(e){e.preventDefault();aInit();aResume();togglePause();});
window.addEventListener('resize',queueResize);
window.addEventListener('orientationchange',function(){setTimeout(resize,220);setTimeout(resize,600);});
if(window.visualViewport)window.visualViewport.addEventListener('resize',queueResize);
document.addEventListener('contextmenu',function(e){e.preventDefault();});
document.addEventListener('pointerdown',function(){aInit();aResume();},{passive:true});
document.addEventListener('touchmove',function(e){if(e.touches.length>1)e.preventDefault();},{passive:false});
document.addEventListener('visibilitychange',function(){if(document.hidden&&mode==='play'&&!overlay&&!dialogue)show('pause');});
setQuality(save.cfg.qual||1);
bakeAllArt();bakeSprites();
(function(){const g=$('crest').getContext('2d');g.clearRect(0,0,128,128);g.drawImage(icon('cap'),0,0,128,128);})();
resize();buildTitle();buildCfg();buildMyc();titleInfo();syncSound();
$('pad').classList.toggle('touch',!!save.cfg.touch);show('title');requestAnimationFrame(loop);
