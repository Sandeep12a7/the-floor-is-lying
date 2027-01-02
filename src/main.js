// ---------- frame ----------
var acc=0,last=0;
function screenT(){ ctx.setTransform(PX,0,0,PX,stX,stY); }
function worldT(){ ctx.setTransform(PX,0,0,PX,orgX,orgY); }
function drawWorld(alpha){ var g=ctx, sx=0, sy=0, k=PX; if(shake>0){ sx=(Math.random()-0.5)*shake; sy=(Math.random()-0.5)*shake; }
  var ox=Math.round(cam.x*k)/k, oy=Math.round(cam.y*k)/k, rx=cam.x, ry=cam.y; cam.x=ox; cam.y=oy; orgX=stX+Math.round(sx*k)-Math.round(rx*k); orgY=stY+Math.round(sy*k)-Math.round(ry*k);
  var low=shake>0?stY+stH:groundLine(); g.save(); g.setTransform(1,0,0,1,0,0); g.beginPath(); g.rect(stX,stY,stW,low-stY); g.clip(); screenT(); drawBackdrop(g,ox,oy,now); g.restore();
  worldT();
  drawChunks(g); if(L.def.title) drawTitle(g); drawProps(g); drawFace(g,frameDt); drawGroups(g,alpha); drawSprings(g); drawDoor(g); drawCreatures(g,alpha); drawPlayer(g,alpha); drawHides(g); drawLiquids(g); drawCorpse(g); drawParts(g);
  drawDark(g); if(mode==='edit') drawEditMarks(g); cam.x=rx; cam.y=ry;
  screenT(); full(g,art.layers.vig); if(flash>0){ g.fillStyle='rgba(255,246,230,'+(flash*0.7).toFixed(3)+')'; g.fillRect(0,0,VW,VH); } }
function render(alpha){
  ctx.setTransform(DPR,0,0,DPR,0,0);
  if(portraitBlocked()){ buttons=[]; drawRotate(); return; }
  ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.beginPath(); ctx.rect(stX,stY,stW,stH); ctx.clip(); screenT();
  buttons=[];
  if(mode==='end'){ drawEnd(); }
  else { var bar=mode==='play'||mode==='pause'||mode==='friendEnd'; // the top bar hides the first 44 rows
    if(bar){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.beginPath(); ctx.rect(stX,stY+Math.floor(44*PX),stW,stH); ctx.clip(); } drawWorld(alpha); if(bar) ctx.restore(); screenT();
    if(mode==='play') drawHUD(); else if(mode==='edit') drawEditor(); else if(mode==='title') drawMenu(); else { if(mode==='pause'||mode==='friendEnd'){ drawHUD(); buttons=[]; } if(mode==='pause') drawPause(); else if(mode==='levels') drawLevels(); else if(mode==='friendEnd') drawFriendEnd(); } }
  lastNavCount=Math.max(1,buttons.filter(function(q){return q.nav;}).length);
  drawToast(); ctx.restore(); ctx.setTransform(DPR,0,0,DPR,0,0); drawWings(ctx); drawCurtain(ctx); drawTouch();
}
// Visual state moves with time, never with frames, so fast screens look the same.
var frameDt=0;
function animate(dt){ now+=dt; frameDt=dt; var e=1-Math.exp(-dt*13), i; squash.x+=(1-squash.x)*e; squash.y+=(1-squash.y)*e; blinkT-=dt; if(blinkT<0) blinkT=2+Math.random()*3; if(fearT>0) fearT-=dt; if(flash>0) flash=Math.max(0,flash-dt*2.4); if(shake>0) shake=Math.max(0,shake-dt*34); if(flipFlash>0) flipFlash-=dt; introA+=dt; openA+=dt;
  for(i in springAnim) if(springAnim[i]>0) springAnim[i]=Math.max(0,springAnim[i]-dt*2.2); for(i=trail.length-1;i>=0;i--){ trail[i].a-=dt/0.16; if(trail[i].a<=0) trail.splice(i,1); }
  if(corpse){ corpse.vy+=1500*dt; corpse.x+=corpse.vx*dt; corpse.y+=corpse.vy*dt; corpse.r+=corpse.vr*dt; } runLine(dt); updateParts(dt); moveCam(dt); if(toast.t>0&&!toastWaits()) toast.t-=dt; }
