(() => {
  "use strict";
  const KEY="reptrace.demo.accent.v1";
  const choices={lime:{label:"Lime",rgb:"184,255,36",color:"#b8ff24"},blue:{label:"Blue",rgb:"124,180,255",color:"#7cb4ff"},amber:{label:"Amber",rgb:"255,195,99",color:"#ffc363"}};
  function saved(){try{return localStorage.getItem(KEY)}catch{return null}}
  function apply(name, persist=false){
    if(!Object.hasOwn(choices,name))name="lime";
    const choice=choices[name],style=document.documentElement.style;
    style.setProperty("--accent",choice.color);
    style.setProperty("--accent-soft","rgba("+choice.rgb+",.13)");
    if(persist)try{localStorage.setItem(KEY,name)}catch{}
    return name;
  }
  function node(tag,value,cls){
    const el=document.createElement(tag); if(value)el.textContent=value;if(cls)el.className=cls;return el;
  }
  function button(label,callback,cls="rtx-btn"){
    const el=node("button",label,cls);el.type="button";el.addEventListener("click",callback);return el;
  }
  let active=null;
  function open(title,trigger){
    active?.close();
    const d=node("dialog","","rtx-dialog");d.setAttribute("aria-label",title);
    const head=node("div","","rtx-head"),heading=node("h2",title);
    const close=button("Close",()=>d.close());close.autofocus=true;head.append(heading,close);
    const content=node("div","","rtx-content");d.append(head,content);document.body.append(d);active=d;
    d.addEventListener("close",()=>{
      const v=d.querySelector("video");
      if(v){v.pause();v.removeAttribute("src");v.load();}
      if(active===d)active=null;
      d.remove();
      if(trigger?.isConnected&&!active)trigger.focus();
    },{once:true});
    d.showModal();
    return {content,d};
  }
  function install(){
    const block=node("section","","rtx-group"), h=node("h3","Install on your phone");
    block.append(h,
      node("p","iPhone: open in Safari, tap Share, then Add to Home Screen."),
      node("p","Android: open in Chrome, tap ⋮, then Install app or Add to Home screen."));
    return block;
  }
  function settings(trigger,onSignOut){
    const {content,d}=open("Settings",trigger),pref=node("section","","rtx-group");
    pref.append(node("h3","Accent colour"),node("p","Saved only on this device."));
    const swatches=node("div","","rtx-row");swatches.setAttribute("role","group");swatches.setAttribute("aria-label","Accent colour");
    const lookup={};let current=apply(saved());
    for(const name of Object.keys(choices)){
      const el=button(choices[name].label,()=>{
        current=apply(name,true);
        Object.entries(lookup).forEach(([key,b])=>b.setAttribute("aria-pressed",String(key===current)));
      });
      const swatch=node("span","","rtx-swatch");swatch.setAttribute("aria-hidden","true");swatch.style.setProperty("--swatch",choices[name].color);el.prepend(swatch);
      el.setAttribute("aria-pressed",String(name===current));swatches.append(el);lookup[name]=el;
    }
    pref.append(swatches);
    content.append(install(),pref);
  }
  function openExerciseDemo({name,figure,clip,trigger}){
    const {content,d}=open(name+" demo",trigger);
    const player=node("div","","rtx-media"),status=node("p","");
    status.setAttribute("role","status");
    function show(key){
      const old=player.querySelector("video");
      if(old){old.pause();old.removeAttribute("src");old.load();}
      const label=key==="female"?"Female figure":"Male figure";
      const video=node("video");
      video.controls=true;video.muted=true;video.loop=true;video.playsInline=true;
      video.preload="metadata";video.setAttribute("aria-label",name+" movement demonstration, "+label.toLowerCase());
      video.addEventListener("error",()=>{
        if(d.open && video.isConnected) status.textContent="The video couldn’t load. Close and reopen the demo to try again.";
      });
      status.textContent=label;
      player.replaceChildren(video);
      video.src=clip[key];
      video.play()?.catch(()=>{}); // The controls remain available if autoplay is blocked.
    }
    content.append(player,status);
    if(figure==="male" || figure==="female"){show(figure);return;}
    const choice=node("div","","rtx-row");
    choice.setAttribute("role","group");choice.setAttribute("aria-label","Demo figure");
    const options=["male","female"].map(key=>{
      const b=button(key==="female"?"Female figure":"Male figure",()=>{
        options.forEach((item,i)=>item.setAttribute("aria-pressed",String((i===0?"male":"female")===key)));
        show(key);
      });
      b.setAttribute("aria-pressed","false");return b;
    });
    status.textContent="Choose a figure for this demo. This won’t change your muscle map.";
    choice.append(...options);content.prepend(choice);
  }
  window.RepTraceExtras={openExerciseDemo,mount({slot,onBuild,onSignOut}={}){
    if(!(slot instanceof HTMLElement))return;
    const existing=slot.querySelector(".rtx-extras");if(existing)existing.remove();
    const wrap=node("section","","rtx-extras");wrap.setAttribute("aria-label","More tools");
    wrap.append(node("h2","More tools"));
    const row=node("div","","rtx-row");
    const extra=button("Settings",()=>settings(extra,onSignOut));
    row.append(extra,button("Muscle picker",()=>onBuild?.()));
    wrap.append(row);slot.append(wrap);apply(saved());
  }};
})();
