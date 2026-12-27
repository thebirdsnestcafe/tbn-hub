/* Reads a job typed in one line, such as "bins every Tuesday 7pm p1 #House". Works out the day, time, repeat, priority and list, and leaves the rest as the job. */
(function(root){
  var DN=["mon","tue","wed","thu","fri","sat","sun"], MN=["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
  var DAY="(mon(?:day)?s?|tue(?:s|sday|sdays)?|wed(?:s|nesday|nesdays)?|thu(?:r|rs|rsday|rsdays)?|fri(?:day)?s?|sat(?:urday)?s?|sun(?:day)?s?)", MON="(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
  var p2=function(n){return (n<10?"0":"")+n;}, num=function(w){return DN.indexOf(w.slice(0,3).toLowerCase())+1;};
  function plus(k,n){ var a=k.split("-"); return new Date(Date.UTC(+a[0],a[1]-1,+a[2]+n)).toISOString().slice(0,10); }
  function wd(k){ return new Date(k+"T12:00:00Z").getUTCDay()||7; }
  function on(k,n,after){ if(after) k=plus(k,1); while(wd(k)!==n) k=plus(k,1); return k; }
  function make(y,m,d){ var t=new Date(Date.UTC(y,m-1,d)); return t.getUTCMonth()===m-1&&t.getUTCDate()===d?t.toISOString().slice(0,10):""; }
  function dated(today,m,d,y){ if(y) return make(y<100?2000+ +y:+y,m,d); var x=make(+today.slice(0,4),m,d); return x&&x<today?make(+today.slice(0,4)+1,m,d):x; }
  function readJob(line,today){
    var o={text:"",due:"",time:"",repeat:"",days:"",priority:4,list:"",area:null}, s=" "+String(line||"").replace(/\s+/g," ").trim()+" ";
    function take(re,fn){ var m=re.exec(s); if(!m) return false; if(fn(m)===false) return false; s=s.slice(0,m.index)+" "+s.slice(m.index+m[0].length); return true; }
    var R=function(t){ return new RegExp(" "+t+"(?=[ ,.!])","i"); };
    take(R("(?:p|!)([1-4])"),function(m){o.priority=+m[1];});
    take(/ #([\w&’'-]+)(?=[ ,.!])/,function(m){o.list=m[1].replace(/_/g," ");});
    take(R("@(home|work)"),function(m){o.area=m[1].toLowerCase()==="home"?"home":"";});
    /* repeats */
    take(R("(?:every day|daily|each day)"),function(){o.repeat="days";o.days="1234567";})
    ||take(R("every (?:weekday|working day)s?"),function(){o.repeat="days";o.days="12345";})
    ||take(R("every weekend"),function(){o.repeat="days";o.days="67";})
    ||take(R("(?:every (?:other|second|2nd)|every 2 weeks on|every two weeks on) "+DAY),function(m){o.repeat="2week";o.due=on(today,num(m[1]));})
    ||take(R("(?:every (?:2|two) weeks|every other week|fortnightly|every fortnight)"),function(){o.repeat="2week";})
    ||take(R("every "+DAY+"((?:(?:,| and| &|, and) ?"+DAY+")*)"),function(m){ var d=(m[1]+" "+m[2]).match(new RegExp(DAY,"gi")).map(num); o.repeat="days"; o.days=[1,2,3,4,5,6,7].filter(function(n){return d.indexOf(n)>=0;}).join(""); })
    ||take(R("(?:every week|weekly)"),function(){o.repeat="week";})
    ||take(R("(?:every (?:3|three) months|every quarter|quarterly)"),function(){o.repeat="quarter";})
    ||take(R("(?:every month|monthly)(?: on the (\\d{1,2})(?:st|nd|rd|th)?)?"),function(m){ o.repeat="month"; if(m[1]){ var d=+m[1]; if(d<1||d>31) return false; for(var i=0,k=today;i<62;i++,k=plus(k,1)) if(+k.slice(8)===d){o.due=k;break;} } });
    /* times: "7pm", "7.30pm", "19:30", "at 9" (1 to 6 is taken as afternoon) */
    var clock=function(h,m,ap){ h=+h; m=+(m||0); if(m>59) return false; ap=(ap||"").toLowerCase(); if(ap){ if(h<1||h>12) return false; h=h%12+(ap==="pm"?12:0); } if(h>23) return false; o.time=p2(h)+":"+p2(m); };
    take(R("(?:at |by )?(\\d{1,2})(?:[:.](\\d\\d))? ?(am|pm)"),function(m){return clock(m[1],m[2],m[3]);})
    ||take(R("(?:at |by )?(\\d{1,2}):(\\d\\d)"),function(m){return clock(m[1],m[2]);})
    ||take(R("at (\\d{1,2})(?:\\.(\\d\\d))?"),function(m){return clock(+m[1]>0&&+m[1]<7?+m[1]+12:m[1],m[2]);})
    ||take(R("(?:at )?(noon|midday)"),function(){o.time="12:00";});
    /* days */
    if(!o.due) take(R("(?:(?:on|by|due) )?(today|tonight|this morning|this afternoon|this evening)"),function(m){ o.due=today; var w=m[1].toLowerCase(); if(!o.time&&/night|evening/.test(w)) o.time="18:00"; })
    ||take(R("(?:(?:on|by|due) )?(?:tomorrow|tmrw|tom)( morning| afternoon| evening| night)?"),function(m){o.due=plus(today,1); if(m[1]&&!o.time) o.time={morning:"09:00",afternoon:"14:00",evening:"18:00",night:"18:00"}[m[1].trim().toLowerCase()];})
    ||take(R("in (\\d{1,3}|a|one|two|three) (day|week|month)s?"),function(m){ var n={a:1,one:1,two:2,three:3}[m[1].toLowerCase()]||+m[1]; if(/month/i.test(m[2])){ var a=today.split("-"), last=new Date(Date.UTC(+a[0],+a[1]-1+n+1,0)).getUTCDate(); o.due=new Date(Date.UTC(+a[0],+a[1]-1+n,Math.min(+a[2],last))).toISOString().slice(0,10); } else o.due=plus(today,n*(/week/i.test(m[2])?7:1)); })
    ||take(R("next week"),function(){o.due=on(today,1,true);})
    ||take(R("(?:(?:on|by|due) )?(?:the )?(\\d{1,2})(?:st|nd|rd|th)?(?: of)? "+MON+"(?: (20\\d\\d))?"),function(m){o.due=dated(today,MN.indexOf(m[2].slice(0,3).toLowerCase())+1,+m[1],m[3]); if(!o.due) return false;})
    ||take(R("(?:(?:on|by|due) )?"+MON+" (\\d{1,2})(?:st|nd|rd|th)?"),function(m){o.due=dated(today,MN.indexOf(m[1].slice(0,3).toLowerCase())+1,+m[2]); if(!o.due) return false;})
    ||take(R("(?:(?:on|by|due) )?(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}|\\d\\d))?"),function(m){o.due=dated(today,+m[2],+m[1],m[3]); if(!o.due) return false;})
    ||take(R("(?:(?:on|by|due) )?next "+DAY),function(m){ var mon=on(today,1,true); o.due=plus(mon,num(m[1])-1); })
    ||take(R("(?:on |by |due |this )"+DAY),function(m){o.due=on(today,num(m[1]),true);})
    ||take(new RegExp(" (monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tues?|weds?|thurs?|fri)(?=[ ,.!]*$)","i"),function(m){o.due=on(today,num(m[1]),true);}); /* a bare day counts at the end of the line, so "Sunday order" stays a name */
    if(o.repeat==="days"){ var k=o.due||today; while(o.days.indexOf(wd(k))<0) k=plus(k,1); o.due=k; }
    if((o.repeat||o.time)&&!o.due) o.due=today;
    o.text=s.replace(/\s+/g," ").replace(/ ([,.!])/g,"$1").replace(/^[\s,.]+|[\s,]+$/g,""); if(o.text) o.text=o.text.charAt(0).toUpperCase()+o.text.slice(1);
    return o;
  }
  if(typeof module!=="undefined"&&module.exports) module.exports=readJob; else root.readJob=readJob;
})(typeof window!=="undefined"?window:this);
