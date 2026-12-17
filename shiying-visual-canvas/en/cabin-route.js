const cabinCanvasRoute = new URLSearchParams(location.search);
if (cabinCanvasRoute.get('from') === 'keep' || cabinCanvasRoute.get('library') === 'drawer') {
  document.body.classList.add('from-keep-drawer');
  document.getElementById('keepDrawerBack').hidden = false;
  document.getElementById('keepDrawerPhotos').hidden = false;
}
