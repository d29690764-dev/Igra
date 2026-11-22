// www/js/levels.js — процедурные биомы 80×48 (2560×1536): рельеф, валуны, брёвна, стволы,
// гигантские грибы, корневые арки, полки, пруды, папоротники, лианы, потоки, шипы
'use strict';
const TPL={};
function T(n,s){TPL[n]=s.split('\n').filter(function(r){return r.length>0;});}
T('hub',`
........................
....=====......=====....
........................
..==................==..
........................
....##############......
...################.....
........................
..==..............==....
........................
....====......====......
........................`);
const FUNNY=['ПОДЛЕСОК ИМЕНИ МОКРИЦЫ','ТРИ ПНЯ И ОДНО НЕДОРАЗУМЕНИЕ','ЛИПКАЯ ЛУЖА НЕУДАЧ',
 'КОЛОДЕЦ ЗАБЫТЫХ ЗОНТИКОВ','ПОДВАЛ ЗАБЫВЧИВОСТИ','ОБЛАЧНЫЙ ТУПИК','КРОНА ПЕНСИОНЕРОВ-СВЕТЛЯЧКОВ',
 'ГАЛЕРЕЯ НЕУДАВШИХСЯ СПОР','ТРОПА, КОТОРАЯ ПЕРЕДУМАЛА','МОХОВАЯ ПРИЁМНАЯ','СКЛАД ЖЕЛУДЕЙ (ПУСТО)',
 'ВЕТКА СОМНИТЕЛЬНОЙ НАДЁЖНОСТИ','ЗАЛЕЖЬ ВЕЖЛИВЫХ МУХОМОРОВ','ПЕНЬКИНА ЗАВОДЬ',
 'ДОЛГАЯ ПОЛЯНА ОЖИДАНИЯ','САРКОФАГ ОДНОГО ЖЕЛУДЯ','ПЕРЕВАЛ УСТАВШИХ СПОР'];
const NAMES={hub:'КОСТЁР МИЦЕЛИЯ',shrine:'СВЯТИЛИЩЕ',chest:'ТАЙНИК ГРИБНИЦЫ',fire:'ТИХАЯ ЗАВОДЬ',boss:'СЕРДЦЕ МИЦЕЛИЯ'};
function key(x,y){return x+','+y;}
let world=null;
function vn(x,s){const i=Math.floor(x),f=x-i,a=hash2(i,s)%1000/1000,b=hash2(i+1,s)%1000/1000;
 const t=f*f*(3-2*f);return (a+(b-a)*t)*2-1;}
function genWorld(depth){srand((Date.now()^(depth*7919))>>>0);
 const cells={},list=[],dirs=[[1,0],[-1,0],[0,-1],[0,1]];
 function add(x,y){const r={gx:x,gy:y,kind:'combat',exits:{},seen:false,visited:false,killed:{},built:false};
  cells[key(x,y)]=r;list.push(r);return r;}
 add(0,0).kind='hub';
 const target=Math.min(17,9+depth*2);let guard=0;
 while(list.length<target&&guard++<900){const b=pick(list),d=pick(dirs),nx=b.gx+d[0],ny=b.gy+d[1];
  if(cells[key(nx,ny)]||Math.abs(nx)>3||Math.abs(ny)>3)continue;add(nx,ny);}
 list.forEach(function(r){r.dist=99;});cells['0,0'].dist=0;const q=[cells['0,0']];
 while(q.length){const r=q.shift();dirs.forEach(function(d){const n=cells[key(r.gx+d[0],r.gy+d[1])];
  if(n&&n.dist>r.dist+1){n.dist=r.dist+1;q.push(n);}});}
 const boss=list.slice().sort(function(a,b){return b.dist-a.dist;})[0];boss.kind='boss';
 const mid=list.filter(function(r){return r.kind==='combat';}).sort(function(a,b){return a.dist-b.dist;});
 for(let i=0;i<3&&mid.length;i++){const idx=clamp(Math.floor((i+1)*mid.length/4.2),0,mid.length-1);
  const r=mid.splice(idx,1)[0];r.kind='shrine';r.shrine=i;}
 for(let i=0;i<2&&mid.length;i++)mid.splice(Math.floor(rnd()*mid.length),1)[0].kind='chest';
 if(mid.length)mid.splice(Math.floor(mid.length/2),1)[0].kind='fire';
 const names=FUNNY.slice();
 list.forEach(function(r){dirs.forEach(function(d,i){const n=cells[key(r.gx+d[0],r.gy+d[1])];
   if(n)r.exits[['right','left','up','down'][i]]=key(n.gx,n.gy);});
  r.bi=biomeOf(r.gy);
  if(r.kind==='combat'){const ni=Math.floor(rnd()*names.length);
   r.name=names.splice(ni,1)[0]||('ЛЕС '+(1+Math.abs(r.gx*3+r.gy)));
   r.sub=r.bi===0?'КОРНЕВЫЕ КОЛОДЦЫ':(r.bi===2?'ГНИЛАЯ КРОНА':'ПОДЛЕСОК');}
  else{r.name=NAMES[r.kind];r.sub=r.kind==='boss'?'ЗДЕСЬ ЖИВЕТ МАТЕРЬ':'ТИХОЕ МЕСТО';}
  r.seed=hash2(r.gx+31,r.gy+57);});
 return{cells:cells,list:list,boss:boss,start:cells['0,0'],depth:depth};}
