// Optional Open World calls. The campaign owns its own timeline and blueprints.
// Use the same streets, ammunition, radios and permanent damage as normal flight.
;(function(G){
'use strict'
const V=THREE.Vector3,{smoothstep,clamp}=THREE.MathUtils
const {round,ceil,abs,min,max,sin,cos,hypot}=Math
const TAU=Math.PI*2
const sites={
 4:[13876380],10:[13051987,13051995],15:[13871072,13876354],
 7:'sweep',19:'sweep',28:'sweep',31:'sweep',34:'sweep',46:'sweep',58:'sweep',
 26:'nest',30:'nest',39:'nest',47:'nest',54:'nest'
}
const counts=[0,32,55,80]
const names={sweep:'Swarm sweep',nest:'Nest hunt',cut:'Cut the crossing'}
function dispatch(mode,tier,ids=[],seed=Math.random()){
 const order={mode,name:names[mode],offense:true,ids,seed}
 if(mode==='nest'){
  const n=tier===1?2:3
  return {...order,n,brief:'Find and close all '+n+' nests',metric:'Nests',goal:n,
   text:'Use NV to find faint pulses, or watch where infected emerge. Seal '+(n===2?'both':'all three')+' nests, then clear the streets for a bonus.'}
 }
 if(mode==='cut'){
  const n=ids.length
  return {...order,n,brief:n===1?'Drop the span and thin the pack':'Drop both spans and thin the pack',
   metric:'Spans',goal:n,text:'Break '+(n===1?'the marked span':'both marked spans')+' with 40 or 120 mm fire. Clear half the pack. Earn a bonus if fewer than one in three get across.'}
 }
 const n=counts[tier],goal=ceil(n*.7)
 return {...order,n,goal,metric:'Infected',brief:'Clear '+goal+' of '+n+' infected',
  text:'Sweep the marked streets. Clear '+goal+' of '+n+' infected at your own pace. Eliminate the whole gathering for a bonus.'}
}
// Support calls remain the job shown by nearby markers. On the chart a
// crew can instead take a short strike or follow a search across town.
// Routes contain atlas indices. Each stop rechecks the live damage map,
// approaches and ice at the moment the aircraft reaches it.
const profiles={
 point:{name:'Close the vent',mode:'nest',pay:[14,19,24]},
 flush:{name:'Break up the pack',mode:'sweep',pay:[18,24,32]},
 heavy:{name:'Big Boy hunt',mode:'sweep',pay:[24,32,41]},
 cordon:{name:'Street clearance',mode:'sweep',pay:[36,47,63]},
 trace:{name:'Trace the source',mode:'nest',pay:[54,65,77]},
 spear:{name:'Break the column',mode:'sweep',pay:[42,56,69]}
}
function task(profile,tier,seed,op=null){
 const {mode,name}=profiles[profile],k=tier-1
 const o={mode,name,offense:true,ids:[],seed,profile,op}
 if(profile==='point')return {...o,n:1,goal:1,metric:'Nest',brief:'Find and destroy the vent',
  text:'Look for a faint pulse in NV. Hold your sight on it to mark the vent, or follow emerging infected and fire directly.'}
 if(profile==='trace'){
  const n=tier===3?3:2
  return {...o,n,goal:n,metric:'Nests',brief:'Seal '+n+' nests · '+ceil((18+11*tier)*2/3)+' kills total',
   text:'Seal every nest and clear '+ceil((18+11*tier)*2/3)+' infected. Hold on faint pulses in NV or trace emerging groups.'}
 }
 const n=profile==='flush'?[15,24,33][k]:profile==='heavy'?[12,24,32][k]:[34,53,78][k]
 if(profile==='heavy'||profile==='spear'){
  const big=profile==='heavy'?tier:Math.min(tier+1,3)
  const goal=profile==='heavy'?0:ceil(n*.6),how=big===1?'the Big Boy':big===2?'both Big Boys':'all three Big Boys'
  return {...o,n,goal,big,metric:'Infected',brief:'Drop '+how+(goal?' · '+goal+' kills total':''),
   text:'Find '+how+' in the marked streets. Use direct 120 mm hits or concentrated fire. '+(goal?'Clear '+goal+' infected in total, including the Big Boys.':'Only the heavies are required.')}
 }
 if(profile==='cordon')return {...o,n,blocks:tier+2,goal:0,metric:'Infected',brief:'Clear two thirds of each pack',
  text:'Several packs are moving independently. Thin each one by two thirds. The amber reports show where to search next.'}
 const goal=ceil(n*.7)
 return {...o,n,goal,metric:'Infected',brief:'Clear '+goal+' of '+n+' infected',
  text:'Break up a street gathering. Clear '+goal+' of '+n+' infected. Pick your angle and let the pack bunch up.'}
}
const distance=(a,b)=>hypot(a.x-b.x,a.y-b.y)
function localProfile(i){
 // Small factory yards and the railhead lend themselves to emerging
 // threats. Put roaming packs on streets and heavies in open ground.
 if([0,2,6,9,10,13,16,17,21,24,26,28,30,31,34,37,39,47,51,54,57].includes(i))return 'point'
 if([3,5,7,11,14,18,20,23,27,32,35,38,40,43,46,48,50,53,56,59].includes(i))return 'heavy'
 return 'flush'
}
function plan(game,index,layer,seed=Math.random()){
 const atlas=game.sites,s=atlas[index],tier=s.goals.length
 if(layer==='quick')return task(localProfile(index),tier,seed)
 const pool=atlas.map((p,j)=>j).filter(j=>j!==index&&atlas[j].goals.length===tier)
 const stops=[index]
 let key=seed
 const draw=()=>key=(key*16381+.197)%1
 while(stops.length<=tier&&pool.length){
  const prev=atlas[stops.at(-1)]
  const ranked=pool.map(j=>{
   const d=distance(prev,atlas[j])
   const sep=min(...stops.map(k=>distance(atlas[k],atlas[j])))
   return {j,cost:d+max(0,530-d)*3+max(0,370-sep)*4+draw()*530}
  }).sort((a,b)=>a.cost-b.cost)
  const j=ranked[0].j
  stops.push(j);pool.splice(pool.indexOf(j),1)
 }
 const roles=localProfile(index)==='heavy'?['spear','cordon']:['cordon','spear']
 if(tier===3)roles.push('cordon')
 roles.length=stops.length-1
 // Never promise three clear pads in the tightly built old town.
 roles.push(stops.at(-1)===15?'spear':'trace')
 if(roles.at(-2)===roles.at(-1))roles[roles.length-2]='cordon'
 const op={stops,roles,seed,step:0,bills:[]}
 return task(roles[0],tier,seed,op)
}
// A shorter field call should not outpay a full escort. Keep the final
// sector incentive in the quoted amount so the map and ledger always agree.
const localPay={sweep:[30,43,56],nest:[40,55,72],cut:[46,60,78]}
const sectorPay=(op,step)=>profiles[op.roles[step]].pay[op.stops.length-2]+(step===op.stops.length-1?12:0)
function pay(order,tier,clean=false){
 const role=profiles[order?.profile]
 if(role&&order.op)return sectorPay(order.op,order.op.step)+(clean?10:0)
 const fee=(role?.pay||localPay[order?.mode||order])?.[tier-1]
 return fee==null?null:fee+(clean?(role?4:10):0)
}
function amount(op,from=0){
 return op.roles.reduce((sum,_,i)=>i<from?sum:sum+sectorPay(op,i),0)
}
const legName=(op,i)=>profiles[op.roles[i]].name
// The flight log keeps one line per completed sector. Combine raw shot
// counts for the debrief so accuracy isn't the average of percentages.
function debrief(game){
 const op=game.site.order?.op,last=game.recorder?.last
 if(!op||!last||!game.swarm.hunt)return last
 const rows=[...op.bills.map(b=>b.report).filter(Boolean),last]
 const result={...last,guns:last.guns.map(g=>({...g}))}
 for(const key of ['kills','shots','direct','contacts','duration','assisted','other','unsafe','friendly','giants','vehicles','bridges','drowned','nests','structures'])
  result[key]=rows.reduce((s,r)=>s+(r[key]||0),0)
 for(const key of ['decorations','issued','learned'])
  result[key]=[...new Set(rows.flatMap(r=>r[key]||[]))]
 result.guns.forEach((g,i)=>{
  for(const key of ['shots','contacts','kills','fired','giants','unsafe'])g[key]=rows.reduce((s,r)=>s+(r.guns[i][key]||0),0)
  g.best=max(...rows.map(r=>r.guns[i].best||0))
 })
 result.best=max(...result.guns.map(g=>g.best))
 result.accuracy=result.shots?+(100*result.contacts/result.shots).toFixed(2):null
 result.roundsPerKill=result.direct?+(result.shots/result.direct).toFixed(2):null
 result.hunt={...result.hunt}
 for(const key of ['cleared','total','closed','targets','quota'])result.hunt[key]=rows.reduce((sum,r)=>sum+(r.hunt?.[key]||0),0)
 return result
}
function receipt(game){
 const h=game.swarm.hunt,{op}=game.site.order
 const bills=op?.bills||[],account=game.hangar.bank?.data
 const targetPay=(game.hangar.receipt?.pay||0)+bills.reduce((sum,b)=>sum+b.pay,0)
 const patrolPay=account?max(0,account.flight-h.patrolStart.flight):0
 const patrolKills=account?max(0,4*patrolPay+account.parts-h.patrolStart.parts):0
 return {targetPay,patrolPay,patrolKills,paid:targetPay+patrolPay,
  kills:h.cleared+bills.reduce((sum,b)=>sum+b.kills,0),
  total:h.total+bills.reduce((sum,b)=>sum+b.total,0)}
}
function nextOrder(game){
 const h=game.swarm.hunt,order=game.site.order,op=order?.op
 if(!op||!h?.met||!h.ending||!game.patrol.active)return null
 const step=op.step+1,stop=op.stops[step]
 if(stop==null)return null
 const bill={index:game.siteIndex,report:game.recorder?.last,kills:h.cleared,total:h.total,pay:game.hangar.receipt?.pay||0,patrol:h.patrolStart}
 const next={...op,step,bills:[...op.bills,bill]}
 const tier=game.sites[stop].goals.length
 return {index:stop,order:task(op.roles[step],tier,(op.seed+.381966*step)%1,next)}
}
function select(game,i,s,prior){
 // A selected attack uses open ground, independent of the condition
 // of a defence post. Do not silently turn it into a shelter mission.
 if(prior?.offense&&prior.profile&&profiles[prior.profile]?.mode===prior.mode){
  const op=prior.op
  if(op?op.stops[op.step]===i&&op.roles[op.step]===prior.profile:localProfile(i)===prior.profile)return prior
 }
 const tier=s.goals.length,area=sites[i]
 if(s.post?.empty)return prior?.mode==='sweep'?prior:dispatch('sweep',tier)
 if(s.post)return null
 if(prior&&!prior.offense)return null
 if(!Array.isArray(area))return area?prior?.mode===area?prior:dispatch(area,tier):null
 // Only offer real spans still in service. No resets, even on a retry.
 const live=game.spans.all,rows=game.world.records.rows
 const ids=area.filter(id=>live.some(b=>b.id===id&&!b.broken)&&!(rows.get('s'+id)?.loss>=1))
 if(!ids.length)return prior?.mode==='sweep'?prior:dispatch('sweep',tier)
 return prior?.mode==='cut'&&ids.join()===prior.ids.join()?prior:dispatch('cut',tier,ids)
}
function create(game,nav,{mobs,crowd,radio,spawn,floor,ice,passBy}){
 // Contacts carried over from open flight are still available to the
 // gunner. Keep them out of the objective, its grade and its spawn cap.
 let passers=mobs.length,passingKills=0
 const cleared=()=>game.stats.kills-passingKills
 const packSize=()=>mobs.length-passers
 const {site,stats,world,fx}=game,tier=site.goals.length
 const {x:cx,y:cy,order}=site
 // Win credits and purchases never touch the four-kill patrol counter.
 // Keep the opening remainder so e.g. one kill can earn the last quarter.
 const bank=game.hangar?.bank?.data
 const patrolStart=order.op?.bills?.[0]?.patrol||{flight:bank?.flight||0,parts:bank?.parts||0}
 const bridge=order.ids.map(id=>game.spans.all.find(b=>b.id===id&&!b.broken)).filter(Boolean)
 const profile=order.profile,trace=profile==='trace'
 const lesson=order.lesson,training=lesson==='F03'
 const tutorial=new Set()
 function cue(key,when=true,force=false){
  if(lesson&&when&&!tutorial.has(key)&&radio.story?.([key],!force))tutorial.add(key)
 }
 let thin=0,heavies=0,down=0
 let mode=order.mode,art=null,until=0,elapsed=0,call='',last=0
 let seed=stats.variant??((order.seed*4294967296)>>>0)
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const angle=(stats.variant==null?rand():stats.variant/4294967296)*TAU
 const atGround=new V(),overhead=new V()
 function canopy(x,y,z){
  return game.env.woods?.obscured(atGround.set(x,y,z),3,overhead.set(x,y,z+80))
 }
 const targets=[],markers=[],echoes=[],groups=[],chart=[]
 let initial=0,quota=0,met=false,across=0,half=false,few=false,closed=0
 const dry=(x,y)=>{
  const k=nav.id(x,y),g=nav.grid[k]
  return (g===1||g===2)&&!nav.closed[k]&&nav.valid(x,y)
 }
 // A set of short walkable runs per pack gives the crowd a shared
 // heading. Recheck the next step when rubble alters a street.
 function groundLine(x,y,u,v){
  if(!dry(u,v)||!nav.line(x,y,u,v))return false
  const n=ceil(hypot(u-x,v-y))
  for(let i=1;i<n;i++)if(!dry(x+(u-x)*i/n,y+(v-y)*i/n))return false
  return true
 }
 function run(x,y,a,len){
  const u=cos(a),v=sin(a)
  let d=0
  while(d<len&&dry(x+(d+1)*u,y+(d+1)*v))d++
  return d
 }
 function street(x,y,size){
  let score=Infinity,g
  function trial(u,v){
   if(!dry(u,v))return
   const gap=hypot(u-x,v-y)
   if(gap>score+25)return
   const near=groups.reduce((d,q)=>min(d,hypot(q.x-u,q.y-v)),100)
   const rank=gap+max(0,39-near)*3+max(0,hypot(u-cx,v-cy)-103)*2
   if(rank>score+18)return
   const shift=rand()*.32
   for(let j=0;j<8;j++){
    const a=shift+j*Math.PI/8
    const l=run(u,v,a+Math.PI,19),r=run(u,v,a,19)
    const z=rank-.42*(l+r)-.28*min(l,r)
    if(z<score){score=z;g={x:u,y:v,a,l,r}}
   }
  }
  const stride=max(1,Math.floor(nav.road.length/520))
  for(let j=0;j<nav.road.length;j+=stride){
   const k=nav.road[j],u=nav.x(k),v=nav.y(k)
   if(hypot(u-cx,v-cy)<118)trial(u,v)
  }
  if(score>32){
   for(let j=0;j<120;j++){
    const a=j*2.4,r=Math.sqrt(j)*3.1
    trial(round(x+r*cos(a)),round(y+r*sin(a)))
   }
  }
  if(!g)for(const k of nav.road){trial(nav.x(k),nav.y(k));if(g)break}
  if(!g)return
  g.need=ceil(size*2/3);g.live=g.size=size
  g.code=String.fromCharCode(65+groups.length)
  groups.push(g)
  const u=cos(g.a),v=sin(g.a)
  for(let j=0;j<size;j++){
   let x=g.x,y=g.y
   for(let trial=0;trial<15;trial++){
    const d=(rand()-.5)*min(27,g.l+g.r)*.88+(g.r-g.l)*.23,h=(rand()-.5)*(trial<9?8:4)
    const X=x+d*u-h*v,Y=y+d*v+h*u
    if(!groundLine(x,y,X,Y))continue
    if(trial<11&&mobs.some(m=>hypot(X-m.p.x,Y-m.p.y)<1.17))continue
    x=X;y=Y;break
   }
   const n=rand(),type=n<.18?1:n<.46?3:n<.54&&tier>1?5:n<.61&&tier>1?6:n<.66&&tier===3?7:0
   const heavy=order.big&&j===0
   if(heavy)heavies++
   const m=spawn(training?0:lesson&&(type===5||type===7)?3:heavy?8:type,x,y)
   m.roam={g,sign:rand()<.13?-1:1,pace:.42+rand()*.38,next:0}
  }
 }
 function nestSites(bearing){
  // Require a continuous, clear pad and walkable exits on both ends.
  // The surface gives a weak signature only in night vision. Leave an
  // open apron so even a flight with no NV can trace emerging groups.
  for(let j=0;j<order.n;j++){
   const a=bearing+j*TAU/order.n
   const X=cx+cos(a)*73,Y=cy+sin(a)*73
   let best=Infinity,choice
   for(let i=0;i<1650;i++){
    const r=2.7*Math.sqrt(i),x=round(X+cos(i*2.4)*r),y=round(Y+sin(i*2.4)*r)
    if(r*.45>best+3)break
    if(hypot(x-cx,y-cy)>108||!dry(x,y)||targets.some(t=>hypot(t.p.x-x,t.p.y-y)<50))continue
    let ok=true,low=Infinity,high=-Infinity,roads=0
    for(let u=-9;u<=9&&ok;u++)for(let v=-9;v<=9;v++){
     if(!dry(x+u,y+v)){ok=false;break}
     if(nav.grid[nav.id(x+u,y+v)]===2)roads++
     if(u%4===0&&v%4===0){
      const h=floor(x+u,y+v)
      low=min(h,low);high=max(h,high)
     }
    }
    if(!ok||high-low>1.8)continue
    const score=r*.45+(high-low)*12+abs(roads-55)*.046+max(0,hypot(x-cx,y-cy)-82)
    if(score>=best)continue
    let cover=0
    for(const v of [-4,0,4])for(const u of [-5,0,5]){
     if(canopy(x+u,y+v,low))cover+=4
    }
    if(score+cover<best){best=score+cover;choice={x,y,z:(high+low)*.5}}
   }
   if(!choice)break
   const {x,y}=choice
   const yaw=rand()<.5?0:Math.PI*.5,name='Nest '+(j+1)
   const dx=cos(yaw),dy=sin(yaw)
   const ground=floor(x,y),duration=training?(stats.mission?.assisted?.74:1.05):.78+tier*.16
   const t={p:new V(x,y,ground+.45),name,hp:1,yaw,dx,dy,vent:true,buried:true,ground,
    flash:0,found:false,scan:0,duration,cd:2.1+j*2.7+rand()*2.2,stock:training?0:5+tier*2}
   targets.push(t)
   // A report covers a block, with neither a fixed bearing nor a
   // fixed error. A shot at its centre should rarely find the mouth.
   const dir=TAU*rand(),width=training?46:40+tier*7,offset=width*(.32+.4*rand())
   t.sector={p:new V(x,y,ground),dx:cos(dir)*offset,dy:sin(dir)*offset,width,radius:width,
    nest:t,at:Infinity,until:Infinity,search:true,age:0}
   t.sector.p.x+=t.sector.dx;t.sector.p.y+=t.sector.dy
   if(!trace||!j)echoes.push(t.sector)
  }
 }
 // The first search teaches two separate steps. Walkers mill over
 // each vent, masking the return until their patch of snow is clear.
 // The reserved 18 m apron is dry and walkable even after a retry.
 function guardNest(t,j){
  const count=stats.mission?.assisted?3+j:5+2*j
  const g={x:t.p.x,y:t.p.y,a:t.yaw,guard:true}
  for(let i=0;i<count;i++){
   const a=t.yaw+TAU*(i+.33)/count,d=2.8+rand()*5.4
   const m=spawn(0,g.x+cos(a)*d,g.y+sin(a)*d)
   m.roam={g,sign:rand()<.5?1:-1,pace:.37+rand()*.28,next:0}
  }
  t.cover=count
 }
 function obscured(t){
  let n=0
  for(const m of mobs){
   if(m.street||m.gone||m.sinking||m.hp<=0||!m.roam?.g.guard)continue
   if((m.p.x-t.p.x)**2+(m.p.y-t.p.y)**2<=15**2)n++
  }
  t.cover=n
  return n>0
 }
 function discover(t,quiet=false){
  if(t.found)return
  t.found=true;markers.push(t)
  const i=echoes.indexOf(t.sector)
  if(i>=0)echoes.splice(i,1)
  if(trace&&!echoes.length){
   // A positive sighting uncovers the next lead. Unreported vents
   // already exist in the world and can also be hit out of sequence.
   const next=targets.find(v=>!v.found)
   if(next)echoes.push(next.sector)
  }
  if(!quiet){
   if(training)game.notice('Nest marked   /   40 or 120 mm',2.45)
   else call='nestSpot'
  }
 }
 function emerge(t){
  const s=t.stock%2?1:-1,d=(rand()-.5)*5.5
  const x=t.p.x+d*t.dx,y=t.p.y+d*t.dy
  const start=new V(x-1.6*s*t.dy,y+1.6*s*t.dx,t.ground-.38)
  const X=x-8*s*t.dy,Y=y+8*s*t.dx
  if(!dry(X,Y)){t.stock--;return}
  const m=spawn(rand()<.21?1:3,start.x,start.y,start.z)
  m.emerging={start,end:new V(X,Y,floor(X,Y)+.05),span:1.04}
  m.roam={g:{x:X-s*t.dy*4,y:Y+s*t.dx*4,a:t.yaw+s*Math.PI/2},sign:1,pace:.75,next:0}
  t.cd=t.stock%3===0?10+rand()*5:1.42+rand();t.stock--
  // Reinforcements make full clearance harder. Leave the briefing goal fixed.
  initial++
 }
 function damage(hit,i,w){
  if(mode!=='nest')return
  for(const t of targets){
   if(t.broken||training&&(!t.found||i===0))continue
   const r=t.p.distanceTo(hit.p)
   const f=hit.gallery===t?1:1-smoothstep(r,4.7,[7.8,11,19][i])
   if(f<.01)continue
   G.merit?.contact(hit.trace)
   t.hp=max(0,t.hp-(training?1.4:[.074,.47,1.35][i])*f*(w.damage??1))
   t.flash=.6
   if(t.hp>0)continue
   discover(t,true)
   t.broken=true;closed++;stats.nests=closed
   fx.collapse(t.p);fx.ignite(t.p.clone(),3.1,13,'hunt'+closed)
   game.groundSound(t.p,'fracture','building_collapse',game.pan(t.p))
   if(training){
    cue(closed===targets.length?'CLEAR':'F03C',true,true)
    continue
   }
   call=closed===targets.length?(profile?'ventSealed':'nestWin'):closed+1===targets.length?'nestFinal':'nestDown'
  }
 }
 // Build a centre line over the deck plus two walkable approaches.
 // A fixed bank target would put the queue inside a wall on a bend.
 function approach(x,y,u,v){
  const origin={x,y},out=[]
  for(let i=0;i<53;i++){
   let score=-Infinity,q
   for(let j=0;j<20;j++){
    const a=TAU*j/20,c=cos(a),s=sin(a),X=x+c,Y=y+s
    if(!dry(X,Y)||!nav.line(x,y,X,Y))continue
    const advance=(X-origin.x)*u+(Y-origin.y)*v
    const side=abs((Y-origin.y)*u-(X-origin.x)*v)
    const w=advance-.32*side+(nav.grid[nav.id(X,Y)]===2?.35:0)
    if(w>score&&advance>i*.32&&!out.slice(-6).some(p=>hypot(p.x-X,p.y-Y)<.84)){q={x:X,y:Y};score=w}
   }
   if(!q)break
   out.push(q);x=q.x;y=q.y
  }
  return out
 }
 function span(b,index,n){
  const [x,y]=b.center,L=b.L*.5
  const side=(cx-x)*b.cos+(cy-y)*b.sin>0?1:-1
  const u=b.cos*side,v=b.sin*side
  const t={b,p:new V(x,y,b.z+.39),name:'Span '+String.fromCharCode(65+index),hp:1-b.loss,broken:false}
  targets.push(t);markers.push(t)
  const far=approach(x-u*L,y-v*L,-u,-v)
  const near=approach(x+u*L,y+v*L,u,v)
  const path=far.reverse()
  const a=path.length
  for(let i=0;i<=ceil(b.L);i++){
   const h=i/ceil(b.L)*b.L-L
   path.push({x:x+h*u,y:y+h*v})
  }
  const end=path.length
  path.push(...near)
  const g={x:x-u*(L+9),y:y-v*(L+9),a:Math.atan2(v,u)}
  groups.push(g)
  const lanes=max(1,min(4,Math.floor(b.w/1.1))),phase=Math.floor(rand()*n)
  for(let j=0;j<n;j++){
   const d=(j+.2+rand()*.28)/n
   // Stagger entries. A cut blocks the approach even if the horde
   // would fit across a timber bridge in a single file.
   const k=max(0,round(a-(.49+.51*d)*min(a,50)))
   const q=path[k],w=((j%lanes)-(lanes-1)*.5)*.8+(rand()-.5)*.34
   let X=q.x-v*w,Y=q.y+u*w
   if(!dry(X,Y)){X=q.x;Y=q.y}
   const slot=(j+phase)%n
   const m=spawn(slot%8===1?1:slot%4?0:3,X,Y)
   m.column={t,path,a,end,k:k+1,w,u,v,side,wait:max(0,d*42-a)*.44+j*.27+index*8+max(0,b.rounds-1)*3.5}
   m.roam={g,sign:-1,pace:.62,next:0}
  }
 }
 function advance(m,q,dt){
  const {p}=m,{t,path,a,end,u,v,w,side}=q,b=t.b
  if(q.wait>0){q.wait-=dt;m.vx=m.vy=0;return}
  const dest=path[q.k]
  function breakOff(sign){
   m.roam={g:{x:p.x,y:p.y,a:Math.atan2(v,u)},sign,pace:.48+rand()*.26,next:0};m.column=null
  }
  if(!dest||hypot(dest.x-p.x,dest.y-p.y)>5){breakOff(q.k<end?-1:1);return}
  const d=((p.x-b.center[0])*u+(p.y-b.center[1])*v)-side*(b.cut||0)
  const on=q.k>=a&&q.k<=end
  if(t.broken&&d<-b.gap-.2){
   if(q.k<a-1)return stepTo(m,dest.x,dest.y,m.speed*.72,dt,q)
   return breakOff(-1)
  }
  const inGap=t.broken&&abs(d)<=b.gap+.2
  if(inGap){
   const z=game.env.waterZ(p.x)+.05
   m.wade=ice.active?0:min(1,m.wade+dt*2);m.dip=m.wade*.26
   m.p.z=max(z-.82*m.wade,m.p.z-5*dt)
   if(!ice.active&&(m.ripple-=dt)<0){
    fx.emit(6,new V(p.x,p.y,z),0,0,.04,1.14,.91,0,.35);m.ripple=1
   }
  }else if(m.wade>0){
   m.climb=min(1,(m.climb||0)+dt)
   m.p.z+=min(1,dt*3)*(floor(p.x,p.y)-m.p.z)
   m.wade=max(0,m.wade-dt*.72);m.dip=m.wade*.72
   m.vx=m.vy=0
   if(!m.wade)m.climb=0
   return
  }
  let x=dest.x-v*w,y=dest.y+u*w
  if(!on&&!dry(x,y)){x=dest.x;y=dest.y}
  stepTo(m,x,y,m.speed*(inGap?(ice.active?.41:.11):.78),dt,q,inGap)
  if(q.k>end&&!q.passed){q.passed=true;if(closed<targets.length)across++;if(across===3&&closed<targets.length)call='cutEarly'}
 }
 function stepTo(m,x,y,speed,dt,q,drop=false){
  const p=m.p,dx=x-p.x,dy=y-p.y,d=hypot(dx,dy)
  if(d<.28){if(q)q.k++;return}
  const delta=Math.atan2(dy,dx)-m.face
  m.face+=Math.atan2(sin(delta),cos(delta))*min(1,dt*6.6)
  speed*=.97+.052*sin(m.age*2.7+m.flaw)+m.limp*sin(m.stride+m.flaw)
  m.vx=dx*speed/d;m.vy=dy*speed/d
  const l=min(speed*dt,d)
  const X=p.x+l*dx/d,Y=p.y+l*dy/d
  // A diagonal can graze a blocked corner between two route samples.
  // Replan before crossing that last fraction of a metre at the quay.
  if(!drop&&!q&&!dry(X,Y)){
   m.roam.next=0;m.vx=m.vy=0
   return
  }
  p.x=X;p.y=Y
  if(!drop){
   const z=floor(p.x,p.y)+.05
   p.z+=min(1,dt*14)*(z-p.z)
  }
  G.footfall(m,l)
 }
 // Active searches keep each pack in its reported neighbourhood. Walk
 // around it, looking for clear turns rather than flipping direction
 // on an invisible line. Each person remembers the last turn.
 function roam(m,dt){
  const r=m.roam,p=m.p,{g}=r
  if(r.pause>0){r.pause-=dt;m.vx=m.vy=0;return}
  if((r.next-=dt)<=0||hypot(m.tx-p.x,m.ty-p.y)<.8){
   const dx=g.x-p.x,dy=g.y-p.y,home=hypot(dx,dy)
   const heading=r.course??g.a+(r.sign<0?Math.PI:0)
   const aim=home<5?heading:Math.atan2(dy,dx)-r.sign*(home>19?.47:home>12?1.14:1.75)
   let found=false
   for(let j=0;j<12;j++){
    const a=aim+(rand()-.5)*(.6+j*.56),d=(.61+rand()*.39)*(j<4?9:4)
    const x=p.x+cos(a)*d,y=p.y+sin(a)*d
    if(j<5&&Math.cos(a-heading)<-.43||hypot(g.x-x,g.y-y)>max(g.guard?12:21,home-.4)||!groundLine(p.x,p.y,x,y))continue
    m.tx=x;m.ty=y;r.course=a;found=true;break
   }
   if(!found){r.pause=.37;r.course=heading+r.sign*1.13;r.next=0;return}
   if(rand()<.093)r.pause=.32+rand()*.85
   r.next=2+rand()*2.2
  }
  stepTo(m,m.tx,m.ty,m.speed*r.pace,dt)
 }
 function launch(){
  if(mode==='nest'){
   // Retry a cramped layout off the original bearing. Commit only
   // checked pads, never a marker whose vent cannot actually spawn.
   nestSites(angle)
   if(targets.length<order.n){
    const first=targets.splice(0),zones=echoes.splice(0)
    nestSites(angle+TAU*.19)
    if(targets.length<first.length){
     targets.splice(0,targets.length,...first);echoes.splice(0,echoes.length,...zones)
    }
   }
   if(training)targets.forEach(guardNest)
   if(targets.length)art=G.scenery(game,{ship:false,d:{id:'Nest hunt'},nests:targets})
   else mode='sweep'
  }
  if(mode==='cut'&&!bridge.length)mode='sweep'
  if(mode==='cut'){
   bridge.forEach((b,j)=>span(b,j,ceil((14+tier*7)/bridge.length)))
   quota=ceil(packSize()/2)
  }else{
   const nests=mode==='nest',backup=order.mode!==mode
   const n=training?0:nests?(trace?18+11*tier:5*tier+4):backup?counts[tier]:lesson&&stats.mission?.assisted?26:order.n
   const packs=nests?(trace?tier+2:2):order.blocks||order.big||(profile==='flush'?tier+1:tier+2)
   for(let i=0;n&&i<packs;i++){
    const a=angle+TAU*(i+.33)/packs,r=42+rand()*37
    street(cx+cos(a)*r,cy+sin(a)*r,Math.floor(n/packs)+(i<n%packs?1:0))
   }
   if(mode==='sweep')quota=lesson?packSize():order.blocks?0:order.big?min(packSize(),order.goal):ceil(packSize()*.7)
   // A sealed site may have fewer exit pads after changes to the terrain.
   // Count the live groups and vents. Never require a fictitious target.
   if(nests&&trace)quota=ceil(packSize()*2/3)
  }
  initial=packSize()
  down=heavies
  const intro=profile==='point'&&mode==='nest'?'ventIntro':order.big?'heavyIntro':mode+'Intro'
  if(lesson)radio.story?.([lesson+'A',lesson+'B'])
  else radio.field?.(intro,true)
  stats.nests=0;stats.wave=1
 }
 function main(){
  if(order.blocks)return thin+' / '+groups.length+' packs'
  if(order.big)return (heavies-down)+' / '+heavies+(heavies===1?' Big Boy':' Big Boys')
  return mode==='sweep'?(met?cleared()+' / '+initial:cleared()+' / '+quota)+' cleared':
   mode==='cut'?closed+' / '+targets.length+(targets.length===1?' span':' spans'):closed+' / '+targets.length+(targets.length===1?' nest':' nests')
 }
 const next=order.op&&order.op.step+1<order.op.stops.length
 function phase(){
  if(mode==='cut')return cleared()+(cleared()>=quota?'':' / '+quota)+' cleared · '+across+' across'
  if(order.big||mode==='nest'||order.blocks)
   return cleared()+(quota>cleared()?' / '+quota:'')+' cleared'
  return max(0,initial-cleared())+' remaining'
 }
 function label(){
  if(lesson&&met)return 'Task complete'
  if(until)return next?'Continuing search':'Returning to patrol'
  if(met)return mode==='cut'?(clean()?'Early cut · Bonus secured':'Crossing closed'):
   clean()?'Full clearance':'Clear all for +'+(order.profile&&!order.op?4:10)+' CR'
  if(training&&closed<targets.length){
   if(!echoes.length)return 'Fire on the marks · 40 or 120 mm'
   if(echoes.every(e=>e.nest.cover))return 'Clear walkers to expose the pulses'
   if(game.sensor!==3)return 'Cycle optics [V] · Night vision'
   if(echoes.some(e=>e.nest.scan>0))return 'Hold steady until marked'
   return markers.some(x=>!x.broken)?'Fire on the mark · 40 or 120 mm':'Hold sight over a faint pulse'
  }
  if(mode==='nest'&&closed<targets.length){
   if(!echoes.length)return targets.length===1?'Destroy the marked vent':'Destroy marked nests'
   if(!game.hangar?.nv)return echoes.some(e=>e.radius<=13)?'Tracks narrowed · Fire inside':'No NV · Trace emerging groups'
   if(game.sensor!==3)return 'Use NV · Find the faint pulse'
   return echoes.some(e=>e.nest.scan>0)?'Hold steady to mark':'Scan for a faint pulse'
  }
  if(mode==='cut')return closed<targets.length?(targets.length===1?'Break the span':'Break marked spans')+' · 40 or 120 mm':'Clear half the pack'
  if(order.blocks)return 'Clear two thirds of each pack'
  if(order.big&&down)return 'Big Boy · Direct heavy fire'
  if(order.op)return 'Clear the stragglers'
  return 'Sweep the streets · No time limit'
 }
 const clean=()=>met&&(mode==='cut'?across*3<initial:cleared()>=initial)
 const grade=()=>clean()?(mode==='cut'?'Early cut':'Area clear'):mode==='cut'?'Route closed':
  order.big?(heavies===1?'Big Boy down':'Heavies down'):order.blocks?'Streets clear':mode==='nest'?(targets.length===1?'Vent sealed':'Nests sealed'):'Sweep complete'
 function finish(){
  if(!met||until||game.paused||game.isTitle)return
  until=elapsed+.8;game.trigger=false
 }
 const projected=new V()
 function locate(t,dt){
  const area=t.sector,nv=game.hangar?.nv
  if(training&&obscured(t)){t.scan=0;return}
  if(echoes.includes(area)){
   area.age+=dt
   // Ground reports refine the search after a long hold. Without NV the
   // last report remains an area, never an automatic positive marker.
   const e=training?smoothstep(area.age,32,89):smoothstep(area.age,nv?64:19,nv?116:57)
   area.radius=area.width+((training?7:11)-area.width)*e
   const f=area.radius/area.width
   area.p.x=t.p.x+area.dx*f;area.p.y=t.p.y+area.dy*f
  }
  let steady=false
  if(nv&&game.sensor===3&&!game.chase&&!game.airView?.active){
   const camera=game.env.camera
   projected.copy(t.p).project(camera)
   if(abs(projected.x)<=1&&abs(projected.y)<=1&&abs(projected.z)<=1){
    const dx=(projected.x+1)*innerWidth*.5-game.aim.x,dy=(1-projected.y)*innerHeight*.5-game.aim.y
    const px=innerHeight/(2*Math.tan(camera.fov*Math.PI/360)*max(1,camera.position.distanceTo(t.p)))
    const band=max(innerHeight<530?13:10,min(43,px*5.7))*(training&&stats.mission?.assisted?1.25:1)
    steady=hypot(dx,dy)<=band&&!world.screened?.(t.p,.3,camera.position)
        &&!game.env.groves?.obscured(t.p,.3,camera.position)
   }
  }
  t.scan=max(0,t.scan+(steady?dt:-dt*1.7))
  if(t.scan>=t.duration)discover(t)
 }
 function scan(dt){
  for(const t of targets){
   if(t.broken)continue
   if(mode==='cut'){
    t.hp=1-t.b.loss
    if(t.b.broken){
     t.broken=true;closed++
     call=closed===targets.length?'cutLoose':'cutMore'
    }
   }else{
    t.flash=max(0,t.flash-dt)
    if(!t.found)locate(t,dt)
    if(t.stock&&(t.cd-=dt)<=0&&packSize()<62)emerge(t)
   }
  }
  art?.tick(dt)
 }
 function contacts(){
  // Soft search areas indicate streets, never individual actors behind
  // cover. Once found, only normal equipment can tag moving contacts.
  if(mode==='nest'&&closed<targets.length)return
  if(last>elapsed)return
  last=elapsed+1.6;echoes.length=0
  const origin=G.canTrack?.(game)&&game.handling?.orbit(),processor=!!game.hangar?.has?.('watch')
  for(const m of mobs){
   if(m.street||m.gone||m.sinking||m.emerging)continue
   const g=m.roam.g
   if(!met&&(order.blocks&&g.size-g.live>=g.need||order.big&&down&&m.type!==8))continue
   // A search circle may recall a street, never follow an unseen
   // individual into cover. The last report stays coarse until a
   // valid optical contact updates it.
   const seen=origin&&G.visibleContact(m)&&G.trackStrength(origin,m.p,processor)>.12
   const pos=seen?m.p:m.report||m.roam.g
   const x=round(pos.x/23)*23,y=round(pos.y/23)*23
   if(seen){const report=m.report??={};report.x=x;report.y=y}
   const group=order.blocks&&!met?g:null
   if(echoes.some(e=>group?e.group===group:(e.p.x-x)**2+(e.p.y-y)**2<1225))continue
   echoes.push({p:new V(x,y,floor(x,y)+.8),at:game.t+11,until:game.t+4,search:true,group})
  }
 }
 // Released survivors continue on their own feet. Where a clear walk
 // joins a block, merge onto it. In an isolated yard, keep wandering.
 function disperse(m,dt){
  const p=m.p,s=m.street
  if(m.age>=s.joinAt&&G.roamers){
   s.joinAt=m.age+3+rand()*5
   s.join=G.roamers.index().closest(p.x,p.y,34,(x,y)=>groundLine(p.x,p.y,x,y))
  }
  const q=s.join
  if(!q||!groundLine(p.x,p.y,q.x,q.y)){s.join=null;roam(m,dt);return}
  if((p.x-q.x)**2+(p.y-q.y)**2<1){
   G.roamers.join(m,q);m.roam=null
  }else stepTo(m,q.x,q.y,m.speed*.72,dt)
 }
 function release(){
  for(const m of mobs){
   if(m.street||m.gone)continue
   const {x,y}=m.p
   m.street={x,y,len:34,joinAt:m.age+rand()*4,coast:disperse}
   m.roam={g:{x,y,a:m.face},sign:rand()<.5?1:-1,pace:.65+rand()*.24,next:0}
   m.emerging=m.column=null
  }
 }
 function tick(dt){
  elapsed+=dt
  scan(dt)
  if(training&&echoes.some(e=>!e.nest.cover)){
   if(game.sensor!==3)cue('NIGHT',elapsed>11)
   else cue('FIX',elapsed>9&&!markers.length)
  }
  let n=0
  passers=0
  if(order.blocks)for(const g of groups)g.live=0
  const was=down;down=0
  for(const m of mobs){
   if(m.gone)continue
   m.age+=dt;m.hurt=max(0,m.hurt-dt)
   if(m.street){
    if(passBy(m,dt)){mobs[n++]=m;passers++}
    continue
   }
   if(!m.sinking&&!m.fall?.air&&ice.trap(m))ice.drown(m)
   if(m.sinking){
    if((m.sinking-=dt)<=0){stats.kills++;game.city?.score(false);continue}
    m.p.z-=dt*4.5
    if(m.fall)for(let k=2;k<45;k+=3)m.bones[k]-=dt*4.5
   }else if(m.fall){
    m.column=null;m.emerging=null;m.roam.next=0
    crowd.step(m,dt,nav)
    if(m.gone)continue
   }else if(m.emerging){
    const {start,end,span}=m.emerging
    const u=min(1,m.age/span)
    m.face=Math.atan2(end.y-start.y,end.x-start.x)
    m.p.lerpVectors(start,end,u)
    m.p.z+=1.34*sin(u*Math.PI)
    G.footfall(m,m.speed*dt)
    if(m.age>=span)m.emerging=null
   }else if(m.column)advance(m,m.column,dt)
   else roam(m,dt)
   if(m.type===8)down++
   if(order.blocks)m.roam.g.live++
   mobs[n++]=m
  }
  mobs.length=n
  n-=passers
  if(order.blocks){
   const count=groups.reduce((a,g)=>a+(g.size-g.live>=g.need),0)
   if(count!==thin){thin=count;last=0}
  }
  if(order.big&&was!==down)last=0
  contacts()
  if(mode==='sweep'&&!met&&!half&&!order.big&&n<=initial*.5){
   half=true
   if(lesson)cue('F11C',true,true)
   else call='sweepHalf'
  }
  const ready=closed===targets.length&&cleared()>=quota&&(!order.big||!down)&&(!order.blocks||thin===groups.length)
  if(!met&&ready){
   met=true;last=0
   call=profile&&n>0?(mode==='nest'?'ventSealed':order.big?'passWin':'sweepWin'):mode+'Win'
   game.notice('Task complete   /   '+grade(),2.4)
  }
  if(!few&&n<=4&&n>0&&met&&!call&&mode==='sweep'){few=true;call='sweepFew'}
  if(!lesson&&call&&radio.field?.(call,met))call=''
  if(met&&(!n||training)&&!until)until=elapsed+2.6
  if(until&&elapsed>=until&&!game.rounds.length&&!world.tanks?.pending&&
    (!next||!mobs.some(m=>m.sinking||m.emerging))&&
    (radio.remaining<.06||elapsed>until+5.25))game.finish(true)
 }
 launch()
 return {mode,markers,chart,echoes,targets,patrolStart,tick,finish,main,phase,label,grade,hit:damage,release,next,
  get packs(){return groups},get big(){return down},get thin(){return thin},
  passingKill(){passingKills++},
  intercept:(ray,surface)=>art?art.intercept(ray,surface):surface,
  dispose(){art?.dispose()},get name(){return profile&&mode===order.mode?order.name:names[mode]},
  get searching(){return mode==='nest'&&closed<targets.length&&echoes.length>0},
  get ending(){return !!until},get met(){return met},get clean(){return clean()},get total(){return initial},
  get cleared(){return cleared()},get quota(){return quota},get across(){return across},get closed(){return closed}}
}
G.hunts={create,select,dispatch,sites,plan,pay,amount,legName,receipt,nextOrder,debrief}
})(window.Nightfall ||= {})
