// ---------- level maker ----------
// Players build a troll level, must beat it themselves, then share it as a link.
// A level is a 32x18 grid of codes; traps are derived from the tiles when it is compiled.
var ED_TOP=3; // rows 0-2 hold the toolbar
var TOOLS=[
  {k:'#',n:'Block',d:'Solid ground. Drag to paint.'},
  {k:'^',n:'Spikes',d:'Spikes everyone can see.'},
  {k:'F',n:'Fake floor',d:'Looks solid. Vanishes when someone steps on it.'},
  {k:'C',n:'Crusher',d:'Looks like a block. Falls when someone walks under it.'},
  {k:'H',n:'Pop spikes',d:'Invisible. Shoots up when someone comes within 2 tiles.'},
  {k:'X',n:'Fake door',d:'Looks like the exit. Kills on touch.'},
  {k:'S',n:'Saw',d:'Patrols 3 tiles to the right and back.'},
  {k:'*',n:'Spring',d:'Launches the player high.'},
  {k:'P',n:'Start',d:'Where the player starts.'},
  {k:'D',n:'Exit',d:'The real exit.'},
  {k:'R',n:'Runaway',d:'The exit runs here when the player gets within 3 tiles.'},
  {k:'.',n:'Erase',d:'Clear tiles. Drag to erase.'}];
var ED={g:null,tool:'#',verified:'',clearAt:0,cx:2,cy:13,kb:false}, edDrag=null, custom=null;
function edBlank(){ var g=[]; for(var y=0;y<GH;y++){ var r=[]; for(var x=0;x<GW;x++) r.push(y>=15?'#':'.'); g.push(r); } g[14][2]='P'; g[14][29]='D'; return g; }
var EDA='.#^FCHXS*PDR', EDL='abcdefghijkl';
function edEncode(g){ var flat=''; for(var y=0;y<GH;y++) for(var x=0;x<GW;x++) flat+=EDL[EDA.indexOf(g[y][x])];
  var out='', i=0; while(i<flat.length){ var c=flat[i], n=1; while(i+n<flat.length&&flat[i+n]===c) n++; out+=c+(n>1?n:''); i+=n; } return '1'+out; }
function edDecode(code){ try{ if(!code||code[0]!=='1') return null; var flat='', i=1;
  while(i<code.length){ var c=code[i++], k=EDL.indexOf(c); if(k<0) return null; var m=/^\d+/.exec(code.slice(i)), n=m?+m[0]:1; if(m) i+=m[0].length; if(n>GW*GH) return null; for(var j=0;j<n;j++) flat+=EDA[k]; }
  if(flat.length!==GW*GH) return null; var g=[]; for(var y=0;y<GH;y++) g.push(flat.slice(y*GW,y*GW+GW).split(''));
  var cnt=function(ch){ return flat.split(ch).length-1; }; if(cnt('P')!==1||cnt('D')!==1||cnt('R')>1) return null; return g; }catch(e){ return null; } }
function edComps(g,ch){ var seen={}, out=[]; for(var y=0;y<GH;y++) for(var x=0;x<GW;x++){ if(g[y][x]!==ch||seen[x+','+y]) continue;
  var st=[[x,y]], cells=[]; seen[x+','+y]=1; while(st.length){ var q=st.pop(); cells.push(q); [[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){ var nx=q[0]+d[0], ny=q[1]+d[1];
    if(nx>=0&&nx<GW&&ny>=0&&ny<GH&&g[ny][nx]===ch&&!seen[nx+','+ny]){ seen[nx+','+ny]=1; st.push([nx,ny]); } }); } out.push(cells); } return out; }
