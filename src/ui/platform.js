// ---------- platform SDK adapter (no-op unless the platform injects its SDK) ----------
// Poki: init + gameLoadingFinished, gameplayStart/Stop, commercialBreak between levels.
// CrazyGames v3: init, loadingStop, gameplayStart/Stop, midgame ad between levels, site mute setting.
// Every call is guarded: if no SDK loads (or it fails), the game plays normally and ad breaks are skipped.
var forcedMute=false;
var SDK={playing:false,ready:false,kind:'',inAd:false,away:false,holds:0,shows:0,
  init:function(){ var self=this; try{
    if(window.PokiSDK){ self.kind='poki'; window.PokiSDK.init().then(function(){ self.ready=true; try{ window.PokiSDK.gameLoadingFinished(); }catch(e){} if(self.playing){ self.playing=false; self.start(); } })['catch'](function(){ self.ready=true; }); }
    else if(window.CrazyGames&&window.CrazyGames.SDK){ var CG=window.CrazyGames.SDK; self.kind='cg';
      CG.init().then(function(){ if(CG.environment==='disabled'){ self.kind=''; return; } self.ready=true;
        try{ CG.game.loadingStop(); }catch(e){}
        try{ forcedMute=!!(CG.game.settings&&CG.game.settings.muteAudio); applyAudio();
          CG.game.addSettingsChangeListener(function(s){ forcedMute=!!(s&&s.muteAudio); applyAudio(); }); }catch(e){}
        if(self.playing){ self.playing=false; self.start(); } })['catch'](function(){ self.kind=''; }); } }catch(e){ self.kind=''; } },
  start:function(){ if(this.playing) return; this.playing=true; if(!this.ready) return; try{ if(this.kind==='poki') window.PokiSDK.gameplayStart();
    else if(this.kind==='cg') window.CrazyGames.SDK.game.gameplayStart(); }catch(e){} },
  stop:function(){ if(!this.playing) return; this.playing=false; if(!this.ready) return; try{ if(this.kind==='poki') window.PokiSDK.gameplayStop();
    else if(this.kind==='cg') window.CrazyGames.SDK.game.gameplayStop(); }catch(e){} },
  // Ad break at a natural pause (between levels). done() always runs exactly once, ad or no ad.
  // While inAd is set the game stands still and ignores every key, tap and gamepad.
  // The portal has 45 seconds to start the ad and 3 minutes to finish it. One that starts later still stops the game.
  // So a late one can overlap the next break: the game goes on when no break holds it, with sound when no ad is showing.
  // away: nobody was looking when the last break ended. A page that had no focus before the break (a gamepad player) does not count.
  adBreak:function(done){ var self=this, over=false, limit=0, held=0, shown=0, focus=false;
    function set(h,s){ self.holds+=h-held; self.shows+=s-shown; held=h; shown=s; self.inAd=self.holds>0; adMuted(self.shows>0); }
    function end(){ if(over&&!held) return; clearTimeout(limit); set(0,0); self.away=document.hidden||focus&&!touchMode&&!hasFocus();
      if(!over){ over=true; done(); } else if(self.away) openPause(); }
    function hold(ms,s){ if(!held) focus=hasFocus(); set(1,s); self.stop(); letGo(); clearTimeout(limit); limit=setTimeout(end,ms); }
    function began(){ hold(180000,1); }
    if(!this.ready){ end(); return; } hold(45000,0);
    try{ if(this.kind==='poki'){ window.PokiSDK.commercialBreak(began).then(end,end); return; }
      if(this.kind==='cg'){ window.CrazyGames.SDK.ad.requestAd('midgame',{adStarted:began,adFinished:end,adError:end}); return; } }catch(e){}
    end(); }};
var adMute=false;
function hasFocus(){ return !document.hasFocus||document.hasFocus(); }
function adMuted(on){ adMute=on; applyAudio(); }
// Test hook: ?mocksdk fakes a portal SDK so both start paths can be checked. Never active otherwise.
if(/[?&]mocksdk\b/.test(location.search||'')&&!window.PokiSDK){ var mockLog=function(m){ try{ document.title='SDK: '+m; }catch(e){} };
  window.PokiSDK={init:function(){ mockLog('init'); return Promise.resolve(); },gameLoadingFinished:function(){ mockLog('loaded'); },gameplayStart:function(){ mockLog('gameplayStart'); },
    gameplayStop:function(){ mockLog('gameplayStop'); },commercialBreak:function(cb){ mockLog('ad'); if(cb) cb(); return new Promise(function(r){ setTimeout(r,400); }); }}; }
SDK.init();

