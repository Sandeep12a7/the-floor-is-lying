// ---------- save (Incognito-safe) ----------
var SAVE_KEY='floor-is-lying-v2', save={v:3,unlocked:1,best:{},stars:{},sfx:true,music:true,calm:null,totalDeaths:0,at:0};
try{ var raw=localStorage.getItem(SAVE_KEY); if(raw){ var o=JSON.parse(raw); if(o&&typeof o==='object'){
  if(o.unlocked>=1&&o.unlocked<=LEVELS.length) save.unlocked=o.unlocked|0;
  if(o.best&&typeof o.best==='object') save.best=o.best; save.sfx=o.sfx!==false; save.music=o.music!==false; save.totalDeaths=+o.totalDeaths||0; if(o.stars&&typeof o.stars==='object') save.stars=o.stars;
  if(o.calm===true||o.calm===false) save.calm=o.calm; save.at=Math.max(0,Math.min(save.unlocked-1,o.at===undefined?save.unlocked-1:o.at|0));
  if(typeof o.draft==='string'&&o.draft.length<4000) save.draft=o.draft; if(typeof o.draftOk==='string'&&o.draftOk.length<4000) save.draftOk=o.draftOk; save.editorSeen=!!o.editorSeen; save.makerHint=!!o.makerHint||save.editorSeen;
  // Players who finished the old last level get the new world unlocked.
  for(var k in save.stars){ var i=+k; if(save.stars[k]>0&&i+2>save.unlocked) save.unlocked=Math.min(LEVELS.length,i+2); }
  // Every level was rebuilt in version 3: old stars and records were for different levels. Everything else is kept.
  if(o.v!==3){ save.stars={}; save.best={}; save.at=save.unlocked-1; }
  } } }catch(e){}
function starTotal(){ var n=0; for(var k in save.stars) n+=Math.min(3,save.stars[k]|0); return n; }
function persist(){ try{ localStorage.setItem(SAVE_KEY,JSON.stringify(save)); }catch(e){} }
var mqCalm=null; try{ mqCalm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)'); }catch(e){}
function calm(){ return save.calm===null?!!(mqCalm&&mqCalm.matches):save.calm; }

