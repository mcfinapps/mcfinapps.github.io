// A dispatch stores its route, strength and arrival window once, so a
// retry replays the same assignment. The next sector draws a fresh one.
;(function(G){
'use strict'
const {random,floor,min,atan2}=Math
const pick=xs=>xs[floor(random()*xs.length)]
const tasks={
 hold:{name:'Shelter defence',weight:34},
 lift:{name:'Helicopter rescue',weight:22,route:'air',brief:'briefLift'},
 convoy:{name:'Convoy escort',weight:22,route:'van',brief:'briefConvoy'},
 foot:{name:'Relief on foot',weight:13,route:'foot',brief:'briefFoot'},
 airborne:{name:'Airborne relief',weight:12,route:'air',brief:'briefAir'},
 lifeline:{name:'Lifeline',weight:17,first:'foot'},
 split:{name:'Split rescue',weight:15,first:'convoy'}
}
const callSigns=['Alpha','Bravo','Charlie']
function lanes(site,key){
 const type=tasks[key]
 if(!type?.route)return []
 const exits=[]
 site.goals.forEach(([id,x,y,z,n],goal)=>{
  if((key==='convoy'||key==='lift')&&n<5)return
  const routes=G.lanes[id]?.[type.route]
  if(routes)for(const lane of routes){
   const path=type.route==='van'?lane[1]:lane
   if(path?.length>=4&&path.length%2===0&&
      (type.route!=='van'||lane[0]?.length>=8))exits.push({goal,id,lane})
  }
 })
 return exits
}
// Require a real baked route for both legs before offering a combined
// operation. A large number of lanes at one door shouldn't bias the target.
function pairs(site,key){
 if(site.goals.length<2)return []
 const a=lanes(site,tasks[key].first),b=lanes(site,'lift'),out=[]
 for(let i=0;i<site.goals.length;i++){
  const first=a.filter(x=>x.goal===i)
  if(!first.length)continue
  for(let j=0;j<site.goals.length;j++){
   if((key==='lifeline')!==(i===j))continue
   const second=b.filter(x=>x.goal===j)
   if(second.length)out.push([first,second])
  }
 }
 return out
}
function choices(site){
 return Object.keys(tasks).filter(key=>key==='hold'||(tasks[key].first?pairs(site,key):lanes(site,key)).length)
}
function phase(order,index=0){return order?.legs?.[index]||order}
// Finishing the pickup is only the first objective. Keep the remaining
// condition on screen through the final wave, even after the van leaves.
function holdLine(game){
 const {stats,site,swarm}=game,leg=phase(site.order,stats.assignment?.step)
 const kind=leg?.plan?.kind,story=site.story
 const saved=story?.id==='M06'?'Patient safe':kind==='convoy'?'Van clear':kind==='lift'?'Lift clear':'Team inside'
 const need=story?.hold||1
 const live=swarm.shelters.filter(h=>h.left>0)
 const target=need>1?'two posts':live.length===1?live[0].name:story?.id==='M06'?'either bank':'one shelter'
 return saved+'  /  Hold '+target+' through wave '+stats.stages.length
}
function leg(site,mode,lane,wave){
 const {id,goal,lane:pathData}=lane,where=callSigns[goal]
 const kind=mode==='airborne'?pick(['para','air']):mode
 const reverse=random()<.5,count=4+floor(random()*3)
 const move=kind==='lift'||kind==='convoy',need=site.goals.length===3?2:1
 const path=kind==='convoy'?pathData[0]:pathData
 const offset=kind==='convoy'&&reverse?path.length-2:0
 const [,x,y]=site.goals[goal]
 const heading=atan2(path[offset+1]-y,path[offset]-x)
 return {mode,name:tasks[mode].name,brief:tasks[mode].brief,where,goal,need,move,wave,heading,
  plan:{id,kind,lane:pathData,count,wave,reverse,delay:1.75+random()*3.8,required:true}}
}
function chain(site,mode){
 const task=tasks[mode],[one,two]=pick(pairs(site,mode))
 const first=leg(site,task.first,pick(one),2)
 const next=leg(site,'lift',pick(two),site.goals.length+1)
 const {need,where}=first
 const text=mode==='lifeline'?
  'Get '+need+' relief '+(need===1?'soldier':'soldiers')+' inside '+where+'. Then fly '+need+' out by Black Hawk.':
  'Evacuate '+need+' by road from '+where+', then '+need+' by air from '+next.where+'.'
 return {...first,mode,name:task.name,text,legs:[first,next]}
}
// A retry preserves the event, timing and weather from the same orders.
function dispatch(site,manual='',last=''){
 const order=select(site,manual,last)
 const tier=site.goals.length
 if(tier>1)order.incident={roll:random(),wave:2+floor(random()*tier),delay:2.5+random()*3.5}
 return order
}
function select(site,manual,last){
 const available=choices(site)
 const order=available.includes(manual)?manual:available
  .filter(key=>key!==last&&!(tasks[last]?.first&&tasks[key].first)&&!(last==='foot'&&key==='airborne'||last==='airborne'&&key==='foot'))
  .map(key=>({key,score:-Math.log(1-random())/tasks[key].weight}))
  .sort((a,b)=>a.score-b.score)[0]?.key||'hold'
 const {name,brief}=tasks[order],tier=site.goals.length
 const info={mode:order,name,brief}
 if(order==='hold')return {...info,text:'Keep at least one survivor in shelter through all '+(tier+2)+' waves.'}
 if(tasks[order].first){
  const pair=chain(site,order)
  pair.text+=' Hold one shelter through the final wave.'
  return pair
 }
 const assignment=leg(site,order,pick(lanes(site,order)),2+floor(random()*tier))
 const {need,plan:{kind}}=assignment,people=need===1?'one person':'two people'
 const text=kind==='convoy'?'Escort the van with '+people+' aboard.':
  kind==='lift'?'Protect the pickup. Fly '+people+' out by Black Hawk.':
  'Cover the '+(kind==='foot'?'team on foot':kind==='para'?'parachute drop':'helicopter drop')+'. Get '+(need===1?'one teammate':'two teammates')+' inside.'
 return {...assignment,text:text+' Hold '+(tier===1?'the':'one')+' shelter through the final wave.'}
}
// Black calls are explicit offers. Never deal them from the local bag,
// or let their harder waves leak into the normal call at the same site.
// Each relief operation uses the usual transport, shelter and damage rules.
const black=[
 {id:'B01',index:31,alternate:51,name:'Breakwater',mode:'hold',pay:260,
  brief:'Hold one of the two shelters through five waves. Watch the quays for packed columns. A giant joins wave four.',
  waves:[46,64,92,122,158],special:[0,7,4,0],giants:[4]},
 {id:'B02',pace:1.28,index:18,alternate:32,name:'Closing time',mode:'convoy',pay:295,
  brief:'Fast groups cross the road ahead of the escort.',
  waves:[54,76,108,136,172],special:[1,6,0,6],giants:[4]},
 {id:'B03',index:10,alternate:8,name:'Both banks',mode:'lifeline',pay:335,
  brief:'Check both approaches between pickups.',
  waves:[60,84,119,150,192],special:[9,3,7,5],giants:[3,5]},
 {id:'B04',pace:.87,index:2,alternate:19,name:'Last train',mode:'hold',pay:375,kit:'pulse',salvage:150,
  brief:'Hold at least one post through five waves. Plated groups shield the rush. Expect two giants in the last wave.',
  waves:[68,96,132,165,208],special:[7,4,0,7],giants:[3,4,5,5]},
 {id:'B05',pace:.88,index:35,alternate:50,name:'Tree line',mode:'lift',pay:425,kit:'military',salvage:250,
  brief:'Crawlers lead the rush. Watch for late runners. Switch to thermal along the trees.',
  waves:[74,104,144,182,232],special:[6,1,6,9],giants:[2,3,4,5,5]},
 {id:'B06',pace:.86,index:15,alternate:12,name:'Last bell',mode:'split',pay:480,kit:'forbidden',salvage:400,
  brief:'Watch the roofs while the streets fill.',
  waves:[80,114,155,205,256],special:[2,9,2,1],giants:[2,3,4,4,5,5]}
]
function surge(spec){
 const ranks=spec.waves.map((total,j)=>{
  // Split big arrivals into separate street columns. The scouts, local
  // specialist and two flanks arrive at different points in each push.
  const wave=[],n=j+2,giants=spec.giants.filter(i=>i===j+1).length
  let left=total-giants
  function group(at,type,size){wave.push([at,type,size]);left-=size}
  group(1,0,6+j*2)
  group(3,1,3+j)
  group(6,spec.special[j%4],4+j)
  if(j>0)group(8.7,5,1+j%2)
  if(j>1)group(11.9,spec.special[(j+1)%4],4+j)
  if(j>2)group(14.2,spec.id==='B02'?0:9,4)
  if(j===4)group(16.6,4,2)
  if(spec.id==='B04'&&j>1)group(18.5,7,3+j)
  // At the lake, staggered runners trail the main pack under the trees.
  if(spec.id==='B05'&&j>0)group(18+j,1,3+j*2)
  for(let k=0;k<giants;k++)wave.push([4.5+12*k,8,1])
  for(let k=0;k<n;k++)group(2.1+(12+j*1.6)*k/(n-1),3,Math.ceil(left/(n-k)))
  return wave.sort((a,b)=>a[0]-b[0])
 })
 return {name:'Black '+spec.id.slice(1)+' · '+spec.name,stages:[1,2,3,4,5],pace:spec.pace||1,
  ranks,strength:spec.waves.reduce((a,b)=>a+b,0)}
}
for(const spec of black)spec.profile=surge(spec)
const byCode=code=>black.find(b=>b.id===code)
function operation(index,site,spec,prior){
 if(!site||site.post?.empty||!spec)return null
 const cover=site.goals.map(g=>g[0]).join('/')
 if(prior?.black===spec.id&&prior.at===index&&prior.cover===cover)return prior
 // Some relief routes end at a destroyed door. The post has relocated
 // and must be defended. Never send the van back into an empty building.
 const route=choices(site).includes(spec.mode)?spec.mode:'hold'
 const task=select(site,route)
 const text=route==='hold'?(route===spec.mode?spec.brief:'The pickup moved. Hold one of the new posts through five waves.'):
  task.text+' '+spec.brief
 return {...task,at:index,black:spec.id,name:spec.name,cover,text}
}
function blackCalls(game,prior){
 const rows=[],used=new Set()
 for(const spec of black){
  const valid=i=>{
   if(used.has(i)||!game.sites[i])return false
   const s=game.posts.site(i)
   return !!s&&!s.post?.empty&&choices(s).includes(spec.mode)
  }
  // Keep the challenge available if the whole original block has gone.
  const index=[prior?.black===spec.id?prior.at:spec.index,spec.index,spec.alternate].find(valid)??game.sites.findIndex((s,i)=>s.goals.length===(game.sites[spec.index]?.goals.length??(spec.kit?3:2))&&valid(i))
  if(index<0)continue
  used.add(index)
  const site=game.posts.site(index)
  rows.push({index,site,spec,order:operation(index,site,spec,prior)})
 }
 return rows
}
G.black={all:black,byCode,operation,calls:blackCalls}
// Short shuffled bags survive reloads. Blocked storage still gets a full
// local cycle. Validate the indices against today's available choices.
const bags=new Map()
function draw(name,pool,avoid,deals){
 const key='nightfall.draw.1.'+name,signature=pool.join(','),legal=new Set(pool)
 let bag=bags.get(key)
 try{bag=JSON.parse(localStorage.getItem(key))||bag}catch{}
 const ok=bag?.pool===signature&&Array.isArray(bag.left)&&bag.left.length<=pool.length&&
  new Set(bag.left).size===bag.left.length&&bag.left.every(v=>legal.has(v))
 if(!ok||!bag.left.length||deals&&!deals[bag.deal]){
  const left=pool.slice()
  for(let n=left.length-1;n>0;n--){
   const j=floor(random()*(n+1)),v=left[n];left[n]=left[j];left[j]=v
  }
  bag={pool:signature,left,last:ok?bag.last:undefined}
  if(deals)bag.deal=draw(name+'-deal',deals.map((_,i)=>i))
 }
 const q=bag.left
 let i=q.findIndex(v=>v!==bag.last&&v!==avoid)
 if(i<0)i=q.findIndex(v=>v!==bag.last)
 const value=q.splice(Math.max(0,i),1)[0]
 bag.last=value;bags.set(key,bag)
 try{localStorage.setItem(key,JSON.stringify(bag))}catch{}
 return deals?[value,deals[bag.deal][value]]:value
}
function opening(sites,avoid){
 const easy=sites.flatMap((s,i)=>s.goals.length===1?[i]:[])
 return easy.length?draw('starter',easy,avoid):0
}
// One compact field symbol for each task. The marks beneath the
// silhouette encode difficulty by count, including in monochrome.
const signs={
 passenger:'M3 3h7l3 3h8v4h-3V9H6v10h6v3H3z M16 11a4.5 4.5 0 1 1-3 7l-4 4-2-2 4-4a4.5 4.5 0 0 1 5-5z M16 13a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
 crewCall:'M10 6a2 2 0 1 1 4 0 2 2 0 0 1-4 0 M11 9h2l2 11h-2l-1-6-1 6H9Z M7 1l2 2a5 5 0 0 0 0 6l-2 2a7 7 0 0 1 0-10 M17 1l-2 2a5 5 0 0 1 0 6l2 2a7 7 0 0 0 0-10 M3 0l2 1a9 9 0 0 0 0 11l-2 1a11 11 0 0 1 0-13 M21 0l-2 1a9 9 0 0 1 0 11l2 1a11 11 0 0 0 0-13',
 // Five-point story star, with a folded signal ribbon in the centre.
 story:'M12 0 15.55 7.3 23.8 8.5 17.9 14.3 19.25 22.45 12 18.6 4.75 22.45 6.1 14.3 .2 8.5 8.45 7.3Z M12 7.8 8.5 13.95 12 12 15.5 13.95Z',
 sweep:'M1 7 6 3 11 7 9 9 6 6.7 3 9Z M13 7 18 3 23 7 21 9 18 6.7 15 9Z M1 15 6 11 11 15 9 17 6 14.7 3 17Z M13 15 18 11 23 15 21 17 18 14.7 15 17Z',
 nest:'M11 1H14V4A8 8 0 0 1 21 10H24V13H21A8 8 0 0 1 14 19V21H11V19A8 8 0 0 1 4 13H1V10H4A8 8 0 0 1 11 4Z M18 11.5A5.5 5.5 0 1 1 7 11.5A5.5 5.5 0 0 1 18 11.5Z M15 11.5A2.5 2.5 0 1 1 10 11.5A2.5 2.5 0 0 1 15 11.5Z',
 cut:'M1 6H5V2H8V8L11 9 10 12 8 11V17H5V9H1Z M23 6H19V2H16V8L13 9 14 12 16 11V17H19V9H23Z M1 18H23V20H1Z',
 hold:'M4 4 12 1 20 4V10Q20 16 12 20Q4 16 4 10Z M12 4 7 6V10Q7 14 12 17Q17 14 17 10V6Z M8 10 12 6 16 10V14H13V11H11V14H8Z',
 lift:'M6 1H22V3H15V5H17Q21 5 23 11Q23 14 19 14H12Q9 14 8 11L2 8 0 3H3L5 7H9Q10 5 13 5V3H6Z M16 7V10H20L18 7Z M9 15H11V17H18V15H20V17H23L21 19H6V17H9Z',
 convoy:'M1 4H14V14H1Z M15 7H20L23 11V16H21A3 3 0 1 1 15 16H9A3 3 0 1 1 3 16H1V15H15Z M17 9V12H21L19 9Z',
 foot:'M15 3A2.8 2.8 0 1 1 9.4 3A2.8 2.8 0 0 1 15 3 M9 6H14L17 10H21V12H16L14 10 13 13 16 15 17 20H14L13 17 10 15 8 18 3 20 2 17 6 15 8 9 6 10 5 13H2L4 8Z',
 airborne:'M1 10A11 10 0 0 1 23 10Z M1 11H4L10 15H14L20 11H23L16 17V20H8V17Z M8 11H10L12 14 14 11H16L14 15H10Z',
 lifeline:'M9 1H15V7H21V13H15V19H9V13H3V7H9Z',
 split:'M10 20V14L4 8 1 11V2H10L7 5 12 10 17 5 14 2H23V11L20 8 14 14V20Z'
}
signs.point=signs.nest;signs.trace=signs.nest
signs.flush=signs.sweep
signs.heavy='M12 1L23 10V15L12 7L1 15V10Z M12 10L23 18V22L12 15L1 22V18Z'
signs.spear=signs.heavy
signs.cordon='M1 1H10V10H1Z M14 1H23V10H14Z M1 14H10V23H1Z M14 14H23V23H14Z M4 4H7V7H4Z M17 4H20V7H17Z M4 17H7V20H4Z M17 17H20V20H17Z'
function marker(mode,tier){
 if(mode==='story')tier=0
 let bars=''
 for(let i=0;i<tier;i++)bars+='<rect x="'+(14-3*tier+6*i)+'" y="24" width="4.6" height="2.7" rx=".7"/>'
 return '<svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 28 28" fill="currentColor"><path fill-rule="evenodd" transform="translate(2 2)" d="'+(signs[mode]||signs.hold)+'"/>'+bars+'</svg>'
}
// Threat is specific to the assignment. A one-vent strike in a
// three-shelter district is still an easy job. Keep pay tied to workload.
function difficulty(order,posts){
 if(order?.black)return 4
 if(!order?.offense)return posts
 if(order.op)return order.op.stops.length-1
 if(order.profile==='heavy')return order.big
 if(order.mode==='cut'||order.mode==='nest')return order.n>(order.mode==='cut'?1:2)?2:1
 return order.profile==='flush'||order.n<70?1:2
}
const colors=['#e6eff3','#8be1bf','#ffd28b','#ff9487','#f2f1e7']
G.orders={difficulty,colors,tasks,lanes,choices,dispatch,opening,draw,phase,holdLine,marker}
})(window.Nightfall ||= {})
