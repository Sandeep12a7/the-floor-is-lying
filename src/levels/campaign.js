// ---- Level data: fills = [row, colFrom, colTo, char]; traps reference group chars ----
function R(x0,y0,x1,y1,ch){var o=[];for(var y=y0;y<=y1;y++)o.push([y,x0,x1,ch]);return o;}
function pt(x,y,ch){return [[y,x,x,ch]];}
function J(){return [].concat.apply([],arguments);}
var FLOOR=R(0,15,31,17,'#');
var WORLDS=["Dusk","Tide","Ember","Midnight","Eclipse"];
var LEVEL_DEFS=[
 // ---- World 1: Dusk — one lie at a time ----
 {name:"Warm Welcome",sub:"Just walk to the door.",fill:J(FLOOR,R(12,14,13,14,'^'),pt(2,14,'P'),pt(27,14,'D')),
  traps:[{type:'door',to:[30,14],speed:420,trig:[23,9,25,14]}]},
 {name:"Ground Rules",sub:"Trust nothing. Especially the floor.",fill:J(FLOOR,R(9,15,12,17,'a'),R(17,15,19,17,'b'),R(24,14,25,14,'1'),pt(2,14,'P'),pt(29,14,'D')),
  traps:[{g:'a',type:'fall',delay:4,trig:[9,12,10,14]},{g:'b',type:'fall',delay:2,trig:[17,12,18,14]},{g:'1',type:'spikes',trig:[22,0,22,14]}]},
 {name:"Watch Your Head",sub:"Nothing to see up here.",fill:J(FLOOR,R(14,7,16,9,'c'),R(25,8,26,9,'d'),pt(2,14,'P'),pt(29,14,'D')),
  traps:[{g:'c',type:'fall',land:true,delay:2,trig:[13,10,13,14]},{g:'d',type:'fall',land:true,delay:2,trig:[24,10,24,14]}]},
 {name:"Hop Fast",sub:"Platforms are safe. Trust them.",fill:J(FLOOR,R(9,14,22,14,'^'),R(10,12,11,12,'#'),R(15,12,16,12,'b'),R(20,12,21,12,'#'),pt(3,14,'P'),pt(28,14,'D')),
  traps:[{g:'b',type:'fall',delay:8,trig:[15,11,16,11]}]},
 {name:"Door Dash",sub:"The exit is right there.",fill:J(FLOOR,R(0,7,4,7,'#'),R(9,12,10,12,'#'),R(6,9,7,9,'e'),R(5,14,8,14,'^'),pt(12,14,'P'),pt(28,14,'D')),
  traps:[{type:'door',to:[2,6],speed:900,trig:[20,9,22,14]},{g:'e',type:'vanish',delay:12,trig:[6,8,7,8]}]},
 // ---- World 2: Tide — lies stack up ----
 {name:"Fake Floor",sub:"Mind the gap. There isn't one.",fill:J(R(0,15,31,15,'#'),R(0,17,31,17,'#'),R(0,16,11,16,'#'),R(16,16,31,16,'#'),R(12,16,15,16,'^'),R(12,15,15,15,'f'),pt(2,14,'P'),pt(29,14,'D')),
  traps:[{g:'f',type:'vanish',trig:[12,14,15,14]},{type:'saw',from:[33,14],to:[-3,14],speed:380,trig:[20,0,20,14]}]},
 {name:"Pick a Door",sub:"The closest one, obviously.",fill:J(FLOOR,R(18,14,19,14,'^'),R(22,12,26,12,'#'),R(21,14,22,14,'1'),pt(2,14,'P'),pt(24,11,'D')),
  traps:[{type:'fakedoor',at:[12,14]},{g:'1',type:'spikes',trig:[20,0,20,14]}]},
 {name:"Low Ceiling",sub:"Take your time.",fill:J(FLOOR,R(6,2,25,2,'c'),R(6,3,25,3,'7'),R(10,14,11,14,'^'),R(15,14,16,14,'^'),R(20,14,21,14,'^'),pt(2,14,'P'),pt(28,14,'D')),
  traps:[{g:'c7',type:'slide',dx:0,dy:11,speed:88,trig:[6,8,7,14]}]},
 {name:"Spring Loaded",sub:"What goes up...",fill:J(R(0,15,17,16,'#'),R(0,17,31,17,'#'),R(16,6,17,14,'#'),R(18,15,24,15,'a'),R(18,16,24,16,'^'),R(25,15,31,16,'#'),pt(12,14,'*'),pt(3,14,'P'),pt(29,14,'D')),
  traps:[{g:'a',type:'fall',delay:4,trig:[18,10,24,14]}]},
 {name:"Saw Hallway",sub:"Quiet in here.",fill:J(FLOOR,R(4,0,27,10,'#'),R(14,14,14,14,'^'),R(25,14,25,14,'^'),pt(1,14,'P'),pt(29,14,'D')),
  traps:[{type:'saw',from:[29,14],to:[-3,14],speed:320,trig:[9,11,9,14]},{type:'saw',from:[19,8],to:[19,20],speed:420,trig:[16,11,16,14]},{type:'saw',from:[12,14],to:[34,14],speed:410,trig:[21,11,21,14]}]},
 // ---- World 3: Ember — timing matters ----
 {name:"Ferry",sub:"Enjoy the ride.",fill:J(FLOOR,R(6,14,25,14,'^'),R(6,12,8,12,'m'),R(15,3,16,4,'c'),pt(2,14,'P'),pt(29,14,'D')),
  traps:[{g:'m',type:'loop',dx:15,dy:0,speed:95},{g:'c',type:'fall',land:true,delay:6,trig:[13,0,13,11]}]},
 {name:"Going Up",sub:"Almost there.",fill:J(FLOOR,R(22,12,23,12,'f'),R(25,9,26,9,'f'),R(27,6,31,6,'f'),R(12,14,13,14,'2'),pt(2,14,'P'),pt(28,14,'D')),
  traps:[{g:'2',type:'spikes',trig:[10,0,10,14]},{type:'patrol',from:[16,14],to:[20,14],speed:150},{type:'door',to:[29,5],speed:300,trig:[25,10,26,14]},{g:'f',type:'appear',delay:20,trig:[25,10,26,14]}]},
 {name:"Mirror Mind",sub:"Left is left. Right?",fill:J(FLOOR,R(11,14,13,14,'^'),R(17,14,19,14,'^'),R(23,14,25,14,'^'),pt(2,14,'P'),pt(29,14,'D')),
  traps:[{type:'invert',trig:[8,0,8,14]},{type:'invert',trig:[15,0,15,14]},{type:'invert',trig:[21,0,21,14]}]},
 {name:"Saw Stairs",sub:"Top floor, please.",fill:J(FLOOR,R(6,14,31,14,'^'),R(6,13,8,13,'#'),R(10,11,12,11,'v'),R(14,9,16,9,'#'),R(18,7,20,7,'#'),R(22,5,31,5,'#'),pt(2,14,'P'),pt(30,4,'D')),
  traps:[{type:'patrol',from:[14,8],to:[16,8],speed:100},{type:'door',to:[2,14],speed:700,trig:[27,0,28,4]},{g:'v',type:'vanish',trig:[27,0,28,4]}]},
 {name:"Three Doors",sub:"Two lie. One doesn't. Hurry.",fill:J(FLOOR,R(0,1,31,1,'c'),R(0,2,31,2,'7'),R(13,14,13,14,'^'),R(21,14,22,14,'^'),R(16,14,17,14,'4'),pt(2,14,'P'),pt(19,14,'D')),
  traps:[{type:'fakedoor',at:[9,14]},{type:'fakedoor',at:[26,14]},{g:'c7',type:'slide',dx:0,dy:12,speed:70,trig:[3,0,3,14]},{g:'4',type:'spikes',trig:[14,0,14,14]}]},
 // ---- World 4: Midnight — every lie, no mercy ----
 {name:"Collapse Run",sub:"Don't stop. Seriously.",fill:J(FLOOR,R(4,15,7,17,'a'),R(8,15,11,17,'b'),R(12,15,15,17,'c'),R(16,15,19,17,'d'),R(20,15,23,17,'e'),R(24,15,27,17,'f'),pt(10,14,'8'),pt(18,14,'9'),pt(21,14,'6'),pt(1,14,'P'),pt(30,14,'D')),
  traps:[{g:'a',type:'fall',delay:24,trig:[4,0,4,14]},{g:'b8',type:'fall',delay:24,trig:[8,0,8,14]},{g:'c',type:'fall',delay:24,trig:[12,0,12,14]},{g:'d9',type:'fall',delay:24,trig:[16,0,16,14]},{g:'e6',type:'fall',delay:24,trig:[20,0,20,14]},{g:'f',type:'vanish',trig:[24,0,24,14]}]},
 {name:"Flip Ferry",sub:"Same ride, new rules.",fill:J(FLOOR,R(5,14,26,14,'^'),R(5,12,7,12,'m'),R(24,12,26,12,'n'),pt(2,14,'P'),pt(30,14,'D')),
  traps:[{g:'m',type:'loop',dx:7,dy:0,speed:100},{g:'n',type:'loop',dx:-7,dy:0,speed:100},{type:'invert',trig:[15,0,15,14]},{type:'invert',trig:[27,0,27,14]}]},
 {name:"Crusher Alley",sub:"Mind your head. All four times.",fill:J(FLOOR,R(6,7,8,9,'c'),R(11,7,13,9,'d'),R(16,7,18,9,'e'),R(21,9,23,11,'g'),pt(2,14,'P'),pt(30,14,'D')),
  traps:[{g:'c',type:'fall',land:true,delay:4,trig:[5,0,5,14]},{g:'d',type:'fall',land:true,delay:4,trig:[10,0,10,14]},{g:'e',type:'fall',land:true,delay:4,trig:[15,0,15,14]},{g:'g',type:'fall',land:true,delay:0,trig:[20,0,20,14]},{type:'fakedoor',at:[26,14]}]},
 {name:"The Long Lie",sub:"You're so close.",fill:J(FLOOR,R(8,14,22,14,'^'),R(9,12,11,12,'#'),R(13,9,15,9,'a'),R(17,6,19,6,'#'),R(22,5,27,5,'#'),R(24,14,28,14,'4'),pt(2,14,'P'),pt(6,14,'D')),
  traps:[{type:'door',to:[25,4],speed:800,trig:[4,0,4,14]},{g:'a',type:'fall',delay:10,trig:[13,8,15,8]},{type:'door',to:[30,14],speed:500,trig:[24,0,25,4]},{g:'4',type:'spikes',trig:[22,10,31,13]}]},
 {name:"Grand Finale",sub:"Every lie at once.",fill:J(FLOOR,R(4,15,7,17,'a'),R(11,7,13,9,'c'),R(20,14,21,14,'^'),R(23,14,24,14,'5'),R(25,12,26,12,'f'),R(27,9,28,9,'f'),R(29,7,31,7,'f'),pt(1,14,'P'),pt(28,14,'D')),
  traps:[{g:'a',type:'fall',delay:2,trig:[4,0,4,14]},{g:'c',type:'fall',land:true,delay:2,trig:[10,0,10,14]},{type:'fakedoor',at:[16,14]},{type:'invert',trig:[18,0,18,14]},
         {g:'5',type:'spikes',trig:[22,0,22,14]},{type:'invert',trig:[25,0,25,14]},{type:'door',to:[30,6],speed:350,trig:[26,0,27,14]},{g:'f',type:'appear',delay:15,trig:[26,0,27,14]}]},
 // ---- World 5: Eclipse — the lies get creative ----
 {name:"Rush Hour",sub:"Mind the gap. And the sky.",fill:J(FLOOR,R(5,14,26,14,'^'),R(5,12,7,12,'m'),R(15,10,17,10,'n'),R(22,3,24,4,'c'),pt(2,14,'P'),pt(29,14,'D')),
  traps:[{g:'m',type:'loop',dx:6,dy:0,speed:90},{g:'n',type:'loop',dx:5,dy:0,speed:110},{g:'c',type:'fall',land:true,delay:4,trig:[21,0,21,13]}]},
 {name:"Lie Detector",sub:"Four doors. Easy odds.",fill:J(FLOOR,R(17,14,18,14,'1'),pt(2,14,'P'),pt(26,14,'D')),
  traps:[{type:'fakedoor',at:[8,14]},{type:'fakedoor',at:[14,14]},{type:'fakedoor',at:[20,14]},{g:'1',type:'spikes',trig:[16,0,16,14]},
         {type:'invert',trig:[22,0,22,14]},{type:'door',to:[4,14],speed:600,trig:[23,0,24,14]}]},
 {name:"Elevator Pitch",sub:"Going up? Hold on tight.",fill:J(FLOOR,R(4,14,5,14,'e'),R(7,14,31,14,'^'),R(7,7,31,7,'#'),R(14,7,17,7,'a'),R(22,6,23,6,'2'),R(25,2,27,3,'c'),pt(2,14,'P'),pt(29,6,'D')),
  traps:[{g:'e',type:'loop',dx:0,dy:-7,speed:80},{g:'a',type:'fall',delay:6,trig:[14,0,14,6]},{g:'2',type:'spikes',trig:[20,0,20,6]},{g:'c',type:'fall',land:true,delay:2,trig:[24,0,24,6]}]},
 {name:"Upside Down Town",sub:"Bounce first. Think later.",fill:J(FLOOR,R(9,14,19,14,'^'),pt(7,14,'*'),R(10,6,19,6,'#'),R(14,6,15,6,'v'),R(26,14,26,14,'3'),pt(2,14,'P'),pt(29,14,'D')),
  traps:[{type:'invert',trig:[11,0,11,5]},{g:'v',type:'vanish',trig:[12,0,12,5]},{type:'invert',trig:[23,0,23,14]},{g:'3',type:'spikes',trig:[25,0,25,14]}]},
 {name:"The Last Lie",sub:"This time it's honest. Promise.",fill:J(FLOOR,R(5,15,9,17,'a'),R(16,6,18,8,'c'),R(25,12,26,12,'f'),R(27,9,28,9,'f'),R(29,6,31,6,'f'),pt(1,14,'P'),pt(27,14,'D')),
  traps:[{g:'a',type:'fall',delay:10,trig:[5,0,5,14]},{type:'patrol',from:[12,14],to:[14,14],speed:120},{g:'c',type:'fall',land:true,delay:2,trig:[15,0,15,14]},{type:'fakedoor',at:[21,14]},
         {type:'invert',trig:[24,0,24,14]},{type:'door',to:[30,5],speed:350,trig:[25,0,26,14]},{g:'f',type:'appear',delay:15,trig:[25,0,26,14]}]},
];

