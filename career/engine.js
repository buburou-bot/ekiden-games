/* 陸上キャリア 〜中学から実業団まで〜  — game engine (pure JS, runs in browser and in node)
 * Formulas ported from 駅伝部ゲーム３ (AS2, ffdec export).  See NOTES.md for provenance of every rule.
 * Stat scale = the original buin[11..13] scale (500 = world class), extended below 0 for young runners. */
(function(root){
"use strict";
const SUR = (typeof CR_SURNAMES!=="undefined")?CR_SURNAMES:(typeof require!=="undefined"?require("./names.js"):["ヤマダ"]);

/* ---------------------------------------------------------------- RNG (seedable so tests are repeatable) */
let _s=(Date.now()%2147483647)>>>0||7;
function seed(n){ _s=(n>>>0)||7; }
function rnd(){ _s^=_s<<13; _s>>>=0; _s^=_s>>>17; _s^=_s<<5; _s>>>=0; return _s/4294967296; }
function gauss(){ let u=0,v=0; while(!u)u=rnd(); while(!v)v=rnd(); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); }
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pick=a=>a[Math.floor(rnd()*a.length)];

/* ---------------------------------------------------------------- tables copied from the original (frame_2 / frame_9) */
const ORIG={
  sittai:[0,0.99,0.99,1,1,1,1.01,1.01,1.01,1.02,1.02,1.02,1.04,1.04,1.04,1.08,1.16],
  hiron:[0,2,3,1,2,3,1,2,3,1,2,3,1,2,3,3,3],
  kegan:[0,1,2,1,2,3,1,2,3,1,2,3,1,2,3,3,4],
  matahue:[0,1,2,3,3,1,2,3,3,1,2,3,3],
  menurot:["","スピ１","スピ２","スピ３","スピ４","スタ１","スタ２","スタ３","スタ４","精神１","精神２","精神３","精神４"],
  sijimoji:["フリー","飛ばせ","普通に","抑えろ"],
  sijikaz:{1:[[1,3,4,4,6],[3,4,4,6,7],[8,9,10,13,14],[10,13,14,15,16]],2:[[1,3,4,6,12],[3,4,6,9,12],[4,6,7,9,12],[10,11,12,14,15]],3:[[1,2,3,6,9],[2,4,6,7,12],[2,5,9,10,12],[5,10,12,13,15]],4:[[1,3,4,6,9],[3,4,6,7,9],[5,7,9,11,12],[8,10,13,13,15]],5:[[4,9,12,12,12],[6,9,12,12,13],[9,12,12,13,14],[11,12,13,14,15]],6:[[1,2,4,5,7],[2,4,5,7,9],[4,5,7,8,14],[5,7,8,10,15]],7:[[1,2,2,4,5],[2,2,2,5,8],[5,7,8,13,15],[8,11,11,14,15]],8:[[1,2,3,4,9],[2,2,4,5,10],[4,5,7,8,11],[8,11,11,14,16]],9:[[1,4,6,7,9],[4,5,7,9,10],[5,7,8,10,11],[10,11,11,11,14]],10:[[3,4,6,9,12],[4,6,7,9,12],[5,7,9,9,12],[10,11,12,13,14]],11:[[1,2,2,4,6],[2,2,4,5,6],[2,4,5,7,8],[8,11,11,14,15]],12:[[3,3,4,4,7],[3,4,4,5,7],[4,7,7,8,10],[8,10,11,11,14]],13:[[6,6,9,9,10],[6,7,9,10,10],[7,7,10,10,12],[8,10,10,11,13]],14:[[1,3,5,7,9],[2,4,7,8,12],[4,5,8,10,13],[7,8,11,13,14]],15:[[1,1,2,2,8],[2,2,2,5,11],[2,4,5,8,11],[7,8,11,15,16]],16:[[3,3,3,4,5],[3,4,4,5,5],[4,5,5,7,8],[5,7,8,11,15]],17:[[3,6,6,7,9],[4,6,7,9,10],[7,7,8,9,13],[8,10,11,13,14]]}
};
const PERSONALITY=["平常心","強気","天才肌","マイペース","勝負師"];
const PERS_DESC=["指示に関係なく安定して走る","「飛ばせ」で好走しやすい","調子が良いと爆発する","「普通に」が安定、「抑えろ」は苦手","「飛ばせ」で大化けも大崩れもある"];

/* ---------------------------------------------------------------- race-time formulas (seconds)
 * 1500/5000/10000/half = DefineSprite_1078 frame_100 (original, hundredths → seconds).  3000 and road legs are new. */
function k(st){ return st; }
const FORM={
  1500:(sp,st,me)=>212.5+(500-me)*0.010+(500-st)*0.015+(500-sp)*0.05+(sp>300?(sp-300)*0.02:0),
  3000:(sp,st,me)=>460+(500-me)*0.030+(500-st)*0.045+(500-sp)*0.09+(sp>300?(sp-300)*0.01:0),
  5000:(sp,st,me)=>780+(500-me)*0.06+(500-st)*0.07+(500-sp)*0.14,
  10000:(sp,st,me)=>1620+(500-me)*0.2+(500-st)*0.2+(500-sp)*0.2,
  half:(sp,st,me)=>3580+(500-me)*0.5+(500-st)*0.45+(500-sp)*0.3
};
function roadTime(km,sp,st,me){ return FORM.half(sp,st,me)*Math.pow(km/21.0975,1.06); }
function baseTime(ev,sp,st,me){
  if(FORM[ev]) return FORM[ev](sp,st,me);
  if(ev==="full") return roadTime(42.195,sp,st,me);
  if(typeof ev==="number") return roadTime(ev,sp,st,me);
  const m=/^road([\d.]+)$/.exec(ev); if(m) return roadTime(+m[1],sp,st,me);
  throw new Error("ev "+ev);
}
function evKm(ev){ return ({1500:1.5,3000:3,5000:5,10000:10,half:21.0975,full:42.195})[ev]||(typeof ev==="number"?ev:+String(ev).replace("road",""))||5; }
const EVNAME={1500:"1500m",3000:"3000m",5000:"5000m",10000:"10000m",half:"ハーフ",full:"マラソン"};

/* ---------------------------------------------------------------- time formatting */
function fmt(sec,ev){
  if(sec==null||!isFinite(sec)) return "--";
  if(sec>=3600){ const h=Math.floor(sec/3600), m=Math.floor(sec%3600/60), s=Math.floor(sec%60); return `${h}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`; }
  const m=Math.floor(sec/60), s=sec-m*60;
  if(ev==="road"||ev==="half"||ev==="full") return `${m}:${String(Math.floor(s)).padStart(2,"0")}`;
  return `${m}:${s.toFixed(2).padStart(5,"0")}`;
}

/* ---------------------------------------------------------------- growth curve: age-dependent ceiling, reshaped per hidden type.
 * cap = potential + AGE_OFF(age, type) + capBonus.  普通 peaks 26–29; 早熟 earlier and a little lower; 晩成 later and a little higher. */
const AGE_OFF=[[12,-950],[12.5,-830],[13,-700],[14,-470],[15,-320],[16,-275],[17,-215],[18,-165],[19,-120],[20,-85],[21,-58],[22,-38],[23,-22],[24,-10],[25,-3],[26,0],[29,0],[30,-8],[31,-20],[32,-36],[33,-56],[34,-80],[35,-110],[36,-150],[38,-240]];
function interpOff(tab,a){ for(let i=1;i<tab.length;i++){ if(a<=tab[i][0]){ const [a0,v0]=tab[i-1],[a1,v1]=tab[i]; return v0+(v1-v0)*clamp((a-a0)/(a1-a0),0,1);} } return tab[tab.length-1][1]; }
const GROWTH={
  normal:{id:"normal",name:"普通",blurb:"堅実に伸び、二十代半ばで頂点を迎える型。",
    weight:0.50,mult:[14,7,3,2],off:AGE_OFF,
    hints:{1:["高校は層が厚い。着実に積み上げろ。","土台はできている。高校の練習についていけ。"],
           2:["大学は自己管理だ。今までの延長で伸びるとは限らない。","四年間、計画的にやれ。"]}},
  early:{id:"early",name:"早熟",blurb:"中学で大きく伸び、高校以降は伸びが緩やか。ピークは少し早く、頂点はやや控えめ。",
    weight:0.20,mult:[16,5.5,2.2,1.8],
    off:[[12,-920],[12.5,-790],[13,-650],[14,-420],[15,-270],[16,-225],[17,-185],[18,-155],[19,-125],[20,-100],[21,-75],[22,-55],[23,-28],[24,-14],[25,-8],[26,-8],[27,-14],[28,-24],[29,-36],[30,-52],[31,-74],[32,-100],[33,-130],[34,-165],[35,-205],[36,-255],[38,-345]],
    hints:{1:["成長が早かった分、ここからが勝負だ。","中学の勢いは本物だった。高校ではみんな伸びてくる。"],
           2:["大学でも同じようには伸びないと思え。","これまで通りにやれば伸びる、とは限らない。"]}},
  late:{id:"late",name:"晩成",blurb:"中学では地味でも、高校後半から大学で大きく伸び、ピークは遅め。",
    weight:0.20,mult:[11,8,4.5,2.4],
    off:[[12,-980],[12.5,-900],[13,-790],[14,-560],[15,-390],[16,-340],[17,-250],[18,-185],[19,-125],[20,-75],[21,-38],[22,-16],[23,-4],[24,3],[25,7],[26,8],[27,8],[28,8],[29,7],[30,3],[31,-6],[32,-20],[33,-38],[34,-60],[35,-88],[36,-122],[38,-205]],
    hints:{1:["お前はまだ伸びる体だ。焦るな。","今は目立たなくても、体はこれからだ。"],
           2:["大学で一段上がる選手がいる。お前もその口かもしれない。","まだ伸びしろがある。ここからが本番だ。"]}},
  wave:{id:"wave",name:"波あり",blurb:"中学で頭角を現し、高校で一時停滞したのち、大学で再加速する型。",
    weight:0.10,mult:[15,5,4.5,2],
    off:[[12,-940],[12.5,-810],[13,-670],[14,-440],[15,-285],[16,-270],[17,-245],[18,-200],[19,-150],[20,-85],[21,-40],[22,-18],[23,-5],[24,0],[25,2],[26,2],[29,2],[30,-6],[31,-18],[32,-34],[33,-54],[34,-78],[35,-108],[36,-148],[38,-238]],
    hints:{1:["高校は我慢の時期になるかもしれない。","今のまま直線では行かないぞ。体の様子をよく見ろ。"],
           2:["大学で再爆発する選手はいる。諦めるな。","ここから巻き返せる体に見える。"]}}
};
function growthOf(S){ const id=(S&&S.growth)||"normal"; return GROWTH[id]||GROWTH.normal; }
function ensureGrowth(S){ if(S&&!S.growth){ S.growth="normal"; S.growthJit=0; } return S; }
function rollGrowth(o){ if(o&&o.growth) return o.growth; const r=rnd(); if(r<0.50) return "normal"; if(r<0.70) return "early"; if(r<0.90) return "late"; return "wave"; }
function ageOff(a,S){ ensureGrowth(S); let v=interpOff(growthOf(S).off,a); v+=(S&&S.growthJit)||0; return v; }
function stageMult(S){ ensureGrowth(S); return growthOf(S).mult[stageOf(S.y)]; }
function growthHint(S,to){ const arr=growthOf(S).hints&&growthOf(S).hints[to]; if(!arr||!arr.length) return ""; const i=Math.abs(((S.growthJit||0)*13)|0)+to; return "監督：「"+arr[i%arr.length]+"」"; }
const STAGES=[
  {id:"jh",name:"中学生編",years:3,grade:["中1","中2","中3"],mult:14},
  {id:"hs",name:"高校生編",years:3,grade:["高1","高2","高3"],mult:7},
  {id:"un",name:"大学生編",years:4,grade:["大1","大2","大3","大4"],mult:3},
  {id:"pro",name:"実業団編",years:16,grade:[],mult:2}
];
function stageOf(y){ if(y<3) return 0; if(y<6) return 1; if(y<10) return 2; return 3; }
function gradeLabel(S){ const st=stageOf(S.y); if(st<3) return STAGES[st].grade[S.y-[0,3,6][st]]; return `実業団${S.y-9}年目`; }
function age(S){ return 12.5+S.y+S.wy/48; }
const KEYS=["spd","sta","men"];
function cap(S,key){ return Math.min(500,S.pot[key]+ageOff(age(S),S)+Math.min(15,S.capB[key])); }

/* ---------------------------------------------------------------- display scale */
function disp(v){ return Math.round(clamp((v+1000)/1.5,0,1000)); }
function rankLetter(v){ const d=disp(v); return d>=900?"S":d>=800?"A":d>=700?"B":d>=600?"C":d>=500?"D":d>=400?"E":d>=300?"F":"G"; }
const STAT_LABELS={spd:"スピ",sta:"スタ",men:"精神"};
function gradesOf(S){ const g={}; KEYS.forEach(k=>g[k]=rankLetter(S.stat[k])); return g; }
function gradesLine(S){ const g=gradesOf(S); return KEYS.map(k=>STAT_LABELS[k]+" "+g[k]).join(" / "); }

/* ---------------------------------------------------------------- calendar */
const MONTHS=[4,5,6,7,8,9,10,11,12,1,2,3];
function monthOf(wy){ return MONTHS[Math.floor(wy/4)]; }
function weekLabel(wy){ return `${monthOf(wy)}月 第${wy%4+1}週`; }

/* ---------------------------------------------------------------- prefectures / blocks (IH 地区大会) */
const PREFS=["北海道","青森","岩手","宮城","秋田","山形","福島","茨城","栃木","群馬","埼玉","千葉","東京","神奈川","新潟","富山","石川","福井","山梨","長野","岐阜","静岡","愛知","三重","滋賀","京都","大阪","兵庫","奈良","和歌山","鳥取","島根","岡山","広島","山口","徳島","香川","愛媛","高知","福岡","佐賀","長崎","熊本","大分","宮崎","鹿児島","沖縄"];
function blockOf(p){
  const B={"北海道":"北海道","青森":"東北","岩手":"東北","宮城":"東北","秋田":"東北","山形":"東北","福島":"東北","茨城":"北関東","栃木":"北関東","群馬":"北関東","埼玉":"北関東","千葉":"南関東","東京":"南関東","神奈川":"南関東","山梨":"南関東","新潟":"北信越","富山":"北信越","石川":"北信越","福井":"北信越","長野":"北信越","岐阜":"東海","静岡":"東海","愛知":"東海","三重":"東海","滋賀":"近畿","京都":"近畿","大阪":"近畿","兵庫":"近畿","奈良":"近畿","和歌山":"近畿","鳥取":"中国","島根":"中国","岡山":"中国","広島":"中国","山口":"中国","徳島":"四国","香川":"四国","愛媛":"四国","高知":"四国","福岡":"北九州","佐賀":"北九州","長崎":"北九州","大分":"北九州","熊本":"南九州","宮崎":"南九州","鹿児島":"南九州","沖縄":"南九州"};
  return B[p]||"関東";
}

/* ---------------------------------------------------------------- calibration data (see NOTES.md for sources)
 * Q tables: [national rank, time(s)] – best marks of the season.  Fields are drawn from these. */
const CAL={
  // 2025 全日本中学校通信陸上 男子1500m ranking (JAAF), ranks 1..4900
  jh1500:[[1,238.26],[3,239.30],[5,240.44],[50,246.18],[100,247.82],[200,251.76],[500,259.12],[1000,266.93],[2000,279.58],[3000,295.73],[4000,316.83],[4900,390]],
  // 2025 高校男子 rankings (陸上長距離・駅伝DB) top100 + estimated tail (marked est. in NOTES)
  hs1500:[[1,219.2],[3,222.05],[10,226.5],[50,233.4],[100,240.0],[300,248],[1000,260],[3000,280],[6000,320]],
  hs5000:[[1,807.3],[3,811.4],[5,814.4],[10,822],[50,846.2],[100,860.6],[300,885],[1000,915],[3000,965],[6000,1050]],
  // 全中2025 finals (gold.jaic.org 速報) rank → time
  zenchu1500F:[[1,239.98],[2,240.91],[3,241.38],[8,243.28],[10,243.83],[12,247.51],[16,252.17]],
  zenchu3000F:[[1,510.16],[4,512.06],[8,518.79],[12,522.61],[15,534.66],[18,552.07]],
  // 全中2025 1500m 予選（各組の記録はおよそ4:04〜4:18、神奈川県中体連の結果PDFより） rank→time
  zenchu1500H:[[1,242.5],[8,245.5],[16,247.8],[30,251.5],[45,258.5]],
  // インターハイ2025 1500m タイムレース (1–5 actual, rest est.)
  ih1500F:[[1,219.20],[2,220.83],[3,222.05],[4,222.27],[5,223.50],[8,225.8],[12,228.5],[20,231.5],[36,237]],
  // インターハイ2025 5000m タイムレース 3組 全55名 (actual list, 高校駅伝ファン)
  ih5000:[830.05,831.06,831.97,834.07,834.44,835.08,838.62,838.89,841.93,844.87,845.63,847.23,847.24,847.62,847.63,848.48,849.39,857.16,858.72,859.68,862.65,865.56,866.60,867.20,867.90,869.13,869.91,870.09,870.57,871.73,871.87,871.93,873.13,875.10,875.14,875.19,875.35,876.49,876.51,876.58,876.63,879.25,880.82,881.04,883.47,883.78,886.40,890.29,890.31,891.50,891.69,893.35,897.51,898.72,898.82],
  // team ekiden totals (s) by placing
  jhEkidenNat:[[1,3421],[3,3450],[8,3500],[20,3570],[35,3640],[48,3730]],    // 全国中学駅伝 2025 優勝 57:01 (JAAF), others est.
  jhEkidenPref:[[1,3545],[2,3585],[3,3615],[8,3705],[20,3860],[40,4100]],
  hsEkidenNat:[[1,7290],[3,7380],[8,7470],[20,7620],[30,7700],[47,7860],[58,8040]], // 全国高校駅伝 2025 優勝 2:00:36 (大会記録)
  hsEkidenPref:[[1,7600],[2,7700],[3,7780],[8,8000],[20,8400],[40,9000]],
  hagone:[[1,38479],[3,38800],[5,39000],[10,39500],[15,39900],[21,40700]],   // 箱根2025 優勝 10:41:19 を「HAGONE駅伝」に
  hagoneQ:[[1,38300],[5,38650],[10,38950],[20,39600],[42,41000]],
  newyear:[[1,17250],[3,17400],[10,17650],[20,17900],[37,18400]],
};
// rank-anchor tables for open/upper meets (s).  univ/pro values are approximate meet levels (NOTES).
const RANKQ={
  unEast5000:[[1,815],[3,822],[8,835],[20,860]], unEast10000:[[1,1680],[3,1695],[8,1720],[20,1770]],
  unJapan5000:[[1,820],[3,828],[8,842],[20,865]], unJapan10000:[[1,1690],[3,1705],[8,1730],[20,1780]],
  unKiroku10000:[[1,1670],[10,1700],[30,1720],[60,1770]], unHalf:[[1,3720],[10,3770],[50,3830],[200,3950]],
  proJP5000:[[1,795],[3,800],[8,812],[16,835]], proJP10000:[[1,1645],[3,1655],[8,1675],[20,1720]],
  proKiroku5000:[[1,800],[10,815],[30,830],[60,850]], proKiroku10000:[[1,1650],[10,1680],[30,1700],[60,1740]],
  marathon:[[1,7590],[3,7650],[10,7740],[30,7980],[60,8400]],
  mgc:[[1,7710],[3,7740],[10,7860],[30,8100]],
  world:[[1,7590],[3,7620],[8,7690],[20,7830],[50,8100],[80,8700]],
  prefLegJH:[[1,495],[5,505],[10,512],[25,525],[47,560]],     // 都道府県駅伝 中学生区間 3km (est.)
  prefLegHS:[[1,1180],[5,1192],[10,1200],[25,1215],[47,1265]], // 同 高校生区間 7km 1区 (est.)
  prefLegPro:[[1,1460],[5,1480],[10,1495],[25,1520],[47,1580]] // 同 一般区間 8.5km (est.)
};
function Qi(tab,r){ // log-rank interpolation
  if(r<=tab[0][0]) return tab[0][1]-(tab[1][1]-tab[0][1])*0.3*(tab[0][0]-r);
  for(let i=1;i<tab.length;i++){ if(r<=tab[i][0]){ const [r0,t0]=tab[i-1],[r1,t1]=tab[i]; const f=(Math.log(r)-Math.log(r0))/(Math.log(r1)-Math.log(r0)); return t0+(t1-t0)*f; } }
  const [r0,t0]=tab[tab.length-2],[r1,t1]=tab[tab.length-1]; return t1+(t1-t0)*(Math.log(r)-Math.log(r1))/(Math.log(r1)-Math.log(r0));
}
const conv3000=t1500=>2.13*t1500+0.25*(t1500-240); // JH 1500→3000 (fitted to 全中標準 4:08/8:55.5 and finals)
function natTime(ev,stage,r){
  if(stage===0){ const t=Qi(CAL.jh1500,r); return ev==="3000"?conv3000(t):t; }
  return Qi(ev==="1500"?CAL.hs1500:CAL.hs5000,r);
}
function noisy(t,sd){ let x=t*(1+gauss()*(sd||0.006)); if(rnd()<0.05) x*=1.02+rnd()*0.03; return x; }
function fieldNat(ev,stage,share,N,season){ const yr=1+gauss()*0.004; const a=[]; for(let i=1;i<=N;i++) a.push(noisy(natTime(ev,stage,i/share)*(season||1)*yr)); return a.sort((x,y)=>x-y); }
function fieldRank(tab,N,sd){ const yr=1+gauss()*0.004; const a=[]; for(let i=1;i<=N;i++) a.push(noisy(Qi(tab,i)*yr,sd)); return a.sort((x,y)=>x-y); }
function fieldList(list){ const yr=1+gauss()*0.004; return list.map(t=>noisy(t*yr,0.005)).sort((x,y)=>x-y); }

/* ---------------------------------------------------------------- names (fictional; katakana surnames from the original game) */
const PLACE=["桜ヶ丘","東陵","白鷺","北原","緑風","青葉","若葉","朝日","大和","南台","西浜","松風","星陵","光陽","清流","明和","旭丘","双葉","千歳","鳳","翔洋","湖南","山手","港北","柳川","水城","鶴見","藤ノ木","紅葉台","白山"];
function rivalName(){ return pick(SUR); }
function schoolName(stage){ const p=pick(PLACE); return stage===0?p+"中":stage===1?p+(rnd()<0.5?"高":"学院"):stage===2?p+"大":p+(rnd()<0.5?"電機":"化成"); }

/* ---------------------------------------------------------------- new game */
function newGame(o){
  o=o||{};
  if(o.seed) seed(o.seed);
  const type=o.type||pick(["バランス型","スピード型","スタミナ型"]);
  const tal=o.talent!=null?o.talent:0.3+rnd()*0.65; // 0..1
  const base=130+tal*340;
  const pot={spd:base,sta:base,men:base-10+rnd()*20};
  if(type==="スピード型"){pot.spd+=25;pot.sta-=20;} if(type==="スタミナ型"){pot.sta+=25;pot.spd-=20;}
  const growth=rollGrowth(o);
  const growthJit=o.growthJit!=null?o.growthJit:(growth==="normal"?(rnd()-0.5)*4:(rnd()-0.5)*12);
  const S={ver:3,name:o.name||"ヒナタ",pref:o.pref||"静岡",type,talent:tal,pers:o.pers!=null?o.pers:Math.floor(rnd()*5),
    growth,growthJit,
    y:0,wy:0,pot,capB:{spd:0,sta:0,men:0},stat:{},
    fat:10,c22:0,h18:40,injD:0,last:0,rep:0,
    pb:{},titles:[],history:[],log:[],flags:{},team:{},stageSeen:{},
    over:false,retired:false};
  KEYS.forEach(kk=>S.stat[kk]=cap(S,kk)-60-rnd()*40);
  S.team=makeTeam(S,0,o.jhTier||"B");
  addLog(S,`${S.pref}県の中学校に入学。陸上部に入部した。`);
  return S;
}
const TIERS={ // teammates' mean stat by tier, per stage (derived from ekiden anchors, NOTES)
  0:{S:-240,A:-340,B:-440,C:-540}, 1:{S:215,A:120,B:10,C:-100}, 2:{S:355,A:320,B:280,C:240}, 3:{S:378,A:340,B:300,C:260}
};
function makeTeam(S,stage,tier){ return {stage,tier,name:schoolName(stage),mean:TIERS[stage][tier],seed:stage===2?(tier==="S"||tier==="A"):true}; }
function addLog(S,msg){ S.log.unshift(`[${gradeLabel(S)} ${weekLabel(S.wy)}] ${msg}`); if(S.log.length>200) S.log.length=200; }

/* ---------------------------------------------------------------- daily training (port of itigun + rezohantei + kegahantei + kojiren) */
function stageBaseCeil(S,key){ return cap(S,key)-220; } // replaces the fixed 280 of itigun
function menuFatigue(m,berut,atCap){
  const lvl=(m-1)%4;
  if(atCap) return [1,2,3,5][lvl]; // levels 1–4, at/above cap; never uses the mah>5 jump
  let mah=ORIG.matahue[m]-0.6+berut/10;
  mah=mah>5?Math.ceil(mah*3-10):Math.ceil(mah);
  return Math.max(1, mah);
}
function trainDay(S,menu){
  const injured=S.h18>119;
  if(injured||menu==="rest"||menu==="rehab"){ restDay(S); return; }
  if(menu==="adjust"){ S.fat=Math.max(0,S.fat-10); if(S.c22>0) S.c22-=1; S.last=0; S.rep=0; dailyMisc(S); return; }
  const m=menu, cat=Math.floor((m-1)/4), lvl=(m-1)%4, key=KEYS[cat];
  const mult=stageMult(S);
  const st=S.stat[key];
  const berut=Math.floor((lvl*100+stageBaseCeil(S,key)-st)/5);
  let b2=clamp(berut,0,60); if(S.last===0) b2=Math.floor(b2/3);
  // Growth only while under the current cap. Below the cap, fatigue is the
  // original mahiro from berut (clamped to at least +1, so training never
  // recovers fatigue). At the cap, berut can go negative and the old inherent
  // floor (15/30/45/60) pushed mah>5 and exploded to ~11/day; instead use a
  // small per-level floor of 1/2/3/5, about what the original gives just
  // below the cap. That floor is applied directly and never fed into the
  // mah>5 → *3-10 jump.
  const atCap=st>=cap(S,key)-0.5;
  if(!atCap){
    S.stat[key]=Math.min(cap(S,key), S.stat[key]+b2/100*mult);
    if(S.h18<60 && rnd()<0.05){ S.stat[key]=Math.min(cap(S,key), S.stat[key]+b2*(S.stat[key]<cap(S,key)-100?6:2)/100*Math.sqrt(mult)); S.h18+=10; S.boosts=(S.boosts||0)+1; }
    KEYS.forEach(o=>{ if(o!==key && S.stat[o]<lvl*100+stageBaseCeil(S,o)-130 && S.stat[o]<S.stat[key]-50) S.stat[o]=Math.min(cap(S,o), S.stat[o]+Math.floor(b2/5)/100*mult); });
  }
  const add=menuFatigue(m,berut,atCap);
  S.fat+=add;
  // rezohantei: repeated hard menu raises the ceiling (uses real berut, not the cap floor)
  if(S.last===m) S.rep++; else S.rep=1;
  S.last=m;
  const hard=(ORIG.matahue[m]-0.6+berut/10)>5;
  if(S.rep>4 && hard){ const a=rnd(); if(a<0.05) S.capB[key]+=(S.capB[key]<25?5:2); else if(a<0.1) S.stat[key]+=Math.floor(cap(S,key)-S.stat[key])/100; }
  // Original day: itigun → rezohantei → kegahantei(actual mahiro). kojiren case 1
  // also calls kegahantei with mahiro=9; we skip that second roll so light
  // level-3 weeks aren't double-charged, but we do keep kojiren's 10% h18−2
  // in dailyMisc and the mahiro<5 / mahiro>=5 wear branches on this check.
  injuryCheck(S, add);
  dailyMisc(S);
}
function restDay(S){ // yasumiire
  S.fat-=24; const r=Math.floor(rnd()*100);
  if(S.h18<=119){ if(S.h18>89){ if(r<10) S.h18-=5; } else if(r<5) S.h18-=5; }
  else { S.injD-=1; if(rnd()<0.02) S.injD-=5; if(S.injD<1){ S.h18=110; S.injD=0; addLog(S,"故障から復帰した。"); } }
  if(S.c22>30) S.c22-=5; else if(S.c22<-30) S.c22+=5;
  S.last=0; S.rep=0; dailyMisc(S);
}
function injuryCheck(S,mahiro){ // kegahantei (healthy branch), mahiro from itigun or 9 from kojiren
  if(S.h18<=59||S.h18>119) return;
  const meru=rnd(), f=S.fat;
  let sev=null;
  if(meru<f/250000) sev=[180,120,"疲労骨折（全治4か月）"]; else if(meru<f/100000) sev=[180,60,"疲労骨折（全治2か月）"];
  else if(meru<f/50000) sev=[160,30,"肉離れ（全治1か月）"]; else if(meru<f/20000) sev=[130,14,"足首の故障（全治2週間）"];
  if(sev){ S.h18=sev[0]; S.injD=sev[1]; S.injName=sev[2]; S.injCount=(S.injCount||0)+1; addLog(S,`⚠ 故障発生：${sev[2]}`); return; }
  // Missing from earlier ports: light training can ease wear, hard training can raise it.
  // Original (frame_19): if mahiro<5 and fat<30, 20% h18−5; else if mahiro>=5, 1% bump (cap 110).
  if((mahiro==null?0:mahiro)<5){
    if(f<30 && meru<0.2) S.h18=Math.max(20,S.h18-5);
  } else if(meru<0.01){
    S.h18=S.h18<100?S.h18+10:110;
  }
}
function dailyMisc(S){ // kojiren case 1 (normal day) + tyouseiire
  const r=Math.floor(rnd()*100);
  if(r<10){ if(S.h18<=119) S.h18=Math.max(30,S.h18-2); }
  else if(r<40){ const kk=KEYS[Math.floor((r-10)/10)]; if(S.capB[kk]<10) S.capB[kk]+=0.25; }
  else if(r<50) S.c22-=2; else if(r<70) S.fat-=2;
  S.fat=clamp(S.fat,0,200); S.c22=clamp(S.c22,-30,40);
  KEYS.forEach(kk=>{ S.stat[kk]=Math.min(S.stat[kk],cap(S,kk)); });
}
function injPen(S){ return S.h18>179?100:S.h18>149?50:S.h18>119?20:0; }
function condition(S){ return (100-S.fat-injPen(S))/2-S.c22+5; } // marusuk
function condLabel(S){ const c=condition(S); return c>=48?"絶好調":c>=38?"好調":c>=26?"普通":c>=12?"不調":"絶不調"; }

/* Body feel — qualitative only. Risk comes from the same inputs as injuryCheck:
 *  - training injury only fires when 60<=h18<=119, with daily P(mild) = fat/20000
 *  - h18 in that band is accumulated wear (closer to 119 = more worn)
 *  - h18<=59 is the "boost" band: injuryCheck returns early, so we never show ケガをしそう
 *  - h18>119 is already injured → 故障中
 * Score = fatigue + 0.8*(h18-60) when in the check band. Thresholds map to meaningful risk. */
const BODY={
  ok:   {id:"ok",   label:"元気",         tag:"ok"},
  heavy:{id:"heavy",label:"少し重い",     tag:"gold"},
  sore: {id:"sore", label:"足に違和感",   tag:"warn"},
  risk: {id:"risk", label:"ケガをしそう", tag:"red"},
  inj:  {id:"inj",  label:"故障中",       tag:"red"}
};
function bodyScore(S){
  if(S.h18>119) return 999;
  const inCheck=S.h18>=60 && S.h18<=119;
  // Wear from being in the kegahantei band (h18 60–119) is the real risk,
  // even when fatigue looks low. Out of the band, only fatigue weighs.
  const wear=inCheck?20+(S.h18-60)*0.8:0;
  return S.fat+wear;
}
function bodyState(S){
  if(S.h18>119) return BODY.inj;
  const inCheck=S.h18>=60 && S.h18<=119;
  const sc=bodyScore(S);
  // 元気 only when out of the injury-check band and fatigue is low.
  if(inCheck && (S.fat>=50 || S.h18>=90 || sc>=80)) return BODY.risk;
  if(inCheck && (S.fat>=30 || S.h18>=80 || sc>=52)) return BODY.sore;
  if(inCheck || sc>=28) return BODY.heavy;
  return BODY.ok;
}
function updateBody(S,quiet){
  const st=bodyState(S);
  const prev=S.bodyId;
  S.bodyId=st.id;
  if(!quiet && st.id==="risk" && prev!=="risk"){
    addLog(S,"監督：足の様子がよくない。ケガをしそうだ。無理は禁物だ。");
    return Object.assign({},st,{warned:true});
  }
  return st;
}

/* Per-race intent on top of the original sijiire table. Personality still shapes
 * the imasiba roll, but 平常心 ignored the instruction table — these multipliers
 * make 飛ばせ / 抑えろ matter for every personality, which is what the player sees. */
const INTENT={
  0:{t:1,    f:1,    extra:0},   // フリー：v3.1 と同じ疲労
  1:{t:0.988,f:1.2,  extra:3},   // 飛ばせ：約1.2%速、疲労は普通のやや上（以前の +8 と ×1.45 は過大）
  2:{t:1,    f:1,    extra:0},   // 普通に
  3:{t:1.014,f:0.60, extra:0}    // 抑えろ：約1.4%遅、疲労少なめ
};
const HEAT_FAT=0.6; // 予選は決勝の約 60% のレース疲労（普通に）

/* ---------------------------------------------------------------- race (port of frame_100 + sijiire) */
function effStats(S){ const kh=Math.max(-15,(S.fat>20?(S.fat-20)*2:0)+S.c22+injPen(S)); const m=v=>Math.min(500,v-kh); return {sp:m(S.stat.spd),st:m(S.stat.sta),me:m(S.stat.men)}; }
function predict(S,ev,fresh){ const e=fresh?{sp:S.stat.spd,st:S.stat.sta,me:S.stat.men}:effStats(S); return baseTime(ev,e.sp,e.st,e.me)*1.01; }
function runRace(S,ev,instr,opt){
  opt=opt||{};
  const e=effStats(S); const b=baseTime(ev,e.sp,e.st,e.me);
  const majis=Math.floor(rnd()*5); let ima;
  const pf=clamp(Math.floor((S.h18-30)/30),1,4);
  if(S.h18>179) ima=majis<2?15:16;
  else ima=S.pers===0?ORIG.sijikaz[1][pf-1][majis]:ORIG.sijikaz[S.pers*4-2+(instr||0)][pf-1][majis];
  // Time uses the フリー roll + an explicit INTENT multiplier, so 抑えろ does not also
  // stack the original (very slow) sittai table. Fatigue / feel / injury still use ima.
  const imaTime=(S.h18>179)?ima:(S.pers===0?ORIG.sijikaz[1][pf-1][majis]:ORIG.sijikaz[S.pers*4-2][pf-1][majis]);
  const it=INTENT[instr||0]||INTENT[0];
  const t=(b*ORIG.sittai[imaTime]+b*rnd()*0.005)*it.t;
  // after-race effects (sijiire)
  const km=evKm(ev); const kam=Math.floor(rnd()*100); const kk=KEYS[clamp(Math.floor(km/8),0,2)];
  if(ima===1){ if(kam<40) S.c22-=5; else if(kam<60){ S.stat[kk]+=3; S.capB[kk]+=3; } S.c22-=5; }
  else if(ima===2){ if(kam<20) S.c22-=5; else if(kam<40){ S.stat[kk]+=3; S.capB[kk]+=3; } }
  else if(kam<20){ S.stat[kk]+=2; S.capB[kk]+=1; }
  const kmF=Math.min(km,21);
  const h=ORIG.hiron[ima]; let addFat;
  if(h===1){ addFat=Math.floor(8+kmF/2); S.c22+=Math.floor(rnd()*11)-5; }
  else if(h===2){ addFat=Math.floor(16+kmF); S.c22+=Math.floor(rnd()*11)-5; }
  else { addFat=Math.floor(24+kmF*2.5); S.c22+=10; }
  let add=Math.max(1, Math.round(addFat*it.f)+(it.extra||0));
  if(opt.heat) add=Math.max(1, Math.round(add*HEAT_FAT));
  S.fat+=add;
  if(ORIG.kegan[ima]>=3 && S.h18<=119 && rnd()<(S.fat-40)/400){ S.h18=130; S.injD=14; S.injName="レース中の故障（全治2週間）"; S.injCount=(S.injCount||0)+1; addLog(S,"⚠ レースで脚を痛めた（全治2週間）"); }
  dailyMisc(S);
  updateBody(S);
  return {t, ima, feel:ima<=2?"会心の走り！":ima<=5?"いい走り":ima<=11?"まずまず":ima<=14?"苦しい走り":"大ブレーキ…", instr:instr||0};
}
function setPB(S,ev,t,where){ const key=String(ev); if(!S.pb[key]||t<S.pb[key].t){ const old=S.pb[key]; S.pb[key]={t,where,when:`${gradeLabel(S)} ${monthOf(S.wy)}月`}; return old?"自己ベスト更新！":"初記録"; } return ""; }

/* ---------------------------------------------------------------- events */
const STD={zenchu1500:248.00,zenchu3000:535.50, jp5000:825, jp10000:1725, unE5000:850, unE10000:1770, unJ5000:845, unJ10000:1755};
function evDefs(stage){
  if(stage===0) return [
    {wy:3,id:"jh_kiroku1",name:"春季記録会",level:"記録会",races:[{ev:"1500",kind:"open",lo:60,hi:4800,N:20,season:1.02}],open:true},
    {wy:6,id:"jh_chiku",name:"地区中学総体",level:"地区",races:[{ev:"1500",kind:"nat",share:1/235,N:16,season:1.015,adv:8,flag:"ken"},{ev:"3000",kind:"nat",share:1/235,N:16,season:1.015,adv:8,flag:"ken"}],open:true,note:"上位8名が県総体へ"},
    {wy:10,id:"jh_tsushin",name:"全日本中学校通信陸上 県大会",level:"県",races:[{ev:"1500",kind:"nat",share:1/47,N:24,season:1.008,std:STD.zenchu1500},{ev:"3000",kind:"nat",share:1/47,N:24,season:1.008,std:STD.zenchu3000}],open:true,note:"全中標準：1500m 4:08.00 / 3000m 8:55.50"},
    {wy:13,id:"jh_ken",name:"県中学総体",level:"県",races:[{ev:"1500",kind:"nat",share:1/47,N:16,season:1.005,std:STD.zenchu1500,need:"ken",win:"zenchu"},{ev:"3000",kind:"nat",share:1/47,N:16,season:1.005,std:STD.zenchu3000,need:"ken",win:"zenchu"}],note:"標準突破 or 県優勝（推薦枠）で全中へ"},
    {wy:17,id:"jh_zenchu",name:"全日本中学校陸上競技選手権（全中）",level:"全国",big:true,races:[{ev:"1500",kind:"zenchu1500",need:"zenchu"},{ev:"3000",kind:"rank",tab:CAL.zenchu3000F,N:18,need:"zenchu",title:"決勝（タイムレース）"}]},
    {wy:24,id:"jh_kiroku2",name:"秋季記録会",level:"記録会",races:[{ev:"3000",kind:"open",lo:60,hi:4800,N:24,season:1.0}],open:true},
    {wy:29,id:"jh_kenEki",name:"県中学駅伝",level:"県",team:"jhPref",win:"zenEki"},
    {wy:34,id:"jh_zenEki",name:"全国中学校駅伝",level:"全国",big:true,team:"jhNat",need:"zenEki"},
    {wy:38,id:"jh_todo",name:"都道府県対抗男子駅伝（中学生区間）",level:"全国",leg:{km:3,tab:RANKQ.prefLegJH,legName:"2区 3km"},need:"todo"},
    {wy:45,id:"jh_kiroku3",name:"春季記録会",level:"記録会",races:[{ev:"3000",kind:"open",lo:60,hi:4800,N:24,season:1.0}],open:true}
  ];
  if(stage===1) return [
    {wy:3,id:"hs_kiroku1",name:"春季記録会",level:"記録会",races:[{ev:"5000",kind:"open",lo:20,hi:5000,N:30,season:1.02}],open:true},
    {wy:6,id:"hs_ken",name:"県高校総体",level:"県",races:[{ev:"1500",kind:"nat",share:1/47,N:12,season:1.012,adv:6,flag:"chiku1500",preN:36},{ev:"5000",kind:"nat",share:1/47,N:16,season:1.012,adv:6,flag:"chiku5000"}],open:true,note:"上位6名が地区大会へ"},
    {wy:9,id:"hs_chiku",name:"地区高校総体",level:"地区",races:[{ev:"1500",kind:"nat",share:1/11,N:12,season:1.008,adv:6,flag:"ih1500",need:"chiku1500",preN:24},{ev:"5000",kind:"nat",share:1/11,N:16,season:1.008,adv:6,flag:"ih5000",need:"chiku5000"}],note:"上位6名がインターハイへ"},
    {wy:16,id:"hs_ih",name:"全国高校総体（インターハイ）",level:"全国",big:true,races:[{ev:"1500",kind:"ih1500",need:"ih1500"},{ev:"5000",kind:"list",list:CAL.ih5000,need:"ih5000",title:"タイムレース決勝"}]},
    {wy:22,id:"hs_kiroku2",name:"体大長距離記録会",level:"記録会",races:[{ev:"5000",kind:"open",lo:3,hi:1500,N:40,season:1.0}],open:true},
    {wy:28,id:"hs_kenEki",name:"県高校駅伝",level:"県",team:"hsPref",win:"miyako"},
    {wy:34,id:"hs_miyako",name:"全国高校駅伝（都大路）",level:"全国",big:true,team:"hsNat",need:"miyako"},
    {wy:38,id:"hs_todo",name:"都道府県対抗男子駅伝（高校生区間）",level:"全国",leg:{km:7,tab:RANKQ.prefLegHS,legName:"1区 7km"},need:"todo"},
    {wy:45,id:"hs_kiroku3",name:"春季記録会",level:"記録会",races:[{ev:"5000",kind:"open",lo:20,hi:5000,N:30,season:1.0}],open:true}
  ];
  if(stage===2) return [
    {wy:6,id:"un_east",name:"東部学生対校選手権（東部インカレ）",level:"学生",races:[{ev:"5000",kind:"rank",tab:RANKQ.unEast5000,N:20,std:STD.unE5000,needStd:true},{ev:"10000",kind:"rank",tab:RANKQ.unEast10000,N:20,std:STD.unE10000,needStd:true}],note:"出場には学内選考（5000m 14:10 / 10000m 29:30）"},
    {wy:10,id:"un_kiroku1",name:"学連記録会",level:"記録会",races:[{ev:"10000",kind:"rank",tab:RANKQ.unKiroku10000,N:40}],open:true},
    {wy:22,id:"un_japan",name:"日本学生対校選手権（日本インカレ）",level:"全国",big:true,races:[{ev:"5000",kind:"rank",tab:RANKQ.unJapan5000,N:20,std:STD.unJ5000,needStd:true},{ev:"10000",kind:"rank",tab:RANKQ.unJapan10000,N:20,std:STD.unJ10000,needStd:true}],note:"参加標準：5000m 14:05 / 10000m 29:15"},
    {wy:25,id:"un_yosen",name:"HAGONE駅伝 予選会",level:"学生",team:"hagoneQ",cond:S=>!S.team.seed},
    {wy:30,id:"un_kiroku2",name:"学連10000m記録挑戦会",level:"記録会",races:[{ev:"10000",kind:"rank",tab:RANKQ.unKiroku10000,N:60}],open:true},
    {wy:36,id:"un_hagone",name:"新春 HAGONE駅伝",level:"全国",big:true,team:"hagone",cond:S=>!!(S.flags.hagone||S.team.seed)},
    {wy:44,id:"un_half",name:"学生ハーフマラソン",level:"学生",races:[{ev:"half",kind:"rank",tab:RANKQ.unHalf,N:60}],open:true}
  ];
  return [
    {wy:9,id:"pro_jp",name:"日本選手権",level:"日本一",big:true,races:[{ev:"5000",kind:"rank",tab:RANKQ.proJP5000,N:16,std:STD.jp5000,needStd:true},{ev:"10000",kind:"rank",tab:RANKQ.proJP10000,N:20,std:STD.jp10000,needStd:true}],note:"参加標準：5000m 13:45 / 10000m 28:45"},
    {wy:20,id:"pro_kiroku",name:"実業団記録会",level:"記録会",races:[{ev:"5000",kind:"rank",tab:RANKQ.proKiroku5000,N:40},{ev:"10000",kind:"rank",tab:RANKQ.proKiroku10000,N:40}],open:true},
    {wy:22,id:"pro_mgc",name:"グランドチャンピオンシップ（代表選考レース）",level:"代表選考",big:true,races:[{ev:"full",kind:"rank",tab:RANKQ.mgc,N:30,win2:"world"}],cond:S=>(S.y-10)%4===1&&S.pb.full&&S.pb.full.t<=7800,note:"出場条件：マラソン2:10:00以内（4年に1度）"},
    {wy:36,id:"pro_newyear",name:"元日 全日本実業団駅伝",level:"全国",big:true,team:"newyear",cond:S=>S.team.tier!=="C"},
    {wy:43,id:"pro_marathon",name:"湖都びわ国際マラソン",level:"マラソン",races:[{ev:"full",kind:"rank",tab:RANKQ.marathon,N:60}],open:true,optional:true},
    {wy:17,id:"pro_world",name:"世界陸上選手権 マラソン",level:"世界",big:true,races:[{ev:"full",kind:"rank",tab:RANKQ.world,N:80}],need:"world"}
  ];
}
function eventsThisWeek(S){ const st=stageOf(S.y); return evDefs(st).filter(e=>e.wy===S.wy && eligible(S,e)); }
function nextEvents(S,n){ const st=stageOf(S.y); return evDefs(st).sort((a,b)=>a.wy-b.wy).filter(e=>e.wy>=S.wy && (eligible(S,e)||e.open||!e.need)).slice(0,n||3); }
function eligible(S,e){
  if(e.cond && !e.cond(S)) return false;
  if(e.need && !S.flags[e.need]) return false;
  if(e.races) return e.races.some(r=>raceEligible(S,r));
  return true;
}
function raceEligible(S,r){ if(r.need && !S.flags[r.need+":"+r.ev]) return false; if(r.needStd && !(S.pb[r.ev]&&S.pb[r.ev].t<=r.std+25)) return false; return true; }

/* field builders (array of rival times) */
function buildField(S,r){
  const st=stageOf(S.y);
  if(r.kind==="nat") return fieldNat(r.ev,st,r.share,r.N-1,r.season);
  if(r.kind==="rank") return fieldRank(r.tab,r.N-1);
  if(r.kind==="open"){ const a=[]; for(let i=1;i<r.N;i++){ const rr=Math.exp(Math.log(r.lo)+rnd()*(Math.log(r.hi)-Math.log(r.lo))); a.push(noisy(natTime(r.ev,st,rr)*(r.season||1))); } return a.sort((x,y)=>x-y); }
  if(r.kind==="list"){ const l=fieldList(r.list); l.splice(Math.floor(rnd()*l.length),1); return l; }
  throw new Error(r.kind);
}
function mkRows(field,pt,ev){ const rows=field.map(t=>({name:rivalName(),t,team:schoolName(STAGEOFF)})); rows.push({name:"(あなた)",t:pt,player:true}); rows.sort((a,b)=>a.t-b.t); rows.forEach((r,i)=>r.rank=i+1); return rows; }
let STAGEOFF=0;
function raceOne(S,evDef,r,instr,title){
  STAGEOFF=stageOf(S.y);
  const field=buildField(S,r);
  const res=runRace(S,r.ev,instr,{heat:title==="予選"});
  const rows=mkRows(field,res.t,r.ev); rows.forEach(x=>{ if(x.player){ x.name=S.name; x.team=S.team.name; } });
  const me=rows.find(x=>x.player);
  const pbMsg=setPB(S,r.ev,res.t,evDef.name);
  return {title:`${evDef.name} 男子${EVNAME[r.ev]} ${title||"決勝"}`,ev:r.ev,rows,rank:me.rank,t:res.t,feel:res.feel,pbMsg,anim:(r.ev==="half"||r.ev==="full")?"road":"track"};
}
function heatOf(r){
  if(r.kind==="zenchu1500") return {kind:"rank",ev:"1500",tab:CAL.zenchu1500H,N:45,cut:16};
  if(r.kind==="ih1500") return {kind:"rank",ev:"1500",tab:[[1,222],[12,229],[24,233],[36,238]],N:36,cut:12};
  if(r.preN) return {kind:"nat",ev:r.ev,share:r.share,N:r.preN,season:r.season,cut:12};
  return null;
}
function finalOf(r){
  if(r.kind==="zenchu1500") return {kind:"rank",ev:"1500",tab:CAL.zenchu1500F,N:16};
  if(r.kind==="ih1500") return {kind:"rank",ev:"1500",tab:CAL.ih1500F,N:12};
  return r;
}
function planRaces(S,e,opt){
  opt=opt||{};
  const slots=[];
  if(e.races){
    for(const r of e.races){
      if(!raceEligible(S,r)) continue;
      if(opt.skip&&opt.skip[r.ev]) continue;
      const heat=heatOf(r);
      if(heat){
        const hspec={kind:heat.kind,ev:heat.ev,tab:heat.tab,N:heat.N,share:heat.share,season:heat.season};
        slots.push({type:"track",ev:r.ev,spec:hspec,title:"予選",isHeat:true,cut:heat.cut,src:r});
        slots.push({type:"track",ev:r.ev,spec:finalOf(r),title:"決勝",isFinal:true,src:r});
      } else {
        slots.push({type:"track",ev:r.ev,spec:r,title:r.title||"決勝",src:r});
      }
    }
  } else if(e.team) slots.push({type:"ekiden"});
  else if(e.leg) slots.push({type:"leg"});
  return assignDays(slots);
}
function meetShort(e){
  const id=e&&e.id||""; const n=e&&e.name||"";
  if(id==="jh_zenchu"||/全中/.test(n)) return "全中";
  if(id==="hs_ih"||/インターハイ/.test(n)) return "インターハイ";
  if(id==="hs_ken") return "県総体";
  if(id==="hs_chiku") return "地区総体";
  if(id==="jh_tsushin"||/通信/.test(n)) return "通信陸上";
  if(id==="jh_ken") return "県中学総体";
  if(id==="jh_chiku") return "地区中学総体";
  if(id==="un_east"||/東部インカレ/.test(n)) return "東部インカレ";
  if(id==="un_japan"||/日本インカレ/.test(n)) return "日本インカレ";
  if(id==="pro_jp") return "日本選手権";
  if(id==="pro_kiroku"||id==="un_kiroku1"||/記録会/.test(n)) return "記録会";
  return n.replace(/（.*?）/g,"").slice(0,12)||"大会";
}
function assignDays(slots){
  const evs=[...new Set(slots.filter(s=>s.type==="track"&&s.ev).map(s=>s.ev))];
  evs.sort((a,b)=>evKm(a)-evKm(b)); // shorter event first (1500 → 3000/5000, 5000 → 10000)
  const dayOf={}; evs.forEach((ev,i)=>{ dayOf[ev]=i+1; });
  const n=evs.length;
  const ordered=n>1?evs.flatMap(ev=>slots.filter(s=>s.ev===ev)).concat(slots.filter(s=>!s.ev)):slots.slice();
  ordered.forEach(s=>{ s.day=s.ev?(dayOf[s.ev]||1):1; s.dayCount=Math.max(1,n); });
  return ordered;
}
/* Overnight recovery between meet days. restDay (yasumiire) is -24 fatigue; a night at a
 * championship is sleep and light walking, not a full rest day, so we take half of that: -12.
 * Enough to feel 「少し疲れが抜けた」 without wiping a hard day-1 (a 飛ばせ 予選+決勝 often
 * leaves the 40s–60s). 調子 and body state are recomputed from the new fatigue. */
const NIGHT_FAT=12;
function overnight(S){
  const before={fat:S.fat,cond:condLabel(S),body:bodyState(S).label};
  S.fat=clamp(S.fat-NIGHT_FAT,0,200);
  if(S.c22>0) S.c22=Math.max(0,S.c22-3);
  else if(S.c22<0) S.c22=Math.min(0,S.c22+2);
  if(S.h18>119){ S.injD=Math.max(0,(S.injD||0)-1); if(S.injD<1){ S.h18=110; S.injD=0; addLog(S,"故障から復帰した。"); } }
  const body=updateBody(S,true);
  return {before, fat:S.fat, dropped:before.fat-S.fat, cond:condLabel(S), body:body.label, msg:"一夜明けて少し疲れが抜けた"};
}
function maybeOvernight(S,slots,i,out){
  if(i<=0) return null;
  const prev=slots[i-1], cur=slots[i];
  if(!(cur&&cur.dayCount>1&&cur.day>(prev&&prev.day||1))) return null;
  const night=overnight(S);
  out.nights=out.nights||[]; out.nights.push(night);
  out.msgs.push(night.msg);
  return night;
}
function runSlot(S,e,slot,instr,out,opt){
  opt=opt||{}; out=out||{event:e,results:[],msgs:[]};
  if(slot.type==="ekiden"){ const R=teamEkiden(S,e,Object.assign({},opt,{instr})); out.results.push(R); return R; }
  if(slot.type==="leg"){ const R=legRace(S,e,instr); out.results.push(R); return R; }
  if(slot.isFinal){
    const heat=out.results.filter(x=>x.ev===slot.ev && /予選/.test(x.title||"")).pop();
    if(!heat || heat.rank>heat.cut) return null;
  }
  const R=raceOne(S,e,slot.spec,instr,slot.title);
  if(slot.isHeat){
    R.cut=slot.cut;
    if(R.rank<=slot.cut) R.note=`決勝進出（${R.rank}位/${slot.cut}名通過）`;
    else { R.note=`予選敗退（決勝ライン${slot.cut}位）`; out.msgs.push(`${EVNAME[slot.ev]}は予選敗退…`); }
  }
  out.results.push(R);
  if(!slot.isHeat) afterRace(S,e,slot.src,R,out);
  return R;
}
function runEvent(S,e,opt){
  opt=opt||{}; const instr0=opt.instr||0; const out={event:e,results:[],msgs:[],nights:[]};
  const slots=planRaces(S,e,opt);
  for(let i=0;i<slots.length;i++){
    maybeOvernight(S,slots,i,out);
    const instr=(opt.instrs&&opt.instrs[i]!=null)?opt.instrs[i]:instr0;
    runSlot(S,e,slots[i],instr,out,opt);
  }
  out.results.forEach(R=>{ if(R.pbMsg) out.msgs.push(`${EVNAME[R.ev]||""} ${fmt(R.t,R.ev)} ${R.pbMsg}`); });
  if(e.id==="pro_world"){ S.worldDone=true; S.flags.world=false; }
  S.history.push({y:S.y,wy:S.wy,grade:gradeLabel(S),event:e.name,res:out.results.map(R=>({title:R.title,rank:R.rank,n:R.rows.length,t:R.t,ev:R.ev,team:R.teamRank}))});
  return out;
}
function afterRace(S,e,r,R,out){
  const nm=EVNAME[r.ev];
  if(r.adv){ if(R.rank<=r.adv){ S.flags[r.flag+":"+r.ev]=true; S.flags[r.flag]=true; out.msgs.push(`${nm} ${R.rank}位 → ${({ken:"県総体",chiku1500:"地区大会",chiku5000:"地区大会",ih1500:"インターハイ",ih5000:"インターハイ"})[r.flag]||"次の大会"}出場決定！`); } else out.msgs.push(`${nm} ${R.rank}位（通過ライン${r.adv}位）`); }
  if(r.std){ if(R.t<=r.std){ if(e.id.startsWith("jh")&&!S.flags["zenchu:"+r.ev]){ S.flags["zenchu:"+r.ev]=true; S.flags.zenchu=true; out.msgs.push(`🎉 全中参加標準記録 突破！（${nm} ${fmt(r.std)}）`); } } }
  if(r.win==="zenchu" && R.rank===1 && !S.flags["zenchu:"+r.ev]){ S.flags["zenchu:"+r.ev]=true; S.flags.zenchu=true; out.msgs.push(`県優勝！推薦枠で全中出場決定（${nm}）`); }
  if(r.win2==="world" && R.rank<=2){ S.flags.world=true; S.worldDone=false; S.titles.push(`${gradeLabel(S)} 世界陸上 マラソン日本代表`); out.msgs.push("🇯🇵 世界陸上の日本代表に内定！"); }
  if(R.rank===1){ const t=`${e.name} ${nm} 優勝`; if(e.level!=="記録会"){ S.titles.push(`${gradeLabel(S)} ${t}`); addLog(S,`🏆 ${t}`);} }
  else if(e.big && R.rank<=8 && !R.title.includes("予選")) { S.titles.push(`${gradeLabel(S)} ${e.name} ${nm} ${R.rank}位入賞`); addLog(S,`${e.name} ${nm} ${R.rank}位入賞`); }
  // selection for 都道府県駅伝 (January)
  const st=stageOf(S.y);
  if(st===0 && ((S.pb["3000"]&&S.pb["3000"].t<=545)||(S.pb["1500"]&&S.pb["1500"].t<=253)) && S.y>=1) S.flags.todo=true;
  if(st===1 && S.pb["5000"]&&S.pb["5000"].t<=868) S.flags.todo=true;
}

/* ---------------------------------------------------------------- ekiden */
const COURSES={
  jhPref:{legs:[3,3,3,3,3,3],tab:CAL.jhEkidenPref,N:40,ace:0,adv:1,flag:"zenEki",title:"県中学駅伝（6区間18km）"},
  jhNat:{legs:[3,3,3,3,3,3],tab:CAL.jhEkidenNat,N:48,ace:0,title:"全国中学校駅伝（6区間18km）"},
  hsPref:{legs:[10,3,8.1075,8.0875,3,5,5],tab:CAL.hsEkidenPref,N:40,ace:0,adv:1,flag:"miyako",title:"県高校駅伝（7区間42.195km）"},
  hsNat:{legs:[10,3,8.1075,8.0875,3,5,5],tab:CAL.hsEkidenNat,N:58,ace:0,title:"全国高校駅伝 都大路（7区間42.195km）"},
  hagoneQ:{legs:"half",tab:CAL.hagoneQ,N:42,adv:10,flag:"hagone",title:"HAGONE駅伝 予選会（ハーフ・上位10名合計）"},
  hagone:{legs:[21.3,23.1,21.4,20.9,20.8,20.8,21.3,21.4,23.1,23.0],tab:CAL.hagone,N:21,ace:1,seedLine:10,title:"新春 HAGONE駅伝（10区間217.1km）"},
  newyear:{legs:[12.3,21.9,15.4,7.6,15.9,11.2,15.6],tab:CAL.newyear,N:37,ace:1,title:"元日 全日本実業団駅伝（7区間100km）"}
};

/* Split a rival team's total so the ace leg is faster than a plain Riegel
 * share of the total. 都大路 2025: winning total 2:00:36, 1区 区間賞 28:20
 * (equal-split 1区 would be ~29:26). Short legs are a little slower (younger / reserve runners). */
function yearInStage(S){ const st=stageOf(S.y); return st===0?S.y:st===1?S.y-3:st===2?S.y-6:S.y-10; }
function splitRivalLegs(C,tot){
  const legs=C.legs, ace=C.ace||0;
  const share=legs.map(d=>Math.pow(d,1.06)); const sum=share.reduce((a,b)=>a+b,0);
  const allEq=legs.every(d=>Math.abs(d-legs[0])<0.25);
  const maxD=Math.max.apply(null,legs);
  const bias=legs.map((d,i)=>{
    if(i===ace) return allEq?0.91:0.95; // equal-length courses: bigger ace gap
    if(d<=maxD*0.4) return 1.02;
    return 1.0;
  });
  let lg=share.map((sh,i)=>tot*sh/sum*bias[i]*(1+gauss()*0.012));
  const s2=lg.reduce((a,b)=>a+b,0);
  return lg.map(x=>x*tot/s2);
}
/* Coach assigns the leg from ability vs teammates. Freshmen do not get the
 * ace leg unless they are clearly the best on the team. opt.leg is ignored
 * (kept only so old saves / tests do not break). */
function assignLeg(S,C,opt){
  if(opt&&opt.forceAssign) return opt.forceAssign;
  const tm=S.team, st=stageOf(S.y), sd=st===0?60:40;
  const myS=(S.stat.spd+S.stat.sta+S.stat.men)/3;
  const legs=C.legs, n=legs.length, ace=C.ace||0;
  const squadN=n+2;
  const mates=[]; for(let i=0;i<squadN-1;i++) mates.push(tm.mean+gauss()*sd);
  const better=mates.filter(s=>s>myS).length; // 0 = best on the squad
  const order=legs.map((d,i)=>({i,d,ace:i===ace?1:0})).sort((a,b)=>b.ace-a.ace || b.d-a.d || a.i-b.i);
  if(opt&&opt.forceLeg!=null&&opt.forceLeg>=0&&opt.forceLeg<n){
    const aceTag=opt.forceLeg===ace?"・エース区間":"";
    return {selected:true,leg:opt.forceLeg,mates:mates.slice(0,n),msg:`監督：今の実力を見て、${opt.forceLeg+1}区（${legs[opt.forceLeg]}km）${aceTag}を任せる。しっかり走ってこい。`};
  }
  const selected = st>=2 || better<n;
  if(!selected){
    return {selected:false, leg:ace, mates:mates.slice(0,n), msg:"監督：今回はメンバーから外す。沿道でチームを支えろ。"};
  }
  const y=yearInStage(S);
  const bestMate=mates.reduce((a,b)=>Math.max(a,b),-1e9);
  const clearlyBest=myS>bestMate+0.35*sd;
  let slot;
  const canAce = better===0 && (st>=2 || y>=2 || (y===1 && myS>=bestMate) || (y===0 && clearlyBest));
  if(canAce) slot=0;
  else if(better===0) slot=1; // best, but still a freshman: next-most important leg
  else {
    const start=(y===0 && !clearlyBest)?Math.max(1,Math.floor(order.length/2)):1;
    slot=Math.min(order.length-1, start+Math.max(0,better-1));
  }
  const leg=order[slot].i;
  const aceTag=leg===ace?"・エース区間":"";
  const msg=`監督：今の実力を見て、${leg+1}区（${legs[leg]}km）${aceTag}を任せる。しっかり走ってこい。`;
  const others=mates.slice().sort((a,b)=>b-a); // best teammates first
  const remain=order.filter(o=>o.i!==leg).map(o=>o.i);
  const mateByLeg=legs.map(()=>tm.mean);
  mateByLeg[leg]=myS;
  remain.forEach((li,k)=>{ if(others[k]!=null) mateByLeg[li]=others[k]; });
  return {selected:true, leg, mates:mateByLeg, msg};
}
function teamEkiden(S,e,opt){
  STAGEOFF=stageOf(S.y);
  const C=COURSES[e.team]; const instr=opt.instr||0; const tm=S.team; const sd=STAGEOFF===0?60:40;
  if(C.legs==="half"){ // 予選会: individual half, team = top10 sum
    const r=runRace(S,"half",instr); const mates=[]; for(let i=0;i<11;i++){ const s=tm.mean+gauss()*sd; mates.push(roadTime(21.0975,s,s,s)*(1.0+rnd()*0.02)); }
    const all=mates.concat([r.t]).sort((a,b)=>a-b); const tot=all.slice(0,10).reduce((a,b)=>a+b,0);
    const rivals=[]; for(let i=1;i<C.N;i++) rivals.push(noisy(Qi(C.tab,i),0.005));
    const rows=rivals.map(t=>({name:schoolName(2),t})); rows.push({name:tm.name,t:tot,player:true}); rows.sort((a,b)=>a.t-b.t); rows.forEach((x,i)=>x.rank=i+1);
    const me=rows.find(x=>x.player); const indRank=1+Math.floor(Math.max(0,(r.t-3720)/3.2)); const pbm=setPB(S,"half",r.t,e.name);
    const msgs=[]; if(me.rank<=C.adv){ S.flags.hagone=true; msgs.push(`チーム ${me.rank}位通過！ HAGONE駅伝 出場決定！`);} else msgs.push(`チーム ${me.rank}位… 予選落ち（通過は10位まで）`);
    return {title:C.title,ev:"half",rows,rank:indRank,teamRank:me.rank,t:r.t,feel:r.feel,pbMsg:pbm,anim:"road",note:`個人 推定${indRank}位 / チーム ${me.rank}位`,teamMsgs:msgs};
  }
  const asg=assignLeg(S,C,opt);
  const selected=asg.selected; const myLeg=asg.leg;
  const legs=C.legs;
  // my team (teammate times already rolled in assignLeg when present)
  const myLegs=legs.map((d,i)=>{ const s=(asg.mates&&asg.mates[i]!=null)?asg.mates[i]:(tm.mean+gauss()*sd); return roadTime(d,s,s,s)*(1+rnd()*0.01); });
  let pr=null; if(selected){ pr=runRace(S,"road"+legs[myLeg],instr); myLegs[myLeg]=pr.t; }
  const myTot=myLegs.reduce((a,b)=>a+b,0);
  // rivals: ace legs are run by each team's ace, so they are faster than a
  // plain Riegel split of the team total (see splitRivalLegs / NOTES.md).
  const teams=[]; for(let i=1;i<C.N;i++){ const tot=noisy(Qi(C.tab,i),0.006); const lg=splitRivalLegs(C,tot); teams.push({name:STAGEOFF===3?schoolName(3):schoolName(STAGEOFF),tot,legs:lg}); }
  teams.push({name:tm.name,tot:myTot,legs:myLegs,player:true});
  teams.sort((a,b)=>a.tot-b.tot); teams.forEach((t,i)=>t.rank=i+1);
  const me=teams.find(t=>t.player);
  const lag=selected?myLeg:(C.ace||0);
  const legOrder=teams.slice().sort((a,b)=>a.legs[lag]-b.legs[lag]); const legRank=selected?legOrder.indexOf(me)+1:null;
  const rows=teams.map(t=>({name:t.name,t:t.tot,player:t.player,rank:t.rank}));
  const msgs=[];
  if(asg.msg) msgs.push(asg.msg);
  if(!selected) msgs.push("今回はメンバー外…チームを応援した。");
  else { msgs.push(`${myLeg+1}区（${legs[myLeg]}km） 区間${legRank}位 ${fmt(myLegs[myLeg],"road")}`); if(legRank===1){ S.titles.push(`${gradeLabel(S)} ${e.name} ${myLeg+1}区 区間賞`); addLog(S,`🏅 ${e.name} ${myLeg+1}区 区間賞！`);} }
  if(C.adv){ if(me.rank<=C.adv){ S.flags[C.flag]=true; msgs.push(`チーム優勝！ 全国大会へ！`);} else msgs.push(`チーム ${me.rank}位（全国は優勝校のみ）`); }
  if(C.seedLine){ tm.seed = me.rank<=C.seedLine; msgs.push(me.rank<=C.seedLine?`チーム ${me.rank}位 シード権獲得！`:`チーム ${me.rank}位 シード落ち（来年は予選会から）`); }
  if(me.rank===1){ S.titles.push(`${gradeLabel(S)} ${e.name} 総合優勝`); addLog(S,`🏆 ${e.name} 総合優勝！`); }
  let anim=null;
  if(selected){ const before=t=>t.legs.slice(0,myLeg).reduce((a,b)=>a+b,0); anim={dist:legs[myLeg]*1000,runners:teams.map(t=>({name:t.name,start:before(t),dur:t.legs[myLeg],player:!!t.player})),legLabel:`${myLeg+1}区`}; }
  return {title:C.title,ev:"road",kind:"ekiden",rows,rank:legRank,teamRank:me.rank,t:selected?myLegs[myLeg]:null,feel:pr?pr.feel:"",pbMsg:"",anim:selected?"ekiden":null,roadSpec:anim,teamMsgs:msgs,legRank,myLeg,legs,coachMsg:asg.msg,selected};
}
function legRace(S,e,instr){
  STAGEOFF=stageOf(S.y);
  const L=e.leg; const st=STAGEOFF; const tab=st===0?RANKQ.prefLegJH:st===1?RANKQ.prefLegHS:RANKQ.prefLegPro;
  const r=runRace(S,"road"+L.km,instr); const field=fieldRank(tab,46);
  const rows=field.map(t=>({name:rivalName(),team:pick(PREFS),t})); rows.push({name:S.name,team:S.pref,t:r.t,player:true}); rows.sort((a,b)=>a.t-b.t); rows.forEach((x,i)=>x.rank=i+1);
  const me=rows.find(x=>x.player); const msgs=[`${S.pref}代表 ${L.legName} 区間${me.rank}位`];
  if(me.rank===1){ S.titles.push(`${gradeLabel(S)} ${e.name} 区間賞`); addLog(S,`🏅 ${e.name} 区間賞！`); }
  return {title:`${e.name} ${L.legName}`,ev:"road",rows,rank:me.rank,t:r.t,feel:r.feel,pbMsg:"",anim:"road",teamMsgs:msgs,roadSpec:{dist:L.km*1000,runners:rows.map(x=>({name:x.player?S.name:x.team,start:0,dur:x.t,player:!!x.player}))}};
}

/* ---------------------------------------------------------------- week loop */
function doWeek(S,menu){
  const evs=eventsThisWeek(S);
  const days=evs.length?4:6;
  const before={spd:S.stat.spd,sta:S.stat.sta,men:S.stat.men,fat:S.fat};
  for(let d=0;d<days;d++) trainDay(S,S.h18>119?"rehab":menu);
  restDay(S);
  const body=updateBody(S);
  const gain={}; KEYS.forEach(kk=>gain[kk]=S.stat[kk]-before[kk]);
  return {events:evs,gain,fatD:S.fat-before.fat,body};
}
function endWeek(S){
  S.wy++; const msgs=[];
  if(S.wy>=48){ S.wy=0; S.y++; const keepW=S.flags.world; S.flags={}; if(keepW&&!S.worldDone) S.flags.world=true; const st=stageOf(S.y), prev=stageOf(S.y-1);
    if(st!==prev) msgs.push({type:"stage",from:prev,to:st});
    else msgs.push({type:"year"});
    if(st===3 && age(S)>=36.4) msgs.push({type:"retire",forced:true});
  }
  return msgs;
}
function offers(S,to){
  const P=ev=>S.pb[ev]?S.pb[ev].t:1e9; const tl=S.titles.join(" ");
  const list=[];
  if(to===1){ const b=Math.min(P("3000"),conv3000(P("1500"))); 
    if(b<=530||/全中.*(優勝|入賞)/.test(tl)) list.push({tier:"S",label:"全国屈指の強豪私立（都大路常連）"});
    if(b<=556) list.push({tier:"A",label:"県内の駅伝強豪校"});
    list.push({tier:"B",label:"地元の公立高校（陸上部あり）"}); if(b>600) list.push({tier:"C",label:"部員の少ない公立高校"}); }
  if(to===2){ const b=P("5000"); 
    if(b<=840||/インターハイ.*(優勝|入賞)/.test(tl)) list.push({tier:"S",label:"HAGONE優勝候補の名門大学（スポーツ推薦）"});
    if(b<=865) list.push({tier:"A",label:"シード常連の中堅大学"});
    if(b<=900) list.push({tier:"B",label:"予選会突破を狙う大学"}); list.push({tier:"C",label:"新興・一般入部の大学"}); }
  if(to===3){ const b=Math.min(P("10000"),P("5000")*2.08); 
    if(b<=1690||/HAGONE.*区間賞|インカレ.*優勝/.test(tl)) list.push({tier:"S",label:"元日駅伝優勝候補の名門実業団"});
    if(b<=1730) list.push({tier:"A",label:"上位常連の実業団"});
    list.push({tier:"B",label:"中堅実業団"}); list.push({tier:"C",label:"市民ランナーとクラブチームで競技継続"}); }
  return list;
}
function enterStage(S,to,tier){ S.team=makeTeam(S,to,tier); if(to===2) S.team.seed=(tier==="S"||tier==="A"); addLog(S,`${STAGES[to].name}スタート：${S.team.name}（チーム力${tier}）に入った。`);
  const hint=growthHint(S,to); if(hint){ addLog(S,hint); S.lastHint=hint; } }
function retire(S,why){ S.retired=true; S.over=true; addLog(S,`現役引退。${why||""}`); }
function careerScore(S){ let sc=0; S.titles.forEach(t=>{ sc+= /世界/.test(t)?500:/優勝|区間賞/.test(t)?(/全国|全中|インターハイ|HAGONE|日本選手権|元日|都大路|インカレ|代表/.test(t)?120:40):30; }); Object.keys(S.pb).forEach(k=>sc+=10); return sc; }
function nationalRank(S,ev){ // estimated ranking of current PB vs research tables (JH 1500 / HS 1500,5000)
  const st=stageOf(S.y); const pb=S.pb[ev]; if(!pb) return null; let tab=null;
  if(st===0&&ev==="1500") tab=CAL.jh1500; if(st===1&&ev==="1500") tab=CAL.hs1500; if(st===1&&ev==="5000") tab=CAL.hs5000;
  if(st===0&&ev==="3000") tab=CAL.jh1500.map(([r,t])=>[r,conv3000(t)]);
  if(!tab) return null; let lo=1,hi=20000; for(let i=0;i<40;i++){ const m=Math.sqrt(lo*hi); if(Qi(tab,m)<pb.t) lo=m; else hi=m; } return Math.max(1,Math.round(lo));
}

/* ---------------------------------------------------------------- simple auto-coach (used by the 「おまかせ」 button and by tests) */
function autoMenu(S){
  if(S.h18>119) return "rehab";
  const evs=eventsThisWeek(S); const nextEv=evDefs(stageOf(S.y)).find(e=>e.wy>S.wy&&e.wy<=S.wy+1&&eligible(S,e));
  if(evs.length || nextEv){ if(S.fat>25) return "adjust"; }
  if(S.fat>75) return "rest";
  if(S.fat>55) return "adjust";
  // train the weakest stat relative to its cap; pick highest level that keeps berut moderate
  const st=stageOf(S.y); const weights=st===0?{spd:1.0,sta:1.0,men:0.85}:st===1?{spd:0.95,sta:1.0,men:0.85}:{spd:0.85,sta:1.05,men:0.9};
  let best=null,bv=-1e9; KEYS.forEach((kk,ci)=>{ const g=(cap(S,kk)-S.stat[kk])*weights[kk]; if(g>bv){bv=g;best=ci;} });
  const key=KEYS[best]; const gap=cap(S,key)-S.stat[key];
  const lvl=clamp(Math.round((S.stat[key]-(cap(S,key)-220)+120)/100),0,3);
  return best*4+lvl+1;
}

const API={seed,rnd,newGame,doWeek,endWeek,eventsThisWeek,nextEvents,runEvent,planRaces,runSlot,overnight,meetShort,offers,enterStage,retire,careerScore,autoMenu,GROWTH,growthOf,ensureGrowth,rollGrowth,growthHint,ageOff,stageMult,interpOff,
  cap,age,stageOf,gradeLabel,weekLabel,monthOf,disp,rankLetter,STAT_LABELS,gradesOf,gradesLine,condition,condLabel,bodyState,bodyScore,updateBody,BODY,INTENT,predict,fmt,EVNAME,STAGES,PERSONALITY,PERS_DESC,ORIG,PREFS,blockOf,
  CAL,RANKQ,FORM,baseTime,_fieldRank:fieldRank,_fieldList:fieldList,_fieldNat:fieldNat,roadTime,nationalRank,COURSES,evDefs,KEYS,injPen,STD,assignLeg,splitRivalLegs,yearInStage,trainDay,menuFatigue,runRace,HEAT_FAT,planRaces,runSlot,heatOf,overnight,maybeOvernight,assignDays,meetShort,NIGHT_FAT};
if(typeof module!=="undefined") module.exports=API; else root.CR=API;
})(this);
