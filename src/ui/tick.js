// ---------- simulation tick ----------
function runTrans(){ if(!trans) return; trans.t++; if(trans.t===trans.mid) trans.fn(); if(trans.t>=trans.end) trans=null; }
function tick(){
  runTrans();
  if(hitstop>0){ hitstop--; return; }
  var inp={l:keys.l||touch.l||pad.l, r:keys.r||touch.r||pad.r, j:keys.j||touch.j||pad.j};
  if(S.dead){ if(--respawnT<=0||(respawnT<16&&inp.j&&!deadJ)) respawn(); deadJ=inp.j; return; }
  if(S.won){ winT++; if(winT===75||(winT>28&&inp.j&&!deadJ&&winT<75)){ winT=Math.max(winT,76); if(custom) customWin(); else goNext(); } deadJ=inp.j; return; }
  if(trans&&trans.t<trans.mid) return; // the curtain is closing
  introT++; deadJ=inp.j;
  prevP={x:S.p.x,y:S.p.y}; for(var k=0;k<S.tr.length;k++){ S.tr[k].px=S.tr[k].ox; S.tr[k].py=S.tr[k].oy; }
  if((inp.l||inp.r||inp.j)&&!started){ started=true; SDK.start(); }
  if(inp.l||inp.r||inp.j) anyInput=true;
  var wasInv=S.inv;
  step(L,S,inp); frames++; runFrames++;
  if(S.inv!==wasInv){ SFX.flip(); flipFlash=1; }
  for(var i=0;i<S.ev.length;i++) onEvent(S.ev[i]); S.ev.length=0;
  if(L.def.scene&&!S.dead){ var left=L.def.scene-S.f%L.def.scene; if(left===24) SFX.ratchet(); if(sceneNow()){ flash=0.6; addShake(5); SFX.slam(); } }
  watch();
}
var deadJ=false;
// Small things that follow from where the hero is: footsteps, trails, the Floor's remarks.
function watch(){ var p=S.p, sp=Math.abs(p.vx), cx=p.x+PW/2, col=Math.floor(cx/T), row=Math.floor((p.y+PHT/2)/T), i, t, st;
  if(p.g&&sp>120&&S.f%10===0){ SFX.foot(); puff(cx-Math.sign(p.vx)*9,S.gs>0?p.y+PHT:p.y,2,P.lip); }
  if((Math.abs(p.vy)>560||S.gs<0&&!p.g)&&S.f%2===0) trail.push({x:p.x,y:p.y,a:1});
  var says=L.def.says; if(says) for(i=0;i<says.length;i++){ var s=says[i]; if(!said[i]&&!(i&&s[0]<says[i-1][0]&&!said[i-1])&&(col===s[0]||col===s[0]+1)&&row>=(s[2]||0)&&row<=(s[3]===undefined?99:s[3])){ said[i]=1; speak(s[1]); } }
  for(i=0;i<L.traps.length;i++){ t=L.traps[i]; st=S.tr[i]; if(st.on&&!st.done&&t.delay&&st.t<=t.delay&&t.type!=='grav') fearT=0.25; if((t.type==='fakedoor')&&Math.hypot(t.fx+15-cx,t.fy+30-p.y)<85) fearT=0.15; if(t.type==='chase'&&st.on&&!st.done){ fearT=0.2; if(S.f%9===0) SFX.rumble(Math.max(0.15,1-Math.abs(st.ox-cx)/700)); addShake(Math.max(0,2.4-Math.abs(st.ox-cx)/160)); } } }
function addShake(n){ if(!calm()) shake=Math.max(shake,n); }
function speak(m,soon){ if(soon){ line.q=[]; line.msg=''; } if(line.msg&&line.age<0.7){ line.q=[m]; line.t=Math.min(line.t,0.7-line.age); } else { line.msg=m; line.t=1.5+m.length*0.055; line.age=0; face.talk=Math.min(1.5,m.length*0.05); SFX.mumble(m); } }
function runLine(dt){ if(!line.msg) return; line.age+=dt; line.t-=dt; if(line.t<=0){ line.msg=''; if(line.q.length) speak(line.q.shift()); } }
// First line for each cause is the one a new player meets first.
var DEATHS={fall:['The floor lied.','Long way down.','Mind the gap.','There was a floor there.'],squish:['Pancake.','Flattened.','Folded neatly.','It was heavier than it looked.'],spike:['Pointy.','Ouch.','Straight to the point.','The floor grew teeth.'],
  saw:['Sliced.','Saw that coming?','Two for one.'],cog:['Cogs: one. You: none.','Ground down.'],fakedoor:['That door lied.','Wrong door.','It was hungry.','Doors do not have teeth. Usually.'],burn:['Well done.','Crispy.','Too slow for hot feet.'],lava:['The lava told the truth.','Extra crispy.','Hot bath.'],
  eel:['Shocking.','The eel says hello.'],chase:['Rolled up.','Caught you.','Do not look back. Run.'],wave:['Wipeout.','Soggy.','Surf is up. You are down.'],crab:['Pinched.','Jump ON the crab.'],usher:['No ticket.','Shown the door.'],twin:['Your reflection felt that.','Keep them alive too.'],echo:['You met yourself.','Upstaged.'],gull:['That was your sandwich, too.','Gull trouble.']};
