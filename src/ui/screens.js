// ---------- UI ----------
function button(id,x,y,w,h,label,fn,opt){ opt=opt||{}; var b={id:id,x:x,y:y,w:w,h:h,fn:fn,nav:opt.nav!==false};
  var navPos=buttons.filter(function(q){return q.nav;}).length; buttons.push(b);
  var focused=b.nav&&mode!=='play'&&navPos===((focusIdx%lastNavCount)+lastNavCount)%lastNavCount&&!touchMode;
  var hov=hover.x>=x&&hover.x<=x+w&&hover.y>=y&&hover.y<=y+h;
  ctx.fillStyle=opt.primary?C.player:(hov||focused?'#3d3470':'#2a2350'); rr(ctx,x,y,w,h,10); ctx.fill();
  if(focused||hov){ ctx.strokeStyle=opt.primary?'#fff':C.lip; ctx.lineWidth=2; rr(ctx,x+1,y+1,w-2,h-2,9); ctx.stroke(); }
  ctx.fillStyle=opt.primary?C.face:C.ui; ctx.font=(opt.size||'700 18px')+' '+FONT; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(label,x+w/2,y+h/2+1);
  if(opt.locked){ ctx.fillStyle=C.uiDim; } return b; }
function text(s,x,y,size,col,align,weight){ ctx.font=(weight||800)+' '+size+'px '+FONT; ctx.fillStyle=col||C.ui; ctx.textAlign=align||'left'; ctx.textBaseline='middle'; ctx.fillText(s,x,y); }
function iconBtn(id,x,y,draw,fn){ buttons.push({id:id,x:x-4,y:y-4,w:44,h:44,fn:fn,nav:false}); ctx.fillStyle='rgba(42,35,80,.85)'; rr(ctx,x,y,36,36,9); ctx.fill(); draw(x,y); }
function fmtTime(f){ var s=f/60, m=Math.floor(s/60); return m+':'+('0'+Math.floor(s%60)).slice(-2); }
function drawHUD(){
  var hb=ctx.createLinearGradient(0,0,0,70); hb.addColorStop(0,'rgba(10,8,22,.7)'); hb.addColorStop(1,'rgba(10,8,22,0)'); ctx.fillStyle=hb; ctx.fillRect(0,0,VW,70);
  if(custom){ text(L.def.name,20,26,18,C.ui,'left',800); text('LEVEL MAKER',20,50,11,C.uiDim,'left',800); }
  else { text((lvIdx+1)+'',20,26,22,C.player); text(L.def.name,(lvIdx>=9?52:46),26,18,C.ui,'left',700);
  text(WORLDS[worldOf(lvIdx)].toUpperCase()+' · WORLD '+(worldOf(lvIdx)+1),20,50,11,C.uiDim,'left',800);
  star(ctx,VW/2-62,27,8,frames<=PAR?C.player:'#3a3266'); text('Under 0:20',VW/2-48,28,14,frames<=PAR?C.ui:C.uiDim,'left',800); }
  var re=(touchMode&&fsAble()?VW-188:VW-144)-16, dx=re-80; ctx.fillStyle=C.danger; ctx.beginPath(); ctx.arc(dx,26,8,Math.PI,0); ctx.lineTo(dx+6,34); ctx.lineTo(dx-6,34); ctx.fill();
  ctx.fillStyle=C.bgTop; ctx.fillRect(dx-4,24,3,3); ctx.fillRect(dx+2,24,3,3);
  text(String(deaths),dx+15,27,18,C.ui,'left',800); text(fmtTime(frames),re,27,16,C.uiDim,'right',700);
  iconBtn('mute',VW-100,9,function(x,y){ ctx.fillStyle=C.ui; ctx.beginPath(); ctx.moveTo(x+9,y+14); ctx.lineTo(x+14,y+14); ctx.lineTo(x+20,y+9); ctx.lineTo(x+20,y+27); ctx.lineTo(x+14,y+22); ctx.lineTo(x+9,y+22); ctx.fill();
    ctx.strokeStyle=save.sfx?C.ui:C.danger; ctx.lineWidth=2.4; ctx.beginPath(); if(save.sfx){ ctx.arc(x+21,y+18,6,-0.9,0.9); } else { ctx.moveTo(x+23,y+13); ctx.lineTo(x+30,y+23); ctx.moveTo(x+30,y+13); ctx.lineTo(x+23,y+23); } ctx.stroke(); }, toggleSfx);
  iconBtn('restart',VW-144,9,function(x,y){ ctx.strokeStyle=C.ui; ctx.lineWidth=2.6; ctx.beginPath(); ctx.arc(x+18,y+19,8,-0.6,Math.PI*1.45); ctx.stroke();
    ctx.fillStyle=C.ui; ctx.beginPath(); ctx.moveTo(x+28,y+9); ctx.lineTo(x+28,y+18); ctx.lineTo(x+19,y+15); ctx.closePath(); ctx.fill(); }, function(){ if(mode==='play'&&!S.won) respawn(); });
  if(touchMode&&fsAble()) iconBtn('fs',VW-188,9,function(x,y){ ctx.strokeStyle=C.ui; ctx.lineWidth=2.6; ctx.beginPath();
    [[9,15,9,9,15,9],[21,9,27,9,27,15],[27,21,27,27,21,27],[15,27,9,27,9,21]].forEach(function(q){ ctx.moveTo(x+q[0],y+q[1]); ctx.lineTo(x+q[2],y+q[3]); ctx.lineTo(x+q[4],y+q[5]); }); ctx.stroke(); }, toggleFullscreen);
  iconBtn('pause',VW-56,9,function(x,y){ ctx.fillStyle=C.ui; ctx.fillRect(x+12,y+10,4,16); ctx.fillRect(x+20,y+10,4,16); }, openPause);
  if(S.inv||flipFlash>0){ if(flipFlash>0) flipFlash--; var a=S.inv?0.35+0.15*Math.sin(S.f*0.15):flipFlash/60*0.4;
    ctx.strokeStyle='rgba(255,93,200,'+a.toFixed(2)+')'; ctx.lineWidth=10; ctx.strokeRect(5,5,VW-10,VH-10);
    if(S.inv) text('⇄ CONTROLS FLIPPED',VW/2,62,16,C.flip,'center',800); }
  if(introT<150&&!S.won){ var al=introT<120?1:(150-introT)/30; ctx.globalAlpha=al;
    if(!custom&&lvIdx===0&&save.best[0]===undefined){ text('THE FLOOR IS LYING',VW/2,140,48,C.player,'center',900); text('Nothing here is what it seems.',VW/2,186,20,C.ui,'center',700); }
    else { text(L.def.name,VW/2,150,44,C.ui,'center',900); text(L.def.sub,VW/2,192,20,C.uiDim,'center',600); } ctx.globalAlpha=1; }
  if((custom?custom.kind==='friend':lvIdx===0)&&!anyInput){ var t=S.f; ctx.globalAlpha=0.75+0.25*Math.sin(t*0.1);
    if(touchMode) text('Use ◀ ▶ to move · tap ▲ to jump',VW/2,270,18,C.ui,'center',700);
    else { keycap(VW/2-130,252,'←'); keycap(VW/2-92,252,'→'); text('move',VW/2-40,270,18,C.ui,'left',700); keycap(VW/2+40,252,'↑'); text('or Space to jump',VW/2+80,270,18,C.ui,'left',700); }
    ctx.globalAlpha=1; }
  if(S.won&&winT>8&&!custom){ var a2=Math.min(1,(winT-8)/10); ctx.globalAlpha=a2;     ctx.fillStyle=C.panel; rr(ctx,VW/2-200,180,400,150,16); ctx.fill();
    text('Level clear',VW/2,212,30,C.player,'center',900);
    text(deaths===0?'Flawless. Suspicious.':deaths+(deaths===1?' death':' deaths')+' · '+fmtTime(frames),VW/2,244,17,C.ui,'center',700);
    var labels=['Cleared','3 deaths or fewer','Under 0:20'], got=[true,deaths<=3,frames<=PAR];
    for(var si=0;si<3;si++){ var sx2=VW/2-130+si*130, pop=Math.min(1,Math.max(0,(winT-14-si*6)/6)); ctx.save(); ctx.translate(sx2,282); ctx.scale(0.6+0.4*pop,0.6+0.4*pop); star(ctx,0,0,14,got[si]?C.player:'#3a3266'); ctx.restore();
      text(labels[si],sx2,308,11,got[si]?C.ui:C.uiDim,'center',700); } ctx.globalAlpha=1; }
  if(S.dead&&respawnT<30){ var Q={fakedoor:['That door lied.','Wrong door.'],squish:['Flattened.','Pancake.'],saw:['Sliced.','Saw that coming?'],spike:['Pointy.','Ouch.'],fall:['Long way down.','The floor lied.']}[S.cause]||['Again!'];
    text(Q[deaths%Q.length],VW/2,VH/2-40,22,C.ui,'center',800); }
}
function star(g,x,y,r,col){ g.fillStyle=col; g.beginPath(); for(var i=0;i<10;i++){ var a=-Math.PI/2+i*Math.PI/5, rad=i%2?r*0.45:r; g.lineTo(x+Math.cos(a)*rad,y+Math.sin(a)*rad); } g.closePath(); g.fill(); }
function keycap(x,y,k){ ctx.fillStyle='#2a2350'; rr(ctx,x,y,32,34,7); ctx.fill(); ctx.strokeStyle=C.lip; ctx.lineWidth=2; rr(ctx,x+1,y+1,30,32,6); ctx.stroke(); text(k,x+16,y+18,18,C.ui,'center',800); }
function drawTouch(){ if(!touchMode) return; ctx.setTransform(DPR,0,0,DPR,0,0);
  if(portraitBlocked()){ drawRotate(); return; }
  if(mode!=='play') return; var r=tR(), y=H-r*1.25-6; ctx.globalAlpha=0.42;
  function circ(cx,cy,rad,on,onCol){ ctx.fillStyle=on?onCol:'rgba(42,35,80,.92)'; ctx.beginPath(); ctx.arc(cx,cy,rad,0,7); ctx.fill(); ctx.strokeStyle='rgba(155,140,240,.6)'; ctx.lineWidth=2; ctx.stroke(); }
  function tri(cx,cy,sz,dir,col){ ctx.fillStyle=col; ctx.beginPath(); if(dir==='u'){ ctx.moveTo(cx-sz,cy+sz*0.6); ctx.lineTo(cx+sz,cy+sz*0.6); ctx.lineTo(cx,cy-sz*0.8); }
    else { var d=dir==='l'?-1:1; ctx.moveTo(cx+d*sz*0.8,cy); ctx.lineTo(cx-d*sz*0.6,cy-sz); ctx.lineTo(cx-d*sz*0.6,cy+sz); } ctx.fill(); }
  var lx=r*1.15+6, rx=lx+r*2.2; circ(lx,y,r,touch.l,C.lip); tri(lx,y,r*0.38,'l',C.ui); circ(rx,y,r,touch.r,C.lip); tri(rx,y,r*0.38,'r',C.ui);
  var jr=r*1.15, jx=W-Math.max(offX/2,jr+8); circ(jx,y,jr,touch.j,C.player); tri(jx,y,r*0.4,'u',touch.j?C.face:C.ui);
  ctx.globalAlpha=1; }
