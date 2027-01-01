/* Which of the director's standing jobs HQ can see are done, and which days each one is about. The page and Google both use this file, so what the page says and what gets ticked always match.
   D is how to look things up: orders() and payweeks() give lists, rota(monday), banking(monday) and signed(id) give one record, and weekly() gives the names of the suppliers ordered from every week. */
var StandLook=(function(){
  var add=function(k,n){ var d=new Date(k+"T12:00:00Z"); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10); }, mon=function(k){ return add(k,-((new Date(k+"T12:00:00Z").getUTCDay()||7)-1)); }, low=function(s){ return String(s||"").trim().toLowerCase().replace(/\s+/g," "); }, first=function(s){ return low(s).split(" ")[0]; };
  /* An order can be under a shorter or longer name than the weekly list ("Bean" and "Bean Co"), so the first word is enough, unless two weekly suppliers start with the same one. Then it has to be the whole name. */
  function sent(s,W,L){ var f=first(s), many=W.filter(function(x){ return first(x)===f; }).length>1; return L.some(function(n){ return many?low(n)===low(s):first(n)===f; }); }
  /* A missed one of these still has to be done, so they come back one at a time. Last week's order or rota is no use once the week has gone, so those skip to the next. */
  var EACH={hours:1,banking:1,month:1,tips:1,paye:1,vat:1}, key=function(t){ var m=/^stand:(\w+)/.exec(t&&t.ext||""); return m?m[1]:""; }, is=function(t){ return !!t&&/^stand([:!@]|$)/.test(t.ext||""); };
  /* the date the job is really about now: the latest one that has come round, for jobs that skip */
  function about(t,today){ var k=t.due; if(!EACH[key(t)]&&t.repeat==="week"&&k) while(add(k,7)<=today) k=add(k,7); return k; }
  /* {ok: HQ can see it's done, say: how far along, from, to: the days it is about}. null when only a person can say. */
  function look(t,today,D){
    var k=about(t,today), w, r, L, n; if(!k) return null;
    switch(key(t)){
      case "orders": w=D.weekly(); if(!w.length) return null; L=D.orders().filter(function(o){ return o.date>=add(k,-2)&&!/-tonight$/.test(o.id||""); }).map(function(o){ return o.supplier; }); r=w.filter(function(s){ return !sent(s,w,L); }); return {ok:!r.length,say:r.length===w.length?"None marked as sent yet":r.length?"Still to send: "+r.join(", "):"All sent"}; /* the nightly order isn't one of the weekly ones */
      case "rota": w=add(mon(k),7); r=(D.rota(w)||{}).shifts||{}; n=Object.keys(r).filter(function(i){ return Object.keys(r[i]||{}).some(function(d){ return !!r[i][d]&&!r[i][d].off; }); }).length; return {ok:n>=3,say:n&&n<3?"Started: "+n+(n===1?" person has":" people have")+" shifts so far":"",from:w,to:add(w,6)};
      case "hours": r=D.payweeks().filter(function(p){ return p.to<k&&p.to>=add(k,-7); })[0]; w=!!(r&&r.tot&&(r.tot.sage||r.tot.real)); return {ok:w,say:w?"":r?"Hours are in. The payroll report isn’t":"",from:r?r.from:"",to:r?r.to:""};
      case "banking": w=add(mon(k),-7); r=D.banking(w); return {ok:!!(r&&r.banked),say:r&&!r.banked?"Counted, not banked yet":"",from:w,to:add(w,6)};
      case "month": w=add(k.slice(0,8)+"01",-1).slice(0,8)+"01"; return {ok:!!D.signed("month-"+w),month:w};
      case "tips": return {ok:false,month:add(k.slice(0,8)+"01",-1).slice(0,8)+"01"};
    }
    return null;
  }
  /* Two marks can follow the name: "!" for one that has been opened and not finished, and "@" with the day it was put off to. Both go when it's done. */
  var opened=function(t){ return is(t)&&/!/.test(t.ext); }, later=function(t){ var m=/@(\d{4}-\d\d-\d\d)$/.exec(t&&t.ext||""); return m?m[1]:""; }, plain=function(t){ return String(t&&t.ext||"").replace(/[!@].*$/,""); };
  /* the day it counts from: when it was due, or the day it was put off to */
  function day(t){ var l=later(t); return l>t.due?l:t.due; }
  return {opened:opened,later:later,plain:plain,day:day,is:is,key:key,each:function(t){ return !!EACH[key(t)]; },look:look,about:about,add:add};
})();
