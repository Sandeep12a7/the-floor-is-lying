// ---------- audio: everything is synthesised (resumed inside user gestures for iOS) ----------
var AC=null,master,sfxG,musG,bandG,tapeF,bend=null,musicTimer=null,nextNote=0,noteIdx=0,voices=0,noiseBuf=null;
function ensureAudio(){
  if(!AC){ try{ var A=window.AudioContext||window.webkitAudioContext; if(!A) return; AC=new A();
    var lim=AC.createDynamicsCompressor(); lim.threshold.value=-9; lim.knee.value=6; lim.ratio.value=16; lim.attack.value=0.003; lim.release.value=0.18; lim.connect(AC.destination);
    master=AC.createGain(); master.gain.value=0.8; master.connect(lim); sfxG=AC.createGain(); sfxG.connect(master);
    musG=AC.createGain(); musG.connect(master); tapeF=AC.createBiquadFilter(); tapeF.type='lowpass'; tapeF.frequency.value=9000; tapeF.connect(musG); bandG=AC.createGain(); bandG.connect(tapeF);
    if(AC.createConstantSource){ bend=AC.createConstantSource(); bend.offset.value=0; bend.start(); }
    noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate); var ch=noiseBuf.getChannelData(0); for(var i=0;i<ch.length;i++) ch[i]=Math.random()*2-1;
    applyAudio(); startMusic(); }catch(e){ AC=null; return; } }
  if(AC.state!=='running'&&!document.hidden) AC.resume()['catch'](function(){});
}
function applyAudio(){ if(!AC) return; var silent=forcedMute||adMute, t=AC.currentTime; master.gain.value=silent?0:0.8; sfxG.gain.value=save.sfx?0.95:0; musG.gain.cancelScheduledValues(t); musG.gain.setTargetAtTime(save.music?(mode==='pause'?0.2:mode==='play'?0.95:0.65):0,t,0.08); }
// One note. o: type, f, f2 (slide to), d, v, a (attack), at (time), lp (filter), q, to (output), det, prio
function note(o){ if(!AC||AC.state!=='running'||(voices>=24&&!o.prio)) return; var t=o.at||AC.currentTime, s=AC.createOscillator(), g=AC.createGain(), last=g; s.type=o.type||'triangle'; s.frequency.setValueAtTime(o.f,t); if(o.f2) s.frequency.exponentialRampToValueAtTime(o.f2,t+(o.sl||o.d)); if(o.det) s.detune.value=o.det;
  if(o.lp){ var f=AC.createBiquadFilter(); f.type=o.bp?'bandpass':'lowpass'; f.frequency.setValueAtTime(o.lp,t); if(o.lp2) f.frequency.exponentialRampToValueAtTime(o.lp2,t+o.d); f.Q.value=o.q||0.7; s.connect(f); f.connect(g); } else s.connect(g);
  g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(o.v,t+(o.a||0.005)); g.gain.exponentialRampToValueAtTime(0.0001,t+o.d); if(bend&&o.to===bandG) bend.connect(s.detune); last.connect(o.to||sfxG); voices++; s.onended=function(){ voices--; try{ g.disconnect(); if(bend&&o.to===bandG) bend.disconnect(s.detune); }catch(e){} }; s.start(t); s.stop(t+o.d+0.03); }
function hiss(o){ if(!AC||AC.state!=='running'||(voices>=24&&!o.prio)) return; var t=o.at||AC.currentTime, s=AC.createBufferSource(), f=AC.createBiquadFilter(), g=AC.createGain(); s.buffer=noiseBuf; s.loop=true; f.type=o.ft||'lowpass'; f.frequency.setValueAtTime(o.lp||1200,t); if(o.lp2) f.frequency.exponentialRampToValueAtTime(o.lp2,t+o.d); f.Q.value=o.q||0.7;
  g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(o.v,t+(o.a||0.003)); g.gain.exponentialRampToValueAtTime(0.0001,t+o.d); s.connect(f); f.connect(g); g.connect(o.to||sfxG); voices++; s.onended=function(){ voices--; try{ g.disconnect(); }catch(e){} }; s.start(t,Math.random()*0.6); s.stop(t+o.d+0.03); }
