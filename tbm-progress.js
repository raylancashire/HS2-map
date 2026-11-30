/* Independent FOI timeline; does not modify property data or route layers. */
(function(){
 const layer=L.layerGroup(), colours={Madeleine:'#007c91',Karen:'#812eb5'};
 const first=Date.UTC(2026,6,22), last=Date.UTC(2026,8,16), DAY=86400000;
 const dateAt=n=>new Date(first+n*DAY).toISOString().slice(0,10);
 const fmt=s=>s? s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4)+' '+s.slice(11):'Not crossed';
 const state=(r,d)=>!r.arrival?'Not crossed':d<r.arrival.slice(0,10)?'Not arrived':d>r.departure.slice(0,10)?'Completed':'In transit that day';
 const duration=r=>{const m=(Date.parse(r.departure+'Z')-Date.parse(r.arrival+'Z'))/60000;return `${Math.floor(m/1440)}d ${Math.floor(m%1440/60)}h ${m%60}m`;};
 const control=L.control({position:'bottomleft'}); let panel, timer=null, data=null, slider, play, status, list, checks;
 function stop(){if(timer!==null){clearInterval(timer);timer=null;}if(play)play.textContent='Play';}
 control.onAdd=function(){
  panel=L.DomUtil.create('div','leaflet-control hs2-tbm-panel');
  panel.innerHTML=`<strong>TBM progress timeline</strong><button class="tbm-collapse" type="button" aria-expanded="true" aria-label="Collapse timeline">−</button><div class="tbm-body"><div class="tbm-date" aria-live="polite"></div><input aria-label="Timeline date" type="range" min="0" max="56" value="0"><div class="tbm-buttons"><button type="button" data-step="-1">Previous</button><button type="button" data-play>Play</button><button type="button" data-step="1">Next</button></div><div class="tbm-checks"><label><input type="checkbox" value="Madeleine" checked> <span style="color:#007c91">Madeleine</span></label><label><input type="checkbox" value="Karen" checked> <span style="color:#812eb5">Karen</span></label></div><div class="tbm-status" role="status"></div><details><summary>Street transit records</summary><div class="tbm-records"></div></details><p>Approximate pins, not live TBM positions. Dates as supplied; time zone unconfirmed. <a href="tbm-annex-a.pdf" target="_blank" rel="noopener">HS2 Annex A</a></p></div>`;
  slider=panel.querySelector('input[type=range]');play=panel.querySelector('[data-play]');status=panel.querySelector('.tbm-status');list=panel.querySelector('.tbm-records');checks=[...panel.querySelectorAll('.tbm-checks input')];
  L.DomEvent.disableClickPropagation(panel);L.DomEvent.disableScrollPropagation(panel);
  slider.oninput=()=>{stop();render();};checks.forEach(c=>c.onchange=render);
  panel.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{stop();slider.value=Math.max(0,Math.min(56,+slider.value+Number(b.dataset.step)));render();});
  play.onclick=()=>{if(timer!==null){stop();return;}if(+slider.value===56)slider.value=0;render();play.textContent='Pause';timer=setInterval(()=>{slider.value=+slider.value+1;render();if(+slider.value===56)stop();},650);};
  panel.querySelector('.tbm-collapse').onclick=e=>{const body=panel.querySelector('.tbm-body');body.hidden=!body.hidden;e.target.textContent=body.hidden?'+':'−';e.target.setAttribute('aria-expanded',String(!body.hidden));if(body.hidden)stop();};
  render();return panel;
 };
 function render(){if(!panel)return;const d=dateAt(+slider.value);panel.querySelector('.tbm-date').textContent=new Date(d+'T12:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});layer.clearLayers();if(!data){status.textContent='Loading official transit records…';return;}
  const selected=checks.filter(c=>c.checked).map(c=>c.value);const rs=data.records.filter(r=>selected.includes(r.machine));const located=rs.filter(r=>r.approximateCoordinates);const groups=new Map();
  for(const r of located){const key=r.machine+':'+r.approximateCoordinates.join(',');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);}
  const popup=r=>`<strong>${r.street} — ${r.machine}</strong><br>${state(r,d)}<br>Chainage: ${r.chainage}<br>Cutterhead arrival: ${fmt(r.arrival)}<br>Full machine departure: ${fmt(r.departure)}<br>Transit: ${duration(r)}<br><small>Approximate chainage-derived location; time zone unconfirmed.</small>`;
  for(const group of groups.values()){const r=group[0],states=group.map(x=>state(x,d)),active=states.includes('In transit that day'),done=states.every(x=>x==='Completed'),future=states.every(x=>x==='Not arrived');const c=colours[r.machine];const marker=L.circleMarker(r.approximateCoordinates,{radius:active?10:7,color:c,weight:active?4:2,fillColor:c,fillOpacity:future?0.08:done?.85:.5,dashArray:future?'3 3':null});marker.bindTooltip(group.map(x=>x.street).join(' / ')+' — '+r.machine).bindPopup(group.map(popup).join('<hr>')+(group.length>1?'<p>HS2 supplied the same chainage for both streets; location needs clarification.</p>':''));layer.addLayer(marker);}
  status.textContent=selected.map(m=>{const a=rs.filter(r=>r.machine===m),n=a.filter(r=>state(r,d)==='Completed').length,active=a.filter(r=>state(r,d)==='In transit that day');return `${m}: ${n}/${a.filter(r=>r.arrival).length} completed${active.length?' · '+active.map(r=>r.street).join(', '):''}`;}).join(' | ')||'Select a machine.';
  list.replaceChildren();for(const r of rs){const el=document.createElement('button');el.type='button';el.className='tbm-record';el.textContent=`${r.street} · ${r.machine}: ${state(r,d)}${r.arrival?' · '+fmt(r.arrival)+' – '+fmt(r.departure):''}`;el.disabled=!r.approximateCoordinates;el.onclick=()=>{map.panTo(r.approximateCoordinates);layer.eachLayer(m=>{if(m.getLatLng().equals(L.latLng(r.approximateCoordinates))&&m.options.color===colours[r.machine])m.openPopup();});};list.append(el);}
 }
 hs2BaseLayerControl.addOverlay(layer,'TBM progress timeline (FOI)');
 const toggle=document.getElementById('showTbmProgress');let pending=null;
 function load(){if(!pending)pending=fetch('tbm-progress.json').then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();}).then(v=>{data=v;if(map.hasLayer(layer))render();}).catch(e=>{pending=null;if(status&&map.hasLayer(layer))status.textContent='Unable to load TBM records: '+e.message;});return pending;}
 map.on('layeradd',e=>{if(e.layer!==layer)return;toggle.checked=true;control.addTo(map);load();});
 map.on('layerremove',e=>{if(e.layer!==layer)return;toggle.checked=false;stop();control.remove();panel=null;layer.clearLayers();});
 toggle.onchange=()=>toggle.checked?layer.addTo(map):map.removeLayer(layer);
})();
