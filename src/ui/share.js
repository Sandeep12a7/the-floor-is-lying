// ---------- share, toast, fullscreen ----------
var toast={msg:'',t:0};
function showToast(m){ toast.msg=m; toast.t=3; }
function canShare(){ return !SDK.kind; } // portals handle their own sharing
function shareRun(txt){ var url=location.origin+location.pathname;
  try{ if(navigator.share){ navigator.share({title:'The Floor Is Lying',text:txt,url:url})['catch'](function(){}); return; } }catch(e){}
  var full=txt+' '+url;
  try{ navigator.clipboard.writeText(full).then(function(){ showToast('Link copied. Paste it to a friend!'); },function(){ showToast(url); }); }catch(e){ showToast(url); } }
function gameUrl(){ return location.origin+location.pathname; }
function deathWord(n){ return n===1?'death':'deaths'; }
function deathLine(n){
  n=Math.max(0,n|0);
  if(n===0) return 'Zero deaths. The floor is filing an appeal.';
  if(n===1) return 'One death. A tiny tribute to the floor.';
  if(n<=9) return n+' deaths. You and gravity are getting familiar.';
  if(n<=24) return n+' deaths. The floor has your number.';
  return n+' deaths. At this point, you and the floor are co-authors.';
}
function resultShareText(){
  if(!resultSnap) return '';
  var n=resultSnap.deaths|0;
  if(resultSnap.won) return 'I beat all '+LEVELS.length+' levels of The Floor Is Lying with '+n+' '+deathWord(n)+'. Your turn.';
  return 'The Floor Is Lying got me after '+n+' '+deathWord(n)+'. Your turn.';
}
function wrapFit(g,str,maxW,size,weight,maxLines){
  var fs=size, lines, wide, i, words, cur, t;
  while(fs>=10){
    g.font=(weight||700)+' '+fs+'px '+FONT; words=String(str).split(/\s+/); lines=[]; cur='';
    for(i=0;i<words.length;i++){ t=cur?cur+' '+words[i]:words[i]; if(!cur||g.measureText(t).width<=maxW) cur=t; else { lines.push(cur); cur=words[i]; } }
    if(cur) lines.push(cur); wide=false; for(i=0;i<lines.length;i++) if(g.measureText(lines[i]).width>maxW) wide=true;
    if(!wide&&lines.length<=maxLines) return {lines:lines,size:fs};
    fs--;
  }
  return {lines:lines||[String(str)],size:10};
}
// The result poster: the stage, the hero, the Floor and the numbers. tall: leaves room for buttons.
function paintResultFace(g,snap,tall){ var won=!!snap.won, n=snap.deaths|0, cw=560, ch=tall?456:330, cx=VW/2-cw/2, cy=tall?28:86, i, lg;
  lg=g.createLinearGradient(0,0,0,VH); PALS[0].sky.forEach(function(c,k){ lg.addColorStop(k/3,c); }); g.fillStyle=lg; g.fillRect(0,0,VW,VH);
  for(i=0;i<24;i+=2){ g.fillStyle='rgba(255,246,230,.07)'; var a=i/24*Math.PI*2; g.beginPath(); g.moveTo(VW/2,250); g.lineTo(VW/2+Math.cos(a)*900,250+Math.sin(a)*900); g.lineTo(VW/2+Math.cos(a+0.26)*900,250+Math.sin(a+0.26)*900); g.fill(); }
  g.fillStyle=PALS[0].tile; g.fillRect(0,466,VW,80); g.fillStyle=PALS[0].lip; g.fillRect(0,464,VW,9); g.fillStyle=PALS[0].lipHi; g.fillRect(0,463,VW,3);
  [[0,1],[VW,-1]].forEach(function(q){ g.save(); g.translate(q[0],0); g.scale(q[1],1); for(var k=0;k<5;k++){ var f=28, h=g.createLinearGradient(k*f,0,(k+1)*f,0); h.addColorStop(0,'#4a0c26'); h.addColorStop(0.5,'#a8294c'); h.addColorStop(1,'#4a0c26'); g.fillStyle=h; g.beginPath(); g.moveTo(k*f,0); g.lineTo((k+1)*f,0); g.quadraticCurveTo((k+1)*f-20,300,(k+1)*f*0.8,VH); g.lineTo(k*f*0.8,VH); g.quadraticCurveTo(k*f-20,300,k*f,0); g.fill(); } g.restore(); });
  g.fillStyle='rgba(20,5,25,.4)'; rr(g,cx+6,cy+9,cw,ch,10); g.fill(); g.fillStyle=C.panel; rr(g,cx,cy,cw,ch,10); g.fill(); g.strokeStyle='rgba(142,31,63,.35)'; g.lineWidth=2; rr(g,cx+8,cy+8,cw-16,ch-16,5); g.stroke();
  g.textAlign='center'; g.textBaseline='middle'; word(g,'The floor is lying',VW/2,cy+24,20,C.velvet,'center');
  var head=won?'You beat every lie':'The floor wins', hh=Math.min(36,36*500/wordWidth(head,36)); word(g,head,VW/2,cy+66,hh,C.danger,'center');
  var ds=String(n), dh=Math.min(72,72*300/Math.max(300,wordWidth(ds,72))); word(g,ds,VW/2,cy+124,dh,C.player,'center');
  g.font='900 17px '+FONT; g.fillStyle=C.inkDim; g.textAlign='center'; g.textBaseline='middle'; g.fillText(deathWord(n).toUpperCase(),VW/2,cy+222);
  var fit=wrapFit(g,deathLine(n),cw-70,19,800,3); g.font='800 '+fit.size+'px '+FONT; g.fillStyle=C.ink; for(i=0;i<fit.lines.length;i++) g.fillText(fit.lines[i],VW/2,cy+254+i*(fit.size+6));
  g.save(); g.translate(172,464); g.scale(2.5,2.5); drawBody(g,0,0,1,1,1,0,1,{happy:won,fear:!won}); g.restore();
  g.save(); g.translate(VW-172,506); g.scale(1.25,1.25); faceShape(g,won?'sad':'happy',-0.8,-0.5,1,0); g.restore(); }
