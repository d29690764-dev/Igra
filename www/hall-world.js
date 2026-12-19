// www/hall-world.js — Собор Мицелия: контурный террейн, ветер, живая растительность, вода.
'use strict';
function $(id){ return document.getElementById(id); }
var FAILED = [];
function reportError(where,e){
  FAILED.push(where + ': ' + String((e && e.message) || e));
  var b = $('loadErr');
  if (b){ b.style.display = 'block'; b.textContent = FAILED.slice(0,3).join(' · '); }
}
window.addEventListener('error', function(ev){ reportError('сбой', ev.message || ev.error); });

/* ---------------- база ---------------- */
var PAL = {ink:'#16241d',ink2:'#24382c',ink3:'#3a5443',cream:'#f7f2e2',cream2:'#e8dfc6',cream3:'#cfc2a2',
  bark:'#5b4632',bark2:'#7a6047',bark3:'#9c8163',moss:'#3e7d4c',moss2:'#5fa85c',moss3:'#8ccb78',
  leaf:'#b6e08c',leaf2:'#d6efb2',gold:'#f5c455',amber:'#e8963c',spore:'#79f2b4',glow:'#c8ffe2',
  danger:'#d9503f',steel:'#c9d6cf',earth1:'#7a6244',earth2:'#3d3122',earth3:'#9c8158',
  fiber:'#b99a68',humus:'#2a2114',lichen:'#9ecb84'};
var T=32, HW=96, HH=72, W=HW*T, H=HH*T;
var CH=384, CXN=Math.ceil(W/CH), CYN=Math.ceil(H/CH), CN=CXN*CYN;
var ART=2, PI2=Math.PI*2;
var cv=$('cv'), ctx=cv.getContext('2d',{alpha:false});
var VW=960, VH=540, RS=1, QUAL=1, PIXEL=660000, TIME_SCALE=1;
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function lerp(a,b,t){ return a+(b-a)*t; }
function mk(w,h){
  var c=document.createElement('canvas');
  c.width=Math.max(1,Math.min(4096,Math.round(w)));
  c.height=Math.max(1,Math.min(4096,Math.round(h)));
  var g=c.getContext('2d'); g.imageSmoothingEnabled=true; return {c:c,g:g};
}
function hash2(x,y){
  var h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);
  h=Math.imul(h^(h>>>13),1274126177); return (h^(h>>>16))>>>0;
}
function hf(x,y){ return (hash2(x,y)%10000)/10000; }
function vn(x,y){
  var ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
  var ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);
  return lerp(lerp(hf(ix,iy),hf(ix+1,iy),ux),lerp(hf(ix,iy+1),hf(ix+1,iy+1),ux),uy);
}
function fbm(x,y,o){ var v=0,a=0.5,f=1,n=0; for(var i=0;i<o;i++){v+=vn(x*f,y*f)*a;n+=a;a*=0.5;f*=2;} return v/n; }
function ell(g,x,y,rx,ry){ g.beginPath(); g.ellipse(x,y,Math.max(0.3,rx),Math.max(0.3,ry),0,0,PI2); }
function rr(g,x,y,w,h,r){
  var rad=Math.max(0,Math.min(r,Math.min(w,h)/2));
  g.beginPath(); g.moveTo(x+rad,y);
  g.arcTo(x+w,y,x+w,y+h,rad); g.arcTo(x+w,y+h,x,y+h,rad);
  g.arcTo(x,y+h,x,y,rad); g.arcTo(x,y,x+w,y,rad); g.closePath();
}
function vgrad(g,x,y,h,c1,c2){ var q=g.createLinearGradient(x,y,x,y+h); q.addColorStop(0,c1); q.addColorStop(1,c2); return q; }
function rgba(hex,a){
  return 'rgba('+parseInt(hex.slice(1,3),16)+','+parseInt(hex.slice(3,5),16)+','+parseInt(hex.slice(5,7),16)+','+a+')';
}
function mix(a,b,t){
  var A=[parseInt(a.slice(1,3),16),parseInt(a.slice(3,5),16),parseInt(a.slice(5,7),16)];
  var B=[parseInt(b.slice(1,3),16),parseInt(b.slice(3,5),16),parseInt(b.slice(5,7),16)];
  return 'rgb('+Math.round(lerp(A[0],B[0],t))+','+Math.round(lerp(A[1],B[1],t))+','+Math.round(lerp(A[2],B[2],t))+')';
}

/* ---------------- план зала ---------------- */
var CARVE=[[2,54,16,9],[18,6,54,58],[72,18,22,46],[4,24,20,12],[14,36,4,20],
  [30,66,20,5],[34,64,14,2],[26,0,11,6],[52,0,9,6],[92,10,4,8],[74,12,18,8]];
var FILLR=[[12,60,4,3],[16,59,2,4],[18,58,12,6],[46,60,10,4],[56,54,16,10],
  [82,50,12,14],[72,40,8,4],[46,66,4,5]];
var PLAT=[[18,36,6],[24,14,12],[44,12,12],[60,18,10],[74,20,18],[54,57,4],[33,58,5],
  [30,66,4],[38,62,4],[66,34,6],[20,46,8],[36,40,8],[48,30,8],[80,30,6],[86,44,6]];
var VINED=[[15,36,55],[22,14,35],[35,58,70],[50,13,29],[68,19,33],[88,20,49],[76,21,39]];
var SPIKE=[[24,57,3],[60,53,3],[86,49,3],[50,63,3]];
var BOUNCE=[[40,70],[28,57],[64,53],[90,49]];
var UPCOL=[[80,22,63],[42,18,62]];
var WATER={x:30*T,y:67*T,w:20*T,h:4*T};
var FIRE={x:176,y:2016};
var LAMPDEF=[[336,2016],[272,1152],[1616,384],[2128,576],[1520,2112]];
var FOEDEF=[['crawl',420,2016],['crawl',700,1856],['hop',900,1856],['crawl',1600,1920],
  ['hop',1880,1728],['crawl',2950,1600],['spit',2200,1728],['spit',700,1152],
  ['fly',1200,900],['fly',1800,700],['fly',2500,1000],['fly',900,520],
  ['hop',1300,1280],['spit',1650,960],['crawl',2600,640],['hop',2200,1088]];
var SPOREDEF=[[300,1980],[560,1900],[760,1800],[980,1820],[1180,1960],[1320,1240],[1520,940],
  [1660,360],[1450,340],[2100,540],[2260,1050],[2500,1560],[2820,1560],[2960,1400],
  [2700,600],[2450,620],[1120,2100],[1300,2200],[1560,2080],[760,1100],[520,1120],[1980,1660]];
var SHAFTS=[{x0:26*T,x1:37*T,y:6*T,skew:0.14,len:1760},
  {x0:52*T,x1:61*T,y:6*T,skew:0.10,len:1620},
  {x0:92*T,x1:96*T,y:10*T,skew:-1.0,len:900,side:true}];
var TRUNKS=[{x:58*T+16,base:54*T,h:1536,w:260},{x:24*T+16,base:58*T,h:1344,w:196},
  {x:78*T+16,base:40*T,h:660,w:132}];

var G=[];
function buildGrid(){
  G=[];
  for(var y=0;y<HH;y++){ var row=[]; for(var x=0;x<HW;x++) row.push('#'); G.push(row); }
  function set(x,y,c){ if(x>=0&&y>=0&&x<HW&&y<HH) G[y][x]=c; }
  var i,j,o,y,x;
  for(i=0;i<CARVE.length;i++){ o=CARVE[i];
    for(y=o[1];y<o[1]+o[3];y++) for(x=o[0];x<o[0]+o[2];x++) set(x,y,'.'); }
  for(i=0;i<FILLR.length;i++){ o=FILLR[i];
    for(y=o[1];y<o[1]+o[3];y++) for(x=o[0];x<o[0]+o[2];x++) set(x,y,'#'); }
  for(i=0;i<PLAT.length;i++){ o=PLAT[i]; for(j=0;j<o[2];j++) set(o[0]+j,o[1],'='); }
  for(i=0;i<SPIKE.length;i++){ o=SPIKE[i]; for(j=0;j<o[2];j++) set(o[0]+j,o[1],'^'); }
  for(i=0;i<BOUNCE.length;i++){ o=BOUNCE[i]; set(o[0],o[1],'B'); }
  for(i=0;i<UPCOL.length;i++){ o=UPCOL[i]; for(y=o[1];y<=o[2];y++) set(o[0],y,'U'); }
  for(i=0;i<VINED.length;i++){ o=VINED[i]; for(y=o[1];y<=o[2];y++) set(o[0],y,'~'); }
}
function tileAt(x,y){ if(x<0||x>=HW||y>=HH) return '#'; if(y<0) return '.'; return G[y][x]; }
function solidAt(x,y){ return tileAt(x,y)==='#'; }
function solidPx(px,py){ return solidAt(Math.floor(px/T),Math.floor(py/T)); }
function colClear(tx,ty,n){ for(var i=1;i<=n;i++) if(solidAt(tx,ty-i)) return false; return true; }

/* ---------------- контур ---------------- */
var CELLS=[];
function buildCells(){
  CELLS=[];
  var F=[],i,j;
  for(j=0;j<=HH;j++){
    var row=[];
    for(i=0;i<=HW;i++){
      var s=0,n=0;
      for(var dj=-1;dj<=0;dj++) for(var di=-1;di<=0;di++){
        var x=i+di,y=j+dj;
        if(x>=0&&y>=0&&x<HW&&y<HH){ s+=solidAt(x,y)?1:0; n++; }
      }
      var v=n?s/n:0;
      row.push(clamp(v+(fbm(i*0.33+2,j*0.33+5,3)-0.5)*0.20,0.02,0.98));
    }
    F.push(row);
  }
  function tt(u,v){ var d=v-u; return clamp((0.5-u)/(d||1e-6),0.08,0.92); }
  for(j=0;j<HH;j++) for(i=0;i<HW;i++){
    var a=F[j][i],b=F[j][i+1],c=F[j+1][i+1],d=F[j+1][i];
    var idx=(a>0.5?8:0)|(b>0.5?4:0)|(c>0.5?2:0)|(d>0.5?1:0);
    if(idx===0) continue;
    var x0=i*T,y0=j*T;
    var TL=[x0,y0],TR=[x0+T,y0],BR=[x0+T,y0+T],BL=[x0,y0+T];
    if(idx===15){ CELLS.push({x:x0,y:y0,p:[{a:TL,c:null,b:TR,t:[BR,BL]}]}); continue; }
    var tp=[x0+T*tt(a,b),y0], rt=[x0+T,y0+T*tt(b,c)], bt=[x0+T*tt(d,c),y0+T], lf=[x0,y0+T*tt(a,d)];
    var p=[];
    if(idx===1) p.push({a:bt,c:BL,b:lf,t:[BL]});
    else if(idx===2) p.push({a:rt,c:BR,b:bt,t:[BR]});
    else if(idx===4) p.push({a:tp,c:TR,b:rt,t:[TR]});
    else if(idx===8) p.push({a:tp,c:TL,b:lf,t:[TL]});
    else if(idx===3) p.push({a:lf,c:null,b:rt,t:[BR,BL]});
    else if(idx===12) p.push({a:rt,c:null,b:lf,t:[TL,TR]});
    else if(idx===6) p.push({a:tp,c:null,b:bt,t:[BR,TR]});
    else if(idx===9) p.push({a:bt,c:null,b:tp,t:[TL,BL]});
    else if(idx===7) p.push({a:lf,c:TL,b:tp,t:[TR,BR,BL]});
    else if(idx===11) p.push({a:tp,c:TR,b:rt,t:[BR,BL,TL]});
    else if(idx===13) p.push({a:rt,c:BR,b:bt,t:[BL,TL,TR]});
    else if(idx===14) p.push({a:bt,c:BL,b:lf,t:[TL,TR,BR]});
    else if(idx===5){ p.push({a:tp,c:TR,b:rt,t:[TR]}); p.push({a:bt,c:BL,b:lf,t:[BL]}); }
    else { p.push({a:tp,c:TL,b:lf,t:[TL]}); p.push({a:bt,c:BR,b:rt,t:[BR]}); }
    CELLS.push({x:x0,y:y0,p:p});
  }
}
function cellsInChunk(ox,oy){
  var out=[];
  for(var i=0;i<CELLS.length;i++){
    var c=CELLS[i];
    if(c.x>=ox-T&&c.x<=ox+CH&&c.y>=oy-T&&c.y<=oy+CH) out.push(c);
  }
  return out;
}
function fillPath(g,list){
  g.beginPath();
  for(var i=0;i<list.length;i++){
    var ps=list[i].p;
    for(var k=0;k<ps.length;k++){
      var q=ps[k];
      g.moveTo(q.a[0],q.a[1]);
      if(q.c) g.quadraticCurveTo(q.c[0],q.c[1],q.b[0],q.b[1]); else g.lineTo(q.b[0],q.b[1]);
      for(var m=0;m<q.t.length;m++) g.lineTo(q.t[m][0],q.t[m][1]);
      g.closePath();
    }
  }
}
function strokePath(g,list){
  g.beginPath();
  for(var i=0;i<list.length;i++){
    var ps=list[i].p;
    for(var k=0;k<ps.length;k++){
      var q=ps[k];
      if(!q.c&&q.t.length===2&&q.t[0][1]===q.b[1]) continue;
      g.moveTo(q.a[0],q.a[1]);
      if(q.c) g.quadraticCurveTo(q.c[0],q.c[1],q.b[0],q.b[1]); else g.lineTo(q.b[0],q.b[1]);
    }
  }
}

/* ---------------- ветер ---------------- */
var wind={t:0,g:0,gt:0,timer:90,dir:1,base:0.30};
function windUpdate(){
  wind.t+=1/60;
  if(--wind.timer<=0){
    wind.gt=0.9+Math.random()*1.7;
    wind.timer=240+Math.random()*420;
    if(Math.random()<0.22) wind.dir*=-1;
    if(A.ready&&A.on) A.wg.gain.setTargetAtTime(0.02+wind.gt*0.035,A.ctx.currentTime,0.8);
  }
  wind.g+=(wind.gt-wind.g)*0.022;
  wind.gt*=0.994;
}
function windAt(x,y){
  var t=wind.t;
  return wind.dir*(wind.base+wind.g*(0.6+0.4*Math.sin(t*1.3+x*0.0035)))
    +Math.sin(t*0.9+x*0.006+y*0.0022)*0.22+Math.sin(t*2.3+x*0.013)*0.10;
}

