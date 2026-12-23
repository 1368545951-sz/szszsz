/* Visual retrieval prototype. Curated tags only; no special target-id scoring. */
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
ASPECTS.all={label:'整体',keys:U(Object.values(ASPECTS).flatMap(a=>a.keys)),weight:8};
const aspectNames={all:'整体',color:'颜色',background:'背景',subject:'主体',layout:'构图'};
const viewport=$('viewport'),world=$('world');
let state={clues:[],refs:[],dismissed:[]},history=[],saved=[],selected=null,layout='space',highlightCount=12,lasso=false,photoClickSuppressed=false,photoDrag=null,canvasDrag=null,toastTimer,refSerial=0;
let camera={x:0,y:0,z:.6},initialised=false,topIds=[],ranking=[],resultInfo=null,lastCamera=null,raf=0,mapBounds={x:0,y:0,w:2800,h:1800};
const base=new Map(),positions=new Map(),nodes=new Map(),sizes=new Map(),miniPoints=new Map(),phase={};
const featureSource=LIBRARY.map(p=>Object.values(p.tags).flat()).flat();
const hasSignal=()=>state.clues.length>0||state.refs.length>0;
const rand=(n)=>{const v=Math.sin(n*91.37+7.13)*43758.5453;return v-Math.floor(v)};
function notify(text){$('toast').textContent=text;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2900)}
function snapshot(){return JSON.parse(JSON.stringify(state))}
function commit(label,fn,{reframe=true}={}){history.push({state:snapshot(),label});fn();render({reframe});}
function tags(p,key){return p.tags[key]||[]}
function field(p){const subject=tags(p,'subject'),style=tags(p,'style'),scene=tags(p,'scene');if(subject.includes('攀岩')||tags(p,'action').some(v=>['运动','攀爬'].includes(v))||style.includes('运动'))return 5;if(style.includes('肖像')||tags(p,'layout').includes('肖像近景'))return 1;if(style.some(v=>['抽象','实验'].includes(v)))return 3;if(style.includes('风光')||scene.some(v=>['自然','森林','山地','湖边','海边'].includes(v)))return 0;if(subject.some(v=>['建筑','城市'].includes(v))||scene.some(v=>['城市','街头'].includes(v)))return 4;return 2}
const fields=[{cx:580,cy:450,name:'光 / 风景'},{cx:1390,cy:370,name:'人物 / 姿态'},{cx:2180,cy:460,name:'物 / 日常'},{cx:570,cy:1280,name:'色彩 / 形态'},{cx:1390,cy:1260,name:'空间 / 结构'},{cx:2200,cy:1280,name:'动作 / 现场'}];
function prepare(){
const drawer = document.body.classList.contains('from-keep-drawer');
// Avoid racing the saved photos and navigation against a whole archive of full-size JPEGs.
const nearby = drawer && typeof IntersectionObserver!=='undefined'
  ? new IntersectionObserver(entries=>{
      for(const entry of entries) {
        if(!entry.isIntersecting) continue;
        const img=entry.target;
        nearby.unobserve(img);
        img.src=img.dataset.src;
      }
    },{root:viewport,rootMargin:'48px'}) : null;
const groups=fields.map(()=>[]);LIBRARY.forEach(p=>groups[field(p)].push(p));groups.forEach((group,g)=>{const cols=Math.max(3,Math.ceil(Math.sqrt(group.length*1.25))),rows=Math.ceil(group.length/cols),f=fields[g];group.forEach((p,i)=>{const col=i%cols,row=Math.floor(i/cols),w=115+rand(p.id+8)*36;const x=f.cx+(col-(cols-1)/2)*161+(rand(p.id+21)-.5)*30,y=f.cy+(row-(rows-1)/2)*183+(rand(p.id+3)-.5)*20;base.set(p.id,{x,y,r:(rand(p.id+61)-.5)*4});sizes.set(p.id,{w,h:145});positions.set(p.id,{x,y,w,r:base.get(p.id).r});});});
LIBRARY.forEach((p,index)=>{const el=document.createElement('button');el.className='photo';el.dataset.id=p.id;el.setAttribute('aria-label','查看照片：'+p.title);el.title=p.title;const defer=nearby && !p.entryId;
el.innerHTML=`<img ${defer?'data-src':'src'}="${p.src}" alt="${esc(p.title)}" draggable="false"><span class="photo-number">${String(index+1).padStart(3,'0')}</span>`;el.style.width=sizes.get(p.id).w+'px';const im=el.querySelector('img');
if(defer) {
  im.style.aspectRatio='1';
  im.fetchPriority='low';
  nearby.observe(im);
}
im.onload=()=>{im.style.removeProperty('aspect-ratio');sizes.get(p.id).h=Math.min(sizes.get(p.id).w*im.naturalHeight/im.naturalWidth,240);};im.onerror=()=>{el.classList.add('image-error');el.setAttribute('aria-label','照片加载失败：'+p.title)};el.onpointerdown=ev=>startPhotoDrag(ev,p.id,'all',el);el.onclick=ev=>{if(ev.detail===0||!photoClickSuppressed)selectPhoto(p.id)};el.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();selectPhoto(p.id)}};nodes.set(p.id,el);$('photos').append(el);const dot=document.createElementNS('http://www.w3.org/2000/svg','circle');dot.setAttribute('r','11');$('miniSvg').append(dot);miniPoints.set(p.id,dot);});
const rect=document.createElementNS('http://www.w3.org/2000/svg','rect');rect.id='miniView';$('miniSvg').append(rect);fields.forEach((f,i)=>{const el=document.createElement('span');el.textContent=f.name;el.style.cssText=`position:absolute;left:${f.cx-300}px;top:${f.cy-340}px;font:10px 'Courier New',monospace;letter-spacing:2px;color:var(--muted);opacity:.65;pointer-events:none`;phase[i]=el;$('fieldLabels').append(el)});$('totalCount').textContent=LIBRARY.length;}
function rank(){const result=RecallEngine.rankLibrary({...state,refs:[]});const scored=result.items.map(item=>{let score=item.score,reasons=[...item.reasons];state.refs.forEach(ref=>{const raw=referenceScore(item.p,ref),v=raw*(ref.strength??1);score+=ref.mode==='exclude'?-v*2.4:v*1.8;if(raw>2&&ref.mode!=='exclude')reasons.push('参考'+aspectNames[ref.aspect]);});return{...item,score,reasons:U(reasons)}}).sort((a,b)=>b.score-a.score||((a.p.id*53+17)%127)-((b.p.id*53+17)%127));result.items=scored;return result;}
// Never fill a drawer text search with unrelated photos. Keep the rest on the canvas.
function highlightCandidates(items) {
  const sources = new Set(state.refs.map(r=>r.id));
  const kept = state.clues.find(f=>f.id==='drawer-kept');
  const drawer = document.body.classList.contains('from-keep-drawer');
  const text = drawer && !state.refs.length ? state.clues.filter(f=>f.mode==='prefer') : [];
  const visual = kept ? state.refs.filter(r=>r.mode!=='exclude' && r.aspect!=='all') : [];
  // A shared headcount alone (e.g. no people) isn't a subject match.
  function sharesDetail(p,r) {
    if (r.aspect !== 'subject') return referenceScore(p,r)>0;
    const ref = P(r.id);
    return ['subject','action','clothes'].some(k=>tags(ref,k).some(t=>t!=='静态画面' && tags(p,k).includes(t)));
  }
  return items.filter(({p}) =>
    !sources.has(p.id) && (!kept || featureMatch(p,kept)) &&
    (!text.length || text.some(f=>featureMatch(p,f))) &&
    (!visual.length || visual.some(r=>sharesDetail(p,r)))
  ).slice(0,highlightCount).map(x=>x.p.id);
}
// Nearby groups sometimes share a position. Resolve collisions for the
// larger mobile prints without changing the grouping or the stored library.
const phoneMap=new Map();
function placePrints(){
  const taken=new Set();
  const rows=Math.max(8,Math.ceil(LIBRARY.length/14));
  for (const photo of LIBRARY) {
    const {x,y}=base.get(photo.id);
    let distance=Infinity, cell;
    for(let row=0;row<rows;row++)for(let col=0;col<14;col++){
      const slot=row*14+col;
      if(taken.has(slot))continue;
      // Bend each row and column independently. Seeded offsets keep the
      // same neighbours when returning from a search or changing the zoom.
      const cx=128+col*191+32*Math.sin(row*2.2+col*.52)+14*(rand(slot+52)-.5);
      const cy=57+row*221+54*Math.sin(col*2.08+row*.4)+24*(rand(slot+29)-.5);
      const d=(cx-x)**2+(cy-y)**2;
      if(d<distance){cell={slot,cx,cy};distance=d;}
    }
    if(!cell)break;
    taken.add(cell.slot);
    phoneMap.set(photo.id,{x:cell.cx+rand(photo.id+3)*7,y:cell.cy+rand(photo.id+61)*7,
      r:(rand(photo.id+61)-.5)*14,w:139+rand(photo.id+8)*12});
  }
}
function compactFinder(){
  return innerWidth<=700 && document.body.classList.contains('cabin-finder');
}
// On a phone, show a browsable part of the map first. The overview button
// still fits the full library, and zoom and pan remain in world coordinates.
function browsePhotos(){
  if (!compactFinder()) return overview();
  const {left,top,width,height}=finderArea();
  const z=Math.min(1.04,width/500);
  // Favour a dense patch with at least one kept photo in view.
  const cards=LIBRARY.map(p=>({...positions.get(p.id),kept:!!p.entryId}));
  let best=-Infinity;
  for (const card of cards){
    const x=card.x, y=card.y-7;
    let score=-Math.hypot(x-1390,y+height/(2*z)-900)/650;
    for(const other of cards){
      const dx=Math.abs(other.x-x),dy=other.y-y;
      if (dx+other.w/2>width/(2*z)+10 || dy<0 || dy+105>height/z)continue;
      score+=(dy<20?1.5:1)+(other.kept && dy+175<=height/z?4:0);
    }
    if (score>best){best=score;camera={z,x:left+width/2-x*z,y:top-y*z};}
  }
  updateCamera(false);
}
function finderArea(){
  const top=$('startGuide').getBoundingClientRect().bottom+10;
  const bottom=document.querySelector('.viewtools').getBoundingClientRect().top-(hasSignal()?60:12);
  return {left:9,top,width:viewport.clientWidth-18,height:Math.max(90,bottom-top)};
}
function finderColumns(n){
  if (n<2) return 1;
  if (n===2 || n===4) return 2;
  return 3;
}
function resultCard(index,n){
  const cols=finderColumns(n),col=index%cols,row=Math.floor(index/cols);
  if(n===1)return {x:1390,y:520,w:182,r:0};
  const offset=16*Math.sin(row*2.8+col*.42);
  return {x:1390+(col-(cols-1)/2)*213+offset,
    y:520+row*224+(row===0?1:row===3?-1:1)*(col%2===1?34:0)+9*rand(index+9),
    w:182,r:(rand(index+81)-.5)*11};
}
function render({reframe=false}={}){resultInfo=rank();ranking=resultInfo.items;const signal=hasSignal(),sourceIds=new Set(state.refs.map(r=>r.id));topIds=signal?highlightCandidates(ranking):[];document.body.classList.toggle('searching',signal);$('focusBtn').hidden=!signal;$('signalCount').textContent=state.clues.length+state.refs.length;$('scopeCount').textContent=highlightCount;$('undoBtn').disabled=!history.length;$('spaceBtn').classList.toggle('active',layout==='space');$('stripBtn').classList.toggle('active',layout==='strip');$('spaceBtn').setAttribute('aria-pressed',layout==='space');$('stripBtn').setAttribute('aria-pressed',layout==='strip');
const topSet=new Set(topIds),ordered=U([...ranking.map(x=>x.p.id),...LIBRARY.map(p=>p.id)]);LIBRARY.forEach(p=>{const b=base.get(p.id),sz=sizes.get(p.id);let pos={x:b.x,y:b.y,w:sz.w,r:b.r};if(layout==='strip'){const idx=ordered.indexOf(p.id);pos={x:790+Math.floor(idx/3)*247,y:540+(idx%3)*250,w:175,r:0}}else if(signal&&topSet.has(p.id)){const idx=topIds.indexOf(p.id),col=idx%4,row=Math.floor(idx/4);pos={x:900+col*267+(rand(p.id+112)-.5)*64,y:530+row*244+(rand(p.id+78)-.5)*48,w:idx===0?208:145+rand(p.id+42)*45,r:(rand(p.id+22)-.5)*3}}
if(!compactFinder() && layout==='space' && document.body.classList.contains('cabin-finder')){
  pos.x+=22*(rand(p.id+214)-.5);
  pos.y+=68*(rand(p.id+57)-.5);
  pos.r=(rand(p.id+61)-.5)*10;
}
if(compactFinder()){
  if(!phoneMap.size)placePrints();
  pos=phoneMap.get(p.id)||pos;
  if(layout==='strip'){
    const i=ordered.indexOf(p.id);
    pos={x:790+Math.floor(i/3)*214,y:540+(i%3)*224,w:182,r:0};
  }else if(signal&&topSet.has(p.id))pos=resultCard(topIds.indexOf(p.id),topIds.length);
}
positions.set(p.id,pos);const el=nodes.get(p.id);el.style.width=pos.w+'px';el.style.transform=`translate(${pos.x-pos.w/2}px,${pos.y}px) rotate(${pos.r}deg)`;el.classList.toggle('dim',signal&&!topSet.has(p.id)&&!sourceIds.has(p.id));el.classList.toggle('matched',signal&&topSet.has(p.id));el.classList.toggle('reference',sourceIds.has(p.id));el.classList.toggle('excluded',state.dismissed.includes(p.id));el.classList.toggle('selected',selected===p.id);const dot=miniPoints.get(p.id);dot.setAttribute('cx',pos.x);dot.setAttribute('cy',pos.y+80);dot.classList.toggle('mini-hit',topSet.has(p.id));});
const spaceHeight=compactFinder()?Math.max(1866,Math.ceil(LIBRARY.length/14)*221+98):1800;
mapBounds=layout==='strip'?{x:550,y:350,w:Math.max(...Array.from(positions.values()).map(p=>p.x))+220-550,h:1100}:{x:0,y:0,w:2800,h:spaceHeight};$('miniSvg').setAttribute('viewBox',`${mapBounds.x} ${mapBounds.y} ${mapBounds.w} ${mapBounds.h}`);$('miniSvg').setAttribute('preserveAspectRatio','none');
Object.values(phase).forEach(el=>el.style.opacity=signal||layout==='strip'?0:.65);$('status').textContent=resultInfo.relaxed?'条件有冲突 · 显示近似影像，可撤销或放宽条件':signal?`${LIBRARY.length} 张 · 突出 ${topIds.length} 张相关影像 · ${state.clues.length+state.refs.length} 条线索`:`全部 ${LIBRARY.length} 张 · 空间浏览`;$('scopeBtn').disabled=!signal;renderTrail();drawLinks();renderInspector();if(reframe){if(signal||layout==='strip')focusResults();else browsePhotos();}else updateCamera(false);}
function visibleBox(){return{x:-camera.x/camera.z,y:-camera.y/camera.z,w:viewport.clientWidth/camera.z,h:viewport.clientHeight/camera.z}}
function updateCamera(smooth=false){
  if(document.body.classList.contains('cabin-finder')){
    $('links').style.setProperty('--strand',Math.min(2.6,1.25/camera.z)+'px');
  }
  world.classList.toggle('smooth',smooth);world.style.transform=`translate(${camera.x}px,${camera.y}px) scale(${camera.z})`;$('zoomLevel').textContent=Math.round(camera.z*100)+'%';const b=visibleBox(),r=$('miniView');if(r){r.setAttribute('x',b.x);r.setAttribute('y',b.y);r.setAttribute('width',b.w);r.setAttribute('height',b.h)}if(smooth){clearTimeout(updateCamera.timeout);updateCamera.timeout=setTimeout(()=>world.classList.remove('smooth'),900)}}
