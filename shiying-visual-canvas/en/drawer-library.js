/* Search the same saved entries shown in Photo Cabin's Keep Drawer. */
window.DrawerSearch = new URLSearchParams(location.search).get('library') === 'drawer';
if (window.DrawerSearch) {
  document.body.classList.add('drawer-search');
  const title = document.getElementById('drawerTitle');
  title.hidden = false;
  document.title = 'Find saved photos · Photo Cabin';
  document.getElementById('drawerBack').hidden = false;
  document.getElementById('viewport').setAttribute('aria-label', 'Search saved photos');
  document.getElementById('query').placeholder = 'e.g. coffee or beach';
  document.querySelector('#helpDialog ol').innerHTML = `
    <li>Add a word such as coffee or beach to search the photos you kept.</li>
    <li>Open a photo and tap Color, Subject, Background or Composition to look for related photos.</li>
    <li>Use Undo or remove a clue to change what you’re looking for.</li>`;
  document.querySelector('#helpDialog .disclosure').textContent =
    'Search uses sample photo descriptions and visual tags.';

  let savedPhotos = [];
  try {
    const room = JSON.parse(localStorage.getItem('photocabin-room-play-v1'));
    if (room?.version === 2 && Array.isArray(room.items)) {
      savedPhotos = Room.kept(room);
    }
  } catch {
    document.getElementById('drawerEmpty').textContent =
      'The drawer could not be loaded. Go back to the drawer to try again.';
  }

  const originals = new Map(LIBRARY.map(photo => [photo.src, photo]));
  const savedLibrary = savedPhotos.flatMap((entry, index) => {
    const sample = Room.sample(entry.sampleId);
    if (!sample) return [];
    const original = originals.get(sample.src);
    const tags = {...original?.tags};
    if (sample.kind === 'Screenshot') {
      // These demo screenshots share a vertical layout. Their subject comes from the sample.
      Object.assign(tags, {
        subject: ['Screenshot', sample.title],
        color: ['米色'],
        scene: ['Phone screen'],
        background: ['Phone screen'],
        composition: ['竖构图']
      });
    }
    const keywords = [
      sample.title, sample.kind, sample.context, original?.title || '',
      ...Object.values(tags).flat().map(english)
    ];
    return [{
      id: index + 1,
      title: sample.title,
      src: '../photocabin-room-play/' + sample.src,
      source: original?.source,
      effect: sample.effect,
      tags,
      keywords: keywords.join(' ')
    }];
  });
  LIBRARY.splice(0, LIBRARY.length, ...savedLibrary);

  const words = value => value.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  const common = new Set('a an the of in on at to for from with my i and or like find photo photos picture pictures'.split(' '));
  const vocabulary = new Set(savedLibrary.flatMap(photo => words(photo.keywords)));
  savedLibrary.forEach(photo => {
    photo.tags.searchWord = [...new Set(words(photo.keywords))];
  });
  const parseVisualClues = RecallEngine.parseMemory;
  RecallEngine.parseMemory = query => {
    const clues = parseVisualClues(query);
    const mode = /\b(not|no|without|exclude|avoid)\b/i.test(query) ? 'exclude' : 'prefer';
    const represented = new Set(clues.flatMap(clue => [
      ...words(clue.label), ...clue.values.flatMap(value => words(english(value)))
    ]));
    const terms = [...new Set(words(query))].filter(word =>
      vocabulary.has(word) && !common.has(word) && !represented.has(word) &&
      !['not', 'no', 'without', 'exclude', 'avoid'].includes(word)
    );
    return [...clues, ...terms.slice(0, 6).map(word => ({
      id: 'saved-word:' + word, label: word, keys: ['searchWord'], values: [word], mode
    }))];
  };
}
