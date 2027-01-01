/* The café's own drawings. They only show when something is finished, empty or opening.
   Never next to allergens, temperatures or warnings, and always beside words that say the same thing, so nothing is lost without them. */
const Art=(()=>{
  const SIZE={"art-bench":[218,300],"art-bowl":[340,332],"art-ok":[168,300],"art-ride":[401,420],"art-run":[340,294],"art-sip":[238,300],"art-skate":[460,317],"art-two":[300,276],"art-cap":[300,262],"art-vibes":[294,300],"art-mug":[337,420],"art-fly":[460,405],"art-sit":[272,420],"art-cup":[420,401],"art-bread":[318,420],thumb:[360,202]};
  const img=n=>el("img",{class:"drawing "+n,src:n+".png",alt:"",width:String(SIZE[n][0]),height:String(SIZE[n][1])});
  /* An empty list, with a drawing beside the words */
  const row=(n,t)=>el("div",{class:"empty drawn"},img(n),el("span",{text:t}));
  /* The drawing beside a page's title, each chosen for what it shows:
     two: the two of us, so the team. bread: carrying a baguette, so orders. ride: on the way here, so suppliers and deliveries. run: busy. mug: the eye on the mug keeps an eye on stock. cap: a squawk, or a portrait.
     skate: the little one learning from the big one. fly and vibes: Good Vibes. cup: in a pot, or asleep. sip: a drink out. bench and sit: sat down to wait or to look back. bowl: a holiday. ok: it balances.
     Pages about allergens, recipes, temperatures, checks, waste, problems, inspections, equipment, lessons, absence, HR papers and insurance, urgent notices, and pages that open with warnings (Overview, Documents), are left out on purpose. */
  const TOP={kit:"bowl",todos:"run",requests:"sit",ideas:"two",glitches:"cap",social:"vibes",reviews:"fly",treats:"sip",night:"ride",weekcount:"mug",orders:"mug",suppliers:"ride",prices:"bread",bills:"ride",rota:"two",hours:"bench",roles:"run",holiday:"bowl",leave:"bowl",people:"cap",starters:"skate",sales:"run",costs:"sit",pots:"cup",cash:"ok",weekrep:"bench",tips:"sip"};
  /* Pages of big buttons have room for a big one, standing on the top edge of the first button. Not Kitchen, where that button is Allergens */
  const STAND={sunday:"bread",hrhome:"two",more:"mug","area|":"fly","area|order":"ride","area|team":"two","area|biz":"mug","area|hr":"two"};
  /* After every draw. One drawing a page: an empty list that has its own keeps it, and the title goes without. */
  function top(){ if(S.gate||RecipePage.on()||S.tab==="hrhome"&&document.querySelector('#main [data-g="log"]')||S.cat==="due") return; /* never on a recipe, or while HR has something overdue */
    const k=How.key(), main=$("main"), big=STAND[S.tab==="area"?"area|"+(S.cat||""):k], n=big||TOP[k]; if(!n||main.querySelector(".drawing")) return;
    const h=[...main.querySelectorAll("h2")].find(x=>!x.closest(".card,.howcard,details,.sheet,.hello")); if(!h) return;
    const a=h.nextElementSibling, b=a&&a.tagName==="P"&&a.offsetHeight<32?a.nextElementSibling:a; /* one line of words may sit between the title and the buttons */
    if(big&&b&&b.matches(".mftwo")){ h.classList.add("drawnbig"); const i=img("art-"+n); h.append(i); if(a!==b){ h.classList.add("over"); i.style.setProperty("--under",b.offsetTop-h.offsetTop-h.offsetHeight+"px"); } } else { h.classList.add("drawntop"); h.prepend(img("art-"+n)); } }
  return {img,row,top,TOP,STAND,names:Object.keys(SIZE)};
})();
