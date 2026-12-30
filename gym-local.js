(() => {
  "use strict";
  const KEY="gymState";
  const host=document.querySelector("#app");
  const main=window.RepTraceMain;
  let failedSave=false;
  function write(s){
    try{localStorage.setItem(KEY,JSON.stringify(s||main.exported()));failedSave=false;}
    catch{failedSave=true;}
  }
  function paint(){
    const target=document.querySelector("#cloud-status");
    if(target){
      target.textContent=failedSave?"Could not save on this device · keep the app open":"Saved on this device · no login";
      target.toggleAttribute("data-warning",failedSave);
    }
    const slot=document.querySelector("#trial-extras");
    if(slot&&window.RepTraceExtras&&!slot.dataset.extras){
      slot.dataset.extras="1";window.RepTraceExtras.mount({slot,onBuild:()=>wizard(true)});
    }
  }
  function writeAndPaint(s){write(s);const a=document.querySelector("#cloud-status");if(a){a.textContent=failedSave?"Could not save on this device · keep the app open":"Saved on this device · no login";a.toggleAttribute("data-warning",failedSave);}}
  window.RepTraceCloud={queue:writeAndPaint,commit:async s=>{writeAndPaint(s);if(failedSave)throw Error("Browser storage is unavailable.");},paint};
  function enter(){
    document.body.classList.add("trial-in-app");
    go(main.exported().current?"live":"home");
  }
  function bounded(input,fallback,min,max){const n=Number(input);return Number.isFinite(n)&&input!=null?Math.max(min,Math.min(max,Math.round(n))):fallback;}
  const mapDefault={
    "Push-up":"Chest","Push-ups":"Chest","Close-grip push-up":"Triceps","Pike Push-up":"Front Delts","Bodyweight Squat":"Quads","Glute Bridge":"Glutes","Single-leg Glute Bridge":"Glutes","Calf Raise":"Calves","Plank":"Core","Dead Bug":"Core","Prone Y Raise":"Back","Reverse Snow Angel":"Rear Delts",
    "Dumbbell Romanian Deadlift":"Hamstrings","Dumbbell Tricep Extension":"Triceps","Dumbbell Floor Press":"Chest","Dumbbell Row":"Back","Goblet Squat":"Quads","Dumbbell Calf Raise":"Calves",
  };
  function makeWorkout(w){
    if(!w?.exercises?.length)return null;
    const id="guided-"+crypto.randomUUID();
    const exercises=w.exercises.slice(0,100).filter(e=>e?.name).map((e,i)=>{
      const name=String(e.name).slice(0,70);
      const lib=exerciseDefinition(name);
      const primary=lib?.primary||mapDefault[name]||e.primary||"Core";
      const repMin=bounded(e.repMin,lib?.repMin||8,1,100);
      return {id:id+"-"+i,name:lib?.name||name,primary,secondary:lib?.secondary||e.secondary||[],sets:bounded(e.sets,2,1,20),repMin,repMax:bounded(e.repMax,Math.max(repMin,lib?.repMax||12),repMin,100),rest:bounded(e.rest,lib?.rest||90,0,600)};
    });
    if(!exercises.length)return null;
    return {id,name:String(w.name||"My first workout").trim().slice(0,48)||"My first workout",day:["Flexible","Mon","Tue","Wed","Thu","Fri","Sat","Sun"].includes(w.day)?w.day:"Flexible",isCustom:true,exercises,plannedMinutes:Math.max(10,8+programmeWorkMinutes(exercises))};
  }
  function wizard(reuse){
    if(reuse&&main.exported().current){go("live");return;}
    document.body.classList.remove("trial-in-app");
    window.RepTraceWizard.open({host,reuse,figure:main.exported().figurePreference,onCancel:enter,onReview(review){
      document.body.classList.add("trial-in-app");
      window.openGuidedProgrammeEditor(makeWorkout(review.workout),{
        ...review,goBack(draft){document.body.classList.remove("trial-in-app");review.goBack(draft);}
      });
    },onFinish(result){
      const s=main.exported();
      const figure=result.figure;
      const goal=result.goal;
      if(!reuse&&["male","female","sets-only"].includes(figure)){s.figurePreference=figure;s.figureStyle="athlete";}
      if(Object.hasOwn(TRAINING_GOALS,goal||""))s.trainingGoal=goal;
      s.betaWelcomeSeen=true;
      const w=makeWorkout(result.workout);
      document.body.classList.add("trial-in-app");
      if(w&&["save","start"].includes(result.action)){
        s.program.push(w);s.selectedProgram=w.id;write(s);
        if(result.action==="start"){window.startWorkout(w.id);return;}
      }
      enter();
    }});
  }
  window.RepTraceTrial={wizard};
  document.body.classList.add("trial-in-app");
  try{
    const raw=localStorage.getItem(KEY);
    const st=raw==null?{}:JSON.parse(raw);
    if(!st||typeof st!=="object"||Array.isArray(st)||
        (raw!=null&&(!Array.isArray(st.history)||!Array.isArray(st.program)||!st.program.length))){
      throw Error("Unrecognised saved workout data");
    }
    // Trust only the existing local store, not file imports. Preserve older workout,
    // exercise, check-in and nutrition fields exactly rather than narrowing them.
    main.loadGym({...st,betaWelcomeSeen:true,
      figurePreference:["male","female","sets-only"].includes(st.figurePreference)?st.figurePreference:"male",
      figureStyle:st.figureStyle==="anatomy"?"anatomy":"athlete"});
  }catch(err){
    console.error("RepTrace could not open local data",err);
    host.textContent="RepTrace couldn’t open the saved workout data. Your data hasn’t been cleared. Close and reopen the app; don’t clear browser data.";
  }
})();
