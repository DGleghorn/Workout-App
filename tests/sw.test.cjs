const {test}=require('node:test'),fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8');
test('offline fallbacks recover network rejections AND HTTP server errors, cleanup scoped cache names',async()=>{
 let handlers={},removed=[],fail=false,status=503,cacheHits=0,assets=[];
 const mock={match:async()=>{cacheHits++;return new Response('cached app',{status:200})},addAll:async reqs=>{assets=reqs}};
 const self={registration:{scope:'https://example.github.io/Workout-App/'},addEventListener:(n,f)=>handlers[n]=f,clients:{claim:async()=>{}},skipWaiting:async()=>{}};
 const caches={open:async()=>mock,keys:async()=>['dad-app-v2-0','dad-app-v2-1','dad-app-workout-app-v2.2.0','dad-app-workout-app-v1','lean-strong-other','dilf-other','card-shack'],delete:async key=>removed.push(key)};
 vm.runInNewContext(src,{self,caches,fetch:async()=>{if(fail)throw Error('offline');return new Response('network',{status})},URL,Response,Request,Promise,Set});
 let result;const req={method:'GET',url:'https://example.github.io/Workout-App/',mode:'navigate'};const invoke=()=>{handlers.fetch({request:req,respondWith:p=>result=p});return result};
 assert.equal(await (await invoke()).text(),'cached app');assert.equal(cacheHits,1);
 fail=true;assert.equal(await (await invoke()).text(),'cached app');fail=false;status=200;assert.equal(await (await invoke()).text(),'network');
 handlers.activate({waitUntil:p=>result=p});await result;assert.deepEqual(removed.sort(),['dad-app-v2-0','dad-app-v2-1','dad-app-workout-app-v1'].sort());
 handlers.install({waitUntil:p=>result=p});await result;for(const r of assets){let rel=new URL(r.url).pathname.split('/Workout-App/')[1];assert(fs.existsSync(path.join(__dirname,'..',rel||'index.html')),'Missing precache asset '+rel)}
});