function fitBox(box,padding=80,{smooth=true}={}){
if(compactFinder()){
  const a=finderArea();
  const z=Math.min(1.5,Math.max(.07,Math.min(a.width/box.w,a.height/box.h)));
  camera={z,x:a.left+(a.width-box.w*z)/2-box.x*z,y:a.top+(a.height-box.h*z)/2-box.y*z};
  updateCamera(smooth);return;
}
const vw=viewport.clientWidth,vh=viewport.clientHeight,drawer=document.body.classList.contains('from-keep-drawer'),
top=drawer?$('searchForm').getBoundingClientRect().bottom+8:130,
bottom=drawer?vh-document.querySelector('.viewtools').getBoundingClientRect().top+8:110,side=innerWidth<600?20:padding;const usableW=Math.max(250,vw-side*2),usableH=Math.max(drawer?100:200,vh-top-bottom),z=Math.min(1.5,Math.max(.14,Math.min(usableW/box.w,usableH/box.h)));camera={z,x:side+(usableW-box.w*z)/2-box.x*z,y:top+(usableH-box.h*z)/2-box.y*z};updateCamera(smooth);}
function overview(){if(layout==='strip'){const pos=Array.from(positions.values()).slice(0,12);fitBox({x:680,y:450,w:1070,h:850},70);return}if(compactFinder())fitBox(mapBounds,9);else fitBox({x:120,y:70,w:2520,h:1650},30);}
function focusResults(){const ids=hasSignal()?topIds.slice(0,12):ranking.slice(0,12).map(x=>x.p.id);if(!ids.length){overview();return}if(compactFinder()){
  const a=finderArea(), seq=layout==='strip';
  const cols=seq?3:finderColumns(ids.length);
  const rows=seq?3:Math.ceil(ids.length/cols);
  const z=Math.min(1.5,a.width/(cols*213),Math.max(rows>=3 ? .48 : 0,a.height/(rows*224)));
  const start=seq?{x:790,y:540}:{x:1390-(cols-1)*106.5,y:520};
  const blockW=cols*213*z,blockH=rows*224*z;
  camera={z,x:a.left+(a.width-blockW)/2+(106.5-start.x)*z,
    y:a.top+Math.max(0,(a.height-blockH)/2)+(12-start.y)*z};
  updateCamera(true);return;
}
const vals=ids.map(id=>positions.get(id)),minX=Math.min(...vals.map(v=>v.x-v.w/2)),maxX=Math.max(...vals.map(v=>v.x+v.w/2)),minY=Math.min(...vals.map(v=>v.y)),maxY=Math.max(...vals.map(v=>v.y+240));fitBox({x:minX-35,y:minY-15,w:maxX-minX+70,h:maxY-minY+25},60);}
function zoomAt(factor,x=viewport.clientWidth/2,y=viewport.clientHeight/2){
if (compactFinder() && arguments.length===1){const a=finderArea();y=a.top+a.height/2;}
const nz=Math.max(compactFinder() ? .07 : .14,Math.min(2.2,camera.z*factor)),wx=(x-camera.x)/camera.z,wy=(y-camera.y)/camera.z;camera.x=x-wx*nz;camera.y=y-wy*nz;camera.z=nz;updateCamera(false);}
function screenToWorld(x,y){const r=viewport.getBoundingClientRect();return{x:(x-r.left-camera.x)/camera.z,y:(y-r.top-camera.y)/camera.z}}
function selectPhoto(id){selected=id;nodes.forEach((el,k)=>el.classList.toggle('selected',k===id));renderInspector();drawLinks();}
function clearSelected(){selected=null;$('inspector').hidden=true;nodes.forEach(el=>el.classList.remove('selected'));drawLinks()}
function renderInspector(){if(selected===null){$('inspector').hidden=true;return}const p=P(selected);$('inspector').hidden=false;$('inspectPhoto').src=p.src;$('inspectPhoto').alt=p.title;$('photoId').textContent=String(LIBRARY.findIndex(x=>x.id===p.id)+1).padStart(3,'0')+' / '+LIBRARY.length;$('photoTitle').textContent=p.title;const item=ranking.find(x=>x.p.id===p.id),why=item?.reasons||[];$('photoReason').textContent=why.length?'接近：'+why.slice(-3).join(' · '):'可分别取用颜色、背景、主体或构图';$('saveBtn').textContent=saved.includes(p.id)?'已选入 ✓':'选入素材';$('handles').replaceChildren();Object.keys(ASPECTS).filter(a=>a!=='all').forEach(aspect=>{const b=document.createElement('button');b.className='handle';b.dataset.aspect=aspect;b.textContent=aspectNames[aspect];b.setAttribute('aria-label','添加'+aspectNames[aspect]+'参考');b.title='拖动或点按添加'+aspectNames[aspect]+'参考';b.onpointerdown=ev=>startPhotoDrag(ev,p.id,aspect,b);b.onclick=ev=>{if(ev.detail===0)addRef(p.id,aspect)};b.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();addRef(p.id,aspect)}};$('handles').append(b)});}
function addRef(id,aspect){if(state.refs.some(r=>r.id===id&&r.aspect===aspect&&r.mode!=='exclude')){notify('已保留这个参考');return}commit('添加'+aspectNames[aspect]+'参考',()=>state.refs.push({id,aspect,mode:'prefer',strength:1,key:++refSerial}));clearSelected();notify('已加入'+aspectNames[aspect]+'参考，其他线索保留');}
function addText(text){const raw=text.trim();if(!raw)return;let fs=RecallEngine.parseMemory(raw);if(!fs.length){const possible=U(featureSource).filter(t=>t.length>=2&&raw.includes(t)&&!['静态画面','未限定'].includes(t)).sort((a,b)=>b.length-a.length).slice(0,4);fs=possible.map(v=>({id:'tag:'+v,label:v,keys:U(LIBRARY.flatMap(p=>Object.keys(p.tags).filter(k=>p.tags[k].includes(v)))),values:[v],mode:/不是|不要|排除/.test(raw)?'exclude':'prefer'}))}if(!fs.length){notify('这条线索暂未识别。可以用照片的局部作为参考。');return}commit('补充文字线索',()=>fs.forEach(f=>{const idx=state.clues.findIndex(c=>c.id===f.id);if(idx>=0)state.clues[idx]=f;else state.clues.push(f)}));$('query').value='';clearSelected();}
function renderTrail(){$('trail').replaceChildren();if(!hasSignal()){$('trail').innerHTML='<div id="emptyTrail"><span class="empty-ring">＋</span><span>照片或局部参考</span></div>';return}state.refs.forEach(ref=>{const p=P(ref.id),el=document.createElement('div');el.className='ref-token'+(ref.mode==='exclude'?' negative':'');el.innerHTML=`<img src="${p.src}" alt="${esc(aspectNames[ref.aspect])}参考：${esc(p.title)}" tabindex="0" role="button"><button class="ref-mode" aria-label="切换${aspectNames[ref.aspect]}参考为${ref.mode==='exclude'?'接近':'远离'}">${ref.mode==='exclude'?'−':'＋'}</button><span class="ref-label">${ref.mode==='exclude'?'远离 · ':''}${aspectNames[ref.aspect]}</span><button class="ref-remove" aria-label="移除${aspectNames[ref.aspect]}参考">×</button><input type="range" min="0.25" max="2" step="0.25" value="${ref.strength}" aria-label="${aspectNames[ref.aspect]}参考强度" title="参考强度">`;const img=el.querySelector('img');img.onclick=()=>selectPhoto(ref.id);img.onkeydown=e=>{if(e.key==='Enter')selectPhoto(ref.id)};el.querySelector('.ref-mode').onclick=()=>commit('切换参考方向',()=>ref.mode=ref.mode==='exclude'?'prefer':'exclude');el.querySelector('.ref-remove').onclick=()=>commit('移除参考',()=>state.refs=state.refs.filter(r=>r.key!==ref.key));const range=el.querySelector('input');let start;range.onpointerdown=()=>{start=snapshot()};range.oninput=()=>{ref.strength=+range.value;recalculateEmphasis()};range.onchange=()=>{if(start)history.push({state:start,label:'调整参考强度'});render({reframe:false})};$('trail').append(el)});state.clues.forEach(clue=>{const el=document.createElement('div');el.className='text-token '+clue.mode;el.innerHTML=`<button class="mode" aria-label="切换条件：${esc(clue.label)}"><span class="clue-mode">${{prefer:'偏好',must:'必须',exclude:'排除'}[clue.mode]}</span><span class="clue-label">${esc(clue.label)}</span></button><button class="remove" aria-label="移除条件：${esc(clue.label)}">×</button>`;el.querySelector('.mode').onclick=()=>commit('调整条件',()=>{clue.mode=clue.mode==='prefer'?'must':clue.mode==='must'?'exclude':'prefer'});el.querySelector('.remove').onclick=()=>commit('移除条件',()=>state.clues=state.clues.filter(c=>c.id!==clue.id));$('trail').append(el)});}
function recalculateEmphasis(){const r=rank(),ids=new Set(highlightCandidates(r.items));nodes.forEach((el,id)=>{el.classList.toggle('dim',!ids.has(id)&&!state.refs.some(ref=>ref.id===id));el.classList.toggle('matched',ids.has(id))});}
// Connect nearby images in the same visual group. One short branch
// per new photo avoids a dense web of lines through unrelated groups.
function threadGroup(group){
  const points=group.map(p=>positions.get(p.id)).filter(Boolean);
  if(points.length<2)return;
  const tree=[points.shift()];
  const distances=points.map(()=>Infinity),parents=[];
  while(points.length){
    const tip=tree[tree.length-1];
    let next=0;
    points.forEach((point,i)=>{
      const d=Math.hypot(point.x-tip.x,point.y-tip.y);
      if(d<distances[i]){distances[i]=d;parents[i]=tip;}
      if(distances[i]<distances[next])next=i;
    });
    drawLink(parents[next],points[next],false);
    tree.push(points.splice(next,1)[0]);
    distances.splice(next,1);
    parents.splice(next,1);
  }
}
// Bridge nearby groups where two photos share a colour. Limit each card
// to one extra connection so the wallpaper remains visible between prints.
function colourThreads(groups){
  const linked=new Set();
  for(let i=0;i<groups.length;i++)for(const p of groups[i]){
    if(linked.has(p.id))continue;
    const from=positions.get(p.id), colours=tags(p,'color');
    let closest=null, best=360;
    for(let j=i+1;j<groups.length;j++)for(const q of groups[j]){
      if(linked.has(q.id)||!tags(q,'color').some(c=>colours.includes(c)))continue;
      const to=positions.get(q.id),distance=Math.hypot(to.x-from.x,to.y-from.y);
      if(distance<best){best=distance;closest=q;}
    }
    if(!closest)continue;
    linked.add(p.id);
    linked.add(closest.id);
    drawLink(from,positions.get(closest.id),false);
  }
}
function drawLinks(){const svg=$('links');svg.replaceChildren();const signal=hasSignal();
const threads=document.body.classList.contains('cabin-finder')&&layout==='space';
if(threads&&!signal){
  const groups=fields.map(()=>[]);
  LIBRARY.forEach(p=>groups[field(p)].push(p));
  groups.forEach(threadGroup);
  colourThreads(groups);
}else if(!signal){const groups=fields.map(()=>[]);LIBRARY.forEach(p=>groups[field(p)].push(p));groups.forEach(group=>group.slice(0,7).forEach((p,i,a)=>{if(!i)return;drawLink(positions.get(a[i-1].id),positions.get(p.id),false)}));}else{const refs=state.refs.slice(-3);
if(threads)threadGroup(topIds.map(P));
refs.forEach(ref=>{const start=positions.get(ref.id);if(!start)return;topIds.slice(0,6).forEach(id=>{const end=positions.get(id);if(id!==ref.id)drawLink(start,end,false)})});}if(selected!==null){const start=positions.get(selected);ranking.filter(x=>x.p.id!==selected).slice(0,4).forEach(item=>drawLink(start,positions.get(item.p.id),true))}}
function drawLink(a,b,active){if(!a||!b)return;const path=document.createElementNS('http://www.w3.org/2000/svg','path');const ax=a.x,ay=a.y+70,bx=b.x,by=b.y+60,mx=(ax+bx)/2;path.setAttribute('d',`M${ax},${ay} C${mx},${ay} ${mx},${by} ${bx},${by}`);if(document.body.classList.contains('cabin-finder')&&layout==='space'){
  // Leave the back of each print in a gentle arc, visible even for
  // neighbours at the same height. No line passes over a photograph.
  const dx=bx-ax,dy=by-ay,d=Math.max(1,Math.hypot(dx,dy));
  const bow=(rand(Math.floor(ax+by))>.5?1:-1)*Math.min(155,d*.49);
  const u=-dy/d*bow,v=dx/d*bow;
  path.setAttribute('d',`M${ax},${ay} C${ax+.27*dx+u},${ay+.27*dy+v} ${ax+.73*dx+u},${ay+.73*dy+v} ${bx},${by}`);
}
// Stable thread colours, independent of zoom and the order of rendering.
if(document.body.classList.contains('cabin-finder')){
  const hue=Math.abs(Math.round(ax*17+ay*13+bx*7+by*3))%5;
  path.setAttribute('data-hue',String(hue));
}
if(active)path.classList.add('active-line');$('links').append(path)}
function within(ev,el){const r=el.getBoundingClientRect();return ev.clientX>=r.left&&ev.clientX<=r.right&&ev.clientY>=r.top&&ev.clientY<=r.bottom}
function armPhotoDrag(id,aspect,el,x,y){
  photoClickSuppressed=false;
  photoDrag={id,aspect,el,x,y,moved:false};
}
function startPhotoDrag(ev,id,aspect,el){
  if(ev.button!==0)return;
  ev.preventDefault();
  ev.stopPropagation();
  armPhotoDrag(id,aspect,el,ev.clientX,ev.clientY);
  el.setPointerCapture?.(ev.pointerId);
}
function movePhotoDrag(ev){const d=photoDrag;if(!d)return;if(!d.moved&&Math.hypot(ev.clientX-d.x,ev.clientY-d.y)>7){d.moved=true;photoClickSuppressed=true;document.body.classList.add('drag-active');d.el.classList.add('dragging');$('dropGhost').hidden=false;$('dropGhost').innerHTML=`<img src="${P(d.id).src}" alt=""><span>${aspectNames[d.aspect]}</span>`;}if(d.moved){$('dropGhost').style.left=ev.clientX+'px';$('dropGhost').style.top=ev.clientY+'px';$('tray').classList.toggle('over',within(ev,$('tray')));$('discardZone').classList.toggle('over',within(ev,$('discardZone')));}}
function endPhotoDrag(ev){const d=photoDrag;if(!d)return;photoDrag=null;d.el.classList.remove('dragging');$('dropGhost').hidden=true;document.body.classList.remove('drag-active');$('tray').classList.remove('over');$('discardZone').classList.remove('over');if(!d.moved){if(d.aspect!=='all'){
  // Touch browsers can dispatch a delayed click onto a photo under the closed inspector.
  photoClickSuppressed=true;
  addRef(d.id,d.aspect);
}return}if(within(ev,$('discardZone'))){commit('排除照片',()=>{if(!state.dismissed.includes(d.id))state.dismissed.push(d.id)});clearSelected();notify('仅排除这一张，不排除同类照片');}else if(within(ev,$('tray'))||d.aspect!=='all'&&within(ev,viewport)){addRef(d.id,d.aspect);}else{notify('整体照片拖至下方参考区；局部控点可拖至画布');}}
document.addEventListener('pointermove',ev=>{if(photoDrag){movePhotoDrag(ev);return}if(!canvasDrag)return;const d=canvasDrag,dx=ev.clientX-d.x,dy=ev.clientY-d.y;if(Math.hypot(dx,dy)>4)d.moved=true;if(d.type==='lasso'){const r=viewport.getBoundingClientRect();Object.assign($('selectionRect').style,{left:Math.min(d.x,ev.clientX)-r.left+'px',top:Math.min(d.y,ev.clientY)-r.top+'px',width:Math.abs(dx)+'px',height:Math.abs(dy)+'px'});}else{camera.x=d.cx+dx;camera.y=d.cy+dy;updateCamera(false);}});
document.addEventListener('pointerup',ev=>{if(photoDrag){endPhotoDrag(ev);return}if(!canvasDrag)return;const d=canvasDrag;canvasDrag=null;viewport.classList.remove('panning');if(d.type==='lasso'){$('selectionRect').hidden=true;const a=screenToWorld(d.x,d.y),b=screenToWorld(ev.clientX,ev.clientY);if(d.moved&&Math.abs(a.x-b.x)>40&&Math.abs(a.y-b.y)>40){lastCamera={...camera};fitBox({x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.abs(a.x-b.x),h:Math.abs(a.y-b.y)},90);notify('局部查看 · 0 返回总览')}setLasso(false);}else if(!d.moved)clearSelected();});
function cancelDrag(){photoClickSuppressed=true;photoDrag?.el.classList.remove('dragging');photoDrag=null;canvasDrag=null;$('dropGhost').hidden=true;document.body.classList.remove('drag-active');$('tray').classList.remove('over');$('discardZone').classList.remove('over');$('selectionRect').hidden=true;viewport.classList.remove('panning');}
document.addEventListener('pointercancel',cancelDrag);
viewport.onpointerdown=ev=>{if(ev.button!==0||ev.target.closest('button,input,form,aside,#inspector,header,#hint'))return;canvasDrag={type:lasso?'lasso':'pan',x:ev.clientX,y:ev.clientY,cx:camera.x,cy:camera.y,moved:false};viewport.setPointerCapture(ev.pointerId);if(lasso){$('selectionRect').hidden=false;Object.assign($('selectionRect').style,{left:ev.clientX+'px',top:ev.clientY+'px',width:'0',height:'0'});}else viewport.classList.add('panning')};
viewport.addEventListener('wheel',ev=>{if(ev.target.closest('#inspector'))return;ev.preventDefault();if(ev.ctrlKey||ev.metaKey){zoomAt(Math.exp(-ev.deltaY*.009),ev.clientX,ev.clientY)}else if(ev.shiftKey){camera.x-=ev.deltaY;camera.y-=ev.deltaX;updateCamera(false)}else zoomAt(Math.exp(-ev.deltaY*.0014),ev.clientX,ev.clientY)},{passive:false});
function setLasso(on){lasso=on;document.body.classList.toggle('lasso',on);$('lassoBtn').classList.toggle('active',on);$('lassoBtn').setAttribute('aria-pressed',on)}
$('inspectFrame').onpointerdown=ev=>{if(!ev.target.closest('button'))startPhotoDrag(ev,selected,'all',$('inspectFrame'))};
$('closeInspector').onclick=clearSelected;$('wholeRef').onclick=()=>{if(selected!==null)addRef(selected,'all')};$('dismissBtn').onclick=()=>{if(selected===null)return;const id=selected;commit('排除照片',()=>{if(!state.dismissed.includes(id))state.dismissed.push(id)});clearSelected()};$('saveBtn').onclick=()=>{if(selected===null)return;if(saved.includes(selected)){notify('已经选入素材');return}saved.push(selected);$('savedCount').textContent=saved.length;renderInspector();notify('已选入素材');};
$('searchForm').onsubmit=ev=>{ev.preventDefault();addText($('query').value)};$('undoBtn').onclick=()=>{const prev=history.pop();if(prev){state=prev.state;clearSelected();render({reframe:true});notify('已撤销上一步线索')}};$('resetBtn').onclick=()=>{if(hasSignal()||state.dismissed.length)history.push({state:snapshot(),label:'重置'});state={clues:[],refs:[],dismissed:[]};$('query').value='';clearSelected();render({reframe:true});notify('线索已清空，已选素材保留')};
$('spaceBtn').onclick=()=>{layout='space';clearSelected();render({reframe:true})};$('stripBtn').onclick=()=>{layout='strip';clearSelected();render({reframe:true})};$('focusBtn').onclick=()=>{clearSelected();focusResults()};$('scopeBtn').onclick=()=>{highlightCount=highlightCount===12?24:highlightCount===24?36:12;render({reframe:false})};$('lassoBtn').onclick=()=>setLasso(!lasso);$('fitBtn').onclick=()=>{clearSelected();overview()};$('zoomIn').onclick=()=>zoomAt(1.25);$('zoomOut').onclick=()=>zoomAt(.8);$('minimap').onpointerdown=ev=>{ev.stopPropagation();const r=$('minimap').getBoundingClientRect(),wx=mapBounds.x+(ev.clientX-r.left)/r.width*mapBounds.w,wy=mapBounds.y+(ev.clientY-r.top)/r.height*mapBounds.h;camera.x=viewport.clientWidth/2-wx*camera.z;camera.y=viewport.clientHeight/2-wy*camera.z;updateCamera(true)};
$('helpBtn').onclick=()=>$('helpDialog').showModal();$('helpStart').onclick=()=>$('helpDialog').close();document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());$('hideHint').onclick=()=>$('hint').hidden=true;$('themeBtn').onclick=()=>{document.body.classList.toggle('dark');try{localStorage.setItem('shiying-canvas-theme',document.body.classList.contains('dark')?'dark':'light')}catch{}};
$('savedBtn').onclick=()=>{$('savedTotal').textContent=saved.length;$('savedGrid').replaceChildren();if(!saved.length)$('savedGrid').innerHTML='<p>暂未选择照片。点开照片后可选入素材。</p>';saved.forEach(id=>{const p=P(id),el=document.createElement('div');el.className='saved-item';el.innerHTML=`<img src="${p.src}" alt="${esc(p.title)}"><div><button class="view">查看</button><button class="download">保存 ↓</button><button class="remove" aria-label="移除素材：${esc(p.title)}">×</button></div>`;el.querySelector('.view').onclick=()=>{$('savedDialog').close();selectPhoto(id)};el.querySelector('.remove').onclick=()=>{saved=saved.filter(x=>x!==id);$('savedCount').textContent=saved.length;$('savedBtn').click()};el.querySelector('.download').onclick=()=>downloadPhoto(id);$('savedGrid').append(el)});$('savedDialog').showModal()};
async function downloadPhoto(id){try{const response=await fetch(P(id).src);if(!response.ok)throw Error();const blob=await response.blob(),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='拾影_'+id+(P(id).src.endsWith('.svg')?'.svg':P(id).src.endsWith('.webp')?'.webp':'.jpg');a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}catch{notify('照片未能保存，请稍后重试')}}
$('showSource').onclick=()=>{if(selected===null)return;const p=P(selected);$('sourceTitle').textContent=p.title;$('sourceTags').innerHTML=U(Object.values(p.tags).flat()).map(t=>'<span>'+esc(t)+'</span>').join('');const source=p.source;$('sourceLink').hidden=!/^https?:/.test(source||'');if(!$('sourceLink').hidden)$('sourceLink').href=source;$('sourceDialog').showModal()};
document.addEventListener('keydown',ev=>{if(ev.target.closest('input,textarea')||document.querySelector('dialog[open]'))return;if(ev.key==='Escape'){clearSelected();setLasso(false)}if(ev.key==='0'){clearSelected();overview()}if(ev.key.toLowerCase()==='l')setLasso(!lasso);if(ev.key==='+'||ev.key==='=')zoomAt(1.2);if(ev.key==='-')zoomAt(.83);if(ev.key==='ArrowRight'){camera.x-=100;updateCamera(false)}if(ev.key==='ArrowLeft'){camera.x+=100;updateCamera(false)}if(ev.key==='ArrowDown'){camera.y-=100;updateCamera(false)}if(ev.key==='ArrowUp'){camera.y+=100;updateCamera(false)}});
document.querySelector('.brand').onclick=ev=>{ev.preventDefault();clearSelected();overview()};let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(document.body.classList.contains('cabin-finder'))render({reframe:true});else if(hasSignal())focusResults();else overview()},180)});
try{if(localStorage.getItem('shiying-canvas-theme')==='dark')document.body.classList.add('dark')}catch{}
prepare();render();camera.z=innerWidth<600?.43:.66;camera.x=viewport.clientWidth/2-1390*camera.z;camera.y=viewport.clientHeight*.55-900*camera.z;updateCamera(false);initialised=true;
