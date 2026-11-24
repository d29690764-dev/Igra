// www/js/ui.js — цикл запускается первым, каждый шаг загрузки изолирован,
// меню, кодекс, диалоги, клятвы, журнал, статистика.
'use strict';
const LORE=[
{id:'l1',t:'О ЗОНТИКАХ',x:'Мухоморы уверены, что шляпка — это зонтик. Дождь они не видели ни разу, но зонтики у всех.'},
{id:'l2',t:'О ГРИБНИЦЕ',x:'Грибница — это одна большая память. Иногда она забывает, где оставила тебя. Обычно — в шипах.'},
{id:'l3',t:'О МАТЕРИ',x:'Матерь Мухоморов не злая. Она просто очень громко просит не топтаться по её детям.'},
{id:'l4',t:'О СВЕТЛЯЧКАХ',x:'Светлячки на кронах доживают пенсию. Светят по расписанию: с заката до второго зевака.'},
{id:'l5',t:'О СЕРПЕ',x:'Серп выкован из старого зонтика. Поэтому он так хорошо режет дождь и чужие планы.'},
{id:'l6',t:'О КОСТРАХ',x:'Костёр мицелия не греет. Он вспоминает тепло — и этого хватает.'},
{id:'l7',t:'О ПУГОВКЕ',x:'Пуговка торгует всем, что нашла. Однажды продала свой рюкзак. Потом выкупила. Потом снова продала.'},
{id:'l8',t:'О КЛЯТВАХ',x:'Клятва — это узел на нити грибницы. Чем крепче узел, тем меньше их помещается на шляпке.'},
{id:'l9',t:'О МОКРИУСЕ',x:'Господин Мокриус ушёл с работы злодея по собственному желанию. Говорит, у злодеев нет карьерного роста.'},
{id:'l10',t:'О ПЛЕТЁЛЬЩИКАХ',x:'Плетельщики вяжут паутину из старых обещаний. Липнет к плащу намертво.'},
{id:'l11',t:'О МИНАХ',x:'Спорангий-мина не нападает. Он просто очень хочет обняться. Один раз.'},
{id:'l12',t:'О ПЛЕСЕНИ',x:'Тётушка Плесень вяжет узлы быстрее, чем ты успеваешь о них пожалеть.'},
{id:'l13',t:'О ВОРЧУНАХ',x:'Пень-Ворчун был деревом, пока не решил, что стоять — это тоже профессия. С тех пор он злится на всех, кто ходит.'},
{id:'l14',t:'О ЦЕПОЧКАХ',x:'Грибница считает отскоки. Три подряд — она замечает. Восемь — она восхищается. Двенадцать — она нервно курит.'},
{id:'mother',t:'ПОСЛЕ БИТВЫ',x:'Матерь опала тихо, как шляпка с ножки. Лес выдохнул. Кто-то внизу уже точит новый зонтик.'}];
const QUESTS=[
{id:'q_oath',giver:'truffle',n:'ПЕРВАЯ КЛЯТВА',d:'Надень одновременно две клятвы у костра.',goal:2,type:'equip',rw:{myc:25,notch:1}},
{id:'q_garden',giver:'truffle',n:'ТИХИЙ САД',d:'Успокой 14 мухоморов. Они не поймут, но лес оценит.',goal:14,type:'amanita',rw:{myc:40,spores:20}},
{id:'q_voice',giver:'truffle',n:'ГОЛОС КРОН',d:'Прочти 5 табличек в лесу.',goal:5,type:'lore',rw:{myc:35,notch:1}},
{id:'q_debt',giver:'pugovka',n:'СПОРНЫЙ ДОЛГ',d:'Собери 90 спор за один забег.',goal:90,type:'spores',rw:{myc:30,notch:1}},
{id:'q_weaver',giver:'mokrius',n:'ПЛЕТЕЛЬЩИКИ',d:'Сними 6 плетельщиков с крон.',goal:6,type:'weaver',rw:{myc:45,spores:30}},
{id:'q_stump',giver:'truffle',n:'ВОРЧУН НА ПНЕ',d:'Успокой 2 Пенёк-Ворчунов. Оглушённый пень получает двойной урон.',goal:2,type:'stump',rw:{myc:70,notch:1}},
{id:'q_heart',giver:'truffle',n:'СЕРДЦЕ МИЦЕЛИЯ',d:'Победи Матерь Мухоморов.',goal:1,type:'mother',rw:{myc:120,notch:2}}];
const QGIVER={truffle:'ДЕДУШКА ТРЮФЕЛЬ',pugovka:'ПУГОВКА',mokrius:'ГОСПОДИН МОКРИУС'};
function qstate(){if(!save.quest)save.quest={};
 QUESTS.forEach(function(q){if(!save.quest[q.id])save.quest[q.id]={s:'off',p:0};});return save.quest;}
function qget(id){return qstate()[id];}
function questProgress(type,val,absolute){
 const st=qstate();let changed=false;
 QUESTS.forEach(function(q){if(q.type!==type)return;const e=st[q.id];if(e.s!=='on')return;
  const nv=absolute?Math.max(e.p,val|0):e.p+(val|0);
  if(nv!==e.p){e.p=Math.min(q.goal,nv);changed=true;
   if(e.p>=q.goal){SFX.heal();toast('КЛЯТВА ВЫПОЛНЕНА: '+q.n+' — ВЕРНИСЬ К '+QGIVER[q.giver]);}}});
 if(changed)persist();}
function questReadyCount(){const st=qstate();let n=0;
 QUESTS.forEach(function(q){if(st[q.id].s==='on'&&st[q.id].p>=q.goal)n++;});return n;}
function questOfferFor(npc){const st=qstate();
 for(let i=0;i<QUESTS.length;i++){const q=QUESTS[i];if(q.giver===npc&&st[q.id].s==='off')return q;}return null;}
function questTurnInFor(npc){const st=qstate();
 for(let i=0;i<QUESTS.length;i++){const q=QUESTS[i];
  if(q.giver===npc&&st[q.id].s==='on'&&st[q.id].p>=q.goal)return q;}return null;}
