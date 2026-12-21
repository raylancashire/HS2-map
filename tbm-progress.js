/* Independent FOI timeline; does not modify property data or route layers. */
(function(){
 const layer=L.layerGroup(), colours={Madeleine:'#007c91',Karen:'#812eb5'};
 const first=Date.UTC(2026,6,21), last=Date.UTC(2026,8,16), DAY=86400000;
 const dateAt=n=>new Date(first+n*DAY).toISOString().slice(0,10);
 const fmt=s=>s? s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4)+' '+s.slice(11):'Not crossed';
 const state=(r,d)=>!r.arrival?'Not crossed':d<r.arrival.slice(0,10)?'Not arrived':d>r.departure.slice(0,10)?'Completed':'In transit that day';
 const duration=r=>{const m=(Date.parse(r.departure+'Z')-Date.parse(r.arrival+'Z'))/60000;return `${Math.floor(m/1440)}d ${Math.floor(m%1440/60)}h ${m%60}m`;};
 const control=L.control({position:'bottomleft'}); let historical=true, panel, timer=null, data=null, slider, play, status, list, checks, roadStatus="Road alignment pending";
 let showDotDates=false;
 let selectedPopup=null, autoPopup=null, openingAuto=false, playbackPoints=[], playbackIndex=0;
 function linkDate(marker){marker.on("popupopen",()=>{if(openingAuto)return;stop();selectedPopup=marker;});marker.on("popupclose",()=>{if(autoPopup===marker)autoPopup=null;if(selectedPopup===marker){selectedPopup=null;if(timer===null)stop();}});return marker;}
 function applyDateLabel(marker){
  const info=marker._tbmDateLabel;if(!info)return;
  marker.unbindTooltip();
  if(showDotDates&&info.label){marker.bindTooltip(info.label,{permanent:true,direction:info.machine==='Madeleine'?'top':'bottom',offset:[0,info.machine==='Madeleine'?-5:5],className:'tbm-dot-date-label tbm-dot-date-'+info.machine.toLowerCase(),interactive:false,opacity:0.95});}
  else marker.bindTooltip(info.hover);
 }
 function registerDateLabel(marker,label,hover,machine){marker._tbmDateLabel={label,hover,machine};applyDateLabel(marker);}
 function compactDate(d){return d?new Date(d.slice(0,10)+'T12:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'}):'';}
 function closeAuto(){const m=autoPopup;autoPopup=null;if(m)m.closePopup();}
 function openNextPlaybackPoint(){closeAuto();const m=playbackPoints[playbackIndex++];if(!m)return;autoPopup=m;openingAuto=true;try{const popup=m.getPopup();const old=popup.options.autoPan;popup.options.autoPan=false;try{m.openPopup();}finally{popup.options.autoPan=old;}}finally{openingAuto=false;}}
 function advancePlayback(){if(playbackIndex<playbackPoints.length){openNextPlaybackPoint();return;}if(+slider.value===57){stop();return;}slider.value=+slider.value+1;render();}

 function shortDate(d){return d?new Date(d.slice(0,10)+"T12:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}):"No recorded date";}
 function stop(){closeAuto();selectedPopup=null;if(timer!==null){clearInterval(timer);timer=null;}if(play)play.textContent='Play';}
 control.onAdd=function(){
  panel=L.DomUtil.create('div','leaflet-control hs2-tbm-panel');
  panel.innerHTML=`<strong>TBM progress timeline</strong><button class="tbm-collapse" type="button" aria-expanded="true" aria-label="Collapse timeline">−</button><div class="tbm-body"><div class="tbm-date" aria-live="polite"></div><input aria-label="Timeline date" type="range" min="0" max="57" value="57"><div class="tbm-buttons"><button type="button" data-step="-1">Previous</button><button type="button" data-play>Play</button><button type="button" data-step="1">Next</button><button type="button" data-reset>All records</button></div><p>Move the slider or press Play to explore historical progress. Playback opens dated marker pop-ups in sequence.</p><div class="tbm-checks"><label><input type="checkbox" value="Madeleine" checked> <span style="color:#007c91">Madeleine</span></label><label><input type="checkbox" value="Karen" checked> <span style="color:#812eb5">Karen</span></label></div><div class="tbm-checks tbm-types"><label><input type="checkbox" data-kind="street" checked> Street transit</label><label><input type="checkbox" data-kind="diagram" checked> PDF progress dots</label><label><input type="checkbox" data-kind="undated" checked> Unlabelled PDF dots</label></div><label class="tbm-date-switch"><input type="checkbox" data-show-dot-dates> Show all dot dates</label><div class="tbm-status" role="status"></div><details><summary>Street transit records</summary><div class="tbm-records"></div></details><p>Large rings use named road crossings on the historical reference lines where available (north HS1 LINK is a visual proxy, not a verified HS2 bore). Where a line does not cross a road, a nearby road point may be used and labelled. Small dots = page 1, unchanged. <span class="tbm-road-status"></span> Grey = no visible date. Time zone unconfirmed. <a href="tbm-annex-a.pdf" target="_blank" rel="noopener">HS2 Annex A</a></p></div>`;
  const dateSwitch=panel.querySelector("[data-show-dot-dates]");dateSwitch.checked=showDotDates;dateSwitch.onchange=()=>{showDotDates=dateSwitch.checked;layer.eachLayer(applyDateLabel);};
  slider=panel.querySelector('input[type=range]');play=panel.querySelector('[data-play]');status=panel.querySelector('.tbm-status');list=panel.querySelector('.tbm-records');checks=[...panel.querySelectorAll('.tbm-checks input[value]')];
  L.DomEvent.disableClickPropagation(panel);L.DomEvent.disableScrollPropagation(panel);
  slider.oninput=()=>{historical=false;stop();render();};panel.querySelector("[data-reset]").onclick=()=>{stop();historical=true;slider.value=57;render();};checks.forEach(c=>c.onchange=render);panel.querySelectorAll("[data-kind]").forEach(c=>c.onchange=render);
  panel.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{stop();historical=false;slider.value=Math.max(0,Math.min(57,+slider.value+Number(b.dataset.step)));render();});
  play.onclick=()=>{if(timer!==null){stop();return;}if(historical||+slider.value===57)slider.value=0;historical=false;stop();play.textContent='Pause';timer=setInterval(advancePlayback,1800);render();};
  panel.querySelector('.tbm-collapse').onclick=e=>{const body=panel.querySelector('.tbm-body');body.hidden=!body.hidden;e.target.textContent=body.hidden?'+':'−';e.target.setAttribute('aria-expanded',String(!body.hidden));if(body.hidden)stop();};
  render();return panel;
 };
 function render(){if(!panel)return;const d=dateAt(+slider.value), dateText=new Date(d+'T12:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});panel.querySelector('.tbm-date').textContent=historical?'All historical records':'Timeline date: '+dateText;closeAuto();playbackPoints=[];playbackIndex=0;layer.clearLayers();panel.querySelector(".tbm-road-status").textContent=roadStatus;if(!data){status.textContent='Loading official transit records…';return;}
  const selected=checks.filter(c=>c.checked).map(c=>c.value);const rs=data.records.filter(r=>selected.includes(r.machine));const located=rs.filter(r=>r.approximateCoordinates);const groups=new Map();const visible=k=>panel.querySelector(`[data-kind="${k}"]`).checked;
  if(visible("diagram"))for(const p of data.diagramPoints||[]){if(!selected.includes(p.machine)||(!p.dateLabel&&!visible("undated")))continue;const dates=p.dateLabel?.split(" / ")||[],future=!historical&&dates.length&&d<dates[0],today=!historical&&dates.includes(d),c=p.dateLabel?colours[p.machine]:"#888";const marker=linkDate(L.circleMarker(p.coordinates,{radius:today?5:3.5,color:c,weight:today?2:1,fillColor:c,fillOpacity:future?.15:p.dateLabel?.9:.5,dashArray:p.dateUncertain?"2 2":null}).bindTooltip(`${p.machine} — ${p.dateLabel||"No visible date"}`).bindPopup(`<strong>${p.machine} — Annex A page 1</strong><br>Date label: ${p.dateLabel||"Not visible in PDF"}${p.dateUncertain?" (adjacent labels cannot be separated reliably)":""}<br><small>Approximate diagram-derived location on ${p.referenceLine}, historical reference only. No time or continuous position inferred.</small>`), `${p.machine} · ${dates.length?dates.map(shortDate).join(" / "):"No visible date in PDF"}${p.dateUncertain?" (uncertain)":""}`).addTo(layer);registerDateLabel(marker,dates.length?dates.map(compactDate).join(" / ")+(p.dateUncertain?" ?":""):"",`${p.machine} — ${p.dateLabel||"No visible date"}`,p.machine);if(today)playbackPoints.push(marker);}
  for(const r of located){const key=r.machine+':'+r.approximateCoordinates.join(',');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);}
  const popup=r=>`<strong>${r.street} — ${r.machine}</strong><br>Chainage: ${r.chainage}<br>Cutterhead arrival: ${fmt(r.arrival)}<br>Full machine departure: ${fmt(r.departure)}<br>Transit: ${duration(r)}${historical?"":`<hr><strong>Timeline status — ${dateText}</strong><br>${state(r,d)==="Not arrived"?"Not yet reached":state(r,d)==="Completed"?"Transit completed":"Transit in progress on this date"}`}<br><small>${r.roadPlacement||"Fallback approximate chainage location; road crossing not verified"}. ${r.referenceLine} is historical reference only; time zone unconfirmed.${r.machine==="Karen"&&r.chainage===6136?" HS2 supplied duplicate chainage 6136; road markers are placed independently.":""}</small>`;
  if(visible("street"))for(const group of groups.values()){const r=group[0],states=group.map(x=>state(x,d)),active=!historical&&states.includes('In transit that day'),done=historical||states.every(x=>x==='Completed'),future=!historical&&states.every(x=>x==='Not arrived');const c=colours[r.machine];const marker=L.circleMarker(r.approximateCoordinates,{radius:active?10:7,color:c,weight:active?4:2,fillColor:c,fillOpacity:future?0.02:done?.15:.12,dashArray:future?'3 3':null});marker.bindTooltip(group.map(x=>x.street).join(' / ')+' — '+r.machine).bindPopup(group.map(popup).join('<hr>')+(group.length>1?'<p>HS2 supplied the same chainage for both streets; location needs clarification.</p>':''));linkDate(marker,group.map(x=>`${x.machine} · ${x.street}: ${shortDate(x.arrival)} – ${shortDate(x.departure)}`).join(" | "));layer.addLayer(marker);registerDateLabel(marker,group.map(x=>compactDate(x.arrival)+"–"+compactDate(x.departure)).join(" / "),group.map(x=>x.street).join(" / ")+" — "+r.machine,r.machine);if(!historical&&group.some(x=>x.arrival.slice(0,10)===d))playbackPoints.push(marker);}
  if(timer!==null)openNextPlaybackPoint();
  status.textContent=historical?(selected.map(m=>`${m}: ${rs.filter(r=>r.machine===m&&r.arrival).length} recorded crossings`).join(' | ')||'Select a machine.'):selected.map(m=>{const a=rs.filter(r=>r.machine===m),n=a.filter(r=>state(r,d)==='Completed').length,active=a.filter(r=>state(r,d)==='In transit that day');return `${m}: ${n}/${a.filter(r=>r.arrival).length} completed${active.length?' · '+active.map(r=>r.street).join(', '):''}`;}).join(' | ')||'Select a machine.';
  list.replaceChildren();for(const r of rs){const el=document.createElement('button');el.type='button';el.className='tbm-record';el.textContent=`${r.street} · ${r.machine}: ${historical?(r.arrival?"Recorded transit":"Not crossed"):state(r,d)==="Not arrived"?"Not yet reached":state(r,d)}${r.arrival?' · '+fmt(r.arrival)+' – '+fmt(r.departure):''}`;el.disabled=!r.approximateCoordinates;el.onclick=()=>{if(!visible('street')){panel.querySelector('[data-kind=street]').checked=true;render();}map.panTo(r.approximateCoordinates);layer.eachLayer(m=>{if(m.getLatLng().equals(L.latLng(r.approximateCoordinates))&&m.options.color===colours[r.machine]&&m.options.radius>=7)m.openPopup();});};list.append(el);}
 }
 hs2BaseLayerControl.addOverlay(layer,'TBM progress timeline (FOI)');
 // Named-road geometry from OpenStreetMap; no street positions are treated as surveyed TBM locations.
 const roadNames={"Kilburn Lane (west)":"Kilburn Lane","Kilburn Lane (east)":"Kilburn Lane"};
 const roadQuery='[out:json][timeout:20];way[highway][name~"^(Kilburn Lane|Oliphant Street|Peach Road|Sixth Avenue|Fifth Avenue|Beethoven Street|Herries Street|Bravington Road)$",i](51.527,-0.220,51.536,-0.202);out geom;';
 async function alignRoads(){
  try{
   const ref=await fetch('hs2_queens_park_tunnel_centreline_2013.geojson').then(r=>{if(!r.ok)throw Error('reference unavailable');return r.json();});
   let osm;try{osm=JSON.parse(sessionStorage.getItem('hs2-tbm-roads-v1')||'null');}catch(_){}
   if(!osm?.elements?.length){
    for(const endpoint of ['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter']){
     try{const res=await fetch(endpoint+'?data='+encodeURIComponent(roadQuery),{signal:AbortSignal.timeout(18000)});if(!res.ok)throw Error('road HTTP '+res.status);const result=await res.json();if(result.elements?.length){osm=result;break;}}catch(_){}
    }
    if(!osm?.elements?.length)throw Error('road geometry unavailable');
    try{sessionStorage.setItem('hs2-tbm-roads-v1',JSON.stringify(osm));}catch(_){}
   }
   const roads=osm.elements.filter(e=>e.geometry?.length>1&&e.tags?.name).map(e=>({name:e.tags.name.toLowerCase(),line:turf.lineString(e.geometry.map(p=>[p.lon,p.lat]))}));
   let count=0,near=0;
   for(const r of data.records){
    if(!r.approximateCoordinates)continue;
    const [lat,lon]=r.approximateCoordinates,anchor=turf.point([lon,lat]);
    const lines=ref.features.filter(f=>f.properties.LINE===r.referenceLine);
    const named=roads.filter(w=>w.name===(roadNames[r.street]||r.street).toLowerCase());
    if(!lines.length||!named.length)continue;
    const dist=p=>turf.distance(anchor,p,{units:'meters'});
    let crossings=[];for(const l of lines)for(const w of named)crossings.push(...turf.lineIntersect(l,w.line).features);
    // Kilburn Lane has two distinct named crossing areas; the closest original anchor selects the branch.
    crossings.sort((a,b)=>dist(a)-dist(b));
    let p=crossings[0];
    if(p&&dist(p)<=250){r.roadPlacement='Approximate intersection of named OpenStreetMap road and historical tunnel reference';count++;}
    else{
     // A historical proxy can miss the modern road. Keep the marker on the named road, not an invented intersection.
     const candidates=named.map(w=>turf.nearestPointOnLine(w.line,anchor,{units:'meters'})).sort((a,b)=>dist(a)-dist(b));
     p=candidates[0];if(!p||dist(p)>150)continue;
     r.roadPlacement='Approximate point on named OpenStreetMap road; historical tunnel intersection not established';near++;
    }
    r.approximateCoordinates=[p.geometry.coordinates[1],p.geometry.coordinates[0]];
   }
   roadStatus=`Road alignment: ${count} intersections, ${near} nearby road points; ${data.records.filter(r=>r.arrival).length-count-near} unverified fallback locations. © OpenStreetMap contributors.`;
  }catch(e){roadStatus='Road geometry unavailable; showing unverified chainage fallback locations.';}
  if(panel&&map.hasLayer(layer))render();
 }
 const toggle=document.getElementById('showTbmProgress');let pending=null;
 function load(){if(!pending)pending=fetch('tbm-progress.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();}).then(v=>{data=v;if(map.hasLayer(layer))render();alignRoads();}).catch(e=>{pending=null;if(status&&map.hasLayer(layer))status.textContent='Unable to load TBM records: '+e.message;});return pending;}
 map.on('layeradd',e=>{if(e.layer!==layer)return;toggle.checked=true;historical=true;control.addTo(map);load();});
 map.on('layerremove',e=>{if(e.layer!==layer)return;toggle.checked=false;stop();control.remove();panel=null;layer.clearLayers();});
 toggle.onchange=()=>toggle.checked?layer.addTo(map):map.removeLayer(layer);
})();
