/* 駅伝部ゲーム３ スマホ版 v2  – graphics layer (original artwork, drawn with Canvas 2D)
   * Backdrop  : themed background art behind the (multiply-blended) Flash game
   * RaceFX    : animated race scenes driven by data sent from the patched SWF (ekidenHook)  */
(function(){
"use strict";
const W=640,H=480;
const FONT='"EkidenJP","Noto Sans CJK JP","Hiragino Sans","Yu Gothic","Meiryo",sans-serif';
const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
function hash(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function teamColor(name,player){ if(player) return {main:"#e4262c",dark:"#a1161c",hue:356};
  const h=hash(String(name))%360; return {main:`hsl(${h},62%,46%)`,dark:`hsl(${h},60%,30%)`,hue:h}; }
function fmtTime(sec){ sec=Math.max(0,sec); const m=Math.floor(sec/60), s=Math.floor(sec%60); return `${m}分${String(s).padStart(2,"0")}秒`; }
function fmtTrack(cs){ const t=cs/100; const m=Math.floor(t/60); const s=t-m*60; return `${m}'${s.toFixed(2).padStart(5,"0").replace(".","''")}`; }
function fmtGap(sec){ sec=Math.round(sec); const m=Math.floor(sec/60), s=sec%60; return `+${m}:${String(s).padStart(2,"0")}`; }
function rrect(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();}

/* ------------------------------------------------------------------ runner sprite */
function drawRunner(c,x,y,h,ph,col,o){
  o=o||{};
  const sc=h; const bob=-Math.abs(Math.sin(ph))*0.035*sc; const lean=o.lean==null?0.10:o.lean;
  c.save(); c.translate(x,y);
  // shadow
  c.fillStyle="rgba(0,0,0,.20)"; c.beginPath(); c.ellipse(0,0,0.26*sc,0.04*sc,0,0,TAU); c.fill();
  c.translate(0,bob*sc/sc);
  const hip={x:0,y:-0.50*sc}, neck={x:lean*sc*1.1,y:-0.80*sc};
  const skin="#f0c39b", skinD="#d9a273", shoe="#f8f8f8";
  c.lineCap="round"; c.lineJoin="round";
  function leg(p,back){
    const a=0.95*Math.sin(p), k=0.25+0.95*(0.5+0.5*Math.sin(p+2.0));
    const tl=0.25*sc, sl=0.26*sc;
    const kx=hip.x+Math.sin(a)*tl, ky=hip.y+Math.cos(a)*tl;
    const sa=a-k; const ax=kx+Math.sin(sa)*sl, ay=ky+Math.cos(sa)*sl;
    c.strokeStyle=back?skinD:skin; c.lineWidth=0.085*sc; c.beginPath(); c.moveTo(hip.x,hip.y+0.01*sc); c.lineTo(kx,ky); c.lineTo(ax,ay); c.stroke();
    // shorts part of thigh
    c.strokeStyle=back?col.dark:col.main; c.lineWidth=0.115*sc; c.beginPath(); c.moveTo(hip.x,hip.y+0.01*sc); c.lineTo(hip.x+(kx-hip.x)*0.55,hip.y+(ky-hip.y)*0.55); c.stroke();
    // shoe
    c.strokeStyle=shoe; c.lineWidth=0.06*sc; c.beginPath(); c.moveTo(ax-0.01*sc,ay); c.lineTo(ax+0.10*sc,ay+0.005*sc); c.stroke();
    c.strokeStyle="#333"; c.lineWidth=0.014*sc; c.beginPath(); c.moveTo(ax-0.02*sc,ay+0.03*sc); c.lineTo(ax+0.12*sc,ay+0.03*sc); c.stroke();
  }
  function arm(p,back){
    const b=-0.95*Math.sin(p); const sx=neck.x*0.9-0.01*sc, sy=-0.76*sc; const ul=0.17*sc, fl=0.16*sc;
    const ex=sx+Math.sin(b)*ul, ey=sy+Math.cos(b)*ul; const fa=b+1.35+0.25*Math.sin(p);
    const hx=ex+Math.sin(fa)*fl, hy=ey+Math.cos(fa)*fl;
    c.strokeStyle=back?skinD:skin; c.lineWidth=0.06*sc; c.beginPath(); c.moveTo(sx,sy); c.lineTo(ex,ey); c.lineTo(hx,hy); c.stroke();
    c.strokeStyle=back?col.dark:col.main; c.lineWidth=0.085*sc; c.beginPath(); c.moveTo(sx,sy); c.lineTo(sx+(ex-sx)*0.45,sy+(ey-sy)*0.45); c.stroke();
  }
  leg(ph+Math.PI,true); arm(ph,true);
  // torso (shirt)
  c.strokeStyle=col.main; c.lineWidth=0.17*sc; c.beginPath(); c.moveTo(hip.x,hip.y); c.lineTo(neck.x*0.9,-0.74*sc); c.stroke();
  c.strokeStyle=col.dark; c.lineWidth=0.02*sc; c.beginPath(); c.moveTo(hip.x-0.07*sc,hip.y-0.01*sc); c.lineTo(neck.x*0.9-0.07*sc,-0.72*sc); c.stroke();
  if(o.tasuki!==false){ // relay sash
    c.strokeStyle=o.sash||"#ffe9a8"; c.lineWidth=0.045*sc; c.beginPath(); c.moveTo(neck.x*0.9-0.07*sc,-0.76*sc); c.lineTo(hip.x+0.075*sc,-0.54*sc); c.stroke();
  }
  // shorts block
  c.strokeStyle=col.dark; c.lineWidth=0.14*sc; c.beginPath(); c.moveTo(hip.x-0.01*sc,hip.y+0.03*sc); c.lineTo(hip.x+0.01*sc,hip.y+0.07*sc); c.stroke();
  leg(ph,false);
  // head
  const hx=neck.x+0.035*sc, hy=-0.885*sc, hr=0.082*sc;
  c.fillStyle=skin; c.beginPath(); c.arc(hx,hy,hr,0,TAU); c.fill();
  c.fillStyle="#2a1d17"; c.beginPath(); c.arc(hx-0.01*sc,hy-0.01*sc,hr*1.02,Math.PI*0.92,Math.PI*2.02); c.fill();
  c.fillStyle="#2a1d17"; c.beginPath(); c.ellipse(hx-0.065*sc,hy+0.01*sc,0.03*sc,0.05*sc,0,0,TAU); c.fill();
  c.strokeStyle=o.band||"#fff"; c.lineWidth=0.022*sc; c.beginPath(); c.arc(hx,hy,hr*0.98,Math.PI*1.05,Math.PI*1.95); c.stroke();
  c.fillStyle="#222"; c.beginPath(); c.arc(hx+0.04*sc,hy+0.005*sc,0.009*sc,0,TAU); c.fill();
  arm(ph+Math.PI,false);
  c.restore();
}

/* ------------------------------------------------------------------ scenery (side view) */
function makeLayer(w,h,paint){const cv=document.createElement("canvas");cv.width=w;cv.height=h;paint(cv.getContext("2d"),w,h);return cv;}
function buildScenery(seed){
  const R=rng(seed||7);
  const TW=1280;
  const far=makeLayer(TW,200,(c,w,h)=>{ // distant mountains + skyline
    c.fillStyle="#b9d6ee"; c.beginPath(); c.moveTo(0,h);
    for(let x=0;x<=w;x+=8){const y=h-60-30*Math.sin(x/w*TAU*2+0.6)-18*Math.sin(x/w*TAU*5+1.3)-10*Math.sin(x/w*TAU*11);c.lineTo(x,y);} c.lineTo(w,h); c.fill();
    c.fillStyle="#9fc2de"; c.beginPath(); c.moveTo(0,h);
    for(let x=0;x<=w;x+=8){const y=h-34-20*Math.sin(x/w*TAU*3+2.2)-10*Math.sin(x/w*TAU*7+.4);c.lineTo(x,y);} c.lineTo(w,h); c.fill();
    // far buildings
    for(let i=0;i<26;i++){const bw=18+R()*26,bh=18+R()*46,bx=R()*w; c.fillStyle=`hsl(210,${22+R()*10}%,${70+R()*10}%)`; c.fillRect(bx,h-bh,bw,bh);
      c.fillStyle="rgba(255,255,255,.55)"; for(let yy=h-bh+4;yy<h-4;yy+=7)for(let xx=bx+3;xx<bx+bw-4;xx+=6)if(R()>.5)c.fillRect(xx,yy,2,3);}
  });
  const mid=makeLayer(TW,200,(c,w,h)=>{ // trees + houses
    for(let i=0;i<14;i++){const bx=R()*w,bw=36+R()*36,bh=26+R()*22; const hue=R()>.5?24:8;
      c.fillStyle=`hsl(${hue},38%,${80+R()*8}%)`; c.fillRect(bx,h-bh,bw,bh);
      c.fillStyle=`hsl(${hue+190},30%,${52+R()*8}%)`; c.beginPath(); c.moveTo(bx-4,h-bh); c.lineTo(bx+bw/2,h-bh-16); c.lineTo(bx+bw+4,h-bh); c.fill();
      c.fillStyle="#7fb6d9"; c.fillRect(bx+6,h-bh+8,8,9); c.fillRect(bx+bw-16,h-bh+8,8,9);}
    for(let i=0;i<30;i++){const tx=R()*w, th=34+R()*34; c.fillStyle="#6b4a2f"; c.fillRect(tx-2,h-th*0.55,4,th*0.55);
      c.fillStyle=`hsl(${108+R()*30},${42+R()*14}%,${34+R()*10}%)`; c.beginPath(); c.arc(tx,h-th*0.7,th*0.38,0,TAU); c.arc(tx-th*.22,h-th*.55,th*.26,0,TAU); c.arc(tx+th*.22,h-th*.55,th*.26,0,TAU); c.fill();}
  });
  const near=makeLayer(TW,120,(c,w,h)=>{ // roadside: banners, cherry trees, lamps
    for(let i=0;i<9;i++){const bx=i*(w/9)+R()*30; const k=R();
      if(k<.45){ c.fillStyle="#7a5232"; c.fillRect(bx-3,h-70,6,70); const hue=R()>.5?340:350;
        for(let j=0;j<12;j++){c.fillStyle=`hsla(${hue},${70+R()*20}%,${78+R()*10}%,.95)`; c.beginPath(); c.arc(bx+(R()-.5)*54,h-86+(R()-.5)*34,13+R()*8,0,TAU); c.fill();} }
      else if(k<.75){ c.fillStyle="#555"; c.fillRect(bx-2,h-84,4,84); c.fillStyle="#555"; c.fillRect(bx,h-84,18,4); c.fillStyle="#fff8c8"; c.fillRect(bx+10,h-80,12,5); }
      else { // banner
        const col=`hsl(${R()*360},65%,50%)`; c.fillStyle="#666"; c.fillRect(bx-2,h-76,3,76); c.fillRect(bx+56,h-76,3,76);
        c.fillStyle=col; rrect(c,bx,h-76,60,26,3); c.fill(); c.fillStyle="#fff"; for(let j=0;j<4;j++)c.fillRect(bx+8+j*12,h-68,7,3); c.fillRect(bx+8,h-60,44,3);}
    }
    // spectators
    for(let i=0;i<46;i++){const sx=R()*w, sh=22+R()*6; const col=`hsl(${R()*360},55%,${45+R()*15}%)`; c.fillStyle="#f0c39b"; c.beginPath(); c.arc(sx,h-sh-4,4.2,0,TAU); c.fill();
      c.fillStyle=col; c.fillRect(sx-4.5,h-sh,9,sh); if(R()>.5){c.strokeStyle="#f0c39b"; c.lineWidth=2; c.beginPath(); c.moveTo(sx+4,h-sh+4); c.lineTo(sx+9,h-sh-6); c.stroke(); c.fillStyle="#fff"; c.fillRect(sx+8,h-sh-14,6,6);}}
  });
  return {far,mid,near,TW};
}
let SCEN=null;
function drawScene(c,t,scroll,opts){
  if(!SCEN) SCEN=buildScenery(11);
  const horizon=250;
  // sky
  const g=c.createLinearGradient(0,0,0,horizon); g.addColorStop(0,"#5fb6f5"); g.addColorStop(.7,"#bfe6ff"); g.addColorStop(1,"#f4fbff");
  c.fillStyle=g; c.fillRect(0,0,W,horizon+4);
  // sun
  const sg=c.createRadialGradient(520,70,4,520,70,120); sg.addColorStop(0,"rgba(255,250,210,1)"); sg.addColorStop(.25,"rgba(255,240,170,.55)"); sg.addColorStop(1,"rgba(255,240,170,0)");
  c.fillStyle=sg; c.fillRect(380,0,260,200); c.fillStyle="#fffbe0"; c.beginPath(); c.arc(520,70,22,0,TAU); c.fill();
  // clouds
  const cl=(x,y,s)=>{c.fillStyle="rgba(255,255,255,.88)"; c.beginPath(); c.arc(x,y,16*s,0,TAU); c.arc(x+18*s,y-8*s,20*s,0,TAU); c.arc(x+42*s,y,17*s,0,TAU); c.arc(x+20*s,y+4*s,18*s,0,TAU); c.fill();};
  for(let i=0;i<4;i++){const cx=((i*230-t*9)%(W+160)+W+160)%(W+160)-100; cl(cx,40+((i*37)%50),0.9+((i*13)%5)*0.12);}
  const tile=(layer,y,par,alpha)=>{const off=((scroll*par)%SCEN.TW+SCEN.TW)%SCEN.TW; for(let x=-off;x<W;x+=SCEN.TW){c.globalAlpha=alpha==null?1:alpha; c.drawImage(layer,x,y);} c.globalAlpha=1;};
  tile(SCEN.far,horizon-196,0.05); tile(SCEN.mid,horizon-194,0.14);
  // ground / road
  c.fillStyle="#9ad07a"; c.fillRect(0,horizon,W,40);
  tile(SCEN.near,horizon-80,0.28);
  const roadY=horizon+26;
  c.fillStyle="#cfc7b8"; c.fillRect(0,roadY-4,W,8);         // curb
  const rg=c.createLinearGradient(0,roadY,0,H); rg.addColorStop(0,"#8c8c94"); rg.addColorStop(1,"#6e6e78"); c.fillStyle=rg; c.fillRect(0,roadY+4,W,H-roadY);
  // lane marks scrolling (perspective-ish)
  c.fillStyle="rgba(255,255,255,.85)"; const lm=((scroll*1.0)%120+120)%120;
  for(let x=-lm;x<W;x+=120){ c.fillRect(x,roadY+62,64,5); c.fillRect(x+30,roadY+138,86,7); c.fillRect(x+10,roadY+200,110,9); }
  c.fillStyle="rgba(255,255,255,.35)"; c.fillRect(0,roadY+30,W,2);
  if(opts&&opts.goal!=null){ // goal arch
    const gx=opts.goal; if(gx>-200&&gx<W+200){ c.fillStyle="#d92b30"; c.fillRect(gx-4,roadY-150,8,170); c.fillRect(gx+170,roadY-150,8,170); rrect(c,gx-10,roadY-170,196,34,6); c.fill();
      c.fillStyle="#fff"; c.font=`700 20px ${FONT}`; c.textAlign="center"; c.textBaseline="middle"; c.fillText(opts.goalText||"中継所 ▶ ゴール",gx+88,roadY-153);
      // tape
      c.fillStyle="#fff"; c.fillRect(gx,roadY+8,176,4); for(let i=0;i<22;i++){c.fillStyle=i%2?"#d92b30":"#fff"; c.fillRect(gx+i*8,roadY+8,8,4);} } }
  if(opts&&opts.start!=null){ const sx=opts.start; if(sx>-300&&sx<W+300){ c.fillStyle="#fff"; c.fillRect(sx,roadY+4,6,H); c.fillStyle="#222"; for(let y=roadY+4;y<H;y+=12){c.fillRect(sx,y,6,6);} 
      c.fillStyle="#2457c5"; rrect(c,sx-60,roadY-90,126,28,6); c.fill(); c.fillStyle="#fff"; c.font=`700 16px ${FONT}`; c.textAlign="center"; c.fillText("スタート",sx+3,roadY-76);} }
}

/* ------------------------------------------------------------------ HUD helpers */
function pill(c,x,y,w,h,fill,stroke){rrect(c,x,y,w,h,h/2); c.fillStyle=fill; c.fill(); if(stroke){c.strokeStyle=stroke; c.lineWidth=1.5; c.stroke();}}
function label(c,txt,x,y,o){o=o||{}; c.font=`${o.w||700} ${o.s||14}px ${FONT}`; c.textAlign=o.a||"left"; c.textBaseline=o.b||"middle"; if(o.stroke){c.lineWidth=o.sw||3;c.strokeStyle=o.stroke;c.strokeText(txt,x,y);} c.fillStyle=o.c||"#fff"; c.fillText(txt,x,y);}

/* ================================================================== SIDE-VIEW ROAD RACE */
function makeRoadRace(spec){
  // spec: {title, sub, dist(m), runners:[{id,name,start(s),dur(s),player,lrank,rank,gap}], focus:index, D:seconds, finalNote:fn, tag:"区間" }
  const rs=spec.runners.map((r,i)=>Object.assign({i,col:teamColor(r.name,r.player),ph:(i*0.7)%TAU,lane:i%5,maxExtra:20+((i*37)%61)},r));
  const base=Math.min(...rs.map(r=>r.start));
  rs.forEach(r=>r.s=r.start-base);
  const fo=rs[spec.focus]; const t0=fo.s; const tEnd=Math.max(...rs.map(r=>r.s+r.dur));
  const D=spec.D||11; const comp=(tEnd-t0)/D;
  const pxPerM=spec.pxPerM||2.2;
  const state={t:0,done:false,doneT:0,scroll:0,order:[]};
  const frac=(r,tau)=>clamp((tau-r.s)/r.dur,0,1);
  function update(dt){
    state.t+=dt; const tau=t0+Math.min(state.t,D+0.0)*comp;
    rs.forEach(r=>{r.f=frac(r,tau); const over=Math.max(0,(tau-(r.s+r.dur))/comp); const extra=Math.min(r.maxExtra,over*16); r.dist=r.f*spec.dist+extra; r.running=r.f>0&&r.f<1; r.ph+=dt*(r.running?13:(r.f>=1&&extra<r.maxExtra?8:4));});
    state.tau=tau;
    const ord=rs.slice().sort((a,b)=>(b.f-a.f)||((a.s+a.dur)-(b.s+b.dur))); ord.forEach((r,k)=>r.live=k+1);
    state.order=ord;
    state.scroll+= dt*(fo.running?430:120);
    if(state.t>=D&&!state.done){state.done=true;state.doneT=0;}
    if(state.done) state.doneT+=dt;
    return state.done&&state.doneT>3.2;
  }
  function draw(c){
    const cam=fo.dist; const fx=250; // focus x on screen
    const total=spec.dist;
    drawScene(c,state.t,state.scroll,{goal:fx+(total-cam)*pxPerM-0, start:fx-(cam)*pxPerM, goalText:spec.goalText});
    // runners sorted by lane/depth
    const baseY=370; const lanes=[0,1,2,3,4];
    const vis=rs.map(r=>{const x=fx+(r.dist-cam)*pxPerM; return {r,x};});
    // draw far->near by lane
    const sortArr=vis.slice().sort((a,b)=>(a.r.lane-b.r.lane)||(a.r.i-b.r.i));
    sortArr.forEach(({r,x})=>{
      if(r.i===spec.focus) return;
      if(x<-60||x>W+60) return;
      if(r.f<=0){ /* waiting at start */ }
      const y=baseY-12+ (r.lane-2)*22; const hh=86+(r.lane-2)*4;
      drawRunner(c,x,y,hh,r.ph,r.col,{tasuki:r.f>0});
      if(rs.length<=10||r.live<=4) label(c,r.name,x,y-hh-8,{s:11,c:"#fff",stroke:"rgba(0,0,0,.55)",sw:3,a:"center"});
    });
    // focus runner (front lane, bigger)
    drawRunner(c,fx,baseY+34,128,fo.ph,fo.col,{sash:"#fff3b0",band:"#ffd400"});
    pill(c,fx-62,baseY+34-128-34,124,22,"rgba(228,38,44,.92)","#fff"); label(c,fo.name,fx,baseY+34-128-23,{s:13,a:"center"});
    // edge indicators
    const ahead=vis.filter(v=>v.x>W+60).sort((a,b)=>a.x-b.x), behind=vis.filter(v=>v.x<-60&&v.r.f>0).sort((a,b)=>b.x-a.x);
    let yy=172; ahead.slice(0,3).forEach(v=>{ label(c,`${v.r.name} ${v.r.live}位 ▶`,W-10,yy,{s:11,a:"right",stroke:"rgba(0,40,90,.75)",sw:3}); yy+=16; });
    yy=150; behind.slice(0,3).forEach(v=>{ label(c,`◀ ${v.r.name} ${v.r.live}位`,10,yy,{s:11,stroke:"rgba(0,40,90,.75)",sw:3}); yy+=16; });
    // HUD top
    c.fillStyle="rgba(10,30,70,.78)"; rrect(c,8,8,W-16,46,12); c.fill();
    label(c,spec.title,22,24,{s:17}); label(c,spec.sub,22,43,{s:12,c:"#bcd7ff",w:500});
    const remain=Math.max(0,(spec.dist-fo.dist)/1000); label(c,`残り ${remain.toFixed(1)}km`,W-22,24,{s:16,a:"right",c:"#ffe27a"});
    label(c,`${spec.rankLabel||"総合"} ${fo.live}位`,W-22,43,{s:13,a:"right",c:"#fff"});
    // live ranking board (top5)
    c.fillStyle="rgba(10,30,70,.62)"; rrect(c,W-168,60,160,96,10); c.fill();
    state.order.slice(0,5).forEach((r,k)=>{ const yv=76+k*17; label(c,`${k+1}`,W-158,yv,{s:12,c:"#ffe27a"}); label(c,r.name,W-142,yv,{s:12,c:r.player?"#ffb0b0":"#fff",w:r.player?800:500}); });
    // progress strip
    const sx=26,sw=W-52,sy=H-34;
    c.fillStyle="rgba(10,30,70,.78)"; rrect(c,8,H-64,W-16,56,12); c.fill();
    c.fillStyle="#6a86b8"; rrect(c,sx,sy,sw,8,4); c.fill();
    c.fillStyle="#ffe27a"; rrect(c,sx,sy,sw*fo.f,8,4); c.fill();
    rs.slice().sort((a,b)=>(a.player?1:0)-(b.player?1:0)).forEach(r=>{const x=sx+sw*r.f; c.fillStyle=r.col.main; c.beginPath(); c.arc(x,sy+4,r.i===spec.focus?8:5,0,TAU); c.fill(); c.strokeStyle="#fff"; c.lineWidth=r.i===spec.focus?2.5:1.5; c.stroke();});
    label(c,"スタート",sx,H-52,{s:11,c:"#bcd7ff",w:500}); label(c,spec.goalShort||"中継所",sx+sw,H-52,{s:11,c:"#bcd7ff",w:500,a:"right"});
    label(c,"タップでスキップ",W/2,H-52,{s:11,c:"#8fb0e0",a:"center",w:500});
    // finish banner
    if(state.done){ const k=clamp(state.doneT/0.5,0,1); const a=k;
      c.save(); c.globalAlpha=a; c.fillStyle="rgba(10,25,60,.82)"; rrect(c,110,150-(1-k)*20,W-220,170,18); c.fill(); c.strokeStyle="#ffe27a"; c.lineWidth=3; c.stroke();
      const lines=spec.finalNote?spec.finalNote(fo):[]; lines.forEach((ln,i)=>label(c,ln.t,W/2,185+i*38-(1-k)*20,{s:ln.s||22,a:"center",c:ln.c||"#fff"})); c.restore(); }
  }
  return {update,draw,spec};
}

/* ================================================================== TRACK RACE (top-down oval) */
function makeTrackRace(spec){
  // spec:{title,sub,distM, runners:[{name,time(s), player}], D}
  const rs=spec.runners.map((r,i)=>Object.assign({i,col:teamColor(r.name,false),ph:(i*0.9)%TAU,lane:i%8},r));
  const tMax=Math.max(...rs.map(r=>r.time)); const D=spec.D||11; const comp=tMax/D;
  const st={t:0,done:false,doneT:0,order:[]};
  const cx=W/2-34, cy=264, a0=222, b0=132; // lane 1 oval (semi axes)
  const LW=7; // lane width
  const laps=spec.distM/400;
  function pos(u,lane){ // u in laps (0 = finish line at bottom center). counter-clockwise viewed from above
    const L=lane; const a=a0+L*LW, b=b0+L*LW; // lane oval: stadium shape
    const straight=a-b; // half straight length
    // param along stadium perimeter of lane-1 shape normalized to 1
    const R=b; const S=2*straight; const per=2*S+TAU*R; let d=((u%1)+1)%1*per; // start at bottom middle going right
    let x,y,ang;
    const seg0=straight; // from bottom-center to right end of straight
    if(d<seg0){ x=cx+d; y=cy+R; ang=0; }
    else if((d-=seg0)<Math.PI*R){ const th=Math.PI/2-d/R; x=cx+straight+Math.cos(th)*R; y=cy+Math.sin(th)*R; ang=-(Math.PI/2-th)*1+0; ang=th-Math.PI/2; }
    else if((d-=Math.PI*R)<S){ x=cx+straight-d; y=cy-R; ang=Math.PI; }
    else if((d-=S)<Math.PI*R){ const th=-Math.PI/2-d/R; x=cx-straight+Math.cos(th)*R; y=cy+Math.sin(th)*R; ang=th-Math.PI/2; }
    else { d-=Math.PI*R; x=cx-straight+d; y=cy+R; ang=0; }
    return {x,y,ang};
  }
  function drawTrack(c){
    // grass bg
    c.fillStyle="#3f8a4b"; c.fillRect(0,0,W,H);
    const gg=c.createRadialGradient(W/2,H/2,40,W/2,H/2,420); gg.addColorStop(0,"#58a860"); gg.addColorStop(1,"#2d6e3b"); c.fillStyle=gg; c.fillRect(0,0,W,H);
    // stands
    for(let i=0;i<6;i++){c.fillStyle=`hsl(215,${28-i*3}%,${72-i*6}%)`; rrect(c,22+i*6,76+i*3,W-44-i*12,6,2); c.fill();}
    const R=rng(5); for(let i=0;i<150;i++){const x=40+R()*(W-80),y=58+R()*30; c.fillStyle=`hsl(${R()*360},60%,${50+R()*20}%)`; c.fillRect(x,y,4,6);}
    // outer track body
    const lanes=8;
    const stad=(inset,fill)=>{const a=a0+inset,b=b0+inset,s=a-b; c.beginPath(); c.moveTo(cx-s,cy-b); c.lineTo(cx+s,cy-b); c.arc(cx+s,cy,b,-Math.PI/2,Math.PI/2); c.lineTo(cx-s,cy+b); c.arc(cx-s,cy,b,Math.PI/2,Math.PI*1.5); c.closePath(); c.fillStyle=fill; c.fill();};
    stad(lanes*LW+5,"#b84a2a"); stad(-3,"#6bb872");
    c.strokeStyle="rgba(255,255,255,.85)"; c.lineWidth=1.3;
    for(let l=0;l<=lanes;l++){const a=a0+l*LW-LW/2+LW/2, b=b0+l*LW-LW/2+LW/2; const s=a-b; c.beginPath(); c.moveTo(cx-s,cy-b); c.lineTo(cx+s,cy-b); c.arc(cx+s,cy,b,-Math.PI/2,Math.PI/2); c.lineTo(cx-s,cy+b); c.arc(cx-s,cy,b,Math.PI/2,Math.PI*1.5); c.closePath(); c.stroke();}
    // infield pitch
    c.fillStyle="#4aa957"; const ia=a0-10,ib=b0-10,is=ia-ib; c.beginPath(); c.moveTo(cx-is,cy-ib); c.lineTo(cx+is,cy-ib); c.arc(cx+is,cy,ib,-Math.PI/2,Math.PI/2); c.lineTo(cx-is,cy+ib); c.arc(cx-is,cy,ib,Math.PI/2,Math.PI*1.5); c.closePath(); c.fill();
    c.strokeStyle="rgba(255,255,255,.6)"; c.lineWidth=2; c.strokeRect(cx-is+8,cy-ib+14,2*is-16,2*ib-28); c.beginPath(); c.arc(cx,cy,24,0,TAU); c.stroke(); c.beginPath(); c.moveTo(cx,cy-ib+14); c.lineTo(cx,cy+ib-14); c.stroke();
    label(c,"駅伝部",cx,cy,{s:26,a:"center",c:"rgba(255,255,255,.28)"});
    // finish line
    const p0=pos(0,0), p1=pos(0,lanes-1); c.strokeStyle="#fff"; c.lineWidth=4; c.beginPath(); c.moveTo(p0.x,p0.y-LW/2); c.lineTo(p1.x,p1.y+LW/2); c.stroke();
    c.fillStyle="#fff"; c.font=`700 11px ${FONT}`; c.textAlign="center"; c.fillText("FINISH",p0.x,p1.y+LW/2+13);
  }
  function runnerTop(c,x,y,ang,ph,col,sz){
    c.save(); c.translate(x,y); c.rotate(ang);
    c.fillStyle="rgba(0,0,0,.25)"; c.beginPath(); c.ellipse(1,2,sz*1.0,sz*0.62,0,0,TAU); c.fill();
    const sw=Math.sin(ph)*sz*0.8; c.strokeStyle="#f0c39b"; c.lineWidth=sz*0.34; c.lineCap="round";
    c.beginPath(); c.moveTo(sw*0.6,-sz*0.8); c.lineTo(sw,-sz*0.8); c.moveTo(-sw*0.6,sz*0.8); c.lineTo(-sw,sz*0.8); c.stroke();
    c.fillStyle="#fff"; c.beginPath(); c.ellipse(sw*0.2,-sz*0.35,sz*0.5,sz*0.2,0,0,TAU); c.ellipse(-sw*0.2,sz*0.35,sz*0.5,sz*0.2,0,0,TAU); c.fill();
    c.fillStyle=col.main; c.beginPath(); c.ellipse(0,0,sz*0.62,sz*1.05,0,0,TAU); c.fill();
    c.fillStyle="#2a1d17"; c.beginPath(); c.arc(sz*0.1,0,sz*0.5,0,TAU); c.fill();
    c.restore();
  }
  function update(dt){
    st.t+=dt; const tau=Math.min(st.t,D+0.3)*comp; st.tau=tau;
    rs.forEach(r=>{ r.f=clamp(tau/r.time,0,1); r.u=r.f*laps-(r.i%3)*0.012*0; r.ph+=dt*14*(r.f<1?1:0.2); });
    st.order=rs.slice().sort((a,b)=>(b.f-a.f)||(a.time-b.time)); st.order.forEach((r,k)=>r.live=k+1);
    if(tau>=tMax&&!st.done){st.done=true;st.doneT=0;} if(st.done) st.doneT+=dt;
    return st.done&&st.doneT>3.2;
  }
  function draw(c){
    drawTrack(c);
    const sorted=rs.slice().sort((a,b)=>a.f-b.f);
    sorted.forEach(r=>{ const lane=r.lane; const off=((r.i/8)|0)*0.0045; const u=r.f*laps - off*0; const p=pos(u+( (r.i%3) ? 0:0),lane);
      // stagger by index so the pack is spread a little at the start
      const p2=pos(u-(((r.i/8)|0)*0.0042),lane);
      runnerTop(c,p2.x,p2.y,p2.ang,r.ph,r.col,6.0); });
    // top-3 name tags
    st.order.slice(0,1).forEach((r,k)=>{ const lane=r.lane; const p=pos(r.f*laps-(((r.i/8)|0)*0.0042),lane); const dy=(p.y<cy)?-16:16; label(c,`${k+1} ${r.name}`,clamp(p.x,60,W-130),p.y+dy,{s:12,a:"center",stroke:"rgba(0,0,0,.7)",sw:3}); });
    // HUD
    c.fillStyle="rgba(10,30,70,.82)"; rrect(c,8,8,W-16,46,12); c.fill();
    label(c,spec.title,22,24,{s:17}); label(c,spec.sub,22,43,{s:12,c:"#bcd7ff",w:500});
    const lapNow=st.order[0].f>=1?Math.ceil(laps):Math.min(Math.ceil(laps),Math.floor(st.order[0].f*laps)+1); label(c,`トップ ${lapNow}/${Math.ceil(laps)}周`,W-22,24,{s:15,a:"right",c:"#ffe27a"});
    label(c,fmtTrack(Math.min(st.tau,tMax)*100),W-22,43,{s:13,a:"right"});
    // board
    c.fillStyle="rgba(10,30,70,.72)"; rrect(c,W-176,62,168,128,10); c.fill();
    st.order.slice(0,6).forEach((r,k)=>{const yv=80+k*19; label(c,`${k+1}`,W-166,yv,{s:12,c:"#ffe27a"}); label(c,r.name,W-148,yv,{s:12,w:500}); if(r.f>=1) label(c,fmtTrack(r.time*100),W-14,yv,{s:11,a:"right",c:"#ffe27a",w:500});});
    label(c,"タップでスキップ",W-14,H-14,{s:11,c:"#cfe3ff",a:"right",w:500,stroke:"rgba(0,0,0,.5)",sw:3});
    if(st.done){const k=clamp(st.doneT/0.5,0,1); c.save(); c.globalAlpha=k; c.fillStyle="rgba(10,25,60,.85)"; rrect(c,120,170,W-240,120,16); c.fill(); c.strokeStyle="#ffe27a"; c.lineWidth=3; c.stroke();
      label(c,"レース終了！",W/2,200,{s:24,a:"center"}); const w=st.order[0]; label(c,`優勝 ${w.name}  ${fmtTrack(w.time*100)}`,W/2,240,{s:19,a:"center",c:"#ffe27a"});
      label(c,"結果は次の画面で確認",W/2,270,{s:13,a:"center",c:"#cfe3ff",w:500}); c.restore();}
  }
  return {update,draw,spec};
}

/* ================================================================== BACKDROP THEMES */
const THEMES={
  title:{sky:["#ffd9a8","#ffe9c8","#fff6e6"],ground:"#9fd18e",paper:0.52,deco:"sunrise"},
  setup:{sky:["#d7ecff","#eaf6ff","#fbfdff"],ground:"#b5dca2",paper:0.78,deco:"hills"},
  home:{sky:["#cfe8ff","#e6f4ff","#f6fbff"],ground:"#a9d89a",paper:0.82,deco:"track"},
  scout:{sky:["#ffe3ec","#fff0f4","#fffafb"],ground:"#cbe6b0",paper:0.84,deco:"sakura"},
  meet:{sky:["#d5efe0","#e8f7ee","#f7fcf9"],ground:"#9ccf9f",paper:0.82,deco:"stadium"},
  ekiden:{sky:["#cfe7ff","#e3f2ff","#f7fbff"],ground:"#a7d596",paper:0.82,deco:"road"},
  data:{sky:["#efe6d4","#f6efe0","#fbf8f0"],ground:"#d9cba7",paper:0.88,deco:"paper"}
};
function themeFor(f){
  if(f<=26) return "title";
  if(f<45) return "setup";
  if(f<=47) return "home";
  if(f>=50&&f<75) return "scout";
  if(f>=95&&f<=111) return "meet";
  if(f>=115&&f<=160) return "meet";
  if(f>=164&&f<=196) return "ekiden";
  if(f>=205) return "data";
  return "home";
}
function paintBackdrop(cv,theme,t,sr){
  const c=cv.getContext("2d"); const w=cv.width,h=cv.height; const th=THEMES[theme];
  c.clearRect(0,0,w,h);
  const g=c.createLinearGradient(0,0,0,h); g.addColorStop(0,th.sky[0]); g.addColorStop(.6,th.sky[1]); g.addColorStop(1,th.sky[2]); c.fillStyle=g; c.fillRect(0,0,w,h);
  const s=Math.max(w,h)/900; const R=rng(hash(theme));
  c.save(); c.scale(s,s); const vw=w/s, vh=h/s;
  const hills=(base,amp,col,ph)=>{c.fillStyle=col;c.beginPath();c.moveTo(0,vh);for(let x=0;x<=vw;x+=10){c.lineTo(x,vh-base-amp*Math.sin(x/vw*5+ph)-amp*.5*Math.sin(x/vw*11+ph*2));}c.lineTo(vw,vh);c.fill();};
  if(th.deco==="sunrise"){
    const sg=c.createRadialGradient(vw*.5,vh*.62,10,vw*.5,vh*.62,vh*.8); sg.addColorStop(0,"rgba(255,244,190,1)"); sg.addColorStop(.18,"rgba(255,205,130,.85)"); sg.addColorStop(1,"rgba(255,170,120,0)"); c.fillStyle=sg; c.fillRect(0,0,vw,vh);
    c.fillStyle="#fff5c8"; c.beginPath(); c.arc(vw*.5,vh*.62,vh*.12,0,TAU); c.fill();
    for(let i=0;i<5;i++){c.strokeStyle=`rgba(255,255,255,${.12})`; c.lineWidth=14; c.beginPath(); c.moveTo(vw*.5,vh*.62); c.lineTo(vw*.5+Math.cos(-0.2-i*0.55)*vw,vh*.62+Math.sin(-0.2-i*0.55)*vw); c.stroke();}
    hills(vh*.26,16,"#f0b98c",0.5); hills(vh*.18,14,"#8fbf7c",1.8); hills(vh*.10,10,"#6aa664",2.7);
    // road + runners silhouettes (title)
    c.fillStyle="#6b6a73"; c.beginPath(); c.moveTo(0,vh); c.lineTo(vw*.38,vh*.84); c.lineTo(vw*.62,vh*.84); c.lineTo(vw,vh); c.fill();
    c.strokeStyle="rgba(255,255,255,.7)"; c.setLineDash([16,18]); c.lineWidth=4; c.beginPath(); c.moveTo(vw*.5,vh); c.lineTo(vw*.5,vh*.84); c.stroke(); c.setLineDash([]);
    const rc=[{main:"#e4262c",dark:"#a1161c"},{main:"#2457c5",dark:"#173a85"},{main:"#1f9d55",dark:"#146a39"},{main:"#f39c12",dark:"#b5730b"}];
    const rx=[.045,.115,.885,.955]; for(let i=0;i<4;i++){ drawRunner(c,vw*rx[i],vh*(.80+(i%2)*.05),vh*.15,(t||0)*10+i*1.3,rc[i],{lean:.12}); }
    // birds / clouds
    for(let i=0;i<6;i++){c.fillStyle="rgba(255,255,255,.75)"; const x=R()*vw,y=vh*(.08+R()*.3),r=18+R()*22; c.beginPath(); c.arc(x,y,r,0,TAU); c.arc(x+r,y+4,r*.8,0,TAU); c.arc(x-r,y+6,r*.7,0,TAU); c.fill();}
  } else if(th.deco==="sakura"){
    hills(vh*.12,12,"#d7ecc2",.9);
    for(let i=0;i<70;i++){const x=R()*vw,y=R()*vh,r=3+R()*5; c.fillStyle=`rgba(255,${170+R()*50|0},${190+R()*40|0},${.35+R()*.4})`; c.beginPath(); c.ellipse(x,y,r,r*.6,R()*3,0,TAU); c.fill();}
  } else if(th.deco==="track"||th.deco==="stadium"){
    hills(vh*.10,10,th.ground,1.2);
    // lane lines bottom
    const tr=th.deco==="stadium"?"#e2b79f":"#e8c4a8"; c.fillStyle=tr; c.fillRect(0,vh*.90,vw,vh*.10); c.strokeStyle="rgba(255,255,255,.8)"; c.lineWidth=2; for(let i=1;i<4;i++){c.beginPath(); c.moveTo(0,vh*.90+i*vh*.025); c.lineTo(vw,vh*.90+i*vh*.025); c.stroke();}
    // faint stadium lights
    if(th.deco==="stadium"){for(let i=0;i<3;i++){const x=vw*(.12+i*.38); c.fillStyle="rgba(120,130,150,.35)"; c.fillRect(x-3,vh*.45,6,vh*.45); c.fillStyle="rgba(255,250,220,.7)"; c.fillRect(x-22,vh*.40,44,14);}}
    for(let i=0;i<5;i++){c.fillStyle="rgba(255,255,255,.55)"; const x=R()*vw,y=vh*(.08+R()*.25),r=16+R()*18; c.beginPath(); c.arc(x,y,r,0,TAU); c.arc(x+r,y+4,r*.8,0,TAU); c.fill();}
  } else if(th.deco==="road"){
    hills(vh*.16,18,"#c0d9ec",.4); hills(vh*.10,14,"#a4cf92",1.6); c.fillStyle="#9a9aa4"; c.fillRect(0,vh*.92,vw,vh*.08);
    for(let i=0;i<40;i++){ const x=i*vw/40+ (R()-.5)*14; c.fillStyle="rgba(255,200,215,.8)"; c.beginPath(); c.arc(x,vh*.86+R()*10,14+R()*10,0,TAU); c.fill(); }
  } else if(th.deco==="hills"){
    hills(vh*.18,14,"#cfe6c4",.2); hills(vh*.10,10,"#b4d7a2",1.5);
    for(let i=0;i<5;i++){c.fillStyle="rgba(255,255,255,.7)"; const x=R()*vw,y=vh*(.08+R()*.25),r=16+R()*18; c.beginPath(); c.arc(x,y,r,0,TAU); c.arc(x+r,y+4,r*.8,0,TAU); c.fill();}
  } else if(th.deco==="paper"){
    for(let i=0;i<400;i++){c.fillStyle=`rgba(120,90,40,${.02+R()*.03})`; c.fillRect(R()*vw,R()*vh,1+R()*2,1+R()*2);} 
    c.strokeStyle="rgba(150,120,70,.10)"; c.lineWidth=1; for(let y=40;y<vh;y+=44){c.beginPath(); c.moveTo(0,y); c.lineTo(vw,y); c.stroke();}
  }
  c.restore();
  if(theme==="title"&&sr){ // ribbon behind the game title (stage-relative)
    const bs=cv.width/innerWidth; const x=sr.x*bs,y=sr.y*bs,w2=sr.w*bs,h2=sr.h*bs;
    const by=y+h2*0.115,bh=h2*0.20,bx=x+w2*0.16,bw=w2*0.68;
    c.save(); c.shadowColor="rgba(120,60,20,.35)"; c.shadowBlur=14*bs; c.shadowOffsetY=4*bs;
    const rg=c.createLinearGradient(0,by,0,by+bh); rg.addColorStop(0,"#fffdf6"); rg.addColorStop(1,"#ffe9b8"); c.fillStyle=rg; rrect(c,bx,by,bw,bh,bh*.18); c.fill(); c.restore();
    c.fillStyle="#d92b30"; c.fillRect(bx,by+bh*.07,bw,bh*.07); c.fillRect(bx,by+bh*.86,bw,bh*.07);
    c.strokeStyle="#d92b30"; c.lineWidth=2*bs; rrect(c,bx,by,bw,bh,bh*.18); c.stroke();
    // sash tails
    c.fillStyle="#d92b30"; [[bx-bh*.12,1],[bx+bw+bh*.12,-1]].forEach(([px,d])=>{c.beginPath(); c.moveTo(px,by+bh*.5-bh*.18); c.lineTo(px+d*bh*.35,by+bh*.5-bh*.18); c.lineTo(px+d*bh*.22,by+bh*.5); c.lineTo(px+d*bh*.35,by+bh*.5+bh*.18); c.lineTo(px,by+bh*.5+bh*.18); c.closePath(); c.fill();});
  }
}

/* ================================================================== CONTROLLER */
const FX={enabled:true,active:null,lastKey:"",theme:"title"};
FX.init=function(opts){
  FX.bg=opts.bg; FX.cv=opts.fx; FX.stage=opts.stage; FX.root=opts.root;
  FX.ctx=FX.cv.getContext("2d");
  FX.cv.addEventListener("pointerdown",e=>{ if(FX.active){ e.preventDefault(); FX.stop(); } });
  FX.resize(); addEventListener("resize",FX.resize); addEventListener("orientationchange",()=>setTimeout(FX.resize,200));
  FX.setTheme("title");
  let last=performance.now();
  (function loop(now){ const dt=Math.min(0.05,(now-last)/1000); last=now; FX.tick(dt); requestAnimationFrame(loop); })(last);
};
FX.resize=function(){
  const dpr=Math.min(2,window.devicePixelRatio||1);
  const bw=innerWidth, bh=innerHeight; FX.bg.width=Math.round(bw*Math.min(dpr,1.5)); FX.bg.height=Math.round(bh*Math.min(dpr,1.5)); FX.bg.style.width=bw+"px"; FX.bg.style.height=bh+"px";
  const r=FX.stage.getBoundingClientRect(); FX.cv.width=Math.round(r.width*dpr); FX.cv.height=Math.round(r.height*dpr);
  FX.scale=FX.cv.width/W; FX.paint();
};
FX.paint=function(){ const r=FX.stage.getBoundingClientRect(); paintBackdrop(FX.bg,FX.theme,0,{x:r.left,y:r.top,w:r.width,h:r.height}); };
FX.setTheme=function(name){
  if(name===FX.theme&&FX.bgPainted) return; FX.theme=name; FX.bgPainted=true; FX.paint();
  const th=THEMES[name]; FX.root.style.setProperty("--paper",th.paper); document.body.dataset.theme=name;
};
FX.stop=function(){ FX.active=null; FX.cv.style.pointerEvents="none"; FX.cv.style.opacity=0; FX.ctx.clearRect(0,0,FX.cv.width,FX.cv.height); if(FX.onEnd) FX.onEnd(); };
FX.start=function(race){ FX.active=race; FX.cv.style.pointerEvents="auto"; FX.cv.style.opacity=1; };
FX.tick=function(dt){
  if(!FX.active) return; const c=FX.ctx; c.setTransform(FX.scale,0,0,FX.scale,0,0);
  const fin=FX.active.update(dt); FX.active.draw(c); if(fin) FX.stop();
};
FX.toggle=function(){ FX.enabled=!FX.enabled; if(!FX.enabled&&FX.active) FX.stop(); return FX.enabled; };

/* ---- data -> race specs */
function specEkiden(o){
  const runners=o.teams.map((t,i)=>({name:String(t.n).replace(/大学?$/,"大"),start:t.cum-t.leg,dur:Math.max(1,t.leg),player:(i+1)===o.player,lrank:t.lrank,rank:t.rank,cum:t.cum}));
  const pi=o.player-1; const me=o.teams[pi];
  runners[pi].name=String(o.school||runners[pi].name).replace(/大学?$/,"")+"大";
  return makeRoadRace({title:`${o.title}　${o.leg}区`,sub:`${o.legs}区間中 第${o.leg}区　${o.dist.toFixed?o.dist.toFixed(1):o.dist}km`,dist:o.dist*1000,runners,focus:pi,D:11,
    finalNote:(fo)=>[{t:`${o.leg}区　区間${me.lrank}位`,s:26,c:"#ffe27a"},{t:`総合 ${me.rank}位`,s:30},{t:`タイム ${fmtTime(me.cum)}`,s:16,c:"#cfe3ff"}]});
}
function specMeet(o){
  const ev=+o.ev; const distM={101:1500,102:5000,103:10000,104:21097.5}[ev]||1500;
  const unit=(ev===104)?1:0.01; // 104 = seconds, others = 1/100 s
  const rr=o.runners.filter(r=>r.t<500000).map(r=>({name:String(r.a),time:r.t*unit,id:r.i,player:false}));
  if(!rr.length) return null;
  if(ev===104){
    // road race on side-view; focus: fastest
    const ordered=rr.slice().sort((a,b)=>a.time-b.time); const idx=rr.indexOf(ordered[0]);
    const runners=rr.map(r=>({name:r.name,start:0,dur:r.time,player:false}));
    return makeRoadRace({title:"記録会　ハーフマラソン",sub:`21.1km　出場${rr.length}名`,dist:distM,runners,focus:idx,D:12,pxPerM:1.6,goalText:"ゴール",goalShort:"ゴール",rankLabel:"順位",
      finalNote:()=>[{t:"レース終了！",s:26,c:"#ffe27a"},{t:`優勝 ${ordered[0].name}`,s:24},{t:fmtTime(ordered[0].time),s:20,c:"#cfe3ff"}]});
  }
  return makeTrackRace({title:`記録会　${o.takiai?String(o.takiai).replace(/[　\s]+/g," ").replace(/^記録会 */,""):distM+"m"}`,sub:`${rr.length}名出場　${distM}m`,distM,runners:rr,D:11});
}
const done={};
window.ekidenHook=function(o){
  try{
    if(!o) return;
    if(typeof o.f==="number") FX.setTheme(themeFor(o.f));
    if(window.__ekidenDebug) console.log("HOOK",JSON.stringify(o).slice(0,200));
    if(!FX.enabled) return;
    let key=null,spec=null;
    if(o.kind==="ekiden"){ key="e|"+o.title+"|"+o.leg+"|"+o.teams.map(t=>t.cum).join(","); if(done[key]) return; spec=specEkiden(o); }
    else if(o.kind==="meet"){ key="m|"+o.ev+"|"+o.runners.map(r=>r.t).join(","); if(done[key]) return; spec=specMeet(o); }
    if(spec){ done[key]=1; FX.start(spec); }
  }catch(e){ console.error("fx",e); }
};
window.EkidenFX=FX; FX.specEkiden=specEkiden; FX.specMeet=specMeet; FX.drawRunner=drawRunner; FX.paintBackdrop=paintBackdrop; FX.THEMES=THEMES; FX.makeRoadRace=makeRoadRace; FX.makeTrackRace=makeTrackRace;
})();
