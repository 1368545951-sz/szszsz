if (cabinLibrary) {
  const {kept,archiveCount} = cabinLibrary;
  $('keepDrawerBack').hidden = $('keepDrawerPhotos').hidden = false;
  $('query').placeholder = 'e.g. coffee or ticket';
  document.querySelector('#searchForm label').textContent = 'Add a clue or note';
  document.querySelector('#startGuide > b').textContent = 'KEEP DRAWER';
  document.querySelector('#startGuide p').textContent = kept.length
    ? 'Tap a photo for visual clues, or search your notes.'
    : 'Keep a photo in the cabin to find it here. Try the sample archive below.';
  document.querySelector('#helpDialog .disclosure').textContent =
    'This canvas includes ' + archiveCount + ' sample reference photos and ' + kept.length +
    ' from your Keep drawer. Tap Kept only to narrow the results. Search by visual tags or words from a journal note. Notes stay in this browser. No live AI or phone library is used.';
  const filter = document.createElement('button');
  filter.type='button';
  filter.id='keptOnly';
  filter.textContent='Kept only · '+kept.length;
  filter.disabled=!kept.length;
  $('query').before(filter);
  const filterId = 'drawer-kept';
  const active = () => state.clues.some(c => c.id===filterId);
  filter.onclick = () => {
    clearSelected();
    commit('Filter by Keep drawer', () => {
      if (active()) state.clues=state.clues.filter(c => c.id!==filterId);
      else state.clues.push({id:filterId,label:'Kept only',mode:'must',matches:kept.map(p=>p.id)});
    });
  };
  for (const p of kept) {
    const el = nodes.get(p.id);
    el.dataset.entry=p.entryId;
    if(p.effect==='soft') el.classList.add('soft');
    el.querySelector('.photo-number').textContent='✓ KEPT  ·  DAY '+p.day;
    el.setAttribute('aria-label',p.title+', kept on day '+p.day);
  }

  const note = document.createElement('textarea');
  note.id='keptNote';
  note.readOnly=true;
  note.setAttribute('aria-label','Your journal note');
  note.hidden=true;
  $('photoReason').after(note);
  const showDetails = renderInspector;
  renderInspector = function() {
    showDetails();
    const p=P(selected);
    $('inspectPhoto').classList.toggle('soft',p?.effect==='soft');
    note.hidden=!p?.note;
    note.value=p?.note || '';
    if (!p?.entryId) return;
    $('photoId').textContent='✓ Kept · Day '+p.day;
    if (p.journal) {
      const link=document.createElement('a');
      link.href=p.journal;
      link.textContent='View journal ↗';
      $('photoId').append(link);
    }
  };
  const update = render;
  render = function(options) {
    clearTimeout(toastTimer);
    $('toast').classList.remove('show');
    update(options);
    filter.setAttribute('aria-pressed',String(active()));
    const i=state.clues.findIndex(c=>c.id===filterId);
    if(i>=0) {
      const mode=$('trail').querySelectorAll('.text-token .mode')[i];
      mode.onclick=filter.onclick;
      mode.setAttribute('aria-label','Show all photos');
      mode.querySelector('.clue-mode').textContent='Filter';
    }
    if (!hasSignal()) $('referenceFeedback').textContent=kept.length
      ? 'Green labels mark your kept photos.' : 'No photos kept yet.';
    else if (resultInfo.relaxed && active()) $('referenceFeedback').textContent='No exact match in Keep. Try removing a clue.';
    else if (state.refs.length && active()) {
      const count=topIds.length;
      $('referenceFeedback').textContent=count
        ? count+' kept photo'+(count===1?'':'s')+' match'+(count===1?'es':'')+' your clues'
        : 'No other kept photos match. Try a different detail.';
    }
    else if (!state.refs.length) {
      const count = topIds.length;
      $('referenceFeedback').textContent = count
        ? count+' photo'+(count===1?'':'s')+' highlighted'+(active()?' in Keep':'')
        : 'No match. Try another clue.';
    }
  };
  render();
}

// Unfold the left and right walls across the finder. Derive stripe widths
// from the projected room at the same screen size, independent of map zoom.
(() => {
  let room;
  try { room=JSON.parse(localStorage.getItem('photocabin-room-play-v1')); } catch {}
  function wallpaper(){
    const spec=RoomArt.wallpaper(room||{});
    const w=innerWidth;
    const maxWidth=Math.min(1320,w)-(w<=900?30:44);
    const stageWidth=w<=700 ? Math.min(540,w)
      : matchMedia('(orientation:portrait)').matches ? maxWidth
      : Math.min(maxWidth,w<=1400?1040:w>=1500?1280:1180,
          (innerHeight-(w<=1400?205:w>=1500?240:235))*1.2766);
    const unit=Math.max(1,stageWidth)/1200*spec.projection;
    const style=viewport.style;
    style.setProperty('--pitch',unit*spec.pitch+'px');
    for(const side of ['left','right']){
      style.setProperty('--'+side+'-base',spec[side].base);
      style.setProperty('--'+side+'-stripe',spec[side].stripe);
      style.setProperty('--'+side+'-width',unit*spec[side].width+'px');
    }
  }
  wallpaper();
  window.addEventListener('resize',wallpaper);
  const brief=document.createElement('span');
  brief.className='finder-guide';
  brief.textContent='Tap to open · Pinch to zoom · Hold 0.3s to drag';
  $('startGuide').prepend(brief);
  $('query').placeholder=cabinLibrary && innerWidth>=380?'Search photos or notes':'Search photos';
  // The bar above the photos already reports successful reference additions.
  const addVisualClue=addRef;
  addRef=function(id,aspect){
    const count=state.refs.length;
    addVisualClue(id,aspect);
    if (compactFinder() && count!==state.refs.length) {
      clearTimeout(toastTimer);
      $('toast').classList.remove('show');
    }
  };
  $('query').setAttribute('aria-label',$('query').placeholder);
  if(compactFinder()){
    if(cabinLibrary)document.body.classList.remove('dark');
    browsePhotos();
  }
})();