/* ---------------- земля и статичный декор ---------------- */
var EARTH=null,FAR=null,MID=null,FORE=null,LIGHTC=null,TRUNKIMG=null,PROPS=[];
function bakeEarth(){
  var N=192,o=mk(N,N),g=o.g,img=g.createImageData(N,N),d=img.data;
  for(var y=0;y<N;y++) for(var x=0;x<N;x++){
    var strata=0.5+0.5*Math.sin(y*0.09+fbm(x/40,y/40,2)*3);
    var t=clamp(fbm(x/20,y/20,4)*0.66+fbm(x/4.5+11,y/4.5+5,2)*0.2+strata*0.14,0,1);
    var r,gg,b;
    if(t<0.5){ var u=t/0.5; r=lerp(46,120,u); gg=lerp(37,96,u); b=lerp(26,66,u); }
    else { var u2=(t-0.5)/0.5; r=lerp(120,164,u2); gg=lerp(96,136,u2); b=lerp(66,94,u2); }
    var i=(y*N+x)*4; d[i]=r; d[i+1]=gg; d[i+2]=b; d[i+3]=255;
  }
  g.putImageData(img,0,0);
  g.strokeStyle=rgba(PAL.fiber,0.32); g.lineWidth=2.2; g.lineCap='round';
  for(var k=0;k<26;k++){
    var yy=hf(k,3)*N,xx=hf(k,9)*N;
    g.beginPath(); g.moveTo(xx,yy);
    g.bezierCurveTo(xx+22,yy+9,xx+40,yy-10,xx+66,yy+5); g.stroke();
    g.lineWidth=1.1;
    g.beginPath(); g.moveTo(xx+30,yy+2); g.quadraticCurveTo(xx+36,yy+12,xx+30,yy+20); g.stroke();
    g.lineWidth=2.2;
  }
  g.strokeStyle=rgba(PAL.cream,0.16); g.lineWidth=0.9;
  for(var k2=0;k2<44;k2++){
    var x2=hf(k2,21)*N,y2=hf(k2,33)*N;
    g.beginPath(); g.moveTo(x2,y2); g.quadraticCurveTo(x2+7,y2+4,x2+13,y2+11); g.stroke();
  }
  for(var k3=0;k3<46;k3++){
    var x3=hf(k3,51)*N,y3=hf(k3,61)*N,r3=1.4+hf(k3,71)*3.4;
    var q=g.createRadialGradient(x3-r3*0.3,y3-r3*0.4,0.4,x3,y3,r3);
    q.addColorStop(0,mix(PAL.earth3,'#ffffff',0.22)); q.addColorStop(1,PAL.earth2);
    g.fillStyle=q; ell(g,x3,y3,r3,r3*0.74); g.fill();
    g.strokeStyle=rgba(PAL.humus,0.55); g.lineWidth=1; ell(g,x3,y3,r3,r3*0.74); g.stroke();
  }
  EARTH=o.c;
}
function blobR(a,s){ return 1+0.13*Math.sin(3*a+s)+0.07*Math.sin(5*a+s*1.7)+0.04*Math.sin(8*a+s*0.6); }
function blobPath(g,cx,cy,rx,ry,s){
  g.beginPath();
  for(var i=0;i<=30;i++){
    var a=i/30*PI2,k=blobR(a,s);
    var x=cx+Math.cos(a)*rx*k,y=cy+Math.sin(a)*ry*k;
    if(i===0) g.moveTo(x,y); else g.lineTo(x,y);
  }
  g.closePath();
}
function mossClump(g,x,y,s,seed){
  g.fillStyle=PAL.moss; ell(g,x,y,s,s*0.55); g.fill();
  g.fillStyle=PAL.moss2; ell(g,x-s*0.2,y-s*0.18,s*0.7,s*0.4); g.fill();
  g.fillStyle=rgba(PAL.moss3,0.85);
  for(var i=0;i<4;i++){ var a=-Math.PI+i/3*Math.PI;
    ell(g,x+Math.cos(a)*s*0.6,y+Math.sin(a)*s*0.3,s*0.22,s*0.16); g.fill(); }
}
function paintProp(g,f){
  var i,q;
  if(f.k==='boulder'){
    g.fillStyle='rgba(0,0,0,.30)'; blobPath(g,f.cx,f.cy+8,f.rx+8,f.ry+7,f.s); g.fill();
    blobPath(g,f.cx,f.cy,f.rx+5,f.ry+5,f.s);
    q=g.createLinearGradient(f.cx-f.rx,f.cy-f.ry,f.cx+f.rx*0.4,f.cy+f.ry);
    q.addColorStop(0,mix(PAL.earth3,'#ffffff',0.2)); q.addColorStop(0.5,PAL.earth1); q.addColorStop(1,PAL.earth2);
    g.fillStyle=q; g.fill();
    g.strokeStyle=PAL.ink; g.lineWidth=3.2; g.lineJoin='round'; g.stroke();
    g.save(); blobPath(g,f.cx,f.cy,f.rx+5,f.ry+5,f.s); g.clip();
    g.strokeStyle=rgba(PAL.humus,0.45); g.lineWidth=2.2;
    for(i=0;i<4;i++){ var yy=f.cy+(hf(f.id,i)-0.6)*f.ry;
      g.beginPath(); g.moveTo(f.cx-f.rx,yy);
      g.bezierCurveTo(f.cx-f.rx*0.2,yy-8,f.cx+f.rx*0.3,yy+6,f.cx+f.rx,yy-4); g.stroke(); }
    g.fillStyle=rgba(PAL.moss,0.85);
    g.beginPath(); g.moveTo(f.cx-f.rx-4,f.cy-f.ry*0.3);
    for(var x=-f.rx;x<=f.rx;x+=7) g.lineTo(f.cx+x,f.cy-f.ry*0.66+Math.sin(x*0.07+f.s)*5);
    g.lineTo(f.cx+f.rx+4,f.cy-f.ry*0.05); g.lineTo(f.cx-f.rx-4,f.cy-f.ry*0.05); g.closePath(); g.fill();
    for(i=0;i<4;i++) mossClump(g,f.cx-f.rx*0.6+i*f.rx*0.4,f.cy-f.ry*0.6,6+(i%3),f.id+i);
    g.fillStyle=rgba(PAL.lichen,0.32);
    for(i=0;i<3;i++){ ell(g,f.cx-f.rx*0.3+i*f.rx*0.35,f.cy+f.ry*0.2,7,4.5); g.fill(); }
    g.restore();
  }else if(f.k==='log'){
    var dx=Math.cos(f.a)*f.L/2,dy=Math.sin(f.a)*f.L/2;
    var x1=f.cx-dx,y1=f.cy-dy,x2=f.cx+dx,y2=f.cy+dy,r=f.r+5;
    g.lineCap='round';
    g.strokeStyle='rgba(0,0,0,.30)'; g.lineWidth=r*2;
    g.beginPath(); g.moveTo(x1,y1+8); g.lineTo(x2,y2+8); g.stroke();
    g.strokeStyle=PAL.ink; g.lineWidth=r*2+5;
    g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.stroke();
    q=g.createLinearGradient(x1,y1-r,x2,y2+r);
    q.addColorStop(0,PAL.bark3); q.addColorStop(0.5,PAL.bark2); q.addColorStop(1,PAL.bark);
    g.strokeStyle=q; g.lineWidth=r*2;
    g.beginPath(); g.moveTo(x1,y1); g.lineTo(x2,y2); g.stroke();
    g.strokeStyle='rgba(0,0,0,.22)'; g.lineWidth=2;
    for(i=-2;i<=2;i++){
      var ox=-Math.sin(f.a)*i*r*0.36,oy=Math.cos(f.a)*i*r*0.36;
      g.beginPath(); g.moveTo(x1+ox,y1+oy); g.lineTo(x2+ox,y2+oy); g.stroke();
    }
    g.fillStyle=PAL.cream3; ell(g,x2,y2,r*0.92,r*0.92); g.fill();
    g.strokeStyle=PAL.ink; g.lineWidth=2.4; ell(g,x2,y2,r*0.92,r*0.92); g.stroke();
    g.strokeStyle='rgba(90,70,50,.55)'; g.lineWidth=1.8;
    for(i=1;i<=4;i++){ ell(g,x2,y2,r*0.92*i/5,r*0.92*i/5); g.stroke(); }
    for(i=0;i<5;i++){ var t=(i+0.5)/5;
      mossClump(g,lerp(x1,x2,t),lerp(y1,y2,t)-r*0.82,6+(i%3),f.id*3+i); }
  }else if(f.k==='shroom'){
    for(i=0;i<f.n;i++){
      var cx=f.cx+f.off[i*2],base=f.base+f.off[i*2+1]*0.2;
      var stem=f.h*(0.6+hf(f.id,i)*0.5),rx=f.rx*(0.6+hf(f.id,i+7)*0.6),ry=rx*0.34;
      var capY=base-stem;
      g.fillStyle='rgba(0,0,0,.24)'; ell(g,cx,base+2,rx*0.5,4); g.fill();
      q=g.createLinearGradient(cx-rx*0.3,0,cx+rx*0.3,0);
      q.addColorStop(0,PAL.cream3); q.addColorStop(0.4,PAL.cream); q.addColorStop(1,PAL.cream3);
      g.fillStyle=q;
      g.beginPath(); g.moveTo(cx-rx*0.22,base);
      g.quadraticCurveTo(cx-rx*0.3,(base+capY)/2,cx-rx*0.16,capY+ry*0.4);
      g.lineTo(cx+rx*0.16,capY+ry*0.4);
      g.quadraticCurveTo(cx+rx*0.3,(base+capY)/2,cx+rx*0.22,base);
      g.closePath(); g.fill();
      g.strokeStyle=PAL.ink; g.lineWidth=2.4; g.stroke();
      q=g.createRadialGradient(cx-rx*0.35,capY-ry*0.5,2,cx,capY,rx);
      q.addColorStop(0,PAL.cream); q.addColorStop(0.6,PAL.cream2); q.addColorStop(1,'#d3bd95');
      g.fillStyle=q;
      g.beginPath(); g.moveTo(cx-rx,capY+ry*0.3);
      g.bezierCurveTo(cx-rx,capY-ry*1.35,cx+rx,capY-ry*1.35,cx+rx,capY+ry*0.3);
      g.quadraticCurveTo(cx,capY+ry*0.95,cx-rx,capY+ry*0.3); g.closePath(); g.fill();
      g.strokeStyle=PAL.ink; g.lineWidth=2.8; g.stroke();
      g.fillStyle=f.glow?PAL.spore:PAL.amber;
      for(var s=0;s<4;s++){
        ell(g,cx+(hf(f.id*3+s,i)-0.5)*rx*1.3,capY-ry*0.7+hf(f.id+s,i+3)*ry*0.8,rx*0.1,ry*0.2); g.fill();
      }
      g.fillStyle='rgba(255,255,255,.4)'; ell(g,cx-rx*0.38,capY-ry*0.7,rx*0.3,ry*0.2); g.fill();
      mossClump(g,cx-rx*0.3,base-2,5,f.id+i);
    }
  }else if(f.k==='stalag'){
    g.fillStyle='rgba(0,0,0,.26)'; ell(g,f.cx,f.base+2,f.rx*1.1,5); g.fill();
    g.beginPath(); g.moveTo(f.cx-f.rx-4,f.base);
    g.bezierCurveTo(f.cx-f.rx*0.5,f.base-f.h*0.4,f.cx-f.rx*0.3,f.base-f.h*0.75,f.cx-2,f.base-f.h-6);
    g.bezierCurveTo(f.cx+f.rx*0.3,f.base-f.h*0.75,f.cx+f.rx*0.5,f.base-f.h*0.4,f.cx+f.rx+4,f.base);
    g.closePath();
    q=g.createLinearGradient(f.cx-f.rx,0,f.cx+f.rx,0);
    q.addColorStop(0,PAL.bark); q.addColorStop(0.36,PAL.bark3); q.addColorStop(1,PAL.bark2);
    g.fillStyle=q; g.fill();
    g.strokeStyle=PAL.ink; g.lineWidth=3; g.stroke();
    mossClump(g,f.cx-f.rx*0.5,f.base-4,6,f.id);
    g.strokeStyle=PAL.moss2; g.lineWidth=2.2;
    g.beginPath(); g.moveTo(f.cx-2,f.base-f.h-4);
    g.quadraticCurveTo(f.cx+4,f.base-f.h-14,f.cx,f.base-f.h-20); g.stroke();
    g.fillStyle=PAL.spore; ell(g,f.cx,f.base-f.h-20,3.2,4); g.fill();
  }else if(f.k==='arch'){
    g.lineCap='round';
    var legs=[[f.x1,f.base,f.x1+f.w*0.12,f.top+f.h*0.35],[f.x2,f.base,f.x2-f.w*0.12,f.top+f.h*0.35]];
    g.strokeStyle='rgba(0,0,0,.26)'; g.lineWidth=f.th+8;
    for(i=0;i<2;i++){ var L=legs[i];
      g.beginPath(); g.moveTo(L[0]+4,L[1]+6);
      g.quadraticCurveTo(L[2]+4,(L[1]+L[3])/2+6,L[2]+4,L[3]+6); g.stroke(); }
    g.strokeStyle=PAL.ink; g.lineWidth=f.th+8;
    for(i=0;i<2;i++){ var L2=legs[i];
      g.beginPath(); g.moveTo(L2[0],L2[1]); g.quadraticCurveTo(L2[2],(L2[1]+L2[3])/2,L2[2],L2[3]); g.stroke(); }
    g.beginPath(); g.moveTo(f.x1+f.w*0.12,f.top+f.h*0.35);
    g.quadraticCurveTo(f.cx,f.top-f.h*0.28,f.x2-f.w*0.12,f.top+f.h*0.35); g.stroke();
    q=g.createLinearGradient(f.x1,0,f.x2,0);
    q.addColorStop(0,PAL.bark); q.addColorStop(0.4,PAL.bark3); q.addColorStop(1,PAL.bark2);
    g.strokeStyle=q; g.lineWidth=f.th;
    for(i=0;i<2;i++){ var L3=legs[i];
      g.beginPath(); g.moveTo(L3[0],L3[1]); g.quadraticCurveTo(L3[2],(L3[1]+L3[3])/2,L3[2],L3[3]); g.stroke(); }
    g.beginPath(); g.moveTo(f.x1+f.w*0.12,f.top+f.h*0.35);
    g.quadraticCurveTo(f.cx,f.top-f.h*0.28,f.x2-f.w*0.12,f.top+f.h*0.35); g.stroke();
    for(i=0;i<8;i++){
      var t=i/7,x=lerp(f.x1+f.w*0.12,f.x2-f.w*0.12,t);
      var y=f.top+f.h*0.35-Math.sin(t*Math.PI)*f.h*0.5;
      mossClump(g,x,y-f.th*0.45,5+(i%3),f.id+i);
    }
  }
}
function buildProps(){
  PROPS=[];
  var id=1;
  for(var ty=2;ty<HH-1;ty++) for(var tx=2;tx<HW-2;tx++){
    if(!solidAt(tx,ty)||tileAt(tx,ty-1)!=='.') continue;
    var h=hash2(tx*13,ty*7);
    if(h%9!==0) continue;
    var bx=tx*T+16,by=ty*T+4,r=h%100/100;
    if(r<0.26&&colClear(tx,ty,4)){
      var rx=26+hf(tx,ty)*44,ry=rx*(0.5+hf(tx,ty+2)*0.26);
      PROPS.push({id:id++,k:'boulder',cx:bx,cy:by-ry*0.62,rx:rx,ry:Math.min(56,ry),s:hf(tx,ty+4)*9,
        x0:bx-rx-14,y0:by-ry*1.7,x1:bx+rx+14,y1:by+12});
    }else if(r<0.46&&colClear(tx,ty,3)&&tx<HW-8){
      var L=110+hf(tx,ty+5)*130,a=(hf(tx,ty+6)-0.5)*0.34,rr2=17+hf(tx,ty+7)*10;
      PROPS.push({id:id++,k:'log',cx:bx+L*0.3,cy:by-rr2*0.85,L:L,a:a,r:rr2,
        x0:bx-L,y0:by-rr2*3,x1:bx+L*1.4,y1:by+14});
    }else if(r<0.70&&colClear(tx,ty,6)){
      var n=2+(h%3),off=[];
      for(var i=0;i<n;i++){ off.push((hf(tx+i,ty)-0.5)*70,(hf(tx,ty+i)-0.5)*8); }
      var rx2=26+hf(tx,ty+9)*30,hh=44+hf(tx,ty+10)*70;
      PROPS.push({id:id++,k:'shroom',cx:bx,base:by,n:n,off:off,rx:rx2,h:hh,glow:hf(tx,ty+11)<0.4,
        x0:bx-90,y0:by-hh*1.9,y1:by+12,x1:bx+90});
    }else if(r<0.84&&colClear(tx,ty,5)){
      var rx3=18+hf(tx,ty+12)*16,hh2=54+hf(tx,ty+13)*80;
      PROPS.push({id:id++,k:'stalag',cx:bx,base:by+4,rx:rx3,h:hh2,
        x0:bx-rx3-12,y0:by-hh2-30,x1:bx+rx3+12,y1:by+12});
    }else if(colClear(tx,ty,7)&&tx<HW-9&&hf(tx,ty+14)<0.5){
      var w=150+hf(tx,ty+15)*110,hh3=130+hf(tx,ty+16)*70,th=22+hf(tx,ty+17)*12;
      PROPS.push({id:id++,k:'arch',x1:bx-w/2,x2:bx+w/2,cx:bx,base:by,top:by-hh3,w:w,h:hh3,th:th,
        x0:bx-w/2-30,y0:by-hh3-40,x1:bx+w/2+30,y1:by+14});
    }
  }
}
function propsInChunk(ox,oy){
  var out=[];
  for(var i=0;i<PROPS.length;i++){
    var p=PROPS[i];
    if(p.x1>ox-20&&p.x0<ox+CH+20&&p.y1>oy-20&&p.y0<oy+CH+20) out.push(p);
  }
  return out;
}