function solidChar(c){return c==='#'||c==='G'||c==='X';}
function spotNear(spots,ty,tx){let best=null,bs=1e9;
 for(let i=0;i<spots.length;i++){const s=spots[i],sc=Math.abs(s.ty-ty)*3+Math.abs(s.tx-tx);
  if(sc<bs){bs=sc;best=s;}}return best||{x:19*TILE+16,y:(RH-6)*TILE,tx:19,ty:RH-6};}
function makeRaster(grid,owner,id){
 const set=function(tx,ty,ch){if(tx<1||ty<1||tx>=RW-1||ty>=RH-1)return;
  grid[ty][tx]=ch;owner[ty][tx]=id;};
 return{
  blob:function(cx,cy,rx,ry,s,ch){
   const x0=Math.max(1,Math.floor((cx-rx)/TILE)),x1=Math.min(RW-2,Math.ceil((cx+rx)/TILE));
   const y0=Math.max(1,Math.floor((cy-ry)/TILE)),y1=Math.min(RH-2,Math.ceil((cy+ry)/TILE));
   for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++)
    if(blobHit(tx*TILE+16,ty*TILE+16,cx,cy,Math.max(6,rx-9),Math.max(6,ry-9),s))set(tx,ty,ch);},
  caps:function(x1,y1,x2,y2,r,ch){
   const xa=Math.max(1,Math.floor((Math.min(x1,x2)-r)/TILE)),xb=Math.min(RW-2,Math.ceil((Math.max(x1,x2)+r)/TILE));
   const ya=Math.max(1,Math.floor((Math.min(y1,y2)-r)/TILE)),yb=Math.min(RH-2,Math.ceil((Math.max(y1,y2)+r)/TILE));
   for(let ty=ya;ty<=yb;ty++)for(let tx=xa;tx<=xb;tx++)
    if(segDist(tx*TILE+16,ty*TILE+16,x1,y1,x2,y2)<=Math.max(4,r-8))set(tx,ty,ch);},
  trunk:function(f){
   const y0=Math.max(1,Math.floor((f.y2-f.h)/TILE)),y1=Math.min(RH-2,Math.floor(f.y2/TILE));
   for(let ty=y0;ty<=y1;ty++){const y=ty*TILE+16,w=trunkW(f,y)/2-8;
    if(w<=0)continue;
    const xa=Math.max(1,Math.floor((f.cx-w)/TILE)),xb=Math.min(RW-2,Math.ceil((f.cx+w)/TILE));
    for(let tx=xa;tx<=xb;tx++)if(Math.abs(tx*TILE+16-f.cx)<=w)set(tx,ty,'#');}},
  cone:function(cx,base,rx,h){
   const y0=Math.max(1,Math.floor((base-h)/TILE)),y1=Math.min(RH-2,Math.floor(base/TILE));
   for(let ty=y0;ty<=y1;ty++){const y=ty*TILE+16,t=clamp((base-y)/h,0,1),w=rx*(1-t)-8;
    if(w<=0)continue;
    const xa=Math.max(1,Math.floor((cx-w)/TILE)),xb=Math.min(RW-2,Math.ceil((cx+w)/TILE));
    for(let tx=xa;tx<=xb;tx++)if(Math.abs(tx*TILE+16-cx)<=w)set(tx,ty,'#');}},
  row:function(ty,xa,xb,ch){for(let tx=Math.max(1,xa);tx<=Math.min(RW-2,xb);tx++)set(tx,ty,ch);},
  set:set};}
