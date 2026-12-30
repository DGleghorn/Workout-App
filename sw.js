'use strict';
const VERSION='v2.2.0',PREFIX='dad-app-workout-app-',CACHE=PREFIX+VERSION;
const scope=new URL(self.registration.scope);
const ASSETS=['./','./index.html','./style.css?v=2.2.0','./training.js?v=2.2.0','./model.js?v=2.2.0','./storage.js?v=2.2.0','./app.js?v=2.2.0','./manifest.webmanifest?v=2.2.0','./icon.svg','./icon-180.png','./icon-192.png','./icon-512.png'];
const urls=new Set(ASSETS.map(path=>new URL(path,scope).href));
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(p=>new Request(new URL(p,scope),{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE&&(k.startsWith(PREFIX)||k==='dad-app-v2-1'||k==='dad-app-v2-0')).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname)||(!urls.has(u.href)&&r.mode!=='navigate'))return;
 e.respondWith((async()=>{const c=await caches.open(CACHE);let network;try{network=await fetch(r,{cache:'no-cache'});if(network.ok)return network}catch{}
 const cached=await c.match(r)||(r.mode==='navigate'?await c.match(new URL('./index.html',scope)):null);
 return cached||network||new Response('The Dad App is offline and the requested file has not been cached yet.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
 })())
});
