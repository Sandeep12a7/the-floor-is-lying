// ===== The Floor Is Lying — deterministic engine (shared by game + solver) =====
var T=30, GW=32, GH=18, VW=GW*T, VH=GH*T, DT=1/60;
var PH={run:260,accG:2600,decG:3400,accA:1700,decA:900,grav:2000,jump:700,maxFall:900,cut:0.45,coyote:6,buffer:6,spring:1080};
var PW=20, PHT=24;

