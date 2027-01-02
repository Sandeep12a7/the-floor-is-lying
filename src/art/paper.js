// ---------- paper: everything is cut out, lit from the top left, and drawn once ----------
var art={layers:null,chunks:{},groups:{},sprites:{},sets:{}};
function clearArt(){ art.hud=null; art.dark=null; art.layers=null; art.chunks={}; art.groups={}; art.sprites={}; art.sets={}; }
function px(n){ return Math.max(1,Math.ceil(n-1e-6)); }
function makeCanvas(w,h,res,draw,opaque){ var c=document.createElement('canvas'); c.width=px(w*res); c.height=px(h*res); var g=c.getContext('2d',{alpha:!opaque}); g.setTransform(res,0,0,res,0,0); draw(g,res); c.lw=w; c.lh=h; c.pw=c.width/res; c.ph=c.height/res; return c; }
function put(g,c,x,y){ g.drawImage(c,x,y,c.pw,c.ph); }
// For things that stand still: put them on whole screen pixels, so they are copied too.
function putStill(g,c,x,y){ put(g,c,Math.round(x*PX)/PX,Math.round(y*PX)/PX); }
// Copy a screen-sized picture to screen pixel x,y. To show only part of one, clip and copy it whole: copying a part is twice as slow. Call screenT() or worldT() before drawing anything else.
function blit(g,c,x,y){ g.setTransform(1,0,0,1,0,0); g.drawImage(c,x,y); }
function sprite(id,w,h,draw,res){ return art.sprites[id]||(art.sprites[id]=makeCanvas(w,h,res||RES,draw)); }
function seeded(n){ var s=(n*7919+13)%2147483647; return function(){ s=s*16807%2147483647; return s/2147483647; }; }
function rr(g,x,y,w,h,r){ r=Math.max(0,Math.min(r,w/2,h/2)); g.beginPath(); g.moveTo(x+r,y); g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r); g.arcTo(x,y+h,x,y,r); g.arcTo(x,y,x+w,y,r); g.closePath(); }
function poly(g,a){ g.beginPath(); for(var i=0;i<a.length;i+=2) g.lineTo(a[i],a[i+1]); g.closePath(); }
// Fill the current path as a sheet of paper: soft shadow, colour, pale cut edge. Only for art drawn once.
function sheet(g,res,col,sh,edge){ g.save(); g.shadowColor='rgba(20,5,25,.45)'; g.shadowBlur=(sh===undefined?8:sh)*res; g.shadowOffsetX=(sh===undefined?3:sh*0.3)*res; g.shadowOffsetY=(sh===undefined?4:sh*0.5)*res; g.fillStyle=col; g.fill(); g.restore();
  g.strokeStyle='rgba(255,246,230,'+(edge===undefined?0.3:edge)+')'; g.lineWidth=1.5; g.stroke(); }
function grain(g,w,h,seed,a){ var r=seeded(seed); for(var i=0;i<w*h/260;i++){ g.fillStyle=r()<0.5?'rgba(255,255,255,'+a+')':'rgba(0,0,0,'+a+')'; g.fillRect(r()*w,r()*h,1+r()*2,1); } }

// ---- cut-paper alphabet: each letter is a few straight strokes on a 4x6 grid ----
var GLYPH={A:'060110304146 0343',B:'003041423303 3344453606 0600',C:'4130100105163645',D:'00204244260600',E:'40000646 0333',F:'400006 0333',G:'41301001051636454323',H:'0006 4046 0343',I:'0006',J:'4045361605',K:'0006 400346',L:'000646',M:'0600234046',N:'06004640',O:'103041453616050110',P:'06003041423303',Q:'103041453616050110 3446',R:'06003041423303 2346',S:'413010010213334445361605',T:'0040 2026',U:'000516364540',V:'002640',W:'0016233640',X:'0046 4006',Y:'002340 2326',Z:'00400646',
  0:'103041453616050110',1:'012026',2:'01103041420646',3:'004023334445361605',4:'36300444',5:'400002334445361605',6:'4130100105163645443303',7:'004026',8:'103041423313020110 1333444536160504 0413',9:'0516364541301001021343','.':'0606',',':'0607','!':'0004 0606','?':'01103041422324 2626',"'":'0001','-':'1333','>':'014305','<':'410345',':':'0202 0505'};
var NARROW={I:1,'.':1,',':1,'!':1,"'":1,':':1};
function wordWidth(s,h){ s=String(s).toUpperCase(); var u=h/6,w=0; for(var i=0;i<s.length;i++) w+=s[i]===' '?u*3.2:(NARROW[s[i]]?0:4)*u+u*2.3; return w-u*2.3+u*1.35; }
function strokes(g,ch,u){ g.beginPath(); (GLYPH[ch]||'').split(' ').forEach(function(st){ for(var i=0;i<st.length;i+=2){ var x=+st[i]*u,y=+st[i+1]*u; if(i) g.lineTo(x,y); else g.moveTo(x,y); if(st.length===4&&st.slice(0,2)===st.slice(2)) g.lineTo(x,y+0.1); } if(st.length>6&&st.slice(0,2)===st.slice(-2)) g.closePath(); }); }
// One paper letter with its top-left at 0,0
function letter(g,ch,h,col,edge,shadow){ var u=h/6; g.lineJoin='bevel'; g.lineCap='square';
  g.save(); g.translate(u*0.7,0); g.save(); g.translate(h*0.035,h*0.07); g.globalAlpha*=0.4; strokes(g,ch,u); g.strokeStyle=shadow||'#1a0820'; g.lineWidth=u*1.75; g.stroke(); g.restore();
  strokes(g,ch,u); g.strokeStyle=edge||'#fff6e6'; g.lineWidth=u*1.8; g.stroke(); strokes(g,ch,u); g.strokeStyle=col; g.lineWidth=u*1.35; g.stroke(); g.restore(); }
function word(g,s,x,y,h,col,align,wob){ s=String(s).toUpperCase(); var u=h/6, w=wordWidth(s,h); if(align==='center') x-=w/2; else if(align==='right') x-=w;
  for(var i=0;i<s.length;i++){ var ch=s[i]; if(ch===' '){ x+=u*3.2; continue; } var lw=(NARROW[ch]?0:4)*u;
    g.save(); g.translate(x+lw/2,y+h/2); g.rotate(((i*37)%7-3)*0.018+(wob?Math.sin(wob+i)*0.05:0)); g.translate(-lw/2-u*0.7,-h/2); letter(g,ch,h,col); g.restore(); x+=lw+u*2.3; } return w; }
// Same word, drawn once and reused
function wordSprite(s,h,col){ var w=wordWidth(s,h), p=Math.ceil(h*0.2)+4; return sprite('w|'+s+'|'+h+'|'+col,w+p*2,h+p*2,function(g){ word(g,s,p,p,h,col); }); }
function putWord(g,s,x,y,h,col,align,k){ var p=Math.ceil(h*0.2)+4, c=wordSprite(s,h,col), w=c.lw-p*2; k=k||1; g.drawImage(c,x-(align==='center'?w/2:align==='right'?w:0)*k-p*k,y-p*k,c.lw*k,c.lh*k); }

