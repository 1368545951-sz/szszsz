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