function acceptQuest(q){qget(q.id).s='on';
 if(q.type==='lore')qget(q.id).p=Math.min(q.goal,save.lore.length);
 if(q.type==='equip'&&run)qget(q.id).p=Math.min(q.goal,run.relics.length);
 if(q.type==='spores'&&run)qget(q.id).p=Math.min(q.goal,run.spores);
 if(q.type==='stump')qget(q.id).p=Math.min(q.goal,save.met.stumps|0);
 persist();SFX.page();toast('КЛЯТВА ПРИНЯТА: '+q.n);}
function payQuest(q){const e=qget(q.id);e.s='done';
 if(q.rw.myc)save.myc+=q.rw.myc;
 if(q.rw.notch){save.met.notchBonus=(save.met.notchBonus|0)+q.rw.notch;if(run)run.notches+=q.rw.notch;}
 if(q.rw.spores&&run)run.spores+=q.rw.spores;
 persist();SFX.win();
 let s='+'+(q.rw.myc||0)+' МИЦЕЛИЯ';
 if(q.rw.notch)s+='  +'+q.rw.notch+' УЗЕЛ';
 if(q.rw.spores)s+='  +'+q.rw.spores+' СПОР';
 toast(s);}
const DIALOG={
truffle_start:{who:'ДЕДУШКА ТРЮФЕЛЬ',face:'truffle',text:'О, шляпка на ножках! Живая, представь. Я тут архив веду. Точнее, вёл. Теперь больше плесень веду.',next:'truffle_2'},
truffle_2:{who:'ДЕДУШКА ТРЮФЕЛЬ',face:'truffle',text:'Внизу живёт Матерь Мухоморов. Она не злая — она мама. А мамы, знаешь ли, кусаются основательно.',next:'truffle_3'},
truffle_3:{who:'ДЕДУШКА ТРЮФЕЛЬ',face:'truffle',text:'Возьми двадцать мицелия и слушай про клятвы: это узлы на нити грибницы. Узлов мало, клятв много. Выбирай характер.',
 set:{metTruffle:true},give:20,next:'truffle_hub'},
truffle_bye:{who:'ДЕДУШКА ТРЮФЕЛЬ',face:'truffle',text:'Иди. И не наступай на мухоморов без крайней необходимости. Крайняя необходимость — это когда они первые начали.',end:true},
pugovka_start:{who:'ПУГОВКА',face:'pugovka',text:'Тсс! Торговля! У меня есть всё: споры, дары, надежда. Надежда закончилась, остались дары.',
 set:{metPugovka:true},next:'pugovka_hub'},
pugovka_bye:{who:'ПУГОВКА',face:'pugovka',text:'Как знаешь. Я всё равно тут стою. Меня буквально прибили к этому пню.',end:true},
mokrius_start:{who:'ГОСПОДИН МОКРИУС',face:'mokrius',text:'Доброго дня. Я Мокриус, картограф. Ушёл с должности злодея: там нет карьерного роста, зато есть серпы.',
 set:{metMokrius:true},next:'mokrius_hub'},
mokrius_bye:{who:'ГОСПОДИН МОКРИУС',face:'mokrius',text:'Карты не врут. Врут те, кто их рисует. Я рисую честно, поэтому карты грустные.',end:true},
mold_start:{who:'ТЁТУШКА ПЛЕСЕНЬ',face:'mold',text:'Ох, худой-то какой! Плащ на тебе висит. Дай-ка узелок завяжу — клятвы держатся крепче.',
 set:{metMold:true},next:'mold_hub'},
mold_bye:{who:'ТЁТУШКА ПЛЕСЕНЬ',face:'mold',text:'Иди, милок. И ешь что-нибудь. Споры не считаются едой, я проверяла.',end:true}};
let dialogue=null,dlgTimer=0,dlgShown=0;
function dynNode(key){
 const npc=key.split('_')[0];
 const face=npc==='truffle'?'truffle':(npc==='pugovka'?'pugovka':(npc==='mokrius'?'mokrius':'mold'));
 const who=npc==='truffle'?'ДЕДУШКА ТРЮФЕЛЬ':(npc==='pugovka'?'ПУГОВКА':(npc==='mokrius'?'ГОСПОДИН МОКРИУС':'ТЁТУШКА ПЛЕСЕНЬ'));
 const offer=questOfferFor(npc),turn=questTurnInFor(npc),ch=[];
 if(key==='truffle_hub'){
  if(turn)ch.push({t:'Сдать: '+turn.n,to:'turn_'+turn.id});
  if(offer)ch.push({t:'Взять клятву',to:'offer_'+offer.id});
  ch.push({t:'О пого-цепочках',to:'talk_chain'},{t:'О клятвах и узлах',to:'talk_oath'},{t:'Уйти',to:'truffle_bye'});
  return{who:who,face:face,text:turn?'О! Ты справился. Я почти помню, что просил.':'Архив на месте, плесень тоже. Чем помочь?',choices:ch};}
 if(key==='pugovka_hub'){
  if(turn)ch.push({t:'Сдать: '+turn.n,to:'turn_'+turn.id});
  if(offer)ch.push({t:'Взять клятву',to:'offer_'+offer.id});
  ch.push({t:'Купить дар (30 спор)',to:'trade_relic'},{t:'Уйти',to:'pugovka_bye'});
  return{who:who,face:face,text:'Товар тот же, цены те же, энтузиазм меньше. Берёшь?',choices:ch};}
 if(key==='mokrius_hub'){
  if(turn)ch.push({t:'Сдать: '+turn.n,to:'turn_'+turn.id});
  if(offer)ch.push({t:'Взять клятву',to:'offer_'+offer.id});
  ch.push({t:'Купить карту этажа (25 спор)',to:'trade_map'},{t:'О ворчунах',to:'talk_stump'},{t:'Уйти',to:'mokrius_bye'});
  return{who:who,face:face,text:'Кроны я знаю наизусть. Продаю знание оптом, в розницу — грустно.',choices:ch};}
 if(key==='mold_hub'){
  const n=save.met.notchBonus|0;
  if(n<3)ch.push({t:'Завязать узел (45 спор)',to:'trade_notch'});
  ch.push({t:'О клятвах',to:'talk_oath'},{t:'Уйти',to:'mold_bye'});
  return{who:who,face:face,text:'Узлов у тебя '+(3+n)+'. Маловато для характера, но на первое время хватит.',choices:ch};}
 if(key==='talk_oath')return{who:who,face:face,text:'Клятвы надеваются у костра: пауза → КЛЯТВЫ. Каждая ест узлы. Снял одну — надел другую. Грибница не терпит жадности.',next:npc+'_hub'};
 if(key==='talk_chain')return{who:who,face:face,text:'Бей вниз по твари, отскакивай и бей снова, не касаясь земли. Три подряд — грибница платит спорами. Восемь — насыщает все заряды разом.',next:npc+'_hub'};
 if(key==='talk_stump')return{who:who,face:face,text:'Пень-Ворчун бьёт корнями по земле. Пережди удар — он оглушит себя сам. Вот тогда его кора мягкая, как совесть.',next:npc+'_hub'};
 if(key==='trade_relic')return{who:who,face:face,text:'...',trade:'relic'};
 if(key==='trade_map')return{who:who,face:face,text:'...',trade:'map'};
 if(key==='trade_notch')return{who:who,face:face,text:'...',trade:'notch'};
 if(key.indexOf('offer_')===0){const q=QUESTS.filter(function(x){return x.id===key.slice(6);})[0];
  if(!q)return null;
  return{who:who,face:face,text:q.d+' Награда: '+(q.rw.myc||0)+' мицелия'+(q.rw.notch?', '+q.rw.notch+' узел':'')+(q.rw.spores?', '+q.rw.spores+' спор':'')+'.',
   choices:[{t:'Берусь',to:'accept_'+q.id},{t:'Не сейчас',to:npc+'_hub'}]};}
 if(key.indexOf('accept_')===0){const q=QUESTS.filter(function(x){return x.id===key.slice(7);})[0];
  if(!q)return null;acceptQuest(q);
  return{who:who,face:face,text:'Записал. У себя. На шляпке. Не потеряю — шляпка большая.',next:npc+'_hub'};}
 if(key.indexOf('turn_')===0){const q=QUESTS.filter(function(x){return x.id===key.slice(5);})[0];
  if(!q)return null;payQuest(q);
  return{who:who,face:face,text:'Принято. Держи. И не говори, что я щедрый — я просто плохо считаю.',next:npc+'_hub'};}
 return null;}