function tone(f,d,type,vol,f2,delay){ if(!AC||!save.sfx) return; note({f:f,d:d,type:type||'square',v:vol||0.3,f2:f2,at:AC.currentTime+(delay||0)}); }
function air(d,vol,freq,f2,delay,ft,q){ if(!AC||!save.sfx) return; hiss({d:d,v:vol,lp:freq,lp2:f2,at:AC.currentTime+(delay||0),ft:ft,q:q}); }
function rnd(f,k){ return f*(1+(Math.random()-0.5)*(k||0.08)); }
// Each sound has an attack, a body and a tail, and is never exactly the same twice.
var SFX={
  jump:function(){ tone(rnd(300),0.13,'triangle',0.28,620); tone(rnd(600),0.07,'sine',0.1,980); air(0.1,0.1,rnd(1800),4200,0,'bandpass'); },
  land:function(h){ h=h||0; air(0.07+h*0.07,0.16+h*0.3,rnd(700),240); tone(rnd(130),0.09+h*0.06,'sine',0.14+h*0.3,62); },
  foot:function(){ var w=world; if(w===1) air(0.06,0.09,rnd(1500,0.4),600,0,'bandpass',1.5); else if(w===2){ tone(rnd(900,0.3),0.05,'triangle',0.04); air(0.03,0.06,3000); } else if(w===3) air(0.05,0.07,rnd(420,0.3)); else { tone(rnd(w?150:210,0.25),0.045,'triangle',0.09,90); air(0.03,0.05,1600); } },
  spring:function(){ tone(rnd(160),0.34,'triangle',0.34,820); tone(330,0.22,'sine',0.14,1240,0.03); tone(520,0.1,'square',0.03,1400,0.05); },
  bonk:function(){ tone(rnd(220),0.08,'triangle',0.25,120); air(0.04,0.12,900); },
  tell:function(k){ if(k==='fall'||k==='vanish'){ tone(rnd(1050),0.1,'sine',0.09,880); tone(rnd(1180),0.12,'sine',0.09,900,0.12); } else if(k==='spikes'){ air(0.26,0.12,2400,5200,0,'bandpass',4); } else tone(rnd(700),0.2,'triangle',0.07,500); },
  tear:function(){ air(0.2,0.34,rnd(2600),700,0,'bandpass',0.9); air(0.09,0.2,5200,2600,0.02,'highpass'); tone(rnd(170),0.16,'triangle',0.2,70); },
  spikes:function(){ air(0.07,0.3,5200,2400,0,'highpass'); tone(rnd(1400),0.16,'triangle',0.12,2300); tone(90,0.12,'sine',0.3,60); },
  creak:function(){ for(var i=0;i<4;i++) tone(rnd(190+i*22,0.1),0.07,'sawtooth',0.05,230+i*20,i*0.06); },
  legs:function(){ for(var i=0;i<7;i++) tone(rnd(i%2?520:390),0.05,'triangle',0.13,i%2?420:300,i*0.065); tone(700,0.2,'sine',0.12,1250); },
  thud:function(){ air(0.32,0.5,420,120); tone(74,0.34,'sine',0.62,34); air(0.05,0.3,2400); },
  slam:function(){ tone(60,0.2,'sine',0.5,36); air(0.1,0.28,1500,300); tone(rnd(430),0.16,'square',0.05,410); tone(rnd(1130),0.12,'triangle',0.06); },
  roar:function(){ tone(70,0.9,'sawtooth',0.2,46); air(0.9,0.35,260,700); tone(105,0.7,'square',0.06,60,0.05); },
  rumble:function(k){ air(0.2,0.24*k,170); tone(rnd(48),0.16,'sine',0.22*k); },
  splash:function(){ air(0.35,0.3,900,2600,0,'bandpass'); tone(rnd(420),0.14,'sine',0.16,150); tone(rnd(700),0.1,'sine',0.08,1100,0.1); },
  drain:function(){ for(var i=0;i<9;i++) tone(rnd(300-i*16),0.09,'sine',0.2,rnd(520-i*22),i*0.085); },
  ratchet:function(){ for(var i=0;i<5;i++){ air(0.025,0.2,3200,0,i*0.045,'bandpass',2); tone(340+i*20,0.03,'square',0.05,0,i*0.045); } },
  motor:function(){ tone(70,0.8,'sawtooth',0.1,110); tone(140,0.8,'triangle',0.1,220); }, ding:function(){ tone(1318,0.7,'sine',0.2); tone(2637,0.35,'sine',0.06); tone(1046,0.7,'sine',0.16,0,0.16); },
  gate:function(){ air(0.18,0.2,1200,3000,0,'bandpass'); tone(240,0.16,'square',0.06,480); }, glass:function(){ [2093,2637,3136,3951].forEach(function(f,i){ tone(rnd(f),0.3,'sine',0.1,0,i*0.035); }); air(0.25,0.2,6000,0,0,'highpass'); },
  cp:function(){ [659,880,1109].forEach(function(f,i){ tone(f,0.2,'triangle',0.18,0,i*0.075); }); air(0.12,0.1,2400,5000,0,'bandpass'); },
  alert:function(){ tone(784,0.09,'square',0.1); tone(1046,0.16,'square',0.1,0,0.09); }, curtain:function(){ air(0.34,0.14,500,1500,0,'bandpass'); },
  die:function(why){ tone(rnd(480),0.1,'triangle',0.3,700); tone(660,0.42,'triangle',0.26,92,0.06); air(0.22,0.34,rnd(2200),380,0,'bandpass'); tone(110,0.2,'sine',0.4,48); if(/lava|burn/.test(why)) air(0.6,0.3,5200,1400,0.05,'highpass'); if(why==='squish') tone(150,0.3,'square',0.07,60); if(why==='fakedoor'||why==='crab') air(0.06,0.5,1800,500,0.02); if(why==='fall') tone(900,0.5,'sine',0.14,180); },
  win:function(){ [523,659,784,1047,1319].forEach(function(f,i){ tone(f,0.26,'triangle',0.2,0,i*0.07); tone(f*2,0.14,'sine',0.06,0,i*0.07+0.02); }); [523,659,784].forEach(function(f){ tone(f,0.7,'triangle',0.12,0,0.38); }); air(0.5,0.12,3000,7000,0.3,'highpass'); },
  flip:function(){ tone(300,0.24,'triangle',0.2,900); tone(900,0.24,'sine',0.14,280,0.1); air(0.3,0.12,700,3000,0,'bandpass'); },
  click:function(){ tone(rnd(720),0.04,'triangle',0.2,520); air(0.02,0.1,3400); },
  // The Floor's voice: soft nonsense, one blip for each syllable
  mumble:function(m){ if(!AC||!save.sfx) return; var n=Math.min(13,Math.ceil(m.length/3.2)), t=AC.currentTime+0.02; for(var i=0;i<n;i++){ var f=rnd(128+(i===n-1?(/[?!]$/.test(m)?46:-22):0),0.34); note({f:f,f2:f*(0.86+Math.random()*0.26),d:0.085,type:'sawtooth',v:0.3,a:0.012,at:t,lp:rnd(620,0.9),bp:true,q:3.2}); t+=0.072+Math.random()*0.03; } }
};
// ---- songs ---------------------------------------------------------------------------------
// Original tunes. Each bar is 8 steps (6 in the shanty). Digits are notes of the scale, a-e carry on upwards,
// "-" holds, "." rests. Chords are one scale note per bar. A then B, forever.
var SCALE={major:[0,2,4,5,7,9,11],minor:[0,2,3,5,7,8,10],dorian:[0,2,3,5,7,9,10],phryg:[0,1,3,5,7,8,10],harm:[0,2,3,5,7,8,11]};
var SONGS=[
 {name:'The Nicest Street',root:60,sc:'major',bpm:108,n:8,swing:0.16,lead:'toy',bass:'pluck',ch:['05340534','34053411'],
  A:'4.2.4.5.7.5.4.2.3.5.7.5.6-4---..4.2.4.5.7.9.7.5.6.5.4.1.0---..4.',B:'7-7.5.7.8.6-4...7-9.7.5.3-5...5.7.5.3.4.6.8.6.3.5.4.3.1-4-....4.'},
 {name:'Shanty for a Sinking Boat',root:57,sc:'dorian',bpm:172,n:6,swing:0,lead:'squeeze',bass:'oom',ch:['00630640','23062460'],
  A:'4-44-47-54-.0-24-26-4---4-44-47-98-.6-54-10---..',B:'9-97-98-64-.7-75-74---..7-75-76-54-22-41-10---..'},
 {name:'Four to the Floor',root:52,sc:'phryg',bpm:120,n:8,swing:0,lead:'metal',bass:'grind',ch:['00100061','33105561'],
  A:'0..0.3.10..0.4.10..0.3.57.5.3.1.0..0.3.10..0.7.85.4.3.1.0...1...',B:'7.77.8.77.5.4.3.5.55.7.54...3.1.0.3.5.7.8.7.5.3.4.3.1.1.0...0.0.'},
 {name:'Do Not Disturb',root:55,sc:'harm',bpm:96,n:8,swing:0.3,lead:'vibes',bass:'walk',ch:['03040344','50340534'],
  A:'..4.67..4.2...0...4.67..8.6---....7.9.8.7.6.4...4.3.2.1.0---....',B:'9---7.4.8---6...7.5.3.5.4---....9.b.9.7.8.6.4...5.4.3.1.0---....'},
 {name:'The Whole Cast, Backstage',root:58,sc:'minor',bpm:132,n:8,swing:0.08,lead:'broken',bass:'grind',ch:['05620562','35403544'],
  A:'4.2.4.5.7.5.4.2.4-44-4.79.8.6.4.0..0.3.10..0.4.1..4.67..4.2...0.',B:'7.77.8.77-7.5.7.9.b.9.7.8.6-4...9-97-9.86.5.4.1.0.4.7.9.7.4.0...'}];