/* ---------------- дальние слои ---------------- */
function bgTrunk(g,x,base,w,h,col,leafCol,detail){
  var q=g.createLinearGradient(x-w,0,x+w,0);
  q.addColorStop(0,col); q.addColorStop(0.42,mix(col,'#ffffff',0.18)); q.addColorStop(1,col);
  g.fillStyle=q;
  g.beginPath(); g.moveTo(x-w*0.8,base);
  g.bezierCurveTo(x-w*0.44,base-h*0.35,x-w*0.52,base-h*0.75,x-w*0.3,base-h);
  g.lineTo(x+w*0.3,base-h);
  g.bezierCurveTo(x+w*0.52,base-h*0.75,x+w*0.44,base-h*0.35,x+w*0.8,base);
  g.closePath(); g.fill();
  if(detail){
    g.strokeStyle='rgba(0,0,0,.18)'; g.lineWidth=2;
    for(var i=0;i<4;i++){ var ox=x-w*0.3+i*w*0.2;
      g.beginPath(); g.moveTo(ox,base);
      g.bezierCurveTo(ox+5,base-h*0.4,ox-5,base-h*0.7,ox+2,base-h); g.stroke(); }
  }
  g.lineCap='round';
  for(var b=0;b<5;b++){
    var y=base-h*(0.36+b*0.14),dir=b%2?1:-1,len=w*(1.7+b*0.35);
    g.strokeStyle=col; g.lineWidth=Math.max(3,w*0.2);
    g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+dir*len*0.6,y-12,x+dir*len,y-24); g.stroke();
    if(leafCol){ g.fillStyle=leafCol;
      for(var k=0;k<4;k++){ ell(g,x+dir*len*(0.5+k*0.16),y-18-k*5,w*(0.74-k*0.09),w*(0.44-k*0.05)); g.fill(); } }
  }
  if(leafCol){ g.fillStyle=leafCol;
    for(var k2=0;k2<7;k2++)
      { ell(g,x+(k2-3)*w*0.62,base-h-10-Math.abs(k2-3)*6,w*(1.5-Math.abs(k2-3)*0.14),w*(0.85-Math.abs(k2-3)*0.07)); g.fill(); } }
}
function curtain(g,x,y,w,h,col,a){
  g.globalAlpha=a; g.strokeStyle=col; g.lineCap='round';
  for(var i=0;i<10;i++){
    var px=x+(i/9-0.5)*w,l=h*(0.4+hf(i,x|0)*0.6);
    g.lineWidth=3+hf(i,7)*5;
    g.beginPath(); g.moveTo(px,y);
    g.quadraticCurveTo(px+(hf(i,3)-0.5)*30,y+l*0.6,px+(hf(i,5)-0.5)*22,y+l); g.stroke();
    g.fillStyle=col; ell(g,px+(hf(i,5)-0.5)*22,y+l,4,6); g.fill();
  }
  g.globalAlpha=1;
}
function canopy(g,x,y,w,h,col,a){
  g.globalAlpha=a; g.fillStyle=col;
  for(var i=0;i<11;i++){ var t=i/10;
    ell(g,x+(t-0.5)*w,y+Math.sin(t*Math.PI)*h*0.35,w*(0.18-Math.abs(t-0.5)*0.1),h*(0.5-Math.abs(t-0.5)*0.3)); g.fill(); }
  g.globalAlpha=1;
}
function bakeFar(){
  var q=0.3,o=mk(W*q,H*q),g=o.g; g.scale(q,q);
  for(var i=0;i<18;i++) bgTrunk(g,60+i*172+hf(i,2)*50,H*0.99,22+hf(i,6)*12,760+hf(i,4)*700,'#9dbfa8','#b9d6b4',false);
  for(var k=0;k<13;k++) canopy(g,90+k*240,110+hf(k,8)*180,440,200,'#a8c9ae',0.68);
  for(var c=0;c<5;c++) curtain(g,240+c*640,-20,300,520+hf(c,3)*260,'#9dbfa8',0.5);
  g.fillStyle='rgba(214,232,214,.36)'; g.fillRect(0,0,W,H);
  FAR=o.c;
}
function bakeMid(){
  var q=0.34,o=mk(W*q,H*q),g=o.g; g.scale(q,q);
  for(var i=0;i<12;i++) bgTrunk(g,120+i*265+hf(i,12)*60,H+40,44+hf(i,16)*20,1000+hf(i,14)*760,'#5c8a63','#7fae72',true);
  g.lineCap='round';
  function arch(x1,x2,top,base,th,col){
    g.strokeStyle=col; g.lineWidth=th;
    g.beginPath(); g.moveTo(x1,base);
    g.quadraticCurveTo(x1+th*0.4,top+70,(x1+x2)/2,top);
    g.quadraticCurveTo(x2-th*0.4,top+70,x2,base); g.stroke();
    g.strokeStyle='rgba(0,0,0,.18)'; g.lineWidth=3;
    for(var k=1;k<9;k++){ var t=k/9,x=lerp(x1,x2,t),y=top+Math.sin(t*Math.PI)*-22+50;
      g.beginPath(); g.moveTo(x,y-th*0.3); g.lineTo(x,y+th*0.3); g.stroke(); }
  }
  arch(560,1220,340,1900,40,'#4e7a56');
  arch(1420,2080,520,1960,34,'#4e7a56');
  arch(2260,2900,700,1980,30,'#4e7a56');
  for(var c=0;c<7;c++) curtain(g,300+c*440,-20,280,660+hf(c,20)*420,'#456f4d',0.82);
  for(var k2=0;k2<10;k2++) canopy(g,180+k2*320,60+hf(k2,22)*120,500,220,'#568b5c',0.78);
  MID=o.c;
}
function bakeFore(){
  var q=0.3,o=mk(W*q,H*q),g=o.g; g.scale(q,q); g.lineCap='round';
  for(var s=0;s<3;s++){
    g.globalAlpha=0.16; g.strokeStyle='#101f18'; g.lineWidth=64*(1+s*0.07);
    g.beginPath(); g.moveTo(-40,-40); g.bezierCurveTo(360,200,220,700,520,1100); g.stroke();
    g.beginPath(); g.moveTo(W+40,-20); g.bezierCurveTo(W-380,260,W-200,760,W-520,1240); g.stroke();
    g.beginPath(); g.moveTo(900,H+80); g.bezierCurveTo(1100,H-320,1600,H-200,1820,H+100); g.stroke();
    g.beginPath(); g.moveTo(2200,H+80); g.bezierCurveTo(2400,H-280,2760,H-160,2980,H+90); g.stroke();
  }
  g.globalAlpha=1;
  for(var i=0;i<34;i++){
    var x=hf(i,44)*W,y=(i%2?H-50:40)+hf(i,46)*90*(i%2?-1:1);
    g.fillStyle='rgba(16,31,24,.5)';
    g.save(); g.translate(x,y); g.rotate((hf(i,48)-0.5)*1.5);
    ell(g,0,0,80+hf(i,50)*60,28+hf(i,52)*16); g.fill();
    g.strokeStyle='rgba(16,31,24,.4)'; g.lineWidth=3;
    g.beginPath(); g.moveTo(-70,0); g.lineTo(70,0); g.stroke();
    g.restore();
  }
  FORE=o.c;
}
function bakeTrunks(){
  var maxH=1600,maxW=300,q=0.55;
  var o=mk(maxW*q,maxH*q),g=o.g; g.scale(q,q);
  var cx=maxW/2,base=maxH-10,top=30;
  function wide(t){ return (92*(1-0.36*t))+(t<0.12?110*Math.pow(1-t/0.12,1.7):0); }
  function path(){
    g.beginPath();
    var st=26,i,y,ww;
    for(i=0;i<=st;i++){ y=base-(base-top)*i/st; ww=wide(i/st);
      var x=cx-ww+Math.sin(i*0.5)*5; if(i===0) g.moveTo(x,y); else g.lineTo(x,y); }
    for(i=st;i>=0;i--){ y=base-(base-top)*i/st; ww=wide(i/st); g.lineTo(cx+ww+Math.sin(i*0.5)*5,y); }
    g.closePath();
  }
  path();
  var lg=g.createLinearGradient(cx-140,0,cx+140,0);
  lg.addColorStop(0,'#3f3020'); lg.addColorStop(0.3,'#a48a68'); lg.addColorStop(0.62,PAL.bark2); lg.addColorStop(1,'#40301f');
  g.fillStyle=lg; g.fill();
  g.strokeStyle=PAL.ink; g.lineWidth=4.5; g.lineJoin='round'; g.stroke();
  g.save(); path(); g.clip();
  for(var i=0;i<16;i++){
    var ox=cx-96+i*13;
    g.strokeStyle=i%3?'rgba(0,0,0,.24)':'rgba(200,170,130,.20)'; g.lineWidth=i%3?3:1.6;
    g.beginPath(); g.moveTo(ox,base);
    g.bezierCurveTo(ox+11,base-520,ox-11,base-1020,ox+5,top); g.stroke();
  }
  g.fillStyle=rgba(PAL.moss,0.45);
  g.beginPath(); g.moveTo(cx-160,base); g.lineTo(cx-52,base); g.lineTo(cx-48,top); g.lineTo(cx-160,top); g.closePath(); g.fill();
  for(var k=0;k<30;k++){
    var y2=base-30-k*52,x2=cx-70+hf(k,9)*30;
    mossClump(g,x2,y2,9+hf(k,3)*6,k);
    if(k%3===0){ g.fillStyle=rgba(PAL.lichen,0.34); ell(g,cx+52+hf(k,13)*24,y2-18,12,8); g.fill(); }
  }
  for(var f=0;f<7;f++){
    var fy=base-180-f*190,dir=f%2?1:-1;
    g.save(); g.translate(cx+dir*70,fy); g.scale(dir,1);
    for(var s=0;s<3;s++){
      var ss=20-s*4,sy=s*13;
      var sq=g.createLinearGradient(0,sy-4,0,sy+ss*0.4);
      sq.addColorStop(0,PAL.cream); sq.addColorStop(0.6,PAL.cream2); sq.addColorStop(1,PAL.bark2);
      g.fillStyle=sq;
      g.beginPath(); g.moveTo(0,sy); g.quadraticCurveTo(ss*0.6,sy-7,ss,sy+2);
      g.quadraticCurveTo(ss*0.6,sy+ss*0.36,0,sy+ss*0.26); g.closePath(); g.fill();
      g.strokeStyle=PAL.ink; g.lineWidth=2; g.stroke();
    }
    g.restore();
  }
  var ky=base-660;
  g.fillStyle='rgba(16,11,8,.88)'; ell(g,cx+26,ky,23,33); g.fill();
  g.strokeStyle=PAL.bark; g.lineWidth=6; ell(g,cx+26,ky,29,40); g.stroke();
  g.strokeStyle=rgba(PAL.bark3,0.5); g.lineWidth=2; ell(g,cx+26,ky,15,22); g.stroke();
  var sq2=g.createLinearGradient(0,top,0,base);
  sq2.addColorStop(0,'rgba(255,244,206,.24)'); sq2.addColorStop(0.45,'rgba(255,244,206,0)'); sq2.addColorStop(1,'rgba(8,16,12,.36)');
  g.fillStyle=sq2; g.fillRect(0,0,maxW,maxH);
  g.restore();
  g.lineCap='round';
  for(var r=0;r<6;r++){
    var dir2=r%2?1:-1,yr=base-6-r*11,L=170+r*34;
    g.strokeStyle=PAL.bark2; g.lineWidth=24-r*2;
    g.beginPath(); g.moveTo(cx+dir2*46,yr); g.quadraticCurveTo(cx+dir2*L*0.7,yr+10,cx+dir2*L,yr+26); g.stroke();
    g.strokeStyle='rgba(22,36,29,.4)'; g.lineWidth=2;
    g.beginPath(); g.moveTo(cx+dir2*46,yr-9); g.quadraticCurveTo(cx+dir2*L*0.7,yr+1,cx+dir2*L,yr+17); g.stroke();
  }
  for(var b=0;b<6;b++){
    var d3=b%2?1:-1,yb=top+26+b*52,L2=200+b*40;
    g.strokeStyle=PAL.bark2; g.lineWidth=16-b;
    g.beginPath(); g.moveTo(cx,yb); g.quadraticCurveTo(cx+d3*L2*0.55,yb-30,cx+d3*L2,yb-70); g.stroke();
    for(var k2=0;k2<5;k2++){
      g.fillStyle=k2%2?PAL.moss2:PAL.moss;
      ell(g,cx+d3*L2*(0.42+k2*0.15),yb-48-k2*10,58-k2*8,32-k2*4); g.fill();
      g.fillStyle=rgba(PAL.leaf,0.5);
      ell(g,cx+d3*L2*(0.5+k2*0.15),yb-58-k2*10,28-k2*3,16-k2*2); g.fill();
    }
  }
  TRUNKIMG={c:o.c,w:maxW,h:maxH};
}
function bakeLight(){
  var L=new Float32Array(HW*HH),p,x,y;
  function at(x,y){ return L[y*HW+x]; }
  for(p=0;p<22;p++) for(y=0;y<HH;y++) for(x=0;x<HW;x++){
    if(solidAt(x,y)) continue;
    var m=(y===0)?1:at(x,y-1)*0.996;
    if(x>0&&!solidAt(x-1,y)) m=Math.max(m,at(x-1,y)*0.945);
    if(x<HW-1&&!solidAt(x+1,y)) m=Math.max(m,at(x+1,y)*0.945);
    if(y<HH-1&&!solidAt(x,y+1)) m=Math.max(m,at(x,y+1)*0.88);
    L[y*HW+x]=Math.max(0.38,m);
  }
  for(y=0;y<HH;y++) for(x=0;x<HW;x++){
    if(!solidAt(x,y)) continue;
    var m2=0.34;
    if(y>0&&!solidAt(x,y-1)) m2=Math.max(m2,at(x,y-1)*0.94);
    if(y<HH-1&&!solidAt(x,y+1)) m2=Math.max(m2,at(x,y+1)*0.8);
    if(x>0&&!solidAt(x-1,y)) m2=Math.max(m2,at(x-1,y)*0.88);
    if(x<HW-1&&!solidAt(x+1,y)) m2=Math.max(m2,at(x+1,y)*0.88);
    L[y*HW+x]=m2;
  }
  var small=mk(HW,HH),sg=small.g,img=sg.createImageData(HW,HH),d=img.data;
  for(var i=0;i<HW*HH;i++){
    var l=clamp(L[i],0,1);
    d[i*4]=Math.round(255*(l*0.90+0.03));
    d[i*4+1]=Math.round(255*(l*0.98+0.02));
    d[i*4+2]=Math.round(255*(l*0.93+0.06));
    d[i*4+3]=255;
  }
  sg.putImageData(img,0,0);
  var o=mk(HW*4,HH*4),g=o.g;
  g.drawImage(small.c,0,0,HW*4,HH*4);
  LIGHTC=o.c;
}

/* ---------------- чанки ---------------- */
var CHUNK=new Array(CN), CUSE=new Array(CN), frameNo=0, bakedN=0;
for(var ci0=0;ci0<CN;ci0++){ CHUNK[ci0]=null; CUSE[ci0]=0; }
function grassTuft(g,x,y,seed){
  var n=3+(hash2(seed,3)%3);
  g.lineCap='round';
  for(var i=0;i<n;i++){
    var lean=(hf(seed,i)-0.5)*9,hh=7+hf(seed,i+9)*14;
    g.strokeStyle=i%2?PAL.moss2:PAL.moss3; g.lineWidth=2.2;
    g.beginPath(); g.moveTo(x+(i-1)*3,y+3);
    g.quadraticCurveTo(x+(i-1)*3+lean*0.5,y+3-hh*0.6,x+(i-1)*3+lean,y+3-hh); g.stroke();
  }
}
function rootFinger(g,x,y,len,w,seed){
  var bend=(hf(seed,5)-0.5)*len*0.5;
  g.strokeStyle=PAL.bark2; g.lineWidth=w; g.lineCap='round';
  g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+bend*0.6,y+len*0.6,x+bend,y+len); g.stroke();
  g.strokeStyle=rgba(PAL.fiber,0.5); g.lineWidth=Math.max(1,w*0.4);
  g.beginPath(); g.moveTo(x+bend*0.5,y+len*0.55);
  g.quadraticCurveTo(x+bend*0.5+w,y+len*0.8,x+bend*0.5+w*1.3,y+len*0.92); g.stroke();
  g.fillStyle=rgba(PAL.moss3,0.8); ell(g,x+bend,y+len,w*0.6,w*0.9); g.fill();
}
function shelfFungus(g,x,y,dir,s){
  g.save(); g.translate(x,y); g.scale(dir,1);
  for(var i=0;i<3;i++){
    var ss=s*(1-i*0.22),sy=i*s*0.42;
    var q=g.createLinearGradient(0,sy-4,0,sy+ss*0.4);
    q.addColorStop(0,PAL.cream); q.addColorStop(0.55,PAL.cream2); q.addColorStop(1,PAL.bark2);
    g.fillStyle=q;
    g.beginPath(); g.moveTo(0,sy); g.quadraticCurveTo(ss*0.6,sy-7,ss,sy+2);
    g.quadraticCurveTo(ss*0.6,sy+ss*0.36,0,sy+ss*0.26); g.closePath(); g.fill();
    g.strokeStyle=PAL.ink; g.lineWidth=2; g.stroke();
    g.strokeStyle=rgba(PAL.bark,0.35); g.lineWidth=1;
    g.beginPath(); g.moveTo(2,sy+2); g.quadraticCurveTo(ss*0.5,sy-2,ss*0.9,sy+3); g.stroke();
  }
  g.fillStyle=rgba(PAL.moss3,0.75); ell(g,s*0.25,-2,4,2.4); g.fill();
  g.restore();
}
function decorCells(g,list){
  for(var i=0;i<list.length;i++){
    var ps=list[i].p;
    for(var k=0;k<ps.length;k++){
      var q=ps[k];
      if(q.t.length===2&&!q.c) continue;
      var mx=(q.a[0]+q.b[0])/2,my=(q.a[1]+q.b[1])/2;
      if(q.c){ mx=mx*0.6+q.c[0]*0.4; my=my*0.6+q.c[1]*0.4; }
      var seed=(Math.round(mx)*3+Math.round(my)*7)|0;
      var upAir=!solidPx(mx,my-8),dnSol=solidPx(mx,my+8);
      if(upAir&&dnSol){
        g.fillStyle=rgba(PAL.moss,0.9); g.fillRect(mx-6,my-2,12,5);
        g.fillStyle=rgba(PAL.moss2,0.7); g.fillRect(mx-6,my-3,12,2.4);
        g.fillStyle=rgba(PAL.cream,0.2); g.fillRect(mx-6,my-4,12,1.4);
        if(hash2(seed,11)%2===0) grassTuft(g,mx,my-3,seed);
        if(hash2(seed,17)%23===0){
          g.fillStyle=PAL.cream2; g.fillRect(mx-1.4,my-12,3,11);
          var mq=g.createRadialGradient(mx-2,my-14,0.5,mx,my-12,7);
          mq.addColorStop(0,PAL.cream); mq.addColorStop(1,PAL.amber);
          g.fillStyle=mq; ell(g,mx,my-12,6,4); g.fill();
          g.strokeStyle=PAL.ink; g.lineWidth=1.2; ell(g,mx,my-12,6,4); g.stroke();
        }
      }else if(!upAir&&!dnSol){
        if(hash2(seed,23)%3===0) rootFinger(g,mx,my+1,12+hf(seed,29)*34,3,seed);
        if(hash2(seed,31)%19===0){ g.fillStyle=rgba(PAL.spore,0.5); ell(g,mx,my+9,3,4); g.fill(); }
      }else{
        var lSol=solidPx(mx-8,my),rAir=!solidPx(mx+8,my);
        var rSol=solidPx(mx+8,my),lAir=!solidPx(mx-8,my);
        if(lSol&&rAir&&hash2(seed,37)%11===0) shelfFungus(g,mx+1,my,1,14+hf(seed,41)*10);
        else if(rSol&&lAir&&hash2(seed,43)%11===0) shelfFungus(g,mx-1,my,-1,14+hf(seed,47)*10);
      }
    }
  }
}
function thinTiles(g,ox,oy){
  var tx0=Math.max(0,Math.floor(ox/T)),tx1=Math.min(HW-1,Math.ceil((ox+CH)/T));
  var ty0=Math.max(0,Math.floor(oy/T)),ty1=Math.min(HH-1,Math.ceil((oy+CH)/T));
  for(var ty=ty0;ty<=ty1;ty++) for(var tx=tx0;tx<=tx1;tx++){
    var c=G[ty][tx],x=tx*T,y=ty*T,i;
    if(c==='='){
      g.fillStyle='rgba(0,0,0,.28)'; rr(g,x+2,y+9,T,12,5); g.fill();
      g.fillStyle=vgrad(g,x,y+4,14,PAL.bark3,PAL.bark); rr(g,x,y+4,T,13,5); g.fill();
      g.strokeStyle=PAL.ink; g.lineWidth=2.2; rr(g,x,y+4,T,13,5); g.stroke();
      g.strokeStyle='rgba(0,0,0,.22)'; g.lineWidth=1.2;
      for(i=0;i<3;i++){ g.beginPath(); g.moveTo(x+3,y+8+i*3); g.lineTo(x+T-3,y+8+i*3); g.stroke(); }
      g.fillStyle=PAL.moss2;
      g.beginPath(); g.moveTo(x,y+6);
      for(i=0;i<=T;i+=4) g.lineTo(x+i,y+4+Math.sin(i*0.6+tx)*1.7);
      g.lineTo(x+T,y+8); g.lineTo(x,y+8); g.closePath(); g.fill();
      g.fillStyle=rgba(PAL.moss3,0.85);
      for(i=0;i<5;i++) g.fillRect(x+3+i*6,y+2+(i%2),2,4);
      if(hash2(tx,ty)%4===0) rootFinger(g,x+16,y+16,14+hf(tx,ty)*18,2.4,tx*7+ty);
    }else if(c==='^'){
      g.fillStyle=PAL.earth2; rr(g,x,y+24,T,8,3); g.fill();
      for(i=0;i<3;i++){
        var bx=x+2+i*10;
        var q=g.createLinearGradient(bx,y+26,bx+5,y+3);
        q.addColorStop(0,PAL.cream3); q.addColorStop(0.55,PAL.cream); q.addColorStop(1,PAL.amber);
        g.fillStyle=q;
        g.beginPath(); g.moveTo(bx,y+27); g.lineTo(bx+5,y+2); g.lineTo(bx+10,y+27); g.closePath(); g.fill();
        g.strokeStyle=PAL.ink; g.lineWidth=1.8; g.stroke();
        g.fillStyle='rgba(255,255,255,.45)';
        g.beginPath(); g.moveTo(bx+4,y+24); g.lineTo(bx+5,y+7); g.lineTo(bx+6,y+24); g.closePath(); g.fill();
      }
    }
  }
}
function bakeChunk(ci){
  var cx=ci%CXN,cy=Math.floor(ci/CXN),ox=cx*CH,oy=cy*CH;
  var o=mk(CH,CH),g=o.g,list=cellsInChunk(ox,oy);
  g.save(); g.translate(-ox,-oy);
  fillPath(g,list);
  g.fillStyle=EARTH?g.createPattern(EARTH,'repeat'):PAL.earth1;
  g.fill();
  g.save(); g.clip();
  var q=g.createLinearGradient(0,0,0,H);
  q.addColorStop(0,'rgba(255,242,208,.20)'); q.addColorStop(0.5,'rgba(0,0,0,0)'); q.addColorStop(1,'rgba(8,16,12,.36)');
  g.fillStyle=q; g.fillRect(0,0,W,H+CH);
  g.strokeStyle='rgba(10,20,15,.32)'; g.lineWidth=18; g.lineJoin='round';
  strokePath(g,list); g.stroke();
  g.restore();
  g.strokeStyle=PAL.ink; g.lineWidth=3.4; g.lineJoin='round'; g.lineCap='round';
  strokePath(g,list); g.stroke();
  decorCells(g,list);
  var pr=propsInChunk(ox,oy);
  for(var i=0;i<pr.length;i++){ try{ paintProp(g,pr[i]); }catch(e){} }
  thinTiles(g,ox,oy);
  g.restore();
  if(!CHUNK[ci]) bakedN++;
  CHUNK[ci]=o.c; CUSE[ci]=frameNo;
}
function chunkBudget(){
  var t0=performance.now(),vw=VW/cam.z,vh=VH/cam.z;
  var c0=Math.max(0,Math.floor((cam.x-CH)/CH)),c1=Math.min(CXN-1,Math.floor((cam.x+vw+CH)/CH));
  var r0=Math.max(0,Math.floor((cam.y-CH)/CH)),r1=Math.min(CYN-1,Math.floor((cam.y+vh+CH)/CH));
  for(var r=r0;r<=r1;r++) for(var c=c0;c<=c1;c++){
    var ci=r*CXN+c;
    if(!CHUNK[ci]){ bakeChunk(ci); if(performance.now()-t0>5) return; }
    else CUSE[ci]=frameNo;
  }
  var cap=QUAL<1?11:17;
  if(bakedN>cap){
    var oldest=-1,ot=1e15;
    for(var i=0;i<CN;i++){
      if(!CHUNK[i]) continue;
      var cx2=(i%CXN)*CH,cy2=Math.floor(i/CXN)*CH;
      if(cx2<cam.x+vw&&cx2+CH>cam.x&&cy2<cam.y+vh&&cy2+CH>cam.y) continue;
      if(CUSE[i]<ot){ ot=CUSE[i]; oldest=i; }
    }
    if(oldest>=0){ CHUNK[oldest]=null; bakedN--; }
  }
}

