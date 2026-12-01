import drawPlant from "./plant-diagram.js";

const $ = id => document.getElementById(id);
const el = (tag, text, cls) => {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
const descriptions = {Leaf:"Blade, veins and edges", Stem:"Stalk and branches", Fruit:"Skin, shape and flesh",
  Roots:"Below the soil line", "Whole plant":"Growth and overall appearance"};
const icons = {
  Leaf:'<path d="M5 23Q1 6 25 4Q27 26 5 23Z" fill="#80a66b"/><path d="m4 25 17-16M11 18l-1-5m5 1 5-1"/>',
  Stem:'<path d="M12 26q5-10 3-22m-1 12L6 9m10 2 8-5" stroke-width="3"/><path d="M5 7q7-2 7 6Q5 14 5 7m14 1q0-6 8-5-1 6-8 5" fill="#91ae73"/>',
  Fruit:'<path d="M15 9C0 5 2 25 12 26c3 0 3-1 5 0 10 1 16-21 0-17Z" fill="#d17c59"/><path d="m10 8 5 2 6-3-4 0 1-4-4 5-3-2"/>',
  Roots:'<path d="m15 3 1 8-2 15m2-17-6 7-5 3m10-8 7 6 5 2m-11-5 4 10m-9-10-2 8m15-5 1 7" stroke="#996d4b" stroke-width="2"/>',
  "Whole plant":'<path d="M15 26V11m0 8-5-4m5 1 6-6"/><path d="M15 17Q4 17 4 8q10 0 11 9m1-5Q15 3 25 3q0 10-9 9" fill="#85a66e"/><path d="m6 26 18 0"/>'
};
let guide, localAPI, part=null, symptom=null, busy=false, places=[], weather=null;
let active=null;
const prefix="tap-plant.case.";
const cache=new Map();
function busyState(value) {
  busy=value;
  for (const button of document.querySelectorAll("#observation button, .answers button")) button.disabled=value;
  $("entry").setAttribute("aria-busy",String(value));
}
const setDiagram = drawPlant($("inspect"), choose);
function choose(value) {
  if (!guide) {setDiagram(null);return;}
  if (busy) {setDiagram(part);return;}
  part=value;symptom=null;setDiagram(value);
  $("pick").hidden=!!part;$("observation").hidden=!part;$("status").textContent="";
  $("note").value="";$("note").required=false;$("note-label").textContent="Field notes (optional)";
  if (!part) return;
  $("symptom-title").textContent=part==="Whole plant"?"What changed across the plant?":
    part==="Roots"?"What changed on the roots?":"What changed on the "+part.toLowerCase()+"?";
  $("symptoms").replaceChildren();
  for (const name of Object.keys(guide.parts[part])) {
    const b=el("button",name);b.type="button";b.setAttribute("aria-pressed","false");
    b.onclick=()=>{symptom=name;for(const other of $("symptoms").children)other.setAttribute("aria-pressed",String(other===b));
      $("note").required=name==="Something else";$("note-label").textContent=$("note").required?"Describe the change":"Field notes (optional)";};
    $("symptoms").append(b);
  }
  if (matchMedia("(max-width:730px)").matches) $("symptom-title").focus();
}
function listParts(){
  for(const name of Object.keys(descriptions)){
    const b=$("part-row").content.firstElementChild.cloneNode(true);
    b.querySelector("strong").textContent=name;b.querySelector("small").textContent=descriptions[name];
    b.querySelector(".art").innerHTML='<svg viewBox="0 0 30 30" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>';
    b.onclick=()=>choose(name);$("part-list").append(b);
  }
}
async function json(url,options={}) {
  const r=await fetch(url,options);
  if(!r.ok)throw Error("Request failed ("+r.status+").");
  return r.json();
}
const day=(date)=>date.toISOString().slice(0,10);
const shift=(date,n)=>new Date(date.getTime()+n*86400000);
function clearWeather(){weather=null;places=[];$("places").hidden=true;$("places").replaceChildren();$("weather-status").textContent="";}
$("town").oninput=clearWeather;
$("onset").max=day(new Date());
$("onset").onchange=()=>{weather=null;};
$("places").onchange=()=>{weather=null;};
$("find").onclick=async()=>{
  clearWeather();const town=$("town").value.trim();if(!town)return;
  $("find").disabled=true;$("weather-status").textContent="Looking up towns…";
  try {
    const data=await json("https://geocoding-api.open-meteo.com/v1/search?"+new URLSearchParams({name:town,count:5,language:"en"}),{signal:AbortSignal.timeout(8000)});
    if(town!==$("town").value.trim())return;
    places=data.results||[];
    for(const [i,p] of places.entries())$("places").add(new Option([...new Set([p.name,p.admin1,p.country].filter(Boolean))].join(", "),i));
    $("places").hidden=!places.length;$("weather-status").textContent=places.length?"Weather will use the selected town.":"Town not found. Try a nearby town.";
  } catch {$("weather-status").textContent="Town lookup unavailable. You can continue the field check.";}
  finally{$("find").disabled=false;}
};
async function localWeather(){
  const p=places[Number($("places").value)];if(!p)return null;
  const today=new Date(),onset=$("onset").value?new Date($("onset").value+"T00:00:00Z"):null;
  const end=onset?new Date(Math.min(+shift(onset,2),+today)):today;
  const params=new URLSearchParams({latitude:p.latitude,longitude:p.longitude,timezone:p.timezone||"auto",
    start_date:day(shift(onset||end,-3)),end_date:day(end),daily:"precipitation_sum,temperature_2m_max,relative_humidity_2m_mean"});
  const endpoint=end<shift(today,-7)?"archive-api.open-meteo.com/v1/archive":"api.open-meteo.com/v1/forecast";
  const {daily:d}=await json("https://"+endpoint+"?"+params,{signal:AbortSignal.timeout(8000)});
  const series=[d.precipitation_sum,d.temperature_2m_max,d.relative_humidity_2m_mean];
  if(!d.time.length||series.some(s=>s.length!==d.time.length||!s.every(Number.isFinite)))throw Error("Incomplete weather");
  const sum=a=>a.reduce((t,n)=>t+n,0);
  return {place:$("places").selectedOptions[0].text,start:d.time[0],end:d.time.at(-1),rain:+sum(series[0]).toFixed(1),
    high:Math.max(...series[1]),humidity:Math.round(sum(series[2])/d.time.length)};
}
async function assess(c){
  if(localAPI)return json("./api/assess",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(c),signal:AbortSignal.timeout(120000)});
  let node=guide.nodes[guide.parts[c.part][c.symptom]];
  for(const a of c.answers)node=guide.nodes[node.next[a.answer]];
  return node;
}
function persist(c){
  cache.set(c.id,c);
  try{localStorage.setItem(prefix+c.id,JSON.stringify(c));return true;}catch{return false;}
}
function read(id){
  try{const raw=localStorage.getItem(prefix+id);if(raw)return JSON.parse(raw);}catch{}
  return cache.get(id);
}
function allCases(){
  const all=new Map(cache);
  try{for(const key of Object.keys(localStorage)){if(key.startsWith(prefix)){const c=read(key.slice(prefix.length));if(c)all.set(c.id,c);}}}catch{}
  return [...all.values()].sort((a,b)=>b.created.localeCompare(a.created));
}
$("change").onclick=()=>{choose(null);$("part-list").querySelector("button").focus();};
$("observation").onsubmit=async e=>{
  e.preventDefault();if(busy)return;
  if(!symptom){$("status").textContent="Choose the change you can see.";$("symptoms").firstChild.focus();return;}
  if(!$("crop").value.trim()||($("note").required&&!$("note").value.trim())){$("status").textContent="Enter a crop and describe the change.";return;}
  if ($("town").value.trim() && !places.length && !$("weather-status").textContent) {
    $("observation").querySelector("details").open=true;
    $("find").click();$("status").textContent="Confirm the town shown, then get your field check.";return;
  }
  busyState(true);$("status").textContent="Checking the field guide…";
  try {
    let weatherStatus=$("town").value.trim()?"Town was not selected.":"No town supplied.";
    try{weather=await localWeather();}catch{weather=null;weatherStatus="Weather unavailable for this observation.";}
    const c={id:crypto.randomUUID(),created:new Date().toISOString(),crop:$("crop").value.trim(),part,symptom,
      note:$("note").value.trim(),onset:$("onset").value,answers:[],weather,weatherStatus,mode:localAPI?"Local document assessment":"Guided field check"};
    c.result=await assess(c);c.stored=persist(c);active=c;location.hash="case/"+c.id;
    $("status").textContent="";
  }catch{$("status").textContent="The assessment could not finish. Your observation is still here. Try again.";}
  finally{busyState(false);}
};
function details(root,title){const box=el("details");box.append(el("summary",title));root.append(box);return box;}
function showCase(c){
  const root=$("case-body");root.replaceChildren();active=c;
  const back=el("a","New observation","back");back.href="#inspect";root.append(back,el("h1",c.crop),el("p",c.part+" · "+c.symptom+" · "+new Date(c.created).toLocaleDateString()));
  const r=c.result,card=el("div",null,"action");root.append(card);
  card.append(el("h2","Next field check"),el("p",r.action));
  if(r.question){
    const q=r.question;card.append(el("h3",q.prompt));const options=el("div",null,"answers");card.append(options);
    for(const answer of q.options){const b=el("button",answer);options.append(b);
      b.onclick=async()=>{if(busy)return;busyState(true);const next={...c,answers:[...c.answers,{key:q.key,prompt:q.prompt,answer}]};
        try{next.result=await assess(next);next.stored=persist(next);if(location.hash==="#case/"+c.id)showCase(next);}
        catch{card.append(el("p","Could not update this case. Please try again."));}finally{busyState(false);}};}
  }
  root.append(el("p",r.gap));
  for(const cause of r.causes){root.append(el("h3",cause.name),el("blockquote",cause.quote+" ["+cause.source+"]"));}
  const evidence=details(root,"Supporting guide passages");
  evidence.append(el("p",c.mode==="Guided field check"?"This published guide uses the selected symptom and follow-up answers. Crop names and field notes are saved with your case.":c.mode));
  if(!r.sources.length)evidence.append(el("p","This is an observation check. No passage establishes a cause for this report."));
  for(const s of r.sources)evidence.append(el("strong",s.id+" · "+s.guide),el("small"," · "+s.file),el("blockquote",s.text));
  const weatherBox=details(root,"Local weather");const w=c.weather;
  weatherBox.append(el("p",w?w.place+" · "+w.start+" to "+w.end:c.weatherStatus));
  if(w)weatherBox.append(el("p",w.rain+" mm rain · "+w.high+" °C peak high · "+w.humidity+"% mean humidity"),el("small","Modeled estimate from Open-Meteo"));
  const history=details(root,"Observations");
  history.append(el("p",c.symptom+(c.note?" · "+c.note:"")));
  if(c.onset)history.append(el("p","First noticed "+c.onset));
  for(const a of c.answers)history.append(el("p",a.prompt+" — "+a.answer));
  if(c.stored===false)root.append(el("p","Browser storage is unavailable. This case will last for this session."));
}
function route(){
  const [page,id]=location.hash.slice(1).split("/");
  const view=page==="saved"?"saved":page==="case"&&id?"case":"inspect";
  for(const key of ["inspect","saved","case"])$(key).hidden=key!==view;
  for(const key of ["inspect","saved"]) {const link=$(key+"-link");if(key===(view==="case"?"saved":view))link.setAttribute("aria-current","page");else link.removeAttribute("aria-current");}
  if(view==="case"){const c=active?.id===id?active:read(id);if(!c){location.replace("#saved");return;}showCase(c);}
  if(view==="saved"){
    const list=$("saved-list");list.replaceChildren();const cases=allCases();
    if(!cases.length){list.append(el("p","Your first completed observation will appear here."));const a=el("a","Start a field check","back");a.href="#inspect";list.append(a);}
    for(const c of cases){const b=el("button",null,"case-row");b.append(el("strong",c.crop+" · "+c.part),el("small",c.symptom+" · "+new Date(c.created).toLocaleDateString()));b.onclick=()=>{active=c;location.hash="case/"+c.id;};list.append(b);}
  }
  if(view==="inspect"&&active){active=null;$("observation").reset();clearWeather();choose(null);}
  window.scrollTo(0,0);
}
try {
  [guide,{python:localAPI}]=await Promise.all([json("./checks.json"),json("./runtime.json")]);
  listParts();route();window.addEventListener("hashchange",route);
}catch{$("status").textContent="The field guide could not load. Refresh to try again.";}
