function isSolidCh(c){return c==='#'||(c>='a'&&c<='z');}
function compile(def){
  var w=def.w||SW, h=def.h||SH;
  var rows=[]; for(var y=0;y<GH;y++) rows.push(new Array(GW).fill('.'));
  def.fill.forEach(function(f){for(var x=f[1];x<=f[2];x++) rows[f[0]][x]=f[3];});
  var L={def:def,w:w,h:h,grid:new Uint8Array(w*h),spikes:[],springs:[],cps:[],groups:{},start:null,door:null,traps:[],rows:rows};
  function grp(c){return L.groups[c]||(L.groups[c]={solids:[],spikes:[],trap:-1});}
  for(var y=0;y<h;y++)for(var x=0;x<w;x++){
    var c=rows[y][x];
    var below=y<h-1?rows[y+1][x]:'.', above=y>0?rows[y-1][x]:'.';
    var down=!isSolidCh(below)&&isSolidCh(above);
    if(c==='#') L.grid[y*w+x]=1;
    else if(c==='^') L.spikes.push({x:x,y:y,down:down});
    else if(c==='P') L.start={x:x*T+(T-PW)/2,y:(y+1)*T-PHT};
    else if(c==='D') L.door={x:x*T,y:(y-1)*T};
    else if(c==='K') L.cps.push({x:x*T+(T-PW)/2,y:(y+1)*T-PHT,tx:x,ty:y});
    else if(c==='*') L.springs.push({x:x,y:y});
    else if(c>='a'&&c<='z') grp(c).solids.push([x,y]);
    else if(c>='0'&&c<='9') grp(c).spikes.push({x:x,y:y,down:down});
  }
  if(def.cpOrder) L.cps=def.cpOrder.map(function(i){return L.cps[i];});
  def.traps.forEach(function(t,i){
    var tr=Object.assign({},t);
    tr.trig=t.trig?{x:t.trig[0]*T,y:t.trig[1]*T,w:(t.trig[2]-t.trig[0]+1)*T,h:(t.trig[3]-t.trig[1]+1)*T}:null;
    tr.delay=t.delay||0;
    if(t.g){ tr.gs=t.g.split(''); tr.gs.forEach(function(c){grp(c).trap=i;}); }
    if(t.type==='door') tr.tx=t.to[0]*T, tr.ty=(t.to[1]-1)*T;
    if(t.type==='fakedoor'||t.type==='painted'){ tr.fx=t.at[0]*T; tr.fy=(t.at[1]-1)*T; }
    if(t.from&&t.to&&t.type!=='chase'){ tr.fx=t.from[0]*T+15; tr.fy=t.from[1]*T+15; tr.txx=t.to[0]*T+15; tr.tyy=t.to[1]*T+15;
      tr.len=Math.hypot(tr.txx-tr.fx,tr.tyy-tr.fy); }
    if(t.type==='fall'&&t.land){ // distance until group hits static ground
      var md=1e9; tr.gs.forEach(function(c){ L.groups[c].solids.forEach(function(s){
        for(var yy=s[1]+1;yy<h;yy++){ if(L.grid[yy*w+s[0]]){ md=Math.min(md,(yy-s[1]-1)*T); break; } } }); });
      tr.landAt=md;
    }
    if(t.type==='phase'||t.type==='gate'||t.type==='lit') tr.soft=true; // never appears on top of the player
    L.traps.push(tr);
  });
  return L;
}
var LEVELS=LEVEL_DEFS.map(compile);

