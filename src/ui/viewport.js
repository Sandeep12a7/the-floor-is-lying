// ---------- viewport ----------
var DPR=1,scale=1,offX=0,offY=0,W=0,H=0,RES=1,quality=2,safeL=0,safeR=0;
function resize(){ DPR=Math.min(quality,window.devicePixelRatio||1); W=window.innerWidth; H=window.innerHeight;
  cv.width=Math.max(1,Math.round(W*DPR)); cv.height=Math.max(1,Math.round(H*DPR));
  scale=Math.min(W/VW,H/VH); offX=(W-VW*scale)/2; offY=(H-VH*scale)/2; RES=Math.min(2.5,Math.max(0.5,scale*DPR));
  try{ var cs=getComputedStyle(document.documentElement); safeL=parseFloat(cs.getPropertyValue('--sl'))||0; safeR=parseFloat(cs.getPropertyValue('--sr'))||0; }catch(e){}
  clearArt(); }
(function(){ var st=document.createElement('style'); st.textContent=':root{--sl:env(safe-area-inset-left,0px);--sr:env(safe-area-inset-right,0px)}'; document.head.appendChild(st); })();
window.addEventListener('resize',resize);