/* ---------------- флора: пружины и верле ---------------- */
var plants=[],vines=[],leaves=[],motes=[],flies=[],drips=[],ripples=[],drops2=[];
function initFlora(){
  plants=[]; vines=[];
  var tx,ty;
  for(ty=1;ty<HH;ty++) for(tx=1;tx<HW-1;tx++){
    if(solidAt(tx,ty)&&tileAt(tx,ty-1)==='.'){
      var h=hash2(tx*7,ty*3);
      if(h%2===0){
        plants.push({x:tx*T+16+(hf(tx,ty)-0.5)*16,y:ty*T+2,k:0,L:12+hf(tx,ty+1)*13,n:3,
          ph:hf(tx+2,ty)*PI2,flex:0.30+hf(tx,ty+4)*0.22,bend:0,bv:0,cool:0,seed:tx*31+ty});
      }
      if(h%11===0){
        plants.push({x:tx*T+16+(hf(tx,ty+5)-0.5)*12,y:ty*T+2,k:1,L:30+hf(tx,ty+3)*44,n:4+(h%3),
          ph:hf(tx+5,ty)*PI2,flex:0.20+hf(tx,ty+6)*0.16,bend:0,bv:0,cool:0,seed:tx*17+ty});
      }
    }
    if(solidAt(tx,ty)&&tileAt(tx,ty+1)==='.'&&hash2(tx*5,ty*9)%13===0){
      vines.push(makeVine(tx*T+16,(ty+1)*T,70+hf(tx,ty)*180,7,false));
    }
  }
  for(var i=0;i<VINED.length;i++){
    var v=VINED[i],len=(v[2]-v[1]+1)*T;
    var n=Math.max(5,Math.min(12,Math.round(len/70)));
    var vv=makeVine(v[0]*T+16,v[1]*T,len,n,true);
    vv.tx=v[0]; vv.y0=v[1]*T; vv.y1=(v[2]+1)*T;
    vines.push(vv);
  }
}
function makeVine(x,y,len,n,climb){
  var pts=[],seg=len/(n-1);
  for(var i=0;i<n;i++) pts.push({x:x,y:y+i*seg,px:x,py:y+i*seg});
  return {pts:pts,seg:seg,n:n,ax:x,ay:y,climb:climb,w:climb?7:3.4,ph:Math.random()*PI2,tx:-1,y0:0,y1:0};
}
function vineXAt(v,y){
  var t=(y-v.ay)/v.seg;
  var i=clamp(Math.floor(t),0,v.n-2),f=clamp(t-i,0,1);
  return lerp(v.pts[i].x,v.pts[i+1].x,f);
}
function updFlora(){
  var vw=VW/cam.z,vh=VH/cam.z,i,j;
  var px=player?player.x+player.w/2:0,py=player?player.y+player.h/2:0;
  var pvx=player?player.vx:0,dashing=player&&player.dashT>0;
  for(i=0;i<plants.length;i++){
    var p=plants[i];
    if(p.x<cam.x-160||p.x>cam.x+vw+160||p.y<cam.y-160||p.y>cam.y+vh+160) continue;
    var target=windAt(p.x,p.y)*p.flex;
    p.bv+=(target-p.bend)*0.085-p.bv*0.13;
    if(p.cool>0) p.cool--;
    if(player&&p.cool<=0){
      var dx=p.x-px,dy=p.y-py;
      if(Math.abs(dx)<44&&Math.abs(dy)<52){
        p.bv+=pvx*0.030+(dx>0?0.05:-0.05)*(dashing?3.2:1);
        p.cool=9;
        if(dashing||Math.abs(pvx)>3){
          if(Math.random()<0.35) spawnLeaf(p.x,p.y-p.L*0.6,pvx*0.3,-0.6-Math.random());
          if(Math.random()<0.10) SFX.rustle();
        }
      }
    }
    p.bend+=p.bv;
    p.bend=clamp(p.bend,-1.1,1.1);
  }
  for(i=0;i<vines.length;i++){
    var v=vines[i];
    if(v.ax<cam.x-260||v.ax>cam.x+vw+260||v.ay>cam.y+vh+260||v.ay+v.seg*v.n<cam.y-260) continue;
    for(j=1;j<v.n;j++){
      var q=v.pts[j];
      var vx2=(q.x-q.px)*0.945,vy2=(q.y-q.py)*0.945;
      q.px=q.x; q.py=q.y;
      q.x+=vx2+windAt(q.x,q.y)*(v.climb?0.30:0.62);
      q.y+=vy2+0.40;
      if(player){
        var ddx=q.x-px,ddy=q.y-py;
        if(Math.abs(ddx)<30&&Math.abs(ddy)<34){
          q.x+=pvx*0.22+(ddx>0?0.9:-0.9)*(dashing?2.4:0.7);
          q.y+=Math.abs(player.vy)*0.04;
        }
      }
      if(solidPx(q.x,q.y)){ q.x=q.px; q.y=q.py; }
    }
    for(var it=0;it<3;it++){
      v.pts[0].x=v.ax; v.pts[0].y=v.ay;
      for(j=0;j<v.n-1;j++){
        var a=v.pts[j],b=v.pts[j+1];
        var dx2=b.x-a.x,dy2=b.y-a.y,d=Math.sqrt(dx2*dx2+dy2*dy2)||1;
        var diff=(d-v.seg)/d*0.5;
        var ox=dx2*diff,oy=dy2*diff;
        if(j>0){ a.x+=ox; a.y+=oy; }
        b.x-=ox; b.y-=oy;
      }
    }
  }
  var gustSpawn=0.02+wind.g*0.10;
  if(leaves.length<(QUAL<1?34:70)&&Math.random()<gustSpawn){
    spawnLeaf(cam.x+Math.random()*vw,cam.y-20,windAt(cam.x,cam.y)*1.4,0.4+Math.random()*0.7);
  }
  for(i=leaves.length-1;i>=0;i--){
    var l=leaves[i];
    if(l.set>0){ l.set--; if(l.set<=0) leaves.splice(i,1); continue; }
    var w=windAt(l.x,l.y);
    l.vx+=(w*1.5-l.vx)*0.06; l.vy+=(0.55-l.vy)*0.04;
    l.x+=l.vx+Math.sin(tick*0.05+l.ph)*0.5; l.y+=l.vy;
    l.rot+=l.vx*0.03+0.01;
    if(solidPx(l.x,l.y+4)||l.y>H){ l.set=90; l.vy=0; l.vx=0; }
    if(l.x<-60||l.x>W+60||l.y>H+60) leaves.splice(i,1);
  }
  var nm=QUAL<1?70:150;
  while(motes.length<nm){
    motes.push({x:Math.random()*W,y:Math.random()*H,ph:Math.random()*PI2,
      sz:0.9+Math.random()*2.1,sp:0.4+Math.random()*0.8});
  }
  for(i=0;i<motes.length;i++){
    var m=motes[i];
    m.x+=windAt(m.x,m.y)*m.sp*1.5;
    m.y+=Math.sin(tick*0.02*m.sp+m.ph)*0.35-0.06;
    if(m.x<-20) m.x=W+20; else if(m.x>W+20) m.x=-20;
    if(m.y<-20) m.y=H+20; else if(m.y>H+20) m.y=-20;
  }
  for(i=0;i<flies.length;i++){
    var f=flies[i];
    f.ph+=0.02+f.sp*0.01;
    var tx2=f.hx+Math.cos(f.ph)*f.r,ty2=f.hy+Math.sin(f.ph*1.37)*f.r*0.6;
    if(player){
      var fdx=f.x-px,fdy=f.y-py,fd=Math.sqrt(fdx*fdx+fdy*fdy);
      if(fd<110){ tx2+=fdx/(fd||1)*90; ty2+=fdy/(fd||1)*70; }
    }
    f.vx+=((tx2-f.x)*0.02-f.vx)*0.12+windAt(f.x,f.y)*0.05;
    f.vy+=((ty2-f.y)*0.02-f.vy)*0.12;
    f.x+=f.vx; f.y+=f.vy;
  }
  for(i=0;i<drips.length;i++){
    var dr=drips[i];
    if(dr.t>0){ dr.t--; continue; }
    if(!dr.act){ dr.act=true; dr.y=dr.sy; dr.vy=0; }
    dr.vy+=0.42; dr.y+=dr.vy;
    var inWater=dr.x>WATER.x&&dr.x<WATER.x+WATER.w&&dr.y>=WATER.y;
    if(inWater||solidPx(dr.x,dr.y)){
      if(inWater){ ripples.push({x:dr.x,y:WATER.y,r:2,l:70}); SFX.drip(); }
      burst(dr.x,dr.y,3,inWater?PAL.glow:PAL.cream3,1.1);
      dr.act=false; dr.t=90+Math.random()*260;
    }
  }
  for(i=ripples.length-1;i>=0;i--){
    var rp=ripples[i]; rp.r+=1.5; rp.l--;
    if(rp.l<=0) ripples.splice(i,1);
  }
  for(i=drops2.length-1;i>=0;i--){
    var d2=drops2[i];
    d2.vy+=0.4; d2.x+=d2.vx; d2.y+=d2.vy; d2.l--;
    if(d2.l<=0) drops2.splice(i,1);
  }
}
function spawnLeaf(x,y,vx,vy){
  leaves.push({x:x,y:y,vx:vx,vy:vy,rot:Math.random()*PI2,ph:Math.random()*10,set:0,
    c:Math.random()<0.4?PAL.leaf2:(Math.random()<0.5?PAL.moss3:PAL.gold),s:3+Math.random()*3});
}
function initAmbient(){
  flies=[]; drips=[];
  for(var i=0;i<(QUAL<1?5:11);i++){
    flies.push({hx:400+Math.random()*(W-800),hy:300+Math.random()*(H-700),
      x:0,y:0,vx:0,vy:0,ph:Math.random()*PI2,r:50+Math.random()*90,sp:Math.random()});
  }
  for(var k=0;k<14;k++){
    var tx=2+Math.floor(hf(k,77)*(HW-4)),ty=2;
    while(ty<HH-2&&!solidAt(tx,ty)) ty++;
    if(ty>=HH-2) continue;
    drips.push({x:tx*T+16,sy:ty*T+T,y:ty*T+T,vy:0,t:Math.random()*300,act:false});
  }
}

/* ---------------- sprites ---------------- */
var POSES={idle:{n:6,s:9},run:{n:8,s:5},jump:{n:1,s:8},fall:{n:1,s:8},dash:{n:2,s:4},
  atk:{n:3,s:4},climb:{n:4,s:7},hurt:{n:1,s:8}};
