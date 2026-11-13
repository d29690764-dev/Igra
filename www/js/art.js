// www/js/art.js — НОВЫЙ ФАЙЛ. Запекание тайлсетов и пейзажных слоёв в атласы.
'use strict';
const TS=TILE*ART;
const TILES=[null,null,null],BGS=[null,null,null];
const TIDX={plat:32,spike:35,vine:37,bounce:39,up:41,gate:42,deco:43};
function cellRect(i){return{sx:(i%16)*TS,sy:Math.floor(i/16)*TS};}

function groundTile(g,mask,v,p){
 const S=TS,h=function(n){return hash2(mask*31+v*7,n)%1000/1000;};
 g.fillStyle=vgrad(g,0,0,S,p.soil1,p.soil2);g.fillRect(0,0,S,S);
 for(let i=0;i<26;i++){const x=h(i)*S,y=h(i+40)*S,r=1+h(i+80)*2.4;
  g.fillStyle=i%3?p.soil3:p.soil2;g.globalAlpha=.35+h(i+120)*.35;ell(g,x,y,r,r*.7);g.fill();}
 g.globalAlpha=1;
 for(let i=0;i<3;i++){const x=6+h(i+200)*(S-12),y=10+h(i+240)*(S-20),r=3+h(i+280)*4;
  g.fillStyle=p.soil3;ell(g,x,y,r,r*.72);g.fill();
  g.fillStyle='rgba(255,255,255,.14)';ell(g,x-r*.25,y-r*.3,r*.5,r*.3);g.fill();
  g.strokeStyle='rgba(0,0,0,.28)';g.lineWidth=1.2;ell(g,x,y,r,r*.72);g.stroke();}
 if(mask&1){
  const gh=S*.30;
  g.fillStyle=vgrad(g,0,0,gh,p.grass2,p.grass1);
  g.beginPath();g.moveTo(0,0);g.lineTo(S,0);g.lineTo(S,gh*.7);
  for(let x=S;x>=0;x-=S/8)g.lineTo(x,gh*(.55+h(x+300)*.6));
  g.closePath();g.fill();
  g.fillStyle=p.grass3;
  for(let i=0;i<11;i++){const x=2+i*(S-4)/10,bh=4+h(i+340)*9;
   g.beginPath();g.moveTo(x-2,gh*.5);g.quadraticCurveTo(x+(h(i+380)-.5)*5,gh*.5-bh,x+1,gh*.5-bh-1);
   g.quadraticCurveTo(x+2,gh*.5-bh*.4,x+2.5,gh*.5);g.closePath();g.fill();}
  g.fillStyle='rgba(255,255,255,.20)';g.fillRect(0,0,S,2);
  if(h(500)>.62){const fx=S*(.2+h(510)*.6);
   g.fillStyle=p.accent;ell(g,fx,3,3,3);g.fill();g.fillStyle=PAL.cream;ell(g,fx,3,1.3,1.3);g.fill();}
  g.strokeStyle=PAL.ink;g.lineWidth=2.4;g.beginPath();g.moveTo(0,1);g.lineTo(S,1);g.stroke();
 }
 if(mask&8){g.fillStyle='rgba(0,0,0,.30)';g.fillRect(0,0,5,S);g.fillStyle=PAL.ink;g.fillRect(0,0,2.6,S);
  g.fillStyle=p.grass1;g.globalAlpha=.5;for(let y=4;y<S;y+=11)g.fillRect(2,y,3,6);g.globalAlpha=1;}
 if(mask&2){g.fillStyle='rgba(0,0,0,.30)';g.fillRect(S-5,0,5,S);g.fillStyle=PAL.ink;g.fillRect(S-2.6,0,2.6,S);
  g.fillStyle=p.grass1;g.globalAlpha=.5;for(let y=8;y<S;y+=11)g.fillRect(S-5,y,3,6);g.globalAlpha=1;}
 if(mask&4){g.fillStyle=PAL.ink;g.fillRect(0,S-2.6,S,2.6);
  g.strokeStyle=p.soil3;g.lineWidth=2;
  for(let i=0;i<4;i++){const x=6+i*(S-12)/3,l=5+h(i+600)*11;
   g.beginPath();g.moveTo(x,S-3);g.quadraticCurveTo(x+3,S-3+l*.6,x-1,S-3+l);g.stroke();}}
 if(!(mask&1)&&!(mask&4)&&h(700)>.7){g.strokeStyle='rgba(0,0,0,.22)';g.lineWidth=1.6;
  g.beginPath();g.moveTo(0,S*.4);g.bezierCurveTo(S*.3,S*.3,S*.6,S*.6,S,S*.45);g.stroke();}
}
function platTile(g,v,p){const S=TS;
 g.fillStyle=vgrad(g,0,4,S*.42,PAL.bark3,PAL.bark);
 rr(g,1,5,S-2,S*.40,7);g.fill();
 g.strokeStyle=PAL.ink;g.lineWidth=2.6;rr(g,1,5,S-2,S*.40,7);g.stroke();
 g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=1.4;
 for(let i=0;i<4;i++){const y=9+i*4;g.beginPath();g.moveTo(4,y);g.bezierCurveTo(S*.3,y-2,S*.6,y+2,S-4,y);g.stroke();}
 g.fillStyle=p.grass2;g.beginPath();g.moveTo(2,7);
 for(let x=2;x<=S-2;x+=4)g.lineTo(x,5+Math.sin(x*.6+v)*1.6);
 g.lineTo(S-2,10);g.lineTo(2,10);g.closePath();g.fill();
 g.fillStyle=p.grass3;for(let i=0;i<6;i++){const x=4+i*(S-8)/5;g.fillRect(x,3+(i%2),2,3);}
 g.fillStyle=p.grass1;ell(g,S*.2+v*4,S*.44,5,3.4);g.fill();ell(g,S*.72-v*3,S*.46,4,3);g.fill();
 g.fillStyle=PAL.ink;g.globalAlpha=.35;g.fillRect(2,S*.44,S-4,2);g.globalAlpha=1;}
