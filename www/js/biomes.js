// www/js/biomes.js — художественный стандарт локаций «mr. Дрондариус» (Alto Adventure).
(function () {
  'use strict';
  if (window.__biomesLoaded) return;
  window.__biomesLoaded = true;
  function C(h){h=h.replace('#','');return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];}
  function mix(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];}
  function css(c,a){return 'rgba('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+','+(a===undefined?1:a)+')';}
  function clamp(v,a,b){return v<a?a:v>b?b:v;}
  function smooth(t){t=clamp(t,0,1);return t*t*(3-2*t);}
  var BIOMES = {
    glade:{id:'glade',name:'ГРИБНАЯ ПОЛЯНА',note:'Рассветный вход в лес',form:{amp:0.15,round:1.15,density:6,terrace:0.10,verticality:0.35,snow:0.30},content:{capTrees:0.95,pines:0.25,ferns:0.85,boulders:0.35,vines:0.70,ponds:0.30,lanterns:0.55,arches:0.40},air:{kind:'spore',count:46,tint:'#ffe6a8',drift:9,rise:-5},rays:0.85,fog:0.55,grade:0.42,sky:{dawn:['#2b2a5e','#6f5a92','#d98f86','#ffc79a','#ffe6c4'],day:['#5fb6e0','#9fd8ea','#d8f0ee','#ffe9c0','#ffd9a2'],dusk:['#2a1f52','#7b3f78','#d4696a','#ff9f63','#ffd08a'],night:['#070f28','#152a52','#3a4a7e','#7a6a9e','#b98fa6']},ridges:{dawn:['#b39ac4','#9c86b8','#6f7fa6','#4a7f8c','#2f6b6a'],day:['#c3b6d8','#a8b4d6','#7fa8bd','#4f9099','#357a72'],dusk:['#b98ab0','#a06f9e','#7a5f92','#4d5f80','#33566a'],night:['#6a5f92','#544f80','#3c4a6e','#28445a','#1b3644']},caps:{dawn:'#f4e2ea',day:'#ffffff',dusk:'#ffd9c0',night:'#cdc6e0'},ground:{dawn:['#5c9a6a','#24503f'],day:['#7cb86e','#2f6b48'],dusk:['#6b8a58','#264235'],night:['#3a6a52','#152e28']},flora:{dawn:['#2c5f56','#1d4640','#12332f'],day:['#3f806c','#2b6156','#1a463f'],dusk:['#2f5a4e','#20423a','#132e2a'],night:['#1c4440','#123230','#0a2220']},fogTint:{dawn:'#ffd9b8',day:'#e8f6f2',dusk:'#ffb98a',night:'#8f8ab4'},orb:{dawn:'#fff0c4',day:'#fff8dc',dusk:'#ffcf7a',night:'#f4efdc'},accent:'#ff9f63'},
    hollow:{id:'hollow',name:'ТУМАННАЯ ЛОЩИНА',note:'Полдень, молоко тумана',form:{amp:0.20,round:1.45,density:8,terrace:0.05,verticality:0.62,snow:0.42},content:{capTrees:0.30,pines:0.95,ferns:0.60,boulders:0.55,vines:0.25,ponds:0.65,lanterns:0.20,arches:0.55},air:{kind:'mote',count:34,tint:'#dff2ff',drift:6,rise:-2},rays:0.55,fog:0.95,grade:0.34,sky:{dawn:['#33406e','#6d7fa8','#b9c4d6','#e6eef2','#f6f8f4'],day:['#7fc4e4','#a9dced','#cfeef2','#e8f6f4','#f4fbf6'],dusk:['#2e3560','#6a6a9c','#a98fa8','#d9b0a8','#f0d4c0'],night:['#060d22','#122344','#2c4266','#4e6484','#7f92a6']},ridges:{dawn:['#a8b4cc','#8a9cbc','#6a8aa6','#4a7488','#33606c'],day:['#bcd4e0','#9cc0d2','#78a8bc','#528c9c','#3a7480'],dusk:['#a894b4','#8a7ea4','#6a6e94','#4a6280','#355266'],night:['#4e5f80','#3e5270','#2e4460','#20384e','#162c3c']},caps:{dawn:'#eef4fa',day:'#ffffff',dusk:'#f2ddd0',night:'#bcc8dc'},ground:{dawn:['#4f8a72','#1f4a42'],day:['#63a67e','#265a4c'],dusk:['#547a64','#1e3e38'],night:['#2e5a50','#102826']},flora:{dawn:['#265a54','#1a443f','#0f302c'],day:['#357a68','#245a50','#164038'],dusk:['#2a544c','#1c3e38','#102a26'],night:['#183e3a','#102c2a','#081e1c']},fogTint:{dawn:'#dfe9f2',day:'#f0fbfa',dusk:'#e2c4bc',night:'#7e90ac'},orb:{dawn:'#fff4d8',day:'#fffbe8',dusk:'#ffcf90',night:'#eef2f8'},accent:'#6fd3e8'},
    ridge:{id:'ridge',name:'ХРЕБЕТ ЗАКАТА',note:'Высокие пики и длинный свет',form:{amp:0.26,round:1.0,density:7,terrace:0.16,verticality:0.80,snow:0.62},content:{capTrees:0.20,pines:0.80,ferns:0.25,boulders:0.90,vines:0.10,ponds:0.15,lanterns:0.35,arches:0.75},air:{kind:'ember',count:30,tint:'#ffc07a',drift:14,rise:-8},rays:1.0,fog:0.45,grade:0.52,sky:{dawn:['#241f52','#6b4a86','#c47a86','#ffb47e','#ffdfae'],day:['#4fa8dc','#8fcfe8','#cfeaf0','#ffe4bc','#ffc98e'],dusk:['#2b1a4e','#7a3468','#cf5a52','#ff8f4a','#ffc06a'],night:['#080a24','#171f46','#33356a','#6a4f86','#a86a8e']},ridges:{dawn:['#b58ab8','#9a6fa4','#7a5a92','#54527e','#3a4664'],day:['#c2a8d0','#a692c2','#8480ac','#5e6a92','#425676'],dusk:['#c07a9c','#a45c86','#834a74','#5c3f62','#3f3050'],night:['#5a4a7e','#463a6a','#342e56','#242444','#181a34']},caps:{dawn:'#ffe8e0',day:'#ffffff',dusk:'#ffd0a4',night:'#c0b4d4'},ground:{dawn:['#6b8a5e','#2a4636'],day:['#86b46a','#336040'],dusk:['#7a7a4e','#2c3a2c'],night:['#3e5a48','#14241e']},flora:{dawn:['#2e544c','#1e3e38','#122a26'],day:['#3e7460','#2a5648','#1a3c34'],dusk:['#33504a','#223a36','#142624'],night:['#1a3a38','#112826','#0a1a1a']},fogTint:{dawn:'#ffc9a0',day:'#ffeacb',dusk:'#ff9a62',night:'#8a6a9e'},orb:{dawn:'#fff2c8',day:'#fffae0',dusk:'#ffb85c',night:'#f2e8dc'},accent:'#ff7a3d'},
    cathedral:{id:'cathedral',name:'СОБОР МИЦЕЛИЯ',note:'Ночные своды и светлячки',form:{amp:0.12,round:2.2,density:5,terrace:0.22,verticality:0.95,snow:0.10},content:{capTrees:1.0,pines:0.15,ferns:0.70,boulders:0.40,vines:0.95,ponds:0.50,lanterns:1.0,arches:0.95},air:{kind:'firefly',count:58,tint:'#ffe08a',drift:4,rise:-3},rays:0.35,fog:0.75,grade:0.30,sky:{dawn:['#1c1840','#3f3468','#7a5c88','#b98a92','#e0b4a4'],day:['#2f6f9c','#4f96b4','#7fbcc4','#b6dcd6','#dff0e2'],dusk:['#1a1236','#452a5e','#7e4468','#b96a6a','#e09a78'],night:['#04061a','#0c1430','#1c2a52','#3a3a6a','#6a5488']},ridges:{dawn:['#7a6a9e','#63568c','#4c4878','#374064','#263450'],day:['#8fb4c4','#74a0b4','#5a8aa0','#427288','#2f5c70'],dusk:['#8a5f88','#6f4c78','#563e66','#3e3454','#2a2842'],night:['#3e3a68','#302e58','#242648','#1a2038','#12182a']},caps:{dawn:'#e2d2e4',day:'#f2fbfa',dusk:'#f0c4ac',night:'#a8a0c8'},ground:{dawn:['#487a5e','#1c3e34'],day:['#5c9a70','#22503e'],dusk:['#4e6a52','#1c3228'],night:['#2a5248','#0e2220']},flora:{dawn:['#204a44','#163632','#0c2422'],day:['#2c6456','#1e4a42','#123430'],dusk:['#24463e','#18322c','#0e221e'],night:['#123430','#0c2422','#061616']},fogTint:{dawn:'#c0a4c4',day:'#cfeae6',dusk:'#c494a0',night:'#5a5a92'},orb:{dawn:'#ffeec8',day:'#fff8e0',dusk:'#ffc484',night:'#f6f0d8'},accent:'#c98bff'},
    shore:{id:'shore',name:'ТИХАЯ ЗАВОДЬ',note:'Вода и низкий свет',form:{amp:0.10,round:2.4,density:4,terrace:0.04,verticality:0.28,snow:0.18},content:{capTrees:0.45,pines:0.45,ferns:0.95,boulders:0.30,vines:0.55,ponds:1.0,lanterns:0.45,arches:0.25},air:{kind:'mote',count:40,tint:'#d8f4ff',drift:7,rise:-1},rays:0.65,fog:0.85,grade:0.38,sky:{dawn:['#2a3a66','#5f7aa6','#a8b8cc','#e8d8c4','#ffe8cc'],day:['#69bfe4','#a2dcee','#d2f0f2','#f0f8ee','#ffeed4'],dusk:['#26264e','#5f4a80','#a86e88','#e8a07c','#ffcf9c'],night:['#050c22','#0f2040','#263c60','#4a5c80','#7e88a4']},ridges:{dawn:['#9fb2c8','#8298b4','#648098','#486a80','#33566a'],day:['#b4d2dc','#96bcd0','#74a4b8','#528c9e','#3c7686'],dusk:['#a88aa8','#8c7498','#6c6288','#4c5674','#364a60'],night:['#4a5a7c','#3c4e6c','#2c405c','#20344c','#16283c']},caps:{dawn:'#f0f4f8',day:'#ffffff',dusk:'#f6dcc8',night:'#b8c4d8'},ground:{dawn:['#52886e','#1e4640'],day:['#68a680','#265648'],dusk:['#547462','#1c3a34'],night:['#2c544c','#0e2422']},flora:{dawn:['#24564e','#18403a','#0e2c28'],day:['#347664','#22564c','#143c34'],dusk:['#284e46','#1a3832','#0e2622'],night:['#163a36','#0e2826','#061a18']},fogTint:{dawn:'#dce8f0',day:'#eefaf8',dusk:'#e0bcae',night:'#7484a4'},orb:{dawn:'#fff2d4',day:'#fffae4',dusk:'#ffcb8a',night:'#f0f2f6'},accent:'#57e0c0'},
    deep:{id:'deep',name:'ГЛУБИНА КОРНЕЙ',note:'Подземные своды, тёплые огни',form:{amp:0.09,round:2.0,density:9,terrace:0.30,verticality:1.0,snow:0.0},content:{capTrees:0.85,pines:0.05,ferns:0.55,boulders:0.75,vines:1.0,ponds:0.40,lanterns:1.0,arches:1.0},air:{kind:'firefly',count:50,tint:'#ffcf7a',drift:3,rise:-4},rays:0.25,fog:0.90,grade:0.26,sky:{dawn:['#1a1230','#2e2044','#4a3054','#6e445c','#96606a'],day:['#241a3c','#3a2a50','#563a60','#7a4e66','#a06a70'],dusk:['#180f2c','#2c1c40','#482c50','#6c4058','#945c64'],night:['#0a0618','#140e26','#241838','#3a2448','#563454']},ridges:{dawn:['#5c4470','#4a3862','#3a2e52','#2a2442','#1e1c34'],day:['#6a5080','#564272','#443660','#322c4e','#24223e'],dusk:['#5a3e68','#48325c','#382a4c','#28223c','#1c1a30'],night:['#3a2a52','#2e2244','#221a36','#18142a','#100e20']},caps:{dawn:'#c8a8c4',day:'#d8bcd0',dusk:'#c49cb0',night:'#8a7aa8'},ground:{dawn:['#3e5a4a','#16281f'],day:['#4a6a54','#1a3026'],dusk:['#3c5244','#14241c'],night:['#243c34','#0c1814']},flora:{dawn:['#1a3630','#122622','#0a1816'],day:['#224238','#16302a','#0c201c'],dusk:['#1a322c','#122420','#0a1614'],night:['#102420','#0a1a18','#061010']},fogTint:{dawn:'#8a6a90',day:'#9a7aa0',dusk:'#8a6284',night:'#4a3a66'},orb:{dawn:'#ffdca8',day:'#ffe4b4',dusk:'#ffc890',night:'#e8d8c0'},accent:'#ffb347'}
  };
  var ORDER=['glade','hollow','ridge','cathedral','shore','deep'];
  var TOD=['dawn','day','dusk','night'];
  var TOD_NAME={dawn:'РАССВЕТ',day:'ДЕНЬ',dusk:'ЗАКАТ',night:'НОЧЬ'};
  function todByClock(d){d=d||new Date();var m=d.getHours()*60+d.getMinutes();
    if(m>=300&&m<480)return{a:'night',b:'dawn',t:smooth((m-300)/180)};
    if(m>=480&&m<660)return{a:'dawn',b:'day',t:smooth((m-480)/180)};
    if(m>=660&&m<1020)return{a:'day',b:'day',t:0};
    if(m>=1020&&m<1200)return{a:'day',b:'dusk',t:smooth((m-1020)/180)};
    if(m>=1200&&m<1320)return{a:'dusk',b:'night',t:smooth((m-1200)/120)};
    return{a:'night',b:'night',t:0};}
  function palette(id,a,b,t){var B=BIOMES[id]||BIOMES.glade;t=clamp(t||0,0,1);
    function pick(store,key){var x=store[key][a]||store[key].day,y=store[key][b]||store[key].day;
      if(Array.isArray(x))return x.map(function(v,i){return mix(C(v),C(y[i]),t);});
      return mix(C(x),C(y),t);}
    var sky=B.sky[a].map(function(v,i){return mix(C(v),C(B.sky[b][i]),t);});
    return{id:B.id,name:B.name,note:B.note,form:B.form,content:B.content,air:B.air,accent:C(B.accent),
      rays:B.rays,fog:B.fog,grade:B.grade,sky:sky,ridges:pick(B,'ridges'),caps:pick(B,'caps'),
      ground:pick(B,'ground'),flora:pick(B,'flora'),fogC:pick(B,'fogTint'),orb:pick(B,'orb'),
      night:(a==='night'?1-t:0)+(b==='night'?t:0)};}
  function contentPlan(id,seed,area){var B=BIOMES[id]||BIOMES.glade,c=B.content,f=B.form;
    var s=seed||1,rnd=function(){s=(s*1664525+1013904223)>>>0;return s/4294967296;};
    var units=Math.max(1,Math.round((area||1)*12)),plan=[];
    Object.keys(c).forEach(function(k){var n=Math.round(units*c[k]*(0.7+rnd()*0.6));
      for(var i=0;i<n;i++)plan.push({kind:k,x:rnd(),layer:rnd()<0.34?0:(rnd()<0.6?1:2),scale:0.6+rnd()*0.9+f.verticality*0.25,flip:rnd()<0.5,tint:rnd()});});
    plan.sort(function(x,y){return x.layer-y.layer;});return plan;}
  function ridgeProfile(form,seed,samples){var s=seed||7,rnd=function(){s=(s*1103515245+12345)>>>0;return s/4294967296;};
    var n=Math.max(3,Math.round(form.density)),peaks=[];
    for(var i=0;i<n;i++)peaks.push({cx:(i+0.5)/n+(rnd()-0.5)/(n*1.7),a:form.amp*(0.5+rnd()*0.85),w:(1/n)*(0.8+rnd()*0.9)});
    var out=new Float32Array(samples);
    for(var k=0;k<samples;k++){var x=k/(samples-1),y=0;
      for(var j=0;j<peaks.length;j++){var p=peaks[j],d=Math.abs(x-p.cx);d=Math.min(d,1-d);
        if(d<p.w)y+=p.a*Math.pow(1-d/p.w,form.round);}
      if(form.terrace>0)y=y*(1-form.terrace)+Math.round(y/(form.amp*0.22))*(form.amp*0.22)*form.terrace;
      out[k]=y;}
    return out;}
  window.Biomes={list:ORDER,all:BIOMES,tod:TOD,todName:TOD_NAME,get:function(id){return BIOMES[id]||BIOMES.glade;},
    palette:palette,todByClock:todByClock,contentPlan:contentPlan,ridgeProfile:ridgeProfile,
    css:css,mix:mix,hex:C,clamp:clamp,smooth:smooth};
})();