var HFW=44,HFH=58,HCOLS=8,HERO=null,HMAP={},FOEA=null,FOESIL=null,FMAP={},FFW=80,FFH=88;
function drawHero(g,pose,f){
  var cx=22,by=56,bob=0,lean=0,legA=0,legB=0,cloak=0,arm=0,sick=0,capT=0,p;
  if(pose==='idle'){ bob=Math.sin(f/6*PI2)*1.2; cloak=Math.sin(f/6*PI2)*3; }
  else if(pose==='run'){ p=f/8*PI2; bob=Math.abs(Math.sin(p))*2.2; legA=Math.sin(p)*7; legB=-Math.sin(p)*7; lean=3; cloak=Math.sin(p)*7+6; }
  else if(pose==='jump'){ bob=-2; legA=-4; legB=3; cloak=-9; lean=2; }
  else if(pose==='fall'){ bob=1; legA=4; legB=-3; cloak=-13; lean=1; }
  else if(pose==='dash'){ lean=8; cloak=-18; legA=-6; legB=6; bob=1; }
  else if(pose==='climb'){ p=f/4*PI2; legA=Math.sin(p)*5; legB=-Math.sin(p)*5; cloak=Math.sin(p)*3; arm=Math.sin(p)*4; }
  else if(pose==='hurt'){ lean=-6; cloak=-6; capT=-0.2; }
  else if(pose==='atk'){ sick=f+1; lean=(f===2?6:3); cloak=f*4; legA=3; legB=-3; }
  g.save(); g.translate(cx,by+bob); g.rotate(capT);
  g.fillStyle='rgba(0,0,0,.25)'; ell(g,0,2,13,4); g.fill();
  g.lineCap='round';
  g.strokeStyle=PAL.ink2; g.lineWidth=4.4;
  g.beginPath(); g.moveTo(-3,-12); g.lineTo(-3+legA,-1); g.stroke();
  g.beginPath(); g.moveTo(3,-12); g.lineTo(3+legB,-1); g.stroke();
  g.strokeStyle=PAL.cream3; g.lineWidth=2.6;
  g.beginPath(); g.moveTo(-3,-12); g.lineTo(-3+legA,-1); g.stroke();
  g.beginPath(); g.moveTo(3,-12); g.lineTo(3+legB,-1); g.stroke();
  g.save(); g.translate(lean*0.25,0);
  g.fillStyle=PAL.moss;
  g.beginPath(); g.moveTo(-2,-32);
  g.quadraticCurveTo(-15-cloak*0.5,-22,-11-cloak,-4);
  g.quadraticCurveTo(-2,-8,4,-6); g.quadraticCurveTo(7,-20,5,-32); g.closePath(); g.fill();
  g.strokeStyle=PAL.ink; g.lineWidth=2.2; g.stroke();
  g.fillStyle=rgba(PAL.leaf,0.28);
  g.beginPath(); g.moveTo(-2,-32); g.quadraticCurveTo(-11-cloak*0.5,-22,-8-cloak,-6);
  g.quadraticCurveTo(-4,-16,-2,-32); g.closePath(); g.fill();
  var q=g.createLinearGradient(-6,-34,7,-8);
  q.addColorStop(0,PAL.cream); q.addColorStop(1,PAL.cream3);
  g.fillStyle=q; rr(g,-6,-34,12,25,6); g.fill();
  g.strokeStyle=PAL.ink; g.lineWidth=2.2; rr(g,-6,-34,12,25,6); g.stroke();
  g.fillStyle=PAL.ink; ell(g,-2.4,-25,1.7,2.2); g.fill(); ell(g,3.2,-25,1.7,2.2); g.fill();
  g.fillStyle='rgba(255,255,255,.75)'; ell(g,-2.9,-25.7,0.6,0.7); g.fill(); ell(g,2.7,-25.7,0.6,0.7); g.fill();
  var cq=g.createRadialGradient(-6,-45,2,0,-38,20);
  cq.addColorStop(0,PAL.cream); cq.addColorStop(0.62,PAL.cream2); cq.addColorStop(1,'#d8c49c');
  g.fillStyle=cq;
  g.beginPath(); g.moveTo(-17,-34); g.bezierCurveTo(-17,-52,17,-52,17,-34);
  g.quadraticCurveTo(0,-28,-17,-34); g.closePath(); g.fill();
  g.strokeStyle=PAL.ink; g.lineWidth=2.6; g.stroke();
  g.fillStyle=PAL.amber;
  ell(g,-8,-40,3.4,2.4); g.fill(); ell(g,2,-43,4,2.8); g.fill(); ell(g,10,-37,2.6,1.9); g.fill();
  g.fillStyle='rgba(255,255,255,.45)'; ell(g,-7,-44,4.4,2.4); g.fill();
  g.restore();
  if(sick){
    var a=[-1.15,-0.15,0.85][sick-1];
    g.save(); g.translate(7,-24); g.rotate(a);
    g.strokeStyle=PAL.ink; g.lineWidth=7;
    g.beginPath(); g.moveTo(0,0); g.lineTo(19,-3); g.stroke();
    g.strokeStyle=PAL.bark2; g.lineWidth=4.4;
    g.beginPath(); g.moveTo(0,0); g.lineTo(19,-3); g.stroke();
    g.strokeStyle=PAL.ink; g.lineWidth=7.5;
    g.beginPath(); g.arc(20,-3,12,-1.5,0.85); g.stroke();
    g.strokeStyle=PAL.steel; g.lineWidth=4.6;
    g.beginPath(); g.arc(20,-3,12,-1.5,0.85); g.stroke();
    g.restore();
    g.strokeStyle=rgba(PAL.cream,0.5); g.lineWidth=3;
    g.beginPath(); g.arc(7,-24,30,a-0.9,a+0.7); g.stroke();
  }else{
    g.strokeStyle=PAL.ink; g.lineWidth=5.4;
    g.beginPath(); g.moveTo(5,-28); g.lineTo(11+arm*0.2,-20); g.stroke();
    g.strokeStyle=PAL.cream3; g.lineWidth=3;
    g.beginPath(); g.moveTo(5,-28); g.lineTo(11+arm*0.2,-20); g.stroke();
    g.save(); g.translate(12,-19); g.rotate(0.5);
    g.strokeStyle=PAL.ink; g.lineWidth=5.6;
    g.beginPath(); g.arc(0,0,8,-1.4,0.8); g.stroke();
    g.strokeStyle=PAL.steel; g.lineWidth=3.2;
    g.beginPath(); g.arc(0,0,8,-1.4,0.8); g.stroke();
    g.restore();
  }
  g.restore();
}
function bakeHero(){
  var keys=Object.keys(POSES),total=0,i;
  for(i=0;i<keys.length;i++) total+=POSES[keys[i]].n;
  var o=mk(HCOLS*HFW*ART,Math.ceil(total/HCOLS)*HFH*ART),g=o.g,idx=0;
  for(i=0;i<keys.length;i++){
    var k=keys[i];
    for(var f=0;f<POSES[k].n;f++){
      var cx=(idx%HCOLS)*HFW*ART,cy=Math.floor(idx/HCOLS)*HFH*ART;
      g.save(); g.translate(cx,cy); g.scale(ART,ART); drawHero(g,k,f); g.restore();
      HMAP[k+f]={sx:cx,sy:cy}; idx++;
    }
  }
  HERO=o.c;
}
function drawFoe(g,type,f){
  g.save(); g.translate(40,74);
  var i,q;
  if(type==='crawl'){
    var wob=Math.sin(f/4*PI2)*1.4;
    g.fillStyle='rgba(0,0,0,.25)'; ell(g,0,2,21,4); g.fill();
    g.strokeStyle=PAL.ink; g.lineWidth=3; g.lineCap='round';
    for(i=0;i<5;i++){ var x=-15+i*7,ph=Math.sin(f/4*PI2+i)*3;
      g.beginPath(); g.moveTo(x,-6); g.lineTo(x+ph,0); g.stroke(); }
    q=g.createLinearGradient(0,-24,0,-2);
    q.addColorStop(0,PAL.cream2); q.addColorStop(1,PAL.bark2);
    g.fillStyle=q; ell(g,0,-13+wob*0.3,21,11); g.fill();
    g.strokeStyle=PAL.ink; g.lineWidth=2.6; ell(g,0,-13+wob*0.3,21,11); g.stroke();
    g.strokeStyle='rgba(60,44,30,.5)'; g.lineWidth=1.6;
    for(i=-2;i<=2;i++){ g.beginPath(); g.moveTo(i*7,-22+wob*0.3); g.lineTo(i*7,-5); g.stroke(); }
    g.fillStyle=PAL.moss2; ell(g,-6,-20+wob*0.3,6,3.4); g.fill();
    g.fillStyle=PAL.ink; ell(g,15,-15,2.2,2.6); g.fill();
    g.strokeStyle=PAL.ink; g.lineWidth=1.8;
    g.beginPath(); g.moveTo(17,-19); g.lineTo(23,-24); g.stroke();
    g.beginPath(); g.moveTo(17,-17); g.lineTo(24,-18); g.stroke();
  }else if(type==='fly'){
    var flap=Math.sin(f/4*PI2);
    for(var s=-1;s<=1;s+=2){
      g.save(); g.translate(s*6,-20); g.rotate(s*(0.5-flap*0.5));
      g.fillStyle=rgba(PAL.cream,0.5); ell(g,s*9,0,13,6); g.fill();
      g.strokeStyle=rgba(PAL.ink,0.6); g.lineWidth=1.4; ell(g,s*9,0,13,6); g.stroke();
      g.restore();
    }
    q=g.createRadialGradient(-4,-22,1,0,-16,15);
    q.addColorStop(0,PAL.cream); q.addColorStop(1,PAL.spore);
    g.fillStyle=q; ell(g,0,-16,11,12); g.fill();
    g.strokeStyle=PAL.ink; g.lineWidth=2.4; ell(g,0,-16,11,12); g.stroke();
    g.fillStyle=PAL.ink; ell(g,-3.4,-18,1.8,2.2); g.fill(); ell(g,3.4,-18,1.8,2.2); g.fill();
    g.fillStyle=rgba(PAL.glow,0.8); ell(g,0,-8,4,3); g.fill();
    g.strokeStyle=PAL.ink; g.lineWidth=1.6;
    g.beginPath(); g.moveTo(-4,-27); g.lineTo(-7,-33); g.stroke();
    g.beginPath(); g.moveTo(4,-27); g.lineTo(7,-33); g.stroke();
    g.fillStyle=PAL.gold; ell(g,-7,-33,2,2); g.fill(); ell(g,7,-33,2,2); g.fill();
  }else if(type==='hop'){
    var sq=(f%4)/3;
    g.fillStyle='rgba(0,0,0,.25)'; ell(g,0,2,17,4); g.fill();
    g.strokeStyle=PAL.ink; g.lineWidth=4; g.lineCap='round';
    g.beginPath(); g.moveTo(-7,-10); g.lineTo(-11-sq*4,-1); g.stroke();
    g.beginPath(); g.moveTo(7,-10); g.lineTo(11+sq*4,-1); g.stroke();
    q=g.createLinearGradient(0,-30,0,-4);
    q.addColorStop(0,PAL.cream); q.addColorStop(1,PAL.cream3);
    g.fillStyle=q; rr(g,-11,-28+sq*4,22,24-sq*4,9); g.fill();
    g.strokeStyle=PAL.ink; g.lineWidth=2.6; rr(g,-11,-28+sq*4,22,24-sq*4,9); g.stroke();
    g.fillStyle=PAL.ink; ell(g,-4,-20+sq*4,2,2.6); g.fill(); ell(g,4,-20+sq*4,2,2.6); g.fill();
    var cq=g.createRadialGradient(-6,-40,2,0,-32,20);
    cq.addColorStop(0,PAL.cream); cq.addColorStop(0.6,'#f0c9a0'); cq.addColorStop(1,PAL.amber);
    g.fillStyle=cq;
    g.beginPath(); g.moveTo(-19,-28+sq*4);
    g.bezierCurveTo(-19,-48+sq*6,19,-48+sq*6,19,-28+sq*4);
    g.quadraticCurveTo(0,-22+sq*4,-19,-28+sq*4); g.closePath(); g.fill();
    g.strokeStyle=PAL.ink; g.lineWidth=2.8; g.stroke();
    g.fillStyle=rgba(PAL.cream,0.9);
    ell(g,-8,-36+sq*5,3.4,2.4); g.fill(); ell(g,5,-39+sq*5,2.8,2); g.fill();
  }else{
    var infl=(f%4)/3,sw=15+infl*3;
    g.fillStyle='rgba(0,0,0,.25)'; ell(g,0,2,16,4); g.fill();
    q=g.createLinearGradient(-8,-30,8,0);
    q.addColorStop(0,PAL.cream); q.addColorStop(1,PAL.cream3);
    g.fillStyle=q; rr(g,-8,-30,16,30,7); g.fill();
    g.strokeStyle=PAL.ink; g.lineWidth=2.4; rr(g,-8,-30,16,30,7); g.stroke();
    g.fillStyle=PAL.ink; ell(g,-3.4,-22,1.9,2.4); g.fill(); ell(g,3.4,-22,1.9,2.4); g.fill();
    g.fillStyle=rgba(PAL.danger,0.55); ell(g,0,-13,4+infl*2,3+infl*1.6); g.fill();
    var cq2=g.createRadialGradient(-6,-44,2,0,-36,sw+6);
    cq2.addColorStop(0,PAL.cream); cq2.addColorStop(0.6,'#e6b7a2'); cq2.addColorStop(1,PAL.danger);
    g.fillStyle=cq2;
    g.beginPath(); g.moveTo(-sw,-30);
    g.bezierCurveTo(-sw,-30-sw*1.25,sw,-30-sw*1.25,sw,-30);
    g.quadraticCurveTo(0,-25,-sw,-30); g.closePath(); g.fill();
    g.strokeStyle=PAL.ink; g.lineWidth=2.6; g.stroke();
    g.fillStyle=rgba(PAL.cream,0.85); ell(g,-6,-37,3.4,2.4); g.fill(); ell(g,4,-40,2.8,2); g.fill();
    g.fillStyle=PAL.moss2; ell(g,-9,-4,6,3.4); g.fill(); ell(g,9,-4,6,3.4); g.fill();
  }
  g.restore();
}
function bakeFoes(){
  var types=['crawl','fly','hop','spit'],cols=4;
  var o=mk(cols*FFW*ART,4*FFH*ART),g=o.g,idx=0;
  for(var t=0;t<types.length;t++) for(var f=0;f<4;f++){
    var cx=(idx%cols)*FFW*ART,cy=Math.floor(idx/cols)*FFH*ART;
    g.save(); g.translate(cx,cy); g.scale(ART,ART); drawFoe(g,types[t],f); g.restore();
    FMAP[types[t]+f]={sx:cx,sy:cy}; idx++;
  }
  FOEA=o.c;
  var s=mk(o.c.width,o.c.height),sg=s.g;
  sg.drawImage(o.c,0,0);
  sg.globalCompositeOperation='source-in';
  sg.fillStyle='#f4ffe8'; sg.fillRect(0,0,o.c.width,o.c.height);
  FOESIL=s.c;
}

/* ---------------- состояние ---------------- */
var DIFF=[{n:'РОСТОК',hp:6,dmg:1,ehp:0.8,rev:false},{n:'ШЛЯПКА',hp:5,dmg:1,ehp:1,rev:false},
  {n:'ГНИЛЬ',hp:4,dmg:2,ehp:1.35,rev:true}];
var diff=1;
var BTN={left:0,right:0,up:0,down:0,jump:0,atk:0,dash:0},PREV={},EDGE={};
for(var bk in BTN){ PREV[bk]=0; EDGE[bk]=0; }
function readEdges(){ for(var k in BTN){ EDGE[k]=(BTN[k]&&!PREV[k])?1:0; PREV[k]=BTN[k]; } }
var state='load',tick=0,freeze=0,shake=0,flash=0,winT=0,bright=0,fade=0;
var timer=0,deaths=0,sporeCount=0,chain=0,bestChain=0,chainT=0,brushed=0;
var cam={x:0,y:0,z:0.62,px:0,py:0};
var player=null,foes=[],projs=[],parts=[],drops=[],lamps=[],spores=[],bouncers=[],petals=[];
var checkpoint={x:FIRE.x,y:FIRE.y},toastT=0,best=null;
try{ var bs=localStorage.getItem('shamp.hall.best2'); if(bs) best=parseFloat(bs); }catch(e){}
var POOL=[];
function part(x,y,vx,vy,life,col,size){
  var p=POOL.length?POOL.pop():{};
  p.x=x;p.y=y;p.px=x;p.py=y;p.vx=vx;p.vy=vy;p.l=life;p.ml=life;p.c=col;p.s=size;
  parts.push(p);
  if(parts.length>260) POOL.push(parts.shift());
}
function burst(x,y,n,col,sp){
  var q=QUAL<1?Math.round(n*0.6):n;
  for(var i=0;i<q;i++){
    var a=Math.random()*PI2,v=(0.4+Math.random())*sp;
    part(x,y,Math.cos(a)*v,Math.sin(a)*v-0.6,20+Math.random()*22,col,1.4+Math.random()*2.4);
  }
}
function toast(m){ var t=$('toast'); t.textContent=m; t.classList.add('on'); toastT=150; }
function makePlayer(x,y){
  return {x:x-10,y:y-42,px:x-10,py:y-42,w:20,h:42,vx:0,vy:0,face:1,ground:false,coyote:0,
    jumps:0,dashT:0,dashCd:0,inv:0,hp:DIFF[diff].hp,max:DIFF[diff].hp,anim:0,pose:'idle',frame:0,
    atkT:0,atkCd:0,combo:0,comboT:0,climb:false,climbV:null,dropT:0,hitList:[],wall:0,atkDir:'side',wet:0};
}
function resetWorld(){
  foes=[];projs=[];drops=[];lamps=[];spores=[];bouncers=[];petals=[];leaves=[];ripples=[];drops2=[];
  while(parts.length) POOL.push(parts.pop());
  var i;
  for(i=0;i<FOEDEF.length;i++){
    var d=FOEDEF[i],t=d[0];
    var w=t==='crawl'?42:(t==='fly'?34:(t==='hop'?40:42));
    var h=t==='crawl'?24:(t==='fly'?30:(t==='hop'?44:52));
    var bh=t==='crawl'?3:(t==='fly'?2:(t==='hop'?3:4));
    var hp=Math.max(1,Math.round(bh*DIFF[diff].ehp));
    foes.push({t:t,x:d[1]-w/2,y:d[2]-h,px:d[1]-w/2,py:d[2]-h,w:w,h:h,hx:d[1],hy:d[2],
      hp:hp,mhp:hp,vx:0,vy:0,face:(i%2?1:-1),st:0,tt:40+((i*17)%60),anim:(i*9)%40,
      flash:0,dead:false,ground:false,ph:Math.random()*PI2,tx:0,ty:0});
  }
  for(i=0;i<LAMPDEF.length;i++) lamps.push({x:LAMPDEF[i][0],y:LAMPDEF[i][1],lit:false,ph:i*1.7,pulse:0});
  for(i=0;i<SPOREDEF.length;i++) spores.push({x:SPOREDEF[i][0],y:SPOREDEF[i][1],got:false,ph:i*0.8});
  for(i=0;i<BOUNCE.length;i++) bouncers.push({x:BOUNCE[i][0]*T,y:BOUNCE[i][1]*T,sq:0});
  for(i=0;i<plants.length;i++){ plants[i].bend=0; plants[i].bv=0; plants[i].cool=0; }
  for(i=0;i<vines.length;i++) for(var j=0;j<vines[i].n;j++){
    var q=vines[i].pts[j];
    q.x=vines[i].ax; q.y=vines[i].ay+j*vines[i].seg; q.px=q.x; q.py=q.y;
  }
  initAmbient();
  player=makePlayer(FIRE.x,FIRE.y);
  checkpoint={x:FIRE.x,y:FIRE.y};
  timer=0;deaths=0;sporeCount=0;chain=0;bestChain=0;chainT=0;brushed=0;
  winT=0;bright=0;fade=0;freeze=0;shake=0;flash=0;
  cam.z=0.9;
  cam.x=clamp(player.x-VW/cam.z/2,0,Math.max(0,W-VW/cam.z));
  cam.y=clamp(player.y-VH/cam.z/2,0,Math.max(0,H-VH/cam.z));
  cam.px=cam.x;cam.py=cam.y;
  $('cTm').textContent='0:00';
  $('chain').classList.remove('on');
  updHUD();
}

