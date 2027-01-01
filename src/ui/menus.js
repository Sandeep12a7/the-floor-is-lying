// ---------- menus ----------
var buttons=[], focusIdx=0, lastNavCount=1;
function hitButton(x,y){ for(var i=buttons.length-1;i>=0;i--){ var b=buttons[i]; if(x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h) return b; } return null; }
function menuKey(code){ var nav=buttons.filter(function(b){return b.nav;}); if(!nav.length) return;
  if(code==='ArrowDown'||code==='ArrowRight'||code==='KeyS'||code==='KeyD'){ focusIdx=(focusIdx+1)%nav.length; SFX.click(); }
  else if(code==='ArrowUp'||code==='ArrowLeft'||code==='KeyW'||code==='KeyA'){ focusIdx=(focusIdx-1+nav.length)%nav.length; SFX.click(); }
  else if(code==='Enter'||code==='Space'){ SFX.click(); nav[focusIdx%nav.length].fn(); }
  else if((code==='Escape'||code==='KeyP')&&mode==='pause') resume();
  else if(code==='Escape'&&mode==='levels') closeLevels(); }
// Returning players get a menu on the opening stage. New players are already playing.
function openTitle(){ mode='title'; focusIdx=0; lvIdx=save.at; }
function playLevel(i){ startTrans(function(){ loadLevel(i); save.at=i; persist(); mode='play'; if(started) SDK.start(); applyAudio(); }); }
function openPause(){ if(mode!=='play') return; mode='pause'; focusIdx=0; SDK.stop(); applyAudio(); keys={l:false,r:false,j:false,t:false}; pointers={}; touchZones(); }
var levelsReturn='pause';
function openLevels(from){ levelsReturn=from; mode='levels'; focusIdx=0; }
function closeLevels(){ mode=(levelsReturn==='end'&&!resultSnap)?'pause':levelsReturn; focusIdx=0; }
function resume(){ mode='play'; applyAudio(); if(started) SDK.start(); }
function toggleSfx(){ save.sfx=!save.sfx; persist(); applyAudio(); }
function toggleMusic(){ save.music=!save.music; persist(); applyAudio(); }
function toggleCalm(){ save.calm=!calm(); persist(); }
document.addEventListener('visibilitychange',function(){ if(document.hidden){ openPause(); if(AC) AC.suspend()['catch'](function(){}); } });
window.addEventListener('blur',function(){ openPause(); });

