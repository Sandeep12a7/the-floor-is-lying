// ---------- frame ----------
var acc=0,last=0;
function render(alpha){
  ctx.setTransform(DPR,0,0,DPR,0,0); ctx.fillStyle='#0d0b1c'; ctx.fillRect(0,0,W,H);
  if(staticDirty) buildStatic();
  var sx=0,sy=0; if(shake>0){ sx=(Math.random()-0.5)*shake; sy=(Math.random()-0.5)*shake; }
  ctx.save(); ctx.beginPath(); ctx.rect(offX,offY,VW*scale,VH*scale); ctx.clip();
  ctx.drawImage(staticCanvas,offX+sx*scale,offY+sy*scale,VW*scale,VH*scale);
  ctx.setTransform(DPR*scale,0,0,DPR*scale,DPR*(offX+sx*scale),DPR*(offY+sy*scale));
  drawSaws(ctx); drawGroups(ctx); drawSprings(ctx); drawDoor(ctx); drawPlayer(ctx,alpha); drawParts(ctx); if(mode==='edit') drawEditMarks(ctx);
  ctx.setTransform(DPR*scale,0,0,DPR*scale,DPR*offX,DPR*offY);
  buttons=[];
  if(mode==='play'){ drawHUD(); } else if(mode==='edit'){ drawEditor(); } else { drawHUD(); buttons=[]; if(mode==='pause') drawPause(); else if(mode==='levels') drawLevels(); else if(mode==='friendEnd') drawFriendEnd(); else drawEnd(); }
  lastNavCount=Math.max(1,buttons.filter(function(q){return q.nav;}).length);
  if(trans){ var k=trans.t<trans.mid?trans.t/trans.mid:1-(trans.t-trans.mid)/(trans.end-trans.mid), r=(1-k)*720;
    ctx.fillStyle='#0d0b1c'; ctx.beginPath(); ctx.rect(0,0,VW,VH); ctx.arc(S.p.x+PW/2,S.p.y+PHT/2,Math.max(0,r),0,Math.PI*2,true); ctx.fill('evenodd'); }
  if(toast.t>0){ toast.t--; ctx.globalAlpha=Math.min(1,toast.t/20); ctx.font='800 16px '+FONT; var tw=ctx.measureText(toast.msg).width+36;
    var ty0=mode==='edit'?110:mode==='end'?492:16; ctx.fillStyle='rgba(21,18,43,.95)'; rr(ctx,VW/2-tw/2,ty0,tw,40,12); ctx.fill(); ctx.strokeStyle=C.truth; ctx.lineWidth=2; rr(ctx,VW/2-tw/2+1,ty0+1,tw-2,38,11); ctx.stroke();
    text(toast.msg,VW/2,ty0+20,16,C.ui,'center',800); ctx.globalAlpha=1; }
  ctx.restore(); drawTouch();
}
function frame(now){
  var dt=last?Math.min(0.1,(now-last)/1000):0; last=now;
  var blocked=portraitBlocked();
  if(blocked){ if(SDK.playing) SDK.stop(); keys={l:false,r:false,j:false,t:false}; pointers={}; touchZones(); }
  else if(mode==='play'&&started&&!SDK.playing&&!SDK.inAd&&!S.won&&!document.hidden) SDK.start();
  if(mode==='play'&&!document.hidden&&!blocked){ acc+=dt; var n=0; while(acc>=DT&&n<6){ tick(); acc-=DT; n++; } if(n>=6) acc=0; }
  else { acc=0; if(trans){ trans.t++; if(trans.t===trans.mid) trans.fn(); if(trans.t>=trans.end) trans=null; } }
  if(shake>0) shake=Math.max(0,shake-dt*40);
  updateParts(dt); render(mode==='play'?Math.min(1,acc/DT):1);
  requestAnimationFrame(frame);
}
// A shared level link opens straight into that level.
(function(){ var m=/#L=([0-9a-l]+)/.exec(location.hash||''); if(m) openFriendLevel(m[1]); else if(/[?&]edit\b/.test(location.search||'')) openEditor(); })();
// Test hook: ?result=N opens the result screen with N deaths. Add &giveup for the give-up headline.
(function(){ var m=/[?&]result=(\d+)/.exec(location.search||''); if(!m) return; runDeaths=Math.max(0,+m[1]|0); openResult(!/[?&]giveup\b/.test(location.search||'')); })();
requestAnimationFrame(frame);
})();

