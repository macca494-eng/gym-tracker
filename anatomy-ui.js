(() => {
"use strict";
const masks={
  "Chest":{front:["pectoralis"]},
  "Back":{back:["upper_back","lats","lower_back"]},
  "Front Delts":{front:["deltoids"],clip:"anterior"},
  "Side Delts":{front:["deltoids"],clip:"lateral"},
  "Rear Delts":{back:["deltoids_back"]},
  "Biceps":{front:["biceps"]},
  "Triceps":{back:["triceps"]},
  "Core":{front:["rectus_abdominis","obliques"]},
  "Quads":{front:["quadriceps"]},
  "Hamstrings":{back:["hamstrings"]},
  "Glutes":{back:["glutes"]},
  "Calves":{front:["calves"],back:["calves_back"]}
};
const dimensions=window.ANATOMY_VIEWBOX;
const models=new Set(["male","female"]);
const number=n=>Number.isFinite(Number(n))?Math.max(0,Number(n)):0;
const formats=n=>n.toFixed(Number.isInteger(n)?0:1);
let counter=0;
function brightness(sets,exercise=false){
  const n=number(sets);
  if(n===0)return 0;
  if(exercise)return n>=1?.92:.46;
  return 0.24+0.68*(1-Math.exp(-n/4.7));
}
function regionMarkup(values,mode){
  const out=Object.keys(masks).map(name=>[name,number(values[name])]).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]);
  if(!out.length)return '<p class="anatomy-empty small">No working sets to show yet.</p>';
  return `<ul class="anatomy-key">${out.map(([name,n])=>`<li>
    <span class="anatomy-swatch" style="--light:${brightness(n,mode==="exercise").toFixed(3)}"></span>
    <span>${name}</span><strong>${mode==="exercise"?(n>=1?"Primary":"Secondary"):formats(n)+" sets"}</strong>
  </li>`).join("")}</ul>`;
}
function render(figure,values={},mode="volume",style="anatomy"){
  const exercise=mode==="exercise";
  const key=regionMarkup(values,mode);
  if(!models.has(figure))return `<div class="anatomy-set-only" aria-label="Muscle groups">${key}</div>`;
  const id="reptrace-figure-"+(++counter);
  const athlete=style==="athlete"?window.REPTRACE_ATHLETES?.[figure]:null;
  const {width,height}=dimensions;
  const registry=window.ANATOMY_MUSCLES.filter(m=>m.gender===figure);
  const offset=m=>`translate(${(m.offset?.x||0)*.2645833333} ${(m.offset?.y||0)*.2645833333})`;
  const maskId=id+(figure==="female"?"-f":"-m");
  const panel=(view,x)=>{
    if(athlete?.[view]){
      const {left,top,width,height,regions,asset}=athlete[view];
      const tint=id+"-athlete-tint-"+view;
      const paths=Object.entries(regions).flatMap(([group,regionPaths])=>{
        const opacity=brightness(values[group],exercise);
        if(!opacity||!Object.hasOwn(masks,group))return [];
        return regionPaths.map(({d,axis})=>`<path data-muscle="${group}" class="anatomy-highlight athlete-highlight" d="${d}" opacity="${opacity.toFixed(4)}" style="fill:url(#${tint})"${axis?` transform="translate(${2*axis} 0) scale(-1 1)"`:""}/>`);
      }).join("");
      return `<svg x="${x}" y="0" width="360" height="542" viewBox="${left} ${top} ${width} ${height}" class="anatomy-person athlete-person">
        <defs><radialGradient id="${tint}" cx="49%" cy="45%" r="66%">
          <stop offset="0%" stop-color="#d5ff6d"/>
          <stop offset="52%" stop-color="#bdf738" stop-opacity=".93"/>
          <stop offset="100%" stop-color="#8bc222" stop-opacity=".53"/>
        </radialGradient></defs>
        <image class="athlete-image" href="${asset}" x="${left}" y="${top}" width="${width}" height="${height}"/>
        <g class="anatomy-highlights">${paths}</g></svg>`;
    }
    const paths=Object.entries(masks).flatMap(([group,criteria])=>{
      const opacity=brightness(values[group],exercise);
      if(!opacity||!criteria[view])return [];
      return registry.filter(m=>m.view===view&&criteria[view].includes(m.id.replace(/_female$/,""))).map(m=>
        `<path data-muscle="${group}" class="anatomy-highlight" d="${m.d}" transform="${offset(m)}" opacity="${opacity.toFixed(4)}"${criteria.clip?` clip-path="url(#${maskId}-${criteria.clip})"`:""} />`);
    }).join("");
    const image=figure==="female"?`anatomy-female-${view}.webp`:`anatomy-${view}.webp`;
    const zone=figure==="female"
      ? { a1:58, a2:136, aW:15, l1:37, l2:150, lW:25 }
      : { a1:52, a2:142, aW:18, l1:25, l2:156, lW:31 };
    return `<svg x="${x}" y="0" width="360" height="542" viewBox="0 0 ${width} ${height}" class="anatomy-person">
      ${view==="front"?`<defs>
        <clipPath id="${maskId}-anterior"><rect x="${zone.a1}" y="0" width="${zone.aW}" height="542"/><rect x="${zone.a2}" y="0" width="${zone.aW}" height="542"/></clipPath>
        <clipPath id="${maskId}-lateral"><rect x="${zone.l1}" y="0" width="${zone.lW}" height="542"/><rect x="${zone.l2}" y="0" width="${zone.lW}" height="542"/></clipPath>
      </defs>`:""}
      <image href="${image}" x="0" y="0" width="${width}" height="${height}" preserveAspectRatio="xMidYMid meet"/>
      <g class="anatomy-highlights">${paths}</g>
    </svg>`;
  };
  const count=Object.keys(masks).filter(k=>number(values[k])>0).length;
  return `<div class="anatomy-display anatomy-display-${mode}${athlete?" athlete-display":""}">
    <svg class="muscle-body muscle-body-v82" viewBox="0 0 760 574" role="img" aria-label="${figure==="female"?"Female":"Male"} figure, ${athlete?"athlete":"anatomy"} style, front and back, ${count} highlighted muscle groups">
    ${panel("front",10)}${panel("back",390)}
    <text x="190" y="571" text-anchor="middle">FRONT</text><text x="570" y="571" text-anchor="middle">BACK</text>
    </svg>
    <div class="anatomy-legend"><span class="small">${exercise?"Primary muscles are brighter.":"Brighter lime = more effective sets."}</span>${key}</div>
  </div>`;
}
// Reuse the workout map's registered Athlete paths for direct muscle picking.
function renderPicker(figure,view,selected=[]){
  if(!models.has(figure)||!["front","back"].includes(view))return "";
  const panel=window.REPTRACE_ATHLETES?.[figure]?.[view];
  if(!panel)return "";
  const {left,top,width,height,regions,asset}=panel;
  const grouped={};
  for(const [key,paths] of Object.entries({...regions,...panel.pickerRegions})){
    const group=key.endsWith(" Delts")?"Shoulders":key;
    (grouped[group]||(grouped[group]=[])).push(...paths);
  }
  const groups=Object.entries(grouped).map(([group,paths])=>
    `<g class="rtw-muscle-shape" role="button" tabindex="0" data-map="${group}" aria-label="${group}" aria-pressed="${selected.includes(group)}"><title>${group}</title>${paths.map(({d,axis})=>
      `<path d="${d}"${axis?` transform="translate(${2*axis} 0) scale(-1 1)"`:""}/>`).join("")}</g>`).join("");
  return `<svg class="rtw-muscle-svg" viewBox="${left} ${top} ${width} ${height}" role="group" aria-label="${view} muscle map"><image href="${asset}" x="${left}" y="${top}" width="${width}" height="${height}" aria-hidden="true"/>${groups}</svg>`;
}
window.RepTraceAnatomy=Object.freeze({render,brightness,renderPicker});
})();
