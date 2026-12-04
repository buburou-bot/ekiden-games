/* 駅伝ライフ – UI layer */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const SAVE_KEY="ekidenLife.save.v1";
let S=null, menuSel=null, instr=0, busy=false, autoMode=false;
const R=window.RaceFX;

/* ---------------------------------------------------------------- screens & helpers */
function show(id){ document.querySelectorAll(".scr").forEach(s=>s.classList.toggle("on",s.id===id)); window.scrollTo(0,0); paintBg(id); }
function toast(msg,ms){ const t=$("toast"); t.innerHTML=msg; t.style.display="block"; clearTimeout(t._h); t._h=setTimeout(()=>t.style.display="none",ms||2200); }
function save(){ if(S) try{ localStorage.setItem(SAVE_KEY,JSON.stringify(S)); }catch(e){} }
function load(){ try{ const j=localStorage.getItem(SAVE_KEY); if(!j) return null; const s=JSON.parse(j); if(s) CR.ensureGrowth(s); return s; }catch(e){ return null; } }
document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>show(b.dataset.go));
const esc=s=>String(s).replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"})[c]);

/* ---------------------------------------------------------------- background art */
function paintBg(id){
  const cv=$("bg"), dpr=Math.min(1.5,devicePixelRatio||1); cv.width=innerWidth*dpr; cv.height=innerHeight*dpr; cv.style.width=innerWidth+"px"; cv.style.height=innerHeight+"px";
  const c=cv.getContext("2d"); c.scale(dpr,dpr); const w=innerWidth,h=innerHeight;
  const st=S?CR.stageOf(S.y):0; const pal=[["#14468f","#2f7fd0","#9fd0ff"],["#0f3d6e","#1f6fa8","#8ad0e0"],["#3b1d6e","#6a3fb0","#d0b5ff"],["#5a2a0a","#b8601e","#ffd08a"]][st];
  const g=c.createLinearGradient(0,0,0,h); g.addColorStop(0,pal[0]); g.addColorStop(.6,pal[1]); g.addColorStop(1,pal[2]); c.fillStyle=g; c.fillRect(0,0,w,h);
  c.globalAlpha=.13; c.strokeStyle="#fff"; c.lineWidth=2; for(let i=0;i<8;i++){ c.beginPath(); c.ellipse(w/2,h*1.05,w*0.5+i*36,h*0.32+i*26,0,Math.PI,2*Math.PI); c.stroke(); } c.globalAlpha=1;
  c.fillStyle="rgba(255,255,255,.08)"; for(let i=0;i<30;i++){ const x=(i*97)%w, y=(i*53)%(h*0.5); c.fillRect(x,y,2,2); }
}
addEventListener("resize",()=>paintBg());

/* ---------------------------------------------------------------- title animation */
let titleRace=null;
function titleLoop(){
  const cv=$("titleCv"); if(!cv) return; const c=cv.getContext("2d");
  const names=["ヒナタ","アオキ","ミズノ","カトウ","サトウ","イシダ"];
  function mk(){ return R.makeRoadRace({title:"駅伝ライフ",sub:"中学 → 高校 → 大学 → 実業団",dist:3000,runners:names.map((n,i)=>({name:n,start:i*1.2,dur:520+i*6+(i?0:-8),player:i===0})),focus:0,D:14,goalText:"FINISH",goalShort:"ゴール",rankLabel:"順位",finalNote:()=>[{t:"さあ、キャリアの始まりだ",s:22}]}); }
  titleRace=mk(); let last=performance.now();
  (function loop(now){ if(!$("s-title").classList.contains("on")){ requestAnimationFrame(loop); return; }
    const dt=Math.min(0.05,(now-last)/1000); last=now; c.setTransform(1,0,0,1,0,0); if(titleRace.update(dt)) titleRace=mk(); titleRace.draw(c); requestAnimationFrame(loop); })(last);
}

