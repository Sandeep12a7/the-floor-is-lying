// ---------- save (Incognito-safe) ----------
var SAVE_KEY='floor-is-lying-v2', save={unlocked:1,best:{},stars:{},sfx:true,music:true,totalDeaths:0,lensSeen:false};
try{ var raw=localStorage.getItem(SAVE_KEY); if(raw){ var o=JSON.parse(raw); if(o&&typeof o==='object'){
  if(o.unlocked>=1&&o.unlocked<=LEVELS.length) save.unlocked=o.unlocked|0;
  if(o.best&&typeof o.best==='object') save.best=o.best; save.sfx=o.sfx!==false; save.music=o.music!==false; save.totalDeaths=+o.totalDeaths||0; if(o.stars&&typeof o.stars==='object') save.stars=o.stars; save.lensSeen=!!o.lensSeen;
  if(typeof o.draft==='string'&&o.draft.length<4000) save.draft=o.draft; if(typeof o.draftOk==='string'&&o.draftOk.length<4000) save.draftOk=o.draftOk; save.editorSeen=!!o.editorSeen; save.makerHint=!!o.makerHint||save.editorSeen; } } }catch(e){}
// Players who finished the old last level get the new world unlocked.
(function(){ for(var k in save.stars){ var i=+k; if(save.stars[k]>0&&i+2>save.unlocked) save.unlocked=Math.min(LEVELS.length,i+2); } })();
function starTotal(){ var n=0; for(var k in save.stars) n+=Math.min(3,save.stars[k]|0); return n; }
function persist(){ try{ localStorage.setItem(SAVE_KEY,JSON.stringify(save)); }catch(e){} }