function buildRoom(r){
 if(r.built){if(!r.canvas)renderRoomCanvas(r);return r;}
 const S=r.seed%9973,bi=r.bi;
 const grid=[],owner=[];
 for(let y=0;y<RH;y++){const a=[],b=[];for(let x=0;x<RW;x++){a.push('.');b.push(-1);}grid.push(a);owner.push(b);}
 for(let x=0;x<RW;x++){grid[0][x]='#';grid[RH-2][x]='#';grid[RH-1][x]='#';}
 for(let y=0;y<RH;y++){grid[y][0]='#';grid[y][RW-1]='#';}
 const surf=[],base=RH-11;
 for(let x=0;x<RW;x++){
  let v=base+vn(x*.055,S)*4.2+vn(x*.15,S+91)*2.1+vn(x*.31,S+17)*1.1;
  if(bi===0)v+=2;if(bi===2)v+=1;
  surf.push(clamp(Math.round(v),22,RH-5));}
 for(let x=1;x<RW;x++){if(surf[x]>surf[x-1]+1)surf[x]=surf[x-1]+1;if(surf[x]<surf[x-1]-1)surf[x]=surf[x-1]-1;}
 for(let x=RW-2;x>=0;x--){if(surf[x]>surf[x+1]+1)surf[x]=surf[x+1]+1;if(surf[x]<surf[x+1]-1)surf[x]=surf[x+1]-1;}
 const ponds=[];
 if(bi!==2){const np=bi===0?2:1;
  for(let i=0;i<np;i++){const cx=ri(14,RW-16),w=ri(5,9);
   for(let x=cx-w;x<=cx+w;x++)if(x>2&&x<RW-3)surf[x]=Math.min(RH-4,surf[x]+2);
   ponds.push({x1:(cx-w)*TILE,x2:(cx+w)*TILE,y:(surf[cx]-2)*TILE+6,h:2*TILE});}}
 for(let x=1;x<RW-1;x++)for(let y=surf[x];y<RH;y++)grid[y][x]='#';
 const ceil=[];
 for(let x=0;x<RW;x++)ceil.push(bi===0?clamp(Math.round(3+vn(x*.09,S+7)*2.4+vn(x*.22,S+3)*1.2),1,8):1);
 if(bi===0)for(let x=1;x<RW-1;x++)for(let y=1;y<=ceil[x];y++)grid[y][x]='#';
 const feats=[];let fid=1;
 function push(f){f.id=fid++;feats.push(f);return f;}
 const nearDoorCol=function(tx){return (tx<7)||(tx>RW-8)||(tx>15&&tx<24);};
 const nB=ri(11,18);
 for(let i=0;i<nB;i++){const tx=ri(4,RW-5);if(nearDoorCol(tx)&&rnd()<.6)continue;
  const rx=ri(30,105),ry=Math.round(rx*(.55+rnd()*.4));
  const cy=surf[tx]*TILE-ry*.55+ri(-10,14);
  const f=push({k:'boulder',cx:tx*TILE+16,cy:cy,rx:rx,ry:ry,s:rnd()*9});
  makeRaster(grid,owner,f.id).blob(f.cx,f.cy,rx,ry,f.s,'#');}
 const nL=ri(5,9);
 for(let i=0;i<nL;i++){const tx=ri(8,RW-9);if(nearDoorCol(tx))continue;
  const L=ri(150,360),a=(rnd()-.5)*.55,r=ri(22,40);
  const cx=tx*TILE+16,cy=surf[tx]*TILE-r*.7-ri(0,60);
  const f=push({k:'log',cx:cx,cy:cy,L:L,a:a,r:r});
  const dx=Math.cos(a)*L/2,dy=Math.sin(a)*L/2;
  makeRaster(grid,owner,f.id).caps(cx-dx,cy-dy,cx+dx,cy+dy,r,'#');}
 const nT=bi===0?ri(2,4):ri(4,7);
 for(let i=0;i<nT;i++){let tx=ri(9,RW-10),tries=0;
  while(nearDoorCol(tx)&&tries++<12)tx=ri(9,RW-10);
  if(nearDoorCol(tx))continue;
  const w=ri(64,124),h=ri(320,760),y2=surf[tx]*TILE+8;
  const f=push({k:'trunk',cx:tx*TILE+16,y2:y2,h:h,w:w,s:rnd()*9,knot:rnd()});
  makeRaster(grid,owner,f.id).trunk(f);}
 const nM=ri(7,13);
 for(let i=0;i<nM;i++){const tx=ri(5,RW-6);
  const rx=ri(56,150),ry=Math.round(rx*.34),sw=Math.max(22,Math.round(rx*.30));
  const stemH=ri(80,240),baseY=surf[tx]*TILE+6,capY=baseY-stemH;
  if(capY<5*TILE)continue;
  const f=push({k:'mushroom',cx:tx*TILE+16,base:baseY,capY:capY,rx:rx,ry:ry,sw:sw,
   spots:ri(4,9),glow:bi===0&&rnd()<.6});
  const rr2=makeRaster(grid,owner,f.id);
  rr2.caps(f.cx,baseY,f.cx,capY+ry*.5,sw/2,'#');
  const capRow=Math.max(2,Math.round(capY/TILE)),half=Math.round(rx*.62/TILE);
  rr2.row(capRow,tx-half,tx+half,'=');}
 const nA=bi===0?ri(3,5):ri(1,3);
 for(let i=0;i<nA;i++){const tx=ri(10,RW-14);if(nearDoorCol(tx))continue;
  const w=ri(150,260),h=ri(130,220),th=ri(26,44);
  const bx=tx*TILE+16,baseY=surf[tx]*TILE+6;
  const f=push({k:'arch',x1:bx-w/2,x2:bx+w/2,cx:bx,base:baseY,top:baseY-h,w:w,h:h,th:th});
  const rr2=makeRaster(grid,owner,f.id);
  rr2.caps(f.x1,baseY,f.x1+w*.12,baseY-h*.65,th/2,'#');
  rr2.caps(f.x2,baseY,f.x2-w*.12,baseY-h*.65,th/2,'#');
  for(let k=0;k<8;k++){const t=k/8,t2=(k+1)/8;
   const ax=f.x1+w*.12+(w*.76)*t,ay=baseY-h*.65-Math.sin(t*Math.PI)*h*.5;
   const bx2=f.x1+w*.12+(w*.76)*t2,by2=baseY-h*.65-Math.sin(t2*Math.PI)*h*.5;
   rr2.caps(ax,ay,bx2,by2,th/2,'#');}}
 if(bi===0){const nS=ri(5,9);
  for(let i=0;i<nS;i++){const tx=ri(6,RW-7);if(nearDoorCol(tx))continue;
   const rx=ri(26,52),h=ri(90,210),baseY=surf[tx]*TILE+6;
   const f=push({k:'stalag',cx:tx*TILE+16,base:baseY,rx:rx,h:h});
   makeRaster(grid,owner,f.id).cone(f.cx,baseY,rx,h);}}
 const nSh=ri(12,20);
 for(let i=0;i<nSh;i++){const tx=ri(5,RW-12),len=ri(3,9),ty=ri(9,RH-9);
  if(ty>=surf[tx]-2)continue;
  const f=push({k:'shelf',x1:tx*TILE,x2:(tx+len)*TILE,y:ty*TILE,th:ri(20,34),s:rnd()*9});
  makeRaster(grid,owner,f.id).row(ty,tx,tx+len-1,'=');}
 if(bi===2){const nI=ri(5,8);
  for(let i=0;i<nI;i++){const tx=ri(8,RW-9),ty=ri(12,30),rx=ri(70,170),ry=ri(34,62);
   const f=push({k:'boulder',cx:tx*TILE+16,cy:ty*TILE,rx:rx,ry:ry,s:rnd()*9});
   makeRaster(grid,owner,f.id).blob(f.cx,f.cy,rx,ry,f.s,'#');}}
 ponds.forEach(function(w){push({k:'pond',x1:w.x1,x2:w.x2,y:w.y,h:w.h});});
 const nF=ri(26,44);
 for(let i=0;i<nF;i++){const tx=ri(2,RW-3);
  push({k:'fern',cx:tx*TILE+16+ri(-10,10),base:surf[tx]*TILE+4,L:ri(30,86),n:ri(4,7),tilt:(rnd()-.5)*.3});}
 r.feats=feats;r.owner=owner;r.surf=surf;r.ceil=ceil;
 for(let x=1;x<RW-1;x++){
  for(let y=Math.max(2,surf[x]-3);y<surf[x];y++){grid[y][x]='.';owner[y][x]=-1;}
  if(bi===0)for(let y=ceil[x]+1;y<=ceil[x]+3&&y<surf[x]-3;y++){grid[y][x]='.';owner[y][x]=-1;}}
 for(let x=3;x<RW-5;x+=4){
  const row=15+(hash2(x,S)%3)-1,len=3;
  for(let k=0;k<len;k++){const tx=x+k;if(tx>=RW-2)break;
   for(let y=10;y<=14;y++){grid[y][tx]='.';owner[y][tx]=-1;}
   grid[row][tx]='=';owner[row][tx]=-1;}}
 const vineX=[6,19,34,50,66,RW-7];
 vineX.forEach(function(tx){
  const top=bi===0?ceil[tx]+1:2,bot=(r.exits.down?RH-3:surf[tx]-1);
  for(let y=top;y<=bot;y++){grid[y][tx]='~';owner[y][tx]=-1;
   if(tx>1&&grid[y][tx-1]==='#'&&y>top+2&&rnd()<.12){grid[y][tx-1]='.';owner[y][tx-1]=-1;}}});
 const ex=r.exits;
 if(ex.left){for(let y=11;y<=14;y++)for(let x=0;x<=3;x++){grid[y][x]='.';owner[y][x]=-1;}
  for(let x=1;x<=4;x++){grid[15][x]='#';owner[15][x]=-1;}}
 if(ex.right){for(let y=11;y<=14;y++)for(let x=RW-4;x<RW;x++){grid[y][x]='.';owner[y][x]=-1;}
  for(let x=RW-5;x<=RW-2;x++){grid[15][x]='#';owner[15][x]=-1;}}
 if(ex.up)for(let x=18;x<=21;x++)for(let y=0;y<=2;y++){grid[y][x]='.';owner[y][x]=-1;}
 if(ex.down){for(let x=18;x<=21;x++)for(let y=RH-4;y<RH;y++){grid[y][x]='.';owner[y][x]=-1;}
  [16,17,22,23].forEach(function(x){grid[RH-3][x]='#';owner[RH-3][x]=-1;});}
 const nTh=ri(6,12);
 for(let i=0;i<nTh;i++){const tx=ri(6,RW-9),len=ri(2,5);
  if(nearDoorCol(tx))continue;
  let ok2=true;
  for(let k=0;k<len;k++){const cx2=tx+k;if(cx2>=RW-2||surf[cx2]===undefined){ok2=false;break;}
   if(grid[surf[cx2]-1][cx2]!=='.')ok2=false;}
  if(!ok2)continue;
  for(let k=0;k<len;k++){const cx2=tx+k;if(cx2<RW-2)grid[surf[cx2]-1][cx2]='^';}}
 r.bouncers=[];
 const nBo=ri(4,7);
 for(let i=0;i<nBo;i++){const tx=ri(6,RW-7);if(nearDoorCol(tx))continue;
  const ty=surf[tx]-1;if(grid[ty][tx]!=='.')continue;
  grid[ty][tx]='B';r.bouncers.push({tx:tx,ty:ty,x:tx*TILE,y:ty*TILE,sq:0});}
 const nU=bi===2?ri(2,4):ri(1,3);
 for(let i=0;i<nU;i++){const tx=ri(10,RW-11);if(nearDoorCol(tx))continue;
  const h=ri(9,17),top=Math.max(3,surf[tx]-h);
  for(let y=top;y<surf[tx];y++)for(let x=tx;x<=tx+1&&x<RW-2;x++){grid[y][x]='U';owner[y][x]=-1;}}
 r.gates=[];
 if(r.kind==='chest'){
  for(let x=23;x<=31;x++){grid[6][x]='#';grid[11][x]='#';owner[6][x]=-1;owner[11][x]=-1;}
  for(let y=7;y<=10;y++){grid[y][31]='#';owner[y][31]=-1;grid[y][23]='G';owner[y][23]=-1;
   r.gates.push({x:23*TILE,y:y*TILE});}
  for(let y=7;y<=10;y++)for(let x=24;x<=30;x++){grid[y][x]='.';owner[y][x]=-1;}
  grid[11][21]='=';grid[11][22]='=';owner[11][21]=-1;owner[11][22]=-1;}
 r.grid=grid;r.spots=[];r.air=[];r.props=[];r.foes=[];r.npcs=[];
 for(let y=3;y<RH-2;y++)for(let x=2;x<RW-2;x++){const t=grid[y][x];
  if((t==='#'||t==='=')&&grid[y-1][x]==='.'&&grid[y-2][x]==='.'&&grid[y-3][x]==='.')
   r.spots.push({x:x*TILE+16,y:y*TILE,tx:x,ty:y});
  if(t==='.'&&grid[y-1][x]==='.'&&grid[y+1][x]==='.'&&y<RH-6&&y>4)r.air.push({x:x*TILE+16,y:y*TILE+16});}
 const free=r.spots.filter(function(s){
  return !((s.tx<8&&s.ty>9&&s.ty<18)||(s.tx>RW-9&&s.ty>9&&s.ty<18)||(s.ty<5)||(s.tx>14&&s.tx<25&&s.ty>RH-8));});
 if(r.kind==='hub'||r.kind==='fire'){const s=spotNear(free,RH-11,Math.round(RW/2));
  r.props.push({t:'fire',x:s.x,y:s.y,ph:0});}
 if(r.kind==='shrine'){const s=spotNear(free,Math.round(RH*.45),Math.round(RW*.55));
  r.props.push({t:'shrine',x:s.x,y:s.y,ph:0,idx:r.shrine,used:false});}
 if(r.kind==='chest'){r.props.push({t:'chest',x:27*TILE+16,y:11*TILE,ph:0,used:false});
  r.props.push({t:'cache',x:25*TILE+16,y:10*TILE,ph:10,used:false});
  r.props.push({t:'cache',x:29*TILE+16,y:10*TILE,ph:30,used:false});}
 if(r.kind==='hub'){const s=spotNear(free,RH-11,Math.round(RW/2)-9);
  r.npcs.push({t:'truffle',x:s.x,y:s.y,id:'truffle'});}
 if(r.kind==='combat'&&free.length&&rnd()<.55){const s=pick(free);
  r.props.push({t:'lore',x:s.x,y:s.y,ph:0,used:false,lore:Math.floor(rnd()*LORE.length)});}
 const caches=r.kind==='hub'?3:(r.kind==='chest'?0:ri(3,6));
 for(let i=0;i<caches&&free.length;i++){const s=pick(free);
  r.props.push({t:'cache',x:s.x,y:s.y-10,ph:ri(0,60),used:false});}
 if(r.kind==='combat'){const d=DIFF[save.cfg.diff];
  const n=Math.round((7+Math.min(9,r.dist*1.6))*d.cnt)+ri(0,3),pool=free.slice();
  for(let i=0;i<n&&pool.length;i++){const s=pool.splice(Math.floor(rnd()*pool.length),1)[0];
   let type;const q=rnd();
   if(bi===2)type=q<.42?'flyer':(q<.68?'hopper':(q<.88?'spitter':'crawler'));
   else if(bi===0)type=q<.34?'crawler':(q<.6?'hopper':(q<.84?'spitter':'brute'));
   else type=q<.3?'crawler':(q<.58?'hopper':(q<.82?'spitter':'brute'));
   if(r.dist<2&&type==='brute')type='hopper';
   r.foes.push({type:type,x:s.x,y:s.y,i:i});}
  const fl=Math.round((3+r.dist*.7)*d.cnt);
  for(let i=0;i<fl&&r.air.length;i++){const s=pick(r.air);
   r.foes.push({type:'flyer',x:s.x,y:s.y,i:r.foes.length});}}
 r.built=true;renderRoomCanvas(r);return r;}