var GLOAT=['Oops.','Was that me?','I barely moved.','Again! Again!','You were doing so well.','I felt that.','Trust me next time.','I am very sorry. Ha.'];
function scraps(x,y,n,cols,v,g){ if(calm()) n=Math.ceil(n/3); for(var i=0;i<n;i++){ var a=Math.random()*Math.PI*2, q=v*(0.4+Math.random()); parts.push({x:x,y:y,vx:Math.cos(a)*q,vy:Math.sin(a)*q-v*0.4,life:0.7+Math.random()*0.6,max:1.2,c:cols[i%cols.length],s:4+Math.random()*6,g:g,r:Math.random()*6,vr:(Math.random()-0.5)*16}); } }
function puff(x,y,n,col){ for(var i=0;i<n;i++) parts.push({x:x+(Math.random()-0.5)*12,y:y-2,vx:(Math.random()-0.5)*130,vy:-Math.random()*80,life:0.3+Math.random()*0.25,max:0.55,c:col,s:3+Math.random()*5,g:60}); }
function groupAt(i){ var t=L.traps[i]; if(!t.gs) return [S.p.x,S.p.y,T]; var b=bounds(t.gs[0]); return [(b[0]+b[2]+1)*T/2+S.tr[i].ox,(b[3]+1)*T+S.tr[i].oy,(b[2]-b[0]+1)*T]; }
function onEvent(e){
  var p=S.p, cx=p.x+PW/2, feet=S.gs>0?p.y+PHT:p.y, q, i, t;
  if(e.k==='jump'){ SFX.jump(); squash={x:0.72,y:1.32}; jumped=true; puff(cx,feet,5,P.lipHi); }
  else if(e.k==='land'){ var hard=Math.min(1,(e.v-250)/700); SFX.land(hard); squash={x:1.2+hard*0.25,y:0.8-hard*0.2}; puff(cx-8,feet,3+hard*6,P.lip); puff(cx+8,feet,3+hard*6,P.lip); if(hard>0.8) addShake(4); }
  else if(e.k==='spring'||e.k==='bump'){ SFX.spring(); squash={x:0.6,y:1.45}; if(e.k==='spring') springAnim[e.i]=1; else { addShake(6); scraps(cx,feet,8,[P.tile,P.lip],160,700); speak('BOING.',true); } }
  else if(e.k==='stomp'){ SFX.spring(); squash={x:0.65,y:1.4}; hitstop=2; scraps(cx,feet,7,['#e8604f','#ff9a86'],150,700); }
  else if(e.k==='bonk'){ SFX.bonk(); squash={x:1.2,y:0.8}; puff(cx,p.y+4,4,P.lip); }
  else if(e.k==='trap'){ if(L.traps[e.i].delay>=14&&!/grav|chase|tide/.test(e.type)) SFX.tell(e.type); if(e.type==='chase'){ SFX.roar(); addShake(7); } }
  else if(e.k==='fire'){ firedAt[e.i]=S.f; t=e.type; if(/fall|vanish|spikes|slide|door|bump|drain|fakewin|saw/.test(t)){ lieBeat(); face.mood='happy'; face.moodT=0.9; }
    if(t==='spikes'){ SFX.spikes(); hitstop=2; } else if(t==='vanish'||t==='fall'){ SFX.tear(); q=groupAt(e.i); hitstop=1; scraps(q[0],q[1]-20,6,[P.lip,P.tile,'#ffe9b0'],130,600); } else if(t==='slide') SFX.creak(); else if(t==='door'){ SFX.legs(); } else if(t==='drain'){ SFX.drain(); } else if(t==='fakewin'){ SFX.win(); scraps(cx,p.y-60,40,[C.player,C.danger,'#8fd3ff','#b6f09c'],260,300); } }
  else if(e.k==='thud'){ q=groupAt(e.i); SFX.thud(); addShake(9); hitstop=2; for(i=-1;i<2;i+=2) puff(q[0]+i*q[2]*0.45,q[1],8,P.lip); if(!S.dead&&Math.abs(q[0]-cx)<q[2]/2+45){ speak('Tch. Missed.',true); } }
  else if(e.k==='slam'){ q=groupAt(e.i); if(Math.abs(q[0]-cam.x-VW/2)<VW/2+60){ SFX.slam(); addShake(Math.max(2,6-Math.abs(q[0]-cx)/80)); puff(q[0]-q[2]/2,15*T,4,P.lip); puff(q[0]+q[2]/2,15*T,4,P.lip); } }
  else if(e.k==='lift') SFX.motor(); else if(e.k==='ding') SFX.ding();
  else if(e.k==='stop'){ addShake(12); SFX.thud(); }
  else if(e.k==='grav'){ SFX.flip(); squash={x:0.7,y:1.35}; flash=0.25; }
  else if(e.k==='lamp'){ SFX.click(); tone(e.lit?880:440,0.25,'sine',0.12); }
  else if(e.k==='swap'){ SFX.glass(); flash=0.7; snapCam(); scraps(cx,p.y,18,['#bfe3ff','#fff',C.gold],260,500); prevP={x:p.x,y:p.y}; }
  else if(e.k==='gate'){ if(e.open) SFX.gate(); else SFX.bonk(); }
  else if(e.k==='splash'){ SFX.splash(); for(i=0;i<12;i++) parts.push({x:cx,y:feet-6,vx:(Math.random()-0.5)*240,vy:-120-Math.random()*200,life:0.6,max:0.6,c:'#effff6',s:3+Math.random()*4,g:700}); }
  else if(e.k==='flipbelt') SFX.ratchet();
  else if(e.k==='cp'){ stuck=0; SFX.cp(); var c=L.cps[e.i]; scraps(c.tx*T+15,c.ty*T-20,14,['#7ee08a',C.player,'#fff6e6'],170,420); }
  else if(e.k==='seen'){ SFX.alert(); }
  else if(e.k==='rip'){ SFX.tear(); scraps(cx,p.y+10,16,[C.door,'#fff6e6',C.doorDk],220,500); addShake(5); }
  else if(e.k==='die') onDeath(e.why);
  else if(e.k==='win') onWin();
}
function onDeath(why){ var p=S.p, cx=p.x+PW/2, lines=DEATHS[why]||DEATHS.fall, n=causeN[why]|0; causeN[why]=n+1; deathMsg=lines[n%lines.length];
  SFX.die(why); tapeStop(); deaths++; runDeaths++; stuck++; save.totalDeaths++; persist(); addShake(12); flash=calm()?0:0.35; hitstop=5; respawnT=27; line.q=[];
  face.mood='happy'; face.moodT=1.2; if(deaths%3===2) speak(GLOAT[(Math.random()*GLOAT.length)|0],true);
  corpse={x:cx,y:p.y+PHT/2,vx:-p.vx*0.35+(Math.random()-0.5)*120,vy:why==='fall'?-720:-430,r:0,vr:(Math.random()<0.5?-1:1)*9,flat:why==='squish'};
  scraps(cx,p.y+PHT/2,22,[C.player,C.playerSh,C.danger],240,900);
  if(touchMode&&save.sfx&&navigator.vibrate){ try{ navigator.vibrate(35); }catch(e){} } }