function edBox(cells){ var b={x0:99,y0:99,x1:-1,y1:-1}; cells.forEach(function(c){ b.x0=Math.min(b.x0,c[0]); b.y0=Math.min(b.y0,c[1]); b.x1=Math.max(b.x1,c[0]); b.y1=Math.max(b.y1,c[1]); }); return b; }
function edLimits(g){ return edComps(g,'F').length+edComps(g,'C').length<=26&&edComps(g,'H').length<=10; }
function edDef(g,name,sub){ var fill=[], traps=[], letters='abcdefghijklmnopqrstuvwxyz', li=0, di=0, door=null, run=null;
  for(var y=0;y<GH;y++) for(var x=0;x<GW;x++){ var c=g[y][x];
    if(c==='#'||c==='^'||c==='*'||c==='P'||c==='D') fill.push([y,x,x,c]);
    if(c==='D') door=[x,y]; if(c==='R') run=[x,y];
    if(c==='X') traps.push({type:'fakedoor',at:[x,y]});
    if(c==='S') traps.push({type:'patrol',from:[x,y],to:[Math.min(GW-1,x+3),y],speed:140}); }
  edComps(g,'F').forEach(function(cells){ var ch=letters[li++], b=edBox(cells); cells.forEach(function(q){ fill.push([q[1],q[0],q[0],ch]); });
    traps.push({g:ch,type:'vanish',delay:5,trig:[b.x0,Math.max(0,b.y0-1),b.x1,Math.max(0,b.y0-1)]}); });
  edComps(g,'C').forEach(function(cells){ var ch=letters[li++], b=edBox(cells); cells.forEach(function(q){ fill.push([q[1],q[0],q[0],ch]); });
    traps.push({g:ch,type:'fall',land:true,delay:4,trig:[b.x0,Math.min(GH-1,b.y1+1),b.x1,GH-1]}); });
  edComps(g,'H').forEach(function(cells){ var ch=String(di++), b=edBox(cells); cells.forEach(function(q){ fill.push([q[1],q[0],q[0],ch]); });
    traps.push({g:ch,type:'spikes',trig:[Math.max(0,b.x0-2),0,Math.min(GW-1,b.x1+2),GH-1]}); });
  if(run&&door) traps.push({type:'door',to:run,speed:650,trig:[Math.max(0,door[0]-3),0,Math.min(GW-1,door[0]+3),GH-1]});
  return {name:name,sub:sub,fill:fill,traps:traps}; }
function edPreview(){ L=compile(edDef(ED.g,'Your level','')); S=newState(L); prevP={x:S.p.x,y:S.p.y}; firedAt={}; springAnim={}; parts=[]; staticDirty=true; }
function openEditor(){ var g=save.draft?edDecode(save.draft):null; ED.g=g||edBlank(); ED.verified=save.draftOk||''; custom=null; applyWorld(1);
  SDK.stop(); mode='edit'; focusIdx=0; keys={l:false,r:false,j:false,t:false}; pointers={}; touchZones(); edPreview(); applyAudio();
  if(!save.editorSeen){ save.editorSeen=true; persist(); showToast('Build a trap level, beat it, then send it to a friend.'); } }
function closeEditor(){ startTrans(function(){ custom=null; loadLevel(lvIdx); mode='play'; applyAudio(); }); }
function edSave(){ save.draft=edEncode(ED.g); persist(); }
function edPaint(p,first){ var tx=Math.floor(p.x/T), ty=Math.floor(p.y/T); if(tx<0||tx>=GW||ty<ED_TOP||ty>=GH) return;
  var k=ED.tool; if(!first&&(k==='P'||k==='D'||k==='R'||k==='X'||k==='S'||k==='*')) return;
  var cur=ED.g[ty][tx]; if(cur===k) return;
  if((cur==='P'||cur==='D')&&k!==cur){ if(first) showToast('Move the '+(cur==='P'?'start':'exit')+' by placing it somewhere else.'); return; }
  var old=ED.g.map(function(r){ return r.slice(); });
  if(k==='P'||k==='D'||k==='R'){ for(var y=0;y<GH;y++) for(var x=0;x<GW;x++) if(ED.g[y][x]===k) ED.g[y][x]='.'; }
  ED.g[ty][tx]=k;
  if(!edLimits(ED.g)){ ED.g=old; showToast('Trap limit reached for this level.'); return; }
  if(first) SFX.click(); edPreview(); }