/* ---------------- физика ---------------- */
var GRAV=0.84,MAXFALL=14.8,RUN=4.7,JUMP=-13.2,DJUMP=-11.8,DASHV=13,DASHT=11,DASHCD=30;
function boxTile(p,fn){
  var x0=Math.floor(p.x/T),x1=Math.floor((p.x+p.w-1)/T);
  var y0=Math.floor(p.y/T),y1=Math.floor((p.y+p.h-1)/T);
  for(var ty=y0;ty<=y1;ty++) for(var tx=x0;tx<=x1;tx++) fn(tx,ty,tileAt(tx,ty));
}
function moveAxis(p,dx,dy){
  var steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/9));
  var sx=dx/steps,sy=dy/steps;
  for(var s=0;s<steps;s++){
    p.x+=sx;
    if(sx!==0){
      var hx=false;
      boxTile(p,function(tx,ty,c){ if(c==='#'){ hx=true;
        if(sx>0) p.x=Math.min(p.x,tx*T-p.w); else p.x=Math.max(p.x,(tx+1)*T); } });
      if(hx){ p.vx=0; p.wall=sx>0?1:-1; }
    }
    var pb=p.y+p.h;
    p.y+=sy;
    if(sy!==0){
      var hy=false;
      boxTile(p,function(tx,ty,c){
        if(c==='#'){ hy=true;
          if(sy>0){ p.y=Math.min(p.y,ty*T-p.h); p.ground=true; } else p.y=Math.max(p.y,(ty+1)*T); }
        else if(c==='='&&sy>0&&p.dropT<=0){
          var top=ty*T+4;
          if(pb<=top+2&&p.y+p.h>=top){ hy=true; p.y=top-p.h; p.ground=true; }
        }
      });
      if(hy) p.vy=0;
    }
  }
}
function overlap(a,b){ return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y; }
function inWater(p){ return p.x+p.w>WATER.x&&p.x<WATER.x+WATER.w&&p.y+p.h>WATER.y+6; }
function updPlayer(){
  var p=player;
  if(p.inv>0)p.inv--;
  if(p.dashCd>0)p.dashCd--;
  if(p.atkCd>0)p.atkCd--;
  if(p.comboT>0)p.comboT--; else p.combo=0;
  if(p.dropT>0)p.dropT--;
  var wasWet=p.wet;
  p.wet=inWater(p)?1:0;
  if(p.wet&&!wasWet){
    SFX.splash(); ripples.push({x:p.x+p.w/2,y:WATER.y,r:4,l:80});
    burst(p.x+p.w/2,WATER.y,14,PAL.glow,2.4);
    for(var s=0;s<8;s++) drops2.push({x:p.x+p.w/2+(Math.random()-0.5)*20,y:WATER.y,
      vx:(Math.random()-0.5)*4,vy:-2-Math.random()*3,l:40});
  }
  var dir=(BTN.right?1:0)-(BTN.left?1:0);
  if(dir)p.face=dir;
  var onVine=false,vineTx=-1,inUp=false;
  boxTile(p,function(tx,ty,c){ if(c==='~'){onVine=true;vineTx=tx;} if(c==='U')inUp=true; });
  var cv2=null;
  if(onVine) for(var i=0;i<vines.length;i++) if(vines[i].climb&&vines[i].tx===vineTx){ cv2=vines[i]; break; }
  if(p.climb&&(!onVine||EDGE.jump)){
    p.climb=false; p.climbV=null;
    if(EDGE.jump){ p.vy=JUMP*0.86; p.jumps=1; SFX.jump(); }
  }
  if(!p.climb&&onVine&&(BTN.up||BTN.down)&&p.dashT<=0){ p.climb=true; p.climbV=cv2; p.vy=0; p.vx=0; }
  var spd=p.wet?0.62:1;
  if(p.dashT>0){
    p.dashT--; p.vx=p.face*DASHV*spd; p.vy=0; p.inv=Math.max(p.inv,2);
    if(p.dashT%2===0) part(p.x+p.w/2,p.y+p.h/2,-p.face*1.2,(Math.random()-0.5)*1.2,16,PAL.spore,3);
    if(p.dashT===0) p.vx=p.face*RUN*spd;
  }else if(p.climb){
    var vx3=cv2?vineXAt(cv2,p.y+p.h*0.5):vineTx*T+16;
    p.x=lerp(p.x,vx3-p.w/2,0.35);
    p.vy=(BTN.up?-3.4:0)+(BTN.down?3.4:0);
    p.vx=dir*1.2; p.jumps=0; p.ground=false;
    if(cv2&&p.vy!==0){
      var idx=clamp(Math.round((p.y+p.h*0.5-cv2.ay)/cv2.seg),1,cv2.n-1);
      cv2.pts[idx].x+=dir*0.8+windAt(vx3,p.y)*0.2;
    }
  }else{
    var acc=(p.ground?1.1:0.72)*spd;
    if(dir) p.vx=clamp(p.vx+dir*acc,-RUN*spd,RUN*spd);
    else p.vx*=p.ground?0.76:0.92;
    if(inUp){ p.vy=Math.max(p.vy-1.25,-7.6); p.jumps=0;
      if(tick%3===0) part(p.x+p.w/2+(Math.random()-0.5)*20,p.y+p.h,0,-2.2,22,PAL.glow,2); }
    else if(p.wet){ p.vy=Math.min(p.vy+GRAV*0.42,4.2); if(BTN.jump) p.vy=Math.max(p.vy-0.9,-4.4); }
    else p.vy=Math.min(p.vy+GRAV,MAXFALL);
    if(p.ground){ p.coyote=6; p.jumps=0; } else if(p.coyote>0) p.coyote--;
    if(EDGE.jump&&!p.wet){
      if(BTN.down&&p.ground){ p.dropT=10; p.y+=3; p.ground=false; }
      else if(p.ground||p.coyote>0){
        p.vy=JUMP; p.jumps=1; p.ground=false; p.coyote=0; SFX.jump();
        burst(p.x+p.w/2,p.y+p.h,6,PAL.cream2,1.4);
      }else if(p.jumps<2){
        p.vy=DJUMP; p.jumps=2; SFX.djump(); burst(p.x+p.w/2,p.y+p.h*0.8,12,PAL.spore,2);
      }
    }
    if(!BTN.jump&&p.vy<-4&&!p.wet) p.vy*=0.86;
  }
  if(EDGE.dash&&p.dashCd<=0&&p.dashT<=0){
    p.dashT=DASHT; p.dashCd=DASHCD; p.climb=false; SFX.dash(); shake=Math.max(shake,3);
    for(var w=0;w<6;w++) spawnLeaf(p.x+p.w/2-p.face*10,p.y+p.h-8,-p.face*(1+Math.random()*2),-0.4-Math.random());
  }
  if(EDGE.atk&&p.atkCd<=0){
    p.atkT=14; p.atkCd=17; p.combo=(p.combo+1)%3; p.comboT=30; p.hitList=[];
    p.atkDir=(BTN.down&&!p.ground)?'down':(BTN.up?'up':'side');
    SFX.slash();
    if(p.atkDir==='side') p.vx+=p.face*2.2;
  }
  if(p.atkT>0){ p.atkT--; doAttack(); }
  var wasG=p.ground,fallV=p.vy;
  p.ground=false; p.wall=0;
  moveAxis(p,p.vx,p.vy);
  if(p.ground&&!wasG){
    burst(p.x+p.w/2,p.y+p.h,5,PAL.cream3,1.2);
    if(fallV>7){
      shake=Math.max(shake,fallV*0.32);
      for(var pi=0;pi<plants.length;pi++){
        var pl=plants[pi],ddx=pl.x-(p.x+p.w/2);
        if(Math.abs(ddx)<130&&Math.abs(pl.y-(p.y+p.h))<60) pl.bv+=(ddx>0?1:-1)*fallV*0.012;
      }
    }
    if(chain>0){ chain=0; chainT=0; }
  }
  var hazard=false;
  boxTile(p,function(tx,ty,c){
    if(c==='^') hazard=true;
    if(c==='B'&&p.vy>=0&&p.y+p.h<=ty*T+22){
      for(var i2=0;i2<bouncers.length;i2++){
        var b=bouncers[i2];
        if(b.x===tx*T&&b.y===ty*T){
          b.sq=1; p.y=ty*T-p.h; p.vy=-21; p.jumps=1; p.dashCd=0;
          SFX.bounce(); addChain(); burst(tx*T+16,ty*T+8,14,PAL.spore,2.6);
        }
      }
    }
  });
  if(hazard&&p.inv<=0) hurt(1,p.x+p.w/2-p.face*20);
  p.x=clamp(p.x,2,W-p.w-2);
  if(p.y>H+80){ p.hp=0; die(); return; }
  if(p.hp<=0){ die(); return; }
  if(p.wet&&tick%14===0) ripples.push({x:p.x+p.w/2,y:WATER.y,r:2,l:50});
  for(var i3=0;i3<spores.length;i3++){
    var sp=spores[i3];
    if(sp.got) continue;
    if(Math.abs(sp.x-(p.x+p.w/2))<26&&Math.abs(sp.y-(p.y+p.h/2))<30){
      sp.got=true; sporeCount++; SFX.spore(); burst(sp.x,sp.y,8,PAL.spore,1.8); updHUD();
    }
  }
  if(BTN.up&&p.ground&&Math.abs(p.x+p.w/2-FIRE.x)<46&&Math.abs(p.y+p.h-FIRE.y)<40){
    if(p.hp<p.max||checkpoint.x!==FIRE.x){
      p.hp=p.max; checkpoint={x:FIRE.x,y:FIRE.y}; SFX.fire(); updHUD();
      burst(FIRE.x,FIRE.y-14,18,PAL.gold,2.2);
      toast('КОСТЁР: МАСКИ ВОССТАНОВЛЕНЫ, ТОЧКА ВОЗВРАТА');
    }
  }
  p.anim++;
  var pose='idle';
  if(p.atkT>0) pose='atk';
  else if(p.dashT>0) pose='dash';
  else if(p.climb) pose='climb';
  else if(!p.ground) pose=p.vy<0?'jump':'fall';
  else if(Math.abs(p.vx)>0.6) pose='run';
  if(p.inv>84) pose='hurt';
  p.pose=pose;
  var P=POSES[pose],rate=pose==='run'?Math.max(2,7-Math.abs(p.vx)):P.s;
  p.frame=Math.floor(p.anim/Math.max(2,rate))%P.n;
  if(chainT>0){ chainT--; if(chainT===0) chain=0; }
}
function addChain(){
  chain++; chainT=110;
  if(chain>bestChain) bestChain=chain;
  if(chain>=3){ SFX.chain(chain); sporeCount+=(chain>=8?3:1); updHUD(); }
  if(chain>=2){ var c=$('chain'); c.textContent='ЦЕПЬ ×'+chain; c.classList.add('on'); }
}
function atkBox(){
  var p=player,r=p.combo===2?100:82;
  if(p.atkDir==='down') return {x:p.x-18,y:p.y+p.h-6,w:p.w+36,h:64};
  if(p.atkDir==='up') return {x:p.x-16,y:p.y-58,w:p.w+32,h:64};
  return {x:p.face>0?p.x+p.w-8:p.x-r+8,y:p.y-4,w:r,h:p.h+8};
}
function doAttack(){
  var p=player,b=atkBox(),i;
  for(i=0;i<foes.length;i++){
    var f=foes[i];
    if(f.dead||p.hitList.indexOf(f)>=0) continue;
    if(overlap(b,f)){
      p.hitList.push(f);
      f.hp-=(p.combo===2?2:1); f.flash=8;
      f.vx+=(f.x+f.w/2>p.x+p.w/2?1:-1)*3.4;
      freeze=Math.max(freeze,3); shake=Math.max(shake,3.2);
      SFX.hit(); burst(f.x+f.w/2,f.y+f.h/2,10,PAL.cream,2.4);
      if(p.atkDir==='down'){ p.vy=-11.6; p.jumps=1; p.dashCd=0; addChain(); }
      if(f.hp<=0) killFoe(f);
    }
  }
  for(i=0;i<lamps.length;i++){
    var l=lamps[i];
    if(l.lit) continue;
    if(overlap(b,{x:l.x-22,y:l.y-54,w:44,h:58})){
      l.lit=true; l.pulse=1; SFX.lamp();
      burst(l.x,l.y-28,26,PAL.gold,3.2);
      shake=Math.max(shake,5); freeze=Math.max(freeze,4);
      if(p.atkDir==='down'){ p.vy=-11.6; p.jumps=1; }
      var n=0;
      for(var k=0;k<lamps.length;k++) if(lamps[k].lit) n++;
      updHUD();
      if(n>=lamps.length){ winT=1; toast('ВСЕ СВЕТИЛЬНИКИ ЗАЖЖЕНЫ'); }
      else toast('СВЕТИЛЬНИК ЗАЖЖЕН · '+n+' / '+lamps.length);
    }
  }
  for(i=projs.length-1;i>=0;i--){
    var q=projs[i];
    if(overlap(b,{x:q.x-7,y:q.y-7,w:14,h:14})){
      projs.splice(i,1); SFX.hit(); burst(q.x,q.y,8,PAL.leaf,2);
      if(p.atkDir==='down'){ p.vy=-11.6; p.jumps=1; addChain(); }
    }
  }
}
function killFoe(f){
  f.dead=true; SFX.kill(); shake=Math.max(shake,5); freeze=Math.max(freeze,4);
  burst(f.x+f.w/2,f.y+f.h/2,20,PAL.spore,3);
  var n=2+Math.floor(Math.random()*3);
  for(var i=0;i<n;i++) drops.push({x:f.x+f.w/2,y:f.y+f.h/2,vx:(Math.random()-0.5)*4.4,vy:-2-Math.random()*3.4,l:600});
}
function hurt(dmg,srcX){
  var p=player;
  if(p.inv>0||state!=='play') return;
  p.hp-=dmg; p.inv=96; flash=14; shake=Math.max(shake,7);
  p.vx=(p.x+p.w/2<srcX?-1:1)*6; p.vy=-6; p.climb=false; p.dashT=0;
  SFX.hurt(); burst(p.x+p.w/2,p.y+p.h/2,12,PAL.danger,2.4);
  updHUD();
  if(p.hp<=0) die();
}
function die(){
  if(state!=='play') return;
  deaths++; state='dead'; fade=0; SFX.die();
  burst(player.x+player.w/2,player.y+player.h/2,26,PAL.cream2,3);
  shake=Math.max(shake,9);
}
function respawn(){
  var p=player;
  p.x=checkpoint.x-p.w/2; p.y=checkpoint.y-p.h;
  p.px=p.x; p.py=p.y; p.vx=0; p.vy=0; p.hp=p.max; p.inv=80; p.dashT=0; p.climb=false;
  chain=0; chainT=0; $('chain').classList.remove('on');
  if(DIFF[diff].rev) for(var i=0;i<foes.length;i++){
    var f=foes[i];
    if(f.dead){ f.dead=false; f.hp=f.mhp; f.x=f.hx-f.w/2; f.y=f.hy-f.h; f.vx=0; f.vy=0; }
  }
  projs.length=0;
  cam.x=clamp(p.x-VW/cam.z/2,0,Math.max(0,W-VW/cam.z));
  cam.y=clamp(p.y-VH/cam.z/2,0,Math.max(0,H-VH/cam.z));
  cam.px=cam.x; cam.py=cam.y;
  state='play'; updHUD();
}
function updFoes(){
  var p=player,i;
  for(i=0;i<foes.length;i++){
    var f=foes[i];
    if(f.dead) continue;
    if(f.flash>0) f.flash--;
    f.anim++;
    var dx=(p.x+p.w/2)-(f.x+f.w/2),dy=(p.y+p.h/2)-(f.y+f.h/2);
    var d=Math.sqrt(dx*dx+dy*dy);
    if(d>1500) continue;
    if(f.t==='crawl'||f.t==='hop'){
      f.vy=Math.min(f.vy+GRAV,MAXFALL);
      if(f.t==='crawl'){
        if(d<250){ f.face=dx>0?1:-1; f.vx=lerp(f.vx,f.face*2.3,0.1); }
        else{
          f.vx=lerp(f.vx,f.face*1.15,0.08);
          var ah={x:f.x+(f.face>0?f.w+2:-4),y:f.y+f.h+2,w:2,h:4},gr=false;
          boxTile(ah,function(tx,ty,c){ if(c==='#'||c==='=') gr=true; });
          if(!gr&&f.ground) f.face*=-1;
        }
      }else{
        if(f.ground){
          f.vx*=0.82;
          f.tt--;
          if(f.st===0&&d<300&&f.tt<=0){ f.st=1; f.tt=26; f.face=dx>0?1:-1; }
          else if(f.st===1&&f.tt<=0){
            f.vy=-9.4; f.vx=f.face*3.0; f.st=0; f.tt=70; SFX.jump();
            burst(f.x+f.w/2,f.y+f.h,8,PAL.cream3,1.6);
          }
        }
      }
      var before=f.vx;
      f.ground=false;
      moveAxis(f,f.vx,f.vy);
      if(f.wall){ f.face*=-1; f.vx=0; }
      else if(f.t==='crawl'&&Math.abs(f.vx)<0.2&&Math.abs(before)>0.5) f.face*=-1;
    }else if(f.t==='fly'){
      f.ph+=0.03;
      if(f.st===0){
        var tx2=f.hx+Math.cos(f.ph)*80,ty2=f.hy-40+Math.sin(f.ph*1.4)*30;
        f.vx=lerp(f.vx,(tx2-f.x-f.w/2)*0.05,0.14);
        f.vy=lerp(f.vy,(ty2-f.y-f.h/2)*0.05,0.14);
        if(f.tt>0) f.tt--;
        if(d<230&&f.tt<=0){ f.st=1; f.tt=34; f.tx=p.x+p.w/2; f.ty=p.y+p.h/2; }
      }else if(f.st===1){
        f.vx*=0.86; f.vy*=0.86; f.tt--;
        if(f.tt<=0){
          f.st=2;
          var a=Math.atan2(f.ty-(f.y+f.h/2),f.tx-(f.x+f.w/2));
          f.vx=Math.cos(a)*4.4; f.vy=Math.sin(a)*4.4; f.tt=44; SFX.dive();
        }
      }else{ f.tt--; f.vy+=0.06; if(f.tt<=0||f.wall){ f.st=0; f.tt=90; } }
      f.vx+=windAt(f.x,f.y)*0.03;
      f.ground=false;
      moveAxis(f,f.vx,f.vy);
      if(f.wall){ f.vx*=-0.5; f.st=0; f.tt=60; }
      if(Math.abs(f.vx)>0.2) f.face=f.vx>0?1:-1;
    }else{
      f.vy=Math.min(f.vy+GRAV,MAXFALL); f.vx*=0.8;
      f.ground=false; moveAxis(f,f.vx,f.vy);
      f.face=dx>0?1:-1;
      if(d<440){
        f.tt--;
        if(f.tt<=0&&f.st===0){ f.st=1; f.tt=30; }
        else if(f.tt<=0&&f.st===1){
          var a2=Math.atan2(dy,dx);
          projs.push({x:f.x+f.w/2+f.face*10,y:f.y+14,vx:Math.cos(a2)*3.6,vy:Math.sin(a2)*3.6-0.6,l:200});
          f.st=0; f.tt=124; SFX.spit();
        }
      }else{ f.tt=Math.max(f.tt,20); f.st=0; }
    }
    if(overlap({x:f.x+5,y:f.y+5,w:f.w-10,h:f.h-10},p)&&p.inv<=0&&p.dashT<=0) hurt(DIFF[diff].dmg,f.x+f.w/2);
    if(p.dashT>0&&overlap(f,p)&&p.hitList.indexOf(f)<0){
      p.hitList.push(f); f.hp-=1; f.flash=8;
      burst(f.x+f.w/2,f.y+f.h/2,8,PAL.spore,2);
      if(f.hp<=0) killFoe(f);
    }
  }
  for(i=projs.length-1;i>=0;i--){
    var q=projs[i];
    q.vy+=0.05; q.vx+=windAt(q.x,q.y)*0.012; q.x+=q.vx; q.y+=q.vy; q.l--;
    if(q.l<=0||solidPx(q.x,q.y)){ burst(q.x,q.y,6,PAL.leaf,1.6); projs.splice(i,1); continue; }
    if(overlap({x:q.x-7,y:q.y-7,w:14,h:14},p)&&p.inv<=0){ hurt(DIFF[diff].dmg,q.x); projs.splice(i,1); }
  }
  for(i=drops.length-1;i>=0;i--){
    var dr=drops[i];
    dr.vy=Math.min(dr.vy+0.42,10); dr.x+=dr.vx; dr.y+=dr.vy; dr.vx*=0.97; dr.l--;
    if(solidPx(dr.x,dr.y+4)){ dr.y=Math.floor((dr.y+4)/T)*T-4; dr.vy*=-0.34; dr.vx*=0.7; }
    var px2=p.x+p.w/2,py2=p.y+p.h/2;
    var dd=Math.sqrt((px2-dr.x)*(px2-dr.x)+(py2-dr.y)*(py2-dr.y));
    if(dd<100){ dr.vx+=(px2-dr.x)*0.045; dr.vy+=(py2-dr.y)*0.045; }
    if(dd<22||dr.l<=0){
      if(dd<22){ sporeCount++; SFX.spore(); updHUD(); burst(dr.x,dr.y,5,PAL.spore,1.4); }
      drops.splice(i,1);
    }
  }
  for(i=0;i<bouncers.length;i++) bouncers[i].sq*=0.86;
}
function updParts(){
  var i;
  for(i=parts.length-1;i>=0;i--){
    var p=parts[i];
    p.px=p.x; p.py=p.y;
    p.vx+=windAt(p.x,p.y)*0.02;
    p.x+=p.vx; p.y+=p.vy; p.vy+=0.08; p.vx*=0.97; p.l--;
    if(p.l<=0){ parts.splice(i,1); POOL.push(p); }
  }
  for(i=petals.length-1;i>=0;i--){
    var q=petals[i];
    q.x+=q.vx+windAt(q.x,q.y)*0.8; q.y+=q.vy; q.rot+=0.02; q.l--;
    if(q.l<=0||q.y>H) petals.splice(i,1);
  }
}
function updCam(){
  var p=player;
  var nave=p.x>18*T&&p.x<72*T&&p.y<64*T;
  var tz=nave?0.60:(p.y>64*T?0.78:0.92);
  cam.z=lerp(cam.z,tz,0.035);
  var vw=VW/cam.z,vh=VH/cam.z;
  var lead=clamp(p.vx*16,-110,110);
  var tx=clamp(p.x+p.w/2-vw/2+lead,0,Math.max(0,W-vw));
  var ty=clamp(p.y+p.h/2-vh/2+clamp(p.vy*6,-90,110),0,Math.max(0,H-vh));
  cam.x=lerp(cam.x,tx,0.10); cam.y=lerp(cam.y,ty,0.10);
}

