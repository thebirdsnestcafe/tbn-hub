"use strict";
/* ---- The kitchen sheet: a blank paper sheet chefs print and fill in for a new dish. The filled-in ones are costed outside HQ, so nothing is stored here. ---- */
const Sheets=(()=>{
  function print(){
    openDlg("Kitchen sheet",[el("p",{class:"noprint",text:"Use one for each part of the dish, such as the chicken or the dressing, then one for the finished plate."}),el("img",{class:"ksheet",src:"kitchen-sheet.png",alt:"A blank kitchen recipe sheet, with room for ingredients, weights, how much it makes, the method and allergens",width:"1240",height:"1754"})],
      [el("button",{class:"btn",type:"button",text:"Print",onclick:()=>window.print()}),el("a",{class:"btn ghost",href:"kitchen-sheet.pdf",download:"Kitchen recipe sheet.pdf",text:"Save as a PDF"}),el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})],true);
  }
  const button=()=>btnTo("Print the kitchen sheet",print);
  const card=()=>el("section",{class:"card pad1"},el("div",{class:"cardh"},el("h3",{text:"Trying a new dish?"})),el("div",{class:"in stack"},el("p",{text:"Print the kitchen sheet and write down what goes in, how much it weighs and how much it makes. Then give it to "+(S.me.priceNames||"a director")+" to cost."}),el("div",{class:"bar"},button())));
  return {card,button};
})();
