(()=>{"use strict";
const goals=[["strength","Get stronger"],["muscle","Build muscle"],["fat-loss","Lose fat"],["recomposition","Build muscle and lose fat"],["fitness","General fitness"]];
const figures=[["male","Male figure"],["female","Female figure"],["sets-only","Sets only"]];
const lengths=[["quick","Quick"],["standard","Standard"],["longer","Longer"]];
const equipment=[["gym","Full gym"],["dumbbells","Dumbbells"],["bodyweight","Bodyweight"]];
const muscleViews={front:["Chest","Shoulders","Biceps","Forearms","Neck","Core","Quads","Calves"],back:["Back","Shoulders","Triceps","Forearms","Neck","Glutes","Hamstrings","Calves"]};
const allMuscles=[...new Set(Object.values(muscleViews).flat())];
const library={gym:{Chest:["Seated Chest Press","Machine Chest Press","Bench Press"],Back:["Lat Pulldown","Seated Cable Row","Chest Supported Row"],Shoulders:["Overhead Press","Cable Lateral Raise"],Biceps:["Cable Curl","Hammer Curl"],Triceps:["Tricep Pushdown","Overhead Tricep Extension"],Core:["Cable Crunch","Hanging Leg Raise"],Quads:["Leg Press","Leg Extension","Back Squat"],Glutes:["Bulgarian Split Squat","Romanian Deadlift"],Hamstrings:["Seated Hamstring Curl","Leg Curl","Romanian Deadlift"],Calves:["Standing Calf Raise","Seated Calf Raise"]},dumbbells:{Chest:["Dumbbell Bench Press","Incline DB Press","Dumbbell Floor Press"],Back:["One-arm Dumbbell Row","Dumbbell Bent-over Row"],Shoulders:["DB Shoulder Press","Lateral Raise"],Biceps:["Hammer Curl","Incline DB Curl"],Triceps:["Dumbbell Tricep Extension","Close-grip Push-up"],Core:["Dead Bug","Plank Shoulder Tap"],Quads:["Goblet Squat","Bulgarian Split Squat"],Glutes:["Dumbbell Glute Bridge","Dumbbell Reverse Lunge"],Hamstrings:["Dumbbell Romanian Deadlift"],Calves:["Dumbbell Standing Calf Raise"]},bodyweight:{Chest:["Push-up","Knee Push-up"],Back:["Prone W Raise","Prone Y Raise"],Shoulders:["Pike Push-up","Wall Slide"],Biceps:[],Triceps:["Close-grip Push-up","Knee Push-up"],Core:["Dead Bug","Plank Shoulder Tap"],Quads:["Bodyweight Squat","Bodyweight Reverse Lunge"],Glutes:["Glute Bridge","Bodyweight Reverse Lunge"],Hamstrings:["Hamstring Walkout","Single-leg Glute Bridge"],Calves:["Bodyweight Standing Calf Raise","Single-leg Calf Raise"]}};
library.gym.Forearms=["Dumbbell Wrist Curl","Dumbbell Reverse Wrist Curl"];
library.dumbbells.Forearms=[...library.gym.Forearms];
const e=v=>String(v??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
const builtInExercises=new Set(Object.values(library).flatMap(group=>Object.values(group).flat()).map(name=>name.toLowerCase()));
window.RepTraceWizard={hasBuiltInExercise:key=>builtInExercises.has(key),open({host,onFinish,onCancel,onReview,reuse=false,figure}){
  if(!host)throw TypeError("A wizard host is required");
  const steps=reuse?["muscles","equipment","length","review"]:["goal","figure","muscles","equipment","review"];
  const s={goal:"",figure:figures.some(([x])=>x===figure)?figure:"sets-only",muscles:[],equipment:reuse?"gym":"",length:"standard",side:"front",workout:null};
  let index=0;
  const labels={goal:["What are you training for?","Choose a goal, or skip it for now."],figure:["How should your muscle map look?","This only changes the display, not your training recommendations."],muscles:["Any muscles you want to focus on?","Pick areas on the figure or from the list. Skip for a balanced workout."],equipment:["What can you train with?","We’ll suggest exercises you can actually do. If you skip, we’ll use a full-gym workout."],length:["How much time do you want to spend?","Pick a starting workload. You can still edit every exercise on the next screen."],review:["Make it your workout","Change the name, swap exercises or adjust the working sets."]};
  const choice=(key,options)=>options.map(([value,label])=>`<button type="button" class="rtw-choice" data-set="${key}" data-value="${e(value)}" aria-pressed="${s[key]===value}">${e(label)}</button>`).join("");
  function buildSuggestion(length){
    const l=library[s.equipment||"gym"];
    const focus=s.muscles.length?s.muscles:["Quads","Chest","Back","Core"];
    const exercises=[];
    const add=(m,name,sets)=>exercises.push({name,primary:m==="Shoulders"?(name.includes("Lateral Raise")?"Side Delts":"Front Delts"):m,sets,repMin:s.goal==="strength"?6:8,repMax:s.goal==="strength"?10:12,rest:s.goal==="strength"?120:90});
    const baseSets=length?(length==="quick"?2:3):(s.goal==="strength"?3:2);
    for(const m of focus){
      const name=l[m]?.find(x=>!exercises.some(y=>y.name.toLowerCase()===x.toLowerCase()));if(name)add(m,name,baseSets);
    }
    const fallback=!exercises.length;
    if(fallback){for(const m of ["Quads","Chest","Back","Core"])add(m,l[m][0],baseSets);}
    if(length==="longer"){
      const extensionTargets=fallback?["Quads","Chest","Back","Core"]:focus;
      const maxExtras=Math.min(3,Math.max(0,6-exercises.length));
      let extras=0;
      for(const m of extensionTargets){
        if(extras>=maxExtras)break;
        const name=l[m]?.find(x=>!exercises.some(y=>y.name.toLowerCase()===x.toLowerCase()));
        if(name){add(m,name,2);extras++;}
      }
      if(!extras)for(const row of exercises.slice(0,3))row.sets++;
    }
    return {name:s.muscles.length&&!fallback?"My focus workout":"My first workout",exercises};
  }
  function suggest(){s.workout=buildSuggestion(reuse?s.length:null);}
  function finish(action){
    if(action!=="home"){
      if(!s.workout.name.trim()||s.workout.exercises.some(row=>row.repMin>row.repMax)){
        host.querySelector("[role=alert]").textContent="Enter a workout name and check that minimum reps do not exceed maximum reps.";return;
      }
    }
    onFinish?.({goal:s.goal,figure:s.figure,equipment:s.equipment||"gym",muscles:[...s.muscles],workout:action==="home"?null:structuredClone(s.workout),action});
  }
  function paint(focus){
    const key=steps[index];const [title,desc]=labels[key];
    let body="";
    if(key==="goal")body=choice(key,goals);
    if(key==="figure")body=`<div class="rtw-figures">${figures.map(([v,t])=>`<button class="rtw-choice" type="button" data-set="figure" data-value="${v}" aria-pressed="${s.figure===v}">${v==="sets-only"?'<span class="rtw-sets" aria-hidden="true">12</span>':`<img src="athlete-${v}-front.webp" alt="">`}${t}</button>`).join("")}</div>`;
    if(key==="muscles"){
      const show=s.figure!=="sets-only";
      const chip=m=>`<button class="rtw-chip" type="button" data-muscle="${m}" aria-pressed="${s.muscles.includes(m)}">${m}</button>`;
      const map=show?window.RepTraceAnatomy?.renderPicker(s.figure,s.side,s.muscles):"";
      body=(map?`<div class="rtw-sides">${choice("side",[["front","Front view"],["back","Back view"]])}</div><div class="rtw-map">${map}</div>`:"")+
        `<div class="rtw-chips" role="group" aria-label="Muscle list">${allMuscles.map(chip).join("")}</div>`;
    }
    if(key==="equipment")body=choice(key,equipment);
    if(key==="length"){
      const unavailable=s.muscles.filter(m=>!library[s.equipment||"gym"][m]?.length);
      const fallback=unavailable.length>0&&unavailable.length===s.muscles.length;
      body=`<div class="rtw-lengths" role="group" aria-label="Workout length">${lengths.map(([value,label])=>{
        const rows=buildSuggestion(value).exercises;
        const sets=rows.reduce((sum,row)=>sum+row.sets,0);
        return `<button type="button" class="rtw-choice rtw-length" data-set="length" data-value="${value}" aria-pressed="${s.length===value}"><strong>${label}</strong><span>${rows.length} exercises · ${sets} working sets</span></button>`;
      }).join("")}</div>${unavailable.length?`<p class="rtw-length-note">No direct exercise for ${e(unavailable.join(", "))} was suggested with this equipment.${fallback?" These options are for general training.":""}</p>`:""}`;
    }
    if(key==="review"&&typeof onReview==="function"){
      if(!s.workout)suggest();
      const notes=[];
      if(s.muscles.includes("Neck"))notes.push("Neck focus noted. No loaded neck exercise is added automatically.");
      if(s.equipment==="bodyweight"&&s.muscles.includes("Forearms"))notes.push("No direct forearm exercise is added without equipment. Choose dumbbells for wrist curls.");
      if(s.equipment==="bodyweight"&&s.muscles.includes("Biceps"))notes.push("No direct biceps exercise is included without equipment. Try dumbbells.");
      onReview({
        workout:structuredClone(s.workout),notes,step:index+1,total:steps.length,reuse,
        backLabel:reuse?"Back to workout length":"Back to equipment",
        goBack(draft){if(draft)s.workout=structuredClone(draft);index--;paint("h1");},
        finish(action,draft){if(draft)s.workout=structuredClone(draft);finish(action);}
      });
      return;
    }
    if(key==="review"){if(!s.workout)suggest();body='<p>The workout editor could not load. Go back and try again.</p>';}
    host.innerHTML=`<main class="rtw"><header>${reptraceLockup()}<button type="button" class="rtw-link" data-action="cancel">Close</button></header><div class="rtw-step-number">${reuse?"WORKOUT BUILDER":"GET STARTED"} · ${index+1}/${steps.length}</div><progress value="${index+1}" max="${steps.length}" aria-label="Setup progress"></progress><h1 tabindex="-1">${title}</h1><p>${desc}</p><div class="rtw-body">${body}</div><footer>${key==="review"?'':'<button type="button" class="rtw-primary" data-action="next">Continue</button>'}<div class="rtw-navigation">${index?'<button type="button" class="rtw-link" data-action="back">Back</button>':""}<button type="button" class="rtw-link" data-action="skip">${key==="review"?"Go to home":"Skip"}</button></div></footer></main>`;
    if(focus)host.querySelector(focus)?.focus();
    const root=host.querySelector(".rtw");
    root.querySelector("form")?.addEventListener("submit",ev=>ev.preventDefault());
    root.addEventListener("input",ev=>{const t=ev.target;if(t.matches("[data-name]"))s.workout.name=t.value;else if(t.matches("[data-row]")){
      const row=s.workout.exercises[Number(t.dataset.row)];
      row[t.dataset.prop]=t.dataset.prop==="name"?t.value:t.valueAsNumber;
      if(t.dataset.prop==="name"){const primary=Object.entries(library[s.equipment||"gym"]).find(([,names])=>names.includes(t.value))?.[0];if(primary)row.primary=primary==="Shoulders"?"Front Delts":primary;}
    }});
    function highlight(target,active){
      const control=target?.closest?.("[data-muscle],[data-map]");
      const name=control?.dataset.muscle||control?.dataset.map;
      if(!name)return;
      for(const candidate of root.querySelectorAll("[data-muscle],[data-map]")){
        if((candidate.dataset.muscle||candidate.dataset.map)===name) candidate.classList.toggle("rtw-linked-highlight",active);
      }
    }
    const desktop=()=>window.matchMedia?.("(hover: hover)").matches;
    root.addEventListener("pointerover",ev=>{if(desktop()&&ev.pointerType!=="touch")highlight(ev.target,true);});
    root.addEventListener("pointerout",ev=>{if(desktop()&&ev.pointerType!=="touch"&&!ev.target.closest("[data-muscle],[data-map]")?.contains(ev.relatedTarget))highlight(ev.target,false);});
    root.addEventListener("focusin",ev=>highlight(ev.target,true));
    root.addEventListener("focusout",ev=>highlight(ev.target,false));
    root.addEventListener("keydown",ev=>{
      const shape=ev.target.closest("[data-map]");
      if(shape&&(ev.key==="Enter"||ev.key===" ")){ev.preventDefault();shape.dispatchEvent(new MouseEvent("click",{bubbles:true}));}
    });
    root.addEventListener("click",ev=>{
      const b=ev.target.closest("button,[data-map]");if(!b)return;
      const {set,value,muscle,map,action}=b.dataset;
      if(set){if(s[set]!==value&&set!=="side")s.workout=null;s[set]=value;paint(`[data-set="${set}"][data-value="${value}"]`);return;}
      if(muscle||map){
        const m=muscle||map,selecting=!s.muscles.includes(m);
        s.muscles=selecting?[...s.muscles,m]:s.muscles.filter(x=>x!==m);
        if(selecting&&muscle&&!muscleViews[s.side].includes(m))s.side=s.side==="front"?"back":"front";
        s.workout=null;paint(`[${map?"data-map":"data-muscle"}="${m}"]`);return;
      }
      if(action==="cancel"){onCancel?.();return;}
      if(action==="back"){index--;paint("h1");return;}
      if(action==="skip"&&key==="review"){finish("home");return;}
      if(action==="skip"){
        if(key==="length"){if(s.length!=="standard")s.workout=null;s.length="standard";}
        else if(key==="muscles"){if(s.muscles.length)s.workout=null;s.muscles=[];}
        else {
          const defaultValue=key==="figure"?"sets-only":key==="equipment"?"gym":"";
          if((s[key]||defaultValue)!==defaultValue)s.workout=null;
          s[key]=defaultValue;
        }
      }
      if(action==="skip"||action==="next"){index++;paint("h1");return;}
      if(["save","start","edit"].includes(action))finish(action);
    });
  }
  paint("h1");
}};
})();