/* ---------------- звук ---------------- */
var A={ctx:null,master:null,on:true,nb:null,ready:false,wg:null};
function aInit(){
  if(A.ctx) return;
  var AC=window.AudioContext||window.webkitAudioContext;
  if(!AC) return;
  try{ A.ctx=new AC(); }catch(e){ return; }
  try{
    A.master=A.ctx.createGain(); A.master.gain.value=A.on?0.55:0; A.master.connect(A.ctx.destination);
    var len=Math.floor(A.ctx.sampleRate*1.5);
    A.nb=A.ctx.createBuffer(1,len,A.ctx.sampleRate);
    var d=A.nb.getChannelData(0);
    for(var i=0;i<len;i++) d[i]=Math.random()*2-1;
    var lp=A.ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=780;
    var dg=A.ctx.createGain(); dg.gain.value=0.07;
    lp.connect(dg); dg.connect(A.master);
    var roots=[130.8,196,261.6,392];
    for(var k=0;k<roots.length;k++){
      var o=A.ctx.createOscillator(); o.type=k>1?'sine':'triangle'; o.frequency.value=roots[k];
      var g=A.ctx.createGain(); g.gain.value=k>1?0.12:0.2;
      o.connect(g); g.connect(lp); o.start();
      var l=A.ctx.createOscillator(); l.type='sine'; l.frequency.value=0.03+k*0.017;
      var lg=A.ctx.createGain(); lg.gain.value=1.1+k*0.6;
      l.connect(lg); lg.connect(o.frequency); l.start();
    }
    var src=A.ctx.createBufferSource(); src.buffer=A.nb; src.loop=true;
    var bp=A.ctx.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=900; bp.Q.value=0.7;
    A.wg=A.ctx.createGain(); A.wg.gain.value=0.03;
    src.connect(bp); bp.connect(A.wg); A.wg.connect(A.master); src.start();
    var wl=A.ctx.createOscillator(); wl.type='sine'; wl.frequency.value=0.06;
    var wlg=A.ctx.createGain(); wlg.gain.value=420;
    wl.connect(wlg); wlg.connect(bp.frequency); wl.start();
    A.ready=true;
  }catch(e){}
}
function aResume(){ try{ if(A.ctx&&A.ctx.state==='suspended') A.ctx.resume(); }catch(e){} }
function tone(f0,f1,dur,type,vol,delay){
  if(!A.ctx||!A.on) return;
  try{
    var t=A.ctx.currentTime+(delay||0);
    var o=A.ctx.createOscillator(),g=A.ctx.createGain();
    o.type=type||'sine';
    o.frequency.setValueAtTime(Math.max(20,f0),t);
    if(f1&&f1!==f0) o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
    g.gain.setValueAtTime(0.0001,t);
    g.gain.linearRampToValueAtTime(vol,t+0.008);
    g.gain.exponentialRampToValueAtTime(0.0005,t+dur);
    o.connect(g); g.connect(A.master); o.start(t); o.stop(t+dur+0.03);
  }catch(e){}
}
function nz(dur,vol,f0,f1,q){
  if(!A.ctx||!A.on||!A.nb) return;
  try{
    var t=A.ctx.currentTime;
    var s=A.ctx.createBufferSource(); s.buffer=A.nb;
    var bp=A.ctx.createBiquadFilter(); bp.type='bandpass'; bp.Q.value=q||1.4;
    bp.frequency.setValueAtTime(f0,t);
    bp.frequency.exponentialRampToValueAtTime(Math.max(40,f1),t+dur);
    var g=A.ctx.createGain();
    g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.0004,t+dur);
    s.connect(bp); bp.connect(g); g.connect(A.master); s.start(t); s.stop(t+dur+0.02);
  }catch(e){}
}
var lastRustle=0,lastDrip=0;
var SFX={
  jump:function(){ tone(320,600,0.13,'triangle',0.13); },
  djump:function(){ tone(460,820,0.16,'sine',0.14); nz(0.16,0.06,1100,2600); },
  dash:function(){ nz(0.24,0.15,2400,320,0.9); tone(200,110,0.18,'sine',0.06); },
  slash:function(){ nz(0.1,0.12,2800,800,1.9); tone(820,340,0.08,'triangle',0.05); },
  hit:function(){ nz(0.1,0.17,1500,280,1.2); tone(220,120,0.1,'square',0.08); },
  kill:function(){ nz(0.26,0.16,1000,140,0.8); tone(170,70,0.28,'sine',0.09); },
  hurt:function(){ tone(360,80,0.34,'sawtooth',0.16); nz(0.24,0.11,760,180); },
  spore:function(){ tone(940,1580,0.09,'sine',0.09); },
  bounce:function(){ tone(260,760,0.16,'triangle',0.13); },
  spit:function(){ nz(0.14,0.09,700,1500,1.2); tone(300,520,0.1,'square',0.05); },
  dive:function(){ tone(700,300,0.16,'sawtooth',0.06); },
  splash:function(){ nz(0.34,0.13,1800,420,0.7); tone(520,220,0.2,'sine',0.05); },
  drip:function(){ if(tick-lastDrip<24) return; lastDrip=tick; tone(1200,600,0.09,'sine',0.05); },
  rustle:function(){ if(tick-lastRustle<10) return; lastRustle=tick; nz(0.13,0.045,2600,1200,0.6); },
  lamp:function(){ var n=[523,659,784,1046]; for(var i=0;i<4;i++) tone(n[i],n[i],0.7,'sine',0.1,i*0.08); nz(0.5,0.05,600,2400,0.7); },
  fire:function(){ var n=[294,370,440,587]; for(var i=0;i<4;i++) tone(n[i],n[i],0.55,'sine',0.08,i*0.09); },
  die:function(){ var n=[494,392,311,208,131]; for(var i=0;i<5;i++) tone(n[i],n[i]*0.7,0.42,'triangle',0.12,i*0.13); },
  win:function(){ var n=[294,370,440,587,740,880,1174]; for(var i=0;i<7;i++) tone(n[i],n[i],0.8,'triangle',0.11,i*0.12); },
  ui:function(){ tone(700,940,0.05,'sine',0.06); },
  chain:function(n){ var f=440*Math.pow(1.0595,Math.min(24,n*3)); tone(f,f*1.5,0.16,'triangle',0.11); }
};