/* ---------------------------------------------------------------- new game */
let draft=null, jhTier="B";
function rollDraft(){ draft=CR.newGame({name:$("inName").value||"ヒナタ",pref:$("inPref").value,jhTier}); renderDraft(); }
function stars(t){ const n=Math.max(1,Math.min(5,Math.round(t*5+0.2))); return "★".repeat(n)+"☆".repeat(5-n); }
function renderDraft(){
  $("talentBox").innerHTML=`タイプ <b>${draft.type}</b><br>性格 <b>${CR.PERSONALITY[draft.pers]}</b> <span class="muted">— ${CR.PERS_DESC[draft.pers]}</span>`;
}
function initNew(){
  $("inPref").innerHTML=CR.PREFS.map(p=>`<option ${p==="静岡"?"selected":""}>${p}</option>`).join("");
  $("segJH").querySelectorAll("button").forEach(b=>b.onclick=()=>{ $("segJH").querySelectorAll("button").forEach(x=>x.classList.remove("on")); b.classList.add("on"); jhTier=b.dataset.t; });
  $("bReroll").onclick=rollDraft;
  $("bStart").onclick=()=>{ const keep=draft; S=CR.newGame({name:$("inName").value.trim()||"ヒナタ",pref:$("inPref").value,talent:keep.talent,type:keep.type,pers:keep.pers,jhTier});
    save(); renderHome(); show("s-home"); toast(`${S.team.name} 陸上部に入部！<br>まずは「おまかせ」か練習を選んで1週間すすめよう`,3200); };
}

/* ---------------------------------------------------------------- portrait */
function drawPortrait(){
  const cv=$("portrait"), c=cv.getContext("2d"); c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,cv.width,cv.height);
  const st=CR.stageOf(S.y); const col=[{main:"#e4262c",dark:"#a1161c"},{main:"#1f5fc4",dark:"#123a7a"},{main:"#6a3fb0",dark:"#3b1d6e"},{main:"#e07a10",dark:"#9a4d00"}][st];
  const g=c.createLinearGradient(0,0,0,192); g.addColorStop(0,"#bfe0ff"); g.addColorStop(1,"#f4faff"); c.fillStyle=g; c.fillRect(0,0,168,192);
  c.fillStyle="#9bd08a"; c.fillRect(0,150,168,42); c.fillStyle="#c9563c"; c.fillRect(0,158,168,18);
  const h=[118,130,138,140][st]; const t=performance.now()/1000;
  R.drawRunner(c,80,172,h,t*9,col,{tasuki:st!==3||true,sash:"#fff3b0",band:S.h18>119?"#ff8080":"#ffd400"});
  if(S.h18>119){ c.fillStyle="rgba(255,255,255,.85)"; c.fillRect(6,6,62,22); c.fillStyle="#c00"; c.font="700 14px EkidenJP"; c.fillText("故障中",12,23); }
}
setInterval(()=>{ if(S&&$("s-home").classList.contains("on")) drawPortrait(); },70);

