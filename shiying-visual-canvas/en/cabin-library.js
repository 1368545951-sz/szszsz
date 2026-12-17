// Run after the English titles and before the spatial canvas creates its nodes.
const cabinLibrary = (() => {
  const query = new URLSearchParams(location.search);
  if (query.get('from') !== 'keep' && query.get('library') !== 'drawer') return null;
  const storageKey = 'photocabin-room-play-v1';
  function read() {
    try { return localStorage.getItem(storageKey); } catch { return null; }
  }
  const initial = read();
  let room;
  try { room = JSON.parse(initial); } catch {}
  const entries = room?.version === 2 && Array.isArray(room.items)
    ? Room.kept(room).filter(item => Room.sample(item.sampleId) && /^photo-\d+$/.test(item.id)) : [];

  // Reuse the existing photo descriptors, but reserve all cabin assets until actually kept.
  const originals = new Map(LIBRARY.map(p => [p.src, p]));
  const reserved = new Set(Room.samples.map(p => p.src));
  const archive = LIBRARY.filter(p => !reserved.has(p.src));
  const screens = {
    parcel: ['Parcel', '蓝色', 'Pickup code'],
    parking: ['Parking', '蓝色', 'Location'],
    receipt: ['Receipt', '米色', 'Lunch'],
    wifi: ['Wi-Fi', '紫色', 'Password'],
    ticket: ['Ticket', '橙色', 'Concert'],
    order: ['Takeaway', '米色', 'Order'],
    checklist: ['Checklist', '绿色', 'Photo shoot'],
    map: ['Map', '绿色', 'Route']
  };
  const aliases = {
    portrait:'smile smiling woman red', parcel:'package delivery 快递 取件码', coffee:'café latte espresso 咖啡',
    parking:'car park 停车', paris:'Paris Eiffel tower dusk 巴黎 埃菲尔 铁塔', notes:'book reader reading 笔记 读书',
    receipt:'bill expense 小票 收据', beach:'ocean sea seaside waves 海边 海岸 海滩', wifi:'wifi network 无线 密码',
    softportrait:'man blurry blur 模糊', workspace:'desk office studio computer 工作室 电脑', ticket:'show music gig peach pink 门票 演唱会',
    mountain:'mountains starry sky galaxy 星空 山峰', order:'food delivery 外卖 订单', meal:'food dinner 美食 聚餐',
    checklist:'list tasks 清单', forest:'trees woods trail 森林 树林', map:'directions 地图 路线', friend:'friend person 人像 朋友',
    pizza:'food slice 披萨', drink:'drinks bar cocktails blur 饮料 酒吧', field:'field grass hill 草地',
    celebrate:'confetti party 庆祝 彩纸', flowers:'flower blossom 花朵 鲜花'
  };
  const kept = entries.map(entry => {
    const sample = Room.sample(entry.sampleId);
    const original = originals.get(sample.src);
    const screen = screens[sample.id];
    const tags = original ? {...original.tags} : {
      color:['白色', screen[1], '浅色'], subject:['Screenshot',screen[0]],
      background:['白色背景','屏幕'], scene:['屏幕'], composition:['竖构图','色块'],
      element:['文字',screen[2]], style:['日常'], count:['无人']
    };
    const day = entry.keptDay ?? entry.day;
    return {
      effect:sample.effect, id:1000 + Number(entry.id.slice(6)), entryId:entry.id, day, title:sample.title,
      src:'../photocabin-room-play/' + sample.src, source:original?.source, tags,
      note:typeof entry.note === 'string' ? entry.note : '',
      journal:room.completed?.includes(day)
        ? '../photocabin-room-play/journal/?day=' + Number(day) + '&photo=' + encodeURIComponent(entry.id) : '',
      keywords:[sample.kind, original?.title, aliases[sample.id],screen?.join(' '),screen?'截图':''].join(' ')
    };
  });
  LIBRARY.splice(0, LIBRARY.length, ...archive, ...kept);

  // Keep personal words separate from public visual tags and similarity scores.
  const normalize = s => s.normalize('NFKC').toLowerCase().trim();
  const words = s => normalize(s).match(/[\p{L}\p{N}]+/gu) || [];
  const index = LIBRARY.map(p => ({
    id:p.id, note:normalize(p.note || ''),
    words:new Set(words([p.title,p.keywords,...Object.values(p.tags).flat().map(english)].join(' ')))
  }));
  const stop = new Set(words('a an the of in on at to for from with my i and or like find photo photos picture pictures not no without exclude avoid must only please'));
  const visual = RecallEngine.parseMemory;
  RecallEngine.parseMemory = text => {
    const clues = visual(text);
    const used = new Set(clues.flatMap(f => [f.label,...f.values.map(english)].flatMap(words)));
    const mode = /\b(not|no|without|exclude|avoid)\b/i.test(text) ? 'exclude' : /\b(must|only)\b/i.test(text) ? 'must' : 'prefer';
    const terms = [...new Set(words(text))].filter(w => !stop.has(w));
    const phrase = normalize(text);
    const notes = index.filter(p => phrase && p.note.includes(phrase)).map(p => p.id);
    if (notes.length) return [{id:'note:'+phrase,label:'Journal note',matches:notes,mode:'prefer'}];
    for (const term of terms.slice(0,6)) {
      // A literal title (takeaway "order") can also be an abstract tag ("order").
      // Resolve ambiguous single-word tags against titles before generic descriptors.
      if (used.has(term)) {
        const tag = clues.find(f=>f.id.startsWith('tag:') && normalize(f.label)===term);
        if (tag) {
          const titles = LIBRARY.filter(p=>words(p.title).includes(term));
          if (titles.some(p=>!featureMatch(p,tag))) tag.matches=titles.map(p=>p.id);
        }
        continue;
      }
      const alias = {building:'architecture',buildings:'architecture'}[term];
      const matches = index.filter(p => p.words.has(alias || term) || p.note.includes(term) ||
        (/[\u3400-\u9fff]/.test(term) && [...p.words].some(w=>w.includes(term)))).map(p=>p.id);
      if (matches.length) clues.push({id:'word:'+term,label:term,mode,matches});
    }
    return clues;
  };
  // Refresh stale browser-history snapshots after an edit, undo or restart.
  window.addEventListener('pageshow', () => { if (read() !== initial) location.reload(); });
  window.addEventListener('storage', e => { if (e.key === storageKey && read() !== initial) location.reload(); });
  document.body.classList.add('from-keep-drawer');
  return {kept, archiveCount:archive.length};
})();