// Full-screen "rotate your phone" card, drawn in screen pixels. The game is frozen behind it.
function drawRotate(){ var g=ctx, cx=W/2, cy=H/2, s=Math.min(W,H)/390, t=performance.now()/1000;
  var grd=g.createLinearGradient(0,0,0,H); grd.addColorStop(0,C.bgTop); grd.addColorStop(1,C.bgBot); g.fillStyle=grd; g.fillRect(0,0,W,H);
  text('THE FLOOR IS LYING',cx,cy-170*s,26*s,C.player,'center',900);
  // phone icon tipping over to landscape, with a curved arrow
  var a=Math.min(1,Math.max(0,(Math.sin(t*2.2)+0.3)))*Math.PI/2;
  g.save(); g.translate(cx,cy-20*s); g.rotate(-a); g.fillStyle='#2a2350'; rr(g,-34*s,-58*s,68*s,116*s,12*s); g.fill();
  g.strokeStyle=C.lip; g.lineWidth=4*s; rr(g,-34*s,-58*s,68*s,116*s,12*s); g.stroke();
  g.fillStyle=C.player; rr(g,-24*s,-46*s,48*s,84*s,6*s); g.fill(); g.restore();
  g.strokeStyle=C.truth; g.lineWidth=4*s; g.beginPath(); g.arc(cx,cy-20*s,92*s,-2.6,-1.2); g.stroke();
  var ex=cx+Math.cos(-1.2)*92*s, ey=cy-20*s+Math.sin(-1.2)*92*s; g.fillStyle=C.truth; g.beginPath(); g.moveTo(ex+10*s,ey+2*s); g.lineTo(ex-6*s,ey-8*s); g.lineTo(ex-4*s,ey+12*s); g.fill();
  text('Rotate your phone',cx,cy+110*s,24*s,C.ui,'center',900);
  text('This game plays sideways.',cx,cy+142*s,16*s,C.uiDim,'center',700); }