function pitch(song,d,oct){ var sc=SCALE[song.sc], n=sc.length; return 440*Math.pow(2,(song.root+12*(oct||0)+12*Math.floor(d/n)+sc[((d%n)+n)%n]-69)/12); }
var DIG='0123456789abcde';
function leadNote(k,f,t,d){ var b=bandG;
  if(k==='toy'){ note({f:f*2,d:0.5,v:0.13,type:'triangle',at:t,to:b}); note({f:f*6.02,d:0.12,v:0.045,type:'sine',at:t,to:b}); }
  else if(k==='squeeze'){ note({f:f,d:d+0.1,v:0.075,a:0.03,type:'sawtooth',lp:1700,at:t,to:b}); note({f:f,d:d+0.1,v:0.07,a:0.03,type:'sawtooth',det:14,lp:1500,at:t,to:b}); }
  else if(k==='metal'){ note({f:f*2,d:0.22,v:0.11,type:'square',lp:2600,lp2:500,q:4,at:t,to:b}); note({f:f*5.4,d:0.07,v:0.04,type:'triangle',at:t,to:b}); }
  else if(k==='vibes'){ note({f:f*2,d:0.9,v:0.15,type:'sine',at:t,to:b}); note({f:f*8,d:0.2,v:0.03,type:'sine',at:t,to:b}); }
  else { note({f:f*2,d:0.34,v:0.1,type:'triangle',det:-18,at:t,to:b}); note({f:f*2,d:0.34,v:0.05,type:'square',det:17,lp:1400,at:t,to:b}); } }
