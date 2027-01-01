// ===== The Floor Is Lying — deterministic engine (shared by game + solver) =====
// T tile size. VW x VH is one screen (32x18 tiles). GW x GH is the largest level allowed.
var T=30, GW=128, GH=72, SW=32, SH=18, VW=SW*T, VH=SH*T, DT=1/60;
var PH={run:260,accG:2600,decG:3400,accA:1700,decA:900,grav:2000,jump:700,maxFall:900,cut:0.45,coyote:6,buffer:6,spring:1080};
var PW=20, PHT=24, BEAT=30;