function drawPause(){ ctx.fillStyle='rgba(12,10,26,.72)'; ctx.fillRect(0,0,VW,VH); var sh=canShare()&&!custom, give=!custom;
  var py=give?62:90, ph=(sh?400:344)+(give?56:0);
  ctx.fillStyle=C.panel; rr(ctx,VW/2-170,py,340,ph,18); ctx.fill(); text('Paused',VW/2,py+42,34,C.ui,'center',900);
  text((custom?L.def.name:'Level '+(lvIdx+1))+' · '+deaths+' deaths',VW/2,py+76,16,C.uiDim,'center',700);
  var y=py+102; button('resume',VW/2-130,y,260,46,'Resume',resume,{primary:true});
  button('restart',VW/2-130,y+56,260,46,'Restart level',function(){ resume(); respawn(); deaths=0; frames=0; });
  if(custom) button('cback',VW/2-130,y+112,260,46,custom.kind==='test'?'Back to editor':'Play the main game',function(){ if(custom.kind==='test'){ startTrans(function(){ custom=null; mode='edit'; applyWorld(1); edPreview(); }); } else leaveCustom(); });
  else { button('levels',VW/2-130,y+112,125,46,'Levels',function(){ openLevels('pause'); },{size:'700 15px'});
    button('maker',VW/2+5,y+112,125,46,'Level maker',function(){ startTrans(openEditor); },{size:'700 15px'}); }
  button('sfx',VW/2-130,y+168,125,46,'Sound: '+(save.sfx?'On':'Off'),toggleSfx,{size:'700 15px'});
  button('music',VW/2+5,y+168,125,46,'Music: '+(save.music?'On':'Off'),toggleMusic,{size:'700 15px'});
  if(give) button('giveup',VW/2-130,y+224,260,46,'Give up run',giveUpRun);
  if(sh) button('share',VW/2-130,y+(give?280:224),260,46,'Challenge a friend',function(){ shareRun('The Floor Is Lying has fooled me '+save.totalDeaths+' times so far. Bet it fools you too.'); }); }