function edTest(){ edSave(); var code=edEncode(ED.g);
  startTrans(function(){ custom={kind:'test',code:code}; L=compile(edDef(ED.g,'Test run','Beat your own level to unlock sharing.')); applyWorld(1);
    S=newState(L); prevP={x:S.p.x,y:S.p.y}; deaths=0; frames=0; parts=[]; respawnT=0; winT=0; introT=0; firedAt={}; staticDirty=true; springAnim={}; mode='play'; applyAudio(); }); }
function edShareUrl(code){ return location.origin+location.pathname+'#L='+code; }
function edShare(){ var code=edEncode(ED.g); if(ED.verified!==code){ showToast('Beat your level first. Press Test.'); SFX.bonk(); return; }
  var url=edShareUrl(code), txt='I made a level in The Floor Is Lying. Bet you can\'t beat it.';
  try{ if(navigator.share){ navigator.share({title:'The Floor Is Lying',text:txt,url:url})['catch'](function(){}); return; } }catch(e){}
  try{ navigator.clipboard.writeText(txt+' '+url).then(function(){ showToast('Level link copied. Send it to a friend!'); },function(){ showToast('Copy this link: '+url.slice(0,40)+'...'); }); }catch(e){ showToast('Sharing is not available here.'); } }
function edClear(){ var now=performance.now(); if(now-ED.clearAt>2500){ ED.clearAt=now; showToast('Tap Clear again to wipe the level.'); return; }
  ED.clearAt=0; ED.g=edBlank(); ED.verified=''; save.draftOk=''; edSave(); edPreview(); }
function customWin(){ if(custom.kind==='test'){ ED.verified=custom.code; save.draftOk=custom.code; persist();
    startTrans(function(){ var g=edDecode(custom.code); custom=null; ED.g=g||ED.g; mode='edit'; applyWorld(1); edPreview(); showToast('You beat it! Press Share to send it.'); }); }
  else { custom.done=true; SDK.stop(); mode='friendEnd'; focusIdx=0; } }
function openFriendLevel(code){ var g=edDecode(code); if(!g){ showToast('That level link is broken.'); return false; }
  custom={kind:'friend',code:code}; L=compile(edDef(g,'A friend\'s level','Made to trick you. Good luck.')); applyWorld(1);
  S=newState(L); prevP={x:S.p.x,y:S.p.y}; deaths=0; frames=0; parts=[]; respawnT=0; winT=0; introT=0; firedAt={}; staticDirty=true; springAnim={}; mode='play'; return true; }
function leaveCustom(){ try{ history.replaceState(null,'',location.pathname+location.search); }catch(e){}
  startTrans(function(){ custom=null; loadLevel(lvIdx); mode='play'; applyAudio(); }); }
// Keyboard building: arrows move a cursor, Space places, Q/E or 1-0 pick a tool, T tests, Esc leaves.
function edKey(code){ var ti=-1; TOOLS.forEach(function(t,i){ if(t.k===ED.tool) ti=i; });
  if(code==='ArrowLeft'){ ED.cx=Math.max(0,ED.cx-1); ED.kb=true; } else if(code==='ArrowRight'){ ED.cx=Math.min(GW-1,ED.cx+1); ED.kb=true; }
  else if(code==='ArrowUp'){ ED.cy=Math.max(ED_TOP,ED.cy-1); ED.kb=true; } else if(code==='ArrowDown'){ ED.cy=Math.min(GH-1,ED.cy+1); ED.kb=true; }
  else if(code==='Space'||code==='Enter'){ ED.kb=true; edPaint({x:ED.cx*T+15,y:ED.cy*T+15},true); edSave(); }
  else if(code==='KeyQ'||code==='KeyE'){ ED.tool=TOOLS[(ti+(code==='KeyE'?1:TOOLS.length-1))%TOOLS.length].k; SFX.click(); }
  else if(/^Digit\d$/.test(code)){ var d=(+code.slice(5)+9)%10; ED.tool=TOOLS[d].k; SFX.click(); }
  else if(code==='Minus'){ ED.tool=TOOLS[10].k; } else if(code==='Equal'){ ED.tool=TOOLS[11].k; }
  else if(code==='KeyT'){ edTest(); } else if(code==='Escape'){ closeEditor(); } }
