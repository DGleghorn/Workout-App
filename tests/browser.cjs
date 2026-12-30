'use strict';
// Actual browser integration tests. Run after starting python -m http.server in the project root.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const url=process.env.APP_URL||'http://127.0.0.1:8765/';
const oldFitness={week:3,logs:{'3.0.0.0':{weight:100,reps:8,done:true}},checks:{legacy:true},weights:[{date:'2024-01-01',lb:200}],cardio:{'3.2.0.ride':{minutes:32,done:true}},warmups:{'3.0.0.warmup':true},skips:{},modes:{}};
const oldDad={day:120,readings:{120:'Psalm 1'},checks:{120:{0:true}},completed:[95,96],routine:{},tasks:[{id:'old-task',name:'Synthetic old task',cat:'Family',priority:'High',due:'',done:false}],journal:{'2024-01-01':{morningNote:'Synthetic legacy journal'}}};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function saved(p){await p.waitForFunction(()=>!document.getElementById('status').textContent.includes('Saving on this device')&&!document.getElementById('status').textContent.includes('Opening your local records'));await p.waitForTimeout(100)}
async function state(p){return p.evaluate(async()=>{const db=await DadStorage.open();try{return await DadStorage.read(db)}finally{db.close()}})}
const nav=(p,page)=>p.locator('.bottom-nav button[data-page="'+page+'"]').click();
async function check(engine,name){
 const browser=await engine.launch({headless:true});const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,timezoneId:'America/Chicago',acceptDownloads:true});
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.addInitScript(({oldFitness,oldDad})=>{if(!localStorage.getItem('leanstrong.v1'))localStorage.setItem('leanstrong.v1',JSON.stringify(oldFitness));if(!localStorage.getItem('dadapp.v2'))localStorage.setItem('dadapp.v2',JSON.stringify(oldDad))},{oldFitness,oldDad});
 try{
 await page.goto(url);await page.getByRole('heading',{name:'Daily routine'}).waitFor();let s=await state(page);assert.equal(s.cycles[0].logs['3.0.0.0'].weight,100);assert.equal(s.dad.journal['2024-01-01'].morningNote,'Synthetic legacy journal');assert.equal(s.dad.day,120);
 await page.getByRole('button',{name:'↻ Refresh'}).click();await page.locator('#timelineFaith').fill('130');await page.getByRole('button',{name:'Set reading day'}).click();await saved(page);assert.equal((await state(page)).dad.day,130);
 await nav(page,'faith');await page.getByRole('heading',{name:'Day 130 of 365'}).waitFor();assert.match(await page.getByRole('link',{name:'Open Day 130 in YouVersion'}).getAttribute('href'),/day\/130$/);
 await page.locator('[data-reading-check="0"]').check();await saved(page);await page.locator('[data-reading-check="1"]').check();await saved(page);await page.getByRole('button',{name:'Complete reading & advance'}).click();await saved(page);assert.equal((await state(page)).dad.day,131);
 await nav(page,'fitness');await page.getByRole('button',{name:'Mon',exact:true}).click();await page.locator('[data-mode="cardio"]').click();await saved(page);
 await page.getByText('Peloton Steady Ride',{exact:true}).waitFor();let detail=page.locator('[data-ex-detail]').first();if(!await detail.evaluate(e=>e.open))await detail.locator('summary').click();
 await page.locator('[data-ride-field="minutes"]').fill('20');await page.locator('[data-ride-field="distance"]').fill('6.0');await page.locator('[data-ride-field="resistance"]').fill('42');await page.locator('[data-ride-field="cadence"]').fill('89');await page.locator('[data-ride-field="done"]').check();await saved(page);
 s=await state(page);let c=s.cycles.find(c=>c.id===s.activeCycle),ride=Object.values(c.cardio).find(r=>r.minutes===20);assert.equal(ride.done,true);assert.equal(ride.resistance,42);assert.equal(ride.cadence,89);
 await page.locator('[data-mode="both"]').click();await saved(page);assert.equal(Object.values((await state(page)).cycles.find(c=>c.id===s.activeCycle).cardio).find(r=>r.minutes===20).done,true);
 await page.getByRole('button',{name:'Start a new cycle'}).click();await saved(page);let next=await state(page);assert.notEqual(next.activeCycle,s.activeCycle);assert.equal(next.cycles.find(c=>c.id===s.activeCycle).cardio[Object.keys(c.cardio)[0]].minutes,20);
 await nav(page,'growth');await page.locator('[data-journal="morningMood"]').selectOption('Good');await saved(page);await page.locator('[data-journal="morningNote"]').fill('A draft to retain');await nav(page,'tasks');
 await page.locator('#taskName').fill('First concurrent task');await page.locator('#taskForm button[type="submit"]').click();await saved(page);
 // Other tab uses latest transactional state, including when both write near-simultaneously.
 const p2=await context.newPage();p2.on('pageerror',e=>errors.push(e.message));await p2.goto(url);await p2.getByRole('heading',{name:'Daily routine'}).waitFor();await nav(p2,'growth');
 await page.locator('#taskName').fill('Second concurrent task');await Promise.all([page.locator('#taskForm button[type="submit"]').click(),p2.locator('[data-journal="gratitude"]').fill('Concurrent gratitude')]);await Promise.all([saved(page),saved(p2)]);await wait(250);
 s=await state(page);assert(s.dad.tasks.some(t=>t.name==='Second concurrent task'));let j=Object.values(s.dad.journal).find(x=>x.morningNote==='A draft to retain');assert.equal(j.gratitude,'Concurrent gratitude');
 await p2.close();await page.reload();await page.getByRole('heading',{name:'Daily routine'}).waitFor();await nav(page,'growth');assert.equal(await page.locator('[data-journal="morningNote"]').inputValue(),'A draft to retain');
 await page.getByRole('button',{name:'Settings and backups'}).click();await page.getByRole('heading',{name:'Data & privacy'}).waitFor();let before=await state(page);
 await page.locator('#importBackup').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:2,data:{...oldFitness,week:2.5}}))});await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Import rejected'));assert.deepEqual(await state(page),before);
 await page.getByRole('button',{name:'Dismiss'}).click();
 let exportPromise=page.waitForEvent('download');await page.getByRole('button',{name:'Export unified backup'}).click();let file=await exportPromise;let contents=JSON.parse(fs.readFileSync(await file.path(),'utf8'));assert.equal(contents.schema,3);assert.equal(contents.state.dad.day,131);assert.equal(contents.state.cycles.length,before.cycles.length);
 // A valid restore uses recovery snapshot, then a second action restores the previous state.
 const replacement=JSON.parse(JSON.stringify(contents));replacement.state.dad.day=200;await page.locator('#importBackup').setInputFiles({name:'good.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(replacement))});await saved(page);await page.waitForFunction(async()=>{const db=await DadStorage.open();try{return (await DadStorage.read(db)).dad.day===200}finally{db.close()}});await page.getByRole('button',{name:'Restore previous snapshot'}).click();await page.waitForFunction(async()=>{const db=await DadStorage.open();try{return (await DadStorage.read(db)).dad.day===131}finally{db.close()}});
 for(let width of [320,375,390,430]){await page.setViewportSize({width,height:844});for(let tab of ['today','faith','fitness','tasks','growth']){await nav(page,tab);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),name+' overflow '+tab+' at '+width)}}
 if(name==='chromium'){await page.evaluate(()=>navigator.serviceWorker.ready);await page.waitForFunction(()=>!!navigator.serviceWorker.controller);await context.setOffline(true);await page.reload();await page.getByRole('heading',{name:'Daily routine'}).waitFor();assert.equal((await state(page)).dad.day,131);await context.setOffline(false)}
 assert.deepEqual(errors,[]);console.log('PASS '+name+' browser: migration, faith, ride logging, cycles, autosave, cross-tab, backup/recovery, mobile widths'+(name==='chromium'?', offline reload':''));
 }finally{await browser.close()}
}
(async()=>{for(const [e,n] of [[chromium,'chromium'],[webkit,'webkit']])await check(e,n)})().catch(e=>{console.error(e);process.exit(1)});
