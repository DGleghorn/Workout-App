'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),M=require('../model.js'),T=M.T;
const date='2026-12-29',fresh=()=>M.freshState(date);
const legacy={week:3,logs:{'3.0.0.0':{weight:100,reps:8,done:true}},checks:{legacy:true},weights:[{date:'2024-01-01',lb:200}],cardio:{'3.2.0.ride':{minutes:32,done:true}},warmups:{'3.0.0.warmup':true,'3.2.0.warmup':true,'3.2.1.warmup':true},skips:{},modes:{}};
const dad={day:120,readings:{120:'Psalm 1'},checks:{120:{0:true}},completed:[95,96],routine:{'2024-01-01':{0:true}},tasks:[{id:'task1',name:'Synthetic task',cat:'Family',priority:'High',due:'',done:false}],journal:{'2024-01-01':{morningNote:'Synthetic journal'}}};
test('224 week/day/mode configurations keep stable unique exercise and warmup keys',()=>{
 let total=0;for(let w=1;w<=8;w++)for(let d=0;d<7;d++)for(let m of Object.keys(T.modeLabels)){
 const ex=T.visibleExercises(w,d,m);assert.equal(ex.some(x=>x.kind==='cardio'),m==='cardio'||m==='both');assert.equal(ex.some(x=>x.kind!=='cardio'),m==='strength'||m==='both');
 assert.equal(new Set(ex.map(x=>x.id)).size,ex.length);const moves=T.warmupPlan(d,m).flatMap(g=>g.moves);assert(moves.length);assert.equal(new Set(moves.map(x=>x[0])).size,moves.length);total++;
 }assert.equal(total,224);
});
test('legacy v2.1 workout, warm-up, weight, faith, task, journal history migrates without remapping unknown dates',()=>{
 const s=M.migrate(JSON.stringify(legacy),JSON.stringify(dad),date),c=s.cycles[0];assert(c.legacy);assert.equal(c.startDate,null);assert.equal(c.logs['3.0.0.0'].weight,100);assert.deepEqual(c.cardio,legacy.cardio);assert.deepEqual(c.warmups,legacy.warmups);assert.deepEqual(s.weights,legacy.weights);assert.deepEqual(s.dad.tasks,dad.tasks);assert.deepEqual(s.dad.journal,dad.journal);assert.equal(s.dad.day,120);assert.deepEqual(s.dad.completed,[95,96]);assert.equal(M.position(M.active(s),date).w,3);assert.notEqual(s.activeCycle,c.id);assert.deepEqual(M.normalizeState(s),s);
});
test('known live legacy calendar remains active; older history is archived and new cycle begins',()=>{
 let s=M.migrate(JSON.stringify({...legacy,startDate:'2026-12-14'}),null,date);assert.equal(s.activeCycle,'legacy-1');assert.equal(M.position(M.active(s),date).w,3);
 s=M.migrate(JSON.stringify({...legacy,startDate:'2025-01-06'}),null,date);assert.notEqual(s.activeCycle,'legacy-1');assert.equal(M.position(M.active(s),date).w,1);assert.equal(s.cycles[0].cardio['3.2.0.ride'].done,true);
});
test('rollover at week nine creates fresh independent cycle, no duplicate completion',()=>{
 let s=fresh(),c=M.active(s),end=M.addDays(c.startDate,55),next=M.addDays(c.startDate,56);assert.equal(M.position(c,end).w,8);M.setMode(c,8,0,'cardio');M.updateRide(c,8,0,'5','minutes',20);M.updateRide(c,8,0,'5','done',true);let previous=M.clone(c);assert(M.ensureToday(s,next));assert.equal(M.position(M.active(s),next).w,1);assert.deepEqual(s.cycles[0],previous);assert.equal(M.session(M.active(s),1,0).done,0);assert.equal(M.workoutMetrics(s).rides,1);assert(!M.ensureToday(s,next));
});
test('realignment with logged records creates an archive instead of moving history',()=>{
 let s=fresh(),c=M.active(s);M.setMode(c,1,1,'cardio');M.updateRide(c,1,1,'5','minutes',20);M.updateRide(c,1,1,'5','done',true);const snap=M.clone(c);assert(M.align(s,date,4));assert.equal(M.position(M.active(s),date).w,4);assert.deepEqual(s.cycles[0],snap);assert.equal(M.workoutMetrics(s).rides,1);assert(M.workoutCompleteOn(s,date));
});
test('day arithmetic handles DST, leap day and year boundary without reuse',()=>{
 assert.equal(M.addDays('2024-02-28',1),'2024-02-29');assert.equal(M.addDays('2026-12-31',1),'2027-01-01');assert.equal(M.dayDiff('2026-03-09','2026-03-02'),7);assert.equal(M.monday('2026-11-01'),'2026-10-26');assert(!M.isDate('2026-02-30'));
});
test('ride logs stay after mode switch; history metric does not drop; skip cannot conflict',()=>{
 const s=fresh(),c=M.active(s);M.setMode(c,1,0,'cardio');M.updateRide(c,1,0,'5','minutes',25);M.updateRide(c,1,0,'5','resistance',42);M.updateRide(c,1,0,'5','cadence',89);M.updateRide(c,1,0,'5','done',true);assert.equal(M.session(c,1,0).complete,true);assert.equal(M.workoutMetrics(s).rides,1);M.setMode(c,1,0,'both');assert.equal(M.workoutMetrics(s).rides,1);assert.equal(M.workoutMetrics(s).days,1);assert.throws(()=>M.setSkip(c,1,0,'5',true),/Uncheck completion/);M.updateRide(c,1,0,'5','done',false);M.setSkip(c,1,0,'5',true);M.updateRide(c,1,0,'5','done',true);assert.equal(c.skips['1.0.5.skip'],false);assert.equal(c.cardio['1.0.5.ride'].resistance,42);
});
test('invalid numeric fields and incomplete sets cannot be marked complete; clearing invalidates completion',()=>{
 const c=M.active(fresh());assert.throws(()=>M.updateSet(c,1,0,'0',0,'done',true),/Enter weight/);assert.throws(()=>M.updateSet(c,1,0,'0',0,'weight',-1),/Invalid/);M.updateSet(c,1,0,'0',0,'weight',100);M.updateSet(c,1,0,'0',0,'reps',8);M.updateSet(c,1,0,'0',0,'done',true);M.updateSet(c,1,0,'0',0,'reps','');assert.equal(c.logs['1.0.0.0'].done,false);
 assert.throws(()=>M.updateRide(c,1,0,'5','done',true),/duration/);assert.throws(()=>M.updateRide(c,1,0,'5','cadence',201),/Invalid/);
});
test('timed side plank logs seconds, not an invented weight',()=>{const c=M.active(fresh());const exercise=T.exercises(1,2).find(x=>x.name==='Side Plank');assert.equal(exercise.kind,'timed');M.updateSet(c,1,2,exercise.id,0,'reps',45);M.updateSet(c,1,2,exercise.id,0,'done',true);assert.equal(c.logs['1.2.'+exercise.id+'.0'].done,true)});
test('corrupt and markup-injected backup values rejected before mutation',()=>{
 const s=fresh(),original=M.clone(s);let bad={schema:3,state:M.clone(s)};bad.state.cycles[0].logs['1.0.0.0']={weight:'"><span>inert marker</span>',reps:8,done:true};assert.throws(()=>M.importBackup(bad,s,date),/invalid weight/i);assert.deepEqual(s,original);
 assert.throws(()=>M.importBackup({version:2,data:{...legacy,week:2.5}},s,date),/Invalid legacy program week/);
 assert.throws(()=>M.importBackup({version:2,data:{}},s,date),/Invalid legacy fitness/);
 assert.throws(()=>M.migrate(null,JSON.stringify({...dad,tasks:null}),date),/Invalid task list/);
 let malformed=M.clone(s);malformed.cycles[0].modes['1.0']='__proto__';assert.throws(()=>M.normalizeState(malformed),/Invalid workout choice/);
});
test('old workout backup import adds archive, keeps current tasks and weight conflicts',()=>{
 let s=fresh();s.dad.tasks=dad.tasks;s.weights=[{date:'2024-01-01',lb:210}];const n=M.importBackup({version:2,data:legacy},s,date);assert.equal(n.cycles.length,2);assert.equal(n.activeCycle,s.activeCycle);assert.deepEqual(n.dad.tasks,dad.tasks);assert.equal(n.weights[0].lb,210);assert.equal(n.cycles[1].logs['3.0.0.0'].weight,100);assert.deepEqual(M.normalizeState(n),n);
});
test('reading position independent from completion; Day 365 reaches 365/365; editing resets completion',()=>{
 const d=M.emptyDad();d.day=365;for(let i=1;i<365;i++)d.completed.push(i);assert.equal(d.completed.length,364);assert.throws(()=>M.completeReading(d,date),/Confirm/);M.checkReading(d,0,true);M.checkReading(d,1,true);assert(M.completeReading(d,date));assert.equal(d.completed.length,365);assert.equal(d.day,365);assert.equal(d.completionDates[365],date);assert(!M.completeReading(d,date));M.editReading(d,'Revelation 22');assert.equal(d.completed.length,364);assert(!d.completionDates[365]);assert.deepEqual(d.checks[365],{});
});
test('daily routine derives reading, journal and cardio completion but does not count incomplete activities',()=>{
 const s=fresh(),d=s.dad,c=M.active(s);d.day=98;M.checkReading(d,0,true);M.checkReading(d,1,true);M.completeReading(d,date);M.patchJournal(d,date,'morningMood','Good');M.patchJournal(d,date,'gratitude','Synthetic gratitude');M.setMode(c,1,1,'cardio');M.updateRide(c,1,1,'5','minutes',20);assert.deepEqual(M.routineStatus(s,date),[true,true,false,false,false]);M.updateRide(c,1,1,'5','done',true);assert.deepEqual(M.routineStatus(s,date),[true,true,true,false,false]);assert.equal(M.moodWeek(d,date).find(x=>x.date===date).morning,'Good');
});
test('journal partial updates do not erase other fields; backup round-trip',()=>{let s=fresh();M.patchJournal(s.dad,date,'morningNote','draft');M.patchJournal(s.dad,date,'role','Father');M.patchJournal(s.dad,date,'eveningMood','Neutral');assert.equal(s.dad.journal[date].morningNote,'draft');assert.deepEqual(M.importBackup({schema:3,state:JSON.parse(JSON.stringify(s))},fresh(),date),s)});