function spikeTile(g,v,p){const S=TS;
 g.fillStyle=p.soil2;rr(g,0,S*.72,S,S*.28,4);g.fill();
 for(let i=0;i<3;i++){const bx=4+i*(S-8)/3,w=(S-10)/3;
  const grd=g.createLinearGradient(bx,S*.75,bx+w*.5,S*.1);
  grd.addColorStop(0,PAL.cream3);grd.addColorStop(.6,PAL.cream);grd.addColorStop(1,p.accent);
  g.fillStyle=grd;g.beginPath();g.moveTo(bx,S*.78);g.lineTo(bx+w*.5,S*(.10+v*.05));g.lineTo(bx+w,S*.78);g.closePath();g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=2;g.stroke();
  g.fillStyle='rgba(255,255,255,.5)';g.beginPath();g.moveTo(bx+w*.42,S*.7);g.lineTo(bx+w*.5,S*.2);g.lineTo(bx+w*.56,S*.7);g.closePath();g.fill();}}
function vineTile(g,v,p){const S=TS;
 g.strokeStyle=p.grass1;g.lineWidth=7;g.beginPath();
 g.moveTo(S*.5+Math.sin(v)*3,0);g.bezierCurveTo(S*.5+7,S*.35,S*.5-7,S*.65,S*.5+Math.cos(v)*3,S);g.stroke();
 g.strokeStyle=p.grass3;g.lineWidth=2.6;g.beginPath();
 g.moveTo(S*.5-1+Math.sin(v)*3,0);g.bezierCurveTo(S*.5+5,S*.35,S*.5-9,S*.65,S*.5-1+Math.cos(v)*3,S);g.stroke();
 for(let i=0;i<3;i++){const y=S*(.18+i*.32),s=i%2?1:-1;
  g.fillStyle=p.grass2;ell(g,S*.5+s*8,y,7,4);g.save();g.translate(S*.5+s*8,y);g.rotate(s*.5);
  ell(g,0,0,7,3.6);g.fill();g.restore();
  g.strokeStyle=PAL.ink;g.lineWidth=1.4;g.save();g.translate(S*.5+s*8,y);g.rotate(s*.5);ell(g,0,0,7,3.6);g.stroke();g.restore();}
 g.fillStyle=p.accent;ell(g,S*.5,S*.5,2.4,2.4);g.fill();}
