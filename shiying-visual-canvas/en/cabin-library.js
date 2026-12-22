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
  // Only the integrated Keep Drawer uses this selection. Do not change the
  // standalone Canvas demo or the historical sources of previously saved photos.
  const lifePhotos = [
  {"id":1,"title":"On the temple steps","src":"assets/life/moment-01.webp","tags":{"color":["Gray","Black","Red"],"subject":["People","Group","Temple"],"background":["Outdoors","Stone steps","Roof"],"composition":["Portrait orientation","Centered","Wide shot","Leading lines"]},"keywords":"family group stairs architecture traditional"},
  {"id":2,"title":"A cycling stop above the sea","src":"assets/life/moment-02.webp","tags":{"color":["Blue","Green","Gray"],"subject":["Person","Cyclist","Helmet"],"background":["Outdoors","Sea","Coast","Trees"],"composition":["Landscape orientation","Wide shot","Rule of thirds","Horizon"]},"keywords":"ocean bike seaside cycling cliff"},
  {"id":5,"title":"Five green hoods","src":"assets/life/moment-03.webp","clothes":["深色衣服"],"tags":{"color":["Green","Black","White"],"subject":["People","Group","Graduation","Gowns"],"background":["Indoors","White wall","Light background"],"composition":["Landscape orientation","Repetition","Medium shot","Side view"]},"keywords":"graduates classmates friends ceremony robes hood"},
  {"id":6,"title":"Two cows resting in the grass","src":"assets/life/moment-04.webp","tags":{"color":["Brown","White","Green"],"subject":["Animals","Cows"],"background":["Outdoors","Grass","Meadow"],"composition":["Landscape orientation","Side view","Medium shot","Diagonal"]},"keywords":"cow cattle pasture field"},
  {"id":9,"title":"Three friends by the lake","src":"assets/life/moment-05.webp","tags":{"color":["Green","Blue","White"],"subject":["People","Friends","Group"],"background":["Outdoors","Lake","Grass","Mountains"],"composition":["Landscape orientation","Centered","Full body","Horizon"]},"keywords":"group photo hats meadow heart"},
  {"id":10,"title":"Facing the lake together","src":"assets/life/moment-06.webp","tags":{"color":["Blue","Green","White"],"subject":["People","Friends","Group"],"background":["Outdoors","Lake","Grass","Mountains"],"composition":["Landscape orientation","Back view","Full body","Centered","Horizon"]},"keywords":"group photo meadow jeans hats"},
  {"id":12,"title":"A water break in the woods","src":"assets/life/moment-07.webp","clothes":["深色衣服"],"tags":{"color":["Green","Black","Blue"],"subject":["Person","Water bottle","Glasses"],"background":["Outdoors","Forest","Trees"],"composition":["Landscape orientation","Side view","Close shot","Person on the right"]},"keywords":"hike woman drinking hiking woods portrait"},
  {"id":13,"title":"A white alpaca by the water","src":"assets/life/moment-08.webp","tags":{"color":["White","Blue","Green"],"subject":["Animals","Alpaca"],"background":["Outdoors","Lake","Grass"],"composition":["Landscape orientation","Centered","Medium shot","Front view"]},"keywords":"water animal fluffy"},
  {"id":14,"title":"Waterfalls in the valley","src":"assets/life/moment-09.webp","tags":{"color":["Green","White","Gray"],"subject":["Waterfall","Mountains","Trees"],"background":["Outdoors","Forest","Cliffs"],"composition":["Landscape orientation","Wide shot","Layers","Framing"]},"keywords":"waterfalls valley landscape forest"},
  {"id":15,"title":"Elephants at the fence","src":"assets/life/moment-10.webp","tags":{"color":["Gray","Green","Blue"],"subject":["Animals","Elephants"],"background":["Outdoors","Grass","Fence","Sky"],"composition":["Portrait orientation","Front view","Medium shot","Centered"]},"keywords":"elephant trunk grass"},
  {"id":16,"title":"Graduation in the hall","src":"assets/life/moment-11.webp","clothes":["深色衣服"],"tags":{"color":["Black","Green","Orange"],"subject":["People","Friends","Graduation","Gowns"],"background":["Indoors","Sports hall","Wooden floor"],"composition":["Portrait orientation","Full body","Centered","Group portrait"]},"keywords":"classmates graduates ceremony robes"},
  {"id":17,"title":"A print between two sculptures","src":"assets/life/moment-12.webp","tags":{"color":["Black","White","Beige"],"subject":["People","Photo print","Sculpture"],"background":["Indoors","Light background","Wall"],"composition":["Portrait orientation","Framing","Symmetry","Centered"]},"keywords":"statue mirror portrait friends monochrome polaroid"},
  {"id":30,"title":"A trick of scale","src":"assets/life/moment-13.webp","tags":{"color":["Beige","Black","White"],"subject":["People","Friends","Illusion"],"background":["Indoors","Room","Checkered floor","Light background"],"composition":["Landscape orientation","Wide shot","Full body","Symmetry","Perspective"]},"keywords":"two checkerboard museum optical illusion"},
  {"id":19,"title":"Three friends in one selfie","src":"assets/life/moment-14.webp","tags":{"color":["Black","Blue","Beige"],"subject":["People","Friends","Selfie","Glasses"],"background":["Indoors","Dark background"],"composition":["Portrait orientation","Close-up","Group portrait","Full frame"]},"keywords":"group selfie friends coats"},
  {"id":18,"title":"Hot pot night","src":"assets/life/moment-15.webp","tags":{"color":["Red","Silver","Yellow"],"subject":["Food","Hot pot","Tableware"],"background":["Indoors","Restaurant","Table"],"composition":["Portrait orientation","High angle","Full frame"]},"keywords":"hotpot dinner meal cooking broth"},
  {"id":31,"title":"Notes from a design talk","src":"assets/life/moment-16.webp","tags":{"color":["Black","Red","White"],"subject":["People","Presentation","Screen"],"background":["Indoors","Lecture hall","Stage"],"composition":["Landscape orientation","Wide shot","Diagonal","Leading lines"]},"keywords":"notes lecture red seats class design slides classroom"},
  {"id":20,"title":"A selfie in front of a poster","src":"assets/life/moment-17.webp","tags":{"color":["Red","Black","White"],"subject":["People","Friends","Selfie","Glasses"],"background":["Indoors","Poster","Red wall"],"composition":["Portrait orientation","Close-up","Low angle","Diagonal"]},"keywords":"two friends glasses poster"},
  {"id":22,"title":"Trying on hats","src":"assets/life/moment-18.webp","tags":{"color":["Beige","Black","Gray"],"subject":["People","Friends","Hats","Mirror"],"background":["Indoors","Curtain","Light background"],"composition":["Portrait orientation","Mirror selfie","Group portrait","Centered"]},"keywords":"hat wig reflection friends"},
  {"id":23,"title":"Cream roll and a spoon","src":"assets/life/moment-19.webp","tags":{"color":["White","Beige","Brown"],"subject":["Food","Cake","Spoon"],"background":["Indoors","Plate","Table"],"composition":["Portrait orientation","Close-up","Centered","High angle"]},"keywords":"dessert cream roll pastry cafe"},
  {"id":4,"title":"Flowers above the shop door","src":"assets/life/moment-20.webp","tags":{"color":["White","Blue","Yellow"],"subject":["Architecture","Shop","Flowers"],"background":["Outdoors","City","Sky","Street"],"composition":["Portrait orientation","Low angle","Leading lines","Diagonal"]},"keywords":"building facade white building storefront flower poster"},
  {"id":25,"title":"A mirror selfie in the shop","src":"assets/life/moment-21.webp","tags":{"color":["Blue","Black","Beige"],"subject":["People","Friends","Mirror"],"background":["Indoors","Shop","Ceiling"],"composition":["Portrait orientation","Mirror selfie","Medium shot","Centered"]},"keywords":"cap reflection two outfits"},
  {"id":26,"title":"A shiny black hood","src":"assets/life/moment-22.webp","clothes":["黑色衣服"],"tags":{"color":["Black","Beige","Brown"],"subject":["Person","Glasses","Jacket"],"background":["Indoors","Shop","Light background"],"composition":["Portrait orientation","High angle","Close-up","Centered"]},"keywords":"hood black coat glasses portrait"},
  {"id":27,"title":"One step across the square","src":"assets/life/moment-23.webp","tags":{"color":["Blue","Gray","Black"],"subject":["Person","Shoe","Walking"],"background":["Outdoors","City","Sky","Square"],"composition":["Portrait orientation","Low angle","Back view","Leading lines"]},"keywords":"sneaker pavement steps street"},
  {"id":35,"title":"Four classmates in gowns","src":"assets/life/moment-24.webp","clothes":["深色衣服"],"tags":{"color":["Black","Green","Brown"],"subject":["People","Graduation","Gowns","Friends"],"background":["Indoors","Sports hall","Wooden floor"],"composition":["Landscape orientation","Group portrait","Centered","Repetition"]},"keywords":"four classmates school graduates ceremony"},
  {"id":24,"title":"A graduation selfie","src":"assets/life/moment-25.webp","clothes":["绿色衣服"],"tags":{"color":["Green","Black","Yellow"],"subject":["Person","Graduation","Gown","Glasses"],"background":["Indoors","Window","Seats"],"composition":["Portrait orientation","Selfie","Close-up","Centered"]},"keywords":"graduate robe glasses green sash portrait tassel school"},
  {"id":38,"title":"Lunch with a purple flower","src":"assets/life/moment-26.webp","tags":{"color":["Orange","White","Purple"],"subject":["Food","Plate","Drink","Flower"],"background":["Indoors","Restaurant","Table"],"composition":["Portrait orientation","High angle","Diagonal","Close shot"]},"keywords":"meal lunch dinner food table"},
  {"id":40,"title":"Arms wide in the meadow","src":"assets/life/moment-27.webp","tags":{"color":["Green","Brown","White"],"subject":["Person","Raised arms"],"background":["Outdoors","Grass","Mountains"],"composition":["Landscape orientation","Medium shot","Person on the right","Horizon"]},"keywords":"smile field meadow portrait arms open"},
  {"id":0,"title":"Pink light on a distant peak","src":"assets/life/moment-28.webp","tags":{"color":["Blue","Pink","Black"],"subject":["Mountains","Clouds","Snow"],"background":["Outdoors","Sky","Dark background"],"composition":["Landscape orientation","Wide shot","Layers","Horizon"]},"keywords":"mountain sunset snow peaks landscape dusk"},
  {"id":43,"title":"A selfie in the crowd","src":"assets/life/moment-29.webp","tags":{"color":["Brown","Black","Red"],"subject":["People","Selfie","Friends"],"background":["Outdoors","Crowd","Architecture"],"composition":["Landscape orientation","Close-up","Group portrait","Full frame"]},"keywords":"friends group selfie travel"},
  {"id":44,"title":"Looking down at an empty table","src":"assets/life/moment-30.webp","tags":{"color":["Brown","Gray","Green"],"subject":["Table","Chairs"],"background":["Outdoors","Courtyard","Wooden wall"],"composition":["Portrait orientation","High angle","Centered","Diagonal"]},"keywords":"patio furniture courtyard chairs"},
  {"id":53,"title":"The pond through the trees","src":"assets/life/moment-31.webp","tags":{"color":["Green","Brown","Gray"],"subject":["Trees","Pond","Water"],"background":["Outdoors","Park","Lake"],"composition":["Portrait orientation","Framing","Layers","Wide shot"]},"keywords":"pond tree shade lake path"},
  {"id":56,"title":"A hamster in its bedding","src":"assets/life/moment-32.webp","tags":{"color":["Brown","White","Beige"],"subject":["Animals","Hamster"],"background":["Indoors","Bedding"],"composition":["Portrait orientation","Close-up","Centered","Front view"]},"keywords":"pet fluffy hamster nose"},
  {"id":58,"title":"Umbrellas in a quiet courtyard","src":"assets/life/moment-33.webp","tags":{"color":["Brown","Green","Gray"],"subject":["Architecture","Umbrellas","Roof"],"background":["Outdoors","Courtyard","Trees"],"composition":["Portrait orientation","Framing","Low angle","Layers"]},"keywords":"shade building brick cafe umbrella"},
  {"id":60,"title":"A small boat at sea","src":"assets/life/moment-34.webp","tags":{"color":["Blue","White","Gray"],"subject":["Boat","Sea","Island"],"background":["Outdoors","Sky","Coast"],"composition":["Portrait orientation","Wide shot","Negative space","Horizon"]},"keywords":"ocean ship sea islands blue"},
  {"id":63,"title":"Party hats and a hand heart","src":"assets/life/moment-35.webp","tags":{"color":["Orange","White","Black"],"subject":["People","Friends","Birthday","Party hats"],"background":["Indoors","Balloons","Wooden wall"],"composition":["Landscape orientation","Group portrait","Medium shot","Centered"]},"keywords":"birthday celebration party heart friends"},
  {"id":92,"title":"A birthday selfie","src":"assets/life/moment-36.webp","tags":{"color":["Orange","Red","White"],"subject":["People","Friends","Birthday","Selfie"],"background":["Indoors","Balloons","Wall"],"composition":["Landscape orientation","Group portrait","Close-up","Full frame"]},"keywords":"party celebration birthday group balloons"},
  {"id":64,"title":"Under a tree by the red wall","src":"assets/life/moment-37.webp","clothes":["白色衣服"],"tags":{"color":["Red","Green","White"],"subject":["Person","Tree","Architecture"],"background":["Outdoors","Red wall","Building"],"composition":["Portrait orientation","Full body","Wide shot","Centered"]},"keywords":"red building tree wall portrait"},
  {"id":65,"title":"A red building beside the lawn","src":"assets/life/moment-38.webp","tags":{"color":["Red","Green","Blue"],"subject":["Architecture","Building","Lawn"],"background":["Outdoors","Sky","Grass","Red wall"],"composition":["Portrait orientation","Low angle","Diagonal","Leading lines"]},"keywords":"red building brick campus facade architecture"},
  {"id":66,"title":"Orange blossoms among the leaves","src":"assets/life/moment-39.webp","tags":{"color":["Orange","Green","Brown"],"subject":["Flowers","Branches","Tree"],"background":["Outdoors","Trees","Sky"],"composition":["Portrait orientation","Close shot","Full frame","Layers"]},"keywords":"orange flower blossoms leaves"},
  {"id":67,"title":"Trees beside a campus building","src":"assets/life/moment-40.webp","tags":{"color":["Green","Blue","Gray"],"subject":["Architecture","Tree","Building"],"background":["Outdoors","Sky","Campus"],"composition":["Portrait orientation","Low angle","Framing","Diagonal"]},"keywords":"building campus leaves trees"},
  {"id":68,"title":"A Christmas tree by the stairs","src":"assets/life/moment-41.webp","tags":{"color":["Green","Red","Brown"],"subject":["Christmas tree","Ornaments"],"background":["Indoors","Stairs","Wood"],"composition":["Portrait orientation","Centered","Medium shot","Layers"]},"keywords":"christmas decorations lights store"},
  {"id":3,"title":"Waves below the cliffs","src":"assets/life/moment-42.webp","tags":{"color":["Blue","White","Brown"],"subject":["Sea","Waves","Cliffs"],"background":["Outdoors","Coast","Sky"],"composition":["Portrait orientation","Wide shot","Horizon","Framing"]},"keywords":"beach ocean rocky coast sea seaside"},
  {"id":69,"title":"Behind a pink bouquet","src":"assets/life/moment-43.webp","tags":{"color":["Pink","Brown","White"],"subject":["Person","Flowers","Bouquet"],"background":["Indoors","Shop","Table"],"composition":["Portrait orientation","Medium shot","Layers","Centered"]},"keywords":"pink flowers bouquet portrait"},
  {"id":34,"title":"Rice and reeds in the sun","src":"assets/life/moment-44.webp","tags":{"color":["Yellow","Green","White"],"subject":["Rice","Field","Grass"],"background":["Outdoors","Farmland","Trees"],"composition":["Landscape orientation","Wide shot","Diagonal","Layers"]},"keywords":"grain harvest field crops rice reeds"},
  {"id":70,"title":"Nuggets and a cold drink","src":"assets/life/moment-45.webp","tags":{"color":["Brown","White","Yellow"],"subject":["Food","Drink","Nuggets","Hands"],"background":["Indoors","Table","Restaurant"],"composition":["Square","Close shot","High angle","Full frame"]},"keywords":"snack fast food nuggets cup takeaway"},
  {"id":71,"title":"Looking up at the cathedral","src":"assets/life/moment-46.webp","tags":{"color":["Blue","Gray","Black"],"subject":["People","Friends","Architecture","Cathedral"],"background":["Outdoors","Sky","City"],"composition":["Landscape orientation","Low angle","Group portrait","Symmetry"]},"keywords":"church building cathedral pointing friends"},
  {"id":72,"title":"Autumn above the street","src":"assets/life/moment-47.webp","tags":{"color":["Orange","Green","Blue"],"subject":["Leaves","Architecture","Tree"],"background":["Outdoors","Sky","City"],"composition":["Portrait orientation","Low angle","Framing","Layers"]},"keywords":"building autumn fall branches sky"},
  {"id":76,"title":"A leaf held against the trees","src":"assets/life/moment-48.webp","tags":{"color":["Brown","Orange","Green"],"subject":["Leaf","Hand"],"background":["Outdoors","Trees","Park"],"composition":["Portrait orientation","Close-up","Centered","Layers"]},"keywords":"maple autumn fall leaves hand"},
  {"id":78,"title":"Sunlight on the tower","src":"assets/life/moment-49.webp","tags":{"color":["Yellow","Blue","Brown"],"subject":["Architecture","Tower","Building"],"background":["Outdoors","City","Street","Sky"],"composition":["Landscape orientation","Low angle","Framing","Wide shot"]},"keywords":"sunset apartment building street city tower"},
  {"id":79,"title":"A castle under the clouds","src":"assets/life/moment-50.webp","tags":{"color":["Pink","Blue","White"],"subject":["Castle","Architecture","Towers"],"background":["Outdoors","Clouds","Sky","Crowd"],"composition":["Portrait orientation","Centered","Symmetry","Wide shot"]},"keywords":"castle theme park pink building"},
  {"id":80,"title":"A dog on a shoulder","src":"assets/life/moment-51.webp","tags":{"color":["Black","Brown","Gray"],"subject":["Animals","Dog","Person"],"background":["Indoors","Light wall"],"composition":["Portrait orientation","Close-up","Side view","Full frame"]},"keywords":"pet puppy dog cuddle"},
  {"id":95,"title":"Drinks around a table","src":"assets/life/moment-52.webp","tags":{"color":["Yellow","Brown","White"],"subject":["Drinks","Glasses","Ice"],"background":["Indoors","Table","Dark background"],"composition":["Portrait orientation","High angle","Close shot","Diagonal"]},"keywords":"cocktail bar drinks glasses ice"},
  {"id":96,"title":"A green parrot up close","src":"assets/life/moment-53.webp","clothes":["红色衣服"],"tags":{"color":["Green","Red","Black"],"subject":["Person","Parrot","Bird","Animals"],"background":["Indoors","Ceiling","Light background"],"composition":["Portrait orientation","Low angle","Close-up","Centered"]},"keywords":"green parrot pet bird red sweater"},
  {"id":97,"title":"Two parrots and a red sweater","src":"assets/life/moment-54.webp","clothes":["红色衣服"],"tags":{"color":["Red","Yellow","Green"],"subject":["Person","Parrot","Bird","Animals"],"background":["Indoors","Room","Wall"],"composition":["Portrait orientation","Medium shot","Centered","Layers"]},"keywords":"yellow parrot birds red sweater pet"},
  {"id":99,"title":"Parrots on raised hands","src":"assets/life/moment-55.webp","clothes":["红色衣服"],"tags":{"color":["Red","Yellow","Green"],"subject":["Person","Parrot","Bird","Animals","Raised arms"],"background":["Indoors","Ceiling","Light background"],"composition":["Portrait orientation","Low angle","Symmetry","Medium shot"]},"keywords":"two parrots pet bird hands red sweater"},
  {"id":100,"title":"An orange parrot on a hand","src":"assets/life/moment-56.webp","tags":{"color":["Orange","Yellow","Green"],"subject":["Parrot","Bird","Animals","Hand","Person"],"background":["Indoors","Room"],"composition":["Portrait orientation","Close-up","Centered","Full frame"]},"keywords":"orange parrot pet bird glasses hand"},
  {"id":21,"title":"A cycling selfie for two","src":"assets/life/moment-57.webp","tags":{"color":["White","Blue","Gray"],"subject":["People","Friends","Helmets","Cycling"],"background":["Outdoors","Sky","Coast"],"composition":["Portrait orientation","Selfie","Close-up","Group portrait"]},"keywords":"friends bike helmet cycling ride"},
  {"id":105,"title":"One pink lotus","src":"assets/life/moment-58.webp","tags":{"color":["Pink","Green","Gray"],"subject":["Lotus","Flower","Leaves"],"background":["Outdoors","Pond","Dark background"],"composition":["Landscape orientation","Close shot","Centered","Framing"]},"keywords":"pink flower flowers lotus pond"},
  {"id":11,"title":"Looking into the forest","src":"assets/life/moment-59.webp","tags":{"color":["Green","Brown","White"],"subject":["Forest","Trees","Leaves"],"background":["Outdoors","Nature","Sky"],"composition":["Landscape orientation","Low angle","Wide shot","Repetition"]},"keywords":"forest woods woodland trees canopy"},
  {"id":101,"title":"Around the dinner table","src":"assets/life/moment-60.webp","tags":{"color":["Pink","Black","White"],"subject":["People","Friends","Drinks"],"background":["Indoors","Room","Table"],"composition":["Landscape orientation","Group portrait","Wide shot","Diagonal"]},"keywords":"dinner meal party friends"},
  {"id":103,"title":"A lift after graduation","src":"assets/life/moment-61.webp","clothes":["深色衣服"],"tags":{"color":["Black","Green","Orange"],"subject":["People","Friends","Graduation","Gowns"],"background":["Indoors","Sports hall","Wooden floor"],"composition":["Portrait orientation","Full body","Diagonal","Centered"]},"keywords":"graduation ceremony friends classmates robes"},
  {"id":104,"title":"Group selfie at the party","src":"assets/life/moment-62.webp","tags":{"color":["Brown","Black","Red"],"subject":["People","Friends","Selfie"],"background":["Indoors","Room","Wall"],"composition":["Landscape orientation","Group portrait","Full frame","Wide angle"]},"keywords":"party friends group selfie"},
  {"id":107,"title":"A temple beneath the trees","src":"assets/life/moment-63.webp","tags":{"color":["Green","Red","Brown"],"subject":["Architecture","Temple","Trees","People"],"background":["Outdoors","Courtyard","Roof"],"composition":["Landscape orientation","Wide shot","Framing","Layers"]},"keywords":"temple building traditional garden"}
];
  const vocabulary = new Map(Object.entries(TAG_EN).map(([cn,en])=>[en,cn]));
  const sharedTerms = {Animals:'动物',Mountains:'山',Building:'建筑',Trees:'树木',Flower:'花',Flowers:'花', Wall:'墙面', 'Wooden wall':'木墙'};
  const byId = new Map();
  for(const row of lifePhotos) {
    const t=row.tags, toTags=values=>U(values.map(v=>sharedTerms[v]||vocabulary.get(v)||v));
    const single=t.subject.includes('Person'),group=t.subject.includes('People');
    const scene=[t.background[0]];
    if(t.background.some(v=>['Mountains','Lake','Coast','Forest','Grass','Pond','Park','Farmland'].includes(v))) scene.push('Nature');
    if(t.background.includes('City')) scene.push('City');
    const clothes=row.clothes||[];
    const photo={...row,src:'../photocabin-room-play/'+row.src,source:null,
      keywords:[row.keywords,...Object.values(t).flat()].join(' '),
      tags:{color:toTags(t.color),subject:toTags([...t.subject,...(single||group?['Person','People']:[])]),
        scene:toTags(scene),background:toTags([...t.background,...(t.background.some(v=>/wall$/i.test(v))?['Wall']:[])]),
        composition:toTags(t.composition),count:toTags([single?'One person':group?'Several people':'No people']),
        style:toTags(group||single?['Portrait']:scene.includes('Nature')?['Landscape']:[]),
        action:toTags(t.subject.includes('Cycling')?['Sport','Cycling']:[]),
        light:[],texture:[],layout:[],clothes,angle:[],element:[],mood:[],shot:[]}};
    byId.set(row.id,photo);
    originals.set(row.src,photo);
  }
  const reserved=new Set(Room.samples.map(p=>(Room.samples.legacy[p.replaces]||p).src));
  const archive=LIBRARY.filter(p=>!reserved.has(p.src)).map(p=>byId.get(p.id)||p);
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
      keywords:[sample.kind, original?.title, original?.keywords, aliases[sample.id],screen?.join(' '),screen?'截图':''].join(' ')
    };
  });
  LIBRARY.splice(0, LIBRARY.length, ...archive, ...kept);

  // Keep personal words separate from public visual tags and similarity scores.
  const normalize = s => s.normalize('NFKC').toLowerCase().trim();
  const words = s => normalize(s).match(/[\p{L}\p{N}]+/gu) || [];
  const index = LIBRARY.map(p => ({
    id:p.id, description:normalize([p.title,p.keywords].join(' ')), note:normalize(p.note || ''),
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
      const alias = ({buildings:'architecture',building:'architecture',mountains:'mountain',birds:'bird',parrots:'parrot',flowers:'flower',helmets:'helmet',classmate:'classmates',graduates:'graduation',friends:'friend',trees:'tree',grey:'gray'})[term];
      const matches = index.filter(p => (p.words.has(term) || alias && p.words.has(alias)) || p.note.includes(term) ||
        (/[\u3400-\u9fff]/.test(term) && [...p.words].some(w=>w.includes(term)))).map(p=>p.id);
      if (matches.length) clues.push({id:'word:'+term,label:term,mode,matches});
    }
    // Prefer a whole phrase over an incidental match across unrelated details.
    if (mode==='prefer' && terms.length>1) {
      const matches=index.filter(p=>p.description.includes(phrase)).map(p=>p.id);
      if (matches.length) clues.push({id:'phrase:'+phrase,label:phrase,mode,matches});
    }
    return clues;
  };
  // Refresh stale browser-history snapshots after an edit, undo or restart.
  window.addEventListener('pageshow', () => { if (read() !== initial) location.reload(); });
  window.addEventListener('storage', e => { if (e.key === storageKey && read() !== initial) location.reload(); });
  document.body.classList.add('from-keep-drawer');
  return {kept, archiveCount:archive.length};
})();
