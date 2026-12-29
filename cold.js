"use strict";
/* ---- Temperatures on a delivery ----
   Two boxes, chilled and frozen, on the delivery question that asks about them. The limits are in shared.js, so the Google half judges them the same way.
   While someone is typing, the answer holds the words in the box and whether it's below zero (cT, cM, fT, fM). Only real numbers are sent. */
const Cold=(()=>{
  const K=["c","f"], AIM={c:"Target: 8°C or colder",f:"Target: −18°C or colder"};
  const minus=(a,k)=>a&&a[k+"M"]!==undefined?a[k+"M"]:a&&typeof a[k]==="number"?a[k]<0:k==="f"; /* a phone's number pad has no minus, so there is a button, and frozen starts below zero */
  const typed=(a,k)=>a&&a[k+"T"]!==undefined?a[k+"T"]:a&&typeof a[k]==="number"?String(Math.abs(a[k])):"";
  const val=(a,k)=>{ const t=typed(a,k), v=t.trim()?degIn(t):null; return v===null?null:Math.round((minus(a,k)&&v>0?-v:v)*10)/10; };
  const warm=a=>K.filter(k=>{ const v=val(a,k); return v!==null&&coldOut(k,v); });
  const keep=(a,s)=>{ const o={}; if(a&&s!=="na") K.forEach(k=>{ if(typed(a,k).trim()){ o[k+"T"]=typed(a,k); o[k+"M"]=minus(a,k); } }); return o; };
  const send=a=>{ const o={}; if(a.s!=="na") K.forEach(k=>{ const v=val(a,k); if(v!==null) o[k]=v; }); return o; };
  /* What still has to be put right before this answer can be saved */
  function bad(id,a){
    const q=ckItems("delivery").find(x=>x.id===id); if(!q||!coldQ(q.text)||a.s==="na") return "";
    for(const k of K){ if(!typed(a,k).trim()) continue; const v=val(a,k); if(v===null) return "Type the temperature of the "+COLD[k].toLowerCase()+" as a number."; if(v<-60||v>100) return "That temperature for the "+COLD[k].toLowerCase()+" doesn’t look right."; }
    if(a.s==="ok"&&K.every(k=>val(a,k)===null)) return "Type the temperature of the chilled or frozen food. If none came, tap Not applicable.";
    return warm(a).length&&!DayGaps.says(a.x)?"Say what you did about the food that was too warm, in words.":"";
  }
  const told=(k,v)=>v===null?AIM[k]:coldOut(k,v)?"Too warm. "+deg(v)+(k==="c"?" is over the 8°C limit. Turn it away, or say what you did. ":" can mean it has started to thaw. Turn it away, or say what you did. ")+AIM[k]:deg(v)+(k==="f"&&v>-18?" is fine to take in. Put it in the freezer straight away. ":" is fine. ")+AIM[k];
  /* get gives the answer as it stands, with whatever else has been typed on it. set keeps the answer without drawing the page again, so the keyboard stays up */
  function boxes(get,set,s){
    const change=o=>{ set(Object.assign({},get(),o)); after(); };
    const did=el("textarea",{maxlength:"400",rows:"2",oninput:e=>change({x:e.target.value})}), didW=el("label",{class:"f",hidden:true},el("span",{text:"What did you do about it?"}),did); did.value=get().x||"";
    const after=()=>{ didW.hidden=s==="fail"||!warm(get()).length; };
    const one=k=>{ const line=el("p",{class:"muted small","aria-live":"polite",id:"cold-"+k}), input=el("input",{type:"text",inputmode:"decimal",autocomplete:"off",maxlength:"10","aria-label":COLD[k]+" temperature, °C","aria-describedby":"cold-"+k,"data-cold":k}); input.value=typed(get(),k);
      const sign=el("button",{class:"frsign",type:"button",onclick:()=>{ change({[k+"M"]:!minus(get(),k),[k+"T"]:input.value}); draw(); input.focus(); }});
      const draw=()=>{ const a=get(), m=minus(a,k), v=val(a,k), out=v!==null&&coldOut(k,v); sign.textContent=m?"−":"+"; sign.setAttribute("aria-label",COLD[k]+": "+(m?"below zero":"above zero")+". Tap to change"); sign.setAttribute("aria-pressed",String(m)); line.classList.toggle("offtarget",out); line.textContent=v===null&&input.value.trim()?"Type a number. "+AIM[k]:told(k,v); };
      input.addEventListener("input",()=>{ let t=input.value; const n=/^\s*[-−]/.test(t); if(n) t=input.value=t.replace(/^\s*[-−]\s*/,""); change(n?{[k+"T"]:t,[k+"M"]:true}:{[k+"T"]:t,[k+"M"]:minus(get(),k)}); draw(); }); draw();
      return el("div",{class:"coldbox"},el("div",{class:"coldn",text:COLD[k]}),el("div",{class:"frin"},sign,input,el("span",{class:"frc","aria-hidden":"true",text:"°C"})),line); };
    const out=[el("p",{class:"small muted",text:"Take the temperature of the warmest one of each. Leave a box blank if none came."}),el("div",{class:"cold"},K.map(one)),didW]; after(); return out;
  }
  const say=a=>coldReads(a).map(r=>r.what.replace(" food","")+" "+deg(r.v)+(r.out?", too warm":"")).join(". ");
  const shown=a=>el("p",{class:"coldsaid"},coldReads(a).map((r,i)=>[i?" · ":"",r.what+" ",el("b",{class:"deg "+(r.out?"fail":"ok"),text:deg(r.v)}),r.out?" too warm":""]).flat());
  return {boxes,keep,send,bad,say,shown};
})();