function bounceTile(g,sq,p){const S=TS,cy=S*(.62+sq*.14);
 g.fillStyle=PAL.cream2;rr(g,S*.40,cy,S*.20,S*.36-sq*6,4);g.fill();
 g.strokeStyle=PAL.ink;g.lineWidth=2.2;rr(g,S*.40,cy,S*.20,S*.36-sq*6,4);g.stroke();
 const rx=S*(.44+sq*.10),ry=S*(.26-sq*.10);
 const grd=g.createRadialGradient(S*.4,cy-ry*.5,2,S*.5,cy,rx);
 grd.addColorStop(0,PAL.cream);grd.addColorStop(1,PAL.cream3);
 g.fillStyle=grd;ell(g,S*.5,cy,rx,ry);g.fill();
 g.strokeStyle=PAL.ink;g.lineWidth=2.6;ell(g,S*.5,cy,rx,ry);g.stroke();
 g.fillStyle=p.accent;[[.32,-.3],[.62,-.45],[.5,-.05],[.75,-.15]].forEach(function(s){
  ell(g,S*(.5+s[0]-.5),cy+ry*s[1],3.4,2.6);g.fill();});
 g.fillStyle='rgba(255,255,255,.45)';ell(g,S*.38,cy-ry*.5,rx*.28,ry*.22);g.fill();}
function upTile(g,p){const S=TS;const grd=g.createLinearGradient(0,S,0,0);
 grd.addColorStop(0,'rgba(121,242,180,.05)');grd.addColorStop(.5,'rgba(121,242,180,.22)');grd.addColorStop(1,'rgba(200,255,226,.05)');
 g.fillStyle=grd;g.fillRect(S*.16,0,S*.68,S);
 g.strokeStyle='rgba(200,255,226,.5)';g.lineWidth=2;
 for(let i=0;i<3;i++){g.beginPath();const x=S*(.3+i*.2);
  g.moveTo(x,S);g.bezierCurveTo(x+8,S*.66,x-8,S*.33,x,S);g.stroke();}}
function gateTile(g,p){const S=TS;
 g.fillStyle='rgba(62,125,76,.42)';g.fillRect(S*.1,0,S*.8,S);
 g.strokeStyle=p.accent;g.lineWidth=2.4;
 for(let i=0;i<4;i++){g.beginPath();g.moveTo(S*.14,i*S/4+4);g.lineTo(S*.86,i*S/4+4);g.stroke();}
 g.strokeStyle=PAL.cream;g.lineWidth=2;g.strokeRect(S*.1,1,S*.8,S-2);
 g.fillStyle=p.accent;ell(g,S*.5,S*.5,4,6);g.fill();}
