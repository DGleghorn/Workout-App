'use strict';
(function(root){
const T=typeof module!=='undefined'&&module.exports?require('./training.js'):root.DadTraining;
const SCHEMA=3, DAY=86400000, LEGACY_FIT='leanstrong.v1',LEGACY_DAD='dadapp.v2';
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k), obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x), clone=x=>JSON.parse(JSON.stringify(x));
const fail=msg=>{throw new Error(msg)};
const assert=(condition,msg)=>{if(!condition)fail(msg);};
const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
function isDate(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const t=Date.parse(s+'T00:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s}
const ordinal=s=>{assert(isDate(s),'Invalid calendar date');return Date.parse(s+'T00:00:00Z')/DAY};
const addDays=(s,n)=>new Date((ordinal(s)+n)*DAY).toISOString().slice(0,10);
const dayOf=s=>(new Date(ordinal(s)*DAY).getUTCDay()+6)%7;
const monday=s=>addDays(s,-dayOf(s));
const dayDiff=(a,b)=>ordinal(a)-ordinal(b);
const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const num=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const str=(v,max)=>typeof v==='string'&&v.length<=max;
const truth=v=>typeof v==='boolean';
const safeId=s=>str(s,96)&&/^[a-zA-Z0-9_-]+$/.test(s)&&!['__proto__','constructor','prototype'].includes(s);
const planKey=k=>/^([1-9]|[1-9]\d|[12]\d\d|3[0-5]\d|36[0-5])$/.test(k);
const slotKey=k=>/^[1-8]\.[0-6]$/.test(k);
const exKey=(w,d,i)=>`${w}.${d}.${i}`;
const logKey=(w,d,i,j)=>`${exKey(w,d,i)}.${j}`;
const slot=(w,d)=>`${w}.${d}`;
const modeValid=v=>typeof v==='string'&&own(T.modeLabels,v);
const moods=['Great','Good','Neutral','Low','Struggling'];
const roles=['Son of God','Husband','Father','Son','Brother','Friend','Co-worker'];
const cats=['Personal','Family','Home','Work','Projects','Faith','Health'];
const rolePrompts={
 'Son of God':['Spend unhurried time in prayer.','Notice one gift from God today.','Choose patience when plans change.','Pray for someone by name.','Practice gratitude before checking your phone.','Put one teaching from your reading into practice.','Make space for quiet reflection.'],
 Husband:['Ask how you can support your wife today.','Thank your wife for something specific.','Give her your full attention during a conversation.','Handle one task without being asked.','Make time to laugh together.','Check in about what is weighing on her.','Plan a small moment of connection.'],
 Father:['Give your children distraction-free attention.','Ask a curious question and really listen.','Model an apology when you make a mistake.','Encourage effort rather than results.','Share a small moment outdoors.','Read or play together.','Tell your children something you appreciate about them.'],
 Son:['Check in with your parents.','Share a memory you appreciate.','Ask how their day is going.','Offer help with a practical task.','Say thank you for something specific.','Make time for a call or visit.','Pray for your family.'],
 Brother:['Reach out to your sibling.','Ask about something important to them.','Share a genuine word of encouragement.','Offer support without trying to solve everything.','Make time for a call.','Recall a good shared memory.','Check in without an agenda.'],
 Friend:['Reach out to a friend you miss.','Remember something a friend mentioned.','Offer a listening ear.','Send a genuine encouraging message.','Invite a friend to spend time together.','Celebrate someone else’s success.','Follow through on a promise.'],
 'Co-worker':['Help a colleague with one practical task.','Give credit for someone’s work.','Listen before responding in a meeting.','Clarify one next step for your team.','Offer encouragement without expectation.','Keep a commitment you made.','Leave room for a different perspective.']
};
const studyPrompts=[
 ['Observe','What happens in the passage? Who is involved, and what changes?'],
 ['Context','What happened before this passage? What do its setting and audience help you understand?'],
 ['Character','What does this passage reveal about God or the people involved?'],
 ['Connection','How does this passage connect with themes you have noticed elsewhere in Scripture?'],
 ['Application','What is one practical response you can take today?'],
 ['Prayer','What can you thank God for or bring before Him in prayer?'],
 ['Reflect','What question do you want to investigate rather than assume an answer to?']
];
function validateMap(input,name,keyCheck,convert,max=100000){
 assert(obj(input),name+' must be an object');const entries=Object.entries(input);assert(entries.length<=max,name+' has too many entries');const out={};for(const [k,v] of entries){assert(keyCheck(k),name+' contains an invalid key');out[k]=convert(v,k)}return out;
}
const booleanMap=(value,name,keyCheck,max)=>validateMap(value,name,keyCheck,v=>{assert(truth(v),name+' contains an invalid checkbox');return v},max);
function fields(x,spec,label){assert(obj(x),label+' must be an object');const out={};for(const [k,check] of Object.entries(spec)){if(own(x,k)){assert(check(x[k]),label+' contains invalid '+k);out[k]=x[k]}}return out}
const numeric=(min,max)=>v=>v===''||num(v,min,max);
function normalizeLogs(x){return validateMap(x,'Strength logs',k=>/^[1-8]\.[0-6]\.\d{1,2}\.\d{1,2}$/.test(k),(v,k)=>{const [w,d,i,j]=k.split('.').map(Number),e=T.exercises(w,d)[i];assert(e&&e.kind!=='cardio'&&j<e.sets,'Strength log refers to an unknown set');const row=fields(v,{weight:numeric(0,1500),reps:numeric(0,e.kind==='timed'?3600:500),done:truth},'Strength log');if(row.done&&!validSet(row,e))row.done=false;return row})}
function normalizeRides(x){return validateMap(x,'Cardio logs',k=>/^[1-8]\.[0-6]\.\d{1,2}\.ride$/.test(k),(v,k)=>{const [w,d,i]=k.split('.').map(Number);assert(T.exercises(w,d)[i]?.kind==='cardio','Cardio log refers to an unknown exercise');let row=fields(v,{minutes:numeric(0,600),distance:numeric(0,200),rpe:numeric(1,10),resistance:numeric(0,100),cadence:numeric(0,200),done:truth},'Cardio log');if(row.done&&!num(row.minutes,0.001,600))row.done=false;return row})}
function normalizeWeights(arr){assert(Array.isArray(arr)&&arr.length<=50000,'Invalid weigh-in list');const map=new Map();for(const x of arr){assert(obj(x)&&isDate(x.date)&&num(x.lb,80,700),'Invalid weigh-in');map.set(x.date,{date:x.date,lb:x.lb})}return [...map.values()].sort((a,b)=>a.date.localeCompare(b.date))}
function emptyCycle(id,startDate,label='Training cycle'){return {id,startDate,label,legacy:false,logs:{},cardio:{},skips:{},warmups:{},modes:{},recovery:{}}}
function normalizeCycle(x){assert(obj(x)&&safeId(x.id)&&str(x.label,100)&&(x.startDate===null||(isDate(x.startDate)&&dayOf(x.startDate)===0)),'Invalid training cycle');
 const c=emptyCycle(x.id,x.startDate,x.label);c.legacy=x.legacy===true;c.logs=normalizeLogs(x.logs);c.cardio=normalizeRides(x.cardio);
 c.skips=booleanMap(x.skips,'Exercise skips',k=>/^[1-8]\.[0-6]\.\d{1,2}\.skip$/.test(k));
 c.warmups=booleanMap(x.warmups,'Warm-ups',k=>/^[1-8]\.[0-6]\.[a-zA-Z0-9-]+\.warmup$/.test(k));
 c.modes=validateMap(x.modes,'Workout choices',slotKey,v=>{assert(modeValid(v),'Invalid workout choice');return v});
 c.recovery=booleanMap(x.recovery??{},'Recovery logs',slotKey);
 // A historically completed exercise should not also be skipped. Keep actual set/ride results.
 for(const k of Object.keys(c.skips)){const [w,d,i]=k.split('.').map(Number),e=T.exercises(w,d)[i];if(c.skips[k]&&e&&rawExerciseDone(c,w,d,e))c.skips[k]=false}
 return c;
}
function emptyDad(){return {day:96,readings:{96:'2 Samuel 4–7'},checks:{},completed:[],completionDates:{},routine:{},tasks:[],journal:{},study:{}}}
const journalFields={morningMood:v=>v===''||moods.includes(v),eveningMood:v=>v===''||moods.includes(v),role:v=>v===''||roles.includes(v),morningNote:v=>str(v,20000),eveningNote:v=>str(v,20000),gratitude:v=>str(v,10000)};
function normalizeDad(x){
 assert(obj(x)&&int(x.day,1,365),'Invalid reading position');const d=emptyDad();d.day=x.day;
 d.readings=validateMap(x.readings,'Reading references',planKey,v=>{assert(str(v,2000),'Invalid reading references');return v},365);
 d.checks=validateMap(x.checks,'Reading checks',planKey,v=>booleanMap(v,'Reading items',k=>/^\d{1,3}$/.test(k),1000),365);
 assert(Array.isArray(x.completed)&&x.completed.length<=5000&&x.completed.every(v=>int(v,1,365)),'Invalid reading completion history');d.completed=[...new Set(x.completed)].sort((a,b)=>a-b);
 d.completionDates=validateMap(x.completionDates??{},'Reading completion dates',planKey,v=>{assert(isDate(v),'Invalid reading date');return v},365);
 for(const k of Object.keys(d.completionDates))if(!d.completed.includes(Number(k)))delete d.completionDates[k];
 d.routine=validateMap(x.routine,'Daily routine',isDate,v=>booleanMap(v,'Routine checks',k=>/^[0-4]$/.test(k),5),50000);
 assert(Array.isArray(x.tasks)&&x.tasks.length<=50000,'Invalid task list');const ids=new Set();
 d.tasks=x.tasks.map(t=>{assert(obj(t)&&safeId(t.id)&&!ids.has(t.id)&&str(t.name,200)&&t.name.trim()&&cats.includes(t.cat)&&['Normal','High'].includes(t.priority)&&(t.due===''||isDate(t.due))&&truth(t.done),'Invalid task');ids.add(t.id);return {id:t.id,name:t.name.trim(),cat:t.cat,priority:t.priority,due:t.due,done:t.done}});
 d.journal=validateMap(x.journal,'Journal',isDate,v=>fields(v,journalFields,'Journal entry'),50000);
 d.study=validateMap(x.study??{},'Study notes',planKey,v=>{assert(str(v,20000),'Invalid study note');return v},365);
 return d;
}
function normalizeState(x){
 assert(obj(x)&&x.schema===SCHEMA&&int(x.rev,0,Number.MAX_SAFE_INTEGER),'Unsupported Dad App data format');
 assert(Array.isArray(x.cycles)&&x.cycles.length>=1&&x.cycles.length<=2000,'Invalid cycle list');
 const cycles=x.cycles.map(normalizeCycle),ids=new Set(cycles.map(c=>c.id));
 assert(ids.size===cycles.length&&ids.has(x.activeCycle)&&cycles.find(c=>c.id===x.activeCycle).startDate!==null,'Invalid active training cycle');
 return {schema:SCHEMA,rev:x.rev,activeCycle:x.activeCycle,cycles,weights:normalizeWeights(x.weights),dad:normalizeDad(x.dad)};
}
function hasActivity(c){return Object.keys(c.logs).length+Object.keys(c.cardio).length+Object.keys(c.warmups).length+Object.keys(c.skips).length+Object.keys(c.modes).length+Object.keys(c.recovery).length>0}
function nextId(s){let i=s.cycles.length+1;while(s.cycles.some(x=>x.id==='cycle-'+i))i++;return 'cycle-'+i}
function createCycle(s,date,week=1){assert(int(week,1,8)&&isDate(date),'Invalid training alignment');let id=nextId(s),start=addDays(monday(date),-(week-1)*7),c=emptyCycle(id,start,'Cycle '+(s.cycles.filter(x=>!x.legacy).length+1));s.cycles.push(c);s.activeCycle=id;return c}
function freshState(today){const s={schema:SCHEMA,rev:0,activeCycle:null,cycles:[],weights:[],dad:emptyDad()};createCycle(s,today);return s}
function active(s){return s.cycles.find(c=>c.id===s.activeCycle)}
function cycleById(s,id){const c=s.cycles.find(c=>c.id===id);assert(c,'Training cycle no longer exists');return c}
function position(c,date){if(!c.startDate)return null;const n=dayDiff(date,c.startDate);return n>=0&&n<56?{w:Math.floor(n/7)+1,d:n%7}:null}
function cycleDate(c,w,d){return c.startDate?addDays(c.startDate,(w-1)*7+d):null}
function ensureToday(s,date){const c=active(s);if(position(c,date))return false;if(dayDiff(date,c.startDate)<0)return false;createCycle(s,date);return true}
function align(s,date,w){const c=active(s);if(position(c,date)?.w===w)return false;if(!hasActivity(c)&&!c.legacy){c.startDate=addDays(monday(date),-(w-1)*7);return true}createCycle(s,date,w);return true}
function parseLegacy(raw,name){if(raw===null||raw===undefined||raw==='')return null;try{const x=JSON.parse(raw);assert(obj(x),'Invalid '+name+' storage');return x}catch(e){fail(name+' history could not be read. Export recovery data before making changes.')}}
function legacyFitness(x,id='legacy-1'){
 assert(obj(x),'Invalid legacy fitness backup');assert(!own(x,'week')||int(x.week,1,8),'Invalid legacy program week');const c=emptyCycle(id,null,'Imported v2.1 history');c.legacy=true;
 if(x.startDate&&isDate(x.startDate)&&dayOf(x.startDate)===0)c.startDate=x.startDate;
 c.logs=x.logs??{};c.cardio=x.cardio??{};c.skips=x.skips??{};c.warmups=x.warmups??{};c.modes=x.modes??{};
 return {cycle:normalizeCycle(c),weights:normalizeWeights(x.weights??[]),week:int(x.week,1,8)?x.week:1};
}
function migrate(legacyFit,legacyDad,today){
 const f=parseLegacy(legacyFit,'Fitness'),d=parseLegacy(legacyDad,'Dad App');const s=freshState(today);
 if(d)s.dad=normalizeDad(d);
 if(f){const {cycle,weights,week}=legacyFitness(f);s.weights=weights;if(hasActivity(cycle)||cycle.startDate){s.cycles=[cycle];if(cycle.startDate&&position(cycle,today)){s.activeCycle=cycle.id}else createCycle(s,today,cycle.startDate?1:week)}else if(week!==1){s.cycles[0].startDate=addDays(monday(today),-(week-1)*7)}}
 return normalizeState(s);
}
function mode(c,w,d){return c.modes[slot(w,d)]??T.defaultModes[d]}
function validSet(x,e){if(!x||!x.done||!num(x.reps,0.001,e.kind==='timed'?3600:500))return false;return e.kind==='timed'||num(x.weight,0,1500)}
function rawExerciseDone(c,w,d,e){if(e.kind==='cardio'){const r=c.cardio[exKey(w,d,e.id)+'.ride'];return !!(r&&r.done&&num(r.minutes,0.001,600))}return Array.from({length:e.sets},(_,j)=>validSet(c.logs[logKey(w,d,e.id,j)],e)).every(Boolean)}
function exerciseStatus(c,w,d,e){return rawExerciseDone(c,w,d,e)?'done':c.skips[exKey(w,d,e.id)+'.skip']?'skipped':'pending'}
function session(c,w,d){const m=mode(c,w,d),ex=T.visibleExercises(w,d,m),states=ex.map(e=>exerciseStatus(c,w,d,e)),done=states.filter(x=>x==='done').length,skipped=states.filter(x=>x==='skipped').length;
 return {mode:m,ex,done,skipped,complete:m==='recovery'?!!c.recovery[slot(w,d)]:done>0&&done+skipped===ex.length};
}
function anyActivity(c,w,d){return T.exercises(w,d).some(e=>{if(e.kind==='cardio'){let r=c.cardio[exKey(w,d,e.id)+'.ride'];return !!(r?.done&&num(r.minutes,0.001,600))}return Array.from({length:e.sets},(_,j)=>validSet(c.logs[logKey(w,d,e.id,j)],e)).some(Boolean)})}
function setMode(c,w,d,m){assert(int(w,1,8)&&int(d,0,6)&&modeValid(m),'Invalid workout choice');c.modes[slot(w,d)]=m}
function setSkip(c,w,d,i,skip){const e=T.exercises(w,d)[Number(i)];assert(e,'Invalid exercise');const k=exKey(w,d,i)+'.skip';if(skip&&rawExerciseDone(c,w,d,e))fail('Uncheck completion before skipping this exercise.');c.skips[k]=!!skip}
function updateSet(c,w,d,i,j,field,value){const e=T.exercises(w,d)[Number(i)];assert(e&&e.kind!=='cardio'&&int(j,0,e.sets-1),'Invalid set');const k=logKey(w,d,i,j),x=c.logs[k]??(c.logs[k]={});
 if(field==='done'){assert(truth(value),'Invalid completion');if(value){assert(validSet({...x,done:true},e),e.kind==='timed'?'Enter seconds before completing.':'Enter weight and reps before completing.');c.skips[exKey(w,d,i)+'.skip']=false}x.done=value}
 else {assert(field==='weight'||field==='reps','Invalid field');assert(value===''||num(value,0,field==='weight'?1500:e.kind==='timed'?3600:500),'Invalid set value');x[field]=value;if(x.done&&!validSet(x,e))x.done=false}
}
function updateRide(c,w,d,i,field,value){const e=T.exercises(w,d)[Number(i)];assert(e?.kind==='cardio','Invalid ride');let x=c.cardio[exKey(w,d,i)+'.ride']??(c.cardio[exKey(w,d,i)+'.ride']={});
 if(field==='done'){assert(truth(value),'Invalid completion');if(value){assert(num(x.minutes,0.001,600),'Enter ride duration before completing.');c.skips[exKey(w,d,i)+'.skip']=false}x.done=value}
 else {const limits={minutes:[0,600],distance:[0,200],rpe:[1,10],cadence:[0,200],resistance:[0,100]};assert(own(limits,field)&&(value===''||num(value,...limits[field])),'Invalid cardio value');x[field]=value;if(x.done&&!num(x.minutes,0.001,600))x.done=false}
}
function workoutMetrics(s){let dates=new Set(),rides=0,minutes=0,distance=0;for(const c of s.cycles)for(let w=1;w<=8;w++)for(let d=0;d<7;d++){if(anyActivity(c,w,d))dates.add(cycleDate(c,w,d)??c.id+':'+slot(w,d));for(const e of T.exercises(w,d).filter(e=>e.kind==='cardio')){let r=c.cardio[exKey(w,d,e.id)+'.ride'];if(r?.done&&num(r.minutes,0.001,600)){rides++;minutes+=r.minutes;if(num(r.distance,0,200))distance+=r.distance}}}return {days:dates.size,rides,minutes,distance}}
function previousBest(s,c,w,d,name){let i=s.cycles.indexOf(c);for(let ci=i;ci>=0;ci--){let ac=s.cycles[ci];for(let pw=ci===i?w:8;pw>=1;pw--)for(let pd=ci===i&&pw===w?d-1:6;pd>=0;pd--){let e=T.exercises(pw,pd).find(e=>e.name===name&&e.kind==='strength');if(e){let best=null;for(let j=0;j<e.sets;j++){let x=ac.logs[logKey(pw,pd,e.id,j)];if(validSet(x,e)&&(!best||x.weight>best.weight||x.weight===best.weight&&x.reps>best.reps))best=x}if(best)return {...best,label:ac.label+' · W'+pw}}}}return null}
function strengthTrend(s,name){let out=[];for(const c of s.cycles)for(let w=1;w<=8;w++){let best=null;for(let d=0;d<7;d++){let e=T.exercises(w,d).find(e=>e.name===name&&e.kind==='strength');if(e)for(let j=0;j<e.sets;j++){let x=c.logs[logKey(w,d,e.id,j)];if(validSet(x,e)&&(!best||x.weight>best.weight||x.weight===best.weight&&x.reps>best.reps))best=x}}if(best)out.push({label:c.label+' · W'+w,...best})}return out}
function fitnessToday(s,date){const c=active(s),p=position(c,date);return p?{c,...p,...session(c,p.w,p.d)}:null}
function workoutCompleteOn(s,date){return s.cycles.some(c=>{const p=position(c,date);return !!p&&session(c,p.w,p.d).complete})}
function routineStatus(s,date){const r=s.dad.routine[date]??{},j=s.dad.journal[date]??{};return [!!r[0]||Object.values(s.dad.completionDates).includes(date),!!r[1]||!!(j.morningMood&&(j.morningNote||j.gratitude)),!!r[2]||workoutCompleteOn(s,date),!!r[3],!!r[4]]}
const rolePrompt=(role,date)=>{let p=rolePrompts[role]??rolePrompts['Son of God'];return p[dayOf(date)%p.length]};
const studyPrompt=date=>studyPrompts[dayOf(date)%studyPrompts.length];
const readingUrl=n=>'https://www.bible.com/reading-plans/4820-bibleproject-the-bible/day/'+n;
function readingLabels(d){const r=(d.readings[d.day]??'').trim();if(!r)return ['Devotional / video','Scripture reading'];if(d.day===96&&r==='2 Samuel 4–7')return ['Devotional / video','2 Samuel 4','2 Samuel 5','2 Samuel 6','2 Samuel 7'];return ['Devotional / video',...r.split(/[;\n]+/).map(x=>x.trim()).filter(Boolean)]}
function editReading(d,value){assert(str(value,2000),'Reading references are too long');value=value.trim();if((d.readings[d.day]??'')===value)return false;d.readings[d.day]=value;d.checks[d.day]={};if(d.completed.includes(d.day)){d.completed=d.completed.filter(x=>x!==d.day);delete d.completionDates[d.day]}return true}
function checkReading(d,i,value){const labels=readingLabels(d);assert(int(i,0,labels.length-1)&&truth(value),'Invalid reading check');(d.checks[d.day]??={})[i]=value;if(!value&&d.completed.includes(d.day)){d.completed=d.completed.filter(x=>x!==d.day);delete d.completionDates[d.day]}}
function completeReading(d,date){const n=d.day;if(d.completed.includes(n))return false;assert(readingLabels(d).every((_,i)=>d.checks[n]?.[i]),'Confirm the devotional and scripture reading first.');d.completed.push(n);d.completed.sort((a,b)=>a-b);d.completionDates[n]=date;d.day=Math.min(365,n+1);return true}
function moodWeek(d,today){const start=monday(today);return Array.from({length:7},(_,i)=>{const date=addDays(start,i);return {date,morning:d.journal[date]?.morningMood||'',evening:d.journal[date]?.eveningMood||''}})}
function patchJournal(d,date,field,value){assert(isDate(date)&&own(journalFields,field)&&journalFields[field](value),'Invalid journal entry');(d.journal[date]??={})[field]=value}
function backupKind(x){assert(obj(x),'Backup is not an object');if(x.schema===SCHEMA&&x.state)return 'unified';if([1,2].includes(x.version)&&x.data)return 'fitness';if(x.version===2&&x.dad)return 'dad';fail('Unsupported backup format')}
function importBackup(x,s,today){const type=backupKind(x);if(type==='unified'){let n=normalizeState(x.state);ensureToday(n,today);return n}const n=clone(s);if(type==='dad')n.dad=normalizeDad(x.dad);else{assert(obj(x.data)&&obj(x.data.logs)&&obj(x.data.checks)&&Array.isArray(x.data.weights),'Invalid legacy fitness backup');const id='legacy-'+nextId(n);const {cycle,weights}=legacyFitness(x.data,id);n.cycles.push(cycle);const m=new Map(weights.map(v=>[v.date,v]));for(const row of n.weights)m.set(row.date,row);n.weights=[...m.values()].sort((a,b)=>a.date.localeCompare(b.date))}return normalizeState(n)}
const api={SCHEMA,LEGACY_FIT,LEGACY_DAD,T,own,obj,clone,dateKey,isDate,ordinal,addDays,dayOf,monday,dayDiff,int,num,str,safeId,moods,roles,cats,slot,exKey,logKey,emptyDad,emptyCycle,normalizeState,normalizeDad,legacyFitness,hasActivity,freshState,active,cycleById,position,cycleDate,createCycle,ensureToday,align,migrate,mode,validSet,exerciseStatus,session,anyActivity,setMode,setSkip,updateSet,updateRide,workoutMetrics,previousBest,strengthTrend,fitnessToday,workoutCompleteOn,routineStatus,rolePrompt,studyPrompt,readingUrl,readingLabels,editReading,checkReading,completeReading,moodWeek,patchJournal,backupKind,importBackup};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DadModel=api;
})(typeof globalThis!=='undefined'?globalThis:this);