// Touch gestures on the map. Mouse drags, reference handles, lasso and
// the controls around the map continue to use their normal handlers.
(() => {
  const touches=new Map();
  const HOLD_MS=300, SLOP=7;
  let press=null, pinch=null, timer;
  const point=e=>({x:e.clientX,y:e.clientY});
  function disarm(){
    clearTimeout(timer);
    press?.el?.classList.remove('held');
  }
  function reset(){
    disarm();
    if(press?.mode==='drag')cancelDrag();
    press=pinch=null;
    touches.clear();
    viewport.classList.remove('panning');
  }
  function pair(){
    const [a,b]=touches.values();
    const r=viewport.getBoundingClientRect();
    return {x:(a.x+b.x)/2-r.left,y:(a.y+b.y)/2-r.top,
      distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  function beginPinch(){
    disarm();
    if(press?.mode==='drag')cancelDrag();
    press=null;
    const p=pair();
    pinch={distance:p.distance,z:camera.z,wx:(p.x-camera.x)/camera.z,wy:(p.y-camera.y)/camera.z};
    viewport.classList.add('panning');
  }
  function begin(e){
    if(e.pointerType!=='touch'||lasso||canvasDrag)return;
    if(!touches.size && photoDrag)return;
    const el=e.target.closest('.photo,#inspectFrame');
    if(!touches.size && (e.target.closest('.handle,form,aside,.viewtools,.zoomtools,#hint')||
        (!el&&e.target.closest('button,input,#inspector'))))return;
    e.stopPropagation();
    e.preventDefault();
    viewport.setPointerCapture(e.pointerId);
    const p=point(e);
    touches.set(e.pointerId,p);
    if(touches.size>1){beginPinch();return;}
    const detail=el?.id==='inspectFrame';
    const id=detail?selected:el?Number(el.dataset.id):null;
    press={...p,el,id,detail,cx:camera.x,cy:camera.y,mode:'wait'};
    if(!el)return;
    timer=setTimeout(()=>{
      if(press?.mode!=='wait'||touches.size!==1)return;
      press.mode='drag';
      armPhotoDrag(id,'all',el,p.x,p.y);
      el.classList.add('held');
    },HOLD_MS);
  }
  function move(e){
    if(!touches.has(e.pointerId))return;
    e.stopPropagation();
    touches.set(e.pointerId,point(e));
    if(pinch){
      const p=pair();
      const z=Math.max(compactFinder() ? .07 : .14,Math.min(2.2,pinch.z*p.distance/pinch.distance));
      camera={z,x:p.x-pinch.wx*z,y:p.y-pinch.wy*z};
      updateCamera(false);
      return;
    }
    if(press.mode==='drag'){movePhotoDrag(e);return;}
    const dx=e.clientX-press.x,dy=e.clientY-press.y;
    if(press.mode==='wait'){
      if(Math.hypot(dx,dy)<=SLOP)return;
      disarm();
      press.mode='pan';
      viewport.classList.add('panning');
    }
    camera.x=press.cx+dx;
    camera.y=press.cy+dy;
    updateCamera(false);
  }
  function finish(e){
    if(!touches.has(e.pointerId))return;
    e.stopPropagation();
    touches.delete(e.pointerId);
    if(e.type!=='pointerup'){reset();return;}
    if(touches.size>1){beginPinch();return;}
    if(touches.size===1){
      // The remaining finger can pan, but can't turn into a tap or drag.
      pinch=null;
      press={...touches.values().next().value,cx:camera.x,cy:camera.y,mode:'pan'};
      return;
    }
    const last=press;
    disarm();
    press=pinch=null;
    viewport.classList.remove('panning');
    if(last?.mode==='drag')endPhotoDrag(e);
    else if(last?.mode==='wait'){
      if(!last.el)clearSelected();
      else if(!last.detail)selectPhoto(last.id);
    }
  }
  viewport.addEventListener('pointerdown',begin,true);
  viewport.addEventListener('pointermove',move,true);
  for(const name of ['pointerup','pointercancel','lostpointercapture'])
    viewport.addEventListener(name,finish,true);
  viewport.addEventListener('contextmenu',e=>{
    if(touches.size && e.target.closest('.photo,#inspectFrame,#viewport'))e.preventDefault();
  });
  window.addEventListener('blur',reset);
  window.addEventListener('pagehide',reset);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
})();