var resultSnap=null, resultBlob=null, resultFile=null, resultImgReady=false, resultSaveWhenReady=false, resultCanvas=null;
function captureResult(won){
  resultSnap={won:!!won,deaths:runDeaths|0,frames:runFrames|0,stars:starTotal(),level:Math.min(LEVELS.length,(lvIdx|0)+1)};
  resultBlob=null; resultFile=null; resultImgReady=false; resultSaveWhenReady=false;
  prepareResultImage();
}
function openResult(won){
  captureResult(won); mode='end'; focusIdx=0; SDK.stop(); applyAudio();
  keys={l:false,r:false,j:false,t:false}; pointers={}; touchZones();
}
function giveUpRun(){ if(custom||mode!=='pause') return; openResult(false); }
function prepareResultImage(){
  resultBlob=null; resultFile=null; resultImgReady=false;
  if(!resultSnap){ resultImgReady=true; return; }
  try{
    resultCanvas=resultCanvas||document.createElement('canvas'); resultCanvas.width=VW; resultCanvas.height=VH;
    var g=resultCanvas.getContext('2d'); if(!g){ resultImgReady=true; flushResultSave(); return; }
    paintResultFace(g,resultSnap,false);
    if(typeof resultCanvas.toBlob!=='function'){ resultImgReady=true; flushResultSave(); return; }
    var snap=resultSnap;
    resultCanvas.toBlob(function(blob){
      if(resultSnap!==snap) return;
      resultBlob=blob||null;
      if(blob){ try{ resultFile=new File([blob],'floor-is-lying-result.png',{type:'image/png'}); }catch(e){ resultFile=null; } }
      resultImgReady=true; flushResultSave();
    },'image/png');
  }catch(e){ resultImgReady=true; flushResultSave(); }
}
function flushResultSave(){ if(!resultSaveWhenReady) return; resultSaveWhenReady=false; saveResultImage(); }
function downloadBlob(blob,name){
  if(!blob) return false;
  try{
    var a=document.createElement('a'); if(typeof a.download==='undefined') return false;
    var u=URL.createObjectURL(blob); a.href=u; a.download=name||'floor-is-lying-result.png'; a.rel='noopener';
    a.style.display='none'; document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function(){ try{ URL.revokeObjectURL(u); }catch(e){} },2500); return true;
  }catch(e){ return false; }
}
function canShareFiles(file){
  try{ return !!(file&&navigator.share&&typeof navigator.canShare==='function'&&navigator.canShare({files:[file]})); }catch(e){ return false; }
}
function copyShareText(full){
  try{
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(full).then(function(){ showToast('Popup blocked. Post text copied.'); },function(){ showToast(full); });
      return;
    }
  }catch(e){}
  showToast(full);
}
function openXComposer(txt,url){
  var intent='https://twitter.com/intent/tweet?text='+encodeURIComponent(txt)+'&url='+encodeURIComponent(url), w=null;
  try{ w=window.open(intent,'_blank'); }catch(e){}
  if(!w) copyShareText(txt+' '+url);
}
function fallbackPost(txt,url){
  var ok=false; try{ ok=downloadBlob(resultBlob); }catch(e){}
  openXComposer(txt,url);
  if(ok) showToast('Attach the downloaded image to your post.');
}
function shareDismissed(err){
  if(!err) return false;
  if(err.name==='AbortError') return true;
  return /abort|cancel|dismiss/i.test(String(err.message||err.name||''));
}
function postResult(){
  if(!resultSnap) return;
  var txt=resultShareText(), url=gameUrl();
  if(canShareFiles(resultFile)){
    try{
      var pr=navigator.share({files:[resultFile],title:'The Floor Is Lying',text:txt,url:url});
      if(pr&&pr.then) pr.then(function(){},function(err){ if(shareDismissed(err)) return; fallbackPost(txt,url); });
      return;
    }catch(e){ if(shareDismissed(e)) return; }
  }
  fallbackPost(txt,url);
}
function saveResultImage(){
  if(resultBlob){ if(downloadBlob(resultBlob)) showToast('Image saved.'); else showToast('Could not save the image.'); return; }
  if(!resultImgReady){ resultSaveWhenReady=true; showToast('Preparing image…'); return; }
  showToast('Image export is not available in this browser.');
}
function fsOn(){ return !!(document.fullscreenElement||document.webkitFullscreenElement); }
function fsAble(){ var d=document.documentElement; return !SDK.kind&&!!(d.requestFullscreen||d.webkitRequestFullscreen); }
function toggleFullscreen(){ try{ if(fsOn()){ (document.exitFullscreen||document.webkitExitFullscreen).call(document); return; }
  var d=document.documentElement, rq=d.requestFullscreen||d.webkitRequestFullscreen; var pr=rq.call(d,{navigationUI:'hide'});
  var lock=function(){ try{ screen.orientation.lock('landscape')['catch'](function(){}); }catch(e){} };
  if(pr&&pr.then) pr.then(lock,function(){}); else lock(); }catch(e){} }

