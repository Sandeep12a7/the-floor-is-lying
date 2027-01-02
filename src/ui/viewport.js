// ---------- viewport ----------
// The stage starts and ends on whole screen pixels. Then a picture drawn once at screen size can be copied as it is;
// one that starts between two pixels is smoothed again on every frame, which is about 6 times slower without a graphics card.
// PX: screen pixels per game unit. stX, stY, stW, stH: the stage in screen pixels. orgX, orgY: where the level's 0,0 is. sharp: art is cached at screen size.
var PX=1,stX=0,stY=0,stW=0,stH=0,orgX=0,orgY=0,sharp=true;
var DPR=1,scale=1,offX=0,offY=0,W=0,H=0,RES=1,quality=2,safeL=0,safeR=0;
function resize(){ DPR=Math.min(quality,window.devicePixelRatio||1); W=window.innerWidth; H=window.innerHeight;
  cv.width=Math.max(1,Math.round(W*DPR)); cv.height=Math.max(1,Math.round(H*DPR));
  scale=Math.min(W/VW,H/VH); PX=scale*DPR; RES=Math.min(2.5,Math.max(0.5,PX)); sharp=RES===PX;
  stX=Math.round((W-VW*scale)/2*DPR); stY=Math.round((H-VH*scale)/2*DPR); stW=px(VW*PX); stH=px(VH*PX); offX=stX/DPR; offY=stY/DPR;
  try{ var cs=getComputedStyle(document.documentElement); safeL=parseFloat(cs.getPropertyValue('--sl'))||0; safeR=parseFloat(cs.getPropertyValue('--sr'))||0; }catch(e){}
  clearArt(); unpainted=true; }
(function(){ var st=document.createElement('style'); st.textContent=':root{--sl:env(safe-area-inset-left,0px);--sr:env(safe-area-inset-right,0px)}'; document.head.appendChild(st); })();
window.addEventListener('resize',resize);

