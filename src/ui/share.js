// ---------- share, toast, fullscreen ----------
var toast={msg:'',t:0};
function showToast(m){ toast.msg=m; toast.t=150; }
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
function paintResultFace(g,snap,tall){
  var won=!!snap.won, n=snap.deaths|0, cw=560, ch=tall?452:292, cx=VW/2-cw/2, cy=tall?24:124;
  var grd=g.createLinearGradient(0,0,0,VH); grd.addColorStop(0,C.bgTop); grd.addColorStop(1,C.bgBot); g.fillStyle=grd; g.fillRect(0,0,VW,VH);
  g.fillStyle='rgba(12,10,26,.55)'; g.fillRect(0,0,VW,VH);
  g.fillStyle=C.panel; rr(g,cx,cy,cw,ch,20); g.fill();
  g.strokeStyle=C.lip; g.lineWidth=2; rr(g,cx+1,cy+1,cw-2,ch-2,19); g.stroke();
  g.font='800 13px '+FONT; g.fillStyle=C.uiDim; g.textAlign='center'; g.textBaseline='middle'; g.fillText('THE FLOOR IS LYING',VW/2,cy+28);
  g.font='900 32px '+FONT; g.fillStyle=C.player; g.fillText(won?'You beat every lie.':'The floor wins this round.',VW/2,cy+68);
  var ds=String(n), dsz=72; g.font='900 '+dsz+'px '+FONT;
  while(dsz>28&&g.measureText(ds).width>cw-80){ dsz-=4; g.font='900 '+dsz+'px '+FONT; }
  g.fillStyle=C.ui; g.fillText(ds,VW/2,cy+138);
  g.font='800 14px '+FONT; g.fillStyle=C.uiDim; g.fillText(deathWord(n).toUpperCase(),VW/2,cy+178);
  var fit=wrapFit(g,deathLine(n),cw-56,17,700,3), ly=cy+214;
  g.font='700 '+fit.size+'px '+FONT; g.fillStyle=C.ui;
  for(var i=0;i<fit.lines.length;i++) g.fillText(fit.lines[i],VW/2,ly+i*(fit.size+6));
}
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

