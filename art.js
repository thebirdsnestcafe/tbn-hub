/* The café's own drawings. They only show when something is finished, empty or opening.
   Never next to allergens, temperatures or warnings, and always beside words that say the same thing, so nothing is lost without them. */
const Art=(()=>{
  const SIZE={"art-bench":[218,300],"art-bowl":[340,332],"art-ok":[168,300],"art-ride":[287,300],"art-run":[340,294],"art-sip":[238,300],"art-skate":[340,234],"art-two":[300,276],"art-cap":[300,262],"art-vibes":[294,300],thumb:[360,202]};
  const img=n=>el("img",{class:"drawing "+n,src:n+".png",alt:"",width:String(SIZE[n][0]),height:String(SIZE[n][1])});
  /* An empty list, with a drawing beside the words */
  const row=(n,t)=>el("div",{class:"empty drawn"},img(n),el("span",{text:t}));
  /* The drawing beside a page's title. Pages about allergens, recipes, temperatures, checks, problems, inspections, equipment, lessons, absence, HR papers and insurance, and pages that open with warnings (Overview, Documents), are left out on purpose. */
  const TOP={todos:"ok",requests:"ride",ideas:"two",glitches:"sip",social:"vibes",reviews:"ok",treats:"sip",board:"skate",kit:"bowl",waste:"bowl",night:"ride",sunday:"run",weekcount:"bench",orders:"sip",suppliers:"ride",prices:"cap",bills:"run",rota:"two",hours:"bench",roles:"two",holiday:"bowl",leave:"bowl",people:"cap",hrhome:"two",starters:"skate",sales:"vibes",costs:"sip",pots:"cap",cash:"ok",weekrep:"bench",tips:"ride"};
  /* After every draw. One drawing a page: an empty list that has its own keeps it, and the title goes without. */
  function top(){ const n=TOP[How.key()], main=$("main"); if(!n||main.querySelector(".drawing")) return;
    const h=[...main.querySelectorAll("h2")].find(x=>!x.closest(".card,.howcard,details,.sheet,.hello")); if(!h) return; h.classList.add("drawntop"); h.prepend(img("art-"+n)); }
  return {img,row,top,TOP,names:Object.keys(SIZE)};
})();