/* ---------------------------------------------------------------- home */
const MENU_DESC={1:"スピード（軽）",2:"スピード（中）",3:"スピード（高）",4:"スピード（最高）",5:"スタミナ（軽）",6:"スタミナ（中）",7:"スタミナ（高）",8:"スタミナ（最高）",9:"精神（軽）",10:"精神（中）",11:"精神（高）",12:"精神（最高）"};
function renderHome(){
  const st=CR.stageOf(S.y);
  $("hGrade").textContent=CR.gradeLabel(S); $("hWeek").textContent=`${CR.weekLabel(S.wy)}・${Math.floor(CR.age(S))}歳`;
  $("hStage").textContent=CR.STAGES[st].name; $("hTeam").textContent=S.team.name;
  $("hName").textContent=S.name; $("hMeta").textContent=`${S.pref}出身・${S.type}・性格：${CR.PERSONALITY[S.pers]}`;
  const cond=CR.condLabel(S); const cc={絶好調:"gold",好調:"ok",普通:"",不調:"red",絶不調:"red"}[cond];
  const bod=CR.bodyState(S);
  $("hState").innerHTML=`<span class="tag ${cc}">調子：${cond}</span><span class="tag ${S.fat>60?"red":S.fat>35?"gold":"ok"}">疲労 ${Math.round(S.fat)}</span><span class="tag ${bod.tag}">体：${bod.label}</span>`;
  const gr=CR.gradesOf(S);
  $("hStats").style.display="";
  $("hStats").innerHTML=CR.KEYS.map(k=>`<div class="gcell"><span class="glab">${CR.STAT_LABELS[k]}</span><span class="gmark ${gr[k]}">${gr[k]}</span></div>`).join("");
  $("hPred").innerHTML="";
  renderMenu();
  // events
  const nx=CR.evDefs(st).slice().sort((a,b)=>a.wy-b.wy).filter(e=>e.wy>=S.wy).slice(0,5);
  $("hEvents").innerHTML=nx.map(e=>{ const ok=eligibleUI(e); const wk=e.wy===S.wy?`<span class="tag red">今週末</span>`:`<span class="muted">${CR.weekLabel(e.wy)}</span>`;
    return `<li><div><b>${esc(e.name)}</b>${e.big?' <span class="tag gold">全国</span>':""}<div class="muted">${e.note?esc(e.note):""}</div></div><div style="text-align:right;min-width:92px">${wk}<div>${ok?'<span class="tag ok">出場可</span>':'<span class="tag">未定/資格なし</span>'}</div></div></li>`; }).join("")||"<li>今年度の大会は終了</li>";
  renderTab(curTab);
}
function eligibleUI(e){ return CR.eventsThisWeek(Object.assign({},S,{wy:e.wy})).some(x=>x.id===e.id); }
function renderMenu(){
  const inj=S.h18>119; const m=$("menu"); let h="";
  for(let i=1;i<=12;i++){ const cls=i<=4?"spd":i<=8?"sta":"men"; h+=`<button class="${cls} ${menuSel===i?"sel":""}" data-m="${i}" ${inj?"disabled":""}>${CR.ORIG.menurot[i]}</button>`; }
  h+=`<button class="wide ${menuSel==="adjust"?"sel":""}" data-m="adjust" ${inj?"disabled":""}>調整（軽め）</button><button class="wide ${menuSel==="rest"||inj?"sel":""}" data-m="rest">${inj?"リハビリ":"休養"}</button>`;
  m.innerHTML=h; m.querySelectorAll("button").forEach(b=>b.onclick=()=>{ const v=b.dataset.m; menuSel=isNaN(+v)?v:+v; autoMode=false; renderMenu(); });
  const hint=$("menuHint");
  if(inj) hint.textContent=`故障中：リハビリに専念（残り${S.injD}日）`;
  else if(menuSel==null) hint.textContent="メニューを選んでください。迷ったら「おまかせ」。";
  else if(menuSel==="adjust") hint.textContent="調整：疲労を毎日10ずつ抜く。大会の週・前の週におすすめ。";
  else if(menuSel==="rest") hint.textContent="休養：7日間しっかり休む（疲労が大きく回復）。";
  else { const lvl=(menuSel-1)%4;
    hint.textContent=`${MENU_DESC[menuSel]}：${["軽め。疲れは少なめ。","ふつうの負荷。","強め。疲労がたまりやすい。","追い込み。疲労が大きい。"][lvl]}`; }
  const evs=CR.eventsThisWeek(S); $("bWeek").textContent=evs.length?`練習して大会へ（${evs[0].name.slice(0,8)}…）`:"1週間すすめる";
}
let curTab="pb";
document.querySelectorAll(".tabs button").forEach(b=>b.onclick=()=>{ document.querySelectorAll(".tabs button").forEach(x=>x.classList.toggle("on",x===b)); curTab=b.dataset.tab; renderTab(curTab); });
function renderTab(t){
  const el=$("tabBody");
  if(t==="pb"){ const ks=["1500","3000","5000","10000","half","full"].filter(k=>S.pb[k]); el.innerHTML=ks.length?`<table class="res">${ks.map(k=>`<tr><td>${CR.EVNAME[k]}</td><td class="t"><b>${CR.fmt(S.pb[k].t,k)}</b></td><td class="muted">${esc(S.pb[k].when)}</td></tr>`).join("")}</table>`:"まだ記録がありません。"; }
  else if(t==="ti"){ el.innerHTML=S.titles.length?S.titles.map(x=>`🏅 ${esc(x)}`).join("<br>"):"まだ実績はありません。全中・インターハイを目指そう！"; }
  else el.innerHTML=S.log.slice(0,80).map(esc).join("<br>");
}
$("bAuto").onclick=()=>{ menuSel=CR.autoMenu(S); if(menuSel==="rehab") menuSel="rest"; autoMode=true; renderMenu(); $("menuHint").textContent+="（おまかせ：毎週コーチが自動で選びます）"; };
$("bWeek").onclick=()=>advance(1);
$("bMonth").onclick=()=>advance(4);
$("bSave").onclick=()=>{ save(); toast("セーブしました"); };
$("bTitle").onclick=()=>{ save(); $("bCont").disabled=!load(); show("s-title"); };

