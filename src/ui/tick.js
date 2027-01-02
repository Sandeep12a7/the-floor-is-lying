// ---------- simulation tick ----------
function tick(){
  pollPad();
  if(trans){ trans.t++; if(trans.t===trans.mid) trans.fn(); if(trans.t>=trans.end) trans=null; }
  if(hitstop>0){ hitstop--; return; }
  if(S.dead){ if(--respawnT<=0) respawn(); return; }
  if(S.won){ winT++; if(winT===55){ if(custom) customWin(); else goNext(); } return; }
  introT++;
  prevP={x:S.p.x,y:S.p.y};
  var inp={l:keys.l||touch.l||pad.l, r:keys.r||touch.r||pad.r, j:keys.j||touch.j||pad.j};
  if((inp.l||inp.r||inp.j)&&!started){ started=true; SDK.start(); }
  if(inp.l||inp.r||inp.j) anyInput=true;
  var wasG=S.p.g, wasInv=S.inv;
  step(L,S,inp); frames++; runFrames++;
  if(S.p.g&&Math.abs(S.p.vx)>200&&frames%5===0) puff(S.p.x+PW/2-Math.sign(S.p.vx)*8,S.p.y+PHT,1,'rgba(200,190,255,.5)');
  if(S.inv!==wasInv){ SFX.flip(); flipFlash=60; }
  for(var i=0;i<S.ev.length;i++) onEvent(S.ev[i]); S.ev.length=0;
}
function onEvent(e){
  var p=S.p;
  if(e.k==='jump'){ SFX.jump(); squash={x:0.75,y:1.3}; puff(p.x+PW/2,p.y+PHT,5,'rgba(200,190,255,.6)'); }
  else if(e.k==='land'){ SFX.land(); squash={x:1.3,y:0.72}; puff(p.x+PW/2,p.y+PHT,6,'rgba(200,190,255,.6)'); }
  else if(e.k==='spring'){ SFX.spring(); squash={x:0.65,y:1.4}; springAnim[e.i]=12; }
  else if(e.k==='bonk'){ SFX.bonk(); }
  else if(e.k==='fire'){ firedAt[e.i]=S.f; staticDirty=true; var t=L.traps[e.i].type; if(t==='door'||t==='spikes'||t==='saw'||t==='slide') SFX.trap(); if(t==='appear') SFX.spring(); }
  else if(e.k==='thud'){ SFX.thud(); shake=Math.max(shake,8); puff(p.x,p.y,0); }
  else if(e.k==='die'){ SFX.die(); deaths++; runDeaths++; save.totalDeaths++; persist(); shake=12; hitstop=5; respawnT=38;
    for(var i=0;i<26;i++){ var a=Math.random()*Math.PI*2, v=120+Math.random()*320; parts.push({x:p.x+PW/2,y:p.y+PHT/2,vx:Math.cos(a)*v,vy:Math.sin(a)*v-120,life:0.7+Math.random()*0.4,max:1,c:i%3?C.player:C.danger,s:3+Math.random()*4,g:900}); } }
  else if(e.k==='win'){ SFX.win(); winT=0;
    if(!custom){ lastStars=1+(deaths<=3?1:0)+(frames<=PAR?1:0); save.stars[lvIdx]=Math.max(save.stars[lvIdx]|0,lastStars); var b=save.best[lvIdx]; if(b===undefined||deaths<b) save.best[lvIdx]=deaths;
    save.unlocked=Math.max(save.unlocked,Math.min(LEVELS.length,lvIdx+2)); persist();
      if(lvIdx>=4&&!save.makerHint){ save.makerHint=true; persist(); showToast('New: build your own trap level. Pause > Level maker.'); } }
    for(var j=0;j<30;j++){ var a2=Math.random()*Math.PI*2, v2=80+Math.random()*260; parts.push({x:S.door.x+15,y:S.door.y+30,vx:Math.cos(a2)*v2,vy:Math.sin(a2)*v2,life:0.9,max:1,c:j%2?C.glow:C.lipHi,s:3+Math.random()*3,g:200}); } }
}
function puff(x,y,n,col){ for(var i=0;i<n;i++) parts.push({x:x+(Math.random()-0.5)*10,y:y-2,vx:(Math.random()-0.5)*120,vy:-Math.random()*90,life:0.35+Math.random()*0.2,max:0.55,c:col,s:3+Math.random()*3,g:120}); }
function goNext(){ var n=lvIdx+1;
  // Natural pause between levels: the portal may show an ad here. Skipped instantly when there is no SDK.
  SDK.adBreak(function(){ startTrans(function(){ if(n>=LEVELS.length){ openResult(true); } else { loadLevel(n); if(mode==='play'&&started) SDK.start(); } }); }); }
function startTrans(fn){ trans={t:0,mid:22,end:44,fn:fn}; }

