// www/js/levels.js — лесные биомы: ярусы, шахты, ниши. Каждое дерево, корень и гриб
// ставится только на найденную землю или найденный потолок — ничего не висит в воздухе.
'use strict';
const HALL_NAMES=[
 'ЗАЛ МОЛЧАЛИВЫХ КОРНЕЙ','КОЛОННАДА СПОР','ГАЛЕРЕЯ СТАРЫХ ПНЕЙ',
 'КРИПТА ТРЁХ ЗОНТИКОВ','АРКАДА ПОДЗЕМНЫХ ДОЖДЕЙ','КОРНИ, КОТОРЫЕ ПОМНЯТ',
 'ПРИТВОР ГРИБНИЦЫ','ТРАНШЕЯ КОРНЕЙ','ПАЛАТА ТИХОЙ ГНИЛИ',
 'НЕФ ЗАБЫТЫХ ЗОНТИКОВ','ОБХОДНАЯ ГАЛЕРЕЯ','УСТОЙ МОХОВОГО ОРДЕНА',
 'ПОДЗЕМНАЯ КАФЕДРА','ХОДЫ МЕЖДУ ПНЯМИ','ЗАЛ ПОСЛЕДНЕГО ДОЖДЯ'];
const NAMES={hub:'КОСТЁР МИЦЕЛИЯ',shrine:'СВЯТИЛИЩЕ',chest:'ТАЙНИК ГРИБНИЦЫ',fire:'ТИХАЯ ЗАВОДЬ',boss:'СЕРДЦЕ МИЦЕЛИЯ'};
function key(x,y){return x+','+y;}
let world=null;
function vn(x,s){const i=Math.floor(x),f=x-i,a=hash2(i,s)%1000/1000,b=hash2(i+1,s)%1000/1000;
 const t=f*f*(3-2*f);return (a+(b-a)*t)*2-1;}
function solidChar(c){return c==='#'||c==='G'||c==='X';}
function spotNear(spots,ty,tx){let best=null,bs=1e9;
 for(let i=0;i<spots.length;i++){const s=spots[i],sc=Math.abs(s.ty-ty)*3+Math.abs(s.tx-tx);
  if(sc<bs){bs=sc;best=s;}}return best||{x:19*TILE+16,y:(RH-6)*TILE,tx:19,ty:RH-6};}
function renderRoomCanvas(r){r.canvas=null;r.chunks=null;}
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
 const names=HALL_NAMES.slice();
 list.forEach(function(r){dirs.forEach(function(d,i){const n=cells[key(r.gx+d[0],r.gy+d[1])];
   if(n)r.exits[['right','left','up','down'][i]]=key(n.gx,n.gy);});
  r.bi=biomeOf(r.gy);
  r.seed=hash2(r.gx+31,r.gy+57);
  const forms=['nave','grove','warren','grotto','well','hollow'];
  r.form=r.kind==='hub'?'nave':(r.kind==='boss'?'hollow':(r.kind==='shrine'?'grove':
   (r.kind==='chest'?'warren':(r.kind==='fire'?'grotto':forms[r.seed%forms.length]))));
  if(r.kind==='combat'){const ni=Math.floor(rnd()*names.length);
   r.name=names.splice(ni,1)[0]||('ЗАЛ '+(1+Math.abs(r.gx*3+r.gy)));
   r.sub=r.bi===0?'КОРНЕВЫЕ КОЛОДЦЫ':(r.bi===2?'ГНИЛАЯ КРОНА':'ПОДЛЕСОК');}
  else{r.name=NAMES[r.kind];r.sub=r.kind==='boss'?'ЗДЕСЬ ЖИВЕТ МАТЕРЬ':'ТИХОЕ МЕСТО';}});
 return{cells:cells,list:list,boss:boss,start:cells['0,0'],depth:depth};}