// cp: number of the last checkpoint reached (1, 2...), or 0 to start at the beginning.
function newState(L,cp){
  cp=cp||0; var at=cp?L.cps[cp-1]:L.start;
  return {f:0,p:{x:at.x,y:at.y,vx:0,vy:0,g:false,co:0,bf:0,pj:false,jc:false,face:1,gm:-1},
    tr:L.traps.map(function(t){ var st={on:!t.trig,t:t.trig?0:t.delay+1,ox:0,oy:0,vy:0,done:false,dir:1};
      if(t.type==='tide'){ st.oy=(t.from!==undefined?t.from:t.lo)*T; if(cp&&t.rise){ st.on=true; st.t=1; st.oy=Math.min(st.oy,at.y+8*T); } }
      else if(t.type==='chase'){ st.ox=t.from*T; if(cp&&t.dir>0&&at.x>t.trig.x){ st.on=true; st.t=1; st.ox=at.x-9*T; if(st.ox>=t.to*T) st.done=true; } }
      else if(t.type==='lamp') st.lit=!!t.lit;
      else if(t.type==='echo') st.ox=t.wait;
      else if(t.type==='lift'){ st.k=cp?t.cpk[cp-1]:0; if(st.k) st.oy=t.stops[st.k-1]*T; }
      return st; }),
    door:{x:L.door.x,y:L.door.y},inv:false,gs:1,cp:cp,hist:null,dead:false,won:false,cause:'',ev:[]};
}
function cloneState(s){
  return {f:s.f,p:Object.assign({},s.p),tr:s.tr.map(function(t){return Object.assign({},t);}),door:{x:s.door.x,y:s.door.y},
    inv:s.inv,gs:s.gs,cp:s.cp,wet:s.wet,hist:s.hist?s.hist.slice():null,dead:s.dead,won:s.won,cause:s.cause,ev:[]};
}
function ov(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;}
function prect(p){return {x:p.x,y:p.y,w:PW,h:PHT};}
function active(L,s,i){var t=L.traps[i],st=s.tr[i];return st.on&&st.t>t.delay;}

// Groups that come and go: should they be there right now?
function wantOn(L,s,i){ var t=L.traps[i];
  if(t.type==='phase') return t.on.indexOf(Math.floor(s.f/t.len)%t.n)>=0;
  if(t.type==='lit') return s.tr[t.lamp].lit===!!t.when;
  return !s.tr[i].open; }
function slamAt(t,f){ return t.beats.charAt(Math.floor(f/BEAT)%t.beats.length)==='x'; }
function pistonAt(t,f){ if(!slamAt(t,f)) return 0; var u=f%BEAT; return u<5?(u+1)/5:u<16||slamAt(t,f+BEAT)?1:Math.max(0,1-(u-15)/13); }

