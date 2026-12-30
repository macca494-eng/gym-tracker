(function(root){
"use strict";
const dateKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const dateAt=s=>new Date(s+"T12:00:00");
function shift(s,days){const d=dateAt(s);d.setDate(d.getDate()+days);return dateKey(d);}
const valid=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&dateKey(dateAt(s))===s;
const daysOf=a=>[...new Set((Array.isArray(a)?a:[]).filter(n=>Number.isInteger(n)&&n>=0&&n<=6))];
function monday(today){return shift(today,-((dateAt(today).getDay()+6)%7));}
function make(raw,today=dateKey(new Date())){
  const planMap=new Map();
  for(const p of Array.isArray(raw?.plans)?raw.plans:[])if(valid(p?.from)&&daysOf(p.days).length)planMap.set(p.from,{from:p.from,days:daysOf(p.days)});
  const plans=[...planMap.values()].sort((a,b)=>a.from.localeCompare(b.from)).slice(-512);
  const days=daysOf(raw?.days);
  const legacy=!plans.length&&days.length>0;
  if(legacy)plans.push({from:today,days});
  const moves=[...new Map((Array.isArray(raw?.moves)?raw.moves:[]).filter(m=>valid(m?.from)&&valid(m?.to)).map(m=>[m.from,{from:m.from,to:m.to}])).values()].slice(-512);
  // Keep a saved future one-off where it can be carried over without merging two planned days.
  if(legacy&&valid(raw?.nextDate)&&raw.nextDate>=today&&raw.nextDate<=shift(today,14)&&!days.includes(dateAt(raw.nextDate).getDay())){
    const from=Array.from({length:7},(_,i)=>shift(today,i)).find(d=>days.includes(dateAt(d).getDay()));
    if(from)moves.push({from,to:raw.nextDate});
  }
  return {days:days.length?days:(plans.at(-1)?.days||[]),plans,moves};
}
function editPlan(raw,newDays,today,history=[]){
  const grit=make(raw,today),days=daysOf(newDays);
  if(!days.length)return grit;
  const from=grit.plans.length||workoutDays(history,today).has(today)?shift(today,1):today;
  return {...grit,days,plans:[...grit.plans.filter(p=>p.from<from),{from,days}].slice(-512)};
}
function daySet(grit,date){return grit.plans.findLast(p=>p.from<=date)?.days||[];}
function configured(grit,date){return daySet(grit,date).includes(dateAt(date).getDay());}
function workoutDays(history,today){
  return new Set((history||[]).flatMap(h=>{
    const timestamp=h.backdated?(h.end??h.start):(h.start??h.end);
    if(h.end==null||!Number.isFinite(timestamp)||!h.logs?.some(l=>l.sets?.some(s=>s.setType!=="warmup"&&Number(s.reps)>0)))return [];
    const date=dateKey(new Date(timestamp));
    return valid(date)&&date<=today?[date]:[];
  }));
}
function period(raw,history,{today=dateKey(new Date()),from=shift(today,-27),to=shift(today,14)}={}){
  const grit=make(raw,today),starts=grit.plans[0]?.from,workouts=workoutDays(history,today);
  if(!starts||!valid(from)||!valid(to)||from>to)return {slots:[],kept:0,missed:0,due:0,score:null,workouts,matchedDays:new Set()};
  // Add a day either side so a workout near a period boundary isn't double-counted.
  const low=shift(from,-1),high=shift(to,1),moves=new Map(grit.moves.filter(m=>configured(grit,m.from)).map(m=>[m.from,m.to]));
  const origins=new Set([...moves].filter(([,to])=>to>=low&&to<=high).map(([from])=>from));
  for(let day=low;day<=high;day=shift(day,1))if(configured(grit,day))origins.add(day);
  const dateOwners=new Map();
  for(const original of [...origins].sort()){
    const date=moves.get(original)||original;
    if(date>=low&&date<=high&&!dateOwners.has(date))dateOwners.set(date,{original,date,matched:null});
  }
  const pending=[...dateOwners.values()].sort((a,b)=>a.date.localeCompare(b.date)),remaining=new Set(workouts);
  // Exact-day matches win; the one-day buffer is only used for still-unmatched plans.
  for(const slot of pending)if(remaining.delete(slot.date))slot.matched=slot.date;
  for(const slot of pending){
    if(slot.matched||slot.date>shift(today,1))continue;
    for(const day of [shift(slot.date,-1),shift(slot.date,1)]){
      if(day>=starts&&remaining.delete(day)){slot.matched=day;break;}
    }
  }
  const slots=pending.filter(s=>s.date>=from&&s.date<=to).map(s=>({...s,status:s.matched?"kept":shift(s.date,1)<today?"missed":s.date<today?"grace":s.date===today?"today":"planned"}));
  const kept=slots.filter(s=>s.status==="kept").length,missed=slots.filter(s=>s.status==="missed").length,due=kept+missed;
  return {slots,kept,missed,due,score:due?Math.round(100*kept/due):null,workouts,matchedDays:new Set(pending.map(s=>s.matched).filter(Boolean))};
}
function reschedule(raw,history,today,original,date){
  const grit=make(raw,today);
  if(!valid(date)||date<today||date>shift(today,14))return {error:"Choose a date from today to 14 days ahead"};
  const plan=period(grit,history,{today,from:today,to:shift(today,14)});
  const slot=plan.slots.find(s=>s.original===original&&s.status!=="kept");
  if(!slot)return {error:"There’s no upcoming workout to move"};
  if(plan.slots.some(s=>s.original!==original&&s.date===date))return {error:"You already have a workout planned that day"};
  const moves=grit.moves.filter(m=>m.from!==original);
  if(date!==original)moves.push({from:original,to:date});
  return {grit:{...grit,moves:moves.slice(-512)}};
}
const api={dateKey,shift,valid,monday,make,editPlan,period,reschedule};
if(typeof module!=="undefined"&&module.exports)module.exports=api;
else root.RepTraceGrit=api;
})(globalThis);
