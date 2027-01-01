// ===== The Floor Is Lying — presentation layer (rendering, input, audio, UI). Rules live in engine.js. =====
(function(){
"use strict";
var cv=document.getElementById('c'), ctx=cv.getContext('2d');
var FONT='ui-rounded,"Arial Rounded MT Bold","Trebuchet MS","Segoe UI",system-ui,sans-serif';
var C={bgTop:'#15122b',bgBot:'#2c2350',hill1:'#221b42',hill2:'#1b1636',tile:'#4a3f7a',tileDark:'#2e2756',lip:'#9b8cf0',lipHi:'#c8bfff',
  spike:'#f3eeff',spikeSh:'#b9acec',player:'#ffd166',playerSh:'#e0a93c',face:'#2b2148',door:'#c97b4a',doorDk:'#7a4428',glow:'#ffd166',
  saw:'#dfe3ee',sawDk:'#8f95a8',danger:'#ff5d73',spring:'#4fd1c5',springDk:'#2a8f86',ui:'#f3eeff',uiDim:'#a99fd6',panel:'rgba(21,18,43,.92)',flip:'#ff5dc8',tileDeep:'#41376e',truth:'#6ff7ff'};
var PALS=[{},
  {bgTop:'#0e1c29',bgBot:'#1b3a48',hill1:'#15303c',hill2:'#10252e',tile:'#2f5d6b',tileDark:'#1b3a45',tileDeep:'#27505d',lip:'#6fd3c7',lipHi:'#c4f7f0'},
  {bgTop:'#220f1b',bgBot:'#47203a',hill1:'#371628',hill2:'#2a1120',tile:'#7a3b58',tileDark:'#4d2238',tileDeep:'#69304b',lip:'#ff9ab6',lipHi:'#ffd9e3'},
  {bgTop:'#0a0c1d',bgBot:'#1a2148',hill1:'#141a3a',hill2:'#0f142d',tile:'#3a4a8a',tileDark:'#212b58',tileDeep:'#33417a',lip:'#f2c14e',lipHi:'#fff0c2'},
  {bgTop:'#160a0c',bgBot:'#3d1a14',hill1:'#2c120e',hill2:'#200c0a',tile:'#7a442a',tileDark:'#4a2618',tileDeep:'#683a24',lip:'#ff9f45',lipHi:'#ffe1b8'}];
var BASEPAL={}; ['bgTop','bgBot','hill1','hill2','tile','tileDark','tileDeep','lip','lipHi'].forEach(function(k){ BASEPAL[k]=C[k]; });
function applyWorld(w){ var pl=PALS[w]||{}; for(var k in BASEPAL) C[k]=pl[k]||BASEPAL[k]; }
function worldOf(i){ return Math.floor(i/5); }