// Too slow for this device? Try fewer pixels, and keep that only if it really makes the game faster. Some screens are
// simply held at 30 frames a second (a phone saving power): there fewer pixels only blur the picture, so it goes back.
// A slow patch can also end by itself in the middle of a try, so after half a minute full sharpness gets one more chance.
// Every change waits for a death, a curtain or a menu, because everything has to be painted again.
var win={t:0,n:0,sum:0,slow:0}, trial=null, hopeless=false, lowT=0, rechecked=false; // trial: from (go back to this), next (waiting to change to this), before (pace), up, last
function lessSharp(){ return DPR>1.5?1.5:DPR>1?1:0; }
function newWin(){ win={t:0,n:0,sum:0,slow:0}; }
function watchSpeed(raw){ if(document.hidden||raw>0.25||SDK.inAd||now<4) return;
  if(trial&&trial.next&&(mode!=='play'||S.dead||trans)){ quality=trial.next; trial.next=0; if(trial.last) trial=null; newWin(); resize(); return; }
  if(mode!=='play'||trans||portraitBlocked()) return; // menus and curtains are quicker to draw, so only play counts
  if(!trial&&quality<2) lowT+=raw;
  win.t+=raw; if(win.t>0.5){ win.n++; win.sum+=raw; if(raw>0.0215) win.slow++; } if(win.t<3.5) return;
  var avg=win.sum/win.n, slow=win.slow/win.n>0.6; newWin();
  if(!trial){ if(slow&&!hopeless&&lessSharp()) trial={from:quality,next:lessSharp(),before:avg};
    else if(quality<2&&lowT>30&&!rechecked){ rechecked=true; trial={from:quality,next:2,up:true}; } }
  else if(trial.next){ if(quality===trial.from&&!trial.up){ if(slow) trial.before=avg; else trial=null; } } // not changed yet: is it still slow?
  else if(trial.up){ if(slow){ trial.next=trial.from; trial.last=true; } else { trial=null; rechecked=false; } }
  else if(avg<trial.before*0.85){ trial=null; lowT=0; }
  else if(lessSharp()) trial.next=lessSharp();
  else { hopeless=true; trial.next=trial.from; trial.last=true; } }
// A new window size is painted from scratch anyway, and what was measured before it says nothing about it.
// A second chance that it cut short still counts as unused.
window.addEventListener('resize',function(){ if(trial){ quality=trial.from; if(trial.up&&!trial.last) rechecked=false; } trial=null; newWin(); resize(); });
// Is the level's own clock running?
function levelRuns(){ return mode==='play'&&!document.hidden&&!SDK.inAd&&!portraitBlocked(); }
function frame(ts){
  var raw=last?(ts-last)/1000:0, dt=Math.min(0.1,raw); last=ts; watchSpeed(raw);
  var blocked=portraitBlocked(); if(!blocked){ pollPad(); if(unpainted) paintAhead(); }
  if(blocked){ if(SDK.playing) SDK.stop(); letGo(); }
  else if(mode==='play'&&started&&!SDK.playing&&!SDK.inAd&&!S.won&&!document.hidden) SDK.start();
  if(SDK.inAd) acc=0;
  else if(levelRuns()){ acc+=dt; var n=0; while(acc>=DT&&n<6&&mode==='play'&&!SDK.inAd){ tick(); acc-=DT; n++; } if(n>=6) acc=0; }
  else { acc=0; transAcc+=dt; while(transAcc>=DT){ transAcc-=DT; runTrans(); } }
  animate(mode==='pause'?Math.min(dt,0.001):dt); render(mode==='play'?Math.min(1,acc/DT):1);
  requestAnimationFrame(frame);
}
var transAcc=0;
resize();
// Test hook: ?level=N opens that level directly (progress is not changed).
(function(){ var m=/[?&]level=(\d+)/.exec(location.search||''), n=m?Math.max(1,Math.min(LEVELS.length,+m[1])):0, back=save.unlocked>1&&!m;
  if(n) loadLevel(n-1); else { loadLevel(0); if(back) openTitle(); } })();
// A shared level link opens straight into that level.
(function(){ var m=/#L=([0-9a-l]+)/.exec(location.hash||''); if(m) openFriendLevel(m[1]); else if(/[?&]edit\b/.test(location.search||'')) openEditor(); })();
// Test hook: ?result=N opens the result screen with N deaths. Add &giveup for the give-up headline.
(function(){ var m=/[?&]result=(\d+)/.exec(location.search||''); if(!m) return; runDeaths=Math.max(0,+m[1]|0); openResult(!/[?&]giveup\b/.test(location.search||'')); })();
requestAnimationFrame(frame);
})();
