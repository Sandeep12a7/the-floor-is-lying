// ---------- viewport ----------
var DPR=1,scale=1,offX=0,offY=0,W=0,H=0,staticCanvas=null,staticDirty=true;
function resize(){ DPR=Math.min(2,window.devicePixelRatio||1); W=window.innerWidth; H=window.innerHeight;
  cv.width=Math.max(1,Math.round(W*DPR)); cv.height=Math.max(1,Math.round(H*DPR));
  scale=Math.min(W/VW,H/VH); offX=(W-VW*scale)/2; offY=(H-VH*scale)/2; staticDirty=true; }
window.addEventListener('resize',resize); resize();

