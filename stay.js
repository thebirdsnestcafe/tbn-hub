"use strict";
/* ---- Back and Save stay on the screen ----
   On the check pages, once the title has scrolled away a slim bar holds Back, the page's name and, for the fridges, how many are left.
   Save already sits at the bottom. When a phone's keyboard comes up it is lifted above it, so it can be pressed half way through. */
const Stay=(()=>{
  const root=document.documentElement, phone=window.visualViewport, topBar=()=>document.querySelector(".top"); let bar=null, crumb=null;
  const height=()=>{ const t=topBar(), h=t?t.offsetHeight:0; root.style.setProperty("--stuck",h+"px"); return h; };
  /* The bar shows as soon as the page's own Back button starts to go under the top of HQ. The one in the bar is for fingers and mice: a screen reader or a keyboard still has just the one Back, at the top of the page. */
  function look(){ if(!bar||!bar.isConnected) return; const on=crumb.querySelector(".back").getBoundingClientRect().top<height(); bar.classList.toggle("on",on); }
  /* After every draw */
  function put(){
    bar=crumb=null; if(S.gate||S.tab!=="today") return look(); crumb=document.querySelector("#main .crumb"); if(!crumb) return;
    const back=crumb.querySelector(".back"), count=document.querySelector("#main .frcount");
    bar=el("div",{class:"stay"},el("div",{class:"stayin"},el("button",{class:"stayb",type:"button",tabindex:"-1","aria-hidden":"true",text:"‹",onclick:()=>back.click()}),el("span",{class:"stayt","aria-hidden":"true",text:crumb.querySelector("h2").textContent}),count&&el("span",{class:"stayn","aria-hidden":"true"})));
    crumb.after(bar); tell(); look();
  }
  /* The fridge page's count, copied into the bar */
  function tell(){ const c=document.querySelector("#main .frcount"), n=bar&&bar.querySelector(".stayn"); if(c&&n){ n.textContent=c.dataset.short||c.textContent; n.classList.toggle("ok",c.classList.contains("ok")); } }
  /* How much of the bottom of the page a phone's keyboard is covering. Small changes are only the address bar coming and going. */
  function keys(){ const k=phone&&phone.scale<1.05?Math.round(window.innerHeight-phone.height-phone.offsetTop):0, up=k>120; root.classList.toggle("keys",up); root.style.setProperty("--keys",(up?k:0)+"px"); }
  window.addEventListener("scroll",look,{passive:true}); window.addEventListener("resize",look);
  if(window.ResizeObserver&&topBar()) new ResizeObserver(look).observe(topBar());
  if(phone){ phone.addEventListener("resize",keys); phone.addEventListener("scroll",keys); }
  return {put,tell};
})();
