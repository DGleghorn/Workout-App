'use strict';
(function(root){
const base=[
{day:"Monday",focus:"Chest + Quads",ex:[["BB Bench Press",4,"6–10"],["Bulgarian Split Squat",3,"8–12/leg"],["Incline DB Press",3,"10–15"],["Goblet Squat",3,"12–18"],["Standing Calf Raise",3,"12–20"]]},
{day:"Tuesday",focus:"Back + Biceps",ex:[["Pull-ups",4,"5–10"],["Incline Bench-Supported DB Row",3,"10–15"],["Chin-ups",2,"6–10"],["DB Curl",3,"10–15"],["Hammer Curl",2,"12–15"]]},
{day:"Wednesday",focus:"Peloton + Core",ex:[["Peloton Zone 2",1,"30–35 min"],["Hanging Knee Raise",2,"10–15"],["Side Plank",2,"30–45 sec/side"],["Dead Bug",2,"10/side"]]},
{day:"Thursday",focus:"Shoulders + Triceps + Chest",ex:[["DB Shoulder Press",3,"8–12"],["DB Lateral Raise",3,"12–20"],["Incline DB Press",2,"10–15"],["Overhead DB Triceps Extension",2,"10–15"],["Close-grip Push-ups",2,"Near failure"],["DB Rear Delt Fly",2,"15–20"]]},
{day:"Friday",focus:"Hamstrings + Glutes + Back",ex:[["BB Romanian Deadlift",4,"8–12"],["Sliding Hamstring Curl",3,"8–15"],["DB Hip Thrust",3,"12–20"],["1-arm DB Row",2,"12–15/side"],["Single-leg Calf Raise",3,"12–20"],["Reverse Crunch",2,"12–20"]]},
{day:"Saturday",focus:"Peloton Conditioning",ex:[["Peloton Intervals",1,"30 min"]]},
{day:"Sunday",focus:"Recovery",ex:[]}
];
const warmups=[
{time:"4–5 min",moves:[["Jumping jacks","30 sec"],["Arm circles and shoulder swings","30 sec"],["Bodyweight squats","15 reps"],["Alternating lunges","8 per leg"],["Light BB bench warm-up sets","1–2 sets; ramp up gradually"]]},
{time:"3–5 min",moves:[["March or jumping jacks","30 sec"],["Arm swings","30 sec"],["Scapular pull-ups","8 reps"],["Standing torso rotations","10 per side"],["Light DB rows","12 reps"]]},
{time:"4–5 min",moves:[["Easy Peloton pedaling","3 min"],["Standing torso rotations","10 per side"],["Cat-cow","8 reps"]]},
{time:"4–5 min",moves:[["Arm circles","30 sec"],["Shoulder swings","30 sec"],["Wall slides","10 reps"],["Light DB shoulder presses","12 reps"],["Easy push-ups","8 reps"]]},
{time:"4–5 min",moves:[["March or jumping jacks","30 sec"],["Standing hip hinges","12 reps"],["Leg swings","10 per leg"],["Glute bridges","12 reps"],["Light RDL warm-up set","10 reps"]]},
{time:"5 min",moves:[["Easy Peloton pedaling","3 min"],["Gradually increase cadence","2 min"]]},
{time:"Optional",moves:[["Easy walk","Optional"],["Gentle shoulder and hip mobility","Optional"]]}
];
const swaps=[{},
{"Incline DB Press":"Incline DB Press (3-sec lowering)","Goblet Squat":"Goblet Squat (pause)","Incline Bench-Supported DB Row":"Incline Bench-Supported DB Row (pause)","DB Curl":"Alternating DB Curl","DB Shoulder Press":"Arnold Press","Overhead DB Triceps Extension":"DB Skull Crusher","BB Romanian Deadlift":"BB Romanian Deadlift (3-sec lowering)","DB Hip Thrust":"Single-leg Hip Thrust"},
{"Incline DB Press":"DB Floor Press","Goblet Squat":"Front-foot Elevated Split Squat","Incline Bench-Supported DB Row":"1-arm DB Row","Hammer Curl":"Cross-body Hammer Curl","DB Lateral Raise":"DB Lateral Raise (pause)","Sliding Hamstring Curl":"Sliding Hamstring Curl (slow eccentric)"}
];
const rotations=[0,1,2,1,0,2,1,0];
const phases=["Baseline · 2–3 reps in reserve","Build · 2 reps in reserve","Build · 1–2 reps in reserve","Build · 1–2 reps in reserve","Deload · reduce sets by ~40%; easy cardio","Rebuild · 1–2 reps in reserve","Push · last set ~1 rep in reserve","Benchmark · compare strength with Week 1"];

const optionalStrength=[['Bodyweight Squat',2,'10–12'],['Incline Push-ups',2,'8–12'],['Dead Bug',2,'10/side']];
const defaultModes=['strength','strength','both','strength','strength','cardio','recovery'];
const modeLabels={cardio:'Cardio only',strength:'Strength only',both:'Cardio + strength',recovery:'Recovery'};
const isCardio=name=>name.startsWith('Peloton');
const exercises=(w,d)=>{let list=base[d].ex.slice();if(!list.some(([n])=>isCardio(n)))list.push(['Peloton Steady Ride',1,'20 min']);if(!list.some(([n])=>!isCardio(n)))list.push(...optionalStrength);return list.map(([n,s,r],i)=>({id:String(i),name:w===5&&n==='Peloton Intervals'?'Peloton Easy Zone 2':swaps[rotations[w-1]][n]||n,sets:w===5?Math.max(1,Math.ceil(s*.6)):s,target:w===5&&n==='Peloton Intervals'?'25–30 min':r,kind:isCardio(n)?'cardio':n==='Side Plank'?'timed':'strength'}))};
const visibleExercises=(w,d,mode)=>exercises(w,d).filter(x=>mode==='both'||(mode==='cardio'&&x.kind==='cardio')||(mode==='strength'&&x.kind!=='cardio'));
const sessionTitle=(d,mode)=>{let strength=({2:'Core',5:'Light strength',6:'Light strength'})[d]||base[d].focus;return mode==='cardio'?'Peloton':mode==='strength'?strength:mode==='both'?strength+' + Peloton':'Recovery'};
function warmupPlan(d,mode){
 let strength=mode==='strength'||mode==='both',ride=mode==='cardio'||mode==='both',groups=[];
 const original=indices=>indices.map(i=>[String(i),...warmups[d].moves[i]]);
 if(ride){const moves=d===2?[[String(0),...warmups[d].moves[0]],['ride-ramp','Gradually build cadence','2 min']]:d===5?original([0,1]):[['ride-easy','Easy Peloton pedaling','3 min'],['ride-ramp','Gradually build cadence','2 min']];groups.push({title:'Cardio warm-up · 5 min',moves})}
 if(strength){let moves=d===2?original([1,2]).concat([['core-brace','Dead bug rehearsal','5 slow reps per side']]):d>=5?[['strength-march','Easy march','60 sec'],['strength-mobility','Arm circles and hip hinges','10 each'],['strength-squat','Easy bodyweight squats','8 reps'],['strength-push','Wall or incline push-ups','6–8 reps']]:original(warmups[d].moves.map((_,i)=>i));groups.push({title:d===2?'Core warm-up · 3–4 min':'Strength warm-up · '+(d>=5?'3–5 min':warmups[d].time),moves})}
 if(mode==='recovery')groups.push({title:'Optional recovery mobility',moves:d===6?original([0,1]):[['recovery-walk','Easy walk','5 min, optional'],['recovery-mobility','Gentle shoulder and hip mobility','Optional']]});
 return groups;
}
const api={base,phases,defaultModes,modeLabels,isCardio,exercises,visibleExercises,sessionTitle,warmupPlan};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.DadTraining=api;
})(typeof globalThis!=='undefined'?globalThis:this);