/* ---------------------------------------------------------------- week flow */
async function advance(n){
  if(busy) return; if(menuSel==null&&S.h18<=119){ toast("練習メニューを選んでください（または「おまかせ」）"); return; }
  busy=true;
  try{
    for(let i=0;i<n;i++){
      const evs=CR.eventsThisWeek(S); let m=S.h18>119?"rehab":autoMode?CR.autoMenu(S):menuSel; if(m==="rehab"&&S.h18<=119) m="rest";
      const before={spd:S.stat.spd,sta:S.stat.sta,men:S.stat.men};
      const w=CR.doWeek(S,m);
      if(w.body&&w.body.warned){ toast("監督：足の様子がよくない。ケガをしそうだ。無理は禁物だ。",3600); }
      else if(n===1||evs.length) { toast(`${CR.weekLabel(S.wy)}：練習をこなした。調子 ${CR.condLabel(S)}／疲労 ${Math.round(S.fat)}`); }
      for(const e of w.events){ await playEvent(e); }
      const stop=await finishWeek(); if(stop) break;
      if(S.h18>119 && i<n-1 && !evs.length){ /* keep going through rehab */ }
      if(CR.eventsThisWeek(S).length) break; // stop before a meet so the player can taper
    }
  } finally { busy=false; }
  if(!S.over){ renderHome(); show("s-home"); }
}
function waitClick(btn){ return new Promise(res=>{ btn.onclick=()=>res(); }); }
function bindInstr(def){
  instr=def==null?0:def;
  $("segInstr").querySelectorAll("button").forEach(b=>{
    b.classList.toggle("on", +b.dataset.i===instr);
    b.onclick=()=>{ instr=+b.dataset.i; $("segInstr").querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b)); };
  });
}
function eventStateLine(){
  const bod=CR.bodyState(S);
  return `<div class="grades-line">${esc(CR.gradesLine(S))}</div><div style="margin-top:6px"><span class="tag ${{絶好調:"gold",好調:"ok",普通:"",不調:"red",絶不調:"red"}[CR.condLabel(S)]}">調子：${CR.condLabel(S)}</span><span class="tag ${S.fat>60?"red":S.fat>35?"gold":"ok"}">疲労 ${Math.round(S.fat)}</span><span class="tag ${bod.tag}">体：${bod.label}</span></div>`;
}
function dayLabel(e,slot){
  if(!slot||!slot.ev) return "";
  const evn=CR.EVNAME[slot.ev]||"";
  let rd=slot.title||"";
  if(/^決勝（/.test(rd)) rd="決勝";
  if(slot.dayCount>1) return `${CR.meetShort(e)} ${slot.day}日目：${evn} ${rd}`.trim();
  return "";
}
function fillEventScreen(e,slot,out,forceAssign,night){
  $("toast").style.display="none";
  $("eLevel").textContent=`${e.level||""}${e.big?"・全国大会":""}`;
  const evn=slot&&slot.ev? (CR.EVNAME[slot.ev]||""):"";
  const dl=dayLabel(e,slot);
  $("eName").textContent=dl||e.name;
  let info="";
  if(e.races) info=e.races.map(r=>`<span class="tag ${okRace(r)?"ok":""}">${CR.EVNAME[r.ev]}${okRace(r)?" 出場":" 資格なし"}</span>`).join("");
  else if(e.team){ const C=CR.COURSES[e.team]; info=`<b>${esc(C.title)}</b><br><span class="muted">チーム：${esc(S.team.name)}</span>`; }
  else if(e.leg) info=`<b>${esc(S.pref)}代表</b>に選ばれた！ ${esc(e.leg.legName)}`;
  if(dl) info+=`<div class="muted" style="margin-top:4px">${esc(e.name)}</div>`;
  if(e.note && !(slot&&(slot.isHeat||slot.isFinal))) info+=`<div class="muted" style="margin-top:4px">${esc(e.note)}</div>`;
  if(night) info+=`<div class="msg good" style="margin-top:8px">${esc(night.msg)}</div>`;
  if(slot&&slot.type==="track"){
    if(slot.isHeat) info+=`<div class="msg" style="margin-top:8px">${evn} 予選 — 上位${slot.cut}名が決勝へ。指示は今回の予選だけに効きます。</div>`;
    else if(slot.isFinal) info+=`<div class="msg good" style="margin-top:8px">${evn} 決勝 — 予選の疲労は残ったままです。指示を選び直してください。</div>`;
    else if(slot.title) info+=`<div class="msg" style="margin-top:8px">${evn} ${esc(slot.title)}</div>`;
    const sameDayPrev=out&&out.results.length && !night;
    if(sameDayPrev) info+=`<div class="muted" style="margin-top:4px">先のレースの疲労・調子は持ち越されています。</div>`;
  }
  info+=eventStateLine();
  if(forceAssign&&forceAssign.msg && !(out&&out.results.length)) info+=`<div class="msg good" style="margin-top:8px">${esc(forceAssign.msg)}</div>`;
  $("eInfo").innerHTML=info;
  $("persHint").textContent=`性格「${CR.PERSONALITY[S.pers]}」：${CR.PERS_DESC[S.pers]}`+(slot&&slot.isHeat?"　予選で飛ばすと決勝に疲れが残り、抑えると通過を逃すことがあります。":"");
  bindInstr(0);
  $("legBox").style.display="none";
  $("bGo").textContent=slot&&slot.isFinal?"決勝スタート！":slot&&slot.isHeat?"予選スタート！":"レーススタート！";
}
async function playEvent(e){
  const slots=CR.planRaces(S,e);
  let forceAssign=null;
  if(e.team && Array.isArray((CR.COURSES[e.team]||{}).legs)){
    forceAssign=CR.assignLeg(S,CR.COURSES[e.team],{});
  }
  const prePB=JSON.parse(JSON.stringify(S.pb));
  const out={event:e,results:[],msgs:[],nights:[]};
  if(!slots.length){ fillEventScreen(e,null,out,forceAssign); show("s-event"); if(window.__autoplay) await sleep(window.__autoDelay??400); else await waitClick($("bGo")); return; }
  for(let i=0;i<slots.length;i++){
    const slot=slots[i];
    if(slot.isFinal){
      const heat=out.results.filter(x=>x.ev===slot.ev && /予選/.test(x.title||"")).pop();
      if(!heat || heat.rank>heat.cut) continue;
    }
    const night=CR.maybeOvernight(S,slots,i,out);
    fillEventScreen(e,slot,out,forceAssign,night);
    show("s-event");
    if(window.__autoplay){ if(window.__instr!=null) instr=+window.__instr; await sleep(window.__autoDelay??400); }
    else await waitClick($("bGo"));
    const Rz=CR.runSlot(S,e,slot,instr,out,{forceAssign});
    if(!Rz) continue;
    let later=false, laterDay=null;
    for(let j=i+1;j<slots.length;j++){
      const s=slots[j];
      if(s.isFinal){
        const heat=out.results.filter(x=>x.ev===s.ev && /予選/.test(x.title||"")).pop();
        if(!(heat && heat.rank<=heat.cut)) continue;
      }
      later=true; laterDay=s.day; break;
    }
    const nextLab=later?(slot.dayCount>1 && laterDay>slot.day?`${laterDay}日目へ`:"つぎのレースの指示へ"):"つぎへ";
    await animate(Rz,prePB);
    await showResult(Rz,out, nextLab);
  }
  if(e.id==="pro_world"){ S.worldDone=true; S.flags.world=false; }
  S.history.push({y:S.y,wy:S.wy,grade:CR.gradeLabel(S),event:e.name,res:out.results.map(R=>({title:R.title,rank:R.rank,n:R.rows.length,t:R.t,ev:R.ev,team:R.teamRank}))});
  save();
}
function okRace(r){ return (!r.need||S.flags[r.need+":"+r.ev]) && (!r.needStd||(S.pb[r.ev]&&S.pb[r.ev].t<=r.std+25)); }
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function animate(Rz,prePB){
  return new Promise(res=>{
    if(window.__noAnim){ res(); return; }
    const cv=$("raceCv"); let race=null; const D=window.__fastRace?3:11;
    if(Rz.anim==="track"){
      let rows=Rz.rows; const me=rows.find(r=>r.player); let sel=rows.slice(0,11); if(!sel.includes(me)) sel.push(me);
      const nm=Rz.title.split(" 男子")[0]; const rd=Rz.title.split(" ").slice(-1)[0];
      race=R.makeTrackRace({title:(nm.length>16?nm.replace(/（.*?）/,"").slice(0,16):nm),sub:`男子${CR.EVNAME[Rz.ev]} ${rd}・${rows.length}名`,distM:+Rz.ev,runners:sel.map(r=>({name:r.player?S.name:r.name,time:r.t,player:!!r.player})),D});
    } else if(Rz.roadSpec||Rz.anim==="road"){
      let sp=Rz.roadSpec; if(!sp) sp={dist:(Rz.ev==="half"?21097:42195),runners:Rz.rows.map(r=>({name:r.player?S.name:r.name,start:0,dur:r.t,player:!!r.player}))};
      let rs=sp.runners.map((r,i)=>Object.assign({i},r)); const me=rs.find(r=>r.player);
      if(!me){ res(); return; }
      rs.sort((a,b)=>(a.start+a.dur)-(b.start+b.dur)); const mi=rs.indexOf(me);
      let pickR=rs.slice(0,3).concat(rs.slice(Math.max(0,mi-6),mi+7)); pickR=[...new Set(pickR)];
      pickR.sort((a,b)=>a.start-b.start);
      const focus=pickR.indexOf(me);
      const isEki=Rz.kind==="ekiden"; const lastLeg=isEki&&Rz.myLeg===Rz.legs.length-1;
      race=R.makeRoadRace({title:Rz.title.replace(/（.*$/,""),sub:isEki?`${Rz.myLeg+1}区 ${Rz.legs[Rz.myLeg]}km`:`${CR.EVNAME[Rz.ev]||"ロード"}`,dist:sp.dist,runners:pickR,focus,D:window.__fastRace?4:12,pxPerM:sp.dist>15000?0.9:sp.dist>6000?1.4:2.2,
        goalText:isEki&&!lastLeg?"中継所":"FINISH",goalShort:isEki&&!lastLeg?"中継所":"ゴール",rankLabel:isEki?"通過":"順位",
        finalNote:()=>[{t:isEki?`区間${Rz.legRank}位`:`${Rz.rank}位`,s:28,c:"#ffe27a"},{t:CR.fmt(Rz.t,"road"),s:22},{t:isEki?`チーム総合 ${Rz.teamRank}位`:Rz.feel,s:16,c:"#cfe3ff"}]});
    }
    if(!race){ res(); return; }
    const pbk=String(Rz.ev); const pb=(prePB||{})[pbk];
    $("raceInfo").innerHTML=`<div class="muted">${esc(Rz.title)}</div><div class="grid2" style="margin-top:6px"><div class="kv">指示<b>${CR.ORIG.sijimoji[instr]}</b></div><div class="kv">調子<b>${CR.condLabel(S)}</b></div><div class="kv">出場<b>${Rz.rows.length}${Rz.kind==="ekiden"?"チーム":"名"}</b></div><div class="kv">${Rz.kind==="ekiden"?"担当":"自己ベスト"}<b>${Rz.kind==="ekiden"?`${Rz.myLeg+1}区 ${Rz.legs[Rz.myLeg]}km`:(pb?CR.fmt(pb.t,pbk):"—")}</b></div></div>`;
    show("s-race"); R.play(cv,race,()=>res());
  });
}
function showResult(Rz,out,nextLabel){
  $("rTitle").textContent=Rz.title;
  const isEki=Rz.kind==="ekiden"||Rz.title.includes("予選会");
  $("rRank").textContent=Rz.rank!=null?(isEki&&Rz.kind==="ekiden"?`区間${Rz.rank}位`:`${Rz.rank}位`):`チーム${Rz.teamRank}位`;
  $("rTime").textContent=Rz.t!=null?CR.fmt(Rz.t,Rz.ev==="road"||Rz.ev==="half"||Rz.ev==="full"?"road":Rz.ev):"出場なし";
  $("rFeel").textContent=(Rz.feel||"")+(Rz.note?"・"+Rz.note:"");
  let msgs=[]; if(Rz.pbMsg) msgs.push(`<div class="msg good">${CR.EVNAME[Rz.ev]||""} ${Rz.pbMsg}</div>`);
  (Rz.teamMsgs||[]).forEach(m=>msgs.push(`<div class="msg">${esc(m)}</div>`));
  if(Rz===out.results[out.results.length-1]) out.msgs.filter(m=>!/自己ベスト|初記録/.test(m)).forEach(m=>msgs.push(`<div class="msg ${/🎉|決定|優勝|代表/.test(m)?"good":""}">${esc(m)}</div>`));
  $("rMsgs").innerHTML=msgs.join("");
  const rows=Rz.rows; const me=rows.find(r=>r.player); let sel=rows.slice(0,10); if(me&&!sel.includes(me)) sel.push(me);
  const tf=Rz.ev==="road"||Rz.ev==="half"||Rz.ev==="full"||Rz.kind==="ekiden"?"road":Rz.ev;
  $("rTable").innerHTML=sel.map(r=>`<tr class="${r.player?"me":""}"><td class="r">${r.rank}</td><td>${esc(r.player&&!Rz.kind?S.name:r.name)}${r.team&&!Rz.kind?`<span class="muted"> ${esc(r.team)}</span>`:""}</td><td class="t">${CR.fmt(r.t,tf)}</td></tr>`).join("")+(rows.length>sel.length?`<tr><td></td><td class="muted">ほか ${rows.length-sel.length}名/チーム</td><td></td></tr>`:"");
  $("bNext").textContent=nextLabel||"つぎへ";
  show("s-result");
  const done=window.__autoplay?sleep(window.__autoDelay??500):waitClick($("bNext"));
  return Promise.resolve(done).then(()=>{ $("bNext").textContent="つぎへ"; });
}
async function finishWeek(){
  const msgs=CR.endWeek(S); save();
  for(const m of msgs){
    if(m.type==="year"){ toast(`${CR.gradeLabel(S)}に進級！`,2200); }
    if(m.type==="stage"){ await stageScreen(m.from,m.to); return true; }
    if(m.type==="retire"){ CR.retire(S,"36歳で現役を退いた。"); endScreen(); return true; }
  }
  if(CR.stageOf(S.y)===3 && S.wy===0 && CR.age(S)>=30.4 && !S.over){ const r=await retireAsk(); if(r){ endScreen(); return true; } }
  return false;
}
function stageScreen(from,to){
  return new Promise(res=>{
    const of=CR.offers(S,to); let sel=0;
    $("stSub").textContent=`${CR.STAGES[from].name} 修了`; $("stName").textContent=CR.STAGES[to].name;
    const pb=Object.keys(S.pb).map(k=>`${CR.EVNAME[k]} ${CR.fmt(S.pb[k].t,k)}`).join(" / ");
    const hint=CR.growthHint(S,to);
    $("stBody").innerHTML=`<div class="muted">これまでの自己ベスト</div><div style="font-weight:700;margin-bottom:6px">${esc(pb||"なし")}</div>${hint?`<div class="coach">${esc(hint)}</div>`:""}<div class="muted">${to===1?"進学先を選ぼう（中学の記録・実績で声がかかる学校が変わる）":to===2?"大学を選ぼう（スポーツ推薦の声）":"卒業後の進路を選ぼう"}</div>`;
    const draw=()=>{ $("stOffers").innerHTML=of.map((o,i)=>`<div class="offer ${i===sel?"sel":""}" data-i="${i}"><b>${esc(o.label)}</b></div>`).join(""); $("stOffers").querySelectorAll(".offer").forEach(d=>d.onclick=()=>{ sel=+d.dataset.i; draw(); }); };
    draw(); show("s-stage");
    const go=()=>{ CR.enterStage(S,to,of[sel].tier); save(); paintBg(); res(); };
    if(window.__autoplay) setTimeout(go,window.__autoDelay??600); else $("bStage").onclick=go;
  });
}
function retireAsk(){ return new Promise(res=>{ if(window.__autoplay){ res(CR.age(S)>=33); if(CR.age(S)>=33) CR.retire(S,"自ら引退を決めた。"); return; }
  if(confirm(`${Math.floor(CR.age(S))}歳になった。現役を続けますか？\n［OK］続ける　［キャンセル］引退する`)) res(false); else { CR.retire(S,"自ら引退を決めた。"); res(true);} }); }
