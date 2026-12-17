(() => {
  'use strict';

  function wrapNote(context, note, maxWidth) {
    const lines = [];
    for (const paragraph of note.split('\n')) {
      let line = '';
      for (const char of paragraph) {
        if (line && context.measureText(line + char).width > maxWidth) {
          lines.push(line.trimEnd());
          line = '';
        }
        if (line || char !== ' ') line += char;
      }
      lines.push(line);
    }
    return lines;
  }

  async function shareFile(image, title, note) {
    await image.decode();
    const scale = Math.min(1, 1080 / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.round(image.naturalWidth * scale);
    const height = Math.round(image.naturalHeight * scale);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const padding = 36;
    const cardWidth = note ? Math.max(640, width + padding * 2) : width;
    ctx.font = '26px system-ui, sans-serif';
    const lines = note ? wrapNote(ctx, note, cardWidth - padding * 2) : [];
    const photoTop = note ? padding : 0;
    canvas.width = cardWidth;
    canvas.height = photoTop + height + (note ? 96 + lines.length * 37 : 0);
    ctx.fillStyle = note ? '#fff9e5' : '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (image.classList.contains('soft')) ctx.filter = 'blur(4px)';
    ctx.drawImage(image, (cardWidth - width) / 2, photoTop, width, height);
    ctx.filter = 'none';
    if (note) {
      ctx.fillStyle = '#354f45';
      ctx.font = 'bold 27px system-ui, sans-serif';
      ctx.fillText(title, padding, photoTop + height + 47, cardWidth - padding * 2);
      ctx.font = '26px system-ui, sans-serif';
      lines.forEach((line, index) => {
        ctx.fillText(line, padding, photoTop + height + 88 + index * 37);
      });
    }
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw Error('The image could not be created.');
    return new File([blob], 'photo-cabin.png', {type: 'image/png'});
  }

  function download(file) {
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  function prepare(panel, image, title, note) {
    const include = panel.querySelector('input');
    const action = panel.querySelector('button');
    const status = panel.querySelector('[role=status]');
    let request = 0;

    async function refresh() {
      const current = ++request;
      action.disabled = true;
      action.textContent = 'Preparing photo…';
      action.onclick = null;
      status.textContent = '';
      try {
        const file = await shareFile(image, title, include?.checked ? note : '');
        if (current !== request || !panel.isConnected) return;
        const share = {title, files: [file]};
        const native = typeof navigator.share === 'function' && navigator.canShare?.(share);
        action.textContent = native ? 'Share image' : 'Download image';
        action.disabled = false;
        action.onclick = async () => {
          if (!native) {
            download(file);
            return;
          }
          try {
            await navigator.share(share);
          } catch (error) {
            if (error.name === 'AbortError' || current !== request || !panel.isConnected) return;
            status.textContent = 'You can download the image and share it from your device.';
            action.textContent = 'Download image';
            action.onclick = () => download(file);
          }
        };
      } catch {
        if (current !== request || !panel.isConnected) return;
        status.textContent = 'The photo could not be prepared. Try again.';
        action.textContent = 'Try again';
        action.disabled = false;
        action.onclick = refresh;
      }
    }

    if (include) include.onchange = refresh;
    refresh();
  }

  window.PhotoWallShare = {prepare};
})();
