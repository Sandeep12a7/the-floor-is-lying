// ===== The Floor Is Lying — presentation layer (rendering, input, audio, UI). Rules live in engine.js. =====
(function(){
"use strict";
var cv=document.getElementById('c'), ctx=cv.getContext('2d');
var FONT='ui-rounded,"Arial Rounded MT Bold","Trebuchet MS","Segoe UI",system-ui,sans-serif';
// Same in every world: hero yellow, danger coral, exits amber.
var C={player:'#ffd166',playerSh:'#e89f2e',face:'#2b2148',door:'#d98a4e',doorDk:'#7a4428',glow:'#ffd166',danger:'#ff5d73',dangerDk:'#b8324c',
  spike:'#fff4ea',spikeSh:'#ff7d8c',saw:'#e9edf5',sawDk:'#8f95a8',spring:'#4fd1c5',springDk:'#2a8f86',flip:'#ff5dc8',truth:'#6ff7ff',
  ui:'#fff6e6',uiDim:'#d9bfc4',paper:'#fbefd9',paperDk:'#e9d3b0',ink:'#3a2140',inkDim:'#8a6a80',panel:'#fbefd9',velvet:'#8e1f3f',velvetDk:'#5c1230',gold:'#f2c14e',off:'#cdb7a0'};
var PALS=[
  {sky:['#3a1d5c','#b2476f','#ff9d5c','#ffd89a'],far:'#a4476f',mid:'#6d2d63',near:'#451d4b',win:'#ffe08a',tile:'#5a2a5c',tileDk:'#3c1942',tileLt:'#74396c',lip:'#ffb27d',lipHi:'#ffe0b8'},
  {sky:['#0c3b5e','#1f7f93','#7fd3c4','#ffe9bd'],far:'#2f8c95',mid:'#1c5f70',near:'#10394b',win:'#ffe08a',tile:'#1d5664',tileDk:'#103642',tileLt:'#2b7280',lip:'#a9ecd9',lipHi:'#effff6'},
  {sky:['#1f0d1c','#5f1a26','#c2442c','#ff9a4a'],far:'#6d2029',mid:'#431724',near:'#260d18',win:'#ffb347',tile:'#4b2833',tileDk:'#2c1520',tileLt:'#653845',lip:'#ff9355',lipHi:'#ffd3a1'},
  {sky:['#10112f','#1d1f52','#34327c','#5a4a97'],far:'#25265c',mid:'#1b1a45',near:'#0f0e2b',win:'#ffe08a',tile:'#2e2556',tileDk:'#1a1438',tileLt:'#43367a',lip:'#e0506f',lipHi:'#ffc76b'},
  {sky:['#1d1512','#37281f','#5a4130','#7d5d43'],far:'#5b4332',mid:'#3e2c20',near:'#241811',win:'#ffe7b0',tile:'#a87e52',tileDk:'#6f4f30',tileLt:'#c29a6b',lip:'#ecd2a4',lipHi:'#fff3d6'}];
var P=PALS[0], world=0;
function applyWorld(w){ world=w; P=PALS[w]; C.lip=P.lip; C.tile=P.tile; C.bgTop=P.sky[0]; C.bgBot=P.sky[1]; }
function worldOf(i){ return Math.floor(i/5); }

