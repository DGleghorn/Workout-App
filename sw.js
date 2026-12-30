const CACHE='dad-app-v2-1';
const ASSETS=['./','./index.html','./manifest.webmanifest','./icon.svg'];
const scope=new URL(self.registration.scope);
const assetPaths=new Set(ASSETS.map(asset=>new URL(asset,scope).pathname));

self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS.map(asset=>new Request(new URL(asset,scope),{cache:'reload'})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE&&/^(dad-app|dilf|lean-strong)/.test(key)).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname)||(!assetPaths.has(url.pathname)&&req.mode!=='navigate'))return;
  event.respondWith(fetch(req,{cache:'no-cache'}).catch(async()=>{
    const cache=await caches.open(CACHE);
    return await cache.match(req,{ignoreSearch:true})||(req.mode==='navigate'?await cache.match(new URL('./index.html',scope)):undefined)||Response.error();
  }));
});