function decoTile(g,k,p){const S=TS;
 if(k===0){for(let i=0;i<3;i++){const x=S*(.28+i*.22),hgt=S*(.22+ (i%2)*.12);
  g.fillStyle=PAL.cream2;rr(g,x-2,S-hgt,4,hgt,2);g.fill();
  g.fillStyle=i%2?p.accent:PAL.cream;ell(g,x,S-hgt,6,4);g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=1.4;ell(g,x,S-hgt,6,4);g.stroke();}}
 else if(k===1){g.strokeStyle=p.grass2;g.lineWidth=2.4;
  for(let i=0;i<5;i++){const a=-Math.PI/2+(i-2)*.34;g.beginPath();g.moveTo(S*.5,S);
   g.quadraticCurveTo(S*.5+Math.cos(a)*10,S*.6,S*.5+Math.cos(a)*20,S*.34+Math.abs(i-2)*4);g.stroke();}}
 else if(k===2){g.fillStyle=p.soil3;ell(g,S*.5,S*.82,S*.24,S*.16);g.fill();
  g.fillStyle='rgba(255,255,255,.16)';ell(g,S*.44,S*.77,S*.12,S*.07);g.fill();
  g.strokeStyle=PAL.ink;g.lineWidth=1.6;ell(g,S*.5,S*.82,S*.24,S*.16);g.stroke();}
 else if(k===3){g.strokeStyle=p.grass1;g.lineWidth=2;g.beginPath();g.moveTo(S*.5,S);g.lineTo(S*.5,S*.5);g.stroke();
  g.fillStyle=PAL.gold;for(let i=0;i<5;i++){const a=i/5*TAU;ell(g,S*.5+Math.cos(a)*5,S*.46+Math.sin(a)*5,3.4,3.4);g.fill();}
  g.fillStyle=PAL.cream;ell(g,S*.5,S*.46,2.6,2.6);g.fill();}
 else if(k===4){g.fillStyle=p.grass1;for(let i=0;i<7;i++){const x=4+i*(S-8)/6;
  g.beginPath();g.moveTo(x,S);g.quadraticCurveTo(x+2,S*.6,x-1,S*.42);g.quadraticCurveTo(x+4,S*.7,x+4,S);g.closePath();g.fill();}}
 else{g.fillStyle='rgba(121,242,180,.22)';ell(g,S*.5,S*.6,10,10);g.fill();
  g.fillStyle=p.accent;ell(g,S*.5,S*.6,4.4,5.4);g.fill();
  g.fillStyle=PAL.cream;ell(g,S*.46,S*.55,1.8,2);g.fill();}}

function bakeTiles(bi){const p=BIOMES[bi],o=mk(16*TS,4*TS),g=o.g;
 for(let m=0;m<16;m++)for(let v=0;v<2;v++){const i=m*2+v,r=cellRect(i);
  g.save();g.translate(r.sx,r.sy);groundTile(g,m,v,p);g.restore();}
 const put=function(i,fn){const r=cellRect(i);g.save();g.translate(r.sx,r.sy);fn(g);g.restore();};
 for(let v=0;v<3;v++)put(TIDX.plat+v,function(q){platTile(q,v,p);});
 for(let v=0;v<2;v++)put(TIDX.spike+v,function(q){spikeTile(q,v,p);});
 for(let v=0;v<2;v++)put(TIDX.vine+v,function(q){vineTile(q,v,p);});
 put(TIDX.bounce,function(q){bounceTile(q,0,p);});put(TIDX.bounce+1,function(q){bounceTile(q,1,p);});
 put(TIDX.up,function(q){upTile(q,p);});put(TIDX.gate,function(q){gateTile(q,p);});
 for(let k=0;k<6;k++)put(TIDX.deco+k,function(q){decoTile(q,k,p);});
 TILES[bi]=o.c;}
function getTiles(bi){if(!TILES[bi])bakeTiles(bi);return TILES[bi];}

