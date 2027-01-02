// ---------- rendering helpers ----------
function solidAt(tx,ty){ if(tx<0||tx>=GW) return true; if(ty<0) return false; if(ty>=GH) return true; if(L.grid[ty*GW+tx]) return true;
  var c=L.rows[ty][tx]; if(c>='a'&&c<='z'){ var G=L.groups[c]; if(G.trap<0) return true; var t=L.traps[G.trap].type; if(t==='appear') return false;
    var gs=groupSolid(L,S,c); return gs.on&&!gs.ox&&!gs.oy; } return false; }
function drawTile(g,x,y,expTop,expL,expR,expB,seed){
  g.fillStyle=expTop?C.tile:C.tileDeep; g.fillRect(x-0.5,y-0.5,T+1,T+1);
  g.fillStyle=C.tileDark; if(expB) g.fillRect(x,y+T-4,T,4); if(expL) g.fillRect(x,y,3,T); if(expR) g.fillRect(x+T-3,y,3,T);
  var r=(seed*9301+49297)%233280/233280; g.fillStyle='rgba(255,255,255,.05)'; g.fillRect(x+4+r*16,y+10+r*10,3,3); g.fillRect(x+18-r*10,y+20-r*6,2,2);
  if(expTop){ g.fillStyle=C.lip; g.fillRect(x-0.5,y,T+1,7); g.fillStyle=C.lipHi; g.fillRect(x-0.5,y,T+1,2);
    if(r>0.45){ g.fillStyle=C.lip; var gx=x+4+r*18; g.fillRect(gx,y-3,2,3); g.fillRect(gx+3,y-5,2,5); g.fillRect(gx+6,y-2,2,2); } }
}
function buildStatic(){
  var w=Math.max(1,Math.round(VW*scale*DPR)),h=Math.max(1,Math.round(VH*scale*DPR));
  staticCanvas=staticCanvas||document.createElement('canvas'); staticCanvas.width=w; staticCanvas.height=h;
  var g=staticCanvas.getContext('2d'); g.setTransform(w/VW,0,0,h/VH,0,0);
  var grd=g.createLinearGradient(0,0,0,VH); grd.addColorStop(0,C.bgTop); grd.addColorStop(1,C.bgBot); g.fillStyle=grd; g.fillRect(0,0,VW,VH);
  var sd=lvIdx*977+13; function rnd(){ sd=(sd*16807)%2147483647; return sd/2147483647; }
  for(var i=0;i<70;i++){ var a=0.25+rnd()*0.6; g.fillStyle='rgba(243,238,255,'+a.toFixed(2)+')'; var s=rnd()<0.15?2:1; g.fillRect(rnd()*VW,rnd()*VH*0.7,s,s); }
  g.fillStyle='rgba(255,209,102,.9)'; g.beginPath(); g.arc(860-(lvIdx%4)*22,100+(lvIdx%3)*10,22,0,7); g.fill();
  g.fillStyle=C.bgTop; g.beginPath(); g.arc(870-(lvIdx%4)*22,94+(lvIdx%3)*10,20,0,7); g.fill();
  [[C.hill1,330,40,0.008],[C.hill2,390,30,0.013]].forEach(function(hl){ g.fillStyle=hl[0]; g.beginPath(); g.moveTo(0,VH);
    for(var x=0;x<=VW;x+=10) g.lineTo(x,hl[1]+Math.sin(x*hl[3]+lvIdx)*hl[2]+Math.sin(x*hl[3]*2.7)*hl[2]*0.4); g.lineTo(VW,VH); g.fill(); });
  for(var y=0;y<GH;y++) for(var x=0;x<GW;x++) if(L.grid[y*GW+x]) drawTile(g,x*T,y*T,!solidAt(x,y-1),!solidAt(x-1,y),!solidAt(x+1,y),!solidAt(x,y+1),x*31+y*17);
  L.spikes.forEach(function(s){ drawSpike(g,s.x*T,s.y*T,s.down,1); });
  staticDirty=false;
}
function drawSpike(g,x,y,down,k){ if(k<=0) return; g.save(); g.translate(x+15,y+(down?0:T)); if(down) g.scale(1,-1); g.scale(1,k);
  for(var i=0;i<2;i++){ var bx=-15+i*15; g.fillStyle=C.spikeSh; g.beginPath(); g.moveTo(bx,0); g.lineTo(bx+7.5,-17); g.lineTo(bx+15,0); g.fill();
    g.fillStyle=C.spike; g.beginPath(); g.moveTo(bx+1,0); g.lineTo(bx+7.5,-17); g.lineTo(bx+9,0); g.fill(); }
  g.restore(); }
