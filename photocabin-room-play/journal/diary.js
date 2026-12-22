(() => {
  'use strict';
  const J = window.Journal, R = window.Room;
  const app = document.querySelector('#app');
  const key = 'photocabin-room-play-v1';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[c]);
  const room = readRoom();
  const requestedDay = Number(new URLSearchParams(location.search).get('day'));
  const day = room?.completed?.includes(requestedDay) ? requestedDay : room?.day || 1;
  const state = J.fresh(room?.journalDate || new Date().toLocaleDateString('sv-SE'));
  state.clock = (day - 1) * 1440 + 1260;
  const saved = room?.journals?.[day];
  if (saved) Object.assign(state, saved);
  state.items = room ? R.kept(room)
    .filter(photo => (photo.keptDay ?? photo.day) === day && R.sample(photo.sampleId))
    .map(photo => {
      const at = photo.keptAt
        ? new Date(photo.keptAt).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})
        : photo.at;
      return {id: photo.id, sampleId: photo.sampleId, source: 'save', mode: 'keep',
        at, order: photo.keptAt || 0, note: photo.note || ''};
    })
    .sort((a,b) => {
      if (a.order || b.order) return a.order - b.order;
      return (a.at || '').localeCompare(b.at || '');
    }) : [];
  const img = id => '../' + R.sample(id).src;
  const dated = s => J.dateAt(s).replaceAll('-',' . ');
  const target = new URLSearchParams(location.search).get('photo');
  const targetIndex = state.items.findIndex(item => item.id === target);
  let spread = Math.max(0, Math.floor(targetIndex / 4)), activeSticker = null, toastTimer;
  const demo = false;

  function readRoom() {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value?.version === 2 && Array.isArray(value.items) ? value : null;
    } catch { return null; }
  }
  function persist() {
    const latest = readRoom();
    if (!room || !latest || latest.journalDate !== room.journalDate || latest.completed.length === 0) return;
    const notes = new Map(state.items.map(item => [item.id, item.note]));
    for (const photo of R.kept(latest)) {
      if ((photo.keptDay ?? photo.day) === day && notes.has(photo.id)) photo.note = notes.get(photo.id);
    }
    const {title, positions, stickers, journalSaved} = state;
    latest.journals = {...latest.journals, [day]: {title, positions, stickers, journalSaved}};
    try { localStorage.setItem(key, JSON.stringify(latest)); }
    catch { toast('Your changes could not be saved on this device.'); }
  }
  function toast(text) {
    const element = document.querySelector('#toast');
    element.textContent = text;
    element.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => element.classList.remove('show'), 3000);
  }
  function render() {
    app.innerHTML = journal();
    bindJournal();
    fitWriting(app);
  }
  function current(){return state;}
  function layoutFor(id,index){const s=current(),stored=s.positions[id];if(stored)return stored;if(matchMedia('(max-width:720px)').matches)return [{x:8,y:19,r:-5},{x:53,y:19,r:5},{x:8,y:54,r:4},{x:53,y:54,r:-5}][index%4];return [{x:8,y:21,r:-5},{x:56,y:21,r:4},{x:27,y:52,r:4},{x:75,y:52,r:-5}][index%4];}
  function journal(page=spread){const s=current(),items=J.keep(s),pages=Math.max(1,Math.ceil(items.length/4));page=Math.min(page,pages-1);const visible=items.slice(page*4,page*4+4);return `<section class="stage journal-stage"><div class="journal-top"><div class="journal-heading">${dated(s)}<br><span style="font-size:10px;color:#475e4d;line-height:2">${demo?'Sample journal · Separate from your own photos':`Today's journal / ${items.length} ${items.length===1?"photo":"photos"} kept`}</span></div><div class="journal-controls">${demo?'<button class="quiet" data-action="exit-demo">Leave sample</button>':`<span class="saved-state" id="saved-state">${J.isSaved(state)?'✓ Journal saved':'Draft saved in this browser'}</span><button data-action="export" ${items.length?'':'disabled'}>Export ↗</button><button data-daynote-share ${items.length?'':'disabled'}>Share ↗</button>`}<button class="primary" data-action="${demo?'home':'confirm-journal'}" ${!demo&&!items.length?'disabled':''}>${demo?'Start recording':'Save journal'} <span>↗</span></button></div></div>${items.length?`<div class="diary-book" id="diary-canvas"><div class="journal-head"><b>DAY<br>${String(day).padStart(2,'0')}</b><input id="journal-title" aria-label="Journal title" maxlength="45" value="${esc(s.title)}"></div><div class="journal-date">${dated(s)} / PHOTO JOURNAL</div><div class="journal-right-head">YOUR PHOTOS + YOUR WORDS</div><svg class="journal-art-line" viewBox="0 0 1200 665" preserveAspectRatio="none" aria-hidden="true"><path d="M40 610C290 580 55 150 300 145S420 550 585 520S670 170 890 100S1080 540 1180 570" stroke="currentColor" fill="none" stroke-width="2" stroke-dasharray="4 4"/></svg>${visible.map((i,k)=>photoCard(i,k,page*4+k)).join('')}${s.stickers.filter(st=>st.spread===page).map(st=>stickerHTML(st)).join('')}<div class="journal-foot"><span>${String(page*2+1).padStart(2,'0')} / TODAY'S LITTLE THINGS</span><span>${String(page*2+2).padStart(2,'0')} / ${items.length} ${items.length===1?"MOMENT":"MOMENTS"}</span></div></div><div class="journal-bottom"><div class="sticker-tools"><span>Stickers</span><button data-action="sticker-flower" aria-label="Add a blue flower">✳</button><button data-action="sticker-star" aria-label="Add a red star">✦</button><button data-action="sticker-heart" aria-label="Add a pink heart">♥</button><button data-action="sticker-label">TODAY</button><button class="remove-sticker" data-action="remove-sticker" ${activeSticker?'':'hidden'}>Remove sticker</button></div><span class="journal-tip">Drag photos & stickers · Click text to edit</span><div class="pager"><button data-action="prev-page" aria-label="Previous photos" ${page===0?'disabled':''}>←</button><span>${page+1} / ${pages}</span><button data-action="next-page" aria-label="Next photos" ${page>=pages-1?'disabled':''}>→</button></div></div>${demo?'<div class="demo-banner">Try moving photos, editing words or adding stickers. This sample does not change your own records.</div>':''}`:emptyJournal()}</section>`;}
  function photoCard(i,k,total){const p=layoutFor(i.id,k),sam=R.sample(i.sampleId);return `<article class="journal-photo ${sam.kind==='Screenshot'?'is-saved':''}" data-id="${i.id}" style="left:${p.x}%;top:${p.y}%;--r:${p.r}deg"><span class="tape"></span><span class="image-no">${String(total+1).padStart(2,'0')}</span><div class="journal-image" role="img" aria-label="Move photo: ${esc(sam.title)}"><img src="${img(i.sampleId)}" alt="${esc(sam.title)}" class="${sam.effect}" draggable="false"></div><textarea data-caption="${i.id}" aria-label="Memory for ${esc(sam.title)}" maxlength="300" placeholder="A few words from that moment…">${esc(i.note)}</textarea><div class="photo-card-meta"><span>${i.at} / ${i.source==='camera'?'Taken':'Saved'}</span><button class="rotate-photo" data-action="rotate-photo" data-id="${i.id}" aria-label="Rotate ${esc(sam.title)}">↻</button></div></article>`;}
  function stickerHTML(st){return `<button class="journal-sticker ${st.type}-sticker ${activeSticker===st.id?'is-active':''}" data-sticker="${st.id}" aria-label="Move ${st.type} sticker" style="left:${st.x}%;top:${st.y}%;--r:${st.r}deg">${({flower:'✳',star:'✦',heart:'♥',label:'TODAY'})[st.type]}</button>`;}
  function emptyJournal() {
    return '<div class="empty-journal"><div><div class="empty-flower">✳</div><h1>No photos kept for this day.</h1><p>Photos you keep in Photo Cabin appear in your daily journal.</p><a class="primary" href="../?open=result">Back to Photo Cabin</a></div></div>';
  }
  function markDirty(){if(demo)return;persist();const el=document.querySelector('#saved-state');if(el)el.textContent=J.isSaved(state)?'✓ Journal saved':'Draft saved in this browser';}
  document.addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');
    if (!button || button.disabled) return;
    const {action:a,id} = button.dataset;
    if(a==='confirm-journal'){try{J.markSaved(state);persist();render();toast('Journal saved in this browser.');}catch(err){toast(err.message);}}
    else if(a==='prev-page'||a==='next-page'){spread+=a==='next-page'?1:-1;activeSticker=null;render();document.querySelector('.diary-book').classList.add('book-flip');}
    else if(a==='rotate-photo'){const items=J.keep(current()).slice(spread*4,spread*4+4),k=items.findIndex(i=>i.id===id),p=layoutFor(id,k);current().positions[id]={...p,r:p.r>=12?-12:p.r+5};markDirty();render();}
    else if(a.startsWith('sticker-')){const s=current(),type=a.slice(8),n=s.stickers.filter(i=>i.spread===spread).length;if(n>=12){toast('This spread has 12 stickers. Move or remove an existing one.');return;}const st={id:`st-${Date.now()}-${Math.random().toString(36).slice(2,5)}`,type,spread,x:43+(n%3)*3,y:35+(n%4)*9,r:(n%2?1:-1)*8};s.stickers.push(st);activeSticker=st.id;markDirty();render();}
    else if(a==='remove-sticker'){current().stickers=current().stickers.filter(s=>s.id!==activeSticker);activeSticker=null;markDirty();render();}
  });
  document.addEventListener('input', event => {
    if (event.target.id === 'journal-title') {
      state.title = event.target.value;
      markDirty();
    }
    const id = event.target.dataset.caption;
    const item = id && state.items.find(photo => photo.id === id);
    if (item) {
      item.note = event.target.value;
      markDirty();
    }
  });
  function bindJournal(){const canvas=document.querySelector('#diary-canvas');if(!canvas)return;function movable(handle,el,object,photo){let drag=null;handle.addEventListener('pointerdown',e=>{if(e.button!==0)return;const rect=canvas.getBoundingClientRect();drag={sx:e.clientX,sy:e.clientY,x:object.x,y:object.y,w:rect.width,h:rect.height,moved:false};if(!photo){activeSticker=object.id;canvas.querySelectorAll('[data-sticker]').forEach(s=>s.classList.toggle('is-active',s.dataset.sticker===object.id));document.querySelector('.remove-sticker').hidden=false;}el.classList.add('moving');handle.setPointerCapture(e.pointerId);});handle.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.sx,dy=e.clientY-drag.sy;drag.moved=drag.moved||Math.hypot(dx,dy)>3;if(!drag.moved)return;const maxX=100-el.offsetWidth/drag.w*100-2,maxY=100-el.offsetHeight/drag.h*100-5;object.x=Math.max(2,Math.min(maxX,drag.x+dx/drag.w*100));object.y=Math.max(16,Math.min(maxY,drag.y+dy/drag.h*100));el.style.left=object.x+'%';el.style.top=object.y+'%';});const finish=()=>{if(!drag)return;drag=null;el.classList.remove('moving');markDirty();};handle.addEventListener('pointerup',finish);handle.addEventListener('pointercancel',finish);handle.addEventListener('keydown',e=>{if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const dx=e.key==='ArrowLeft'?-2:e.key==='ArrowRight'?2:0,dy=e.key==='ArrowUp'?-2:e.key==='ArrowDown'?2:0;object.x=Math.max(2,Math.min(95-el.offsetWidth/canvas.offsetWidth*100,object.x+dx));object.y=Math.max(16,Math.min(95-el.offsetHeight/canvas.offsetHeight*100,object.y+dy));el.style.left=object.x+'%';el.style.top=object.y+'%';markDirty();});}
    canvas.querySelectorAll('.journal-photo').forEach((el,k)=>{const id=el.dataset.id;current().positions[id]={...layoutFor(id,k)};const handle=el.querySelector('.journal-image');handle.tabIndex=0;movable(handle,el,current().positions[id],true);});canvas.querySelectorAll('[data-sticker]').forEach(el=>movable(el,el,current().stickers.find(st=>st.id===el.dataset.sticker),false));
  }
  async function exportDiary(){const items=J.keep(state);if(!items.length)return;try{const data=await Promise.all(items.map(async i=>{const response=await fetch(img(i.sampleId));if(!response.ok)throw Error('Image could not be loaded.');const blob=await response.blob();return new Promise(resolve=>{const fr=new FileReader();fr.onload=()=>resolve({item:i,url:fr.result});fr.readAsDataURL(blob);});}));const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(state.title)}</title><style>body{background:#fff06a;color:#354f45;font-family:Arial,sans-serif;margin:0;padding:45px 20px}main{background:#fffaf0;max-width:950px;margin:auto;padding:45px;box-shadow:6px 6px #354f45}h1{font-size:40px;letter-spacing:-1.5px}header p{font-size:12px;color:#777}section{display:grid;grid-template-columns:1fr 1fr;gap:30px}figure{margin:20px 0;padding:12px;background:#fff;box-shadow:1px 3px 9px #0002;break-inside:avoid}figure:nth-child(2n){transform:rotate(2deg)}figure:nth-child(2n+1){transform:rotate(-2deg)}img{width:100%;max-height:360px;object-fit:contain}figcaption{white-space:pre-wrap;line-height:1.8;padding:12px 0;overflow-wrap:anywhere}small{color:#888}footer{font-size:10px;margin-top:40px;color:#777;line-height:1.7}@media(max-width:600px){main{padding:25px}section{grid-template-columns:1fr}h1{font-size:28px}}</style><main><header><p>PHOTO CABIN / ${esc(J.dateAt(state))}</p><h1>${esc(state.title)}</h1></header><section>${data.map(({item:i,url})=>`<figure><img src="${url}" alt="${esc(R.sample(i.sampleId).title)}"><figcaption>${esc(i.note||'')}</figcaption><small>${esc(i.at)} · ${i.source==='camera'?'Taken':'Saved'}</small></figure>`).join('')}</section><footer>Your kept photos and your own words. This export uses a reading layout; it does not include temporary images, stickers or free-position coordinates. Photo Cabin sample library.</footer></main></html>`;const blob=new Blob([html],{type:'text/html;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`Daynote-${J.dateAt(state)}.html`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);toast('Photos and words exported in a reading layout.');}catch(e){toast('Export failed. Please try again.');}}
  // Keep the full text on its own card, including after a change of screen size.
  // Restore the normal typing size while the person is editing.
  const fields = '#journal-title, textarea[data-caption]';
  function resetWriting(el) {
    el.style.fontSize = '';
    el.style.lineHeight = '';
  }
  function fitWriting(root) {
    for (const el of root.querySelectorAll(fields)) {
      if (el === document.activeElement) continue;
      resetWriting(el);
      if (!el.value) continue;
      const multiline = el.tagName === 'TEXTAREA';
      let size = parseFloat(getComputedStyle(el).fontSize);
      while (size > 1 && (el.scrollWidth > el.clientWidth || (multiline && el.scrollHeight > el.clientHeight))) {
        size -= 0.5;
        el.style.fontSize = size + 'px';
        if (multiline) el.style.lineHeight = '1.24';
      }
      el.scrollTop = el.scrollLeft = 0;
    }
  }
  app.addEventListener('focusin', e => {
    if (e.target.matches(fields)) resetWriting(e.target);
  });
  app.addEventListener('focusout', e => {
    if (e.target.matches(fields)) fitWriting(app);
  });
  window.addEventListener('resize', () => fitWriting(app));
  window.DaynoteSession = {
    getSpread: () => spread,
    count: () => Math.ceil(J.keep(state).length / 4),
    date: () => J.dateAt(state),
    fitWriting,
    makeBook(page) {
      const template = document.createElement('template');
      template.innerHTML = journal(page);
      return template.content.querySelector('.diary-book');
    }
  };
  render();
  if (targetIndex >= 0) {
    const card = Array.from(document.querySelectorAll('.journal-photo')).find(el => el.dataset.id === target);
    card?.animate?.([{outline:'4px solid #43936c'},{outline:'4px solid transparent'}], {duration:2200});
  }
})();