/* ---------- ПЕЙЗАЖ ---------- */
function trunk(g,x,base,w,h,p,detail,leafCol){
 const grd=g.createLinearGradient(x-w/2,0,x+w/2,0);
 grd.addColorStop(0,p);grd.addColorStop(.42,leafCol||p);grd.addColorStop(1,p);
 g.fillStyle=grd;g.beginPath();g.moveTo(x-w*.7,base);
 g.bezierCurveTo(x-w*.42,base-h*.4,x-w*.5,base-h*.75,x-w*.3,base-h);
 g.lineTo(x+w*.3,base-h);g.bezierCurveTo(x+w*.5,base-h*.75,x+w*.42,base-h*.4,x+w*.7,base);
 g.closePath();g.fill();
 if(detail){g.strokeStyle='rgba(0,0,0,.22)';g.lineWidth=1.6;
  for(let i=0;i<5;i++){const ox=x-w*.3+i*w*.15;g.beginPath();g.moveTo(ox,base);
   g.bezierCurveTo(ox+3,base-h*.35,ox-3,base-h*.7,ox+1,base-h);g.stroke();}}
 for(let b=0;b<4;b++){const y=base-h*(.42+b*.16),dir=b%2?1:-1,len=w*(1.6+b*.4);
  g.strokeStyle=p;g.lineWidth=Math.max(2,w*.20);g.beginPath();g.moveTo(x,y);
  g.quadraticCurveTo(x+dir*len*.6,y-8,x+dir*len,y-16);g.stroke();
  if(leafCol){g.fillStyle=leafCol;for(let k=0;k<4;k++){
   ell(g,x+dir*len*(.5+k*.16),y-14-k*3,w*(.7-k*.09),w*(.44-k*.05));g.fill();}}}
 if(leafCol){g.fillStyle=leafCol;
  for(let k=0;k<7;k++)
  {ell(g,x+(k-3)*w*.62,base-h-6-Math.abs(k-3)*4,w*(1.5-Math.abs(k-3)*.14),w*(.86-Math.abs(k-3)*.07));g.fill();}}}
function cloud(g,x,y,s,col,a){g.globalAlpha=a;g.fillStyle=col;
 for(let i=0;i<6;i++){ell(g,x+(i-2.5)*s*.5,y+Math.sin(i*1.3)*s*.14,s*(.62-Math.abs(i-2.5)*.07),s*(.34-Math.abs(i-2.5)*.03));g.fill();}
 g.globalAlpha=1;}