function drawLevels(){ ctx.fillStyle='rgba(12,10,26,.86)'; ctx.fillRect(0,0,VW,VH); text('Levels',VW/2,52,32,C.ui,'center',900);
  star(ctx,VW-150,52,10,C.player); text(starTotal()+' / '+(LEVELS.length*3),VW-134,53,16,C.ui,'left',800);
  var cols=5,bw=150,bh=58,gap=9,x0=VW/2-(cols*bw+(cols-1)*gap)/2;
  for(var i=0;i<LEVELS.length;i++){ (function(i){ var x=x0+(i%cols)*(bw+gap), y=84+Math.floor(i/cols)*(bh+gap), open=i<save.unlocked, w=worldOf(i);
    button('lv'+i,x,y,bw,bh,'',open?function(){ startTrans(function(){ loadLevel(i); mode='play'; if(started) SDK.start(); applyAudio(); }); mode='play'; }:function(){},{nav:open});
    var col=(PALS[w].lip||BASEPAL.lip); text(String(i+1),x+16,y+bh/2,26,open?col:'#5a5185','left',900);
    if(open){ var st=save.stars[i]|0; for(var k=0;k<3;k++) star(ctx,x+bw-64+k*22,y+20,8,k<st?C.player:'#3a3266');
      text(save.best[i]!==undefined?'best: '+save.best[i]+' ☠':'new',x+bw-42,y+42,11,C.uiDim,'center',700); }
    else text('locked',x+bw-42,y+bh/2,12,'#5a5185','center',700);
    if(i%cols===0) text(WORLDS[w].toUpperCase(),x-12,y+bh/2,10,col,'right',800); })(i); }
  button('back',VW/2-100,428,200,44,'Back',closeLevels);
  text('Total deaths: '+save.totalDeaths,VW/2,500,14,C.uiDim,'center',700); }
function drawEnd(){
  if(!resultSnap) captureResult(true);
  paintResultFace(ctx,resultSnap,true);
  var sub=resultSnap.won?(resultSnap.stars+' / '+(LEVELS.length*3)+' stars · '+fmtTime(resultSnap.frames)):('Reached level '+resultSnap.level+' · '+fmtTime(resultSnap.frames));
  text(sub,VW/2,292,15,C.uiDim,'center',700);
  var y=318, sh=canShare();
  if(sh){ button('postx',VW/2-196,y,188,44,'Post on X',postResult,{primary:true,size:'700 16px'});
    button('saveimg',VW/2+8,y,188,44,'Save image',saveResultImage,{size:'700 16px'}); y+=52; }
  button('again',VW/2-130,y,260,46,'Play again',function(){ resultSnap=null; resultBlob=null; resultFile=null; runDeaths=0; runFrames=0; startTrans(function(){ loadLevel(0); mode='play'; SDK.start(); }); mode='play'; },{primary:!sh});
  y+=52; button('lvs',VW/2-130,y,127,44,'Levels',function(){ openLevels('end'); },{size:'700 15px'});
  button('maker2',VW/2+3,y,127,44,'Level maker',function(){ startTrans(openEditor); },{size:'700 15px'}); }