// Which group tiles are currently solid, with offsets
function groupSolid(L,s,c){
  var g=L.groups[c]; if(g.trap<0) return {on:true,ox:0,oy:0};
  var t=L.traps[g.trap], st=s.tr[g.trap];
  if(t.type==='vanish') return {on:!active(L,s,g.trap),ox:0,oy:0};
  if(t.type==='appear') return {on:active(L,s,g.trap),ox:0,oy:0};
  if(t.type==='spikes') return {on:active(L,s,g.trap),ox:0,oy:0};
  if(t.soft) return {on:wantOn(L,s,g.trap)&&!st.skip,ox:0,oy:0};
  return {on:!st.done||t.land||t.type==='slide',ox:st.ox,oy:st.oy,ti:g.trap};
}
// Moving and changing tiles close to the player
function moverRects(L,s){
  var out=[], px=s.p.x, py=s.p.y, M=4*T; for(var c in L.groups){ var g=L.groups[c]; if(!g.solids.length) continue; var gs=groupSolid(L,s,c); if(!gs.on) continue;
    for(var k=0;k<g.solids.length;k++){var q=g.solids[k], x=q[0]*T+gs.ox, y=q[1]*T+gs.oy; if(x>px+M||x<px-M||y>py+M||y<py-M) continue; out.push({x:x,y:y,w:T,h:T,ti:gs.ti===undefined?-1:gs.ti});} }
  return out;
}
function solidsNear(L,r,movers){
  var out=[], w=L.w; var x0=Math.max(0,Math.floor(r.x/T)-1),x1=Math.min(w-1,Math.floor((r.x+r.w)/T)+1),
      y0=Math.max(0,Math.floor(r.y/T)-1),y1=Math.min(L.h-1,Math.floor((r.y+r.h)/T)+1);
  for(var y=y0;y<=y1;y++)for(var x=x0;x<=x1;x++) if(L.grid[y*w+x]) out.push({x:x*T,y:y*T,w:T,h:T,ti:-1});
  for(var i=0;i<movers.length;i++){var m=movers[i]; if(m.x<r.x+r.w+T&&m.x+T>r.x-T&&m.y<r.y+r.h+T&&m.y+T>r.y-T) out.push(m);}
  return out;
}
function spikeBox(x,y,down,ox,oy){ return down?{x:x*T+5+ox,y:y*T+oy,w:20,h:15}:{x:x*T+5+ox,y:y*T+15+oy,w:20,h:15}; }
function sawPos(L,s,i){var t=L.traps[i],st=s.tr[i];var k=t.len?Math.min(1,st.ox/t.len):1;return {x:t.fx+(t.txx-t.fx)*k,y:t.fy+(t.tyy-t.fy)*k};}
function hopPos(t,f){ var u=((f/t.period+(t.phase||0))%1), k=u<0.7?u/0.7:0; return {x:t.at[0]*T+15,y:t.at[1]*T+16-4*k*(1-k)*t.high*T}; }
function ghostAt(s,i){ var n=s.hist?s.hist.length:0, d=Math.round(s.tr[i].ox); return n>d?s.hist[n-1-d]:null; }
function hiding(L,p){ var h=L.def.hide; if(!h) return false; var m=p.x+PW/2; for(var i=0;i<h.length;i++) if(m>h[i][0]*T&&m<(h[i][1]+1)*T&&p.y>(h[i][2]-3)*T) return true; return false; }
function hitsSpikes(L,s,hb){
  for(var k=0;k<L.spikes.length;k++){var q=L.spikes[k]; if(ov(hb,spikeBox(q.x,q.y,q.down,0,0))) return true;}
  for(var gc in L.groups){ var G=L.groups[gc]; if(!G.spikes.length) continue; var gsd=groupSolid(L,s,gc); if(!gsd.on) continue;
    for(var k2=0;k2<G.spikes.length;k2++){var q2=G.spikes[k2]; if(ov(hb,spikeBox(q2.x,q2.y,q2.down,gsd.ox,gsd.oy))) return true;} }
  return false; }
function kill(s,why){ if(!s.dead&&!s.won){ s.dead=true; s.cause=why; s.ev.push({k:'die',why:why}); } }

