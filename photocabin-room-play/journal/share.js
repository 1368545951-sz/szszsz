(() => {
  'use strict';
  const session = window.DaynoteSession;
  const css = el => getComputedStyle(el);
  const num = parseFloat;

  // Take measurements on an unrotated copy. Keep the original percentage
  // coordinates and CSS breakpoints, then paint each layer about its own centre.
  async function makeImage(index) {
    const original = document.querySelector('#diary-canvas');
    const stage = document.createElement('div');
    stage.className = 'journal-stage print-stage';
    stage.style.width = num(css(original).width) + 'px';
    const book = session.makeBook(index);
    book.removeAttribute('id');
    stage.append(book);
    document.body.append(stage);
    try {
      await Promise.all([document.fonts.ready, ...Array.from(book.querySelectorAll('img'), img => img.decode())]);
      session.fitWriting(book);
      const canvas = document.createElement('canvas');
      drawBook(book, canvas);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      canvas.width = canvas.height = 1;
      if (!blob) throw Error('Could not create PNG');
      return new File([blob], 'Photo-Cabin-' + session.date() + '-' + (index+1) + '.png', {type:blob.type});
    } finally {
      stage.remove();
    }
  }

  function drawBook(book, canvas) {
    const origin = book.getBoundingClientRect();
    const {width:w, height:h} = origin;
    const margin = 14;
    const scale = Math.min(4, 3000 / Math.max(w+2*margin,h+2*margin));
    canvas.width = Math.round(scale*(w+2*margin));
    canvas.height = Math.round(scale*(h+2*margin));
    const ctx = canvas.getContext('2d', {alpha:false});
    ctx.scale(scale,scale);
    ctx.fillStyle = css(book.parentNode).backgroundColor;
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.translate(margin,margin);

    function rect(el) {
      const r = el.getBoundingClientRect();
      return {x:r.left-origin.left,y:r.top-origin.top,w:r.width,h:r.height};
    }
    function box({x,y,w,h},fill,r=0,stroke) {
      ctx.fillStyle=fill;
      if (!r) return ctx.fillRect(x,y,w,h);
      ctx.beginPath();
      ctx.roundRect(x,y,w,h,r);
      ctx.fill();
      if (stroke) {ctx.strokeStyle=stroke;ctx.stroke();}
    }
    function turn(el, draw) {
      const b = rect(el), x=b.x+b.w/2, y=b.y+b.h/2;
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(num(css(el).getPropertyValue('--r'))*Math.PI/180);
      ctx.translate(-x,-y);
      draw(b,css(el));
      ctx.restore();
    }
    function lettering(s) {
      ctx.fillStyle=s.color;
      ctx.font=s.fontStyle+' '+s.fontWeight+' '+s.fontSize+' '+s.fontFamily;
      ctx.letterSpacing=s.letterSpacing==='normal'?'0px':s.letterSpacing;
      ctx.textBaseline='middle';
      ctx.textAlign='left';
    }
    function text(el) {
      const b=rect(el);
      lettering(css(el));
      ctx.fillText(el.textContent,b.x,b.y+b.h/2);
    }

    // Use the browser's own line breaks, including explicit returns, CJK
    // characters and spaces. A blank caption must never print its placeholder.
    function caption(el) {
      const b=rect(el), s=css(el);
      for(let y=21;y<b.h;y+=22) box({...b,y:b.y+y,h:1},'#e8e8df');
      if (!el.value) return;
      const mirror=document.createElement('div');
      for(const key of ['fontFamily','fontStyle','fontSize','fontWeight','letterSpacing',
        'lineHeight','padding','whiteSpace','overflowWrap','wordBreak','tabSize']) mirror.style[key]=s[key];
      Object.assign(mirror.style,{width:b.w+'px',position:'absolute',left:0,top:0,border:0,boxSizing:'border-box'});
      mirror.textContent=el.value;
      book.append(mirror);
      const range=document.createRange(), lines=new Map();
      const node=mirror.firstChild, top=mirror.getBoundingClientRect().top;
      for(let i=0;i<node.length;i++){
        if (node.data[i]==='\n') continue;
        range.setStart(node,i);
        range.setEnd(node,i+1);
        const r=range.getBoundingClientRect();
        const row=Math.floor((r.top+r.height/2-top-num(s.paddingTop))/num(s.lineHeight));
        lines.set(row,(lines.get(row)||'')+node.data[i]);
      }
      mirror.remove();
      lettering(s);
      for(const [row,value] of lines) {
        const y=b.y+num(s.paddingTop)+(row+0.5)*num(s.lineHeight);
        ctx.fillText(value,b.x+num(s.paddingLeft),y,b.w);
      }
    }

    const paper=css(book), radius=num(paper.borderRadius);
    for(const [y,c] of [[9,'#bf934f'],[8,'#ffedb3'],[5,'#bd914d'],[4,'#f8dfa1']]) {
      box({x:0,y,w,h},c,radius);
    }
    box({x:.5,y:.5,w:w-1,h:h-1},paper.backgroundColor,radius,paper.borderColor);
    const art=book.querySelector('.journal-art-line'), path=art.querySelector('path');
    const line=rect(art);
    ctx.save();
    ctx.translate(line.x,line.y);
    ctx.scale(line.w/art.viewBox.baseVal.width,line.h/art.viewBox.baseVal.height);
    ctx.strokeStyle=css(art).color;
    ctx.globalAlpha=num(css(art).opacity);
    ctx.lineWidth=num(path.getAttribute('stroke-width'));
    ctx.setLineDash(path.getAttribute('stroke-dasharray').split(' ').map(Number));
    ctx.stroke(new Path2D(path.getAttribute('d')));
    ctx.restore();
    text(book.querySelector('.journal-date'));
    text(book.querySelector('.journal-right-head'));
    book.querySelectorAll('.journal-foot span').forEach(text);

    for(const card of book.querySelectorAll('.journal-photo')) turn(card,(b,s)=>{
      ctx.save();
      ctx.shadowBlur=10*scale;
      ctx.shadowOffsetX=scale;
      ctx.shadowOffsetY=4*scale;
      ctx.shadowColor='#64402227';
      box(b,s.backgroundColor,num(s.borderRadius));
      ctx.restore();
      const img=card.querySelector('img'), a=rect(img);
      const fit=Math.min(a.w/img.naturalWidth,a.h/img.naturalHeight);
      const iw=img.naturalWidth*fit, ih=img.naturalHeight*fit;
      ctx.save();
      ctx.beginPath();
      ctx.rect(a.x,a.y,a.w,a.h);
      ctx.clip();
      box(a,css(img).backgroundColor);
      if (img.classList.contains('soft')) ctx.filter='blur('+2*scale+'px)';
      ctx.drawImage(img,a.x+(a.w-iw)/2,a.y+(a.h-ih)/2,iw,ih);
      ctx.restore();
      caption(card.querySelector('textarea'));
      text(card.querySelector('.photo-card-meta span'));
      const tape=card.querySelector('.tape'), t=rect(tape);
      ctx.save();
      ctx.translate(t.x+t.w/2,t.y+t.h/2);
      ctx.rotate(-5*Math.PI/180);
      box({...t,x:-t.w/2,y:-t.h/2},css(tape).backgroundColor);
      ctx.restore();
      text(card.querySelector('.image-no'));
    });

    const day=book.querySelector('.journal-head b'), d=rect(day), ds=css(day);
    box({...d,w:num(ds.borderLeftWidth)},ds.borderLeftColor);
    ctx.save();
    ctx.translate(d.x+d.w,d.y);
    ctx.rotate(Math.PI/2);
    lettering(ds);
    const step=(d.w-num(ds.paddingLeft)-num(ds.borderLeftWidth))/2;
    [day.firstChild.data,day.lastChild.data].forEach((v,i)=>ctx.fillText(v,0,(i+.5)*step));
    ctx.restore();
    const title=book.querySelector('input'), t=rect(title);
    lettering(css(title));
    ctx.fillText(title.value,t.x+num(css(title).paddingLeft),t.y+t.h/2,t.w-6);

    for(const el of book.querySelectorAll('.journal-sticker')) turn(el,(b,s)=>{
      const cx=b.x+b.w/2,cy=b.y+b.h/2;
      if(el.classList.contains('flower-sticker')){
        ctx.translate(b.x,b.y);
        ctx.scale(b.w/100,b.h/100);
        ctx.lineWidth=11;
        ctx.lineCap='round';
        ctx.strokeStyle=s.color;
        ctx.stroke(new Path2D('M50 9v82M9 50h82M21 21l58 58M21 79l58-58'));
        return;
      }
      if(el.classList.contains('label-sticker')){
        ctx.beginPath();
        ctx.ellipse(cx,cy,b.w/2-.5,b.h/2-.5,0,0,Math.PI*2);
        ctx.fillStyle=s.backgroundColor;
        ctx.fill();
        ctx.strokeStyle=s.borderColor;
        ctx.stroke();
      }
      lettering(s);
      ctx.textAlign='center';
      if(el.classList.contains('star-sticker')){
        ctx.shadowOffsetX=ctx.shadowOffsetY=scale;
        ctx.shadowColor=paper.color;
      }
      ctx.fillText(el.textContent,cx,cy);
    });
    const fold=getComputedStyle(book,'::after');
    if(fold.display!=='none'){
      const half=num(fold.width)/2;
      const g=ctx.createLinearGradient(w/2-half,0,w/2+half,0);
      g.addColorStop(0,'transparent');g.addColorStop(.48,'#0000000d');
      g.addColorStop(.6,'#00000003');g.addColorStop(1,'transparent');
      box({x:w/2-half,y:1,w:half*2,h:h-2},g);
    }
  }

  const dialog=document.createElement('dialog');
  dialog.className='daynote-actions-dialog share-book';
  dialog.setAttribute('aria-labelledby','share-title');
  dialog.innerHTML=`
    <header><h2 id="share-title">Share your diary</h2><button aria-label="Close preview" class="close-preview">×</button></header>
    <div class="daynote-share-previews"></div>
    <nav aria-label="Preview pages">
      <button aria-label="Previous preview">←</button>
      <span aria-live="polite"></span>
      <button aria-label="Next preview">→</button>
    </nav>
    <footer><a download>Save image ↓</a><button class="primary">Share ↗</button></footer>
    <div role="status"></div>`;
  document.body.append(dialog);
  const preview=dialog.querySelector('.daynote-share-previews');
  const status=dialog.querySelector('[role=status]');
  const link=dialog.querySelector('a');
  const send=dialog.querySelector('footer button');
  const nav=dialog.querySelector('nav');
  const [back,next]=nav.querySelectorAll('button');
  let generation=0, pages=[], current=0;

  function clear(){
    generation++;
    for (const page of pages) if (page) URL.revokeObjectURL(page.url);
    pages=[];
    preview.replaceChildren();
    link.removeAttribute('href');
  }

  function select(index) {
    current=index;
    const page=pages[index];
    const label='Page '+(index+1)+' of '+pages.length;
    if(!page) return;
    const img=new Image();
    img.src=page.url;
    img.alt='Photo Diary · '+label;
    preview.replaceChildren(img);
    nav.querySelector('span').textContent=label;
    back.disabled=index===0;
    next.disabled=index===pages.length-1;
    link.download=page.file.name;
    link.href=page.url;
  }
  back.onclick=()=>select(current-1);
  next.onclick=()=>select(current+1);
  dialog.querySelector('.close-preview').onclick=()=>dialog.close();
  dialog.onclose=clear;
  send.onclick=async()=>{
    const id=generation;
    send.disabled=true;
    try {
      await navigator.share({files:send.dataset.all==='true'?pages.map(p=>p.file):[pages[current].file]});
    } catch(e) {
      if(id===generation && e.name!=='AbortError') status.textContent='Save the image to share it from your photos.';
    } finally {
      send.disabled=false;
    }
  };
  function canSend(files){
    try { return !!(navigator.share && navigator.canShare?.({files})); }
    catch { return false; }
  }

  async function open(){
    clear();
    const id=generation, count=session.count(), first=session.getSpread();
    if(!count) return;
    pages=new Array(count);
    status.textContent='Preparing your diary…';
    nav.hidden=send.hidden=link.hidden=true;
    dialog.showModal();
    try {
      // Paint one spread at a time to limit peak memory on phones.
      for (let i=0;i<count;i++) {
        const index=(first+i)%count;
        const file=await makeImage(index);
        if(id!==generation || !dialog.open) return;
        pages[index]={file,url:URL.createObjectURL(file)};
        if(i===0) { select(index); link.hidden=false; }
      }
      nav.hidden=count===1;
      const all=count>1 && canSend(pages.map(p=>p.file));
      send.hidden=!all && !canSend([pages[first].file]);
      send.dataset.all=String(all);
      send.textContent=all?'Share all ↗':(count>1?'Share page ↗':'Share ↗');
      status.textContent=send.hidden?'Save to your device to share from your photos.':'';
    } catch {
      if (id===generation) status.textContent='A page could not load. Close this preview and try again.';
    }
  }
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-daynote-share]') && !dialog.open) open();
  });
})();
