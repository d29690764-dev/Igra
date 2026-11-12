// www/js/sprites.js
// Пиксельные иконки, шампиньон в плаще, взмах серпа, твари, Матерь Мухоморов,
// костёр, святилище, тайник, клады спор, батуты и споровые врата.
'use strict';
function px(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
function disc(cx,cy,r,fill){ctx.fillStyle=fill;
 for(let y=-r;y<=r;y++){const w=Math.floor(Math.sqrt(Math.max(0,r*r-y*y)));ctx.fillRect(cx-w,cy+y,w*2+1,1);}}
const ICON={sickle:'....wwww....|..ww....w...|.w.......w..|.w........w.|w.........w.|w........w..|w.......w...|.w....ww....|..wwww......|...gg.......|..gg........|.gg.........',
cloak:'....wwww....|...w....w...|..w..gg..w..|..w.g..g.w..|..w......w..|.w........w.|.w........w.|w..........w|w..........w|w..........w|w.g......g.w|.wwwwwwwwww.',
claw:'w...w...w...|w...w...w...|.w...w...w..|.w...w...w..|..w...w...w.|..wwwwwwwww.|...wwwwwww..|....ggggg...|....ggggg...|.....www....|.....www....|.....www....',
cap:'....wwww....|..wwwwwwww..|.wwgwwwwgww.|wwwwwwwwwwww|wwgwwwwwwgww|wwwwwwwwwwww|.kkkkkkkkkk.|....wwww....|....wggw....|....wwww....|....wwww....|...wwwwww...',
blade:'..........ww|.........ww.|........ww..|.......ww...|......ww....|.....ww.....|....ww......|...ww.......|..gg........|.ggg........|ggg.........|gg..........',
orb:'....gggg....|..gg....gg..|.g........g.|.g..wwww..g.|g..ww..ww..g|g..w....w..g|g..w....w..g|g..ww..ww..g|.g..wwww..g.|.g........g.|..gg....gg..|....gggg....',
spore:'.....gg.....|....gggg....|...gggggg...|..ggg..ggg..|.ggg....ggg.|ggg......ggg|ggg......ggg|.ggg....ggg.|..ggg..ggg..|...gggggg...|....gggg....|.....gg.....',
heart:'.ww....ww...|wwww..wwww..|wggwwwwggw..|wgggggggggw.|.wgggggggw..|..wgggggw...|...wgggw....|....wgw.....|.....w......|............|............|............',
thorn:'.....w......|.....w......|....www.....|..w..w..w...|..w.www.w...|...wwwww....|..wwwwwww...|.wwwwwwwww..|wwwwwwwwwww.|gggggggggggg|.gg.gg.gg.g.|..g..g..g...',
dash:'............|..g.........|..gg....w...|..ggg...ww..|..gggg..www.|..ggggg.wwww|..ggggg.wwww|..gggg..www.|..ggg...ww..|..gg....w...|..g.........|............',
wing:'............|w..........w|ww........ww|www..gg..www|wwww.gg.wwww|.www.gg.www.|..ww.gg.ww..|...w.gg.w...|.....gg.....|.....gg.....|............|............',
burst:'.....gg.....|..g..gg..g..|...g.gg.g...|....gggg....|gg.gggggg.gg|.ggggwwgggg.|.ggggwwgggg.|gg.gggggg.gg|....gggg....|...g.gg.g...|..g..gg..g..|.....gg.....',
boss:'...wwwwww...|..wwgwwgww..|.wwwwwwwwww.|wwgwwwwwwgww|wwwwwwwwwwww|.kkkkkkkkkk.|...wwwwww...|...wggggw...|...wggggw...|...wwwwww...|..wwwwwwww..|.wwwwwwwwww.',
fire:'.....g......|....gg......|....ggg.....|...ggggg....|..ggggggg...|..ggwwwgg...|.ggwwwwwgg..|.ggwwwwwgg..|..ggwwwgg...|w.wwwwwww.w.|.wwwwwwwww..|..wwwwwww...',
shrine:'.....gg.....|....gggg....|....gggg....|.....gg.....|............|..w......w..|..w......w..|..wwwwwwww..|...wwwwww...|....wwww....|...wwwwww...|..wwwwwwww..',
chest:'............|..wwwwwwww..|.wwwwwwwwww.|.wggggggggw.|.wwwwggwwww.|.wwwwggwwww.|.wwwwwwwwww.|.wwwwggwwww.|.wwwwggwwww.|.wwwwwwwwww.|..wwwwwwww..|............'};
const ICACHE={};
function drawIcon(x,id){const rows=(ICON[id]||ICON.spore).split('|');x.clearRect(0,0,16,16);
 for(let r=0;r<rows.length;r++)for(let c=0;c<rows[r].length;c++){const ch=rows[r][c];if(ch==='.')continue;
  x.fillStyle=ch==='w'?W:(ch==='g'?G:K);x.fillRect(c+2,r+2,1,1);}}
function iconCanvas(id){if(ICACHE[id])return ICACHE[id];const c=document.createElement('canvas');c.width=16;c.height=16;
 const x=c.getContext('2d');x.fillStyle=K;x.fillRect(0,0,16,16);drawIcon(x,id);ICACHE[id]=c;return c;}
function dome(cx,by,w,h,c1,c2,seed){for(let r=0;r<h;r++){const t=h>1?r/(h-1):1;
 const ww=Math.max(2,Math.round(w*Math.sqrt(1-(1-t)*(1-t)))),x0=Math.round(cx-ww/2),y=by-h+r;
 px(x0,y,ww,1,c1);if(c2)for(let i=1;i<ww-1;i+=3){if(hash2(seed+i,r)%6===0)px(x0+i,y,2,1,c2);}}}
function drawHero(p,ghost){const cx=Math.round(p.x+p.w/2),by=Math.round(p.y+p.h);
 if(!ghost&&p.inv>0&&p.hurtT<=0&&Math.floor(tickN/3)%2===0)return;
 ctx.save();ctx.translate(cx,by);if(p.face<0)ctx.scale(-1,1);
 const mv=Math.abs(p.vx)>0.5&&p.ground,t=p.anim;
 const bob=p.ground?(mv?(Math.floor(t/5)%2):(Math.floor(t/30)%2)):(p.vy<0?-1:0);
 const sway=clamp(-p.vx*1.1,-3,3),body=ghost?P.g3:K,edge=ghost?G:W;
 if(!ghost){if(p.ground){const s1=mv?Math.round(Math.sin(t*0.35)*2):0;px(-4+s1,-2,3,3,W);px(2-s1,-2,3,3,W);}
  else{px(-4,-3,3,3,W);px(2,-1,3,3,W);}}
 for(let i=0;i<11;i++){const yy=-2-i-bob,wd=Math.round(13-i*0.62);
  const off=Math.round(sway*(i/10)+Math.sin(t*0.10+i*0.4)*(mv?1.2:0.5)),x0=-Math.floor(wd/2)+off;
  px(x0,yy,wd,1,body);px(x0,yy,1,1,edge);px(x0+wd-1,yy,1,1,edge);
  if(i===0)px(x0,yy,wd,1,edge);if(i===5&&!ghost)px(x0+Math.floor(wd/2)-1,yy,2,1,G);}
 const hy=-13-bob;px(-5,hy-4,10,5,body);px(-5,hy-4,1,5,edge);px(4,hy-4,1,5,edge);px(-5,hy-5,10,1,edge);
 if(!ghost){const ez=p.hurtT>0?W:G;px(-3,hy-2,2,2,ez);px(1,hy-2,2,2,ez);}
 const cy2=hy-5;px(-2,cy2-4,4,1,edge);px(-4,cy2-3,8,1,edge);px(-5,cy2-2,10,1,edge);px(-6,cy2-1,12,1,edge);
 if(!ghost){px(-3,cy2-2,2,1,G);px(2,cy2-3,1,1,G);px(0,cy2-1,1,1,G);}
 ctx.restore();}
function drawSlash(p){if(p.atkT<=0)return;
 const prog=1-p.atkT/9,cx=p.x+p.w/2,cy=p.y+p.h/2,reach=22*(hasRelic('reach')?1.4:1);
 let base=p.face>0?0:Math.PI;if(p.atkDir===1)base=-Math.PI/2;else if(p.atkDir===-1)base=Math.PI/2;
 const spread=1.7,n=15;
 for(let i=0;i<n;i++){const f=i/(n-1);if(f>prog+0.12)continue;
  const a=base-spread/2+spread*f,r=reach*(0.55+0.45*Math.sin(f*Math.PI));
  px(Math.round(cx+Math.cos(a)*r)-1,Math.round(cy+Math.sin(a)*r)-1,3,3,f>prog-0.3?W:G);}
 const a2=base-spread/2+spread*Math.min(1,prog);
 px(Math.round(cx+Math.cos(a2)*reach*0.5)-1,Math.round(cy+Math.sin(a2)*reach*0.5)-1,2,2,W);}
function drawFoe(f){const cx=Math.round(f.x+f.w/2),by=Math.round(f.y+f.h),hot=f.flash>0,c1=hot?G:W,c2=hot?W:G;
 if(f.type==='crawler'){for(let s=0;s<3;s++){const ox=cx-6+s*5;px(ox,by-6,5,5,c1);px(ox+1,by-7,3,1,c1);
   px(ox+1,by-1,1,2+(f.anim+s)%2,c1);}px(cx+(f.face>0?5:-7),by-6,2,2,c2);}
 else if(f.type==='hopper'){const sq=f.ground&&f.tt>32?2:0;px(cx-3,by-7+sq,6,7-sq,c1);px(cx-4,by-1,8,1,c1);
  dome(cx,by-7+sq,13+sq*2,7-sq,c1,c2,f.seed);
  px(cx-3+(f.face>0?1:-1),by-5+sq,2,2,K);px(cx+1+(f.face>0?1:-1),by-5+sq,2,2,K);
  px(cx-3+(f.face>0?1:-1),by-5+sq,1,1,c2);px(cx+2+(f.face>0?1:-1),by-5+sq,1,1,c2);}
 else if(f.type==='spitter'){const inf=f.st>0?Math.round((26-f.st)/9):0;px(cx-4,by-10,8,10,c1);px(cx-5,by-1,10,1,c1);
  dome(cx,by-10,14+inf,8+inf,c1,c2,f.seed);px(cx-2,by-8,4,3,f.st>0?G:K);
  px(cx-4+(f.face>0?2:0),by-10,2,2,c2);px(cx+2+(f.face>0?2:0),by-10,2,2,c2);
  if(f.st>0&&f.st%4<2)disc(cx,by-14,7+inf,PT.g3);}
 else if(f.type==='brute'){const tel=f.st===1&&Math.floor(tickN/4)%2===0;
  px(cx-7,by-15,14,15,tel?G:c1);px(cx-9,by-1,18,2,c1);dome(cx,by-15,24,13,tel?G:c1,c2,f.seed);
  for(let s=-1;s<=1;s+=2){px(cx+s*9-1,by-27,2,4,c1);px(cx+s*4-1,by-29,2,4,c1);}
  px(cx-5,by-12,4,4,K);px(cx+2,by-12,4,4,K);
  px(cx-5+(f.face>0?1:0),by-11,2,2,f.st===2?W:G);px(cx+3+(f.face>0?1:0),by-11,2,2,f.st===2?W:G);
  px(cx-4,by-6,8,2,K);if(f.st===3)disc(cx,by-14,17,PT.g3);}
 else{const fl=Math.floor(f.anim/4)%2;px(cx-2,by-6,5,5,c2);
  px(cx-7,by-7+fl*2,5,2,c1);px(cx+3,by-7+fl*2,5,2,c1);
  px(cx-6,by-5+fl*2,4,1,c1);px(cx+3,by-5+fl*2,4,1,c1);px(cx+(f.face>0?2:-1),by-5,1,1,K);
  if(f.st===1)disc(cx,by-4,8,PT.g3);}
 if(f.hp<f.mhp){const w=f.w+2,x0=cx-Math.floor(w/2),y0=Math.round(f.y)-5;
  px(x0,y0,w,2,K);px(x0,y0,Math.max(1,Math.round(w*f.hp/f.mhp)),2,G);}}
function drawBoss(b){const cx=Math.round(b.x+b.w/2),by=Math.round(b.y+b.h),hot=b.flash>0,c1=hot?G:W,c2=hot?W:G;
 const br=Math.round(Math.sin(b.anim*0.05)),tel=(b.st==='charge'&&b.tt>0)||(b.st==='slam'&&b.tt>14)||(b.st==='spit'&&b.tt<12);
 if(tel&&Math.floor(tickN/4)%2===0)disc(cx,by-26,40,PT.g3);
 for(let i=0;i<26;i++){const wd=Math.round(30-i*0.35+Math.sin(b.anim*0.06+i*0.3)*1.5),x0=cx-Math.floor(wd/2);
  px(x0,by-1-i,wd,1,K);px(x0,by-1-i,1,1,c1);px(x0+wd-1,by-1-i,1,1,c1);
  if(i%6===0)px(x0+2,by-1-i,wd-4,1,P.g3);}
 px(cx-16,by-2,32,2,c1);dome(cx,by-26+br,44,22,tel?G:c1,c2,7);px(cx-22,by-27+br,44,2,c1);
 for(let i=-20;i<20;i+=4)px(cx+i,by-25+br,2,3,P.g4);
 px(cx-11,by-22,7,6,K);px(cx+4,by-22,7,6,K);
 const ez=b.phase===3?W:G;px(cx-9+(b.face>0?2:0),by-20,3,3,ez);px(cx+6+(b.face>0?2:0),by-20,3,3,ez);
 px(cx-7,by-13,14,5,K);for(let i=-6;i<7;i+=3)px(cx+i,by-13,2,2,c1);
 for(let s=-1;s<=1;s+=2)for(let i=0;i<10;i++)
  px(cx+s*(20+i),by-30+br+Math.round(Math.sin(b.anim*0.08+i*0.5)*3),2,2,i>6?G:c1);}
function drawProp(o){const x=Math.round(o.x),y=Math.round(o.y),t=tickN;
 if(o.t==='fire'){disc(x,y-10,30+Math.round(Math.sin(t*0.06)*2),PT.g3);
  for(let i=-2;i<=2;i++)px(x+i*6-2,y-2,5,3,W);px(x-13,y-1,26,2,W);
  for(let i=0;i<3;i++){const fx=x-6+i*6,h=10+Math.round(Math.sin(t*0.15+i*2)*4)+i%2*3;
   for(let r=0;r<h;r++){const wd=Math.max(1,Math.round((h-r)*0.5));px(fx-Math.floor(wd/2),y-3-r,wd,1,r>h-4?W:G);}}
  if(t%9===0&&parts.length<300)parts.push({x:x+ri(-7,7),y:y-12,vx:(rnd()-0.5)*0.4,vy:-0.6-rnd(),l:40,m:40,c:G,s:1,g:-0.005});}
 else if(o.t==='shrine'){px(x-9,y-4,18,4,W);px(x-7,y-10,14,6,K);px(x-7,y-10,14,1,W);px(x-8,y-1,16,1,W);
  if(!o.used){const fy=y-20+Math.round(Math.sin(t*0.05)*2);disc(x,fy,10,PT.g3);disc(x,fy,4,G);px(x-1,fy-1,2,2,W);
   for(let i=0;i<4;i++){const a=t*0.03+i*1.57;px(Math.round(x+Math.cos(a)*11),Math.round(fy+Math.sin(a)*7),2,2,G);}}
  else px(x-3,y-14,6,4,P.g3);}
 else if(o.t==='chest'){if(o.used){px(x-8,y-6,16,6,W);px(x-7,y-5,14,4,K);px(x-9,y-14,18,4,W);px(x-8,y-13,16,2,K);}
  else{px(x-8,y-11,16,11,W);px(x-7,y-10,14,9,K);px(x-8,y-7,16,2,W);px(x-2,y-8,4,5,G);px(x-1,y-7,2,2,K);
   if(t%40<20)disc(x,y-6,13,PT.g3);}}
 else if(o.t==='cache'&&!o.used){const fy=y+Math.round(Math.sin((t+o.ph)*0.06)*2);
  disc(x,fy,8,PT.g3);px(x-1,fy-4,2,8,G);px(x-4,fy-1,8,2,G);px(x-1,fy-1,2,2,W);}}
function drawBouncer(b){if(b.sq>0)b.sq--;const s=b.sq>0?3:0,cx=b.x+8,by=b.y+16;
 px(cx-3,by-7+s,6,7-s,W);dome(cx,by-7+s,16+s*2,8-s,W,G,b.tx*7+b.ty);px(cx-8,by-1,16,1,W);}
function drawGate(g){const t=tickN,x=g.x,y=g.y;px(x+2,y,12,16,P.g3);
 for(let i=0;i<16;i+=4)px(x+3,y+i+(t>>2)%4,10,1,G);
 px(x+2,y,1,16,G);px(x+13,y,1,16,G);if((t>>3)%6===0)px(x+6,y+7,4,2,W);}