function drum(k,t){ var b=bandG; if(k==='k'){ note({f:130,f2:44,d:0.19,sl:0.1,v:0.6,type:'sine',at:t,to:b}); } else if(k==='s'){ hiss({d:0.13,v:0.2,lp:2100,ft:'bandpass',at:t,to:b}); note({f:190,f2:120,d:0.08,v:0.14,at:t,to:b}); } else if(k==='h') hiss({d:0.035,v:0.07,lp:7200,ft:'highpass',at:t,to:b}); else if(k==='o') hiss({d:0.16,v:0.06,lp:6600,ft:'highpass',at:t,to:b}); else if(k==='c'){ note({f:620+Math.random()*30,d:0.11,v:0.07,type:'square',lp:2200,bp:true,q:5,at:t,to:b}); note({f:1690,d:0.06,v:0.04,at:t,to:b}); } else if(k==='p') hiss({d:0.05,v:0.16,lp:1700,ft:'bandpass',q:3,at:t,to:b}); }
var DRUMS=[['k..hk..h','..hs..hs'],['k..h..','...s.h'],['k.h.k.h.','..c.s.cc'],['..h...hh','..p...p.'],['k..k.hk.','..s..hs.']];
// How much of the band plays: more as you get further through a level. Menus hear a quiet version.
function energy(){ if(mode!=='play') return 1; if(L&&L.def.title&&!anyInput) return 0; for(var i=0;i<L.traps.length;i++) if(L.traps[i].type==='chase'&&S.tr[i].on&&!S.tr[i].done) return 4; var far=L.h>SH?1-S.p.y/(L.h*T):S.p.x/(L.w*T); return 2+Math.min(1,Math.floor((far+(S.cp?0.25:0))*2.2)); }
function playStep(idx,t,dur){ var w=world, s=SONGS[w], n=s.n, len=8*n, st=idx%len, sec=Math.floor(idx/len)%4, B=sec===2?1:0, bar=Math.floor(st/n), q=st%n, e=energy(), mel=B?s.B:s.A, ch=+s.ch[B][bar], c=mel[st], i; if(q%2&&s.swing) t+=dur*s.swing;
  if(e<1) { if(q===0) leadNote('toy',pitch(s,ch),t,dur); return; }
  var base=s.bass; if(base==='pluck'){ if(q===0||q===4||(q===6&&bar%2)) note({f:pitch(s,ch+(q===4?4:q===6?2:0),-2),d:0.34,v:0.34,type:'triangle',at:t,to:bandG}); }
  else if(base==='oom'){ if(q===0) note({f:pitch(s,ch,-2),d:0.34,v:0.34,at:t,to:bandG}); if((q===2||q===3||q===5)&&q!==2||q===2&&e>2) for(i=0;i<3;i++) note({f:pitch(s,ch+i*2,-1),d:0.1,v:0.045,type:'sawtooth',lp:1300,at:t,to:bandG}); }
  else if(base==='grind'){ if(q%2===0||e>2&&q===7) note({f:pitch(s,ch,-1-(q%4===0?1:0)),d:0.17,v:0.2,type:'sawtooth',lp:900,lp2:160,q:6,at:t,to:bandG}); }
  else if(q%2===0){ note({f:pitch(s,ch+[0,2,4,bar%2?6:3][q/2],-2),d:0.3,v:0.34,at:t,to:bandG}); }
  if(e>1){ var D=DRUMS[w]; for(i=0;i<(e>2?2:1);i++){ var x=D[i][q]; if(x!=='.') drum(x,t); } if(w===3&&e>1&&(q===2||q===6)) drum('p',t); if(e>3){ if(q%2===0) drum('h',t); if(q===0) drum('k',t); } }
  if((w===0||w===3||w===4)&&e>1&&(q===2||q===6)) for(i=1;i<4;i++) note({f:pitch(s,ch+i*2,w===3?0:-1),d:w===3?0.5:0.16,v:0.045,type:w===3?'sine':'triangle',at:t,to:bandG});
  if(c!=='.'&&c!=='-'&&!(sec===1&&e<2&&bar<4)){ var hold=1; while(mel[st+hold]==='-'&&hold<8) hold++; leadNote(s.lead,pitch(s,DIG.indexOf(c),s.root>56?0:1),t,dur*hold); if(e>3||sec===3&&e>2) leadNote('toy',pitch(s,DIG.indexOf(c)+2),t,dur); } }
