// Campaign records only issued equipment, the generator decision and signed
// manifests. Never store an entire map, a live game object or an RNG stream.
;(function(G){
'use strict'
const {min,max,round,floor}=Math
const storage='nightfall.manifest.2'
const equipment=[
 {id:'gate',name:'Door braces',group:'Ground crew',cost:8,any:2,desc:'Stop one breach at each shelter. A giant breaks straight through.'},
 {id:'guard',name:'Defence kits',group:'Ground crew',cost:10,any:4,desc:'Issue rifles and radios. Defenders fire sooner and hit harder at every post.'},
]
const number=(n,cap=99999)=>Number.isInteger(n)&&n>=0?min(n,cap):0
const pretty=n=>String(n).padStart(2,'0')
const names={search:'Nest hunt',sweep:'Area sweep',raid:'Recon cover',hold:'Shelter defence',foot:'Patrol recovery',lift:'Black Hawk rescue',airborne:'Reinforcement',convoy:'Road evacuation',
 lifeline:'Lifeline',split:'Split rescue',road:'Moving convoy',ship:'Ship defence',nest:'Close the galleries'}
const contacts=[
 ['Walkers','They need a pair at the door.'],
 ['Runners','They break from the group at speed.'],
 ['Swarms','Look for a column converging on one street.'],
 ['Jumpers','Check roofs between jumps.'],
 ['Crawlers','Watch the pavement alongside parked vehicles.'],
 ['Leapers','Leave room for the sudden last leap.'],
 ['Volatiles','Their blast can set off a chain reaction.'],
 ['Brutes','A hit can knock one down without killing it.'],
 ['Plated','Heavy gear absorbs the edge of a blast.'],
 ['Giants','A single breach can level an entire shelter.']
]
const progress=[0,1,3,2,6,9,5,4,7,8]
const title=d=>d.post?'Forward post':names[d.kind]
const rank=d=>d.rank||min(10,d.index+1)
const tier=d=>d.side?min(4,1+floor((rank(d)-1)/3)):d.index<7?1:d.index<15?2:d.index<23?3:4
const demand=d=>['Light','Guarded','Severe','Critical'][tier(d)-1]
function dateline(date,year=false){
 const month=Number(date.slice(5,7))
 const label='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[month-1]
 return Number(date.slice(-2))+' '+label+(year?' '+date.slice(0,4):'')
}
function routeTime(d){
 const {main}=G.manifest
 const at=d.leadNo?main[[5,8,12,15,20,24][d.leadNo-1]]:d.side?main[d.unlock-1]:d
 const offset=d.side?8+9*(d.index%3):0
 const hour=Number(at.time.slice(0,2))*60+Number(at.time.slice(3))+offset
 const date=new Date(Date.parse(at.date)+floor(hour/1440)*86400000).toISOString().slice(0,10)
 const month=Number(date.slice(5,7))
 const season=['Winter','Spring','Summer','Autumn'][floor(month%12/3)]
 const frozen=season==='Winter'
 const weather=d.leadNo?['Overcast','Clear','Snow','Clear','Low cloud','Overcast'][d.leadNo-1]:d.side?['Clear','Clear','Overcast','Clear','Clear','Clear','Low cloud','Overcast','Heavy snow','Clear','Snow & fog','Clear','Overcast','Clear','Heavy snow','Low cloud'][d.index]:at.sky
 return {hour:hour%1440,date,time:pretty(floor(hour/60)%24)+':'+pretty(hour%60),
  weather,snow:frozen?100:0,frozen,season}
}
// The table introduces one silhouette at a time. Groups have authored
// spacing but still choose live approaches using the terrain solver.
const flights=[
 ['w1 w2 w2 w3','w3 w4 w5 w6'],
 ['w2 w3 w4 r1','w3 r1 w5 r1','r2 w6 r2 w7 r2'],
 ['w3 r2 w4 s6','w4 s8 r2 w6 r2','s9 w5 r4 s10 w6'],
 ['r2 w4 s6 j1','w5 j2 r3 s9 w5','j2 s11 w7 r4 j2 s10'],
 ['w4 r3 s6 c3','r4 c5 w5 s9 j2','s12 r4 c6 r5 s12'],
 ['w5 s7 j1 r2','s7 c3 l1 w6 r2','j2 w7 s10 l1 r3','l1 w8 s9 j2 r3 s7'],
 ['r2 w5 s8 v1','s8 w6 v1 c3 r3','l1 j2 r3 s12 v1 c4','s11 w8 v2 r3 l2 c4 s8'],
 ['w5 r3 s10 b1','b1 c4 s12 r4 v1','l2 c5 w9 b2 s11 r4','b2 w8 r4 v2 s14 b1 l2 s12'],
 ['w7 c4 r3 s9 a1','s11 w6 j2 a2 r3 v1','w7 b2 j3 s12 c5 r4 a2','v2 a3 s12 w8 l2 b2 r4 s13'],
 ['g1 w7 r3 j2 s9','s12 w6 v2 r4 a2 b2','b2 l2 w8 r4 s15 j3 v2','a3 w8 s16 b2 r4 w6 s16 l2 c4'],
 ['w7 r3 s11 c4','s13 b2 v2 r4 a3 w8','w8 b3 s17 c5 r4 j2 s10','g1 w10 a3 s15 b3 c5 s16 r5 v2'],
 ['w6 r3 j2 s8','c5 b2 s12 r4 a2 v2','l2 a2 s14 b2 j2 r5 w11','b2 s17 v2 a3 l3 c5 s13 r6','g1 w10 s17 r5 b3 v3 s17 a4 j3 s13']
]
// Keep the optional sorties on their own schedules. Flights 6–12 allow
// more time to switch banks and separate the pickup from the last push.
const optionalRanks=[
 ['w5 s8 j2 r3','s8 c4 l2 w6 r4','j3 r4 s12 l3 w7','l3 w8 s16 j3 r5 s10'],
 ['r3 w6 s10 v1','s12 c4 v2 w7 r4','l3 j4 r6 s13 v2 c5','s14 w8 v2 r5 l4 c6 s16'],
 ['w5 r4 s12 b1','b1 c5 s14 r5 v2','l4 c6 w10 b2 s13 r6','b3 w8 r5 v2 s20 b2 l4 s16'],
 ['w8 c5 r4 s12 a2','s15 j3 r5 a2 l4 v1','w8 b3 j4 s16 c6 r6 a3','v2 a4 s18 w10 l5 b2 r8 s20'],
 ['w10 r5 j3 s12 g1','s18 c7 v2 r6 a4 b2','b3 l5 w12 r7 s22 j5 v3','a4 w10 s20 g1 r6 b3 s21 l5 c7'],
]
// Some flights revisit a known threat in a new situation. Keep the
// teaching order independent from the number of the flight and its site.
const columns={
 // Leave the first helicopter a walker-only window. Let the player
 // learn to lead one runner before asking them to split their fire.
 M02:['w2 w3 w3 r1','w3 w2 w3 w3','w3 w2 w5 w2 w5'],
 M03:['w3 r1 w3 s4','w4 s5 r1 w4 r1','s6 w4 r2 s6 w5'],
 F02:['w2 w2 w3 w3','w3 w4 w5 w5 w6'],
 F06:['w3 w4 s4 w2','s5 w4 r1 w4','w3 w5 s6 r1 w5 s6'],
 F08:['w4 r2 s6','w4 w5 s6 j1 r1','s9 w5 j2 r3 w5 s9'],
 F09:['w4 j1 r2 s5','w4 s5 r2 w5 j1','j2 w6 s8 r2 s8 r2'],
 F13:['r2 w6 s8 c2','r3 j1 w7 s8 l1','s9 l1 c4 w7 j2 r3','w10 l2 s10 c5 r4 s9'],
 F14:['w6 s8 r2 l1','c4 r3 w5 s11 j2','w7 j2 c4 s11 l2','r3 s12 l2 w8 j2 r4 s10'],
 F16:['w4 r2 s8','s9 c3 w6 v1 r3','r4 j2 l2 s13 w8 v1'],
 F17:['w7 s8 r2','s9 w7 c5 r3','v1 s12 l1 r3 w8 c4','r4 w8 j2 s12 v2 l2 s11'],
 F19:['w6 s8 r2 c2','r3 s11 v1 w6 b1','s14 l2 w8 v1 r4 b2 s9'],
 F20:['s9 w6 c3 r3','s11 r3 v1 b1 w7','l2 c5 s10 w7 b2 r3 s8','v2 r4 w7 b2 s13 l2 s14'],
 F22:['w7 r4 s11 b1 a1','w8 c4 s13 l2 v2 r4','s15 j3 r4 a3 w7 s10 b2','b3 w7 s14 l3 v2 r5 c4 s16 a3'],
 F23:['r4 s9 j1 w6','s12 l2 w8 b1 c3 r4','v2 r4 w7 a2 s13 j2','s11 b2 w7 a3 l2 s14 r4'],
 F24:['s10 w8 c5 r4 a1','a3 v1 s12 l2 r5 w8','b3 s14 j2 w8 l3 s12 r4','r6 a3 w9 s16 b3 l3 s17 v2 c5'],
 F25:['w8 a2 r4 s10 c4','b2 s12 l2 r4 a2 v2','l2 w9 j2 b2 s13 c5 r4 s10','w10 a3 s14 v3 l3 b3 r6 s19 a2'],
 F27:['s11 w7 r4 j2','v2 r4 w7 b2 s14 l2','w9 a3 s14 l3 v2 r6 s13 c5','s14 b4 a3 j4 w8 s16 r7 v2 l3 c5'],
 F28:['r5 w9 s14 c5 l2','l3 c6 r5 s15 w10 b2','b2 w9 r6 v2 a3 s18 j3','r6 s19 b3 v3 l4 r5 s19 a4 c7 j3 l3'],
}
// Surviving the boarding and silencing the last gallery should ask
// more of a fully equipped gunner than the gate watch did.
const closing={
 M10:['g1 w7 r3 j2 s10','s14 w7 v2 r5 a3 b2','b3 l3 w9 r5 s16 j3 v2 c4','a4 w9 s18 b3 r6 w7 s17 l4 c5 j3 r4 a3 s8'],
 M11:['w8 r4 s13 c5','s15 b3 v2 r5 a4 w9','w9 b4 s20 c6 r5 j3 s14','g1 r6 a4 s19 b4 c6 s19 r7 v3 w9'],
 M12:['w7 r4 j3 s10','c6 b3 s14 r5 a3 v2','l3 a3 s16 b3 j3 r6 w12 c5','b3 s20 v3 a4 l5 c6 s18 r7 j4 r4','g1 r7 s20 w12 b4 v3 s21 a5 j5 s17 l4 r6 b3 c5 s12'],
}
function profile(d){
 const n=rank(d)
 if(d.kind==='search'||d.kind==='sweep')return {name:demand(d),ranks:[],stages:[],pace:1,strength:d.kind==='search'?2:38}
 const source=d.side?(optionalRanks[n-6]||flights[n-1]):columns[d.id]||closing[d.id]||flights[d.core-1]
 const spacing=({M02:25,M03:23,F06:23,F08:22,F09:21,M10:15,F27:17,F28:14,M12:15})[d.id]||(!d.side&&n>=6?(d.kind==='raid'?22:d.kind==='road'?19:[22,21,19,23,23,22,22][(d.core||n)-6]):0)
 // More overlapping approaches late in the campaign. Preserve the last bus
 // and give the boarding operation a smaller increase than the finale.
 const pressure=({F20:.08,M09:.10,F22:.12,F23:.06,F24:.12,F25:.14,M10:.14,F27:.08,M11:.05,M12:.16})[d.id]||0
 const ranks=source.map((wave,j)=>wave.split(' ').map((group,i)=>{
  const t='wrjsbvcagl'.indexOf(group[0])
  const baseCount=Number(group.slice(1))
  const count=baseCount+(j&&t!==8?round(baseCount*pressure):0)
  // Leave an opening around the first hoist for an unmodified aircraft.
  const span=spacing?(j?spacing:spacing-6):d.kind==='road'?19:j?14:11
  // The first giant is the lesson. Give the crew an uninterrupted
  // approach before fast groups start following it.
  const announce=spacing&&wave.startsWith('g')&&i>0?(d.id==='M10'?21:17):0
  return [announce+i*span*(j?1-pressure:1)/max(1,wave.split(' ').length-1)+(j?.78:2.4),t,count]
 }))
 // A lift and an inbound patrol need distinct windows, even on a side call.
 const needed=G.atlas[d.site].goals.length+1
 if((d.kind==='split'||d.kind==='lifeline')&&ranks.length<needed)ranks.splice(ranks.length-1,0,ranks.at(-2).map(row=>row.slice()))
 return {name:demand(d),ranks,pace:1.04-(n-1)*.014,stages:ranks.map((_,i)=>i+1),
  strength:ranks.reduce((a,r)=>a+r.reduce((b,row)=>b+row[2],0),0)}
}
// A failed flight can be retried with a second team working the outskirts.
// Build a fresh wave table. The chart, subsequent flights and regular
// sorties keep their original numbers and every enemy class still appears.
function diversion(profile){
 if(!profile.ranks.length)return {...profile,assisted:true}
 const ranks=profile.ranks.map(wave=>wave.map(([at,type,count])=>[at,type,Math.max(1,round(count*.65))]))
 return {...profile,ranks,strength:ranks.reduce((a,r)=>a+r.reduce((b,row)=>b+row[2],0),0)}
}
function offer(d){return tier(d)+1+(d.side?1:0)+(d.post||d.kind==='ship'||d.kind==='nest'?1:0)}
function record(d,s,held){
 const start=number(s.start,256),left=number(s.people,512),evac=number(s.rescued,256)
 const lost=number(s.lost,256)+number(s.teamLost,256)
 const saved=left+evac
 const clean=lost===0&&s.friendly===0&&!(s.teamFriendly>0)
 const award=offer(d)+(clean?1:0)
 return {start,left,evac,saved,lost,award,clean,held,assists:number(s.reinforced,256),treated:number(s.treated,2),
  friendly:number(s.friendly,256)+number(s.teamFriendly,256),shots:number(s.shots),kills:number(s.kills),best:number(s.bestShot),
  route:number(s.convoyLeft,32),seen:number(s.observed),nests:number(s.nests,3)}
}
function state(persist){
 const {main,side,variants,coreFlights,decision,investigation}=G.manifest
 const all=main.concat(side),lookup=new Map(all.map(d=>[d.id,d]))
 let volatile=false,stale=false,recovered=false
 const reserve=storage+'.recovery'
 const fresh=()=>({version:1,revision:0,intro:false,log:{},issued:[],power:'',selected:'M01'})
 let file=fresh(),raw=null,priorIssues=[]
 const has=(id)=>file.issued.includes(id)
 const completed=()=>{let n=0;while(n<main.length&&file.log[main[n].id])n++;return n}
 const money=()=>Object.values(file.log).reduce((a,r)=>a+r.award,0)-equipment.reduce((a,q)=>a+(has(q.id)?q.cost:0),0)
 function read(){
  try{
   raw=persist.getItem(storage)
   if(!raw){file=fresh();return}
   function decode(text){
    try{
     const obj=JSON.parse(text)
     if(obj&&obj.version>1)return {future:true}
     if(obj?.version!==1||!obj.log||typeof obj.log!=='object'||Array.isArray(obj.log)||!Array.isArray(obj.issued))return null
     return obj
    }catch{return null}
   }
   let data=decode(raw)
   if(!data){
    data=decode(persist.getItem(reserve));recovered=!!data
   }
   // A damaged first save can still be replaced by an explicit new start.
   // Preserve unknown newer formats for the client that wrote them.
   if(!data){file=fresh();return}
   if(data.future){volatile=true;return}
   file=fresh()
   file.intro=!!data.intro
   file.revision=number(data.revision,1e9)
   for(const d of all){
    const row=data.log[d.id]
    if(!row||typeof row!=='object'||d.unlock>completed())continue
    if(d.leadNo>1&&!file.log[investigation[d.leadNo-2].id])continue
    if(!number(row.saved,512)&&!(row.cleared===true&&(d.kind==='search'||d.kind==='sweep')))continue
    const safe={}
    for(const key of Object.keys(record(d,{},0)))safe[key]=number(row[key])
    safe.clean=row.clean===true
    if(row.cleared===true)safe.cleared=true
    safe.award=offer(d)+(safe.clean?1:0)
    safe.saved=number(row.saved,512)
    file.log[d.id]=safe
   }
   // Preserve the order in which Sini received the calls, including
   // optional stops interleaved with the main flights.
   file.log=Object.fromEntries(Object.keys(data.log).filter(k=>Object.hasOwn(file.log,k)).map(k=>[k,file.log[k]]))
   // Removing a supply item restores its original cost via money(). Let
   // the aircraft ledger distinguish that from an item bought for credits.
   priorIssues=data.issued
   for(const q of equipment)if(data.issued.includes(q.id)&&q.any<=completed()&&money()>=q.cost)file.issued.push(q.id)
   if(completed()>=decision&&Object.hasOwn(variants,data.power))file.power=data.power
   file.selected=lookup.has(data.selected)?data.selected:main[completed()]?.id||main.at(-1).id
  }catch{volatile=true}
 }
 read()
 function save(){
  if(volatile)return
  try{
   // A second tab may be flying another mission. Never silently replace
   // a more recent manifest with this tab's earlier copy.
   if(persist.getItem(storage)!==raw){stale=true;volatile=true;return}
   file.revision++
   const next=JSON.stringify(file)
   persist.setItem(storage,next);raw=next
   // Mirror only after a successful commit. A reset mirrors the empty
   // roll too. Deleting the primary key intentionally starts a fresh game.
   try{persist.setItem(reserve,next)}catch{try{persist.removeItem(reserve)}catch{}}
  }catch{volatile=true}
 }
 function open(d){
  if(!d||lookup.get(d.id)!==d||d.unlock>completed()||file.log[d.id]||completed()>=main.length)return false
  if(!d.side)return d.index===completed()
  return !d.leadNo||d.leadNo===1||!!file.log[investigation[d.leadNo-2].id]
 }
 function select(id){
  const d=lookup.get(id)
  if(!open(d))return false
  file.selected=id
  return true
 }
 function power(id){
  if(file.power||completed()<decision||!Object.hasOwn(variants,id))return false
  file.power=id;save();return true
 }
 function issue(id){
  const q=equipment.find(q=>q.id===id)
  if(!q||has(id)||q.any>completed()||money()<q.cost)return false
  file.issued.push(id);save();return true
 }
 function commit(d,s,held){
  if(!open(d)||s.assignment&&s.assignment.state!=='complete'||(completed()>=decision&&!file.power))return null
  const assault=d.kind==='search'||d.kind==='sweep'
  if(assault){
   if(!s.cleared||d.kind==='search'&&s.nests!==2)return null
  }else if(!s.people||held<(d.hold||1)||s.people<(d.minAlive||1)||d.kind==='nest'&&s.nests!==3||d.kind==='road'&&!s.convoyLeft||d.kind==='raid'&&!s.returned)return null
  const row=record(d,s,held)
  if(assault)row.cleared=true
  file.log[d.id]=row
  file.selected=main[completed()]?.id||main.at(-1).id
  file.intro=true;save()
  return row
 }
 function totals(){
  const sum={saved:0,lost:0,evac:0,friendly:0,treated:0,assists:0,observed:0,optional:0,earned:0,posts:0}
  for(const [id,r] of Object.entries(file.log)){
   for(const k of ['saved','lost','evac','friendly','treated','assists'])sum[k]+=r[k]
   sum.observed+=r.seen;sum.earned+=r.award
   const d=lookup.get(id)
   if(d.side)sum.optional++
   if(d.post)sum.posts+=r.held
  }
  return sum
 }
 return {get data(){return file},get volatile(){return volatile},get stale(){return stale},get next(){return main[completed()]},
  get selected(){const d=lookup.get(file.selected);return open(d)?d:main[completed()]||main.at(-1)},
  get districts(){return coreFlights.filter(n=>completed()>=n).length},
  get lead(){return investigation.find(open)},get findings(){return investigation.filter(d=>file.log[d.id]).length},
  get recovered(){return recovered},get choose(){return completed()>=decision&&!file.power},intro(){if(!file.intro){file.intro=true;save()}},
  previouslyIssued:id=>priorIssues.includes(id),
  reset(){file=fresh();priorIssues=[];recovered=false;save()},completed,open,all,find:id=>lookup.get(id),select,has,power,issue,commit,money,totals}
}

// A specific mission always has the promised task. No generated incident
// can take its place. Keep the time of day and the rescue legs on a retry.
function plan(d){
 const s=G.atlas[d.site],profileData=profile(d)
 if(d.kind==='search'||d.kind==='sweep'){
  const nv=d.kind==='search'
  const order={mode:nv?'nest':'sweep',ids:[],name:title(d),offense:true,lesson:d.id,n:profileData.strength,goal:profileData.strength,
   text:d.task,brief:nv?'Clear the walkers, then mark both nests in NV':'Clear the sports fields',metric:nv?'Nests':'Infected',seed:nv?.387:.562}
  return {...s,...routeTime(d),story:d,order,profile:profileData,people:0}
 }
 const own=['ship','road','nest','raid'].includes(d.kind)
 const order=G.orders.dispatch(s,own?'hold':d.kind)
 if(!own&&order.mode!==d.kind)throw Error('Missing mission lane '+d.id)
 delete order.incident
 if(d.post&&order.plan)order.plan.kind='air'
 if(order.plan){
  const first=G.orders.phase(order)
  first.plan.wave=first.wave=2
  order.wave=2
  if(d.need){
   order.need=first.need=d.need
   for(const leg of order.legs||[])leg.need=d.need
  }
  if(order.legs){
   // Both story splits use distinct posts. Give the second pickup its
   // own wave before the final rush, even at a three-post location.
   const earlyLift=d.id==='M06'||(!d.side&&d.kind==='split')
   order.legs[1].plan.wave=order.legs[1].wave=earlyLift?3:profileData.stages.length
  }
 }
 order.text=d.task||(d.kind==='hold'?'Keep at least one survivor in shelter through '+profileData.ranks.length+' waves.':order.text)
 if(d.coverRequired)order.text+=' Land at least one hit on the infected.'
 if(d.id==='M06')order.text='Escort relief to '+order.where+' in wave 2. Keep two there for the wave 3 pickup. Get one patient out, then hold either bank through wave 4.'
 if(d.id==='M07')order.text='Get two technicians inside '+order.where+'. Both rail buildings must hold through the last wave.'
 if(d.id==='F13')order.text='Keep three at '+order.where+' until the van arrives in wave 2. Get two out and hold at least one shelter.'
 if(d.id==='F25')order.text='Move two from '+order.legs[0].where+' by van in wave 2. Keep three at '+order.legs[1].where+' for the wave 3 airlift. Fly two out and hold one shelter.'
 if(d.id==='M09')order.text='Move two out of '+order.legs[0].where+' by van, then two from '+order.legs[1].where+' by helicopter in wave 3. Keep a shelter open.'
 if(d.id==='M10')order.text='Get three relief crew into '+['Post A','Post B','Post C'][order.goal]+'. Keep two posts occupied. A giant can bring down a whole shelter.'
 order.name=title(d)
 const site={...s,...routeTime(d),story:d,order,profile:profileData}
 if(d.id==='M03'){
  // Start the patrol at the last recognisable bend within the wide
  // sight. Keep the surveyed street, destination and final approach.
  const team=order.plan,lane=team.lane
  let k=lane.length-4
  while(k>0&&Math.hypot(lane[k-2]-s.x,lane[k-1]-s.y)<113)k-=2
  team.lane=lane.slice(k);team.delay=1
  const door=s.goals[order.goal]
  order.heading=Math.atan2(team.lane[1]-door[2],team.lane[0]-door[1])
  site.frame=Math.max(1.14,site.frame||1)
 }
 if(!d.side)G.special.site(site,d)
 site.people=site.goals.reduce((sum,g)=>sum+g[4],0)
 return site
}
function director(game){
 let store
 try{store=localStorage}catch{}
 const book=state(store)
 const orders=new Map()
 function preview(d){
  if(!orders.has(d.id))orders.set(d.id,plan(d))
  return orders.get(d.id)
 }
 const api={book,run:null,report:null,board:null,home:null,coda:null,briefing:null}
 function reset(){
  api.coda?.dispose();api.coda=null
  api.run?.scene?.dispose()
  api.run=null;api.report=null;api.briefing=null
  game.guns=G.handling.guns
 }
 function prepare(d){
  if(!book.open(d)||book.choose)return false
  if(!api.home)api.home={index:game.siteIndex,site:game.site}
  const site=preview(d)
  const kit=new Set(game.hangar?.testing?[]:book.data.issued)
  reset()
  game.site=site;game.siteIndex=d.site
  api.run={d,kit,post:!!d.post,ward:book.data.power==='ward',early:book.data.power==='radio',scene:null}
  book.intro();book.select(d.id)
  return true
 }
 function retry(reserve=false){
  if(!api.run||!api.report||api.report.won)return false
  api.run.reserve=!!reserve
  return true
 }
 function start(){
  const o=api.run
  if(!o)return
  o.scene?.dispose()
  game.stats.cleared=false;game.stats.returned=0
  if(o.reserve)game.stats.mission=diversion(game.site.profile)
  api.report=null
  // The hunt owns its geometry, markers and AI. No defenders, wave
  // counter or second collision pass should be created for an attack.
  if(game.site.order?.lesson){o.scene=null;return}
  const scene=o.scene=G.special(game,o)
  scene.begin()
 }
 function conclude(won){
  const r=api.run,s=game.stats,d=r.d
  const held=game.swarm.shelters.filter(sh=>sh.left>0).length
  if(game.site.order?.lesson)s.cleared=!!game.swarm.hunt?.met
  const ok=won&&(s.cleared||r.scene?.success())
  const row=ok?book.commit(d,s,held):null
  const task=s.assignment
  const leg=task?G.orders.phase(game.site.order,task.step):null
  const loss=task?.state==='failed'?{where:leg.where,kind:leg.plan?.kind||leg.mode,need:task.needed,done:task.done,leg:task.step}:null
  api.report={d,won:!!row,row:row||record(d,s,held),why:row?'':r.scene?.failure()||'Search incomplete',loss,reserve:!!r.reserve}
  if(row&&!d.side)game.watch?.arm(d)
  api.report.detail=game.recorder?.end(!!row,api.report.why)
  return !!row
 }
 return Object.assign(api,{prepare,reset,start,conclude,preview,retry})
}
G.campaign={state,storage,director,plan,diversion,offer,rank,tier,title,routeTime,dateline,contacts,equipment,profile,progress,demand}
})(window.Nightfall ||= {})
