const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');
const script=source.match(/<script>([\s\S]*)<\/script>/)[1];
const workout={week:3,logs:{'3.0.0.0':{weight:100,reps:8,done:true}},checks:{legacy:true},weights:[{date:'2024-01-01',lb:200}],cardio:{'3.2.0.ride':{minutes:32,done:true}},warmups:{'3.0.0.warmup':true,'3.2.0.warmup':true,'3.2.1.warmup':true},skips:{}};
const dad={day:120,readings:{120:'Psalm 1'},checks:{120:{0:true}},completed:[95,96],routine:{'2024-01-01':{0:true}},tasks:[{id:'1',name:'Family time',cat:'Family',priority:'High',due:'',done:false}],journal:{'2024-01-01':{morningNote:'Legacy journal'}}};
const stored=new Map([['leanstrong.v1',JSON.stringify(workout)],['dadapp.v2',JSON.stringify(dad)]]);
class Element{
 constructor(id){this.id=id;this.innerHTML='';this.textContent='';this.value='';this.dataset={};this.style={};this.classList={toggle(){},contains(){return false}};this.details={open:true};}
 querySelector(q){return q==='details'?this.details:null}
 querySelectorAll(){return []}
}
const elements=new Map([...source.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new Element(m[1])]));
const ctx={document:{getElementById:id=>{assert(elements.has(id),'Missing element #'+id);return elements.get(id)},querySelectorAll:()=>[],addEventListener(){}},window:{scrollTo(){}},navigator:{},localStorage:{getItem:k=>stored.get(k),setItem:(k,v)=>stored.set(k,v)},alert(){},confirm:()=>true,console,Date,URL,Blob,setTimeout};
vm.createContext(ctx);vm.runInContext(script,ctx);
function run(js){return vm.runInContext(js,ctx)}
function obj(js){return JSON.parse(JSON.stringify(run(js)))}
const html=id=>elements.get(id).innerHTML;
assert.equal(run('dad.day'),120);
run("changeReadingDay(135,'timelineMessage'); moveReading(-1,'timelineMessage')");
assert.equal(run('dad.day'),134);
assert.deepEqual(obj('dad.completed'),dad.completed);assert.deepEqual(obj('dad.journal'),dad.journal);assert.deepEqual(obj('dad.tasks'),dad.tasks);
run("changeReadingDay(120,'timelineMessage')");
assert.equal(elements.get('readingInput').value,'Psalm 1');
assert.match(html('readingChecks'),/data-read="0" checked/);
assert.equal(run("changeReadingDay(0,'timelineMessage')"),false);
assert.equal(run('dad.day'),120);
assert.equal(run('alignCurrentWeek(3)'),true);
assert.equal(run('calendarWeek()'),3);
assert.equal(run('weekFromStart()'),3);
assert.equal(run("new Date(data.startDate+'T12:00:00').getDay()"),1);
run('day=0;renderWeekly()');
assert.equal(run('getMode(3,0)'), 'strength');
assert.match(html('weeklyContent'),/BB Bench Press/);
assert.match(html('weeklyContent'),/data-log="3.0.0.0" data-field="weight" value="100"/);
assert.match(html('weeklyWarmup'),/data-warmup="0" checked/);
run("data.modes['3.0']='cardio';renderWeekly()");
assert.doesNotMatch(html('weeklyContent'),/BB Bench Press/);
assert.match(html('weeklyContent'),/Peloton Steady Ride/);
assert.match(html('weeklyContent'),/data-ride="3.0.5.ride"/);
assert.match(html('weeklyWarmup'),/Easy Peloton pedaling/);
run("data.cardio['3.0.5.ride']={minutes:20,done:true};data.warmups[key(3,0,'ride-easy','warmup')]=true;data.modes['3.0']='both';renderWeekly();save()");
assert.match(html('weeklyContent'),/BB Bench Press/);
assert.match(html('weeklyContent'),/data-ride="3.0.5.ride" data-field="done" checked/);
assert.match(html('weeklyWarmup'),/data-warmup="ride-easy" checked/);
run("data.modes['3.0']='recovery';renderWeekly()");
assert.doesNotMatch(html('weeklyContent'),/class="logexercise"/);
assert.match(html('weeklyWarmup'),/Optional recovery mobility/);
run("day=2;renderWeekly()");assert.match(html('weeklyContent'),/data-ride="3.2.0.ride" data-field="minutes" value="32"/);
assert.match(html('weeklyWarmup'),/data-warmup="0" checked/);
assert.match(html('weeklyWarmup'),/data-warmup="1" checked/);
for(let w=1;w<=8;w++)for(let d=0;d<7;d++)for(let mode of ['cardio','strength','both','recovery']){
 run(`week=${w};day=${d};data.modes[modeKey(week,day)]='${mode}';renderWeekly();`);
 const ex=obj('selectedExercises(week,day)'),ride=ex.some(x=>x.n.startsWith('Peloton')),strength=ex.some(x=>!x.n.startsWith('Peloton'));
 assert.equal(ride,['cardio','both'].includes(mode));assert.equal(strength,['strength','both'].includes(mode));
 assert(obj('warmupPlan(week,day)').flatMap(x=>x.moves).length>0);
 assert.equal(new Set(ex.map(x=>x.i)).size,ex.length);
}
run("alignCurrentWeek(3);week=2;jumpToToday();save()");
assert.equal(run('week'),3);
const fit=JSON.parse(stored.get('leanstrong.v1'));
assert.deepEqual(fit.logs['3.0.0.0'],workout.logs['3.0.0.0']);assert.deepEqual(fit.cardio['3.2.0.ride'],workout.cardio['3.2.0.ride']);assert.deepEqual(fit.weights,workout.weights);assert.equal(fit.warmups['3.0.0.warmup'],true);
assert.equal(fit.cardio['3.0.5.ride'].done,true);
assert.match(html('homeMode'),/Workout type/);
assert.equal(run("data.startDate='2020-01-06';weekFromStart()"),8);
assert.equal(run("data.startDate='2099-01-05';weekFromStart()"),1);
const ids=[...source.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size,'Duplicate HTML IDs');
console.log('PASS: startup, 224 week/day/mode combinations, all warmups, legacy ID preservation, timeline alignment and rewind, storage preservation, bounded weeks, unique HTML IDs');
