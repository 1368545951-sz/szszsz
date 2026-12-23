// Only this opt-in, offline demo directory is in scope.
const home=self.registration.scope;
const shell='photo-cabin-offline-shell-1';
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(shell);
  const files=['./','app.webmanifest','files.json','icon.svg'];
  await cache.addAll(files.map(path=>new Request(new URL(path,home),{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||!url.href.startsWith(home))return;
  url.search='';
  if(url.href===home+'index.html')url.href=home;
  event.respondWith((async()=>{
    const ui=await caches.open(shell);
    const res=await ui.match(url.href);
    if(res)return res;
    if(url.pathname.endsWith('/'))url.pathname+='index.html';
    const meta=await ui.match(home+'files.json');
    if(meta){
      const {revision}=await meta.json();
      const photos=await caches.open('photo-cabin-offline-'+revision);
      const stored=await photos.match(url.href);
      if(stored)return stored;
    }
    if(event.request.mode==='navigate')return Response.redirect(home);
    return new Response('Please save this demo for offline use first.',{status:503});
  })());
});
