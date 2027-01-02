// ---------- input ----------
var keys={l:false,r:false,j:false,t:false}, touch={l:false,r:false,j:false,t:false}, pad={l:false,r:false,j:false,t:false}, pointers={};
var KEYMAP={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'j',KeyW:'j',Space:'j',KeyZ:'j'};
window.addEventListener('keydown',function(e){ ensureAudio(); var k=KEYMAP[e.code];
  if(k||e.code==='Space'||e.code.indexOf('Arrow')===0) e.preventDefault();
  if(mode==='edit'){ if(trans){ if(k) keys[k]=true; } else edKey(e.code); return; }
  if(mode!=='play'){ menuKey(e.code); return; }
  if(k){ keys[k]=true; if(!FORCE_TOUCH) touchMode=false; }
  if(e.code==='KeyP'||e.code==='Escape') openPause();
  else if(e.code==='KeyR'&&!e.repeat&&!S.won) respawn();
  else if(e.code==='KeyM'){ toggleSfx(); }
},{passive:false});
window.addEventListener('keyup',function(e){ var k=KEYMAP[e.code]; if(k) keys[k]=false; });
function toLogical(e){ return {x:(e.clientX-offX)/scale,y:(e.clientY-offY)/scale,sx:e.clientX,sy:e.clientY}; }
function tR(){ return Math.max(34,Math.min(64,Math.min(W,H)*0.11)); }
function touchZones(){ touch.l=touch.r=touch.j=touch.t=false; for(var id in pointers){ var p=pointers[id]; if(p.ui) continue;
  var r=tR(); if(p.sx>W*0.55) touch.j=true; else if(p.sx<r*2.55) touch.l=true; else if(p.sx<W*0.45) touch.r=true; } }
cv.addEventListener('pointerdown',function(e){ ensureAudio(); var p=toLogical(e); if(e.pointerType==='touch') touchMode=true;
  var hit=hitButton(p.x,p.y); if(hit){ SFX.click(); hit.fn(); pointers[e.pointerId]={x:p.x,y:p.y,ui:true}; e.preventDefault(); return; }
  if(mode==='edit'&&!trans){ edDrag=e.pointerId; edPaint(p,true); try{cv.setPointerCapture(e.pointerId);}catch(_){} e.preventDefault(); return; }
  if(mode==='play'&&e.pointerType!=='mouse'){ pointers[e.pointerId]={x:p.x,y:p.y,sx:p.sx,sy:p.sy}; try{cv.setPointerCapture(e.pointerId);}catch(_){} touchZones(); }
  e.preventDefault(); });
cv.addEventListener('pointermove',function(e){ var p=toLogical(e); hover=p; if(mode==='edit'&&edDrag===e.pointerId){ edPaint(p,false); return; } if(pointers[e.pointerId]&&!pointers[e.pointerId].ui){ pointers[e.pointerId].x=p.x; pointers[e.pointerId].y=p.y; pointers[e.pointerId].sx=p.sx; pointers[e.pointerId].sy=p.sy; touchZones(); } });
function endPtr(e){ if(edDrag===e.pointerId){ edDrag=null; edSave(); } delete pointers[e.pointerId]; touchZones(); }
cv.addEventListener('pointerup',endPtr); cv.addEventListener('pointercancel',endPtr);
window.addEventListener('touchend',function(){ ensureAudio(); },{passive:true});
cv.addEventListener('contextmenu',function(e){ e.preventDefault(); });
var hover={x:-1,y:-1};
function pollPad(){ pad.l=pad.r=pad.j=pad.t=false; var gps=navigator.getGamepads?navigator.getGamepads():[]; for(var i=0;i<gps.length;i++){ var g=gps[i]; if(!g) continue;
  var ax=g.axes[0]||0; pad.l=pad.l||ax<-0.4||(g.buttons[14]&&g.buttons[14].pressed); pad.r=pad.r||ax>0.4||(g.buttons[15]&&g.buttons[15].pressed);
  pad.j=pad.j||(g.buttons[0]&&g.buttons[0].pressed); pad.t=pad.t||(g.buttons[1]&&g.buttons[1].pressed)||(g.buttons[2]&&g.buttons[2].pressed)||(g.buttons[6]&&g.buttons[6].pressed); if(g.buttons[9]&&g.buttons[9].pressed&&!padStart&&mode==='play') openPause(); padStart=!!(g.buttons[9]&&g.buttons[9].pressed); } }
var padStart=false;