function endScreen(){
  const sc=CR.careerScore(S); const rank=sc>=1500?"レジェンド":sc>=800?"名ランナー":sc>=400?"全国区ランナー":sc>=150?"県の名選手":"走ることを愛した人";
  const pb=["1500","3000","5000","10000","half","full"].filter(k=>S.pb[k]).map(k=>`<tr><td>${CR.EVNAME[k]}</td><td class="t"><b>${CR.fmt(S.pb[k].t,k)}</b></td><td class="muted">${esc(S.pb[k].when)}</td></tr>`).join("");
  CR.ensureGrowth(S);
  const g=CR.growthOf(S);
  $("endBody").innerHTML=`<div style="text-align:center"><div class="muted">${esc(S.name)} / ${esc(S.pref)}出身 / ${CR.PERSONALITY[S.pers]}</div><div style="font-size:26px;font-weight:900;color:var(--red);margin:6px 0">称号：${rank}</div><div class="muted">キャリアスコア ${sc}</div>
   <div class="coach" style="text-align:left;margin-top:12px"><b>成長の型：${esc(g.name)}</b><div class="muted" style="margin-top:4px">${esc(g.blurb)}</div></div></div>
   <h3 style="margin-top:10px">自己ベスト</h3><table class="res">${pb}</table>
   <h3 style="margin-top:10px">主な実績（${S.titles.length}）</h3><div class="log" style="max-height:260px">${S.titles.map(t=>"🏅 "+esc(t)).join("<br>")||"—"}</div>`;
  localStorage.removeItem(SAVE_KEY); $("toast").style.display="none"; show("s-end");
}
$("bAgain").onclick=()=>{ rollDraft(); show("s-new"); };

/* ---------------------------------------------------------------- boot */
$("bNew").onclick=()=>{ rollDraft(); show("s-new"); };
$("bCont").onclick=()=>{ const s=load(); if(!s){ toast("セーブデータがありません"); return; } try{ if(!s.stat||!s.team) throw new Error("bad"); S=s; renderHome(); show("s-home"); }catch(e){ toast("セーブデータが古い形式のため読み込めませんでした。はじめから始めてください。"); localStorage.removeItem(SAVE_KEY); } };
$("bHow").onclick=()=>{ const h=$("howTxt"); h.style.display=h.style.display==="none"?"block":"none"; };
initNew(); $("bCont").disabled=!load(); paintBg(); titleLoop();
// test hooks
window.__game={get S(){return S;}, set S(v){S=v;}, renderHome, advance, show, save, endScreen, stageScreen, fillEventScreen, setMenu:v=>{menuSel=v;}, setAuto:v=>{autoMode=v; if(v) menuSel=CR.autoMenu(S);}, get busy(){return busy;}};
})();