// ---- One fixed 1/60 s step. inp = {l,r,j} ----
function step(L,s,inp){
  if(s.dead||s.won) return s;
  s.f++; var p=s.p;
  // traps
  var pr=prect(p), deltas={}, bump=0;
  for(var i=0;i<L.traps.length;i++){
    var t=L.traps[i], st=s.tr[i];
    if(!st.on){ if(t.trig&&ov(pr,t.trig)){ st.on=true; st.t=0; s.ev.push({k:'trap',i:i,type:t.type}); } else continue; }
    st.t++; if(st.t<=t.delay||st.done) continue;
    if(st.t===t.delay+1) s.ev.push({k:'fire',i:i,type:t.type});
    if(t.type==='fall'){ st.vy=Math.min(st.vy+PH.grav*DT,1100); var dy=st.vy*DT;
      if(t.land&&st.oy+dy>=t.landAt){ dy=t.landAt-st.oy; st.done=true; s.ev.push({k:'thud',i:i}); }
      st.oy+=dy; deltas[i]=[0,dy]; if(!t.land&&st.oy>L.h*T+60) st.done=true; }
    else if(t.type==='slide'){ var gx=t.dx*T,gy=t.dy*T,ddx=gx-st.ox,ddy=gy-st.oy,d=Math.hypot(ddx,ddy),m=t.speed*DT;
      if(d<=m){ st.done=true; deltas[i]=[ddx,ddy]; st.ox=gx; st.oy=gy; } else { var mx=ddx/d*m,my=ddy/d*m; st.ox+=mx; st.oy+=my; deltas[i]=[mx,my]; } }
    else if(t.type==='loop'){ var lx=st.dir>0?t.dx*T:0, ly=st.dir>0?t.dy*T:0, ex2=lx-st.ox, ey2=ly-st.oy, d3=Math.hypot(ex2,ey2), m3=t.speed*DT, mx3, my3;
      if(d3<=m3){ mx3=ex2; my3=ey2; st.dir=-st.dir; } else { mx3=ex2/d3*m3; my3=ey2/d3*m3; } st.ox+=mx3; st.oy+=my3; deltas[i]=[mx3,my3]; }
    else if(t.type==='patrol'||t.type==='crab'||t.type==='usher'){ st.ox+=t.speed*DT*st.dir; if(st.ox>=t.len){ st.ox=t.len; st.dir=-1; } if(st.ox<=0){ st.ox=0; st.dir=1; } if(st.sq>0) st.sq--; }
    else if(t.type==='door'){ var ex=t.tx-s.door.x,ey=t.ty-s.door.y,dd=Math.hypot(ex,ey),mm=t.speed*DT;
      if(dd<=mm){ s.door.x=t.tx; s.door.y=t.ty; st.done=true; } else { s.door.x+=ex/dd*mm; s.door.y+=ey/dd*mm; } }
    else if(t.type==='saw'){ st.ox+=t.speed*DT; if(st.ox>=t.len){ st.ox=t.len; st.done=true; } }
    else if(t.type==='invert'){ s.inv=!s.inv; st.done=true; }
    else if(t.type==='sway'||t.type==='piston'){ var nx,ny; if(t.type==='sway'){ var sn=Math.sin((s.f/t.period+(t.phase||0))*Math.PI*2); nx=(t.ax||0)*T*sn; ny=(t.ay||0)*T*sn; } else { nx=0; ny=pistonAt(t,s.f)*t.dy*T; if(slamAt(t,s.f)&&s.f%BEAT===4&&!slamAt(t,s.f-BEAT)) s.ev.push({k:'slam',i:i}); }
      deltas[i]=[nx-st.ox,ny-st.oy]; st.ox=nx; st.oy=ny; }
    else if(t.type==='lift'){ var on=p.g&&p.gm===i; if(!st.go){ st.w=on?(st.w||0)+1:0; if(st.w>=28&&st.k<t.stops.length){ st.go=true; s.ev.push({k:'lift',i:i}); } }
      else { var ly2=t.stops[st.k]*T-st.oy, lm=t.speed*DT; if(Math.abs(ly2)<=lm){ lm=ly2; st.go=false; st.w=0; st.k++; s.ev.push({k:'ding',i:i}); } else lm*=Math.sign(ly2); st.oy+=lm; deltas[i]=[0,lm]; } }
    else if(t.type==='tide'){ var was=st.oy; if(st.to!==undefined) st.oy+=Math.max(-3,Math.min(3,st.to-st.oy)); else if(t.rise) st.oy=Math.max(t.to*T,st.oy-t.rise*DT); else if(t.period) st.oy=((t.hi+t.lo)/2+(t.lo-t.hi)/2*Math.cos(s.f/t.period*Math.PI*2))*T; st.v=st.oy-was; }
    else if(t.type==='drain'){ for(var w1=0;w1<L.traps.length;w1++) if(L.traps[w1].type==='tide') s.tr[w1].to=t.to*T; st.done=true; }
    else if(t.type==='chase'){ st.ox+=t.dir*t.speed*DT; if((t.to*T-st.ox)*t.dir<=0){ st.ox=t.to*T; st.done=true; s.ev.push({k:'stop',i:i}); } }
    else if(t.type==='heat'){ if(p.g&&p.gm===i) st.hot=(st.hot||0)+1; else st.hot=Math.max(0,(st.hot||0)-1); if(st.hot>t.limit){ kill(s,'burn'); return s; } }
    else if(t.type==='bump'){ st.done=true; if(p.g&&ov(pr,t.trig)) bump=t.pow; }
    else if(t.type==='grav'){ if(s.gs!==t.dir){ s.gs=t.dir; p.g=false; p.co=0; s.ev.push({k:'grav'}); } st.on=false; }
    else if(t.type==='lamp'){ var inl=ov(pr,{x:t.at[0]*T+4,y:t.at[1]*T,w:22,h:30}); if(inl&&!st.in){ st.lit=!st.lit; s.ev.push({k:'lamp',i:i,lit:st.lit}); } st.in=inl; }
    else if(t.type==='hurry'){ for(var w2=0;w2<L.traps.length;w2++) if(L.traps[w2].type==='echo'){ var se=s.tr[w2]; se.ox=Math.max(t.to,se.ox-0.5); if(se.ox<=t.to) st.done=true; } }
    else if(t.type==='echo'){ if(!s.hist) s.hist=[]; s.hist.push([p.x,p.y,p.face,p.g?1:0]); if(s.hist.length>t.wait+2) s.hist.shift(); }
    else if(t.type==='swap'){ for(var w3=0;w3<L.traps.length;w3++) if(L.traps[w3].type==='twin'){ p.x=2*L.traps[w3].axis*T-p.x-PW; p.vx=-p.vx; } s.inv=!s.inv; st.done=true; s.ev.push({k:'swap'}); pr=prect(p); }
    else if(t.type==='gate'){ var pl={x:t.plate[0]*T+2,y:t.plate[1]*T+18,w:26,h:12}, op=ov(pr,pl); for(var w4=0;w4<L.traps.length&&!op;w4++) if(L.traps[w4].type==='echo'){ var gh=ghostAt(s,w4); if(gh) op=ov({x:gh[0],y:gh[1],w:PW,h:PHT},pl); }
      if(op!==!!st.open){ st.open=op; s.ev.push({k:'gate',open:op}); } }
    if(t.soft){ var want=wantOn(L,s,i); if(want&&(st.skip||!st.was)){ st.skip=false; t.gs.forEach(function(c){ L.groups[c].solids.forEach(function(q){ if(ov(pr,{x:q[0]*T,y:q[1]*T,w:T,h:T})) st.skip=true; }); }); } st.was=want; }
  }
  var movers=moverRects(L,s);
  // carry + push by moving groups
  if(p.g&&p.gm>=0){ if(deltas[p.gm]){ p.x+=deltas[p.gm][0]; p.y+=deltas[p.gm][1]; } var bt=L.traps[p.gm]; if(bt.type==='belt') p.x+=bt.v*s.tr[p.gm].dir*DT; }
  for(var mi=0;mi<movers.length;mi++){ var mr=movers[mi], d2=deltas[mr.ti]; if(!d2) continue; pr=prect(p);
    if(ov(pr,mr)){ if(d2[1]>0) p.y=mr.y+T; else if(d2[1]<0){p.y=mr.y-PHT;p.vy=Math.min(p.vy,0);} else if(d2[0]>0) p.x=mr.x+T; else if(d2[0]<0) p.x=mr.x-PW; } }
  var near=solidsNear(L,prect(p),movers);
  for(var a=0;a<near.length;a++) if(ov(prect(p),near[a])){ kill(s,'squish'); return s; }

  // input
  var G1=s.gs;
  var ix=((inp.r?1:0)-(inp.l?1:0))*(s.inv?-1:1);
  if(ix){ var acc=p.g?PH.accG:PH.accA, tg=ix*PH.run; p.vx=p.vx<tg?Math.min(tg,p.vx+acc*DT):Math.max(tg,p.vx-acc*DT); p.face=ix; }
  else { var de=(p.g?PH.decG:PH.decA)*DT; p.vx=Math.abs(p.vx)<=de?0:p.vx-Math.sign(p.vx)*de; }
  if(inp.j&&!p.pj) p.bf=PH.buffer;
  p.co=p.g?PH.coyote:Math.max(0,p.co-1);
  // water holds you up; you can jump from the surface
  var wet=0; for(var wi=0;wi<L.traps.length;wi++){ var wt=L.traps[wi]; if(wt.type!=='tide'||wt.kill) continue; var mid=p.x+PW/2; if(mid<wt.x[0]*T||mid>(wt.x[1]+1)*T) continue; wet=p.y+PHT-s.tr[wi].oy; }
  if(wet>0){ if(!s.wet&&p.vy>150) s.ev.push({k:'splash'}); p.vy-=PH.grav*DT*Math.min(2.2,wet/12); p.vy*=p.vy>0?0.86:0.93; if(wet<34) p.co=Math.max(p.co,2); }
  s.wet=wet>0;
  if(p.bf>0&&p.co>0){ p.vy=-PH.jump*G1; if(p.gm>=0&&L.traps[p.gm].flip&&p.g) { s.tr[p.gm].dir*=-1; s.ev.push({k:'flipbelt',i:p.gm}); } p.g=false; p.co=0; p.bf=0; p.jc=true; s.ev.push({k:'jump'}); }
  else p.bf=Math.max(0,p.bf-1);
  if(!inp.j&&p.jc&&p.vy*G1<0){ p.vy*=PH.cut; p.jc=false; }
  if(p.vy*G1>=0) p.jc=false;
  if(bump){ p.vy=-bump; p.g=false; p.co=0; p.jc=false; s.ev.push({k:'bump'}); }
  p.vy=G1>0?Math.min(p.vy+PH.grav*DT,PH.maxFall):Math.max(p.vy-PH.grav*DT,-PH.maxFall); p.pj=!!inp.j;

  // move X
  p.x+=p.vx*DT; if(p.x<0){p.x=0;p.vx=0;} if(p.x>L.w*T-PW){p.x=L.w*T-PW;p.vx=0;}
  near=solidsNear(L,prect(p),movers);
  for(var b=0;b<near.length;b++){ var r=near[b]; if(ov(prect(p),r)){
    var up=p.y+PHT-r.y; if(G1>0&&p.g&&up>0&&up<=10){ var ny2=r.y-PHT, okUp=true; for(var q2=0;q2<near.length;q2++){ if(q2!==b&&ov({x:p.x,y:ny2,w:PW,h:PHT},near[q2])){ okUp=false; break; } } if(okUp){ p.y=ny2; continue; } }
    if(p.vx>0) p.x=r.x-PW; else if(p.vx<0) p.x=r.x+r.w; p.vx=0; } }
  // move Y
  var wasG=p.g; p.g=false; p.gm=-1; var fallV=p.vy*G1, oldY=p.y;
  p.y+=p.vy*DT;
  near=solidsNear(L,prect(p),movers);
  for(var c2=0;c2<near.length;c2++){ var r2=near[c2]; if(ov(prect(p),r2)){
    if(p.vy>0){ p.y=r2.y-PHT; p.vy=0; if(G1>0){ p.g=true; p.gm=r2.ti; } else s.ev.push({k:'bonk'}); } else if(p.vy<0){ p.y=r2.y+r2.h; p.vy=0; if(G1<0){ p.g=true; p.gm=r2.ti; } else s.ev.push({k:'bonk'}); } } }
  if(p.g&&!wasG&&fallV>250) s.ev.push({k:'land',v:fallV});
  // springs
  pr=prect(p);
  for(var sp=0;sp<L.springs.length;sp++){ var S=L.springs[sp]; if(p.vy>=0&&ov(pr,{x:S.x*T+3,y:S.y*T+18,w:24,h:12})){ p.vy=-PH.spring; p.g=false; p.co=0; p.jc=false; s.ev.push({k:'spring',i:sp}); } }
  for(var ci=0;ci<L.cps.length;ci++) if(ci+1>s.cp&&ov(pr,{x:L.cps[ci].tx*T,y:L.cps[ci].ty*T-30,w:30,h:60})){ s.cp=ci+1; s.ev.push({k:'cp',i:ci}); }
  // hazards
  if(p.y>L.h*T+40||s.gs<0&&p.y<-80){ kill(s,'fall'); return s; }
  var hb={x:p.x+2,y:p.y+2,w:PW-4,h:PHT-3};
  if(hitsSpikes(L,s,hb)){ kill(s,'spike'); return s; }
  for(var si=0;si<L.traps.length;si++){ var ht=L.traps[si], hs=s.tr[si], ty=ht.type;
    if(ty==='twin'){ if(hitsSpikes(L,s,{x:2*ht.axis*T-hb.x-hb.w,y:hb.y,w:hb.w,h:hb.h})){ kill(s,'twin'); return s; } continue; }
    if(ty==='echo'){ var ge=ghostAt(s,si), g0=ge&&s.hist[s.hist.length-2-Math.round(hs.ox)]; if(ge&&g0&&(ge[0]!==g0[0]||ge[1]!==g0[1])&&ov(hb,{x:ge[0]+4,y:ge[1]+4,w:PW-8,h:PHT-6})){ kill(s,'echo'); return s; } continue; }
    if(ty==='tide'){ if(ht.kill&&hs.on&&p.x+PW/2>ht.x[0]*T&&p.x+PW/2<(ht.x[1]+1)*T&&p.y+PHT>hs.oy+8){ kill(s,ht.kill); return s; } continue; }
    if(ty==='chase'){ if(hs.on&&!hs.done&&(ht.dir>0?p.x+6<hs.ox:p.x+PW-6>hs.ox)){ kill(s,ht.skin==='wave'?'wave':'chase'); return s; } continue; }
    if(ty==='crab'){ var cb=sawPos(L,s,si), cr={x:cb.x-15,y:cb.y-5,w:30,h:20}; if(ov(hb,cr)){ if(p.vy>0&&oldY+PHT<=cr.y+12){ p.vy=-860; p.jc=false; hs.sq=12; s.ev.push({k:'stomp',i:si}); } else { kill(s,'crab'); return s; } } continue; }
    if(ty==='usher'){ if(ht.cut) continue; var us=sawPos(L,s,si), bx=hs.dir>0?us.x:us.x-ht.range*T; if(ov(hb,{x:bx,y:us.y-30,w:ht.range*T,h:45})&&!hiding(L,p)){ hs.see=(hs.see||0)+1; if(hs.see===1) s.ev.push({k:'seen',i:si}); if(hs.see>22){ kill(s,'usher'); return s; } } else hs.see=Math.max(0,(hs.see||0)-1); continue; }
    var hp,rad=17; if(ty==='hop'){ hp=hopPos(ht,s.f); rad=12; } else if((ty==='saw'||ty==='patrol')&&active(L,s,si)) hp=sawPos(L,s,si); else continue;
    var cx=Math.max(hb.x,Math.min(hp.x,hb.x+hb.w)), cy=Math.max(hb.y,Math.min(hp.y,hb.y+hb.h));
    if((cx-hp.x)*(cx-hp.x)+(cy-hp.y)*(cy-hp.y)<rad*rad){ kill(s,ty==='hop'?'burn':ht.skin||'saw'); return s; } }
  // door
  for(var fd=0;fd<L.traps.length;fd++){ var FD=L.traps[fd]; if((FD.type==='fakedoor'||FD.type==='painted')&&ov(prect(p),{x:FD.fx+6,y:FD.fy+12,w:18,h:48})){ if(FD.type==='fakedoor'){ kill(s,'fakedoor'); return s; } if(!s.tr[fd].rip){ s.tr[fd].rip=1; s.ev.push({k:'rip',i:fd}); } } }
  var moving=false; for(var di=0;di<L.traps.length;di++) if(L.traps[di].type==='door'&&s.tr[di].on&&!s.tr[di].done) moving=true;
  if(!moving&&ov(prect(p),{x:s.door.x+6,y:s.door.y+12,w:18,h:48})){ s.won=true; s.ev.push({k:'win'}); }
  return s;
}