function renderRoomCanvas(r){
 const bi=r.bi,W=RW*TILE,H=RH*TILE,o=mk(W,H),g=o.g,p=BIOMES[bi];
 const grid=r.grid,own=r.owner,atlas=getTiles(bi);
 const at=function(tx,ty){return(tx<0||ty<0||tx>=RW||ty>=RH)?'#':grid[ty][tx];};
 const solid=function(tx,ty){return solidChar(at(tx,ty));};
 const put=function(i,dx,dy){const c=cellRect(i);g.drawImage(atlas,c.sx,c.sy,TS,TS,dx,dy,TILE,TILE);};
 try{
  for(let ty=0;ty<RH;ty++)for(let tx=0;tx<RW;tx++){
   if(grid[ty][tx]!=='#'||own[ty][tx]>=0)continue;
   let m=0;if(!solid(tx,ty-1))m|=1;if(!solid(tx+1,ty))m|=2;if(!solid(tx,ty+1))m|=4;if(!solid(tx-1,ty))m|=8;
   put(m*2+(hash2(tx+r.seed%97,ty)%2),tx*TILE,ty*TILE);}
  g.globalCompositeOperation='destination-out';
  const RC=13;
  for(let ty=0;ty<RH;ty++)for(let tx=0;tx<RW;tx++){
   if(grid[ty][tx]!=='#'||own[ty][tx]>=0)continue;
   const px=tx*TILE,py=ty*TILE;
   const U=solid(tx,ty-1),D=solid(tx,ty+1),L=solid(tx-1,ty),Rt=solid(tx+1,ty);
   if(!U&&!L){g.beginPath();g.moveTo(px,py);g.lineTo(px+RC,py);g.arc(px+RC,py+RC,RC,-Math.PI/2,Math.PI,true);g.closePath();g.fill();}
   if(!U&&!Rt){g.beginPath();g.moveTo(px+TILE,py);g.lineTo(px+TILE,py+RC);g.arc(px+TILE-RC,py+RC,RC,0,-Math.PI/2,true);g.closePath();g.fill();}
   if(!D&&!L){g.beginPath();g.moveTo(px,py+TILE);g.lineTo(px,py+TILE-RC);g.arc(px+RC,py+TILE-RC,RC,Math.PI,Math.PI/2,true);g.closePath();g.fill();}
   if(!D&&!Rt){g.beginPath();g.moveTo(px+TILE,py+TILE);g.lineTo(px+TILE-RC,py+TILE);g.arc(px+TILE-RC,py+TILE-RC,RC,Math.PI/2,0,true);g.closePath();g.fill();}}
  g.globalCompositeOperation='source-over';
  const feats=r.feats||[];
  for(let i=0;i<feats.length;i++){
   try{paintFeature(g,feats[i],p);}catch(e){}}
  for(let ty=0;ty<RH;ty++)for(let tx=0;tx<RW;tx++){
   if(grid[ty][tx]!=='#'||own[ty][tx]>=0)continue;
   const px=tx*TILE,py=ty*TILE;
   const U=solid(tx,ty-1),D=solid(tx,ty+1),L=solid(tx-1,ty),Rt=solid(tx+1,ty);
   if(!U)grassRun(g,px,py,TILE,p,tx*31+ty,!L,!Rt);
   if(!L){g.fillStyle=PAL.ink;g.fillRect(px,py+(U?0:8),2.6,TILE-(U?0:8));
    g.fillStyle=p.grass1;g.globalAlpha=.5;for(let y=py+10;y<py+TILE;y+=11)g.fillRect(px+2,y,3,6);g.globalAlpha=1;}
   if(!Rt){g.fillStyle=PAL.ink;g.fillRect(px+TILE-2.6,py+(U?0:8),2.6,TILE-(U?0:8));
    g.fillStyle=p.grass1;g.globalAlpha=.5;for(let y=py+14;y<py+TILE;y+=11)g.fillRect(px+TILE-5,y,3,6);g.globalAlpha=1;}
   if(!D){g.fillStyle=PAL.ink;g.fillRect(px,py+TILE-2.6,TILE,2.6);
    g.strokeStyle=p.soil3;g.lineWidth=2;
    for(let i=0;i<3;i++){const x=px+6+i*10,l=5+hash2(tx+i,ty)%12;
     g.beginPath();g.moveTo(x,py+TILE-2);g.quadraticCurveTo(x+3,py+TILE+l*.6,x-1,py+TILE+l);g.stroke();}}}
  for(let ty=0;ty<RH;ty++)for(let tx=0;tx<RW;tx++){
   const t=grid[ty][tx];if(own[ty][tx]>=0)continue;
   const px=tx*TILE,py=ty*TILE,h=hash2(tx+r.seed%89,ty+r.seed%53);
   if(t==='=')put(TIDX.plat+(h%3),px,py);
   else if(t==='^')put(TIDX.spike+(h%2),px,py);
   else if(t==='~')put(TIDX.vine+(h%2),px,py);
   else if(t==='U')put(TIDX.up,px,py);}
  for(let ty=2;ty<RH-2;ty++)for(let tx=2;tx<RW-2;tx++){
   if(grid[ty][tx]!=='#'||own[ty][tx]>=0)continue;
   if(solid(tx,ty-1)||grid[ty-1][tx]!=='.')continue;
   const h=hash2(tx*7+r.seed%41,ty);
   if(h%9===0)put(TIDX.deco+(h%6),tx*TILE,(ty-1)*TILE);
   if(bi===0&&h%13===0&&!solid(tx,ty+1))put(TIDX.deco+5,tx*TILE,(ty+1)*TILE);}
 }catch(e){
  g.globalCompositeOperation='source-over';g.globalAlpha=1;
  g.fillStyle=p.soil2;g.fillRect(0,0,W,H);
  for(let ty=0;ty<RH;ty++)for(let tx=0;tx<RW;tx++){
   const t=grid[ty][tx];
   if(t==='#'){g.fillStyle=p.soil1;g.fillRect(tx*TILE,ty*TILE,TILE,TILE);
    if(!solid(tx,ty-1)){g.fillStyle=p.grass2;g.fillRect(tx*TILE,ty*TILE,TILE,7);}}
   else if(t==='='){g.fillStyle=PAL.bark2;g.fillRect(tx*TILE,ty*TILE+4,TILE,10);}
   else if(t==='^'){g.fillStyle=PAL.cream;g.fillRect(tx*TILE+4,ty*TILE+10,TILE-8,14);}
   else if(t==='~'){g.fillStyle=p.grass2;g.fillRect(tx*TILE+13,ty*TILE,6,TILE);}
   else if(t==='B'){g.fillStyle=PAL.cream;g.fillRect(tx*TILE+2,ty*TILE+8,TILE-4,14);}
   else if(t==='U'){g.fillStyle='rgba(121,242,180,.2)';g.fillRect(tx*TILE,ty*TILE,TILE,TILE);}
   else if(t==='G'){g.fillStyle='rgba(62,125,76,.6)';g.fillRect(tx*TILE,ty*TILE,TILE,TILE);}}
 }
 g.globalCompositeOperation='source-over';g.globalAlpha=1;
 r.canvas=o.c;
 if(world)for(const k in world.cells){const c=world.cells[k];
  if(c!==r&&c.canvas){try{c.canvas.width=1;c.canvas.height=1;}catch(e){}c.canvas=null;}}
       }
