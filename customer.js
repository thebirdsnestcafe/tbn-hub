"use strict";
/* ---- What a customer sees after scanning the card ----
   Used by feedback.html, and by HQ to show a director what it looks like. It knows nothing about HQ: ask(body) is how it talks to the server, and is all it's given.
   The treat comes whatever they say. The links to Google and TripAdvisor are shown to everybody, the same way, and never have a treat attached. */
window.Customer=(()=>{
  const ILL=/allerg|anaphyl|epi[- ]?pen|unwell|\bill\b|\bsick|vomit|poison|swell|swollen|\bhives\b|can.?t breathe/i;
  const el=(t,p,...k)=>{ const n=document.createElement(t); for(const a in p||{}){ const v=p[a]; if(v==null||v===false) continue; if(a==="text") n.textContent=v; else if(a.slice(0,2)==="on") n.addEventListener(a.slice(2),v); else n.setAttribute(a,v===true?"":v); } k.flat().filter(Boolean).forEach(x=>n.append(x)); return n; };
  const newId=()=>[...crypto.getRandomValues(new Uint8Array(10))].map(b=>b.toString(16).padStart(2,"0")).join("");
  const WORD=["","Poor","Not great","OK","Good","Brilliant"];
  async function mount(root,ask,key){
    const put=(...k)=>root.replaceChildren(el("img",{class:"cu-logo",src:"logo-stack.png",alt:"The Bird’s Nest Café"}),...k.filter(Boolean)), sorry=(t,again)=>put(el("h1",{text:"Sorry"}),el("p",{role:"alert",text:t}),again&&el("button",{class:"cu-go",type:"button",text:"Try again",onclick:again}));
    const NET="We couldn’t connect. Check your signal and try again.";
    async function start(){
      put(el("p",{text:"One moment…"})); let t; try{ t=await ask({do:"cardOpen",key}); }catch(e){ return sorry(NET,start); } if(!t.ok) return sorry(t.message); form(t);
    }
    function form(t){
      const id=newId(); let stars=0; const word=el("p",{class:"cu-word","aria-live":"polite"}), box=el("div",{class:"cu-stars",role:"group","aria-label":"How did we do, out of 5?"}), say=el("textarea",{id:"cuText",rows:"4",maxlength:"1500"}), mail=el("input",{id:"cuMail",type:"email",maxlength:"120",autocomplete:"email",inputmode:"email",autocapitalize:"none"}), news=el("input",{id:"cuNews",type:"checkbox"}), err=el("p",{class:"cu-err",role:"alert",hidden:true}), ill=el("p",{class:"cu-ill",hidden:true,text:"If someone is having an allergic reaction or is very unwell now, call 999. Please tell one of us too if you’re still here."});
      const draw=()=>{ box.replaceChildren(...[1,2,3,4,5].map(n=>el("button",{type:"button","aria-pressed":String(n===stars),"aria-label":n+" out of 5, "+WORD[n],text:n<=stars?"★":"☆",onclick:()=>{ stars=n; draw(); box.children[n-1].focus(); }}))); word.textContent=WORD[stars]; }; draw();
      say.addEventListener("input",()=>{ ill.hidden=!ILL.test(say.value); }); const bad=(m,n)=>{ err.textContent=m; err.hidden=false; if(n) n.focus(); };
      const go=el("button",{class:"cu-go",type:"button",text:"Send",onclick:async()=>{
        err.hidden=true; const m=mail.value.trim(); if(!stars) return bad("Please pick some stars first.",box.children[0]); if(m&&!/^\S+@\S+\.\S+$/.test(m)) return bad("That email doesn’t look right. Please check it.",mail);
        go.disabled=true; go.textContent="Sending…"; let r; try{ r=await ask({do:"cardSend",key,id,stars,text:say.value.trim(),email:m,news:news.checked}); }catch(e){ r={ok:false,message:NET}; } go.disabled=false; go.textContent="Send"; if(!r.ok) return bad(r.message); done(t,r,m); }});
      put(el("h1",{text:"How did we do?"}),el("p",{text:"Tell us honestly. Good or bad, you get the same treat: "+t.what+"."}),box,word,el("label",{for:"cuText",text:"Anything you’d like to tell us?"}),say,ill,
        el("label",{for:"cuMail",text:"Your email, so we can send the treat"}),mail,el("p",{class:"cu-small",text:"Leave it empty if you’d rather not. One treat for each email every 30 days."}),
        el("label",{class:"cu-tick",for:"cuNews"},news,el("span",{text:"Send me news and offers now and then. You get the treat either way."})),err,go,
        el("p",{class:"cu-small",text:"This goes to the café only. It isn’t a public review. We use your email to send the treat and to answer you, and take it off our list within 4 months unless you ask for news. To have it removed sooner, just tell us."}));
      root.querySelector("h1").setAttribute("tabindex","-1");
    }
    function done(t,r,m){
      const links=[["Google",t.google],["TripAdvisor",t.trip]].filter(x=>x[1]), h=el("h1",{tabindex:"-1",text:"Thank you"});
      put(h,el("p",{text:!m?"That’s gone straight to the café.":r.late?"Our emails are running slowly today. Your treat should reach "+m+" by tomorrow, unless that email has already had one in the last 30 days.":"We’ve sent your treat to "+m+", unless that email has already had one in the last 30 days. If it isn’t there in a few minutes, look in your junk folder."}),
        links.length&&el("div",{class:"cu-more"},el("h2",{text:"Want to tell other people too?"}),el("p",{text:"Only if you’d like to. It makes no difference to your treat."}),links.map(([n,u])=>el("a",{class:"cu-link",href:u,target:"_blank",rel:"noopener noreferrer",text:"Review us on "+n})))); h.focus(); if(root.scrollIntoView) root.scrollIntoView();
    }
    return start();
  }
  return {mount};
})();
if(document.documentElement.dataset.page==="feedback") Customer.mount(document.getElementById("customer"),async body=>{ const c=new AbortController(), t=setTimeout(()=>c.abort(),45000); try{ const r=await fetch(window.TBN_API,{method:"POST",body:JSON.stringify(body),credentials:"omit",redirect:"follow",signal:c.signal}); if(!r.ok) throw new Error("http "+r.status); return JSON.parse(await r.text()); } finally{ clearTimeout(t); } },location.hash.slice(1,41));