/* ---------------- рендер ---------------- */
var IAL=0;
function applyViewport(){
  var w=Math.max(320,window.innerWidth||960),h=Math.max(240,window.innerHeight||540);
  var ar=w/h; if(ar<1.2) ar=1.2;
  var vw,vh;
  if(ar<=1440/540){ vh=540; vw=Math.round(540*ar); } else { vw=1440; vh=Math.round(1440/ar); }
  VW=clamp(vw,640,1440); VH=clamp(vh,320,540);
  RS=clamp(Math.sqrt(PIXEL*QUAL*QUAL/(VW*VH)),0.5,1.4);
  var bw=Math.max(2,Math.round(VW*RS)),bh=Math.max(2,Math.round(VH*RS));
  if(cv.width!==bw||cv.height!==bh){ cv.width=bw; cv.height=bh; }
  ctx.imageSmoothingEnabled=true;
  $('rot').classList.toggle('on',h>w*1.15&&w<820);
  layoutPad();
}
function drawSky(g){
  var q=g.createLinearGradient(0,0,0,VH);
  q.addColorStop(0,'#bfe3f2'); q.addColorStop(0.42,'#e9efd8'); q.addColorStop(1,'#f6f1d9');
  g.fillStyle=q; g.fillRect(0,0,VW,VH);
  var sx=(1900-cam.x*0.15)*cam.z,sy=(120-cam.y*0.15)*cam.z;
  var rg=g.createRadialGradient(sx,sy,4,sx,sy,320*cam.z);
  rg.addColorStop(0,'rgba(255,250,222,.95)'); rg.addColorStop(0.3,'rgba(255,240,190,.42)'); rg.addColorStop(1,'rgba(255,240,190,0)');
  g.fillStyle=rg; g.fillRect(0,0,VW,VH);
  g.fillStyle='rgba(255,252,235,.9)'; ell(g,sx,sy,44*cam.z,44*cam.z); g.fill();
  for(var i=0;i<8;i++){
    var cx=(((i*397+tick*0.16*(1+wind.g))%(W+800))-300-cam.x*0.12)*cam.z;
    var cy=(70+((i*53)%170)-cam.y*0.12)*cam.z;
    g.fillStyle='rgba(255,255,255,'+(0.28+(i%3)*0.12)+')';
    for(var k=0;k<5;k++){
      ell(g,cx+(k-2)*32*cam.z,cy+Math.sin(k*1.3)*7*cam.z,(42-Math.abs(k-2)*7)*cam.z,(20-Math.abs(k-2)*3)*cam.z);
      g.fill();
    }
  }
}
function drawStrip(g,img,p,alpha,sway){
  if(!img) return;
  g.globalAlpha=alpha;
  g.drawImage(img,(-cam.x*p)*cam.z,(-cam.y*p)*cam.z+(sway||0),W*cam.z,H*cam.z);
  g.globalAlpha=1;
}
function drawTerrain(g){
  var vw=VW/cam.z,vh=VH/cam.z;
  var c0=Math.max(0,Math.floor(cam.x/CH)),c1=Math.min(CXN-1,Math.floor((cam.x+vw)/CH));
  var r0=Math.max(0,Math.floor(cam.y/CH)),r1=Math.min(CYN-1,Math.floor((cam.y+vh)/CH));
  for(var r=r0;r<=r1;r++) for(var c=c0;c<=c1;c++){
    var ci=r*CXN+c,img=CHUNK[ci];
    if(img){ g.drawImage(img,c*CH,r*CH); CUSE[ci]=frameNo; }
    else{
      var list=cellsInChunk(c*CH,r*CH);
      fillPath(g,list);
      g.fillStyle=EARTH?g.createPattern(EARTH,'repeat'):PAL.earth1;
      g.fill();
      g.strokeStyle=PAL.ink; g.lineWidth=3; strokePath(g,list); g.stroke();
    }
  }
}
function drawWater(g){
  var t=tick*0.03,amp=1.1+wind.g*2.4;
  g.save();
  g.beginPath(); g.rect(WATER.x,WATER.y-6,WATER.w,WATER.h+8); g.clip();
  var q=g.createLinearGradient(0,WATER.y,0,WATER.y+WATER.h);
  q.addColorStop(0,'rgba(196,238,228,.58)'); q.addColorStop(0.35,'rgba(88,164,148,.66)'); q.addColorStop(1,'rgba(20,52,48,.86)');
  g.fillStyle=q; g.fillRect(WATER.x,WATER.y-6,WATER.w,WATER.h+8);
  g.globalCompositeOperation='lighter';
  for(var s=0;s<SHAFTS.length;s++){
    var sh=SHAFTS[s];
    var rx=sh.x0+sh.skew*(WATER.y-sh.y);
    if(rx>WATER.x-160&&rx<WATER.x+WATER.w+160){
      g.fillStyle='rgba(255,246,214,.10)';
      g.fillRect(rx-40,WATER.y,150,WATER.h);
    }
  }
  g.globalCompositeOperation='source-over';
  g.strokeStyle='rgba(232,255,246,.6)'; g.lineWidth=2;
  g.beginPath();
  for(var x=0;x<=WATER.w;x+=8) g.lineTo(WATER.x+x,WATER.y+Math.sin(x*0.055+t*1.6)*amp);
  g.stroke();
  g.strokeStyle='rgba(255,255,255,.16)'; g.lineWidth=1.4;
  for(var i=0;i<5;i++){
    var y=WATER.y+12+i*11;
    g.beginPath();
    for(var x2=0;x2<=WATER.w;x2+=10) g.lineTo(WATER.x+x2,y+Math.sin(x2*0.05+t*1.3+i)*amp*0.8);
    g.stroke();
  }
  for(var r=0;r<ripples.length;r++){
    var rp=ripples[r],a=clamp(rp.l/70,0,1);
    g.strokeStyle='rgba(226,255,246,'+(a*0.55).toFixed(3)+')'; g.lineWidth=1.6;
    ell(g,rp.x,rp.y+2,rp.r,rp.r*0.28); g.stroke();
  }
  for(var d=0;d<drops2.length;d++){
    var dr=drops2[d];
    g.fillStyle='rgba(226,255,246,'+clamp(dr.l/40,0,1)*0.8+')';
    ell(g,dr.x,dr.y,2,2.6); g.fill();
  }
  g.restore();
}
function drawVines(g){
  var vw=VW/cam.z,vh=VH/cam.z;
  for(var i=0;i<vines.length;i++){
    var v=vines[i];
    if(v.ax<cam.x-200||v.ax>cam.x+vw+200) continue;
    if(v.ay>cam.y+vh+200||v.ay+v.seg*v.n<cam.y-200) continue;
    g.lineCap='round'; g.lineJoin='round';
    g.strokeStyle=PAL.ink; g.lineWidth=v.w+2.6;
    g.beginPath(); g.moveTo(v.pts[0].x,v.pts[0].y);
    for(var j=1;j<v.n-1;j++){
      var mx=(v.pts[j].x+v.pts[j+1].x)/2,my=(v.pts[j].y+v.pts[j+1].y)/2;
      g.quadraticCurveTo(v.pts[j].x,v.pts[j].y,mx,my);
    }
    g.lineTo(v.pts[v.n-1].x,v.pts[v.n-1].y); g.stroke();
    g.strokeStyle=v.climb?PAL.moss:PAL.bark2; g.lineWidth=v.w;
    g.stroke();
    g.strokeStyle=v.climb?PAL.moss3:rgba(PAL.fiber,0.6); g.lineWidth=Math.max(1,v.w*0.34);
    g.stroke();
    for(var k=1;k<v.n;k++){
      var p=v.pts[k],pp=v.pts[k-1];
      var ang=Math.atan2(p.y-pp.y,p.x-pp.x);
      var dir=k%2?1:-1;
      g.save(); g.translate(p.x,p.y); g.rotate(ang+dir*0.7);
      var lq=g.createLinearGradient(0,0,v.climb?11:8,0);
      lq.addColorStop(0,PAL.moss); lq.addColorStop(1,v.climb?PAL.leaf:PAL.moss3);
      g.fillStyle=lq; ell(g,v.climb?7:5,0,v.climb?9:6,v.climb?4.4:3); g.fill();
      g.strokeStyle=rgba(PAL.ink,0.75); g.lineWidth=1.2; ell(g,v.climb?7:5,0,v.climb?9:6,v.climb?4.4:3); g.stroke();
      g.restore();
      if(v.climb&&k%3===0){ g.fillStyle=rgba(PAL.spore,0.75); ell(g,p.x,p.y,2.6,2.6); g.fill(); }
    }
  }
}
function drawPlants(g){
  var vw=VW/cam.z,vh=VH/cam.z;
  for(var i=0;i<plants.length;i++){
    var p=plants[i];
    if(p.x<cam.x-70||p.x>cam.x+vw+70||p.y<cam.y-110||p.y>cam.y+vh+70) continue;
    var b=p.bend+Math.sin(tick*0.05+p.ph)*0.03;
    if(p.k===0){
      g.lineCap='round';
      for(var k=0;k<p.n;k++){
        var ox=(k-1)*3.4,L=p.L*(0.75+0.25*((k*7)%3)/2);
        var tipx=p.x+ox+b*L*1.5,tipy=p.y-L;
        g.strokeStyle=k%2?PAL.moss2:PAL.moss3; g.lineWidth=2.4;
        g.beginPath(); g.moveTo(p.x+ox,p.y);
        g.quadraticCurveTo(p.x+ox+b*L*0.5,p.y-L*0.6,tipx,tipy); g.stroke();
        g.fillStyle=rgba(PAL.leaf2,0.5); ell(g,tipx,tipy,1.5,2.2); g.fill();
      }
    }else{
      g.save(); g.translate(p.x,p.y); g.rotate(b*0.55); g.lineCap='round';
      for(var f=0;f<p.n;f++){
        var a=-Math.PI/2+(f-(p.n-1)/2)*0.38;
        var ex=Math.cos(a)*p.L,ey=Math.sin(a)*p.L;
        var cx2=Math.cos(a)*p.L*0.4+b*p.L*0.5,cy2=Math.sin(a)*p.L*0.6;
        g.strokeStyle=f%2?PAL.moss:PAL.moss2; g.lineWidth=Math.max(2,p.L*0.055);
        g.beginPath(); g.moveTo(0,0); g.quadraticCurveTo(cx2,cy2,ex+b*p.L*0.35,ey); g.stroke();
        for(var t=1;t<=4;t++){
          var u=t/4;
          var lx=lerp(lerp(0,cx2,u),lerp(cx2,ex+b*p.L*0.35,u),u);
          var ly=lerp(lerp(0,cy2,u),lerp(cy2,ey,u),u);
          g.fillStyle=t%2?PAL.moss3:PAL.moss2;
          g.save(); g.translate(lx,ly); g.rotate(a+b*0.4);
          ell(g,0,0,p.L*0.13*(1-u*0.5),p.L*0.05*(1-u*0.4)); g.fill(); g.restore();
        }
      }
      g.restore();
    }
  }
}
function drawLeaves(g){
  for(var i=0;i<leaves.length;i++){
    var l=leaves[i];
    g.save(); g.translate(l.x,l.y); g.rotate(l.rot);
    g.globalAlpha=l.set>0?clamp(l.set/90,0,1):1;
    g.fillStyle=l.c; ell(g,0,0,l.s*1.9,l.s*0.8); g.fill();
    g.strokeStyle=rgba(PAL.ink,0.4); g.lineWidth=0.9;
    g.beginPath(); g.moveTo(-l.s*1.7,0); g.lineTo(l.s*1.7,0); g.stroke();
    g.restore();
  }
  g.globalAlpha=1;
}
function drawProps(g){
  var i;
  if(TRUNKIMG) for(i=0;i<TRUNKS.length;i++){
    var tr=TRUNKS[i];
    g.drawImage(TRUNKIMG.c,tr.x-tr.w/2,tr.base-tr.h+10,tr.w,tr.h);
  }
  for(i=0;i<bouncers.length;i++){
    var b=bouncers[i],sq=b.sq,cx=b.x+16,cy=b.y+20+sq*5;
    g.fillStyle='rgba(0,0,0,.24)'; ell(g,cx,b.y+29,15,4); g.fill();
    g.fillStyle=PAL.cream2; rr(g,cx-4,cy,8,14-sq*5,3); g.fill();
    g.strokeStyle=PAL.ink; g.lineWidth=2; rr(g,cx-4,cy,8,14-sq*5,3); g.stroke();
    var rx=15+sq*4,ry=9-sq*3;
    var q=g.createRadialGradient(cx-5,cy-ry*0.5,1,cx,cy,rx);
    q.addColorStop(0,PAL.cream); q.addColorStop(0.7,PAL.cream2); q.addColorStop(1,PAL.cream3);
    g.fillStyle=q; ell(g,cx,cy,rx,ry); g.fill();
    g.strokeStyle=PAL.ink; g.lineWidth=2.4; ell(g,cx,cy,rx,ry); g.stroke();
    g.fillStyle=PAL.spore; ell(g,cx-6,cy-2,2.6,2); g.fill(); ell(g,cx+4,cy-3,2.2,1.7); g.fill();
  }
  for(i=0;i<UPCOL.length;i++){
    var o=UPCOL[i],x=o[0]*T,y0=o[1]*T,y1=(o[2]+1)*T;
    var uq=g.createLinearGradient(0,y1,0,y0);
    uq.addColorStop(0,'rgba(121,242,180,.05)'); uq.addColorStop(0.5,'rgba(121,242,180,.20)'); uq.addColorStop(1,'rgba(200,255,226,.04)');
    g.fillStyle=uq; g.fillRect(x+4,y0,24,y1-y0);
    g.strokeStyle='rgba(200,255,226,.4)'; g.lineWidth=2;
    for(var k=0;k<3;k++){
      var px=x+8+k*8;
      g.beginPath();
      for(var y=y1;y>=y0;y-=18) g.lineTo(px+Math.sin(y*0.02+tick*0.05+k)*5,y);
      g.stroke();
    }
  }
  g.save(); g.translate(FIRE.x,FIRE.y);
  g.strokeStyle=PAL.ink; g.lineWidth=2;
  for(i=0;i<4;i++){
    g.save(); g.rotate((i-1.5)*0.35);
    g.fillStyle=i%2?PAL.bark2:PAL.bark; rr(g,-3,-16,6,18,3); g.fill(); g.stroke(); g.restore();
  }
  var fl=Math.sin(tick*0.14)*2+wind.g*2;
  var fq=g.createRadialGradient(0,-20,2,0,-16,20);
  fq.addColorStop(0,'#fff6d8'); fq.addColorStop(0.45,PAL.gold); fq.addColorStop(1,'rgba(232,150,60,0)');
  g.fillStyle=fq;
  g.beginPath(); g.moveTo(-9,-4);
  g.quadraticCurveTo(-6+wind.g*3,-22+fl,wind.g*4,-32-fl);
  g.quadraticCurveTo(6+wind.g*3,-22-fl,9,-4); g.closePath(); g.fill();
  g.restore();
  for(i=0;i<lamps.length;i++){
    var l=lamps[i],sway=Math.sin(tick*0.02+l.ph)*(0.6+wind.g*1.8);
    g.save(); g.translate(l.x+sway,l.y);
    g.strokeStyle=PAL.bark2; g.lineWidth=4;
    g.beginPath(); g.moveTo(-12,-52); g.lineTo(12,-52); g.stroke();
    g.strokeStyle=PAL.ink; g.lineWidth=2.4;
    g.beginPath(); g.moveTo(0,-52); g.lineTo(sway*0.4,-34); g.stroke();
    g.translate(sway*0.4,0);
    var lq=g.createRadialGradient(-4,-24,2,0,-20,18);
    if(l.lit){ lq.addColorStop(0,'#fffbe8'); lq.addColorStop(0.5,PAL.gold); lq.addColorStop(1,'#c98b2c'); }
    else { lq.addColorStop(0,'#7f9c8b'); lq.addColorStop(1,'#33473c'); }
    g.fillStyle=lq;
    g.beginPath(); g.moveTo(-13,-34); g.quadraticCurveTo(-16,-12,0,-4);
    g.quadraticCurveTo(16,-12,13,-34); g.closePath(); g.fill();
    g.strokeStyle=PAL.ink; g.lineWidth=2.6; g.stroke();
    g.fillStyle=l.lit?PAL.cream:'#4a6355'; ell(g,0,-36,7,4); g.fill();
    g.strokeStyle=PAL.ink; g.lineWidth=2; ell(g,0,-36,7,4); g.stroke();
    if(l.pulse>0) l.pulse*=0.93;
    g.restore();
  }
  for(i=0;i<spores.length;i++){
    var s=spores[i];
    if(s.got) continue;
    var bb=Math.sin(tick*0.05+s.ph)*3;
    g.fillStyle=rgba(PAL.spore,0.25); ell(g,s.x,s.y+bb,11,11); g.fill();
    var sq2=g.createRadialGradient(s.x-2,s.y+bb-2,0.5,s.x,s.y+bb,6);
    sq2.addColorStop(0,'#ffffff'); sq2.addColorStop(1,PAL.spore);
    g.fillStyle=sq2; ell(g,s.x,s.y+bb,5,5); g.fill();
  }
  for(i=0;i<drops.length;i++){
    var d=drops[i];
    g.fillStyle=rgba(PAL.spore,0.3); ell(g,d.x,d.y,7,7); g.fill();
    g.fillStyle=PAL.glow; ell(g,d.x,d.y,3,3); g.fill();
  }
}
function drawFoes(g){
  var vw=VW/cam.z,i;
  for(i=0;i<foes.length;i++){
    var f=foes[i];
    if(f.dead) continue;
    var fx=lerp(f.px,f.x,IAL),fy=lerp(f.py,f.y,IAL);
    if(fx<cam.x-180||fx>cam.x+vw+180) continue;
    var cx=fx+f.w/2,cy=fy+f.h;
    g.fillStyle='rgba(0,0,0,.22)'; ell(g,cx,cy+2,f.w*0.5,4); g.fill();
    g.strokeStyle=rgba(PAL.spore,0.25); g.lineWidth=2; ell(g,cx,cy+2,f.w*0.55,5); g.stroke();
    var fr=Math.floor(f.anim/(f.t==='fly'?5:8))%4,m=FMAP[f.t+fr];
    if(FOEA&&FOESIL&&m){
      var sc=1.15;
      g.globalAlpha=0.55;
      g.drawImage(FOESIL,m.sx,m.sy,FFW*ART,FFH*ART,cx-FFW*sc/2,cy-74*sc,FFW*sc,FFH*sc);
      g.globalAlpha=1;
      g.save();
      if(f.face<0){ g.translate(cx,0); g.scale(-1,1); g.translate(-cx,0); }
      if(f.flash>0) g.globalAlpha=0.55+0.45*Math.abs(Math.sin(f.flash));
      g.drawImage(FOEA,m.sx,m.sy,FFW*ART,FFH*ART,cx-FFW/2,cy-74,FFW,FFH);
      g.restore(); g.globalAlpha=1;
    }else{
      g.fillStyle=PAL.cream2; ell(g,cx,cy-f.h/2,f.w/2,f.h/2); g.fill();
      g.strokeStyle=PAL.ink; g.lineWidth=2.4; ell(g,cx,cy-f.h/2,f.w/2,f.h/2); g.stroke();
    }
    if(f.t==='spit'&&f.st===1){
      var a=Math.atan2(player.y+player.h/2-(fy+14),player.x+player.w/2-cx);
      g.strokeStyle=rgba(PAL.danger,0.55); g.lineWidth=2; g.setLineDash([7,7]);
      g.beginPath(); g.moveTo(cx,fy+14); g.lineTo(cx+Math.cos(a)*230,fy+14+Math.sin(a)*230); g.stroke();
      g.setLineDash([]);
    }
    if(f.t==='hop'&&f.st===1){
      g.strokeStyle=rgba(PAL.gold,0.55); g.lineWidth=2; g.setLineDash([6,6]);
      g.beginPath(); g.moveTo(cx,cy-10);
      g.quadraticCurveTo(cx+f.face*60,cy-110,cx+f.face*120,cy-10); g.stroke();
      g.setLineDash([]);
    }
    if(f.t==='fly'&&f.st===1){
      g.strokeStyle=rgba(PAL.gold,0.6); g.lineWidth=2; g.setLineDash([6,6]);
      g.beginPath(); g.moveTo(cx,cy-16); g.lineTo(f.tx,f.ty); g.stroke(); g.setLineDash([]);
    }
    if(f.hp<f.mhp){
      var w2=f.w*0.9;
      g.fillStyle='rgba(8,16,12,.6)'; g.fillRect(cx-w2/2,fy-14,w2,4);
      g.fillStyle=PAL.leaf; g.fillRect(cx-w2/2,fy-14,w2*(f.hp/f.mhp),4);
    }
  }
  for(i=0;i<projs.length;i++){
    var q=projs[i];
    g.fillStyle=rgba(PAL.leaf,0.3); ell(g,q.x,q.y,9,9); g.fill();
    var rg=g.createRadialGradient(q.x-2,q.y-2,0.5,q.x,q.y,6);
    rg.addColorStop(0,PAL.cream); rg.addColorStop(1,PAL.moss2);
    g.fillStyle=rg; ell(g,q.x,q.y,6,6); g.fill();
    g.strokeStyle=PAL.ink; g.lineWidth=1.6; ell(g,q.x,q.y,6,6); g.stroke();
  }
}
function drawPlayer(g){
  var p=player,px=lerp(p.px,p.x,IAL),py=lerp(p.py,p.y,IAL);
  var cx=px+p.w/2,cy=py+p.h;
  g.fillStyle='rgba(0,0,0,.26)'; ell(g,cx,cy+2,13,4); g.fill();
  var m=HMAP[p.pose+p.frame]||HMAP['idle0'];
  if(p.inv>0&&Math.floor(tick/4)%2===0) g.globalAlpha=0.45;
  if(HERO&&m){
    if(p.dashT>0){
      g.globalAlpha=0.3;
      g.drawImage(HERO,m.sx,m.sy,HFW*ART,HFH*ART,cx-HFW/2-p.face*14,cy-56,HFW,HFH);
      g.globalAlpha=0.85;
    }
    g.save();
    if(p.face<0){ g.translate(cx,0); g.scale(-1,1); g.translate(-cx,0); }
    g.drawImage(HERO,m.sx,m.sy,HFW*ART,HFH*ART,cx-HFW/2,cy-56,HFW,HFH);
    g.restore();
  }else{
    g.fillStyle=PAL.cream2; rr(g,cx-10,cy-42,20,42,8); g.fill();
    g.fillStyle=PAL.cream; ell(g,cx,cy-44,17,10); g.fill();
    g.strokeStyle=PAL.ink; g.lineWidth=2.4; ell(g,cx,cy-44,17,10); g.stroke();
  }
  g.globalAlpha=1;
  if(p.atkT>6){
    var b=atkBox();
    g.strokeStyle=rgba(PAL.cream,0.35); g.lineWidth=3;
    g.
