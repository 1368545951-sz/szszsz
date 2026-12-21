(() => {
  'use strict';const R=window.Room,$=q=>document.querySelector(q),KEY='photocabin-room-play-v1',esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let state=R.fresh();try{const saved=JSON.parse(localStorage.getItem(KEY)||'null');if(saved?.version===2&&Array.isArray(saved.items))state=saved;}catch(e){}
  R.syncWall(state);
  let focused=null,placing=null,zOrder=0,toastTimer,slideTimer,slideIndex=0;const animating=new Set(),modal=$('#modal'),stage=$('#room-stage');
  const vac={active:false,x:0,y:0,since:0,hover:null,last:null};
  let rankXP=state.xp,rankTimer;
  function rankProgress(){const passed=R.overtaken(rankXP,state.xp);rankXP=state.xp;if(!passed.length)return;$('#rank-message').textContent='You passed '+passed.map(p=>p.name).join(' & ')+'! Now #'+(R.ranking(state).findIndex(p=>p.you)+1)+'.';$('#rank-celebration').hidden=false;clearTimeout(rankTimer);rankTimer=setTimeout(()=>$('#rank-celebration').hidden=true,4800);}
  function save(){
    rankProgress();
    let saved = true;
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch { saved = false; toast('This browser could not save your changes. Please keep the page open.'); }
    queueExpansionOffer();
    return saved;
  }
  function toast(text){$('#toast').textContent=text;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3400);}
  function unlocked(){return R.decor.filter(d=>R.level(state)>=d.level&&!state.installed.includes(d.id));}

  let expansionTimer;
  function queueExpansionOffer(){clearTimeout(expansionTimer);expansionTimer=setTimeout(()=>{if(R.expansionOffer(state)===null||modal.open||vac.active||placing||animating.size||document.querySelectorAll(".floor-photo.dragging").length||stage.classList.contains("expansion-reveal"))return;R.noteExpansionOffer(state);save();expansionPrompt();},650);}
  function expansionPrompt(){const tier=R.roomTier(state),next=R.expansions[tier+1];if(!next||state.xp<next.xp)return;R.noteExpansionOffer(state);save();const gain=Math.round(((1000+(tier+1)*450)**2/(1000+tier*450)**2-1)*100);show(`<span class="kicker">ROOM EXPANSION UNLOCKED · ${state.xp} XP</span><h2 class="modal-title">More space for your memories.</h2><div class="expansion-preview" aria-hidden="true"><span class="house-before">▱</span><b>→</b><span class="house-after">▱</span></div><p class="modal-desc">Your ${esc(next.name.toLowerCase())} is ready. Expand now for <strong>${gain}% more floor space</strong>, a visibly wider room and new furniture spots. Your photos, furniture and XP stay with you.</p><div class="modal-actions"><button class="action-button" data-action="confirm-expand">Expand now ↗</button><button class="text-button" data-action="close-modal">Maybe later</button></div><p class="modal-note">You can expand later using the button above the room. No XP is spent.</p>`);}
  function update(){const n=R.current(state),lv=R.level(state),threshold=R.stages[lv]||R.stages[lv-1]+150,floor=R.stages[lv-1];$('#level-label').textContent='LV.'+lv;$('#xp-label').textContent=state.xp+' XP';$('#xp-next').textContent=Math.max(0,threshold-state.xp)+' to next level';$('#xp-bar').style.width=Math.min(100,(state.xp-floor)/(threshold-floor)*100)+'%';$('#day-label').textContent='DAY '+String(state.day).padStart(2,'0');$('#day-note').textContent=n.floor+' photos on the floor';$('#phone-left').textContent=n.floor+' photo'+(n.floor===1?'':'s')+(n.dust?' + '+n.dust+' scraps':'');$('#left-label').textContent=n.floor+' photos · '+n.dust+' loose papers';$('#tidy-label').textContent=n.floor+n.dust?'Room to make.':'Your room is tidy.';$('#bag-count').textContent=n.bag;$('#drawer-count').textContent=n.later;$('#undo-button').disabled=!state.history.length;$('#finish-button').disabled=!!(n.floor+n.dust);$('#finish-button').innerHTML=state.completed.includes(state.day)?'View result <span>→</span>':'Finish day <span>→</span>';const fresh=unlocked();$('#new-decor').textContent=fresh.length||'';$('#decor-parcel').hidden=!fresh.length;$('#projector-use').hidden=!state.styles.projector;$('#printer-use').hidden=!state.styles.printer;
    updateGuides();renderDropZones();renderPhotos();renderDust();queueExpansionOffer();}
  function updateGuides(){const tier=R.roomTier(state),next=R.expansions[tier+1];$('#room-name').textContent=R.expansions[tier].name;$('#room-stage').dataset.roomTier=String(tier);$('#room-growth-note').textContent=next?(state.xp>=next.xp?'Expansion ready · More floor space & furniture spots':Math.max(0,next.xp-state.xp)+' XP to a bigger room'):'Fully expanded · 3.6× the original floor space';$('#expand-room').textContent=next?(state.xp>=next.xp?'Expand room ↗':'Expand at '+next.xp+' XP'):'Fully expanded ✓';$('#expand-room').disabled=!next||state.xp<next.xp;$('#expand-room').classList.toggle('ready',!!next&&state.xp>=next.xp);const rank=R.ranking(state).findIndex(p=>p.you)+1;$('#rank-badge').textContent='#'+rank;$('#rank-summary').textContent='#'+rank;$('#frame-cue').hidden=!!state.hintsDismissed?.frame;$('#vacuum-cue').hidden=!!state.hintsDismissed?.vacuum;tool?.classList.toggle('discoverable',!state.vacuumDiscovered);$('.frame-label').classList.toggle('discoverable',!state.favourite);}
  function clearFocus(){focused=null;$('#scene-dimmer').hidden=true;syncPhotoActions();}
  function syncPhotoActions(){const hasPhoto=!!focused;document.body.classList.toggle('photo-open',hasPhoto);$('#mobile-photo-actions').hidden=!hasPhoto;if(hasPhoto){const p=R.item(state,focused);$('#mobile-photo-title').textContent=p?R.sample(p.sampleId).title:'Selected photo';}}
  // Spread the untouched sample pack across the phone floor, even on the
  // day the room grows. Keep custom placements in world coordinates.
  const phoneSpots=[
    [300,315],[495,310],[680,305],[849,373],
    [215,545],[425,550],[631,536],[832,591],
    [200,786],[413,826],[620,774],[822,823]
  ];
  function phonePack(){
    const spots=new Map();
    if(!window.matchMedia?.('(max-width:700px)').matches)return spots;
    const size=R.roomSize(state);
    for(let tier=0;tier<=R.roomTier(state);tier++){
      phoneSpots.forEach((_,i)=>{
        const pos=R.floorPosition({day:state.day,roomTier:tier},i);
        const slot=tier?(i*5+state.day*3)%12:i;
        const [a,b]=phoneSpots[slot];
        spots.set(pos.u+','+pos.v,RoomArt.point(a*size/1000,b*size/1000));
      });
    }
    return spots;
  }
  function renderPhotos(){syncPhotoActions();const pack=phonePack();const photos=R.floor(state);$('#photo-layer').innerHTML=photos.map((p,i)=>{const data=R.sample(p.sampleId),point=(p.day===state.day&&pack.get(p.u+','+p.v))||RoomArt.point(p.u,p.v),inspect=focused===p.id;const x=inspect?Math.max(23,Math.min(77,point.x/12)):point.x/12,y=inspect?Math.max(34,Math.min(59,point.y/9.4)):point.y/9.4;return `<div class="floor-photo ${data.kind==='Screenshot'?'screenshot':''} ${inspect?'inspecting':''}" role="button" tabindex="0" aria-label="View photo: ${esc(data.title)}" data-photo="${p.id}" style="left:${x}%;top:${y}%;--rot:${p.r}deg;--order:${i}"><img src="${data.src}" alt="${esc(data.title)}" class="${data.effect}" draggable="false"><span class="tiny-number">${String(i+1).padStart(2,'0')}</span><div class="photo-info"><strong>${esc(data.title)}</strong><span>${esc(data.kind)} · ${data.time} · Day ${p.day}</span></div><button class="photo-close" data-action="put-back" aria-label="Put photo back on the floor">×</button></div>`;}).join('');$('#scene-dimmer').hidden=!focused;document.querySelectorAll('[data-photo]').forEach(el=>bindPhoto(el));}
  function renderDust(){$('#dust-layer').innerHTML=state.debris.map(d=>{const p=RoomArt.point(d.u,d.v,4);return `<span class="dust-piece ${['paper','ball','dust'][d.kind]}" data-dust="${d.id}" role="img" aria-label="Loose paper, not a photo. ${esc(d.reason)}" style="left:${p.x/12}%;top:${p.y/9.4}%;--rot:${d.r}deg"></span>`;}).join('');}
  function openPhoto(id){if(placing||vac.active||animating.has(id))return;focused=focused===id?null:id;renderPhotos();if(focused)$('#gesture-note').textContent='Look closely. Drag this photo to a place in the room, or put it back.';else resetHint();}
  function resetHint(){$('#gesture-note').innerHTML='Drag a photo to KEEP, DISPLAY or FOR LATER.<br>Hold the vacuum, drag over a photo, then pause to collect. Check the Bag before deleting.';}
  function renderDropZones(){const zones=RoomArt.zones(),actions={keep:'album',frame:'frames',later:'drawer'},names={keep:'Keep drawer. All saved photos, including displayed photos.',frame:'Display frame. Only photos chosen for display.',later:'For Later drawer. Review these photos tomorrow.'};$('#drop-zones').innerHTML=zones.map(z=>`<polygon class="drop-zone zone-${z.name}" data-zone="${z.name}" ${z.name==='frame'?'data-slot="'+z.index+'"':''} data-drop="${z.name}" data-action="${actions[z.name]}" role="button" tabindex="0" aria-label="${names[z.name]}${z.name==='frame'?' Frame '+(z.index+1):''}" points="${z.points.map(p=>p.x+','+p.y).join(' ')}"/>`).join('');document.querySelectorAll('#drop-zones [data-drop]').forEach(el=>el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();if(focused){
      chooseDestination(focused,el.dataset.drop,el.dataset.slot);
    }else if(el.dataset.action==='album')openKeepCanvas();
    else gallery(el.dataset.action==='drawer'?'drawer':'frames');}}));}
  function playTip(text){$('.play-tip').textContent=text||'Tap to view · Drag to sort';}
  function dragMode(on){playTip(on?'Keep, display or save for later':'');stage.classList.toggle('drag-targets-active',on);RoomArt.setDragging(on);if(!on){document.querySelectorAll('.drop-over').forEach(t=>t.classList.remove('drop-over'));}$('#gesture-note').textContent=on?'Drop in KEEP to save, DISPLAY to save and show, or FOR LATER to review tomorrow.':'Drag a photo to KEEP, DISPLAY or FOR LATER. Hold the vacuum to collect unwanted photos; check the Bag before deleting.';}
  function inPolygon(x,y,points){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if(((a.y>y)!==(b.y>y))&&(x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x))inside=!inside;}return inside;}
  function hitTarget(x,y){
    const box=stage.getBoundingClientRect(), u=(x-box.left)/box.width*1200, v=(y-box.top)/box.height*940;
    const zones=RoomArt.zones();
    const polygons=document.querySelectorAll('#drop-zones [data-drop]');
    const index=zones.findIndex(z=>inPolygon(u,v,z.points));
    if(index>=0)return polygons[index];
    const label=[...document.querySelectorAll('.room-label[data-drop]')].find(el=>{
      const b=el.getBoundingClientRect();
      return x>=b.left-4&&x<=b.right+4&&y>=b.top-4&&y<=b.bottom+4;
    });
    if(label)return label;
    // Expand the sloped edges slightly for fingers, choosing only the nearest target.
    let distance=8, nearest=null;
    zones.forEach((zone,i)=>zone.points.forEach((p,j,points)=>{
      const next=points[(j+1)%points.length];
      const dx=next.x-p.x, dy=next.y-p.y;
      const t=Math.max(0,Math.min(1,((u-p.x)*dx+(v-p.y)*dy)/(dx*dx+dy*dy)));
      const d=Math.hypot(u-p.x-t*dx,v-p.y-t*dy)*box.width/1200;
      if(d<distance){distance=d;nearest=polygons[i];}
    }));
    return nearest;
  }
  function bindPhoto(el){let drag=null,suppressClick=false;const id=el.dataset.photo;el.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('button')||placing||vac.active||animating.has(id))return;suppressClick=false;drag={x:e.clientX,y:e.clientY,moved:false};el.setPointerCapture(e.pointerId);});el.addEventListener('pointermove',e=>{if(!drag)return;drag.moved=drag.moved||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>7;if(!drag.moved)return;dragMode(true);focused=null;syncPhotoActions();$('#scene-dimmer').hidden=true;el.classList.remove('inspecting');el.classList.add('dragging');el.style.zIndex=180;const b=stage.getBoundingClientRect();el.style.left=(e.clientX-b.left)/b.width*100+'%';el.style.top=(e.clientY-b.top)/b.height*100+'%';const over=hitTarget(e.clientX,e.clientY);document.querySelectorAll('[data-drop]').forEach(t=>t.classList.toggle('drop-over',t===over || (t.dataset.drop===over?.dataset.drop && (!t.dataset.zone || !over?.dataset.zone))));});el.addEventListener('pointerup',e=>{if(!drag)return;const moved=drag.moved;drag=null;dragMode(false);document.querySelectorAll('[data-drop]').forEach(t=>t.classList.remove('drop-over'));suppressClick=moved;if(!moved)return;const target=hitTarget(e.clientX,e.clientY);if(target){
      chooseDestination(id,target.dataset.drop,target.dataset.slot);
      return;
    }const b=stage.getBoundingClientRect(),point=RoomArt.inverse((e.clientX-b.left)/b.width*1200,(e.clientY-b.top)/b.height*940),p=R.item(state,id);p.u=Math.max(200,Math.min(R.roomSize(state)-25,point.u));p.v=Math.max(270,Math.min(R.roomSize(state)-30,point.v));save();renderPhotos();});el.addEventListener('click',e=>{if(suppressClick){suppressClick=false;return;}if(e.target.closest('button')||placing||vac.active||animating.has(id))return;openPhoto(id);});el.addEventListener('pointercancel',()=>{suppressClick=true;drag=null;dragMode(false);document.querySelectorAll('[data-drop]').forEach(t=>t.classList.remove('drop-over'));renderPhotos();});el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openPhoto(id);}});}
  function popXP(n,point){if(!n)return;const el=document.createElement('span');el.className='xp-pop';el.textContent='+'+n+' XP';el.style.left=point.x+'px';el.style.top=point.y+'px';document.body.append(el);setTimeout(()=>el.remove(),1100);}
  function undoDecision(){
    const entry=R.undo(state);
    if(entry && 'previousFrames' in entry){
      state.frameIds=entry.previousFrames;
      state.favourite=entry.favouriteBefore;
    }
    return entry;
  }
  function hangPhoto(id,slot=0) {
    const positions=RoomArt.wallPhotos(state).map(p=>p?.id || null);
    const old=positions.indexOf(id), displaced=positions[slot];
    if(old!==slot){
      positions[slot]=id;
      if(old>=0)positions[old]=displaced;
      else if(displaced){
        const free=positions.indexOf(null);
        if(free>=0)positions[free]=displaced;
      }
    }
    R.favourite(state,id);
    state.frameIds=positions;
    state.favourite=positions[0] || null;
  }
  function perform(id,destination,note,slot=0){if(animating.has(id))return;const p=R.item(state,id);if(!p||p.status!=='floor')return;const el=document.querySelector(`[data-photo="${id}"]`),b=el?.getBoundingClientRect(),before=R.level(state);try{const gain=R.decide(state,id,destination==='frame'?'keep':destination);
    if(destination==='frame'){
      state.history[state.history.length-1].previousFrames=state.frameIds || null;
      hangPhoto(id,slot);
    }
    if (destination === 'keep' || destination === 'frame') {
      state.journalDate ??= new Date().toLocaleDateString('sv-SE');
      p.keptAt = Date.now();
      p.keptDay = state.day;
      if (note) p.note = note;
      else delete p.note;
    }
    focused=null;syncPhotoActions();$('#scene-dimmer').hidden=true;animating.add(id);el?.classList.add(destination==='bag'?'sucked':'put-away');save();setTimeout(()=>{animating.delete(id);update();resetHint();if(b)popXP(gain,{x:b.left+b.width/2,y:b.top});toast(destination==='frame'?'Saved and displayed. Also in your Keep drawer.':destination==='keep'?'Saved to Keep.':destination==='later'?"Saved for tomorrow’s review.":'In the bag, not deleted yet. Open CHECK BAG to review or restore.');if(R.level(state)>before){const message=$('#toast').textContent;toast(message+' Level '+R.level(state)+'! New decor delivery unlocked.');}},410);}catch(e){toast(e.message);}}
  const tool=$('#vacuum-tool'),nozzle=$('#vacuum-nozzle'),ring=$('.vac-ring'),hose=$('#hose-path');
  function moveVac(e){
    vac.x=e.clientX;vac.y=e.clientY;
    nozzle.style.left=vac.x+'px';nozzle.style.top=vac.y+'px';
    const socket=$('.vac-socket').getBoundingClientRect();
    const sx=socket.left+socket.width*.31,sy=socket.top+2;
    const end=vac.y-16;
    const bend=Math.min(116,38+Math.abs(sx-vac.x)*.27);
    const path=`M${sx} ${sy} C${sx} ${sy-bend} ${vac.x} ${end-bend} ${vac.x} ${end}`;
    hose.setAttribute('d',path);
    $('#hose-inner').setAttribute('d',path);
  }
  function stopVac(){playTip();tool.classList.remove('in-use');$('#vacuum-cue').classList.remove('in-use');$('#vacuum-cue').querySelector('b').textContent='↓ TRY THE VACUUM';vac.active=false;vac.hover=null;vac.since=0;nozzle.hidden=true;ring.classList.remove('active');ring.style.setProperty('--progress',0);hose.setAttribute('d','');$('#hose-inner').setAttribute('d','');tool.style.opacity='';queueExpansionOffer();document.querySelectorAll('.suction-hover').forEach(e=>e.classList.remove('suction-hover'));}
  tool.addEventListener('pointerdown',e=>{if(e.button!==0||placing)return;e.preventDefault();clearFocus();renderPhotos();state.vacuumDiscovered=true;tool.classList.remove("discoverable");tool.classList.add("in-use");$("#vacuum-cue").classList.add("in-use");$("#vacuum-cue").querySelector("b").textContent="KEEP HOLDING & DRAG";playTip('Pause on a photo to collect it');vac.active=true;vac.last=null;vac.hover=null;vac.since=0;tool.setPointerCapture(e.pointerId);nozzle.hidden=false;moveVac(e);requestAnimationFrame(vacFrame);});tool.addEventListener('pointermove',e=>{if(vac.active)moveVac(e);});tool.addEventListener('pointerup',stopVac);tool.addEventListener('click',()=>toast('Click and keep holding, drag over a photo, then pause to collect. Release to put the vacuum down.'));tool.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toast('With a mouse or touch: hold and drag the vacuum. Keyboard: select a photo and press D to move it to the bag.');}});tool.addEventListener('pointercancel',stopVac);window.addEventListener('blur',stopVac);
  function vacFrame(now){if(!vac.active)return;const hit=document.elementsFromPoint(vac.x,vac.y).map(el=>el.closest?.('[data-photo]')).find(Boolean),id=hit?.dataset.photo;const armed=!vac.last||Math.hypot(vac.x-vac.last.x,vac.y-vac.last.y)>45;
    document.querySelectorAll('.suction-hover').forEach(el=>{if(el!==hit)el.classList.remove('suction-hover');});if(hit&&!animating.has(id)&&armed){if(vac.hover!==id){vac.hover=id;vac.since=now;}const f=Math.min(1,(now-vac.since)/650);hit.classList.add('suction-hover');ring.classList.add('active');ring.style.setProperty('--progress',f);if(f>=1){vac.last={x:vac.x,y:vac.y};vac.hover=null;vac.since=0;hit.classList.remove('suction-hover');ring.classList.remove('active');perform(id,'bag');}}
    else{vac.hover=null;vac.since=0;ring.classList.remove('active');ring.style.setProperty('--progress',0);if(!hit){document.querySelectorAll('[data-dust]').forEach(el=>{const b=el.getBoundingClientRect();if(Math.hypot(vac.x-(b.left+b.width/2),vac.y-(b.top+b.height/2))<32){if(R.clean(state,el.dataset.dust)){el.classList.add('clearing');setTimeout(()=>{save();update();},180);}}});}}
    requestAnimationFrame(vacFrame);
  }
  $('#scene-dimmer').addEventListener('click',()=>{clearFocus();renderPhotos();resetHint();});
  function show(html){stopVac();clearFocus();renderPhotos();clearInterval(slideTimer);$('#modal-content').innerHTML=html;if(!modal.open)modal.showModal();}
  function close(){clearInterval(slideTimer);modal.close();}modal.addEventListener('close',()=>{clearInterval(slideTimer);queueExpansionOffer();});
  function icon(d){const c=d.colour;const head='<svg viewBox="0 0 100 70" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">',end='</svg>';if(d.group==='sofa')return head+`<path d="M12 30L48 10L88 30V58L50 69L12 48Z" fill="${c}" stroke="#50483d" stroke-width="2"/><path d="M19 34L49 19L78 34L49 49Z" fill="#ffd6a5" stroke="#50483d" stroke-width="2"/><path d="M22 36V49M76 36V51M49 49V62" stroke="#50483d" stroke-width="2"/>`+end;
    if(d.group==='rug'||d.group==='wallpaper')return head+`<path d="M9 30L55 6L94 31L49 62Z" fill="${c}" stroke="#50483d" stroke-width="2"/><path d="M17 31L54 13L85 32L49 54Z" fill="none" stroke="#fff3cc" stroke-width="5"/><path d="M30 23L65 44M42 17L77 37" stroke="#fff0c7" stroke-width="5"/>`+end;
    if(d.group==='frames')return head+`<rect x="22" y="8" width="55" height="53" fill="${c}" stroke="#50483d" stroke-width="2"/><rect x="29" y="15" width="41" height="39" fill="#fff2c8"/><path d="M34 45L44 32L54 39L62 27L66 46Z" fill="#8abb9c"/>`+end;
    if(d.group==='lamp')return head+`<path d="M48 29V60M35 61H65" stroke="#71613d" stroke-width="4"/><path d="M24 32L36 8H64L77 32Z" fill="${c}" stroke="#50483d" stroke-width="2"/>`+end;
    if(d.group==='shelf')return head+`<path d="M15 48H85V55H15Z" fill="#ad8057" stroke="#50483d" stroke-width="2"/><path d="M24 28H44L41 47H27Z" fill="#dfaa6a"/><path d="M33 29V8M33 15L20 8M34 21L48 10" stroke="${c}" stroke-width="7"/><path d="M61 34H79L76 47H64Z" fill="#eab1ac"/><path d="M70 34V17M70 21L61 14M70 26L81 18" stroke="#6da882" stroke-width="5"/>`+end;
    if(d.group==='printer')return head+`<path d="M20 24H79V53H20Z" fill="${c}" stroke="#50483d" stroke-width="2"/><path d="M29 13H69V35H29Z" fill="#fff4ce" stroke="#50483d" stroke-width="2"/><path d="M33 45H65V66H33Z" fill="#fff4ce" stroke="#50483d" stroke-width="2"/>`+end;
    return head+`<rect x="25" y="27" width="53" height="31" fill="${c}" stroke="#50483d" stroke-width="2"/><path d="M77 35H91V47H77Z" fill="#e9c566" stroke="#50483d" stroke-width="2"/><circle cx="34" cy="21" r="13" fill="#bdd6c0" stroke="#50483d" stroke-width="4"/><circle cx="64" cy="21" r="13" fill="#bdd6c0" stroke="#50483d" stroke-width="4"/>`+end;
  }
  function collection(){show(`<span class="kicker">YOUR DECOR COLLECTION / LEVEL ${R.level(state)}</span><h2 class="modal-title">A room that grows with you.</h2><p class="modal-desc">Expand your room at 120 and 200 total XP for more space and furniture spots. Use the expansion button above the room. Unlock decorations as you review. Choose a style, then place it in your room. Your furniture stays even when you miss a day.</p><div class="decor-grid">${R.decor.map(d=>{const unlocked=R.level(state)>=d.level,owned=state.installed.includes(d.id),using=state.styles[d.group]===d.id;return `<article class="decor-card ${unlocked?'':'locked'}">${unlocked&&!owned?'<span class="new-badge">NEW</span>':''}<div class="decor-icon" style="--tint:${d.colour}33">${icon(d)}</div><small>LEVEL ${d.level} ${using?'· IN YOUR ROOM':owned?'· COLLECTED':''}</small><h3>${d.name}</h3><p>${d.desc}</p><button data-action="place-decor" data-id="${d.id}" ${unlocked?'':'disabled'}>${using?'Move / use again':unlocked?'Place in my room':'Unlock at level '+d.level}</button></article>`;}).join('')}</div><p class="modal-note">Level 2: 100 XP · Level 3: 160 XP · Level 4: 260 XP · Level 5: 360 XP. +5 XP for reviewing a photo, +40 on finishing a day, capped at 100 per day. No extra reward for deleting more.</p>`);}
  function place(id){const d=R.decor.find(d=>d.id===id);if(!d||R.level(state)<d.level)return;close();clearFocus();if(['frames','wallpaper','rug'].includes(d.group)){R.install(state,id);save();update();toast(d.name+' added to your room.');return;}placing=id;const locations=RoomArt.anchors[d.group];$('#placement-layer').hidden=false;$('#placement-layer').innerHTML=`<span class="placement-title">Choose a spot for your ${d.name.toLowerCase()}.</span>${locations.map((a,i)=>{const p=RoomArt.point(a[0]+45,a[1]+45,30);return `<button data-action="confirm-place" data-id="${id}" data-spot="${i}" aria-label="Place ${d.name} in spot ${i+1}" style="left:${p.x/12}%;top:${p.y/9.4}%">Place here</button>`;}).join('')}<button class="cancel-placement" data-action="cancel-place">Cancel</button>`;update();}
  const canvasUrl = '../shiying-visual-canvas/en/?from=keep';
  const journalUrl = () => 'journal/?day=' + state.day;

  // All input methods follow the same decision. Nothing changes until Display is confirmed.
  function chooseDestination(id, destination, slot=0) {
    if (destination !== 'frame') return perform(id, destination);
    const photo = R.item(state, id);
    if (!photo || animating.has(id) || !['floor','keep'].includes(photo.status)) return;
    const data = R.sample(photo.sampleId);
    show(`<section class="wall-detail cabin-journal-save">
      <h2 class="modal-title">Add to your wall</h2>
      <figure class="cabin-journal-print">
        <span class="cabin-journal-tape" aria-hidden="true"></span>
        <img src="${esc(data.src)}" alt="${esc(data.title)}" class="${data.effect}">
        <figcaption>${esc(data.title)}</figcaption>
      </figure>
      <form id="cabin-journal-save" data-id="${esc(id)}" data-slot="${Number(slot)}">
        <label for="cabin-memory">A note to your future self <small>Optional</small></label>
        <textarea id="cabin-memory" rows="3" maxlength="300" placeholder="What happened? Why do you want to keep this photo?">${esc(photo.note || '')}</textarea>
        <div class="wall-actions">
          <button type="submit" class="wall-primary">Display photo</button>
          <button type="button" data-action="close-modal">Cancel</button>
        </div>
      </form>
    </section>`);
    modal.scrollTop = 0;
  }

  function openKeepCanvas() {
    save();
    window.location.assign?.(canvasUrl);
  }

  function photoWall(returnTo) {
    const photos = R.displayed(state);
    const main = photos.find(photo => photo.id === state.favourite);
    const ordered = main ? [main, ...photos.filter(photo => photo !== main)] : photos;
    const frames = ordered.map(photo => {
      const data = R.sample(photo.sampleId);
      const featured = photo === main;
      return `<button type="button" class="wall-photo${featured ? ' wall-featured' : ''}"
          data-action="wall-photo" data-id="${esc(photo.id)}">
        <span class="wall-photo-print"><img src="${esc(data.src)}" alt="" class="${data.effect}" loading="lazy"></span>
        <span class="wall-photo-label">${esc(data.title)}</span>
        ${photo.note ? '<span class="wall-note-marker" aria-label="Has a note">✎</span>' : ''}
      </button>`;
    }).join('');
    show(`<section class="wall-view">
      <h2 class="modal-title" tabindex="-1">Photo wall</h2>
      <p class="modal-desc">${photos.length ? 'Only the photos you chose to display today.' : 'Drag a favourite onto the pink DISPLAY frame to put it on your wall.'}</p>
      ${photos.length ? `<div class="wall-frames">${frames}</div>` : '<div class="wall-empty"><span aria-hidden="true">▧</span><p>Your wall is empty.</p></div>'}
    </section>`);
    const previous = returnTo && Array.from(document.querySelectorAll('.wall-photo'))
      .find(button => button.dataset.id === returnTo);
    (previous || $('.wall-view h2'))?.focus?.({preventScroll: !previous});
  }

  function displayedPhoto(id) {
    return R.displayed(state).find(photo => photo.id === id);
  }

  function openWallPhoto(id, edit = false) {
    const photo = displayedPhoto(id);
    if (!photo) return;
    const data = R.sample(photo.sampleId);
    const note = typeof photo.note === 'string' ? photo.note : '';
    show(`<section class="wall-detail">
      <button type="button" class="wall-back" data-action="photo-wall" data-id="${esc(id)}">‹ Photo wall</button>
      <h2 class="modal-title" tabindex="-1">${esc(data.title)}</h2>
      <div class="wall-detail-print"><img id="wall-detail-image" src="${esc(data.src)}" alt="${esc(data.title)}" class="${data.effect}"></div>
      ${edit ? `<form id="wall-note-form" data-id="${esc(id)}">
        <label for="wall-note">Your note</label>
        <textarea id="wall-note" name="note" rows="3" maxlength="280" placeholder="What do you want to remember?">${esc(note)}</textarea>
        <div class="wall-actions">
          <button type="submit" class="wall-primary">Save note</button>
          <button type="button" data-action="wall-photo" data-id="${esc(id)}">Cancel</button>
        </div>
        <p id="wall-note-status" role="status"></p>
      </form>` : `
        ${note ? `<p class="wall-note-text">${esc(note)}</p>` : ''}
        <div class="wall-actions">
          <button type="button" class="wall-primary" data-action="edit-wall-note" data-id="${esc(id)}">${note ? 'Edit note' : 'Add a note'}</button>
          <button type="button" data-action="share-wall-photo" data-id="${esc(id)}" aria-expanded="false" aria-controls="wall-share">Share</button>
        </div>
        <div id="wall-share" class="wall-share" hidden>
          ${note ? '<label><input type="checkbox"> Include my note</label>' : ''}
          <button type="button" class="wall-primary" disabled>Preparing photo…</button>
          <p role="status"></p>
        </div>
        ${state.favourite !== id ? `<button type="button" class="wall-main-frame" data-action="feature-wall-photo" data-id="${esc(id)}">Show in the main frame</button>` : ''}
      `}
    </section>`);
    modal.scrollTop = 0;
    (edit ? $('#wall-note') : $('.wall-detail h2'))?.focus?.();
  }

  function gallery(type) {
    if (type === 'frames') {
      photoWall();
      return;
    }
    const later = type === 'drawer';
    const photos = later ? R.later(state) : R.kept(state);
    const displayed = new Set(R.displayed(state).map(photo => photo.id));
    const heading = later ? 'Review tomorrow.' : 'Keep drawer';
    const summary = later
      ? 'Saved for tomorrow’s review. You can bring a photo back now.'
      : photos.length + ' saved ' + (photos.length === 1 ? 'photo' : 'photos');
    const empty = later
      ? 'Drag a photo onto the purple FOR LATER drawer. It will return for review on a following day.'
      : 'Drag a photo onto the green KEEP drawer. Photos dropped onto DISPLAY are saved here too.';
    show(`${later ? '<span class="kicker">FOR LATER DRAWER</span>' : ''}
      <h2 class="modal-title">${heading}</h2><p class="modal-desc">${summary}</p>
      ${later ? '' : '<a class="drawer-find" href="../shiying-visual-canvas/en/?from=keep"><span aria-hidden="true">⌕</span><strong>Find a photo</strong><span class="drawer-find-detail">Visual Canvas</span></a>'}
      ${photos.length ? `<div class="photo-grid">${photos.map(photo => {
        const data = R.sample(photo.sampleId);
        const shown = displayed.has(photo.id);
        const action = later ? 'Review now' : state.favourite === photo.id ? 'In the main frame' : shown ? 'Show in main frame' : 'Save and display';
        return `<article class="saved-photo"><img src="${esc(data.src)}" alt="${esc(data.title)}">
          <strong>${esc(data.title)}</strong>${shown ? '<span class="display-badge">Saved + displayed</span>' : ''}
          <button data-action="${later ? 'review-later' : 'choose-frame'}" data-id="${esc(photo.id)}">${action}</button></article>`;
      }).join('')}</div>` : `<p class="empty-gallery">${empty}</p>`}
      <p class="modal-note">Photos are sample content. No real album or cloud account is connected.</p>`);
  }
  function bag(summary=false){const photos=R.bag(state),deleted=state.items.filter(p=>p.status==='deleted'),n=R.current(state);show(`<span class="kicker">${summary?'FINISH YOUR RESET':'YOUR VACUUM BAG'}</span><h2 class="modal-title">One last look.</h2><p class="modal-desc">These photos are in the bag, not deleted yet. Restore anything you want to keep. Finish to open today’s photo journal.</p>${photos.length?`<div class="photo-grid">${photos.map(p=>{const d=R.sample(p.sampleId);return `<article class="saved-photo"><img src="${d.src}" alt="${esc(d.title)}"><strong>${esc(d.title)}</strong><button data-action="restore-photo" data-id="${p.id}" data-summary="${summary?'yes':'no'}">Restore to the floor</button></article>`;}).join('')}</div>`:'<p class="modal-desc">No photos in the bag. You do not have to delete any to finish.</p>'}${summary?`<div class="stats-row"><div><strong>${n.keep}</strong><span>KEPT IN ALBUM</span></div><div><strong>${n.later}</strong><span>FOR LATER</span></div><div><strong>${n.bag}</strong><span>IN THE BAG</span></div></div><div class="modal-actions"><button class="action-button" data-action="confirm-finish" ${n.floor+n.dust?'disabled':''}>${photos.length?'Delete '+photos.length+' & finish':'Finish day'} <span>→</span></button><button class="text-button" data-action="close-modal">Back to my room</button></div>${n.floor+n.dust?'<p class="modal-note">A photo is back on the floor. Put it away before finishing.</p>':''}`:''}${deleted.length?`<details><summary class="modal-note">Previously deleted demo photos (${deleted.length})</summary><div class="photo-grid">${deleted.map(p=>{const d=R.sample(p.sampleId);return `<article class="saved-photo"><img src="${d.src}" alt="${esc(d.title)}"><strong>${esc(d.title)}</strong><button data-action="restore-photo" data-id="${p.id}">Restore to the floor</button></article>`;}).join('')}</div></details>`:''}<p class="modal-note">All deletions are reversible prototype actions. Your real photo library is never affected.</p>`);}
  function result(gain=0){const n=R.current(state);show(`<span class="kicker">DAY ${String(state.day).padStart(2,'0')} / A LITTLE CLEARER</span><h2 class="modal-title">Your room is tidy.</h2><p class="modal-desc">Tomorrow starts with empty frames. Your photos, journal and decor stay safe.</p><div class="stats-row"><div><strong>${n.keep}</strong><span>IN YOUR ALBUM</span></div><div><strong>${n.later}</strong><span>FOR LATER</span></div><div><strong>${n.deleted}</strong><span>DELETED IN DEMO</span></div></div><div class="xp-summary">${gain?'+'+gain+' XP completion bonus · ':''}${state.xp} XP total · Level ${R.level(state)}<br>${unlocked().length} decorations ready to collect · Friends rank #${R.ranking(state).findIndex(p=>p.you)+1}</div><div class="modal-actions"><a class="action-button" href="${journalUrl()}">Today’s photo journal</a><button class="action-button pink" data-action="collection">Open decor delivery <span>✦</span></button><button class="text-button" data-action="next-day">Try the next day →</button><button class="text-button" data-action="close-modal">Stay in my room</button></div>`);}
  function friends(){show(`<span class="kicker">FRIENDS BOARD / DEMO DATA</span><h2 class="modal-title">A little progress, together.</h2><p class="modal-desc">Ranked by review XP, never by how many photos you delete. These friends and their progress are fictional.</p>${state.rankVisible?R.ranking(state).map((p,i)=>`<div class="leader-row ${p.you?'you':''}"><span>${String(i+1).padStart(2,'0')}</span><span class="avatar" style="--avatar:${p.colour}">${p.name[0]}</span><span>${p.name}<small>${p.you?'YOUR PROGRESS':'DEMO FRIEND'}</small></span><strong>${p.xp} XP</strong></div>`).join(''):'<p class="modal-desc">Your friends board is hidden. Your room still grows at your own pace.</p>'}<div class="modal-actions"><button class="text-button" data-action="toggle-rank">${state.rankVisible?'Hide':'Show'} friends board</button></div><p class="modal-note">Missing a day does not reduce your level or remove your decorations.</p>`);}
  function projector(){if(!state.styles.projector){collection();return;}slideIndex=0;show('<span class="kicker">YOUR SLIDE PROJECTOR</span><h2 class="modal-title">Some moments worth keeping.</h2><div class="projector-screen" id="projector-screen"></div><div class="slide-controls"><button data-action="slide-prev">← Previous</button><span id="slide-count"></span><button data-action="slide-next">Next →</button></div><p class="modal-note">Only photographs you chose to keep appear here. The slideshow changes every 4 seconds.</p>');paintSlide();slideTimer=setInterval(()=>{slideIndex++;paintSlide();},4000);}
  function paintSlide(){const list=R.kept(state);if(!$('#projector-screen'))return;if(!list.length){$('#projector-screen').innerHTML='<p>Keep a photo in your album<br>to see it on the screen.</p>';$('#slide-count').textContent='0 photos';return;}slideIndex=(slideIndex+list.length)%list.length;const p=list[slideIndex],d=R.sample(p.sampleId);$('#projector-screen').innerHTML=`<img src="${d.src}" alt="${esc(d.title)}">`;$('#slide-count').textContent=slideIndex+1+' / '+list.length;}
  function printer(){const photos=R.kept(state);show(`<span class="kicker">YOUR PHOTO-STRIP PRINTER</span><h2 class="modal-title">A few favourites, together.</h2><p class="modal-desc">Make a digital photo strip from the last three photographs you kept. This is a real PNG download, not physical printing.</p>${photos.length?`<div class="photo-grid">${photos.slice(-3).map(p=>`<article class="saved-photo"><img src="${R.sample(p.sampleId).src}" alt="${esc(R.sample(p.sampleId).title)}"></article>`).join('')}</div><div class="modal-actions"><button class="action-button" data-action="download-strip">Download photo strip ↗</button></div>`:'<p class="modal-desc">Keep a photo first to use your printer.</p>'}`);}
  async function downloadStrip(){const ps=R.kept(state).slice(-3);if(!ps.length)return;try{const images=await Promise.all(ps.map(p=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=R.sample(p.sampleId).src;})));const c=document.createElement('canvas');c.width=600;c.height=ps.length*430+100;const x=c.getContext('2d');x.fillStyle='#fff7e1';x.fillRect(0,0,c.width,c.height);images.forEach((im,i)=>{const y=40+i*430,scale=Math.min(520/im.width,390/im.height);x.fillStyle='#eee6d2';x.fillRect(40,y,520,390);x.drawImage(im,40+(520-im.width*scale)/2,y+(390-im.height*scale)/2,im.width*scale,im.height*scale);});x.fillStyle='#756b55';x.font='14px monospace';x.fillText('PHOTOCABIN / DAY '+state.day,40,c.height-27);c.toBlob(blob=>{if(!blob){toast('The strip could not be created.');return;}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='photocabin-day-'+state.day+'.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);toast('Your photo strip is ready.');});}catch(e){toast('The photos could not be loaded. Please try again.');}}
  function advance(skip=false){try{R.nextDay(state,{skip});clearFocus();save();close();update();toast(skip?'A day was skipped. New photos and a few loose papers are on the floor.':'A new day. Your decor stays; a few temporary photos return for review.');}catch(e){toast(e.message);}}
  function help(){show(`<span class="kicker">HOW TO PLAY / ROOM PLAY</span><h2 class="modal-title">The whole room is your photo space.</h2><button class="text-button" data-action="show-guides">Show frame & vacuum tips again</button><ol class="help-list"><li><strong>Look:</strong> tap any photograph on the floor. It lifts and enlarges right in the room. Click outside to put it back.</li><li><strong>Put away:</strong> drag to KEEP to save instantly, DISPLAY to add an optional note and hang a photo, or FOR LATER to review tomorrow. Dragging elsewhere just moves a photo on the floor.</li><li><strong>Vacuum anytime:</strong> click and keep holding the vacuum, then drag the nozzle over an unwanted photo and pause to collect. Move away to cancel. To collect another photo, move the nozzle at least a little distance. Loose paper is swept immediately.</li><li><strong>Finish:</strong> put away the floor photos and clean loose paper. Check the bag and finish to open today’s journal. Move your photos, add stickers and edit your notes.</li><li><strong>Grow:</strong> reach 120 and 200 total XP, then click Expand room above the scene. Your room gains floor space and new furniture positions; XP is not spent.</li><li><strong>Decorate:</strong> gain levels, open your delivery, and choose decorations. Some apply to the walls or floor; furniture lets you choose a spot. Collect more styles over multiple days.</li></ol><p class="modal-desc">Keyboard: select a floor photo, then K = Album, L = For Later, D = Bag. Z = undo. C = clean one piece of loose paper. Escape puts a photo back.</p><p class="modal-note">Demo controls below the room: Next day, Skip a day, Try a full drawer. Missed days and a full drawer add scene clutter, never automatically delete a photo. There are seven simulated days. The 24 sample images repeat in later demo days; no real camera, AI model, phone library or friends account is connected. Two soft-focus images use a simulated blur effect.</p><p class="modal-note">+5 XP for reviewing a photo, once per photo per simulated day. +40 on finishing, capped at 100 per day. Start at 80 XP. Decor levels: 100, 160, 260, 360 XP. Progress stays in this browser.</p>`);}
  document.addEventListener('click',e=>{const el=e.target.closest('[data-action]');if(!el||el.disabled)return;const a=el.dataset.action,id=el.dataset.id;
    if(a==='room-home'){close();clearFocus();renderPhotos();resetHint();}
    else if(a==='mobile-bag-photo'){if(focused)perform(focused,'bag');}
    else if(a==='mobile-menu')show('<span class="kicker">PHOTO CABIN</span><h2 class="modal-title">Your little space.</h2><div class="mobile-menu-list"><button data-action="help">How to play</button><button data-action="saved-gallery">Saved photos</button><button data-action="next-day">Try the next day</button><button data-action="skip-day">Skip a day</button><button data-action="overflow">Try a full drawer</button><button data-action="restart">Start over</button><button data-action="credits">Credits</button></div><p class="modal-note">Sample photos and simulated days. Your real photo library is not connected.</p>');
    else if(a==='put-back'){clearFocus();renderPhotos();resetHint();}
    else if(['album','frames','drawer'].includes(a)){if (focused) {
      chooseDestination(focused, {album:'keep',frames:'frame',drawer:'later'}[a],el.dataset.slot);
    } else if (a === 'album') openKeepCanvas();
    else gallery(a === 'drawer' ? 'drawer' : 'frames');}
    else if (a === 'photo-wall') photoWall(id);
    else if (a === 'wall-photo') openWallPhoto(id);
    else if (a === 'edit-wall-note') openWallPhoto(id, true);
    else if (a === 'feature-wall-photo' && displayedPhoto(id)) {
      hangPhoto(id);
      save();
      update();
      openWallPhoto(id);
      toast('Shown in the main frame.');
    }
    else if (a === 'share-wall-photo') {
      const photo = displayedPhoto(id);
      const share = $('#wall-share');
      if (!photo || !share) return;
      share.hidden = !share.hidden;
      el.setAttribute('aria-expanded', String(!share.hidden));
      if (!share.hidden && !share.dataset.prepared) {
        share.dataset.prepared = 'true';
        window.PhotoWallShare.prepare(share, $('#wall-detail-image'), R.sample(photo.sampleId).title, photo.note);
      }
    }
    else if(a==='collection')collection();
    else if(a==='place-decor')place(id);
    else if(a==='confirm-place'){try{R.install(state,id,Number(el.dataset.spot));placing=null;$('#placement-layer').hidden=true;save();update();toast(R.decor.find(d=>d.id===id).name+' placed in your room.');}catch(e){toast(e.message);}}
    else if(a==='cancel-place'){placing=null;$('#placement-layer').hidden=true;}
    else if(a==='undo'){if(undoDecision()){clearFocus();save();update();toast('Last action undone. Repeating a photo does not earn extra XP today.');}}
    else if(a==='bag')bag();
    else if(a==='restore-photo'){R.restore(state,id);save();update();bag(el.dataset.summary==='yes');}
    else if(a==='saved-gallery')gallery('album');
    else if(a==='finish'){if(state.completed.includes(state.day)&&!R.bag(state).length)result();else bag(true);}
    else if(a==='confirm-finish'){const before=R.level(state);try{const gain=R.finish(state);state.journalDate ??= new Date().toLocaleDateString('sv-SE');save();update();if(window.location.assign)window.location.assign(journalUrl());else result(gain);if(R.level(state)>before)toast('A new level! Open your decor delivery.');}catch(e){toast(e.message);}}
    else if(a==='choose-frame'){
      if (!displayedPhoto(id)) chooseDestination(id,'frame');
      else {hangPhoto(id);save();update();close();toast('Shown in the main frame.');}
    }
    else if(a==='review-later'){R.reviewLater(state,id);save();update();close();toast('The photo is back in the room.');}
    else if(a==='next-day')advance();
    else if(a==='skip-day')advance(true);
    else if(a==='overflow'){R.overflow(state);save();update();toast('Full-drawer demo: extra temporary photos and four loose papers were added.');}
    else if(a==='expand-room')expansionPrompt();
    else if(a==='confirm-expand'){try{stopVac();placing=null;$('#placement-layer').hidden=true;clearFocus();const upgrade=R.expand(state);if(modal.open)close();save();update();stage.classList.remove('expansion-reveal');void stage.offsetWidth;stage.classList.add('expansion-reveal');setTimeout(()=>{stage.classList.remove('expansion-reveal');queueExpansionOffer();},1300);toast(upgrade.name+'! Your room is wider, with more floor space and furniture spots.');}catch(e){toast(e.message);}}
    else if(a==='dismiss-rank'){$('#rank-celebration').hidden=true;clearTimeout(rankTimer);}
    else if(a==='friends'){$('#rank-celebration').hidden=true;clearTimeout(rankTimer);friends();}
    else if(a==='toggle-rank'){state.rankVisible=!state.rankVisible;save();friends();}
    else if(a==='projector')projector();
    else if(a==='slide-prev'||a==='slide-next'){slideIndex+=a==='slide-next'?1:-1;paintSlide();}
    else if(a==='printer')printer();
    else if(a==='download-strip')downloadStrip();
    else if(a==='help')help();
    else if(a==='dismiss-guide'){R.dismissHint(state,id);save();updateGuides();}
    else if(a==='show-guides'){state.hintsDismissed={};save();close();updateGuides();}
    else if(a==='close-modal')close();
    else if(a==='restart')show('<span class="kicker">DEMO CONTROLS</span><h2 class="modal-title">Clear everything & start again?</h2><p class="modal-desc">This resets only this prototype’s sample choices, favourites, room expansions, decor and progress to day 1 at 80 XP. Real photographs are not affected.</p><div class="modal-actions"><button class="action-button" data-action="confirm-restart">Restart demo</button><button class="text-button" data-action="close-modal">Cancel</button></div>');
    else if(a==='confirm-restart'){try{stopVac();clearInterval(slideTimer);clearTimeout(rankTimer);localStorage.removeItem(KEY);window.location.reload();}catch(e){toast('Could not clear this demo. Please allow site storage and try again.');}}
    else if(a==='credits')show('<span class="kicker">PHOTO & TYPE CREDITS</span><h2 class="modal-title">Prototype materials</h2><p class="modal-desc">Sixteen real photographs are reused from this project’s existing Unsplash sample library. Eight phone screenshots are fictional sample graphics. The room, furniture and interfaces are original code-drawn graphics informed by the supplied isometric-room and bright pixel-game references.</p><p class="modal-note">Photo source IDs: photo-1494790108377-be9c29b29330; photo-1509042239860-f550ce710b93; photo-1502602898657-3e91760cbb34; photo-1491841550275-ad7854e35ca6; photo-1507525428034-b723cf961d3e; photo-1506794778202-cad84cf45f1d; photo-1497215728101-856f4ea42174; photo-1519681393784-d120267933ba; photo-1504674900247-0877df9cc836; photo-1441974231531-c6227db76b6e; photo-1534528741775-53994a69daeb; photo-1565299624946-b28f40a0ae38; photo-1551024709-8f23befc6f87; photo-1472214103451-9374bd1c798e; photo-1513151233558-d860c5398176; photo-1490750967868-88aa4486c946.</p><p class="modal-note">Typeface: DejaVu Sans. Its licence is included with the prototype. Categories, previous progress and friends are demo data. No user photos are uploaded.</p>');
  });
  document.addEventListener('submit', event => {
    if (event.target.id === 'cabin-journal-save') {
      event.preventDefault();
      const {id} = event.target.dataset;
      const note = $('#cabin-memory').value.trim().slice(0, 300);
      const photo = R.item(state,id);
      close();
      if (photo?.status === 'keep') {
        // A previously kept photo keeps its original journal day, timestamp and XP.
        photo.note = note;
        hangPhoto(id,Number(event.target.dataset.slot));
        save(); update(); toast('Displayed on your wall.');
      } else perform(id,'frame',note,Number(event.target.dataset.slot));
      return;
    }
    if (event.target.id !== 'wall-note-form') return;
    event.preventDefault();
    const photo = displayedPhoto(event.target.dataset.id);
    if (!photo) return;
    const previous = photo.note;
    const note = $('#wall-note').value.trim().slice(0, 280);
    if (note) photo.note = note;
    else delete photo.note;
    if (!save()) {
      if (previous === undefined) delete photo.note;
      else photo.note = previous;
      $('#wall-note-status').textContent = 'The note could not be saved. Try again.';
      return;
    }
    openWallPhoto(photo.id);
    toast(note ? 'Note saved.' : 'Note removed.');
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){stopVac();if(placing){placing=null;$('#placement-layer').hidden=true;}else{clearFocus();renderPhotos();}return;}if(modal.open||placing||e.ctrlKey||e.metaKey||e.altKey)return;const key=e.key.toLowerCase();if(key==='z'){e.preventDefault();if(undoDecision()){clearFocus();save();update();}}else if(key==='c'){e.preventDefault();if(state.debris[0]){R.clean(state,state.debris[0].id);save();update();}}else if(focused&&['k','l','d'].includes(key)){e.preventDefault();chooseDestination(focused,{k:'keep',l:'later',d:'bag'}[key]);}});
  // A journal edit or restart must survive browser Back and other open tabs.
  function refreshRoom(){
    try {
      const raw = localStorage.getItem(KEY);
      if (raw !== JSON.stringify(state)) window.location.reload();
    } catch {}
  }
  window.addEventListener('pageshow',event=>{if(event.persisted)refreshRoom();});
  window.addEventListener('storage',event=>{if(event.key===KEY)refreshRoom();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stopVac();save();}});
  window.matchMedia?.('(max-width:700px)')?.addEventListener?.('change',()=>{
    stopVac();dragMode(false);update();
    if(placing)place(placing);
  });
  RoomArt.start($('#room-art'),()=>state);update();
  if (window.location?.search) {
    const roomUrl = new URL(window.location.href);
    const open = roomUrl.searchParams.get('open');
    if (open === 'drawer' || open === 'result') {
      roomUrl.searchParams.delete('open');
      window.history.replaceState(null, '', roomUrl);
      if (open === 'drawer') gallery('album');
      if (open === 'result' && state.completed.includes(state.day)) result();
    }
  }
})();