function buildRoom(r){
 if(r.built){if(!r.canvas)renderRoomCanvas(r);return r;}
 const S=r.seed%9973,bi=r.bi,form=r.form;
 const grid=[],owner=[];
 for(let y=0;y<RH;y++){const a=[],b=[];for(let x=0;x<RW;x++){a.push('#');b.push(-1);}grid.push(a);owner.push(b);}
 const inb=function(x,y){return x>=1&&y>=1&&x<RW-1&&y<RH-1;};
 const set=function(x,y,c,o){if(!inb(x,y))return;grid[y][x]=c;owner[y][x]=(o===undefined?-1:o);};
 const open=function(x,y){set(x,y,'.');};
 const sol=function(x,y){return(x<0||y<0||x>=RW||y>=RH)?true:solidChar(grid[y][x]);};
 const cBlob=function(cx,cy,rx,ry,s){
  const x0=Math.max(1,Math.floor(cx-rx-1)),x1=Math.min(RW-2,Math.ceil(cx+rx+1));
  const y0=Math.max(1,Math.floor(cy-ry-1)),y1=Math.min(RH-2,Math.ceil(cy+ry+1));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)
   if(blobHit(x+.5,y+.5,cx,cy,rx,ry,s))open(x,y);};
 const cCaps=function(x1,y1,x2,y2,rad){
  const xa=Math.max(1,Math.floor(Math.min(x1,x2)-rad-1)),xb=Math.min(RW-2,Math.ceil(Math.max(x1,x2)+rad+1));
  const ya=Math.max(1,Math.floor(Math.min(y1,y2)-rad-1)),yb=Math.min(RH-2,Math.ceil(Math.max(y1,y2)+rad+1));
  for(let y=ya;y<=yb;y++)for(let x=xa;x<=xb;x++)
   if(segDist(x+.5,y+.5,x1,y1,x2,y2)<=rad)open(x,y);};
 const cRect=function(x0,y0,x1,y1){
  for(let y=Math.max(1,Math.round(y0));y<=Math.min(RH-2,Math.round(y1));y++)
   for(let x=Math.max(1,Math.round(x0));x<=Math.min(RW-2,Math.round(x1));x++)open(x,y);};
 const cArch=function(cx,by,w,h){
  const hw=w/2,spring=by-h+hw;
  cRect(cx-hw,spring,cx+hw,by);
  for(let y=Math.max(1,Math.floor(by-h));y<=spring;y++)
   for(let x=Math.max(1,Math.floor(cx-hw));x<=Math.min(RW-2,Math.ceil(cx+hw));x++){
    const dx=(x+.5-cx)/hw,dy=(y+.5-spring)/hw;
    if(dx*dx+dy*dy<=1)open(x,y);}};

 function stratum(yTop,yBot,x0,x1,ceilAmp,steps,sd){
  const floors=[];let cur=yBot,run=0;
  for(let x=x0;x<=x1;x++){
   if(run<=0){cur=yBot-Math.round(Math.abs(vn(x*.06,S+sd))*steps);run=5+Math.floor(Math.abs(vn(x*.11,S+sd+3))*6);}
   floors[x]=cur;run--;}
  for(let x=x0+1;x<=x1;x++){const d=floors[x]-floors[x-1];
   if(Math.abs(d)>2)floors[x]=floors[x-1]+(d>0?2:-2);}
  for(let x=x0;x<=x1;x++){
   const c=Math.round(yTop+vn(x*.085,S+sd*3)*ceilAmp+vn(x*.24,S+sd+7)*1.3);
   for(let y=Math.max(1,c);y<floors[x];y++)open(x,y);}
  return floors;}

 stratum(9,17,1,RW-2,2.0,1,11);
 stratum(22,33,3,RW-4,3.0,2,29);
 stratum(37,43,2,RW-3,2.2,1,53);

 const bulges=form==='hollow'?4:(form==='grove'?3:2);
 for(let i=0;i<bulges;i++){
  const cx=10+i*(RW-20)/Math.max(1,bulges-1)+vn(i*3.1,S)*4;
  cBlob(cx,27,9+Math.abs(vn(i*1.7,S+5))*6,7+Math.abs(vn(i*2.3,S+9))*3,S*.01+i);}
 if(form==='well'){cBlob(RW*.5,26,7,15,S*.02);cBlob(RW*.28,24,5,11,S*.03);cBlob(RW*.72,24,5,11,S*.04);}
 if(form==='grotto'){for(let i=0;i<5;i++)cBlob(8+i*16,30+vn(i,S)*5,6,5,S*.05+i);}

 const shafts=[8,19,30,44,58,71];
 shafts.forEach(function(sx,i){
  const wob=vn(i*2.7,S+13)*1.6;
  cCaps(sx+wob,10,sx-wob,44,2.5+Math.abs(vn(i,S+21))*.8);
  cBlob(sx,26,3.4,4.2,S*.06+i);});
 [14,25,36,50,64].forEach(function(ax){cArch(ax,23,5,7);});
 [20,40,60].forEach(function(ax){cArch(ax,38,4,5);});
 for(let i=0;i<6;i++){
  const ax=6+Math.floor(Math.abs(vn(i*1.9,S+31))*(RW-12));
  const ay=i%2?12:31;
  cBlob(ax,ay,3+Math.abs(vn(i*2.6,S+37))*2.2,2.6+Math.abs(vn(i*3.4,S+41))*1.6,S*.07+i);
  cCaps(ax,ay,ax,ay<20?15:33,1.9);}

 const ex=r.exits;
 if(ex.left){cRect(0,10,4,15);for(let x=1;x<=4;x++)set(x,16,'#');}
 if(ex.right){cRect(RW-5,10,RW-1,15);for(let x=RW-5;x<=RW-2;x++)set(x,16,'#');}
 if(ex.up){cCaps(19.5,0,19.5,14,2.2);cRect(18,0,21,3);}
 if(ex.down){cCaps(19.5,40,19.5,RH-1,2.2);cRect(18,RH-4,21,RH-1);
  [16,17,22,23].forEach(function(x){set(x,RH-3,'#');});}

 /* --- опора на реальную геометрию --- */
 const floorBelow=function(x,y0){
  for(let y=Math.max(2,y0);y<RH-1;y++)if(grid[y][x]==='#'&&!solidChar(grid[y-1][x]))return y;
  return -1;};
 const ceilAbove=function(x,y0){
  for(let y=Math.min(RH-3,y0);y>=1;y--)if(grid[y][x]==='#'&&!solidChar(grid[y+1][x]))return y;
  return -1;};
 const colClear=function(x,y0,y1){
  for(let y=y0;y<=y1;y++)if(solidChar(grid[y][x]))return false;
  return true;};
 const groundOK=function(x,fy,width){
  const half=Math.floor(width/2);
  for(let k=-half;k<=half;k++){const xx=x+k;
   if(xx<1||xx>=RW-1)return false;
   if(grid[fy][xx]!=='#')return false;
   if(solidChar(grid[fy-1][xx]))return false;}
  return true;};
 const nearShaft=function(x){for(let i=0;i<shafts.length;i++)if(Math.abs(x-shafts[i])<3.4)return true;return false;};
 const nearDoor=function(x,y){return (x<7||x>RW-8)&&(y>8&&y<19);};

 const feats=[];let fid=1;
 const push=function(f){f.id=fid++;feats.push(f);return f;};
 const rast={
  rect:function(id,x0,y0,x1,y1,c){
   for(let y=Math.max(1,Math.round(y0));y<=Math.min(RH-2,Math.round(y1));y++)
    for(let x=Math.max(1,Math.round(x0));x<=Math.min(RW-2,Math.round(x1));x++)set(x,y,c||'#',id);},
  blob:function(id,cx,cy,rx,ry,s){
   const x0=Math.max(1,Math.floor(cx-rx)),x1=Math.min(RW-2,Math.ceil(cx+rx));
   const y0=Math.max(1,Math.floor(cy-ry)),y1=Math.min(RH-2,Math.ceil(cy+ry));
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)
    if(blobHit(x+.5,y+.5,cx,cy,Math.max(1,rx-.3),Math.max(1,ry-.3),s))set(x,y,'#',id);},
  caps:function(id,x1,y1,x2,y2,r){
   const xa=Math.max(1,Math.floor(Math.min(x1,x2)-r)),xb=Math.min(RW-2,Math.ceil(Math.max(x1,x2)+r));
   const ya=Math.max(1,Math.floor(Math.min(y1,y2)-r)),yb=Math.min(RH-2,Math.ceil(Math.max(y1,y2)+r));
   for(let y=ya;y<=yb;y++)for(let x=xa;x<=xb;x++)
    if(segDist(x+.5,y+.5,x1,y1,x2,y2)<=Math.max(.6,r-.25))set(x,y,'#',id);},
  cone:function(id,cx,base,rx,h){
   const y0=Math.max(1,Math.floor(base-h)),y1=Math.min(RH-2,Math.ceil(base));
   for(let y=y0;y<=y1;y++){const t=clamp((base-y)/h,0,1),w=rx*(1-t)-.2;
    if(w<=0)continue;
    for(let x=Math.max(1,Math.floor(cx-w));x<=Math.min(RW-2,Math.ceil(cx+w));x++)
     if(Math.abs(x+.5-cx)<=w)set(x,y,'#',id);}},
  row:function(id,ty,xa,xb,c){
   for(let x=Math.max(1,Math.round(xa));x<=Math.min(RW-2,Math.round(xb));x++)set(x,ty,c||'=',id);}
 };

 /* живые деревья: от найденного пола до найденного потолка */
 const treeX=[12,22,34,47,60,68];
 treeX.forEach(function(xT,i){
  if(nearShaft(xT)||nearDoor(xT,26))return;
  const fy=floorBelow(xT,24);
  const cy=ceilAbove(xT,26);
  if(fy<0||cy<0||fy-cy<6)return;
  if(!colClear(xT,cy+1,fy-1))return;
  if(!groundOK(xT,fy,2))return;
  const hPx=(fy-cy)*TILE;
  const f=push({k:'trunk',cx:xT*TILE+16,y2:fy*TILE+6,h:hPx+8,
   w:(1.5+((hash2(xT,S)%3)*.30))*TILE,s:i*1.9,knot:(hash2(xT,S+3)%100)/100,crown:true});
  rast.rect(f.id,xT-.8,cy+1,xT+.8,fy-1);});

 /* пни: строго на земле, сломанная макушка */
 for(let i=0;i<8;i++){
  const xT=6+Math.floor(Math.abs(vn(i*2.3,S+401))*(RW-12));
  if(nearShaft(xT)||nearDoor(xT,26))continue;
  const fy=floorBelow(xT,i%2?24:38);
  if(fy<0||!groundOK(xT,fy,2))continue;
  const hT=3+((hash2(xT,S+409)%2));
  if(!colClear(xT,fy-hT,fy-1))continue;
  const f=push({k:'trunk',cx:xT*TILE+16,y2:fy*TILE+6,h:hT*TILE+6,
   w:(1.6+((hash2(xT,S+419)%3)*.28))*TILE,s:i*2.6,knot:(hash2(xT,S+421)%100)/100,crown:false});
  rast.rect(f.id,xT-.8,fy-hT,xT+.8,fy-1);
  rast.row(f.id,fy-hT,xT-1,xT+1,'#');}

 /* корневые арки: обе ноги на одном полу, вершина под потолком */
 for(let i=0;i<4;i++){
  const cxT=12+Math.floor(Math.abs(vn(i*3.1,S+431))*(RW-26));
  const span=5+((hash2(i,S+433)%3));
  const lx=cxT-Math.floor(span/2),rx2=lx+span;
  if(lx<3||rx2>RW-4||nearShaft(cxT))continue;
  const fy=floorBelow(cxT,24);
  if(fy<0)continue;
  if(!groundOK(lx,fy,1)||!groundOK(rx2,fy,1))continue;
  const cy=ceilAbove(cxT,fy-3);
  if(cy<0||fy-cy<5)continue;
  let clear=true;
  for(let x=lx;x<=rx2;x++)if(!colClear(x,cy+1,fy-1))clear=false;
  if(!clear)continue;
  const hPx=(fy-cy-1)*TILE;
  const f=push({k:'arch',x1:lx*TILE+16,x2:rx2*TILE+16,cx:cxT*TILE+16,
   base:fy*TILE+4,top:(fy*TILE)-hPx,w:span*TILE,h:hPx,th:Math.max(20,TILE*.8)});
  rast.caps(f.id,lx+.5,fy,lx+.5+span*.12,fy-hPx/TILE*.65,.55);
  rast.caps(f.id,rx2+.5,fy,rx2+.5-span*.12,fy-hPx/TILE*.65,.55);
  for(let k=0;k<=8;k++){const t=k/8,t2=(k+1)/8;
   const ax=lx+.5+span*.12+(span*.76)*t,ay=fy-hPx/TILE*.65-Math.sin(t*Math.PI)*hPx/TILE*.5;
   const bx2=lx+.5+span*.12+(span*.76)*t2,by2=fy-hPx/TILE*.65-Math.sin(t2*Math.PI)*hPx/TILE*.5;
   if(k<8)rast.caps(f.id,ax,ay,bx2,by2,.5);}}

 /* валуны и брёвна: лежат на найденной земле */
 for(let i=0;i<8;i++){
  const xT=6+Math.floor(Math.abs(vn(i*1.3,S+101))*(RW-12));
  if(nearShaft(xT))continue;
  const fy=floorBelow(xT,i%2?38:24);
  if(fy<0)continue;
  const rx=(1.1+Math.abs(vn(i*2.2,S+103))*1.7),ry=rx*(.6+Math.abs(vn(i,S+107))*.3);
  if(!groundOK(xT,fy,Math.ceil(rx*2)))continue;
  if(!colClear(xT,fy-Math.ceil(ry*2),fy-1))continue;
  const f=push({k:'boulder',cx:xT*TILE+16,cy:fy*TILE-ry*TILE*.55+6,rx:rx*TILE,ry:ry*TILE,s:i*2.3});
  rast.blob(f.id,xT+.5,fy-ry*.55+.2,rx,ry,f.s);}
 for(let i=0;i<5;i++){
  const xT=10+Math.floor(Math.abs(vn(i*3.7,S+111))*(RW-24));
  if(nearShaft(xT))continue;
  const fy=floorBelow(xT,24);
  if(fy<0)continue;
  const lenT=4+((hash2(i,S+113)%4));
  const lx=xT-Math.floor(lenT/2),rx2=lx+lenT;
  if(lx<2||rx2>RW-3||!groundOK(lx,fy,1)||!groundOK(rx2,fy,1))continue;
  let clear=true;for(let x=lx;x<=rx2;x++)if(!colClear(x,fy-2,fy-1))clear=false;
  if(!clear)continue;
  const rad=(.65+((hash2(i,S+119)%2)*.2))*TILE;
  const cx=(lx+rx2)/2*TILE+16,cy=fy*TILE-rad*.75;
  const f=push({k:'log',cx:cx,cy:cy,L:lenT*TILE,a:0,r:rad});
  rast.caps(f.id,lx+.5,fy-rad/TILE*.75,rx2+.5,fy-rad/TILE*.75,rad/TILE);}

 /* грибы: ножка из земли, шляпка в свободном воздухе */
 for(let i=0;i<7;i++){
  const xT=7+Math.floor(Math.abs(vn(i*2.9,S+127))*(RW-14));
  if(nearShaft(xT))continue;
  const fy=floorBelow(xT,i%3?24:38);
  if(fy<0||!groundOK(xT,fy,2))continue;
  const rx=(1.8+Math.abs(vn(i*1.1,S+131))*2.4)*TILE,ry=rx*.34;
  const stem=(2.4+Math.abs(vn(i*2.4,S+137))*3.0)*TILE;
  const capRow=Math.round((fy*TILE-stem)/TILE);
  if(capRow<5||!colClear(xT,capRow-1,fy-1))continue;
  const half=Math.round(rx*.62/TILE);
  let capOK=true;
  for(let k=-half;k<=half;k++){const xx=xT+k;
   if(xx<1||xx>=RW-1||solidChar(grid[capRow][xx]))capOK=false;}
  if(!capOK)continue;
  const f=push({k:'mushroom',cx:xT*TILE+16,base:fy*TILE+4,capY:capRow*TILE,rx:rx,ry:ry,
   sw:Math.max(22,rx*.30),spots:4+((hash2(i,S+139)%5)),glow:bi===0&&i%2===0});
  rast.caps(f.id,xT+.5,fy,xT+.5,capRow+ry*.5/TILE,Math.max(.7,rx*.15/TILE));
  rast.row(f.id,capRow,xT-half,xT+half,'=');}

 /* корневые пики из земли */
 if(bi!==2){for(let i=0;i<6;i++){
  const xT=8+Math.floor(Math.abs(vn(i*4.1,S+149))*(RW-16));
  if(nearShaft(xT))continue;
  const fy=floorBelow(xT,38);
  if(fy<0||!groundOK(xT,fy,2))continue;
  const hT=2.4+Math.abs(vn(i*2,S+157))*2.2;
  if(!colClear(xT,fy-Math.ceil(hT),fy-1))continue;
  const rx=(.8+Math.abs(vn(i,S+151)))*TILE;
  const f=push({k:'stalag',cx:xT*TILE+16,base:fy*TILE+4,rx:rx,h:hT*TILE});
  rast.cone(f.id,xT+.5,fy,rx/TILE,hT);}}

 /* трутовики: только на стене, боком к породе */
 for(let i=0;i<14;i++){
  const xT=4+Math.floor(Math.abs(vn(i*1.7,S+163))*(RW-12));
  const ty=10+Math.floor(Math.abs(vn(i*2.3,S+173))*28);
  if(ty<3||ty>RH-4)continue;
  const len=3+((hash2(i,S+167)%4));
  let side=0;
  if(sol(xT-1,ty)&&!sol(xT,ty))side=1;
  else if(sol(xT+len,ty)&&!sol(xT+len-1,ty))side=-1;
  if(!side)continue;
  let ok=true;
  for(let k=0;k<len;k++){const xx=xT+k;
   if(xx<1||xx>=RW-1||grid[ty][xx]!=='.'||grid[ty-1][xx]!=='.')ok=false;}
  if(!ok)continue;
  const f=push({k:'shelf',x1:xT*TILE,x2:(xT+len)*TILE,y:ty*TILE,th:22,s:i*1.3,side:side});
  rast.row(f.id,ty,xT,xT+len-1,'=');}

 /* пруд в низине и папоротники на земле */
 if(bi!==2){
  const px=26+((hash2(3,S+179)%18));
  const fy=floorBelow(px,38);
  if(fy>0&&groundOK(px,fy,6))
   push({k:'pond',x1:(px-5)*TILE,x2:(px+5)*TILE,y:(fy-1)*TILE+8,h:1.6*TILE});}
 for(let i=0;i<26;i++){
  const xT=2+Math.floor(Math.abs(vn(i*1.1,S+181))*(RW-4));
  const fy=floorBelow(xT,6);
  if(fy<0||!groundOK(xT,fy,1))continue;
  push({k:'fern',cx:xT*TILE+16+((hash2(i,S+191)%17)-8),base:fy*TILE+4,
   L:26+((hash2(i,S+193)%52)),n:4+((hash2(i,S+197)%4)),tilt:(vn(i,S+199))*.28});}

 r.feats=feats;r.owner=owner;

 const surf=[];
 for(let x=0;x<RW;x++){let fy=RH-3;
  for(let y=RH-3;y>3;y--){if(grid[y][x]==='#'&&grid[y-1][x]==='.'){fy=y;break;}}
  surf[x]=fy;}
 r.surf=surf;

 shafts.forEach(function(sx){
  const xT=Math.round(sx);
  for(let y=6;y<RH-4;y++){
   if(grid[y][xT]==='.'){grid[y][xT]='~';owner[y][xT]=-1;}
   if(y%5===2&&xT+1<RW-1&&grid[y][xT+1]==='#'&&grid[y-1][xT+1]==='.'){grid[y][xT+1]='=';owner[y][xT+1]=-1;}}});
 r.bouncers=[];
 for(let i=0;i<6;i++){
  const xT=6+Math.floor(Math.abs(vn(i*3.3,S+211))*(RW-12));
  if(nearShaft(xT))continue;
  const fy=surf[xT];
  if(fy<3||grid[fy-1][xT]!=='.')continue;
  grid[fy-1][xT]='B';owner[fy-1][xT]=-1;
  r.bouncers.push({tx:xT,ty:fy-1,x:xT*TILE,y:(fy-1)*TILE,sq:0});}
 for(let i=0;i<(bi===2?3:2);i++){
  const xT=Math.round(shafts[(i*2+1)%shafts.length])+2;
  if(xT>=RW-3)continue;
  const top=14+i*8;
  for(let y=top;y<top+9&&y<RH-3;y++)
   for(let x=xT;x<=xT+1&&x<RW-2;x++)
    if(grid[y][x]==='.'){grid[y][x]='U';owner[y][x]=-1;}}
 for(let i=0;i<8;i++){
  const xT=7+Math.floor(Math.abs(vn(i*2.7,S+223))*(RW-16));
  if(nearShaft(xT)||xT<6||xT>RW-7)continue;
  const fy=surf[xT],len=2+((hash2(i,S+227)%3));
  let ok=true;for(let k=0;k<len;k++)if(xT+k>=RW-2||grid[fy-1][xT+k]!=='.')ok=false;
  if(!ok)continue;
  for(let k=0;k<len;k++){grid[fy-1][xT+k]='^';owner[fy-1][xT+k]=-1;}}

 r.gates=[];
 if(r.kind==='chest'){
  const vx=52,vy=13;
  cRect(vx-1,vy-4,vx+7,vy);
  for(let x=vx-1;x<=vx+7;x++){set(x,vy-5,'#');set(x,vy+1,'#');}
  for(let y=vy-4;y<=vy;y++){set(vx+8,y,'#');set(vx-1,y,'G');r.gates.push({x:(vx-1)*TILE,y:y*TILE});}
  cCaps(vx-4,15,vx-1,vy-1,1.8);
  set(vx-3,vy+1,'=');set(vx-2,vy+1,'=');}

 r.grid=grid;r.spots=[];r.air=[];r.props=[];r.foes=[];r.npcs=[];
 for(let y=3;y<RH-2;y++)for(let x=2;x<RW-2;x++){const t=grid[y][x];
  if((t==='#'||t==='=')&&grid[y-1][x]==='.'&&grid[y-2][x]==='.'&&grid[y-3][x]==='.')
   r.spots.push({x:x*TILE+16,y:y*TILE,tx:x,ty:y});
  if(t==='.'&&grid[y-1][x]==='.'&&grid[y+1][x]==='.'&&y<RH-6&&y>4)
   r.air.push({x:x*TILE+16,y:y*TILE+16});}
 const free=r.spots.filter(function(s){
  return !((s.tx<8&&s.ty>8&&s.ty<19)||(s.tx>RW-9&&s.ty>8&&s.ty<19)||(s.ty<5)||(s.tx>14&&s.tx<25&&s.ty>RH-8));});
 if(r.kind==='hub'||r.kind==='fire'){const s=spotNear(free,32,Math.round(RW/2));
  r.props.push({t:'fire',x:s.x,y:s.y,ph:0});}
 if(r.kind==='shrine'){const s=spotNear(free,30,Math.round(RW*.55));
  r.props.push({t:'shrine',x:s.x,y:s.y,ph:0,idx:r.shrine,used:false});}
 if(r.kind==='chest'){r.props.push({t:'chest',x:(52+3)*TILE+16,y:14*TILE,ph:0,used:false});
  r.props.push({t:'cache',x:(52+1)*TILE+16,y:13*TILE,ph:10,used:false});
  r.props.push({t:'cache',x:(52+5)*TILE+16,y:13*TILE,ph:30,used:false});}
 if(r.kind==='hub'){const s=spotNear(free,32,Math.round(RW/2)-9);
  r.npcs.push({t:'truffle',x:s.x,y:s.y,id:'truffle'});}
 if(r.kind==='combat'&&free.length&&rnd()<.55){const s=pick(free);
  r.props.push({t:'lore',x:s.x,y:s.y,ph:0,used:false,lore:Math.floor(rnd()*LORE.length)});}
 const caches=r.kind==='hub'?3:(r.kind==='chest'?0:ri(3,6));
 for(let i=0;i<caches&&free.length;i++){const s=pick(free);
  r.props.push({t:'cache',x:s.x,y:s.y-10,ph:ri(0,60),used:false});}
 if(r.kind==='combat'){const d=DIFF[save.cfg.diff];
  const n=Math.round((6+Math.min(8,r.dist*1.4))*d.cnt)+ri(0,2),pool=free.slice();
  for(let i=0;i<n&&pool.length;i++){const s=pool.splice(Math.floor(rnd()*pool.length),1)[0];
   let type;const q=rnd();
   if(bi===2)type=q<.42?'flyer':(q<.68?'hopper':(q<.88?'spitter':'crawler'));
   else if(bi===0)type=q<.34?'crawler':(q<.6?'hopper':(q<.84?'spitter':'brute'));
   else type=q<.3?'crawler':(q<.58?'hopper':(q<.82?'spitter':'brute'));
   if(r.dist<2&&type==='brute')type='hopper';
   r.foes.push({type:type,x:s.x,y:s.y,i:i});}
  const fl=Math.round((2+r.dist*.5)*d.cnt);
  for(let i=0;i<fl&&r.air.length;i++){const s=pick(r.air);
   r.foes.push({type:'flyer',x:s.x,y:s.y,i:r.foes.length});}}
 r.built=true;renderRoomCanvas(r);return r;}
