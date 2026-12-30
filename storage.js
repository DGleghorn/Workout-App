'use strict';
(function(root){
const M=root.DadModel;
const DB='dad-app-v3-local', STORE='records';
function rawLegacy(){const r={fitness:null,dad:null,errors:[]};for(const [name,key] of [['fitness',M.LEGACY_FIT],['dad',M.LEGACY_DAD]])try{r[name]=localStorage.getItem(key)}catch(e){r.errors.push('Cannot read '+name+' browser storage')}return r}
function open(){return new Promise((resolve,reject)=>{if(!('indexedDB' in root))return reject(new Error('This browser does not support the local database.'));const request=indexedDB.open(DB,1);request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(STORE))request.result.createObjectStore(STORE)};request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>db.close();resolve(db)};request.onerror=()=>reject(request.error??new Error('Database could not open'));request.onblocked=()=>reject(new Error('Close other Dad App windows and reload to open the database.'))})}
function access(db,mode,fn){return new Promise((resolve,reject)=>{let tx,result,reason;try{tx=db.transaction(STORE,mode);const store=tx.objectStore(STORE);tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(reason||tx.error||new Error('Database transaction aborted'));tx.onerror=()=>{};fn(store,v=>{result=v},e=>{reason=e;try{tx.abort()}catch{reject(e)}})}catch(e){reject(e)}})}
function withState(db,mode,handler){return access(db,mode,(store,done,abort)=>{const request=store.get('state');request.onsuccess=()=>{try{handler(request.result,store,done)}catch(e){abort(e)}}})}
function valid(state){return M.normalizeState(state)}
async function init(db,today){const legacy=rawLegacy();return withState(db,'readwrite',(current,store,done)=>{
 if(current){const s=valid(current);if(M.ensureToday(s,today)){s.rev++;store.put(s,'state')}done(s);return}
 if(legacy.errors.length)throw Error(legacy.errors.join('. '));
 const s=M.migrate(legacy.fitness,legacy.dad,today);store.put({captured:new Date().toISOString(),...legacy},'legacy');
 store.put(s,'state');done(s);
})}
function read(db){return withState(db,'readonly',(current,store,done)=>{if(!current)throw Error('No saved Dad App data');done(valid(current))})}
// Each mutation reads the newest state INSIDE a serialized read/write transaction.
// Independent tabs cannot replace a stale snapshot. Resolve only after durable commit.
function mutate(db,change,{snapshot=false}={}){return withState(db,'readwrite',(current,store,done)=>{if(!current)throw Error('No saved Dad App data');const previous=valid(current),working=M.clone(previous);let next=change(working)??working;next=valid(next);next.rev=previous.rev+1;if(snapshot)store.put({state:previous,captured:new Date().toISOString()},'recovery');store.put(next,'state');done(next)})}
function restoreRecovery(db,today){return access(db,'readwrite',(store,done,abort)=>{const r=store.get('state'),p=store.get('recovery');p.onsuccess=()=>{try{if(!p.result?.state)throw Error('No recovery snapshot is available');const current=valid(r.result),next=valid(p.result.state);M.ensureToday(next,today);next.rev=current.rev+1;store.put({state:current,captured:new Date().toISOString()},'recovery');store.put(next,'state');done(next)}catch(e){abort(e)}}})}
function getRecord(db,key){return access(db,'readonly',(store,done)=>{const r=store.get(key);r.onsuccess=()=>done(r.result??null)})}
function exportRecovery(db){return Promise.all([getRecord(db,'state').catch(()=>null),getRecord(db,'recovery').catch(()=>null),getRecord(db,'legacy').catch(()=>null)]).then(([state,recovery,legacy])=>({format:'dad-app-recovery',exported:new Date().toISOString(),state,recovery,legacyOriginal:legacy,legacyCurrent:rawLegacy()}))}
function recover(db,backup,today){const raw=rawLegacy();return withState(db,'readwrite',(current,store,done)=>{const next=M.importBackup(backup,M.freshState(today),today);if(current)store.put({state:current,captured:new Date().toISOString()},'recovery');store.put({captured:new Date().toISOString(),...raw},'legacy');store.put(next,'state');done(next)})}
root.DadStorage={open,init,read,mutate,restoreRecovery,getRecord,rawLegacy,exportRecovery,recover};
})(globalThis);