function onWin(){ var i; SFX.win(); winT=0; squash={x:0.7,y:1.3}; face.mood='sad'; face.moodT=3; line.msg=''; line.q=[];
  if(!custom){ lastStars=1+(deaths<=3?1:0)+(frames<=parOf()?1:0); save.stars[lvIdx]=Math.max(save.stars[lvIdx]|0,lastStars); var b=save.best[lvIdx]; if(b===undefined||deaths<b) save.best[lvIdx]=deaths;
    unlockNext(); if(lvIdx>=4&&!save.makerHint){ save.makerHint=true; persist(); showToast('New: build your own trap level. Pause > Level maker.'); } }
  for(i=0;i<3;i++) scraps(S.door.x+15+(i-1)*30,S.door.y+10,16,[C.player,C.danger,'#8fd3ff','#b6f09c','#fff6e6'],300,420); }
function unlockNext(){ save.unlocked=Math.max(save.unlocked,Math.min(LEVELS.length,lvIdx+2)); save.at=Math.min(LEVELS.length-1,lvIdx+1); persist(); }
// Nobody stays stuck: after 12 deaths at one spot the Floor takes a bribe. No stars for it.
function canBribe(){ return !custom&&stuck>=12&&lvIdx<LEVELS.length-1; }
function bribe(){ unlockNext(); resume(); showToast('The floor pockets your dignity.'); goNext(); }
function goNext(){ var n=lvIdx+1;
  // Natural pause between levels: the portal may show an ad here. Skipped instantly when there is no SDK.
  SDK.adBreak(function(){ var away=document.hidden||!touchMode&&document.hasFocus&&!document.hasFocus(); // nobody is looking: wait on the pause card
    startTrans(function(){ if(n>=LEVELS.length){ openResult(true); } else { loadLevel(n); if(away) openPause(); else if(mode==='play'&&started) SDK.start(); } },n<LEVELS.length&&n%5===0?n/5:-1); }); }
// The curtain closes, the scene changes, the curtain opens. act: show a world card while it is closed.
function startTrans(fn,act){ var hold=act>=0?50:0; trans={t:0,mid:16,end:36+hold,hold:hold,act:act===undefined?-1:act,fn:fn}; SFX.curtain(); }

