// Phones and tablets show touch controls and touch hints from the very first frame.
function isTouchDevice(){ try{ return (window.matchMedia&&matchMedia('(pointer: coarse)').matches)||navigator.maxTouchPoints>0; }catch(e){ return false; } }
// A phone held upright: the level is wide, so ask for landscape instead of drawing a tiny strip.
var QS=location.search||''; var FORCE_TOUCH=/[?&]touch\b/.test(QS);
function portraitBlocked(){ return touchMode&&H>W&&Math.min(W,H)<820; }

// ---------- game state ----------
var mode='play', lvIdx=save.at, L, S, prevP, deaths=0, frames=0, parts=[], shake=0, hitstop=0, respawnT=0, winT=0, introT=0, introA=0,
    started=false, anyInput=false, jumped=false, squash={x:1,y:1}, blinkT=2, springAnim={}, flipFlash=0, trail=[], fearT=0, flash=0,
    trans=null, touchMode=FORCE_TOUCH||isTouchDevice(), runDeaths=0, runFrames=0, firedAt={}, lastStars=0,
    stuck=0, // deaths since the last checkpoint
    said={}, line={msg:'',t:0,q:[]}, corpse=null, deathMsg='', causeN={}, openA=0;
function parOf(){ return (L.def.par||20)*60; }
// Start the current level (L) from a checkpoint, or from the beginning.
function placeHero(cp){ S=newState(L,cp); prevP={x:S.p.x,y:S.p.y}; firedAt={}; springAnim={}; squash={x:0.6,y:1.35}; trail=[]; corpse=null; S.tr.forEach(function(st){ st.px=st.ox; st.py=st.oy; }); if(L.def.scene) sceneNow(); snapCam(); }
function freshLevel(level){ if(L!==level){ art.chunks={}; art.groups={}; } L=level; deaths=0; frames=0; parts=[]; respawnT=0; winT=0; introT=0; introA=0; stuck=0; said={}; line={msg:'',t:0,q:[]}; face.w=0; face.mood='idle'; shake=0; flash=0; placeHero(0); }
function loadLevel(i){ var scene=L&&L.def.scene; lvIdx=i; if(scene||world!==worldOf(i)) clearArt(); applyWorld(worldOf(i)); freshLevel(LEVELS[i]); paintAhead(); }
// Paint the whole level while the curtain is shut, so nothing has to be painted in the middle of a jump.
var unpainted=false; // the screen changed size, so all pictures were thrown away
function paintAhead(){ unpainted=false; var w=world, list=L.def.scene?[0,1,2,3]:[w]; list.forEach(function(k){ applyWorld(k); buildSet(); if(k===1) [0,1,2].forEach(waveStrip); for(var cy=0;cy*SH<L.h;cy++) for(var cx=0;cx*SW<L.w;cx++) chunk(cx,cy); for(var c in L.groups) if(L.groups[c].solids.length) groupSprite(c,L.traps[L.groups[c].trap]); }); applyWorld(w); buildSet(); L.traps.forEach(function(t){ if(t.type==='chase') (t.skin==='wave'?waveSprite:t.skin==='rug'?rugSprite:bossSprite)(); if(t.type==='tide'){ liquidSprite(t.kill==='lava'); if(t.kill==='lava') hazeSprite(); } if(t.type==='lamp') holeSprite(560,1); });
  if(L.def.dark) [184,188,192,196].forEach(function(r){ holeSprite(r,1); }); } // the hero's light breathes between these sizes
function respawn(){ placeHero(S.cp); puff(S.p.x+PW/2,S.p.y+PHT,8,P.lipHi); }
function restartLevel(){ freshLevel(L); }
// Scene Change repaints the whole stage while you stand on it.
function sceneNow(){ var w=Math.floor(S.f/L.def.scene)%4; if(w!==world){ applyWorld(w); return true; } return false; }

// ---------- camera ----------
function camGoal(){ var p=S.p, ahead=90; for(var i=0;i<L.traps.length;i++) if(L.traps[i].type==='chase'&&S.tr[i].on&&!S.tr[i].done) ahead=10; var x=p.x+PW/2-VW/2+p.face*ahead, y=p.y-VH*0.56; return [Math.max(0,Math.min(L.w*T-VW,x)),Math.max(0,Math.min(L.h*T-VH,y))]; }
function snapCam(){ var c=camGoal(); cam.x=c[0]; cam.y=c[1]; }
function moveCam(dt){ var c=camGoal(); cam.x+=(c[0]-cam.x)*(1-Math.exp(-dt*5)); cam.y+=(c[1]-cam.y)*(1-Math.exp(-dt*7)); }

