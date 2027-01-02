// ---------- input ----------
var keys={l:false,r:false,j:false,t:false}, touch={l:false,r:false,j:false,t:false}, pad={l:false,r:false,j:false,t:false}, pointers={};
var KEYMAP={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'j',KeyW:'j',Space:'j',KeyZ:'j'};
window.addEventListener('keydown',function(e){ ensureAudio(); var k=KEYMAP[e.code];
  if(k||e.code==='Space'||e.code.indexOf('Arrow')===0) e.preventDefault(); if(SDK.inAd) return;
  if(mode==='edit'){ if(trans){ if(k) keys[k]=true; } else edKey(e.code); return; }
  if(mode!=='play'){ if(!trans) menuKey(e.code); return; }
  if(k){ keys[k]=true; if(!FORCE_TOUCH) touchMode=false; }
  if(e.code==='KeyP'||e.code==='Escape') openPause();
  else if(e.code==='KeyR'&&!e.repeat&&!S.won&&!trans) respawn();
  else if(e.code==='KeyM'){ toggleSfx(); }
},{passive:false});
window.addEventListener('keyup',function(e){ var k=KEYMAP[e.code]; if(k) keys[k]=false; });
function toLogical(e){ return {x:(e.clientX-offX)/scale,y:(e.clientY-offY)/scale,sx:e.clientX,sy:e.clientY}; }
function tR(){ return Math.max(34,Math.min(64,Math.min(W,H)*0.11)); }
// Where the round buttons are drawn. Touch areas are much bigger than the circles.
function padSpots(){ var r=tR(), y=H-r*1.25-6, lx=r*1.15+6+safeL, jr=r*1.15; return {r:r,jr:jr,y:y,lx:lx,rx:lx+r*2.2,jx:W-Math.max(offX/2,jr+8+safeR)}; }
function touchZones(){ touch.l=touch.r=touch.j=touch.t=false; for(var id in pointers){ var p=pointers[id]; if(p.ui) continue;
  var c=padSpots(); if(p.sx>W*0.55) touch.j=true; else if(p.sx<(c.lx+c.rx)/2) touch.l=true; else if(p.sx<W*0.45) touch.r=true; } }
cv.addEventListener('pointerdown',function(e){ ensureAudio(); if(SDK.inAd){ e.preventDefault(); return; } var p=toLogical(e); if(e.pointerType==='touch') touchMode=true;
  var hit=trans?null:hitButton(p.x,p.y); if(hit){ SFX.click(); hit.fn(); pointers[e.pointerId]={x:p.x,y:p.y,ui:true}; e.preventDefault(); return; }
  if(mode==='edit'&&!trans){ edDrag=e.pointerId; edPaint(p,true); try{cv.setPointerCapture(e.pointerId);}catch(_){} e.preventDefault(); return; }
  if(mode==='play'&&e.pointerType!=='mouse'){ pointers[e.pointerId]={x:p.x,y:p.y,sx:p.sx,sy:p.sy}; try{cv.setPointerCapture(e.pointerId);}catch(_){} touchZones(); }
  e.preventDefault(); });
cv.addEventListener('pointermove',function(e){ var p=toLogical(e); hover=p; if(mode==='edit'&&edDrag===e.pointerId){ edPaint(p,false); return; } if(pointers[e.pointerId]&&!pointers[e.pointerId].ui){ pointers[e.pointerId].x=p.x; pointers[e.pointerId].y=p.y; pointers[e.pointerId].sx=p.sx; pointers[e.pointerId].sy=p.sy; touchZones(); } });
function endPtr(e){ if(edDrag===e.pointerId){ edDrag=null; edSave(); } delete pointers[e.pointerId]; touchZones(); }
cv.addEventListener('pointerup',endPtr); cv.addEventListener('pointercancel',endPtr);
window.addEventListener('touchend',function(){ ensureAudio(); },{passive:true});
cv.addEventListener('contextmenu',function(e){ e.preventDefault(); });
var hover={x:-1,y:-1};
// Forget everything that is held down.
function letGo(){ keys={l:false,r:false,j:false,t:false}; pointers={}; touchZones(); }
// Gamepad. Held directions and A steer the hero; each new press also works like a key in the menus and the maker.
var padWas={}, padHold=false; // padHold: A went down in a menu, so it is not a jump until it is let go
function pollPad(){ var gps=[], now_={}, k, fresh=''; try{ gps=navigator.getGamepads&&navigator.getGamepads()||[]; }catch(e){} // some portals forbid gamepads
  pad.l=pad.r=pad.j=false;
  for(var i=0;i<gps.length;i++){ var g=gps[i]; if(!g) continue; var ax=g.axes[0]||0, ay=g.axes[1]||0, b=function(n){ return !!(g.buttons[n]&&g.buttons[n].pressed); }, far=function(v,name){ return v>(padWas[name]?0.3:0.5); };
    if(ax<-0.4||b(14)) pad.l=true; if(ax>0.4||b(15)) pad.r=true;
    var held={A:b(0),B:b(1),X:b(2),Y:b(3),Start:b(9),ArrowUp:b(12)||far(-ay,'ArrowUp'),ArrowDown:b(13)||far(ay,'ArrowDown'),ArrowLeft:b(14)||far(-ax,'ArrowLeft'),ArrowRight:b(15)||far(ax,'ArrowRight')};
    for(k in held) if(held[k]) now_[k]=true; }
  for(k in now_) if(!padWas[k]&&!fresh) fresh=k;
  padWas=now_; padHold=!!now_.A&&(padHold||mode!=='play'); pad.j=!!now_.A&&!padHold;
  if(fresh){ ensureAudio(); if(!FORCE_TOUCH) touchMode=false; padPress(fresh); } }
function padPress(name){ if(trans||SDK.inAd) return; if(mode==='play'){ if(name==='Start') openPause(); return; }
  var code={A:'Space',B:'Escape',X:'KeyE',Y:'KeyQ',Start:mode==='pause'?'Escape':mode==='edit'?'KeyT':'Enter'}[name]||name; if(mode==='edit') edKey(code); else menuKey(code); }

