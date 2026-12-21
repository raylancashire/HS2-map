/* Independent FOI timeline; alignment display changes do not modify property data, route geometry, or distance calculations. */
(function(){
 const layer=L.layerGroup(), colours={Madeleine:'#007c91',Karen:'#812eb5'};
 const first=Date.UTC(2026,6,21), last=Date.UTC(2026,8,16), DAY=86400000;
 const dateAt=n=>new Date(first+n*DAY).toISOString().slice(0,10);
 const fmt=s=>s? s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4)+' '+s.slice(11):'Not crossed';
 const state=(r,d)=>!r.arrival?'Not crossed':d<r.arrival.slice(0,10)?'Not arrived':d>r.departure.slice(0,10)?'Completed':'In transit that day';
 const duration=r=>{const m=(Date.parse(r.departure+'Z')-Date.parse(r.arrival+'Z'))/60000;return `${Math.floor(m/1440)}d ${Math.floor(m%1440/60)}h ${m%60}m`;};
 const control=L.control({position:'bottomleft'}); let historical=true, panel, timer=null, data=null, slider, play, status, list, checks, roadStatus="Loading checked road-crossing coordinates…";
 let showDotDates=false;
 let comparePrevious=false;
 // The timeline is an independently georeferenced source for this local section.
 // Suppress the old route pane when using its traces, not the layer selections.
 function displayAlignedTraces(useAligned){
  const hide=!!useAligned&&!comparePrevious;
  const pane=map.getPane('hs2ExistingTunnelReference');
  if(pane)pane.style.display=hide?'none':'';
  const note=document.getElementById('tbmTunnelReferenceDisplayNote');
  if(note)note.hidden=!hide;
 }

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
  panel.innerHTML=`<strong>TBM progress timeline</strong><button class="tbm-collapse" type="button" aria-expanded="true" aria-label="Collapse timeline">−</button><div class="tbm-body"><div class="tbm-date" aria-live="polite"></div><input aria-label="Timeline date" type="range" min="0" max="57" value="57"><div class="tbm-buttons"><button type="button" data-step="-1">Previous</button><button type="button" data-play>Play</button><button type="button" data-step="1">Next</button><button type="button" data-reset>All records</button></div><p>Move the slider or press Play to explore historical progress. Playback opens dated marker pop-ups in sequence.</p><div class="tbm-checks"><label><input type="checkbox" value="Madeleine" checked> <span style="color:#007c91">Madeleine</span></label><label><input type="checkbox" value="Karen" checked> <span style="color:#812eb5">Karen</span></label></div><div class="tbm-checks tbm-types"><label><input type="checkbox" data-kind="street" checked> Street transit</label><label><input type="checkbox" data-kind="diagram" checked> PDF progress dots</label><label><input type="checkbox" data-kind="undated" checked> Unlabelled PDF dots</label><label><input type="checkbox" data-kind="trace" checked> Annex A tunnel lines</label></div><label class="tbm-date-switch"><input type="checkbox" data-compare-previous> Compare previous tunnel lines</label><label class="tbm-date-switch"><input type="checkbox" data-show-dot-dates> Show all dot dates</label><div class="tbm-status" role="status"></div><details><summary>Street transit records</summary><div class="tbm-records"></div></details><p>Large rings = named road centreline crossings (arrival–departure period, not exact machine positions). Small dots = original Annex A page 1 dates. Solid tunnel lines = georeferenced Annex A diagram (approximate, not surveyed alignments). Previous tunnel lines and editable-route buffer are hidden by default while these lines are shown; turn on the comparison to view them. Property distances still use the selected distance source. <span class="tbm-road-status"></span> Grey = no visible date. Time zone unconfirmed. <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">Road data © OpenStreetMap contributors</a>. <a href="tbm-annex-a.pdf" target="_blank" rel="noopener">HS2 Annex A</a></p></div>`;
  const dateSwitch=panel.querySelector("[data-show-dot-dates]");dateSwitch.checked=showDotDates;dateSwitch.onchange=()=>{showDotDates=dateSwitch.checked;layer.eachLayer(applyDateLabel);};
  const compareSwitch=panel.querySelector('[data-compare-previous]');
  compareSwitch.checked=comparePrevious;
  compareSwitch.onchange=()=>{comparePrevious=compareSwitch.checked;render();};

  slider=panel.querySelector('input[type=range]');play=panel.querySelector('[data-play]');status=panel.querySelector('.tbm-status');list=panel.querySelector('.tbm-records');checks=[...panel.querySelectorAll('.tbm-checks input[value]')];
  L.DomEvent.disableClickPropagation(panel);L.DomEvent.disableScrollPropagation(panel);
  slider.oninput=()=>{historical=false;stop();render();};panel.querySelector("[data-reset]").onclick=()=>{stop();historical=true;slider.value=57;render();};checks.forEach(c=>c.onchange=render);panel.querySelectorAll("[data-kind]").forEach(c=>c.onchange=render);
  panel.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{stop();historical=false;slider.value=Math.max(0,Math.min(57,+slider.value+Number(b.dataset.step)));render();});
  play.onclick=()=>{if(timer!==null){stop();return;}if(historical||+slider.value===57)slider.value=0;historical=false;stop();play.textContent='Pause';timer=setInterval(advancePlayback,1800);render();};
  panel.querySelector('.tbm-collapse').onclick=e=>{const body=panel.querySelector('.tbm-body');body.hidden=!body.hidden;e.target.textContent=body.hidden?'+':'−';e.target.setAttribute('aria-expanded',String(!body.hidden));if(body.hidden)stop();};
  render();return panel;
 };
 function render(){if(!panel)return;const d=dateAt(+slider.value), dateText=new Date(d+'T12:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});panel.querySelector('.tbm-date').textContent=historical?'All historical records':'Timeline date: '+dateText;closeAuto();playbackPoints=[];playbackIndex=0;layer.clearLayers();panel.querySelector(".tbm-road-status").textContent=roadStatus;if(!data){displayAlignedTraces(false);status.textContent='Loading official transit records…';return;}
  const selected=checks.filter(c=>c.checked).map(c=>c.value);const rs=data.records.filter(r=>selected.includes(r.machine));const located=rs.filter(r=>r.approximateCoordinates);const groups=new Map();const visible=k=>panel.querySelector(`[data-kind="${k}"]`).checked;
  const hasAlignedTrace=visible("trace")&&selected.some(machine=>data.diagramTraces?.[machine]?.length>1);
  displayAlignedTraces(hasAlignedTrace);
  if(hasAlignedTrace)for(const machine of selected){const trace=data.diagramTraces?.[machine];if(trace?.length>1)L.polyline(trace,{color:colours[machine],weight:3.5,opacity:.9,smoothFactor:0,lineCap:"round",lineJoin:"round",interactive:false}).addTo(layer);}
  if(visible("diagram"))for(const p of data.diagramPoints||[]){if(!selected.includes(p.machine)||(!p.dateLabel&&!visible("undated")))continue;const dates=p.dateLabel?.split(" / ")||[],future=!historical&&dates.length&&d<dates[0],today=!historical&&dates.includes(d),c=p.dateLabel?colours[p.machine]:"#888";const marker=linkDate(L.circleMarker(p.coordinates,{radius:today?5:3.5,color:c,weight:today?2:1,fillColor:c,fillOpacity:future?.15:p.dateLabel?.9:.5,dashArray:p.dateUncertain?"2 2":null}).bindTooltip(`${p.machine} — ${p.dateLabel||"No visible date"}`).bindPopup(`<strong>${p.machine} — Annex A page 1</strong><br>Date label: ${p.dateLabel||"Not visible in PDF"}${p.dateUncertain?" (adjacent labels cannot be separated reliably)":""}<br><small>Visible dot centre georeferenced from ${p.referenceLine}. Approximate location, not surveyed. No time or continuous position inferred.</small>`), `${p.machine} · ${dates.length?dates.map(shortDate).join(" / "):"No visible date in PDF"}${p.dateUncertain?" (uncertain)":""}`).addTo(layer);registerDateLabel(marker,dates.length?dates.map(compactDate).join(" / ")+(p.dateUncertain?" ?":""):"",`${p.machine} — ${p.dateLabel||"No visible date"}`,p.machine);if(today)playbackPoints.push(marker);}
  for(const r of located){const key=r.machine+':'+r.approximateCoordinates.join(',');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);}
  const popup=r=>`<strong>${r.street} — ${r.machine}</strong><br>Chainage: ${r.chainage}<br>Cutterhead arrival: ${fmt(r.arrival)}<br>Full machine departure: ${fmt(r.departure)}<br>Transit: ${duration(r)}${historical?"":`<hr><strong>Timeline status — ${dateText}</strong><br>${state(r,d)==="Not arrived"?"Not yet reached":state(r,d)==="Completed"?"Transit completed":"Transit in progress on this date"}`}<br><small>${r.roadPlacement||"Approximate crossing position"}. ${r.referenceLine}; time zone unconfirmed.${r.machine==="Karen"&&r.chainage===6136?" HS2 supplied duplicate chainage 6136; road markers are placed independently.":""}</small>`;
  if(visible("street"))for(const group of groups.values()){const r=group[0],states=group.map(x=>state(x,d)),active=!historical&&states.includes('In transit that day'),done=historical||states.every(x=>x==='Completed'),future=!historical&&states.every(x=>x==='Not arrived');const c=colours[r.machine];const marker=L.circleMarker(r.approximateCoordinates,{radius:active?10:7,color:c,weight:active?4:2,fillColor:c,fillOpacity:future?0.02:done?.15:.12,dashArray:future?'3 3':null});marker.bindTooltip(group.map(x=>x.street).join(' / ')+' — '+r.machine).bindPopup(group.map(popup).join('<hr>')+(group.length>1?'<p>HS2 supplied the same chainage for both streets; location needs clarification.</p>':''));linkDate(marker,group.map(x=>`${x.machine} · ${x.street}: ${shortDate(x.arrival)} – ${shortDate(x.departure)}`).join(" | "));layer.addLayer(marker);registerDateLabel(marker,group.map(x=>compactDate(x.arrival)+"–"+compactDate(x.departure)).join(" / "),group.map(x=>x.street).join(" / ")+" — "+r.machine,r.machine);if(!historical&&group.some(x=>x.arrival.slice(0,10)===d))playbackPoints.push(marker);}
  if(timer!==null)openNextPlaybackPoint();
  status.textContent=historical?(selected.map(m=>`${m}: ${rs.filter(r=>r.machine===m&&r.arrival).length} recorded crossings`).join(' | ')||'Select a machine.'):selected.map(m=>{const a=rs.filter(r=>r.machine===m),n=a.filter(r=>state(r,d)==='Completed').length,active=a.filter(r=>state(r,d)==='In transit that day');return `${m}: ${n}/${a.filter(r=>r.arrival).length} completed${active.length?' · '+active.map(r=>r.street).join(', '):''}`;}).join(' | ')||'Select a machine.';
  list.replaceChildren();for(const r of rs){const el=document.createElement('button');el.type='button';el.className='tbm-record';el.textContent=`${r.street} · ${r.machine}: ${historical?(r.arrival?"Recorded transit":"Not crossed"):state(r,d)==="Not arrived"?"Not yet reached":state(r,d)}${r.arrival?' · '+fmt(r.arrival)+' – '+fmt(r.departure):''}`;el.disabled=!r.approximateCoordinates;el.onclick=()=>{if(!visible('street')){panel.querySelector('[data-kind=street]').checked=true;render();}map.panTo(r.approximateCoordinates);layer.eachLayer(m=>{if(typeof m.getLatLng==="function"&&m.getLatLng().equals(L.latLng(r.approximateCoordinates))&&m.options.color===colours[r.machine]&&m.options.radius>=7)m.openPopup();});};list.append(el);}
 }
 hs2BaseLayerControl.addOverlay(layer,'TBM progress timeline (FOI)');
 // All positions are precomputed from Annex A and checked road geometry.
 // Never move the saved markers on page load or when toggling timeline controls.
 const toggle=document.getElementById('showTbmProgress');let pending=null;
 function load(){if(!pending)pending=fetch('tbm-progress.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();}).then(v=>{data=v;const located=data.records.filter(r=>r.arrival&&r.approximateCoordinates).length;roadStatus=`${located} checked road crossings; ${data.diagramPoints.length} georeferenced diagram dots. Locations approximate.`;if(map.hasLayer(layer))render();}).catch(e=>{pending=null;if(status&&map.hasLayer(layer))status.textContent='Unable to load TBM records: '+e.message;});return pending;}
 map.on('layeradd',e=>{if(e.layer!==layer)return;toggle.checked=true;historical=true;control.addTo(map);load();});
 map.on('layerremove',e=>{if(e.layer!==layer)return;toggle.checked=false;stop();control.remove();panel=null;layer.clearLayers();displayAlignedTraces(false);});
 toggle.onchange=()=>toggle.checked?layer.addTo(map):map.removeLayer(layer);
})();