// Pistons slam in time with the music: on those levels the song follows the level's own clock, as long as that runs.
function beatLevel(){ return levelRuns()&&!(trans&&trans.t<trans.mid)&&world===2&&L.traps.some(function(t){ return t.type==='piston'; })&&!S.dead&&!S.won; }
function startMusic(){ if(musicTimer) return; nextNote=AC.currentTime+0.1; musicTimer=setInterval(function(){
  if(!AC||AC.state!=='running'||!save.music||document.hidden){ if(AC) nextNote=Math.max(nextNote,AC.currentTime+0.05); return; } var t=AC.currentTime, s=SONGS[world], dur=60/s.bpm/2;
  if(s.n===6) dur=60/s.bpm; if(nextNote<t-0.3) nextNote=t+0.05;
  if(beatLevel()){ var pos=S.f/15, k=Math.ceil(pos+0.2), at=t+(k-pos)*0.25, off=at-nextNote; off-=Math.round(off/0.25)*0.25; if(Math.abs(off)>0.045||((noteIdx-Math.round(pos+(nextNote-t)/0.25))%8+8)%8){ nextNote=at; noteIdx=k; } else nextNote+=off*0.25; }
  while(nextNote<t+0.16){ playStep(noteIdx,nextNote,dur); nextNote+=dur; noteIdx++; } },45); }
// The floor lied: the whole band stops for a beat.
function lieBeat(){ if(!AC||!save.music) return; var t=AC.currentTime, g=bandG.gain; g.cancelScheduledValues(t); g.setValueAtTime(0.0001,t); g.setValueAtTime(0.0001,t+0.42); g.linearRampToValueAtTime(1,t+0.46); }
// Death: the tape slows down, then snaps back.
function tapeStop(){ if(!AC) return; var t=AC.currentTime, f=tapeF.frequency; f.cancelScheduledValues(t); f.setValueAtTime(5000,t); f.exponentialRampToValueAtTime(240,t+0.4); f.setValueAtTime(9000,t+0.55); if(bend){ var b=bend.offset; b.cancelScheduledValues(t); b.setValueAtTime(0,t); b.linearRampToValueAtTime(-1900,t+0.42); b.setValueAtTime(0,t+0.55); } }