function bakeBG(bi){
 const p=BIOMES[bi],W=1280,H=VH+180;
 const sky=mk(VW,VH),s=sky.g;
 s.fillStyle=vgrad(s,0,0,VH,p.skyTop,p.skyBot);s.fillRect(0,0,VW,VH);
 s.fillStyle=vgrad(s,0,VH*.4,VH*.6,p.sky2,'rgba(0,0,0,0)');s.globalAlpha=.5;s.fillRect(0,VH*.4,VW,VH*.6);s.globalAlpha=1;
 const sx=VW*(bi===0?.3:.72),sy=VH*(bi===0?.78:.20),sr=bi===0?150:110;
 const rg=s.createRadialGradient(sx,sy,4,sx,sy,sr);
 rg.addColorStop(0,p.sun);rg.addColorStop(.35,bi===0?'rgba(47,107,82,.45)':'rgba(255,240,190,.55)');rg.addColorStop(1,'rgba(0,0,0,0)');
 s.fillStyle=rg;s.fillRect(0,0,VW,VH);
 if(bi>0){s.fillStyle=p.sun;ell(s,sx,sy,34,34);s.fill();
  for(let i=0;i<7;i++)cloud(s,120+i*150,60+((i*57)%110),46+(i%3)*16,'#ffffff',.30+(i%3)*.10);}
 else{for(let i=0;i<26;i++){const x=(i*137)%VW,y=(i*89)%VH;
  s.fillStyle='rgba(121,242,180,'+(.05+(i%4)*.03)+')';ell(s,x,y,20+(i%5)*10,14+(i%4)*8);s.fill();}}
 const far=mk(W,H),f=far.g;
 if(bi===0){f.fillStyle=p.far;f.beginPath();f.moveTo(0,H);
  for(let x=0;x<=W;x+=40)f.lineTo(x,H*.42+Math.sin(x*.008)*40+Math.sin(x*.021)*18);
  f.lineTo(W,H);f.closePath();f.fill();
  f.fillStyle=p.far;for(let i=0;i<26;i++){const x=(i*97)%W,l=90+(i*53)%180;
   f.beginPath();f.moveTo(x-14,0);f.lineTo(x+14,0);f.lineTo(x+3,l);f.lineTo(x-3,l);f.closePath();f.fill();}}
 else{for(let i=0;i<22;i++){const x=(i*118)%W,hh=200+(i*67)%150;
  trunk(f,x,H*.86,16+(i%3)*6,hh,p.far,false,p.far);}
  f.fillStyle=p.far;f.globalAlpha=.7;f.fillRect(0,H*.84,W,H*.16);f.globalAlpha=1;}
 const mid=mk(W,H),m=mid.g;
 if(bi===0){for(let i=0;i<14;i++){const x=(i*173)%W;
   m.strokeStyle=p.mid;m.lineWidth=18+(i%4)*8;m.beginPath();m.moveTo(x,-20);
   m.bezierCurveTo(x+50,H*.3,x-50,H*.6,x+20,H);m.stroke();}
  m.fillStyle=p.accent;m.globalAlpha=.35;
  for(let i=0;i<40;i++){ell(m,(i*211)%W,(i*137)%H,3,3);m.fill();}m.globalAlpha=1;}
 else{for(let i=0;i<13;i++){const x=(i*197)%W,hh=300+(i*83)%180;
   trunk(m,x,H*.94,26+(i%4)*8,hh,p.mid,true,bi===2?PAL.leaf:PAL.moss3);}
  m.fillStyle=p.mid;m.globalAlpha=.55;m.fillRect(0,H*.92,W,H*.08);m.globalAlpha=1;}
 const near=mk(W,H),n=near.g;
 if(bi===0){for(let i=0;i<8;i++){const x=(i*331)%W;
   n.strokeStyle=p.near;n.lineWidth=34+(i%3)*14;n.beginPath();n.moveTo(x,-30);
   n.bezierCurveTo(x+70,H*.35,x-70,H*.7,x+30,H+30);n.stroke();
   n.strokeStyle='rgba(0,0,0,.25)';n.lineWidth=3;n.beginPath();n.moveTo(x-8,-30);
   n.bezierCurveTo(x+62,H*.35,x-78,H*.7,x+22,H+30);n.stroke();}
  n.fillStyle=p.grass1;for(let i=0;i<30;i++){const x=(i*167)%W,y=(i*271)%H;
   ell(n,x,y,9,5);n.fill();}}
 else{for(let i=0;i<7;i++){const x=(i*367)%W,hh=420+(i*97)%160;
   trunk(n,x,H+20,44+(i%3)*12,hh,p.near,true,bi===2?PAL.leaf2:PAL.moss2);
   n.fillStyle=p.grass1;n.globalAlpha=.6;
   for(let k=0;k<5;k++){ell(n,x-18+k*9,H-hh*(.2+k*.13),7,4);n.fill();}n.globalAlpha=1;}}
 const fore=mk(W,260),o=fore.g;
 o.fillStyle=p.fore;
 for(let i=0;i<34;i++){const x=(i*151)%W,s2=30+(i%5)*16;
  o.save();o.translate(x,240);o.rotate((i%7-3)*.22);
  o.beginPath();o.moveTo(0,20);o.quadraticCurveTo(-s2*.5,-s2*.4,0,-s2);o.quadraticCurveTo(s2*.5,-s2*.4,0,20);o.closePath();o.fill();o.restore();}
 for(let i=0;i<18;i++){const x=(i*271)%W,s2=26+(i%4)*14;
  o.save();o.translate(x,10);o.rotate(Math.PI+(i%5-2)*.2);
  o.beginPath();o.moveTo(0,20);o.quadraticCurveTo(-s2*.5,-s2*.4,0,-s2);o.quadraticCurveTo(s2*.5,-s2*.4,0,20);o.closePath();o.fill();o.restore();}
 BGS[bi]={sky:sky.c,far:far.c,mid:mid.c,near:near.c,fore:fore.c,W:W,H:H};}
function getBG(bi){if(!BGS[bi])bakeBG(bi);return BGS[bi];}
function bakeAllArt(){for(let i=0;i<3;i++){getTiles(i);getBG(i);}}
