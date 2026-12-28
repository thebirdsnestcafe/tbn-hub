/* The café's own drawings. They only show when something is finished, empty or opening.
   Never next to allergens, temperatures or warnings, and always beside words that say the same thing, so nothing is lost without them. */
const Art=(()=>{
  const SIZE={"art-bench":[218,300],"art-bowl":[340,332],"art-ok":[168,300],"art-ride":[287,300],"art-run":[340,294],"art-sip":[238,300],"art-skate":[340,234],"art-two":[300,276],thumb:[360,202]};
  const img=n=>el("img",{class:"drawing "+n,src:n+".png",alt:"",width:String(SIZE[n][0]),height:String(SIZE[n][1])});
  /* An empty list, with a drawing beside the words */
  const row=(n,t)=>el("div",{class:"empty drawn"},img(n),el("span",{text:t}));
  return {img,row,names:Object.keys(SIZE)};
})();