// Tool icons drawn inside toolbar buttons
function edIcon(k,cx,cy){ var g=ctx; g.save(); g.translate(cx,cy);
  if(k==='#'||k==='F'||k==='C'){ g.fillStyle=C.tile; g.fillRect(-9,-7,18,14); g.fillStyle=C.lip; g.fillRect(-9,-7,18,4);
    if(k==='F'){ g.strokeStyle=C.danger; g.lineWidth=2; g.setLineDash([3,2]); g.strokeRect(-10,-8,20,16); g.setLineDash([]); }
    if(k==='C'){ g.fillStyle=C.danger; g.beginPath(); g.moveTo(-4,9); g.lineTo(4,9); g.lineTo(0,14); g.fill(); } }
  else if(k==='^'||k==='H'){ g.fillStyle=k==='H'?'rgba(255,93,115,.9)':C.spike; for(var i=0;i<2;i++){ g.beginPath(); g.moveTo(-9+i*9,6); g.lineTo(-4.5+i*9,-7); g.lineTo(i*9,6); g.fill(); } }
  else if(k==='X'||k==='D'||k==='R'){ g.fillStyle=k==='R'?'rgba(111,247,255,.25)':C.door; g.fillRect(-6,-9,12,18); if(k==='R'){ g.strokeStyle=C.truth; g.lineWidth=1.5; g.strokeRect(-6,-9,12,18); }
    if(k==='X'){ g.strokeStyle=C.danger; g.lineWidth=2.5; g.beginPath(); g.moveTo(-6,-6); g.lineTo(6,6); g.moveTo(6,-6); g.lineTo(-6,6); g.stroke(); } }
  else if(k==='S'){ g.fillStyle=C.saw; g.beginPath(); g.arc(0,0,8,0,7); g.fill(); g.fillStyle=C.sawDk; g.beginPath(); g.arc(0,0,3,0,7); g.fill(); }
  else if(k==='*'){ g.fillStyle=C.spring; g.fillRect(-8,-4,16,4); g.fillStyle=C.springDk; g.fillRect(-6,4,12,4); }
  else if(k==='P'){ g.fillStyle=C.player; rr(g,-6,-8,12,15,4); g.fill(); g.fillStyle='#fff'; g.fillRect(-3,-4,2,3); g.fillRect(1,-4,2,3); }
  else if(k==='.'){ g.strokeStyle=C.ui; g.lineWidth=2; g.beginPath(); g.moveTo(-6,-6); g.lineTo(6,6); g.moveTo(6,-6); g.lineTo(-6,6); g.stroke(); }
  g.restore(); }
// Marks over the level that only the maker sees, so the traps are clear while building
function drawEditMarks(g){ for(var y=ED_TOP;y<GH;y++) for(var x=0;x<GW;x++){ var c=ED.g[y][x], px=x*T, py=y*T;
    if(c==='F'){ g.fillStyle='rgba(255,93,115,.22)'; g.fillRect(px,py,T,T); g.strokeStyle='rgba(255,93,115,.95)'; g.lineWidth=2; g.setLineDash([5,4]); g.strokeRect(px+2,py+2,T-4,T-4); g.setLineDash([]); }
    else if(c==='C'){ g.fillStyle='rgba(255,93,115,.95)'; g.beginPath(); g.moveTo(px+9,py+T-6); g.lineTo(px+21,py+T-6); g.lineTo(px+15,py+T+2); g.fill(); }
    else if(c==='H'){ g.strokeStyle='rgba(255,93,115,.95)'; g.lineWidth=2; g.beginPath(); for(var i=0;i<2;i++){ g.moveTo(px+i*15,py+T); g.lineTo(px+7.5+i*15,py+13); g.lineTo(px+15+i*15,py+T); } g.stroke(); }
    else if(c==='R'){ g.strokeStyle=C.truth; g.lineWidth=2; g.setLineDash([5,4]); rr(g,px+1,py-T,28,60,4); g.stroke(); g.setLineDash([]); g.fillStyle=C.truth; g.font='800 9px '+FONT; g.textAlign='center'; g.fillText('RUNS',px+15,py-T-6); } }
  // grid hint and hover cell
  g.strokeStyle='rgba(255,255,255,.05)'; g.lineWidth=1; g.beginPath(); for(var gx=0;gx<=GW;gx++){ g.moveTo(gx*T,ED_TOP*T); g.lineTo(gx*T,VH); } for(var gy=ED_TOP;gy<=GH;gy++){ g.moveTo(0,gy*T); g.lineTo(VW,gy*T); } g.stroke();
  if(ED.kb){ g.strokeStyle=C.truth; g.lineWidth=3; g.strokeRect(ED.cx*T+1,ED.cy*T+1,T-2,T-2); }
  var hx=Math.floor(hover.x/T), hy=Math.floor(hover.y/T); if(!touchMode&&hx>=0&&hx<GW&&hy>=ED_TOP&&hy<GH){ g.strokeStyle=C.player; g.lineWidth=2; g.strokeRect(hx*T+1,hy*T+1,T-2,T-2); } }
