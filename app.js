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
    ["trip-name","destination","start-date","end-date"].forEach(id=>$("#"+id).value="");
    $("#travellers").value="Just me"; $("#pace").value="Balanced"; $("#budget").value=30000;
    $$(".interest").forEach((b,i)=>b.classList.toggle("selected",i===0));
    renderItinerary(); updateSummary(); showView("planner");
  }
  function formTrip() {
    return {id:currentTripId||("trip-"+Date.now()),name:$("#trip-name").value.trim()||($("#destination").value.trim()? "A trip to "+$("#destination").value.trim():"Untitled trip"),destination:$("#destination").value.trim(),start:$("#start-date").value,end:$("#end-date").value,travellers:$("#travellers").value,pace:$("#pace").value,budget:Number($("#budget").value)||0,interests:$$(".interest.selected").map(b=>b.dataset.interest),itinerary};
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
    $("#destination").value=t.destination||""; $("#start-date").value=t.start||""; $("#end-date").value=t.end||"";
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
  function dayCount() {
    if(!$("#start-date").value||!$("#end-date").value)return 0;
    const a=new Date($("#start-date").value+"T00:00:00"),b=new Date($("#end-date").value+"T00:00:00");
    return Math.max(0,Math.round((b-a)/86400000)+1);
  }
  function updateSummary() {
    const n=dayCount(); $("#days-count").textContent=n||"—";
    $("#summary-destination").textContent=$("#destination").value.trim()||"Not set";
    $("#summary-travellers").textContent=$("#travellers").value;
    $("#summary-budget").textContent=money($("#budget").value);
    $("#progress-fill").style.width=Math.min(100,(itinerary.length/Math.max(1,n))*100)+"%";
  }
  const ideaBank = {
    Food:["Find a neighbourhood café and ease into the day","Try a local market or a regional speciality","Choose a memorable dinner; ask a local for a recommendation"],
    Nature:["Start with a scenic walk or green space","Spend time outdoors; keep the afternoon flexible","Find a viewpoint for a slow sunset"],
    Culture:["Visit a museum, gallery or cultural quarter","Explore architecture, craft or a local creative scene","Catch a performance or browse an independent bookshop"],
    Adventure:["Choose one active experience that feels exciting","Explore a new area on foot or by bike","Leave room for a spontaneous detour"],
    Rest:["Keep the morning slow and unplanned","Take a long break somewhere you love","Make the evening intentionally quiet"],
    History:["Explore the old town or a heritage district","Visit a landmark and learn the story behind it","Look for a guided walk or a local history experience"]
  };
  function makePlan() {
    const count=dayCount()||3; const interests=$$(".interest.selected").map(b=>b.dataset.interest); const chosen=interests.length?interests:["Food","Culture","Rest"];
    itinerary=Array.from({length:Math.min(count,14)},(_,i)=>{
      const interest=chosen[i%chosen.length], ideas=ideaBank[interest];
      return {title:["Arrive & settle in","Explore at your own pace","A day to remember","Take the scenic way","One last wander"][i%5],notes:ideas[i%ideas.length]+". Add places and details that matter to you.",label:"DAY "+String(i+1).padStart(2,"0")};
    });
    renderItinerary(); updateSummary(); notify("A first draft is ready. Make it yours.");
  }
  function renderItinerary() {
    const host=$("#itinerary-list"); host.innerHTML="";
    $("#itinerary-empty").style.display=itinerary.length?"none":"block";
    itinerary.forEach((day,i)=>{
      const row=document.createElement("div"); row.className="day-card";
      row.innerHTML='<div class="day-number">'+String(i+1).padStart(2,"0")+'<small>DAY</small></div><div class="day-content"><input aria-label="Day '+(i+1)+' title"><textarea aria-label="Day '+(i+1)+' notes"></textarea></div><button class="day-delete" aria-label="Remove day">×</button>';
      $(".day-content input",row).value=day.title||"";
      $(".day-content textarea",row).value=day.notes||"";
      $(".day-content input",row).addEventListener("input",e=>{itinerary[i].title=e.target.value;});
      $(".day-content textarea",row).addEventListener("input",e=>{itinerary[i].notes=e.target.value;});
      $(".day-delete",row).addEventListener("click",()=>{itinerary.splice(i,1);renderItinerary();updateSummary();});
      host.append(row);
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
  ["trip-name","destination","start-date","end-date","travellers","pace","budget"].forEach(id=>$("#"+id).addEventListener("change",updateSummary));
  $("#start-date").addEventListener("change",()=>{if($("#end-date").value&&$("#end-date").value<$("#start-date").value)$("#end-date").value=$("#start-date").value;updateSummary();});
  trips=read(STORAGE_KEY,[]);packing=read(PACK_KEY,defaultPacking);renderTrips();renderPacking();updateSummary();
})();