function rr(g,x,y,w,h,r){ g.beginPath(); g.moveTo(x+r,y); g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r); g.arcTo(x,y+h,x,y,r); g.arcTo(x,y,x+w,y,r); g.closePath(); }

function drawGroups(g){
  for(var c in L.groups){ var G=L.groups[c], gs=groupSolid(L,S,c), ti=G.trap, t=ti>=0?L.traps[ti]:null, st=ti>=0?S.tr[ti]:null;
    var jx=0,jy=0;
    if(t&&st.on&&st.t<=t.delay&&(t.type==='fall'||t.type==='vanish')){ jx=(Math.random()-0.5)*3; jy=(Math.random()-0.5)*2; }
    if(G.solids.length&&gs.on){ var k=1; if(t&&t.type==='appear') k=Math.min(1,(S.f-(firedAt[ti]||0))/8);
      var set={}; G.solids.forEach(function(q){ set[q[0]+','+q[1]]=1; });
      G.solids.forEach(function(q){ var x=q[0]*T+gs.ox+jx, y=q[1]*T+gs.oy+jy;
        function ex(dx,dy){ var nx=q[0]+dx,ny=q[1]+dy; if(set[nx+','+ny]) return false; return (gs.ox||gs.oy||k<1)?true:!solidAt(nx,ny); }
        if(k<1){ g.save(); g.translate(x+15,y+15); g.scale(k,k); g.translate(-x-15,-y-15); }
        drawTile(g,x,y,ex(0,-1),ex(-1,0),ex(1,0),ex(0,1),q[0]*31+q[1]*17); if(k<1) g.restore(); }); }
    if(G.spikes.length&&gs.on){ var kk=1; if(t&&t.type==='spikes') kk=Math.min(1,(S.f-(firedAt[ti]||0))/4);
      G.spikes.forEach(function(q){ drawSpike(g,q.x*T+gs.ox,q.y*T+gs.oy,q.down,kk); }); }
  }
}
function drawSprings(g){ L.springs.forEach(function(s,i){ var x=s.x*T,y=s.y*T, a=springAnim[i]||0, c=a>0?(a>6?0.45:1-(a/12)):1; if(a>0) springAnim[i]--;
  var top=y+T-8-14*c; g.fillStyle=C.springDk; rr(g,x+3,y+T-7,24,7,2); g.fill();
  g.strokeStyle=C.spring; g.lineWidth=3; g.beginPath(); for(var k=0;k<=4;k++){ var yy=y+T-7-(k/4)*(y+T-7-top-4); g.lineTo(x+(k%2?22:8),yy);} g.stroke();
  g.fillStyle=C.spring; rr(g,x+2,top-4,26,7,3); g.fill(); g.fillStyle='rgba(255,255,255,.5)'; g.fillRect(x+5,top-3,20,2); }); }
function drawSaws(g){ for(var i=0;i<L.traps.length;i++){ var t=L.traps[i]; if((t.type!=='saw'&&t.type!=='patrol')||!active(L,S,i)) continue; var p=sawPos(L,S,i), rot=S.f*0.35;
  g.save(); g.translate(p.x,p.y); g.rotate(rot); g.fillStyle=C.sawDk; g.beginPath();
  for(var k=0;k<24;k++){ var a=k/24*Math.PI*2, r=k%2?15:21; g.lineTo(Math.cos(a)*r,Math.sin(a)*r);} g.fill();
  g.fillStyle=C.saw; g.beginPath(); g.arc(0,0,14,0,7); g.fill(); g.fillStyle=C.sawDk; g.beginPath(); g.arc(0,0,4,0,7); g.fill();
  g.strokeStyle='rgba(255,255,255,.6)'; g.lineWidth=2; g.beginPath(); g.arc(0,0,10,0.3,1.4); g.stroke(); g.restore(); } }