function drawEditor(){ ctx.fillStyle='rgba(12,10,26,.92)'; ctx.fillRect(0,0,VW,ED_TOP*T); ctx.fillStyle=C.lip; ctx.fillRect(0,ED_TOP*T-2,VW,2);
  var bw=76, gap=4, x0=(VW-(TOOLS.length*(bw+gap)-gap))/2;
  TOOLS.forEach(function(t,i){ var x=x0+i*(bw+gap), sel=ED.tool===t.k;
    button('tool'+i,x,5,bw,40,'',function(){ ED.tool=t.k; },{nav:false,primary:sel});
    edIcon(t.k,x+bw/2,17); text(t.n,x+bw/2,36,10,sel?C.face:C.ui,'center',800); });
  var cur=TOOLS.filter(function(t){ return t.k===ED.tool; })[0];
  text(cur.n+': '+cur.d,14,62,13,C.ui,'left',700);
  text(touchMode?'Tap or drag on the level to place. Then Test.':'Click or drag to place, or use arrows + Space. Q/E switch tools, T tests.',14,80,11,C.uiDim,'left',700);
  var code=edEncode(ED.g), ok=ED.verified===code;
  button('edTest',VW-404,51,96,34,'▶ Test',edTest,{nav:false,primary:!ok,size:'800 14px'});
  button('edShare',VW-302,51,96,34,'Share',edShare,{nav:false,primary:ok,size:'800 14px'});
  button('edClear',VW-200,51,90,34,'Clear',edClear,{nav:false,size:'800 14px'});
  button('edBack',VW-104,51,90,34,'Back',closeEditor,{nav:false,size:'800 14px'}); }
function drawFriendEnd(){ ctx.fillStyle='rgba(12,10,26,.8)'; ctx.fillRect(0,0,VW,VH);
  ctx.fillStyle=C.panel; rr(ctx,VW/2-210,110,420,320,18); ctx.fill();
  text('You beat it!',VW/2,160,40,C.player,'center',900);
  text(deaths===0?'First try. Your friend will be annoyed.':deaths+(deaths===1?' death':' deaths')+' · '+fmtTime(frames),VW/2,202,18,C.ui,'center',700);
  button('fMake',VW/2-150,240,300,50,'Make your own level',function(){ try{ history.replaceState(null,'',location.pathname+location.search); }catch(e){} openEditor(); },{primary:true});
  button('fMain',VW/2-150,300,300,46,'Play the main game',leaveCustom);
  if(canShare()) button('fShare',VW/2-150,356,300,46,'Share my score',function(){ var url=edShareUrl(custom.code);
    var txt='I beat this The Floor Is Lying level with '+deaths+' deaths. Your turn.';
    try{ if(navigator.share){ navigator.share({title:'The Floor Is Lying',text:txt,url:url})['catch'](function(){}); return; } }catch(e){}
    try{ navigator.clipboard.writeText(txt+' '+url).then(function(){ showToast('Link copied!'); },function(){}); }catch(e){} }); }

