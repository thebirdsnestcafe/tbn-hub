/* What is still left to do before a week is finished. The page and Google both use this file, so nobody is refused for something the page didn't show.
   A day with something written down has to be closed first, and today too if it's an open day. Anything else that is missing can be signed off with a reason.
   Something that was already explained when its day was closed is shown, but isn't asked about twice. */
var WeekGaps=(function(){
  var LISTS=[["open","Opening checks"],["temps","Fridge and freezer temperatures"],["clean","Cleaning checks"],["close","Closing checks"]], DAY=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  var plus=function(k,n){ var d=new Date(k+"T12:00:00Z"); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10); }, wd=function(k){ return new Date(k+"T12:00:00Z").getUTCDay(); }, short=function(k){ return DAY[wd(k)]; };
  var words=function(L){ return L.length<2?L.join(""):L.slice(0,-1).join(", ")+" and "+L[L.length-1]; }, things=function(n,w){ return n+" "+w+(n===1?"":"s"); };
  /* The seven days, and the first day the week can be signed: Saturday, or Sunday if that's an open day too */
  function days(start){ return [0,1,2,3,4,5,6].map(function(n){ return plus(start,n); }); }
  function from(start,opens){ return opens(plus(start,6))?plus(start,6):plus(start,5); }
  /* Which Saturday count belongs to this week: one sent from its Thursday to the next Wednesday, so a count done late still goes to the right week */
  function counted(start,list,counts){ var a=plus(start,3), b=plus(start,9), hit=null; (counts||[]).forEach(function(c){ if(c.list===list&&c.day>=a&&c.day<=b&&(!hit||c.at>hit.at)) hit=c; }); return hit; }
  function satList(lists){ var L=(lists||[]).filter(function(l){ return l.id==="cl-sat"; }); return L[0]||(lists||[]).filter(function(l){ return /saturday/i.test(l.name||""); })[0]||null; }
  /* What the sign-off of a day said wasn't finished */
  function told(so){ var g=(Array.isArray(so&&so.answers)?so.answers:[]).filter(function(a){ return a&&a.id==="gaps"; })[0]; return g?String(g.d||""):""; }

  /* x: {start, today, opens: fn(day), since: the first day HQ counts from, or "",
         days: {day: {any: something written down, so: its sign-off or null, left: DayGaps.left() for the day}},
         has: {open,temps,clean,close,deep: true if there is anything on that list}, deep: the last day a deep clean was done, or "", deepSaid: [{day,say}] nights this week it wasn’t, with the reason picked,
         weekly: [{t,done}], halves: [{day,supplier}] deliveries not finished, fix: [labels] of problems from this week still open,
         sat: the Saturday count list or null, count: {by,when,left} the one that was sent, or null} */
  function look(x){
    var rows=[], all=days(x.start).filter(function(k){ return k<=x.today; }), D=all.map(function(k){ var d=x.days[k]||{}; return {k:k,any:!!d.any,so:d.so||null,left:d.left||[],due:x.opens(k)&&(k===x.today||(!!x.since&&k>=x.since))}; }).filter(function(d){ return d.any||d.so||d.due; });
    var open=D.filter(function(d){ return !d.so&&(d.any||d.k===x.today); }), blank=D.filter(function(d){ return !d.so&&!d.any&&d.k!==x.today; });
    var add=function(id,t,ok,say,o){ rows.push(Object.assign({id:id,t:t,ok:ok,say:say,why:false,day:""},o)); };
    LISTS.forEach(function(l){ if(!x.has[l[0]]) return; var bad=[], ex=[], first="";
      D.forEach(function(d){ if(d.so){ if(told(d.so).indexOf(l[1]+":")>=0){ bad.push(d); ex.push(d); } } else if(!d.any||d.left.some(function(y){ return y.k===l[0]; })){ bad.push(d); first=first||d.k; } });
      add(l[0],l[1],!bad.length&&D.length>0,!D.length?"Nothing yet this week":!bad.length?"Done every day":(D.length-bad.length)+" of "+things(D.length,"day")+" done. Not finished on "+words(bad.map(function(d){ return short(d.k); }))+(ex.length===bad.length?", with a reason given":""),{day:first||(bad[0]||{}).k||"",told:bad.length>0&&ex.length===bad.length}); });
    if(x.has.deep){ var end=plus(x.start,6), last=x.today<end?x.today:end, done=!!x.deep&&x.deep>=plus(last,-6), R=x.deepSaid||[], said=R.length>0||D.some(function(d){ return d.so&&told(d.so).indexOf("Kitchen deep clean:")>=0; }); add("deep","Kitchen deep clean",done,done?"Done on "+short(x.deep):"Not done this week"+(R.length?": "+R.map(function(r){ return r.say.charAt(0).toLowerCase()+r.say.slice(1)+" on "+short(r.day); }).join(", "):said?", with a reason given":""),{why:!done&&!said,told:!done&&said}); }
    if(x.weekly.length){ var w=x.weekly.filter(function(c){ return !c.done; }); add("weekly","Once a week jobs",!w.length,w.length?(x.weekly.length-w.length)+" of "+x.weekly.length+" done":"All "+x.weekly.length+" done",{why:w.length>0,more:w.map(function(c){ return c.t; })}); }
    var h=x.halves||[]; if(h.length){ var free=h.filter(function(d){ return !(x.days[d.day]||{}).so; }); add("delivery","Delivery checks",false,h.map(function(d){ return d.supplier+" on "+short(d.day); }).join(", ")+": questions not finished",{why:free.length>0,told:!free.length}); }
    add("days","Days signed off",D.length>0&&!open.length&&!blank.length,!D.length?"None yet":[open.length&&"still to close: "+words(open.map(function(d){ return short(d.k); })),blank.length&&"nothing written down on "+words(blank.map(function(d){ return short(d.k); }))].filter(Boolean).join(". ").replace(/^./,function(c){ return c.toUpperCase(); })||"All "+D.length+" signed off",{why:blank.length>0,day:((open[0]||blank[0])||{}).k||""});
    if(x.fix.length) add("fix","Problems still to fix",false,x.fix.slice(0,3).join(", ")+(x.fix.length>3?" and "+(x.fix.length-3)+" more":""));
    if(x.sat) add("stock",x.sat.name||"Saturday stock count",!!x.count,x.count?"Sent by "+x.count.by+", "+x.count.when+(x.count.left?". "+x.count.left+" not counted":""):"Not sent yet");
    return {rows:rows,open:open.map(function(d){ return d.k; }),blank:blank.map(function(d){ return d.k; }),done:rows.filter(function(r){ return r.ok; }).length,total:rows.length,
      why:rows.filter(function(r){ return r.why; }),stock:!!x.sat&&!x.count,fix:x.fix.length,used:D.some(function(d){ return d.any||d.so; })};
  }
  /* The gaps in words, to keep with the sign-off. The stock count isn't a food safety record, so it is kept apart. */
  function say(L){ var out=L.rows.filter(function(r){ return !r.ok&&["stock","fix","days"].indexOf(r.id)<0; }).map(function(r){ return r.t+": "+r.say+(r.more?" (not done: "+r.more.join(", ")+")":""); }); if(L.blank.length) out.push("Nothing written down on "+words(L.blank.map(short))); return out.length?out.join(". ")+".":""; }
  return {look:look,say:say,days:days,from:from,counted:counted,satList:satList,short:short};
})();