function drawDoor(g){ for(var i=0;i<L.traps.length;i++) if(L.traps[i].type==='fakedoor') drawDoorAt(g,L.traps[i].fx,L.traps[i].fy); drawDoorAt(g,S.door.x,S.door.y); }
function drawDoorAt(g,x,y){ var pulse=0.5+0.5*Math.sin(S.f*0.08);
  var gl=g.createRadialGradient(x+15,y+30,4,x+15,y+30,60); gl.addColorStop(0,'rgba(255,209,102,'+(0.25+pulse*0.15)+')'); gl.addColorStop(1,'rgba(255,209,102,0)');
  g.fillStyle=gl; g.fillRect(x-45,y-30,120,120);
  g.fillStyle=C.doorDk; rr(g,x+1,y,28,60,4); g.fill(); g.fillStyle=C.door; rr(g,x+4,y+4,22,56,3); g.fill();
  g.fillStyle=C.doorDk; g.fillRect(x+8,y+9,14,16); g.fillRect(x+8,y+32,14,20); g.fillStyle=C.door; g.fillRect(x+10,y+11,10,12); g.fillRect(x+10,y+34,10,16);
  g.fillStyle=C.glow; g.beginPath(); g.arc(x+21,y+31,2.2,0,7); g.fill();
  g.fillStyle='rgba(255,209,102,'+(0.5+pulse*0.5)+')'; g.fillRect(x+26,y+6,2,52);
  g.fillStyle=C.face; rr(g,x+3,y-14,24,10,2); g.fill(); g.fillStyle=C.glow; g.font='700 8px '+FONT; g.textAlign='center'; g.textBaseline='middle'; g.fillText('EXIT',x+15,y-8.5); }
function drawPlayer(g,alpha){ if(S.dead) return; var p=S.p, x=prevP.x+(p.x-prevP.x)*alpha, y=prevP.y+(p.y-prevP.y)*alpha;
  squash.x+=(1-squash.x)*0.18; squash.y+=(1-squash.y)*0.18;
  var w=PW*squash.x, h=PHT*squash.y, cx=x+PW/2, by=y+PHT;
  if(S.won){ var k=Math.max(0,1-winT/18); w*=k; h*=k; }
  g.fillStyle='rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(cx,by+1,w*0.55,3,0,0,7); g.fill();
  g.fillStyle=C.playerSh; rr(g,cx-w/2,by-h,w,h,6); g.fill(); g.fillStyle=C.player; rr(g,cx-w/2,by-h,w,h-3,6); g.fill();
  if(w>4){ var lk=p.face*3, ly=Math.max(-2,Math.min(2,p.vy/300)); if(--blinkT<0) blinkT=150+Math.random()*120; var eh=blinkT<6?1:5;
    var ex=cx+lk, ey=by-h*0.62+ly;
    g.fillStyle='#fff'; g.fillRect(ex-6,ey-eh/2,4,eh); g.fillRect(ex+2,ey-eh/2,4,eh);
    if(eh>1){ g.fillStyle=C.face; g.fillRect(ex-5+(p.face>0?1:0),ey-1,2,3); g.fillRect(ex+3+(p.face>0?1:0),ey-1,2,3); }
    if(S.inv){ g.fillStyle=C.flip; g.fillRect(cx-w/2+3,by-h+2,w-6,2); } } }
function updateParts(dt){ for(var i=parts.length-1;i>=0;i--){ var q=parts[i]; q.life-=dt; if(q.life<=0){ parts.splice(i,1); continue; } q.vy+=q.g*dt; q.x+=q.vx*dt; q.y+=q.vy*dt; } }
function drawParts(g){ parts.forEach(function(q){ g.globalAlpha=Math.max(0,Math.min(1,q.life/q.max*1.4)); g.fillStyle=q.c; g.fillRect(q.x-q.s/2,q.y-q.s/2,q.s,q.s); }); g.globalAlpha=1; }

