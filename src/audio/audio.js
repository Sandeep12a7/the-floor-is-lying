// ---------- audio (synthesised; resumed inside user gestures for iOS) ----------
var AC=null,master,filt,sfxG,musG,musicTimer=null,nextNote=0,noteIdx=0;
function ensureAudio(){
  if(!AC){ try{ var A=window.AudioContext||window.webkitAudioContext; if(!A) return; AC=new A();
    master=AC.createGain(); master.gain.value=0.8; master.connect(AC.destination);
    filt=AC.createBiquadFilter(); filt.type='lowpass'; filt.frequency.value=20000; filt.connect(master);
    sfxG=AC.createGain(); sfxG.connect(filt); musG=AC.createGain(); musG.connect(filt); applyAudio(); startMusic(); }catch(e){ AC=null; return; } }
  if(AC.state!=='running'&&!document.hidden) AC.resume()['catch'](function(){});
}
function applyAudio(){ if(!AC) return; var silent=forcedMute||adMute; master.gain.value=silent?0:0.8; sfxG.gain.value=save.sfx?0.55:0; musG.gain.value=(save.music&&mode!=='pause')?0.16:0; }
function tone(f,d,type,vol,f2,delay){ if(!AC||!save.sfx) return; var t=AC.currentTime+(delay||0), o=AC.createOscillator(), g=AC.createGain();
  o.type=type||'square'; o.frequency.setValueAtTime(f,t); if(f2) o.frequency.exponentialRampToValueAtTime(f2,t+d);
  g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(vol||0.3,t+0.008); g.gain.exponentialRampToValueAtTime(0.0001,t+d);
  o.connect(g); g.connect(sfxG); o.start(t); o.stop(t+d+0.02); }
var noiseBuf=null;
function noise(d,vol,freq,delay){ if(!AC||!save.sfx) return; if(!noiseBuf){ noiseBuf=AC.createBuffer(1,AC.sampleRate*0.5,AC.sampleRate); var ch=noiseBuf.getChannelData(0); for(var i=0;i<ch.length;i++) ch[i]=Math.random()*2-1; }
  var t=AC.currentTime+(delay||0), s=AC.createBufferSource(), f=AC.createBiquadFilter(), g=AC.createGain(); s.buffer=noiseBuf;
  f.type='lowpass'; f.frequency.value=freq||1200; g.gain.setValueAtTime(vol||0.3,t); g.gain.exponentialRampToValueAtTime(0.0001,t+d);
  s.connect(f); f.connect(g); g.connect(sfxG); s.start(t); s.stop(t+d+0.02); }
var SFX={
  jump:function(){ tone(330,0.12,'square',0.16,620); },
  land:function(){ noise(0.08,0.18,600); },
  spring:function(){ tone(180,0.28,'triangle',0.35,760); tone(360,0.2,'square',0.08,900,0.02); },
  die:function(){ noise(0.35,0.45,1800); tone(420,0.35,'sawtooth',0.18,70); },
  trap:function(){ tone(110,0.25,'sawtooth',0.12,70); },
  thud:function(){ noise(0.25,0.5,300); tone(70,0.2,'sine',0.4,40); },
  win:function(){ [523,659,784,1047].forEach(function(f,i){ tone(f,0.16,'square',0.14,0,i*0.07); }); },
  click:function(){ tone(660,0.05,'square',0.1); },
  bonk:function(){ tone(200,0.06,'square',0.1,140); },
  flip:function(){ tone(300,0.15,'triangle',0.2,900); tone(900,0.15,'triangle',0.15,300,0.12); }
};
// Small looping tune: bass + pluck, 16 steps
var BASS=[45,0,45,0,48,0,50,0,45,0,45,0,43,0,40,0], LEAD=[69,72,76,0,74,72,0,69,67,0,69,72,71,0,67,0];
function mtof(m){return 440*Math.pow(2,(m-69)/12);}
var MUS=[{k:0,bpm:112},{k:2,bpm:116},{k:-3,bpm:120},{k:5,bpm:124},{k:-2,bpm:132}];
function startMusic(){ if(musicTimer) return; nextNote=AC.currentTime+0.1; musicTimer=setInterval(function(){
  if(!AC||AC.state!=='running') return; var mw=MUS[worldOf(lvIdx)]||MUS[0], stepDur=60/mw.bpm/2;
  while(nextNote<AC.currentTime+0.25){ var b=BASS[noteIdx%16], l=LEAD[noteIdx%16], bar=Math.floor(noteIdx/16)%4;
    if(b){ var o=AC.createOscillator(),g=AC.createGain(); o.type='triangle'; o.frequency.value=mtof(b+mw.k+(bar===3?-2:0)); g.gain.setValueAtTime(0.5,nextNote); g.gain.exponentialRampToValueAtTime(0.001,nextNote+stepDur*1.8); o.connect(g); g.connect(musG); o.start(nextNote); o.stop(nextNote+stepDur*2); }
    if(l&&bar%2===1){ var o2=AC.createOscillator(),g2=AC.createGain(); o2.type='square'; o2.frequency.value=mtof(l+mw.k); g2.gain.setValueAtTime(0.12,nextNote); g2.gain.exponentialRampToValueAtTime(0.001,nextNote+stepDur*0.9); o2.connect(g2); g2.connect(musG); o2.start(nextNote); o2.stop(nextNote+stepDur); }
    nextNote+=stepDur; noteIdx++; } },60); }