function resolveNode(key){return DIALOG[key]||dynNode(key);}
function npcNode(id){
 if(id==='truffle')return save.met.metTruffle?'truffle_hub':'truffle_start';
 if(id==='pugovka')return save.met.metPugovka?'pugovka_hub':'pugovka_start';
 if(id==='mokrius')return save.met.metMokrius?'mokrius_hub':'mokrius_start';
 return save.met.metMold?'mold_hub':'mold_start';}
function openDialogue(id){dialogue={node:npcNode(id),npc:id};dlgShown=0;dlgTimer=0;SFX.page();renderDialogue();}
function renderDialogue(){
 const n=resolveNode(dialogue.node);if(!n){closeDialogue();return;}
 if(n.trade){doTrade(n.trade);return;}
 $('dlg').classList.add('on');$('dlgName').textContent=n.who;
 const fc=$('dlgFace').getContext('2d');fc.clearRect(0,0,112,112);
 fc.fillStyle='#16302a';fc.fillRect(0,0,112,112);
 if(NPCS){const f=NPCS.map[n.face+'0'];
  if(f)fc.drawImage(NPCS.c,f.sx,f.sy,NPCS.fw*ART,NPCS.fh*ART,4,4,104,108);}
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
function advDialogue(){if(!dialogue)return;const n=resolveNode(dialogue.node);if(!n){closeDialogue();return;}
 if(dlgShown<n.text.length){dlgShown=n.text.length;renderDialogue();return;}
 if(n.choices)return;
 if(n.end||!n.next){closeDialogue();return;}
 gotoNode(n.next);}
function closeDialogue(){dialogue=null;$('dlg').classList.remove('on');persist();}
function failTrade(msg){$('dlgText').textContent=msg;$('dlgChoices').innerHTML='';
 $('dlgHint').textContent='↑ / тап — закончить';dialogue.node=dialogue.npc+'_bye';dlgShown=999;SFX.lock();}
function doTrade(kind){
 if(!run){failTrade('Сначала начни забег, шляпка.');return;}
 ensureRun();
 if(kind==='relic'){if(run.spores<30){failTrade('Тридцать спор. У тебя '+run.spores+'. Грибница не работает в долг.');return;}
  run.spores-=30;closeDialogue();openRelic();return;}
 if(kind==='map'){if(run.spores<25){failTrade('Карта стоит 25 спор. У тебя '+run.spores+'. География — наука платная.');return;}
  run.spores-=25;world.list.forEach(function(r){r.seen=true;});persist();
  closeDialogue();SFX.page();toast('КАРТА ЭТАЖА ОТКРЫТА. МОКРИУС ДОВОЛЕН.');return;}
 if(kind==='notch'){const n=save.met.notchBonus|0;
  if(n>=3){failTrade('Больше трёх узлов я не завяжу. Шляпка не резиновая.');return;}
  if(run.spores<45){failTrade('Узел стоит 45 спор. У тебя '+run.spores+'. Заходи позже, милок.');return;}
  run.spores-=45;save.met.notchBonus=n+1;run.notches++;persist();
  closeDialogue();SFX.heal();burst(player.x+player.w/2,player.y+player.h/2,26,PAL.gold,2.8);
  toast('НОВЫЙ УЗЕЛ ЗАВЯЗАН. ТЕПЕРЬ '+(3+n+1));return;}
 closeDialogue();}
$('dlg').addEventListener('click',function(){advDialogue();});
function dlgTick(){if(!dialogue)return;const n=resolveNode(dialogue.node);if(!n)return;
 if(dlgShown<n.text.length){dlgTimer++;if(dlgTimer>=2){dlgTimer=0;dlgShown+=2;
  if(dlgShown%6===0)SFX.talk();renderDialogue();}}
 if(EDGE.up||EDGE.jump||EDGE.atk)advDialogue();}
function bakeExtraNpcs(){
 const fw=NPCS.fw,fh=NPCS.fh,cols=3,extra=['mokrius','mold'];
 const total=Object.keys(NPCS.map).length+extra.length*3;
 const rows=Math.ceil(total/cols),o=mk(cols*fw*ART,rows*fh*ART),g=o.g;
 g.drawImage(NPCS.c,0,0);
 let idx=Object.keys(NPCS.map).length;
 extra.forEach(function(t){for(let ph=0;ph<3;ph++){
  const cx=(idx%cols)*fw*ART,cy=Math.floor(idx/cols)*fh*ART;
  g.save();g.translate(cx,cy);g.scale(ART,ART);drawExtraNpc(g,t,ph);g.restore();
  NPCS.map[t+ph]={sx:cx,sy:cy};idx++;}});
 NPCS.c=o.c;}
function drawExtraNpc(g,t,ph){
 const cx=28,by=54,b=Math.sin(ph/3*TAU)*1;
 if(t==='mokrius'){
  for(let s=0;s<3;s++){const ox=cx-11+s*11,oy=by-9+Math.sin(ph+s)*1;
   g.fillStyle=PAL.cream2;ell(g,ox,oy,7,6);g.fill();g.strokeStyle=PAL.ink;g.lineWidth=1.8;ell(g,ox,oy,7,6);g.stroke();}
  g.fillStyle=PAL.ink2;rr(g,cx-13,by-30+b,26,20,8);g.fill();g.strokeStyle=PAL.ink;g.lineWidth=2;rr(g,cx-13,by-30+b,26,20,8);g.stroke();
  g.fillStyle=PAL.cream3;rr(g,cx-8,by-8,5,8,2);g.fill();rr(g,cx+3,by-8,5,8,2);g.fill();
  g.fillStyle=PAL.cream2;ell(g,cx,by-34+b,11,9);g.fill();g.strokeStyle=PAL.ink;g.lineWidth=2;ell(g,cx,by-34+b,11,9);g.stroke();
  g.fillStyle=PAL.moss;g.beginPath();g.moveTo(cx-13,by-38+b);
  g.bezierCurveTo(cx-13,by-50+b,cx+13,by-50+b,cx+13,by-38+b);
  g.quadraticCurveTo(cx,by-34+b,cx-13,by-38+b);g.closePath();g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=2;g.stroke();
  g.strokeStyle=PAL.gold;g.lineWidth=1.8;ell(g,cx+5,by-34+b,4.4,4);g.stroke();
  g.beginPath();g.moveTo(cx+9,by-32+b);g.lineTo(cx+13,by-26+b);g.stroke();
  g.fillStyle=PAL.ink;ell(g,cx-4,by-34+b,1.7,2);g.fill();ell(g,cx+5,by-34+b,1.7,2);g.fill();
  g.fillStyle=PAL.cream;rr(g,cx-24,by-24,15,7,3);g.fill();g.strokeStyle=PAL.ink;g.lineWidth=1.5;rr(g,cx-24,by-24,15,7,3);g.stroke();
  g.strokeStyle=PAL.moss2;g.lineWidth=1;
  g.beginPath();g.moveTo(cx-21,by-21);g.lineTo(cx-12,by-21);g.stroke();
  g.beginPath();g.moveTo(cx-21,by-19);g.lineTo(cx-15,by-19);g.stroke();
 }else{
  g.fillStyle=PAL.moss;g.beginPath();g.moveTo(cx-16,by-6);
  g.quadraticCurveTo(cx-20,by-30+b,cx,by-34+b);g.quadraticCurveTo(cx+20,by-30+b,cx+16,by-6);
  g.closePath();g.fill();g.strokeStyle=PAL.ink;g.lineWidth=2;g.stroke();
  g.fillStyle=PAL.cream3;for(let i=0;i<9;i++){const a=-Math.PI+i/8*Math.PI;
   ell(g,cx+Math.cos(a)*17,by-16+Math.sin(a)*13,4,4);g.fill();}
  g.fillStyle=PAL.cream2;ell(g,cx,by-38+b,11,10);g.fill();g.strokeStyle=PAL.ink;g.lineWidth=2;ell(g,cx,by-38+b,11,10);g.stroke();
  g.fillStyle=PAL.cream;for(let i=0;i<7;i++){const a=-Math.PI*1.05+i/6*Math.PI*1.1;
   ell(g,cx+Math.cos(a)*13,by-44+b+Math.sin(a)*7,5,5);g.fill();}
  g.strokeStyle=PAL.ink;g.lineWidth=1.4;for(let i=0;i<7;i++){const a=-Math.PI*1.05+i/6*Math.PI*1.1;
   ell(g,cx+Math.cos(a)*13,by-44+b+Math.sin(a)*7,5,5);g.stroke();}
  g.fillStyle=PAL.ink;ell(g,cx-4,by-38+b,1.6,1.9);g.fill();ell(g,cx+4,by-38+b,1.6,1.9);g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=1.3;g.beginPath();g.arc(cx,by-34+b,3.4,.2,Math.PI-.2);g.stroke();
  g.fillStyle=PAL.danger;ell(g,cx-8,by-35+b,2.4,1.6);g.fill();ell(g,cx+8,by-35+b,2.4,1.6);g.fill();
  g.strokeStyle=PAL.gold;g.lineWidth=2;g.beginPath();g.moveTo(cx+12,by-20);g.lineTo(cx+22,by-12);g.stroke();
  g.fillStyle=PAL.gold;ell(g,cx+23,by-11,2.6,2.6);g.fill();}}
function atBench(){return mode==='play'&&room&&(room.kind==='hub'||room.kind==='fire');}
function buildCharms(){
 if(!run){$('charmList').innerHTML='<div class="empty">Клятвы надеваются в забеге. Начни его — и грибница откроет узлы.</div>';
  $('notchLabel').textContent='УЗЛЫ 0 / 0';$('notchDots').innerHTML='';$('charmHint').textContent='';return;}
 ensureRun();
 const used=usedNotches();
 $('notchLabel').textContent='УЗЛЫ '+used+' / '+run.notches;
 const dots=$('notchDots');dots.innerHTML='';
 for(let i=0;i<Math.max(run.notches,used);i++){const d=document.createElement('div');
  d.className='notch'+(i<used?(i>=run.notches?' over':' f'):'');dots.appendChild(d);}
 const list=$('charmList');list.innerHTML='';
 if(!run.owned.length)list.innerHTML='<div class="empty">Пока ни одной клятвы. Ищи тайники за споровыми вратами, побеждай Ворчунов и покупай дары у Пуговки.</div>';
 const grid=document.createElement('div');grid.className='charmgrid';
 run.owned.forEach(function(id){
  const r=RELICS.filter(function(q){return q.id===id;})[0];if(!r)return;
  const eq=run.relics.indexOf(id)>=0;
  const el=document.createElement('div');el.className='charm'+(eq?' eq':'');
  if(eq){const tg=document.createElement('div');tg.className='tag';tg.textContent='НАДЕТА';el.appendChild(tg);}
  const cost=document.createElement('div');cost.className='cost';
  for(let i=0;i<r.cost;i++)cost.appendChild(document.createElement('i'));
  el.appendChild(cost);
  const c=document.createElement('canvas');c.width=64;c.height=64;
  c.getContext('2d').drawImage(icon(r.ic),0,0,64,64);el.appendChild(c);
  const n=document.createElement('div');n.className='cn';n.textContent=r.n;el.appendChild(n);
  const d=document.createElement('div');d.className='cd';d.textContent=r.d;el.appendChild(d);
  el.addEventListener('click',function(){
   if(!atBench()){SFX.lock();toast('КЛЯТВЫ МЕНЯЮТСЯ ТОЛЬКО У КОСТРА');return;}
   if(eq){unequipCharm(id);SFX.ui();}
   else if(!equipCharm(id)){SFX.lock();toast('НЕ ХВАТАЕТ УЗЛОВ: НУЖНО '+r.cost+', СВОБОДНО '+(run.notches-usedNotches()));return;}
   else SFX.heal();
   buildCharms();});
  grid.appendChild(el);});
 list.appendChild(grid);
 $('charmHint').textContent=atBench()?'Ты у костра — можно менять клятвы свободно.':'Менять клятвы можно только у костра мицелия. Сейчас — просмотр.';}
function buildQuests(){
 const st=qstate(),box=$('questList');box.innerHTML='';
 let any=false;
 QUESTS.forEach(function(q){const e=st[q.id];if(e.s==='off')return;any=true;
  const done=e.s==='done',ready=e.s==='on'&&e.p>=q.goal;
  const row=document.createElement('div');row.className='qrow'+(done?' done':(ready?' ready':''));
  const head=document.createElement('div');head.className='qhead';
  const nm=document.createElement('div');nm.className='qn';nm.textContent=q.n;head.appendChild(nm);
  const stt=document.createElement('div');stt.className='qstate';
  stt.textContent=done?'СДАНО':(ready?'ГОТОВО — СДАЙ '+QGIVER[q.giver]:'В РАБОТЕ');head.appendChild(stt);
  row.appendChild(head);
  const d=document.createElement('div');d.className='qd';d.textContent=q.d;row.appendChild(d);
  const bar=document.createElement('div');bar.className='qbar';
  const fill=document.createElement('i');fill.style.width=Math.round(clamp(e.p/q.goal,0,1)*100)+'%';
  bar.appendChild(fill);row.appendChild(bar);
  const meta=document.createElement('div');meta.className='qmeta';
  const l=document.createElement('span');l.innerHTML='ПРОГРЕСС <b>'+Math.min(e.p,q.goal)+' / '+q.goal+'</b>';meta.appendChild(l);
  const rw=document.createElement('span');
  rw.innerHTML='НАГРАДА <b>'+(q.rw.myc||0)+' МЦ'+(q.rw.notch?' + '+q.rw.notch+' УЗЕЛ':'')+(q.rw.spores?' + '+q.rw.spores+' СПОР':'')+'</b>';
  meta.appendChild(rw);row.appendChild(meta);
  box.appendChild(row);});
 if(!any)box.innerHTML='<div class="empty">Журнал пуст. Поговори с Дедушкой Трюфелем у первого костра — он выдаст первую клятву.</div>';}
function statHTML(gain){
 const t=Math.floor(run.time/60),mm=Math.floor(t/60),ss=t%60;
 return '<span>ЛОКАЦИЙ ПРОЙДЕНО</span><b>'+run.rooms+'</b>'+
 '<span>ТВАРЕЙ ПОВЕРЖЕНО</span><b>'+run.kills+'</b>'+
 '<span>ВОРЧУНОВ УСПОКОЕНО</span><b>'+(save.met.stumps|0)+'</b>'+
 '<span>ЛУЧШАЯ ПОГО-ЦЕПЬ</span><b>×'+(run.bestChain|0)+'</b>'+
 '<span>СПОР СОБРАНО</span><b>'+run.spores+'</b>'+
 '<span>КЛЯТВ В СУМКЕ</span><b>'+run.owned.length+'</b>'+
 '<span>ВРЕМЯ</span><b>'+mm+':'+(ss<10?'0':'')+ss+'</b>'+
 '<span>МИЦЕЛИЙ</span><b>+'+gain+'</b>'+
 '<span>СЛОЖНОСТЬ</span><b>'+DIFF[save.cfg.diff].n+'</b>'+
 '<span>СЕМЯ</span><b>'+run.seed.toString(16).toUpperCase().slice(0,6)+'</b>';}
function snapshot(){
 if(player){player.px=player.x;player.py=player.y;}
 if(boss){boss.px=boss.x;boss.py=boss.y;}
 for(let i=0;i<foes.length;i++){const f=foes[i];f.px=f.x;f.py=f.y;}
 for(let i=0;i<projs.length;i++){const q=projs[i];q.px=q.x;q.py=q.y;}
 for(let i=0;i<drops.length;i++){const d=drops[i];d.px=d.x;d.py=d.y;}
 for(let i=0;i<parts.length;i++){const p=parts[i];p.px=p.x;p.py=p.y;}
 cam.px=cam.x;cam.py=cam.y;}
function ambTick(){for(let i=0;i<amb.length;i++){const a=amb[i];a.y-=a.s;a.x+=Math.sin((tickN+a.ph)*.012)*.4;
  if(a.y<-6){a.y=VH+6;a.x=Math.random()*VW;}if(a.x<-6)a.x=VW+6;else if(a.x>VW+6)a.x=-6;}
 if(A.ready&&A.on){A.bell--;if(A.bell<=0){A.bell=ri(340,820);SFX.bell();}}}
function titleTick(){player.anim++;player.ground=true;
 const hi=Math.max(0,RW*TILE-VW);
 cam.x=clamp(cam.x+.16,-Math.round(VW*.10),hi+Math.round(VW*.10));
 if(cam.x>=hi+Math.round(VW*.10)-1)cam.x=-Math.round(VW*.10);
 cam.y=lerp(cam.y,RH*TILE-VH,.05);updParts();}
function tick(){snapshot();tickN++;readEdges();ambTick();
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
const STEP=1/60;
let last=0,acc=0;
function loop(now){
 requestAnimationFrame(loop);
 if(!last)last=now;
 let dt=(now-last)/1000;last=now;
 if(dt>.25)dt=.25;
 acc+=dt;let n=0;
 try{while(acc>=STEP&&n<5){tick();acc-=STEP;n++;}}catch(e){acc=0;if(typeof note==='function')note(e);}
 if(acc>STEP)acc=STEP;
 IALPHA=clamp(acc/STEP,0,1);
 try{render();}catch(e){
  if(typeof note==='function')note(e);
  const k=cv.width/VW||1;ctx.setTransform(k,0,0,k,0,0);
  ctx.fillStyle='#0d1a18';ctx.fillRect(0,0,VW,VH);
  ctx.font='700 20px Comfortaa, Nunito, sans-serif';ctx.textAlign='center';
  ctx.fillStyle='#f5c455';ctx.fillText('ЛЕС СПОТЫКНУЛСЯ',VW/2,VH/2-10);
  ctx.font='700 13px Nunito, sans-serif';ctx.fillStyle='#e8dfc6';
  ctx.fillText(String((e&&e.message)||e).slice(0,80),VW/2,VH/2+16);}
}
const OVS={title:'ovTitle',pause:'ovPause',cfg:'ovCfg',myc:'ovMyc',codex:'ovCodex',relic:'ovRelic',
 dead:'ovDead',win:'ovWin',map:'ovMap',charm:'ovCharm',quest:'ovQuest'};
let layoutQ=false;
function queueLayout(){if(layoutQ)return;layoutQ=true;
 requestAnimationFrame(function(){layoutQ=false;stickLayout();padGeomRefresh();});}
function show(name){for(const k in OVS){const el=$(OVS[k]);if(el)el.classList.toggle('on',k===name);}
 overlay=name||null;document.body.classList.toggle('play',mode==='play');
 const bp=$('btnPause');if(bp)bp.style.display=mode==='play'?'flex':'none';
 if(overlay)stickRelease();
 queueLayout();}
function togglePause(){if(mode!=='play')return;
 if(dialogue){closeDialogue();return;}
 if(overlay==='pause')show(null);
 else if(!overlay){SFX.ui();ensureRun();
  $('pauseInfo').textContent='СПОРЫ: '+run.spores+'   УЗЛЫ: '+usedNotches()+'/'+run.notches+
   '   ЦЕПЬ ×'+(run.bestChain|0)+'   '+DIFF[save.cfg.diff].n+'   ·   FPS ~'+PERF.fps;
  show('pause');}
 else if(overlay==='map'||overlay==='cfg'||overlay==='charm'||overlay==='quest')show('pause');}
function toggleMap(){if(mode!=='play'||dialogue)return;if(overlay==='map')show(null);
 else if(!overlay||overlay==='pause'){SFX.ui();show('map');}}
function startRun(){aInit();aResume();world=genWorld(save.depth);newRun();ensureRun();mode='play';
 loadRoom('0,0','spawn');show(null);SFX.fire();
 toast('НАЙДИ СЕРДЦЕ МИЦЕЛИЯ. И ПОЗДОРОВАЙСЯ С ДЕДУШКОЙ.');}
function buildTitle(){world=genWorld(1);room=buildRoom(world.start);run=null;boss=null;
 foes.length=0;projs.length=0;drops.length=0;parts.length=0;player=makePlayer(0,0);
 const f=room.props.filter(function(o){return o.t==='fire';})[0];
 const sx=f?f.x:19*TILE,sy=f?f.y:24*TILE;
 player.x=safeSpawn(sx,sy)-10;player.y=sy-player.h;player.face=-1;
 player.px=player.x;player.py=player.y;
 cam.x=clamp(player.x-VW/2,0,Math.max(0,RW*TILE-VW));cam.y=RH*TILE-VH;
 cam.px=cam.x;cam.py=cam.y;mode='title';}
function titleInfo(){const st=qstate();let act=0,done=0;
 QUESTS.forEach(function(q){if(st[q.id].s==='on')act++;if(st[q.id].s==='done')done++;});
 $('titleInfo').innerHTML='ГЛУБИНА '+save.depth+' &nbsp;·&nbsp; МИЦЕЛИЙ '+save.myc+' &nbsp;·&nbsp; ПОБЕД '+save.wins+
 '<br>УЗЛОВ: '+(3+(save.met.notchBonus|0))+' &nbsp;·&nbsp; ВОРЧУНОВ: '+(save.met.stumps|0)+
 '<br>КЛЯТВ: '+act+' в работе, '+done+' сдано &nbsp;·&nbsp; ЗАПИСЕЙ: '+save.lore.length+'/'+LORE.length+
 '<br>СЛОЖНОСТЬ: '+DIFF[save.cfg.diff].n+
 (questReadyCount()?'<br><span class="tg">ЕСТЬ ГОТОВЫЕ КЛЯТВЫ — СДАЙ ИХ ГРИБАМ.</span>':'');}
function syncSound(){A.on=!!save.cfg.sound;if(A.master)A.master.gain.value=A.on?.5:0;
 const b=$('btnSound');if(!b)return;b.classList.toggle('off',!A.on);b.innerHTML=A.on?'&#9834;':'&#10005;';
 b.title=A.on?'Звук включён — нажми, чтобы заглушить всё':'Звук выключен — нажми, чтобы вернуть';}
function buildCfg(){const sd=$('segDiff');sd.innerHTML='';
 DIFF.forEach(function(d,i){const b=document.createElement('button');b.textContent=d.n;
  b.className=save.cfg.diff===i?'sel':'';
  b.addEventListener('click',function(){save.cfg.diff=i;persist();SFX.ui();buildCfg();titleInfo();
   if(mode==='play')toast('СЛОЖНОСТЬ ИЗМЕНИТСЯ СО СЛЕДУЮЩЕГО ЗАБЕГА');});sd.appendChild(b);});
 $('diffDesc').textContent=DIFF[save.cfg.diff].d;
 const sq=$('segQual');sq.innerHTML='';
 QUALS.forEach(function(q){const b=document.createElement('button');b.textContent=q.n;
  b.className=Math.abs(save.cfg.qual-q.v)<.05?'sel':'';
  b.addEventListener('click',function(){save.cfg.qual=q.v;persist();
   PERF.res=1;PERF.level=0;PERF.slow=0;PERF.fast=0;PERF.avg=16.7;
   setQuality(q.v);SFX.ui();buildCfg();});sq.appendChild(b);});
 const st=$('segToggles');st.innerHTML='';
 [['sound','ЗВУК'],['vibe','ВИБРО'],['touch','СЕНСОР'],['shake','ТРЯСКА']].forEach(function(t){
  const b=document.createElement('button');b.textContent=t[1]+(save.cfg[t[0]]?' ВКЛ':' ВЫКЛ');
  b.className=save.cfg[t[0]]?'sel':'';
  b.addEventListener('click',function(){save.cfg[t[0]]=save.cfg[t[0]]?0:1;persist();SFX.ui();syncSound();buildCfg();
   $('pad').classList.toggle('touch',!!save.cfg.touch);queueLayout();});st.appendChild(b);});}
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
 const tabs=[['ctrl','УПРАВЛЕНИЕ'],['tips','ОБЫЧАИ'],['foes','ТВАРИ'],['abil','СПОСОБНОСТИ'],['charms','КЛЯТВЫ'],['npc','ГРИБЫ'],['lore','ЗАПИСИ']];
 const tb=$('codexTabs');tb.innerHTML='';
 tabs.forEach(function(t){const b=document.createElement('button');b.textContent=t[1];
  b.className=codexTab===t[0]?'sel':'';
  b.addEventListener('click',function(){codexTab=t[0];SFX.ui();buildCodex();});tb.appendChild(b);});
 const body=$('codexBody');
 if(codexTab==='ctrl')body.innerHTML=rowsHTML([['ДВИЖЕНИЕ','WASD / стрелки · джойстик: коснись любой точки слева — база встанет под палец'],
  ['ПРЫЖОК','ПРОБЕЛ, K · ПРЫЖ (удерживай — выше)'],['УДАР','J, X · УДАР'],
  ['ВВЕРХ / ВНИЗ','W или S + удар · джойстик ↑/↓ + УДАР'],['РЫВОК','SHIFT, L · РЫВОК'],
  ['ЧИХАНИЕ','I, V · ЧИХ (3 заряда)'],['РАЗГОВОР / КОСТЁР','W возле объекта · джойстик ↑'],
  ['КАРТА / ПАУЗА','M / ESC · кнопки сверху']]);
 else if(codexTab==='tips')body.innerHTML=rowsHTML([
  ['ПОГО','Удар вниз в воздухе отскакивает от тварей, шипов и батутов и возвращает рывок.'],
  ['ЦЕПОЧКА','Не касайся земли между ударами вниз: ×3 и ×5 дают споры, ×8 насыщает все заряды.'],
  ['ВОРЧУН','Пень бьёт корнями по земле и оглушает себя. В оглушении он получает двойной урон.'],
  ['СТЕНЫ','Держи направление к стене и жми прыжок — плащ оттолкнётся.'],
  ['НИТИ','Нити мицелия пронизывают локацию: по ним ползают вверх и вниз, тело само центрируется.'],
  ['ПОТОКИ','Светящиеся столбы спор поднимают вверх без прыжков.'],
  ['ВРАТА','Споровые врата пропускают только рывок. За ними тайники.'],
  ['КОСТЁР','Лечит, сохраняет точку возврата и позволяет менять клятвы.'],
  ['УЗЛЫ','Клятвы стоят узлов. Узлы дают задания и Тётушка Плесень.'],
  ['ОДНА МАСКА','Когда остаётся одна маска, лес краснеет по краям — это предупреждение, не помеха.'],
  ['СМЕРТЬ','Забег кончается. Половина спор становится мицелием. Клятвы и журнал остаются.']]);
 else if(codexTab==='foes')body.innerHTML=rowsHTML([
  ['МОКРИЦА-СПОРОВИК','Стажёр. Ползает и бросается в рывок, если почует шляпку рядом.'],
  ['МУХОМОР-ПРЫГУН','Приседает, копит обиду и прыгает точно в тебя.'],
  ['МУХОМОР-ПЛЕВАКА','Врос в землю. Раздувается и плюётся. Плевки сбиваются серпом.'],
  ['СПОРА-МИНА','Раздувшийся плевака. Подойди — обнимет. Один раз, взрывоопасно.'],
  ['МУХОМОР-СТРАЖ','На самом деле очень добрый. Просто выражает это тараном.'],
  ['СПОРОМОТЫЛЁК','Кружит и пикирует. Отличная опора для пого-прыжков.'],
  ['ПЛЕТЕЛЬЩИК','Живёт на кронах. Вяжет паутину из обещаний — плащ тяжелеет.'],
  ['ЭЛИТА','Крупнее, злее, в золотой пыли. Считается за двоих в клятвах.'],
  ['ПЕНЁК-ВОРЧУН','Мини-босс. Замах → удар корнями → оглушение. Дарит клятву и 20 мицелия.'],
  ['МАТЕРЬ МУХОМОРОВ','Три фазы: плевки, спорный дождь, таран. Призывает прыгунов.']]);
 else if(codexTab==='abil')body.innerHTML=rowsHTML([
  ['ПАНИЧЕСКОЕ СКОЛЬЖЕНИЕ','Святилище I: рывок сквозь тварей и врата, неуязвимость.'],
  ['ГРАВИТАЦИОННЫЙ БУНТ','Святилище II: второй толчок в воздухе.'],
  ['ЧИХАНИЕ ГРИБНИЦЫ','Святилище III: три заряда спор — круговой взрыв.'],
  ['ЗАРЯДЫ','Каждый удар по живой твари и каждый сбитый плевок дают заряд.']]);
 else if(codexTab==='charms')body.innerHTML=rowsHTML(RELICS.map(function(r){return [r.n+' ('+r.cost+' уз.)',r.d];}));
 else if(codexTab==='npc')body.innerHTML=rowsHTML([
  ['ДЕДУШКА ТРЮФЕЛЬ','Первый костёр. Архивариус, выдаёт клятвы и двадцать мицелия в долг памяти.'],
  ['ТЁТУШКА ПЛЕСЕНЬ','Первый костёр. Вяжет дополнительные узлы за 45 спор. Максимум три.'],
  ['ПУГОВКА','Тихие заводи. Продаёт случайный дар за 30 спор и берёт клятву на споры.'],
  ['ГОСПОДИН МОКРИУС','Святилища. Бывший злодей, картограф. Открывает карту этажа за 25 спор.']]);
 else{let h='';LORE.forEach(function(l){const got=save.lore.indexOf(l.id)>=0;
   h+='<div class="lore'+(got?'':' locked')+'"><b>'+l.t+'</b><br>'+(got?l.x:'Запись ещё не найдена в лесу.')+'</div>';});
  body.innerHTML=h;}}
function resize(){applyViewport();queueLayout();
 const w=window.innerWidth,h=window.innerHeight;
 document.body.classList.toggle('rot',h>w*1.15&&w<860);}
let rsT=0;
function queueResize(){clearTimeout(rsT);rsT=setTimeout(resize,90);}
function on(id,fn){const el=$(id);if(!el)return;
 el.addEventListener('click',function(e){e.preventDefault();aInit();aResume();SFX.ui();
  try{fn();}catch(err){if(typeof note==='function')note(err);}});}
on('bPlay',function(){startRun();});
on('bQuestTitle',function(){buildQuests();show('quest');});
on('bMyc',function(){buildMyc();show('myc');});
on('bCodex',function(){buildCodex();show('codex');});
on('bCfg',function(){buildCfg();cfgFrom='title';show('cfg');});
on('bCfg2',function(){buildCfg();cfgFrom='pause';show('cfg');});
on('bCfgBack',function(){show(cfgFrom);});
on('bMycBack',function(){show(mode==='dead'?'dead':'title');titleInfo();});
on('bCodexBack',function(){show('title');});
on('bResume',function(){show(null);});
on('bCharm',function(){buildCharms();show('charm');});
on('bCharmBack',function(){show(mode==='play'?'pause':'title');});
on('bQuest',function(){buildQuests();show('quest');});
on('bQuestBack',function(){show(mode==='play'?'pause':'title');titleInfo();});
on('bMap',function(){show('map');});
on('bMapBack',function(){show(null);});
on('bRestart',function(){startRun();});
on('bQuit',function(){buildTitle();titleInfo();show('title');});
on('bAgain',function(){startRun();});
on('bDeadMyc',function(){buildMyc();show('myc');});
on('bDeadMenu',function(){buildTitle();titleInfo();show('title');});
on('bDeeper',function(){save.depth++;persist();startRun();});
on('bWinMenu',function(){save.depth++;persist();buildTitle();titleInfo();show('title');});
on('bWipe',function(){if(window.confirm('Стереть весь прогресс грибницы? Клятвы и журнал тоже исчезнут.')){
 try{localStorage.removeItem(SKEY);localStorage.removeItem(OLDKEY);}catch(e){}
 save=load();persist();buildCfg();buildMyc();titleInfo();syncSound();
 $('pad').classList.toggle('touch',!!save.cfg.touch);queueLayout();}});
$('btnSound').addEventListener('click',function(e){e.preventDefault();aInit();aResume();
 save.cfg.sound=save.cfg.sound?0:1;persist();syncSound();buildCfg();});
$('btnPause').addEventListener('click',function(e){e.preventDefault();aInit();aResume();togglePause();});
window.addEventListener('resize',queueResize);
window.addEventListener('orientationchange',function(){setTimeout(resize,220);setTimeout(resize,650);});
if(window.visualViewport)window.visualViewport.addEventListener('resize',queueResize);
document.addEventListener('contextmenu',function(e){e.preventDefault();});
document.addEventListener('pointerdown',function(){aInit();aResume();},{passive:true});
document.addEventListener('touchmove',function(e){if(e.touches.length>1)e.preventDefault();},{passive:false});
document.addEventListener('visibilitychange',function(){
 if(document.hidden){last=0;acc=0;PERF.last=0;stickRelease();
  if(mode==='play'&&!overlay&&!dialogue)show('pause');}});
function bootStep(fn){try{fn();}catch(e){if(typeof note==='function')note(e);}}
requestAnimationFrame(loop);
bootStep(function(){setQuality(save.cfg.qual||1);});
bootStep(function(){for(let i=0;i<3;i++)getTiles(i);});
bootStep(function(){getBG(1);});
bootStep(bakeSprites);
bootStep(bakeExtraNpcs);
bootStep(qstate);
bootStep(stickInit);
bootStep(function(){const g=$('crest').getContext('2d');g.clearRect(0,0,128,128);g.drawImage(icon('cap'),0,0,128,128);});
bootStep(resize);
bootStep(buildTitle);
bootStep(buildCfg);
bootStep(buildMyc);
bootStep(titleInfo);
bootStep(syncSound);
bootStep(function(){$('pad').classList.toggle('touch',!!save.cfg.touch);});
bootStep(function(){show('title');queueLayout();});
