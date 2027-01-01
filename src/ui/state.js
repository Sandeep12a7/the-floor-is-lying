// Phones and tablets show touch controls and touch hints from the very first frame.
function isTouchDevice(){ try{ return (window.matchMedia&&matchMedia('(pointer: coarse)').matches)||navigator.maxTouchPoints>0; }catch(e){ return false; } }
// A phone held upright: the level is wide, so ask for landscape instead of drawing a tiny strip.
var QS=location.search||''; var FORCE_TOUCH=/[?&]touch\b/.test(QS);
function portraitBlocked(){ return touchMode&&H>W&&Math.min(W,H)<820; }

// ---------- game state ----------
var mode='play', lvIdx=Math.min(save.unlocked,LEVELS.length)-1, L, S, prevP, deaths=0, frames=0, parts=[], shake=0, hitstop=0,
    respawnT=0, winT=0, introT=0, started=false, anyInput=false, squash={x:1,y:1}, blinkT=120, springAnim={}, flipFlash=0,
    trans=null, touchMode=FORCE_TOUCH||isTouchDevice(), runDeaths=0, runFrames=0, firedAt={},
    lastStars=0, PAR=20*60;
function loadLevel(i){ lvIdx=i; L=LEVELS[i]; applyWorld(worldOf(i)); S=newState(L); prevP={x:S.p.x,y:S.p.y}; deaths=0; frames=0; parts=[];
  respawnT=0; winT=0; introT=0; firedAt={}; staticDirty=true; springAnim={}; }
function respawn(){ staticDirty=true; S=newState(L); prevP={x:S.p.x,y:S.p.y}; firedAt={}; squash={x:1,y:1}; springAnim={}; }
// Test hook: ?level=N opens that level directly (progress is not changed).
(function(){ var m=/[?&]level=(\d+)/.exec(location.search||''); if(m){ var n=Math.max(1,Math.min(LEVELS.length,+m[1])); lvIdx=n-1; } })();
loadLevel(lvIdx);

