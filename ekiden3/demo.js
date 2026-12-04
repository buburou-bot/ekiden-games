// Design preview: feeds recorded game data into the graphics layer without running the game.
(function(){
  const Q=new URLSearchParams(location.search), d=Q.get("demo");
  const names="刷幌学大,注京大,寛島大,芯州大,荷文理大,陶農大,竿学大,卓大,課奈川大,第東大,巡天堂大,服岡大,巻学大,菜良産大,藍工大,糖北学大,尼潟大,発海教大,複山大,Tokyo大".split(",");
  const legs=[2106,2144,2121,2179,2168,2181,2214,2182,2191,2232,2232,2231,2251,2324,2277,2264,2257,2265,2357,2250];
  const prev=[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0];
  const teams=names.map((n,i)=>({n,leg:legs[i],cum:legs[i]+prev[i]+(i*7)%40,lrank:0,rank:0}));
  const order=teams.map((t,i)=>[t.cum,i]).sort((a,b)=>a[0]-b[0]); order.forEach((o,k)=>{teams[o[1]].rank=k+1;teams[o[1]].lrank=k+1;});
  if(d==="ekiden"||d==="title"){
    EkidenFX.setTheme(d==="title"?"title":"ekiden");
    if(d==="ekiden") window.ekidenHook({f:185,kind:"ekiden",leg:1,legs:8,n:20,player:20,school:"Tokyo大",title:"２部（仮）駅伝",dist:12,teams});
  } else if(d==="meet"||d==="half"){
    const R=[];let seed=3;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
    const nm="ウラ タチカワ アイザワ マエダ マツミ ナリタ ナガセ ニシザワ カワイ キサラギ ヒジカタ ヤマダ オオクラ ツカモト テラサキ サクライ カツラギ イソマツ フジタ コノエ マカベ カザマ サワキ ミズモト".split(" ");
    for(let i=0;i<24;i++){ const base=d==="half"?3580+rnd()*180:24000+rnd()*900; R.push({a:nm[i],b:"",t:Math.round(base),i:i+1}); }
    EkidenFX.setTheme("meet");
    window.ekidenHook(d==="half"?{f:101,kind:"meet",ev:104,takiai:"記録会　ハーフ",runners:R}:{f:101,kind:"meet",ev:101,takiai:"記録会　　　1500m",runners:R});
  } else if(d){ EkidenFX.setTheme(d); }
})();
