(() => {
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const STORAGE_KEY = "elsewhere-trip-studio-v1";
  const PACK_KEY = "elsewhere-packing-v1";
  const defaultPacking = {
    "Essentials": ["ID / passport","Wallet and cards","Phone and charger","Travel tickets / confirmations"],
    "Clothing": ["Everyday outfits","Comfortable shoes","Sleepwear","Weather-appropriate layer"],
    "On the go": ["Water bottle","Sunscreen","Personal medication","Headphones"]
  };
  let trips = [];
  let currentTripId = null;
  let itinerary = [];
  let packing = defaultPacking;
  let toastTimer;
  const dateFmt = value => value ? new Date(value+"T00:00:00").toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"}) : "Dates not set";
  const money = n => "₹"+Number(n||0).toLocaleString("en-IN");
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); $("#save-state").textContent="Saved just now"; } catch { $("#save-state").textContent="Could not save"; } };
  const notify = msg => { const t=$("#toast"); t.textContent=msg; t.classList.add("show"); clearTimeout(toastTimer); toastTimer=setTimeout(()=>t.classList.remove("show"),2300); };
  function showView(name) {
    $$(".view").forEach(v=>v.classList.remove("active-view"));
    $("#"+name+"-view").classList.add("active-view");
    $$(".side-link").forEach(b=>b.classList.toggle("active",b.dataset.view===name));
    $("#crumb-current").textContent = name==="overview"?"My trips":name==="planner"?"Trip studio":"Checklists";
    window.scrollTo({top:0,behavior:"smooth"});
  }
  function freshTrip() {
    currentTripId=null; itinerary=[];
    ["trip-name","origin","destination","start-date","end-date"].forEach(id=>$("#"+id).value=""); $("#trip-days").value=3;
    $("#travellers").value="Just me"; $("#pace").value="Balanced"; $("#budget").value=30000;
    $$(".interest").forEach((b,i)=>b.classList.toggle("selected",i===0));
    renderItinerary(); updateSummary(); showView("planner");
  }
  function formTrip() {
    return {id:currentTripId||("trip-"+Date.now()),origin:$("#origin").value.trim(),days:dayCount(),name:$("#trip-name").value.trim()||($("#destination").value.trim()? "A trip to "+$("#destination").value.trim():"Untitled trip"),destination:$("#destination").value.trim(),start:$("#start-date").value,end:$("#end-date").value,travellers:$("#travellers").value,pace:$("#pace").value,budget:Number($("#budget").value)||0,interests:$$(".interest.selected").map(b=>b.dataset.interest),itinerary};
  }
  function saveTrip() {
    const trip=formTrip(); currentTripId=trip.id;
    const idx=trips.findIndex(t=>t.id===trip.id);
    if(idx>=0) trips[idx]=trip; else trips.unshift(trip);
    write(STORAGE_KEY,trips); renderTrips(); updateSummary(); notify("Trip saved to your collection");
  }
  function openTrip(id) {
    const t=trips.find(x=>x.id===id); if(!t)return;
    currentTripId=t.id; itinerary=Array.isArray(t.itinerary)?t.itinerary:[];
    $("#trip-name").value=t.name==="Untitled trip"?"":t.name;
    $("#origin").value=t.origin||""; $("#trip-days").value=t.days||3; $("#destination").value=t.destination||""; $("#start-date").value=t.start||""; $("#end-date").value=t.end||"";
    $("#travellers").value=t.travellers||"Just me"; $("#pace").value=t.pace||"Balanced"; $("#budget").value=t.budget||0;
    $$(".interest").forEach(b=>b.classList.toggle("selected",(t.interests||[]).includes(b.dataset.interest)));
    renderItinerary(); updateSummary(); showView("planner");
  }
  function renderTrips() {
    const host=$("#trip-cards"); host.innerHTML="";
    trips.forEach(t=>{
      const card=document.createElement("button"); card.className="trip-card"; card.type="button";
      card.innerHTML='<span class="trip-tag">YOUR COLLECTION</span><span class="trip-accent">↗</span><h3></h3><p></p><div class="trip-foot"><span></span><span>Open trip →</span></div>';
      $("h3",card).textContent=t.name; $("p",card).textContent=t.destination||"Destination to be decided";
      $(".trip-foot span",card).textContent=t.start?dateFmt(t.start)+" — "+dateFmt(t.end):"Dates not set";
      card.addEventListener("click",()=>openTrip(t.id)); host.append(card);
    });
    const add=document.createElement("button"); add.className="trip-card new-card"; add.type="button";
    add.innerHTML='<span class="plus">＋</span><h3>A new adventure</h3><p>Start with a place or just a feeling.</p>'; add.addEventListener("click",freshTrip); host.append(add);
    if(!trips.length){const hint=document.createElement("p");hint.className="muted";hint.textContent="Your collection is waiting for its first story.";host.prepend(hint);}
  }
  function dayCount() { return Math.max(1,Math.min(30,Number($("#trip-days")?.value)||3)); }
  function updateSummary() {
    const n=dayCount(); $("#days-count").textContent=n||"—";
    $("#summary-destination").textContent=$("#origin").value.trim()?$("#origin").value.trim()+" → "+($("#destination").value.trim()||"…"):($("#destination").value.trim()||"Not set");
    $("#summary-travellers").textContent=$("#travellers").value;
    if($("#summary-budget"))$("#summary-budget").textContent=money($("#budget").value);
    $("#progress-fill").style.width=Math.min(100,(itinerary.length/Math.max(1,n))*100)+"%";
  }
  const interestTags = {
    Food:["restaurant","cafe","marketplace","fast_food"], Nature:["park","garden","beach","waterfall","viewpoint","nature_reserve"],
    Culture:["museum","gallery","arts_centre","theatre","attraction"], Adventure:["viewpoint","beach","sports_centre","theme_park","trail"],
    Rest:["park","garden","spa","beach","waterfront"], History:["historic","castle","monument","archaeological_site","museum","place_of_worship"]
  };
  const clean = value => String(value||"").replace(/[<>]/g,"").trim();
  const osmName = p => p.tags?.name || p.tags?.["name:en"] || p.tags?.tourism || p.tags?.historic || p.tags?.amenity || "Local place";
  const categoryOf = p => p.tags?.tourism || p.tags?.historic || p.tags?.leisure || p.tags?.natural || p.tags?.amenity || p.tags?.shop || "place";
  const coordsOf = p => ({lat:p.lat??p.center?.lat,lon:p.lon??p.center?.lon});
  const distanceKm = (a,b) => {const r=6371,rad=x=>x*Math.PI/180,dLat=(b.lat-a.lat)*Math.PI/180,dLon=(b.lon-a.lon)*Math.PI/180;const q=Math.sin(dLat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dLon/2)**2;return 2*r*Math.asin(Math.sqrt(q));};
  async function geocodeLocation(place) {
    const response=await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q="+encodeURIComponent(place),{headers:{Accept:"application/json"}});
    if(!response.ok) throw new Error("Could not look up "+place+". Check the spelling and try again.");
    const rows=await response.json(); if(!rows.length) throw new Error("Location not found: "+place);
    return {loc:rows[0],lat:Number(rows[0].lat),lon:Number(rows[0].lon)};
  }
  async function destinationResearch(destination) {
    const geoUrl="https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&addressdetails=1&q="+encodeURIComponent(destination);
    const geo=await fetch(geoUrl,{headers:{Accept:"application/json"}});
    if(!geo.ok) throw new Error("Destination lookup is temporarily unavailable. Try again in a moment.");
    const places=await geo.json(); if(!places.length) throw new Error("I couldn't find that destination. Try a city, region or country name.");
    const loc=places[0],lat=Number(loc.lat),lon=Number(loc.lon);
    const query='[out:json][timeout:25];(node(around:12000,'+lat+','+lon+')[tourism~"attraction|museum|viewpoint|gallery|artwork"];way(around:12000,'+lat+','+lon+')[tourism~"attraction|museum|viewpoint|gallery"];relation(around:12000,'+lat+','+lon+')[tourism~"attraction|museum"];node(around:12000,'+lat+','+lon+')[historic];way(around:12000,'+lat+','+lon+')[historic];node(around:12000,'+lat+','+lon+')[leisure~"park|garden"];way(around:12000,'+lat+','+lon+')[leisure~"park|garden"];node(around:12000,'+lat+','+lon+')[natural~"beach|waterfall"];node(around:12000,'+lat+','+lon+')[amenity~"marketplace|arts_centre|theatre"];);out center tags 80;';
    let found=[];
    for(const endpoint of ["https://overpass-api.de/api/interpreter","https://overpass.kumi.systems/api/interpreter"]){
      try{const res=await fetch(endpoint,{method:"POST",body:query,headers:{"Content-Type":"text/plain"}});if(res.ok){const data=await res.json();found=data.elements||[];if(found.length)break;}}catch(e){}
    }
    const seen=new Set();
    found=found.map(p=>({...p,...coordsOf(p)})).filter(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&p.tags?.name&&!seen.has(p.tags.name)&&(seen.add(p.tags.name),true));
    return {loc,lat,lon,places:found};
  }
  function scorePlace(p,interests){
    const tags=p.tags||{},hay=[...Object.values(tags)].join(" ").toLowerCase();let score=0;
    interests.forEach(i=>(interestTags[i]||[]).forEach(tag=>{if(Object.values(tags).includes(tag))score+=4;}));
    if(tags.tourism==="attraction"||tags.tourism==="museum")score+=2;
    if(tags.wikipedia||tags.wikidata)score+=1;
    if(/closed|disused|abandoned/.test(hay))score-=10;
    return score;
  }
  function mapsSearch(q){return "https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(q);}
  function mapsDirections(from,to){return "https://www.google.com/maps/dir/?api=1&origin="+encodeURIComponent(from)+"&destination="+encodeURIComponent(to)+"&travelmode=driving";}
  function costEstimate(days,budget,travellers){
    const people=travellers==="Just me"?1:travellers==="Two travellers"?2:travellers==="Family"?4:travellers==="Friends"?4:3;
    const total=budget||0, perPerson=total/people;
    return {people,stay:Math.round(total*.38),food:Math.round(total*.27),local:Math.round(total*.18),activities:Math.round(total*.17),perPerson:Math.round(perPerson)};
  }
  async function makePlan() {
    const origin=$("#origin").value.trim(),destination=$("#destination").value.trim(),start="",end="";
    if(!origin){notify("Add your starting location.");$("#origin").focus();return;}
    if(!destination){notify("Add your destination.");$("#destination").focus();return;}
    const requestedDays=dayCount();
    if(start&&end&&end<start){notify("Return date must be after departure.");return;}
    const button=$("#generate-plan");button.disabled=true;button.textContent="Researching your destination…";
    const result=$("#auto-plan-result");result.hidden=false;result.innerHTML='<div class="researching"><span class="research-spinner"></span><strong>Researching '+clean(destination)+'</strong><p>Finding real places, grouping your days and estimating the trip essentials…</p></div>';
    try{
      const [research,originGeo]=await Promise.all([destinationResearch(destination),geocodeLocation(origin)]);
      const count=requestedDays,interests=$$(".interest.selected").map(b=>b.dataset.interest);
      const selected=research.places.map(p=>({...p,score:scorePlace(p,interests)})).sort((a,b)=>b.score-a.score);
      const chosen=[],used=new Set();
      while(chosen.length<Math.min(selected.length,Math.max(3,count*3))){let best=null,bestScore=-Infinity;for(const p of selected){if(used.has(p.id))continue;let proximity=0;if(chosen.length){const last=chosen[chosen.length-1];proximity=Math.max(-3,3-distanceKm(coordsOf(last),coordsOf(p))*.22);}const s=p.score+proximity+Math.random()*.15;if(s>bestScore){best=p;bestScore=s;}}if(!best)break;used.add(best.id);chosen.push(best);}
      const city=research.loc.display_name.split(",").slice(0,3).join(", ");
      let intercity=null; try { const rr=await fetch("https://router.project-osrm.org/route/v1/driving/"+originGeo.lon+","+originGeo.lat+";"+research.lon+","+research.lat+"?overview=false"); if(rr.ok){const rd=await rr.json();if(rd.routes?.[0])intercity={km:Math.round(rd.routes[0].distance/1000),hours:Math.round(rd.routes[0].duration/3600*10)/10};}} catch(e){}
      const dayTitles=["Arrival & first impressions","The heart of the destination","Local life & hidden corners","A day outdoors","Culture, food & discoveries","A slower change of pace","Your final wander"];
      itinerary=Array.from({length:count},(_,i)=>{
        const picks=chosen.slice(i*3,i*3+3);
        if(!picks.length&&chosen.length)picks.push(chosen[i%chosen.length]);
        const date="";
        return {title:dayTitles[i%dayTitles.length],date,notes:picks.length?"A suggested day around "+picks.map(osmName).join(", ")+". Times are flexible; check venue opening hours before setting out.":"Explore the destination at your own pace. Use the local discovery links below to find current attractions and experiences.",stops:picks.map((p,j)=>({name:osmName(p),category:categoryOf(p).replaceAll("_"," "),lat:p.lat,lon:p.lon,slot:["09:30","13:00","16:00"][j],duration:["1.5–2 hours","1–1.5 hours","1–2 hours"][j],address:p.tags["addr:street"]||p.tags["addr:place"]||city}))};
      });
      const totalBudget=Number($("#budget").value)||0; const budget={travel:Math.round(totalBudget*.25),stay:Math.round(totalBudget*.30),food:Math.round(totalBudget*.25),local:Math.round(totalBudget*.10),activities:Math.round(totalBudget*.10)};
      const allNames=chosen.slice(0,8).map(osmName);
      let weatherText="A reliable forecast is not available this far ahead; check again 3–5 days before departure.";
      if(start&&new Date(start)>=new Date(new Date().toDateString())&&Math.ceil((new Date(start)-new Date())/86400000)<=15){
        try{const wx=await fetch("https://api.open-meteo.com/v1/forecast?latitude="+research.lat+"&longitude="+research.lon+"&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code&timezone=auto&start_date="+start+"&end_date="+(end&&end>=start?end:start));if(wx.ok){const wd=await wx.json();const idx=wd.daily?.time?.indexOf(start)??-1;if(idx>=0)weatherText="Forecast for departure: "+wd.daily.temperature_2m_min[idx]+"–"+wd.daily.temperature_2m_max[idx]+"°C, rain chance "+(wd.daily.precipitation_probability_max?.[idx]??"—")+"%. Check again before leaving.";}}catch(e){}
      }
      result.innerHTML="";
      const head=document.createElement("div");head.className="plan-overview";
      const label=document.createElement("div");label.className="eyebrow";label.textContent="YOUR TRIP, RESEARCHED";head.append(label);
      const title=document.createElement("h3");title.textContent=city;head.append(title);
      const desc=document.createElement("p");desc.textContent=originGeo.loc.display_name.split(",").slice(0,2).join(", ")+" → "+city+" · "+count+" days · "+research.places.length+" named places found";head.append(desc);
      const grid=document.createElement("div");grid.className="plan-links";
      [[ "Starting point & destination route",mapsDirections(origin,destination) ],["Explore destination map",mapsSearch(destination+" attractions") ],["Find stays nearby",mapsSearch("budget hotels and homestays in "+destination)],["Restaurants & local food",mapsSearch("local restaurants in "+destination)],["Getting around",mapsSearch("public transport in "+destination)]].forEach(([txt,url])=>{const a=document.createElement("a");a.href=url;a.target="_blank";a.rel="noopener";a.textContent=txt+" ↗";grid.append(a);});
      head.append(grid);
      const costs=document.createElement("div");costs.className="cost-breakdown";
      costs.innerHTML='<div class="eyebrow">BUDGET ALLOCATION · TOTAL</div><strong>'+money(totalBudget)+'</strong><div class="cost-grid"><span>Travel to/from destination <b>'+money(budget.travel)+'</b></span><span>Accommodation <b>'+money(budget.stay)+'</b></span><span>Food & water <b>'+money(budget.food)+'</b></span><span>Local transport <b>'+money(budget.local)+'</b></span><span>Entry fees & activities <b>'+money(budget.activities)+'</b></span></div><small>Indicative allocation for one traveller, not live prices or confirmed availability. Verify fares and room rates before payment.</small>';
      const weather=document.createElement("p");weather.className="weather-note";weather.textContent="Weather: "+weatherText;
      result.append(head,costs); const travelNote=document.createElement("p");travelNote.className="weather-note";travelNote.textContent=intercity?"Road route estimate: about "+intercity.km+" km and "+intercity.hours+" hours one way. Actual journey time and fare depend on traffic and transport mode.":"Route distance could not be calculated automatically; use the route link above for current directions."; result.append(travelNote);
      if(!research.places.length){const note=document.createElement("p");note.className="research-note";note.textContent="The places database did not return individual attractions for this destination. Your day-by-day framework is ready, with live map searches for attractions, food and stays above.";result.append(note);}
      renderItinerary();updateSummary();notify("Your researched trip plan is ready.");
    }catch(err){result.innerHTML="";const p=document.createElement("p");p.className="research-error";p.textContent=err.message||"Could not research this destination right now. Please try again.";result.append(p);notify("Trip research could not be completed.");}
    finally{button.disabled=false;button.innerHTML='Build my complete trip <span>→</span>';}
  }
  function renderItinerary() {
    const host=$("#itinerary-list");host.innerHTML="";
    $("#itinerary-empty").style.display=itinerary.length?"none":"block";
    itinerary.forEach((day,i)=>{
      const row=document.createElement("div");row.className="day-card day-plan-card";
      const num=document.createElement("div");num.className="day-number";num.innerHTML=String(i+1).padStart(2,"0")+'<small>DAY</small>';
      const content=document.createElement("div");content.className="day-content";
      const heading=document.createElement("input");heading.setAttribute("aria-label","Day "+(i+1)+" title");heading.value=day.title||"";
      heading.addEventListener("input",e=>{itinerary[i].title=e.target.value;});
      const notes=document.createElement("textarea");notes.setAttribute("aria-label","Day "+(i+1)+" notes");notes.value=day.notes||"";
      notes.addEventListener("input",e=>{itinerary[i].notes=e.target.value;});
      content.append(heading,notes);
      if(day.date){const date=document.createElement("div");date.className="day-date";date.textContent=dateFmt(day.date);content.append(date);}
      (day.stops||[]).forEach(stop=>{
        const item=document.createElement("div");item.className="planned-stop";
        const time=document.createElement("span");time.className="stop-time";time.textContent=stop.slot;
        const detail=document.createElement("div");detail.className="stop-detail";
        const name=document.createElement("strong");name.textContent=stop.name;
        const meta=document.createElement("small");meta.textContent=stop.category+" · "+stop.duration;
        const address=document.createElement("small");address.textContent=stop.address;
        detail.append(name,meta,address);
        const link=document.createElement("a");link.href=mapsSearch(stop.name+" "+stop.address);link.target="_blank";link.rel="noopener";link.textContent="Map ↗";
        item.append(time,detail,link);content.append(item);
      });
      if(day.stops?.length>1){const route=document.createElement("a");route.className="day-route";route.href=mapsDirections(day.stops[0].name,day.stops[day.stops.length-1].name);route.target="_blank";route.rel="noopener";route.textContent="Open day route in Google Maps ↗";content.append(route);}
      const food=document.createElement("a");food.className="day-route";food.href=mapsSearch("local restaurants and cafes near "+(day.stops?.[0]?.address||$("#destination").value));food.target="_blank";food.rel="noopener";food.textContent="Find lunch & dinner nearby ↗";content.append(food);
      const del=document.createElement("button");del.className="day-delete";del.setAttribute("aria-label","Remove day");del.textContent="×";del.addEventListener("click",()=>{itinerary.splice(i,1);renderItinerary();updateSummary();});
      row.append(num,content,del);host.append(row);
    });
  }
  function renderPacking() {
    const host=$("#packing-list"); host.innerHTML="";
    Object.entries(packing).forEach(([group,items])=>{
      const section=document.createElement("section"); section.className="check-group";
      const h=document.createElement("h3");h.textContent=group;section.append(h);
      items.forEach((item,i)=>{
        const label=document.createElement("label");label.className="check-item";
        const input=document.createElement("input");input.type="checkbox";input.checked=!!item.done;
        input.addEventListener("change",()=>{if(typeof items[i]==="string")items[i]={text:items[i],done:input.checked};else items[i].done=input.checked;label.classList.toggle("done",input.checked);write(PACK_KEY,packing);});
        const span=document.createElement("span");span.textContent=typeof item==="string"?item:item.text;
        if(typeof item==="object"&&item.done)label.classList.add("done");
        label.append(input,span);section.append(label);
      });host.append(section);
    });
  }
  $("#add-item-form").addEventListener("submit",e=>{
    e.preventDefault();const v=$("#new-item").value.trim();if(!v)return;
    if(!packing["My extras"])packing["My extras"]=[];
    packing["My extras"].push({text:v,done:false});$("#new-item").value="";write(PACK_KEY,packing);renderPacking();
  });
  $("#new-trip-btn").addEventListener("click",freshTrip);
  $("#start-inspiration").addEventListener("click",freshTrip);
  $("#back-home").addEventListener("click",()=>showView("overview"));
  $("#checklist-home").addEventListener("click",()=>showView("overview"));
  $("#save-trip").addEventListener("click",saveTrip);
  $("#generate-plan").addEventListener("click",makePlan);
  $("#add-day").addEventListener("click",()=>{itinerary.push({title:"A day to explore",notes:"Add the places, moments and little details you want to remember."});renderItinerary();updateSummary();});
  $$(".side-link").forEach(b=>b.addEventListener("click",()=>showView(b.dataset.view)));
  $$(".interest").forEach(b=>b.addEventListener("click",()=>{b.classList.toggle("selected");}));
  ["origin","trip-days","trip-name","destination","start-date","end-date","travellers","pace","budget"].forEach(id=>$("#"+id).addEventListener("change",updateSummary));
  $("#start-date").addEventListener("change",()=>{if($("#end-date").value&&$("#end-date").value<$("#start-date").value)$("#end-date").value=$("#start-date").value;updateSummary();});
  trips=read(STORAGE_KEY,[]);packing=read(PACK_KEY,defaultPacking);renderTrips();renderPacking();updateSummary();
})();