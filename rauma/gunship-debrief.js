// Local action log. This is diagnostic history, independent of the manifest,
// the shared equipment bank and map damage. Never use it to change a score.
;(function(G){
'use strict'
const key='nightfall.flights.1',limit=60
const gun=i=>['25 mm','40 mm','120 mm'][i]||'Friendly fire'
const source=k=>typeof k==='number'?(k===0?'Walker pair':G.infected.kinds[k]?.[3]):k||'Infected'
const elapsed=t=>Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0')
const kindName=k=>({raid:'Tern',air:'Relief',para:'Parachute team',foot:'Foot patrol',convoy:'Evacuation van',lift:'Helicopter',van:'Rescue van'})[k]||'Team'
const precise=x=>Math.round(x*10)/10
function storage(open){
 // Read the latest copy on each completion so a second tab doesn't replace
 // earlier sorties. Read failures or exhausted storage can't block a retry.
 let memory=[],local=true
 function valid(r){
  return r?.version===1&&Number.isFinite(r.at)&&Array.isArray(r.posts)&&r.posts.every(h=>h&&typeof h.name==='string')&&
   Array.isArray(r.events)&&r.events.every(e=>e&&Number.isFinite(e.t))&&Array.isArray(r.legs)&&r.legs.every(Boolean)&&Array.isArray(r.guns)&&r.guns.every(Boolean)
 }
 function read(){
  if(!local)return memory
  try{
   const a=JSON.parse(open().getItem(key)||'[]')
   if(Array.isArray(a))memory=a.filter(valid).slice(0,limit)
  }catch{local=false}
  return memory
 }
 function add(row){
  memory=[row,...read()].slice(0,limit)
  if(!local)return
  try{open().setItem(key,JSON.stringify(memory))}
  catch{
   // Keep the entire log for this session, even with private storage.
   local=false
  }
 }
 return {add,read,get local(){return local}}
}
// The long campaign can outlast the sixty full debriefs. Keep totals and
// the most recent eight tries per flight locally, alongside the detailed log.
// A start is a deployed story mission, never a briefing, route or side call.
const attemptKey='nightfall.attempts.1'
function campaignLog(open=()=>localStorage,history=storage(open)){
 let memory=[],local=true
 const recent=8
 const story=r=>r?.mode==='Story'&&/^[MF]\d\d$/.test(r.id)&&+r.flightNo>=1&&+r.flightNo<=30
 function start(rows,r){
  let row=rows.find(f=>f.id===r.id)
  if(!row){
   row={id:r.id,flightNo:r.flightNo,title:r.title,starts:0,retries:0,lost:0,restarted:0,left:0,interrupted:0,won:0,testing:0,reserve:0,recent:[]}
   rows.push(row)
   rows.sort((a,b)=>a.flightNo-b.flightNo)
  }
  const last=row.recent.at(-1)
  if(last?.result==='active'){last.result='interrupted';row.interrupted++}
  row.starts++
  row.retries=row.starts-1
  if(r.testing)row.testing++
  if(r.reserve)row.reserve++
  const item={attempt:row.starts,at:r.at,build:r.build,result:'active',testing:r.testing,reserve:r.reserve,perk:r.perk,
   equipment:r.equipment,mastered:r.mastered}
  if(row.recent.length>=recent)row.recent.shift()
  row.recent.push(item)
  return item
 }
 function finish(row,item,r,result){
  row[result]++
  item.result=result
  if(result==='won'&&!row.clearedOn)row.clearedOn=item.attempt
  if(!r)return
  Object.assign(item,{seconds:r.duration,wave:r.wave,stages:r.stages,kills:r.kills,losses:r.lost,friendly:r.friendly,
   shots:r.shots,contacts:r.contacts,accuracy:r.accuracy,reason:r.summary?.title,
   guns:r.guns.map(g=>({name:g.name,shots:g.shots,contacts:g.contacts,kills:g.kills,ammo:g.ammo})),
   warnings:r.warningCount,automatic:r.events.filter(e=>e.key==='pulse'&&e.auto).length})
 }
 function read(){
  if(!local)return memory
  let raw
  try{raw=open().getItem(attemptKey)}catch{local=false;return memory}
  let rows=[]
  if(raw){
   try{
    const a=JSON.parse(raw)
    if(Array.isArray(a))rows=a.filter(f=>f&&Number.isInteger(f.starts)&&f.starts>0&&
     Array.isArray(f.recent)&&f.recent.every(k=>k&&Number.isFinite(k.at))&&/^[MF]\d\d$/.test(f.id)).slice(0,30)
   }catch{}
  }else{
   // Build 71 introduced both the new save and reliable flight numbers.
   // Its completed reports can be recovered, but 'left' had no exit reason.
   for(const r of history.read().slice().reverse()){
    if(r.build!==71||!story(r)||!['won','lost','left'].includes(r.result))continue
    const item=start(rows,r)
    finish(rows.find(f=>f.id===r.id),item,r,r.result)
   }
  }
  return memory=rows
 }
 function save(rows){
  memory=rows
  if(local)try{open().setItem(attemptKey,JSON.stringify(rows))}catch{local=false}
 }
 function begin(r){
  if(!story(r))return
  const rows=read(),item=start(rows,r)
  r.attempt=item.attempt
  save(rows)
 }
 function end(r,reason){
  if(!r?.attempt)return
  const rows=read(),row=rows.find(f=>f.id===r.id),item=row?.recent.at(-1)
  // Never recreate a stale sortie after a full reset or a newer start.
  if(item?.result!=='active'||item.at!==r.at||item.attempt!==r.attempt)return
  const outcome=reason==='interrupted'?reason:r.result==='left'&&reason==='restart'?'restarted':r.result
  if(!['won','lost','left','interrupted','restarted'].includes(outcome))return
  finish(row,item,outcome==='interrupted'?null:r,outcome)
  save(rows)
 }
 return {read,begin,end,reset:()=>save([]),get local(){return local}}
}
function describe(r){
 const {posts,events,legs,id,people,required,minimum}=r
 const survivors=posts.filter(h=>h.left>0)
 const index=events.findLastIndex(e=>e.key==='loss'&&e.left===0)
 const last=events[index],hurt=events.findLast(e=>e.key==='loss')
 const pickup=legs.find(l=>l.kind==='lift')
 const reason=legs.find(l=>l.state==='failed')||legs.find(l=>l.state!=='complete')
 function loss(e){
  if(!e)return ''
  if(e.source==='Walker pair')return 'Two walkers reached '+e.post+' together.'
  if(e.source==='Big Boy')return 'Big Boy brought down '+e.post+' in one breach.'
  if(e.source==='Bandits')return 'Bandits opened fire on '+e.post+' and killed '+e.n+'.'
  if(e.source==='Tank fire')return 'A tank explosion hit '+e.post+'.'
  if(e.friendly)return 'Your '+e.source+' fire hit '+e.post+' and killed '+e.n+'.'
  const who=e.source==='Swarm'?'The swarm':e.source==='Plated'?'An armoured attacker':'A '+e.source.toLowerCase()
  return who+' reached '+e.post+(e.left?' and killed '+e.n+'.':e.n===1?' and killed the last person inside.':' and killed the last '+e.n+' inside.')
 }
 const held=survivors.map(h=>h.name).join(' and ')
 const inFlight=events.findLast(e=>e.key==='depart'&&e.kind==='lift')
 const evac=pickup?.done>=pickup?.need?'The helicopter got '+pickup.done+' out safely.':
  inFlight?'The helicopter was still outbound.':pickup?.started?'The helicopter had not cleared the pickup.':'Pickup had not started.'
 if(r.result==='won'&&r.shooting)return G.merit.victory(r)
 if(r.result==='won')return {title:'Mission complete',text:r.lost?r.lost+' lost across the flight.':'No casualties.'}
 if(r.exit==='restart')return {title:'Flight restarted',text:'Restarted before the objective was decided.'}
 if(r.result==='left')return {title:'Flight ended early',text:'Returned to operations before the objective was decided.'}
 if(people<minimum&&minimum>1)return {title:'Library below strength',text:loss(hurt)+' '+people+' remained. The library needed '+minimum+' alive.'}
 if(r.tern&&r.teamLost>=4){
  const final=events.findLast(e=>e.key==='team'&&e.kind==='raid')
  return {title:'Tern lost',text:(final?.friendly?'Your fire':final?.source||'The attack')+' took out the last member of Tern. At least one of the four must reach the pickup with the objective.'}
 }
 const van=['M05','F17','F28'].includes(id)&&!posts[0]?.left
 if(last&&(survivors.length<required||van)){
  const earlier=events.slice(0,index).findLast(e=>e.key==='loss'&&!e.left)
  const detail=van?(id==='F28'?'At least one passenger on bus six had to reach the drop point.':id==='F17'?'Tern needed someone in the van to deliver the ledger.':'The escort cannot deliver the supplies alone.'):
   !survivors.length&&posts.length>1?(earlier?earlier.post+' had already fallen. ':'')+(id==='M06'?'Neither bank held.':'No shelter held.'):
   required>1&&posts.length===2?(id==='M11'?'Aava and the quay both had to hold.':'Both rail buildings had to hold.') :
   required>1?'Only '+held+' held. Two posts had to stay occupied.':'Nobody remained inside.'
  const road=legs.find(l=>l.kind==='convoy'&&l.state==='complete')
  const after=road&&!pickup?'The van got '+road.done+' out safely. One shelter still had to hold through wave '+r.stages+'.':''
  return {title:last.post+(last.friendly?' lost to our fire':last.source==='Big Boy'?' destroyed':' overrun'),
   text:[loss(last),detail,pickup?evac:after].filter(Boolean).join(' ')}
 }
 if(reason){
  const {step,kind,post,need,done}=reason,what=kindName(kind),move=kind==='lift'||kind==='convoy'
  const unit=events.findLast(e=>e.step===step&&e.key==='team')
  const vehicle=events.findLast(e=>e.step===step&&e.key==='vehicle')
  const door=events.findLast(e=>e.post===post&&e.key==='loss')
  const rest=held&&held!==post?' '+held+' still held.':''
  const tally=done+' of '+need+(move?' evacuated.':' reached shelter.')
  if(reason.blocked||!reason.started&&door&&!door.left){
   const remaining=reason.inside??door?.left,below=remaining>0
   return {title:below?'Too few at '+post:post+(door?.friendly?' lost to our fire':door?.source==='Big Boy'?' destroyed':' overrun'),
    text:[loss(door),below?'Only '+remaining+' remained. '+what+' pickup needed '+(reason.minimum||need+1)+' inside so one could stay.':
     'The '+what.toLowerCase()+' needed an occupied building at '+post+'.'+rest].join(' ').trim()}
  }
  if(vehicle)return {title:what+' lost',text:(vehicle.friendly?'Your fire':vehicle.source==='Infected'?'Infected':vehicle.source)+' destroyed the '+what.toLowerCase()+' at '+post+'. '+tally}
  const out=post+' · '+tally
  if(door&&!door.left&&(!unit||unit.t<=door.t))return {title:post+(door.friendly?' lost to our fire':' overrun'),text:loss(door)+' The '+what.toLowerCase()+' could not finish. '+tally+rest}
  const where=unit?.phase==='winch'?'on the hoist':move?'on the way to the '+(kind==='lift'?'hoist':'van'):'on the way to shelter'
  const culprit=unit?.source==='Tank fire'?'A tank explosion':unit?.friendly?'Your '+unit.source+' fire':unit?.source==='Walker pair'?'A walker':unit?.source==='Swarm'?'The swarm':unit?.source==='Infected'?'The infected':'A '+(unit?.source||'contact').toLowerCase()
  return {title:post+(move?' pickup failed':' relief cut off'),text:out+' '+(unit?culprit+' killed '+(move?'a passenger':'a team member')+' '+where+'.':
   'Keep the route open until the '+what.toLowerCase()+' is clear.')+rest}
 }
 return {title:r.fallback||'Objective lost',text:loss(hurt)||r.objective||''}
}
function debrief(game,open=()=>localStorage){
 const history=storage(open),medals=G.merit.medals(open),attempts=campaignLog(open,history)
 let flight=null,last=null,t0=0,high=0,watch=null
 const time=()=>precise(Math.max(0,game.t-t0))
 const shName=i=>game.swarm.shelters[i]?.name||''
 const snapshot=h=>({name:h.name,id:h.id,start:h.start,left:h.left,saved:h.saved,shield:h.shield,damage:precise(h.loss||0),friendly:h.friendly,friendlyDamage:+(h.friendlyDamage||0).toFixed(5)})
 function begin(){
  last=null
  const {site,stats:s,swarm,campaign}=game,run=campaign?.run,d=run?.d,data=game.hangar?.bank?.data
  t0=game.t;high=0
  flight={version:1,at:Date.now(),build:G.build||0,id:d?.id||'',flightNo:d&&!d.side?d.number:undefined,title:d?.title||site.order?.name||'Defence',location:site.location,
   weather:site.weather,season:site.season,time:site.time,mode:d?d.side?'Optional':'Story':site.order?.black?'Black '+site.order.black.slice(1):'Open world',
   testing:!!game.hangar?.testing,reserve:!!run?.reserve,perk:run?.ward?'Mira':run?.early?'Olli':'',equipment:[...(data?.owned||run?.kit||[])],mastered:[...(data?.mastered||[])],
   variant:s.variant,altitude:game.altitude?.now,tern:d?.kind==='raid',profile:s.mission?.strength,required:swarm.shelters.length?d?.hold||1:0,minimum:d?.id==='M01'?8:1,
   objective:site.order?.text||d?.task||'',stages:s.stages?.length,legs:[],events:[],posts:swarm.shelters.map(snapshot),guns:game.guns.map((w,i)=>({...G.merit.gun(),name:gun(i),capacity:w.capacity,ammo:w.round,power:w.power}))}
  if(s.assignment)flight.legs=(site.order.legs||[site.order]).map((l,step)=>({step,kind:l.plan.kind,post:shName(l.goal),goal:l.goal,wave:l.wave,need:l.need,done:0,state:'pending'}))
  attempts.begin(flight)
  game.journal?.begin()
  watch=threats(game,flight,event)
 }
 function event(key,sh,fields={}){
  if(!flight)return
  const s=game.stats,step=s.assignment?.step||0,leg=flight.legs[step]
  const e={t:time(),wave:s.wave,step,key,post:sh?.name,left:sh?.left,...fields}
  if(key==='wave'){e.kills=s.kills;e.lost=(s.lost||0)+(s.teamLost||0);e.shots=s.shots;e.people=s.people}
  if(leg){
   if(key==='start'){leg.started=e.t;leg.state='active'}
   if(key==='blocked'){leg.blocked=true;leg.inside=e.left;leg.minimum=e.minimum}
   if(key==='result'){leg.done=e.n;leg.state=e.n>=leg.need?'complete':'failed';leg.end=e.t}
  }
  if(flight.events.length>=144)flight.events.shift()
  flight.events.push(e)
 }
 function tick(){
  if(!flight)return
  high=Math.max(high,game.swarm.mobs.length)
  watch?.tick()
 }
 function end(ok,fallback='',exit='leave'){
  if(!flight)return last
  const {stats:s,swarm}=game,r=flight
  r.posts=swarm.shelters.map(snapshot)
  Object.assign(r,{result:ok===null?'left':ok?'won':'lost',duration:time(),wave:s.wave,people:s.people,lost:(s.lost||0)+(s.teamLost||0),
   rescued:s.rescued,reinforced:s.reinforced,inTransfer:s.inTransfer,teamLost:s.teamLost,returned:s.returned,friendly:(s.friendly||0)+(s.teamFriendly||0),
   treated:s.treated,braced:s.braced,kills:s.kills,assisted:s.assisted,shots:s.shots,hits:s.hits,breaches:s.breaches,peak:high,
   warningCount:r.events.filter(e=>e.key==='critical').length,finalAltitude:game.altitude?.now,fallback})
  r.guns.forEach((g,i)=>{g.shots=s.byGun?.[i]||0})
  G.merit.complete(r,game)
  if(ok===null)r.exit=exit
  r.summary=describe(r)
  attempts.end(r,r.exit)
  medals.record(r)
  game.journal?.finish(r)
  flight=null;watch=null;last=r
  history.add(r)
  return last
 }
 const fire=i=>flight?G.merit.shot(flight.guns[i]):null
 return {begin,event,tick,end,history,attempts,interrupt:()=>attempts.end(flight,'interrupted'),medals,fire,get active(){return !!flight},get last(){return last},get risk(){return watch?.risk||null}}
}
// Distress calls are about the outcome, not a second contact detector.
// The optional 65 m perimeter alarm still answers "is someone nearby?".
// Count the damage a group can do at this door within the reaction
// window. The route lengths include detours around buildings and ice.
function threats(game,flight,event){
 const {swarm,stats}=game,{shelters,radio,support}=swarm
 const {id,required,minimum}=flight
 const road=['M05','F17','F28'].includes(id)
 let next=-1,lastCall=-100,lastPost=-1,risk=null,ring=-100
 const lanes=shelters.map(h=>({h,pressure:0,pair:0,heavy:false,until:0,spoken:-100,previous:0}))
 function tick(){
  const t=game.t
  if(t<next||!lanes.length)return
  next=t+.16
  const {nav}=swarm,task=stats.assignment,op=support.current
  const occupied=lanes.reduce((n,a)=>n+Number(a.h.left>0),0)
  const moving=op?.required&&!op.end,van=moving?op.van:null
  let exposed=Infinity,possible=0,waiting=0
  if(moving)for(const u of op.unit){
   if(u.phase==='wait')waiting++
   else if(u.phase!=='dead'&&u.phase!=='skip'&&!u.returning)possible++
  }
  for(const a of lanes){a.pressure=a.pair=0;a.heavy=false}
  for(const m of swarm.mobs){
   if(m.gone||m.hidden||m.inside||m.street||m.sinking||m.emerging||m.fall)continue
   const a=lanes[m.goal],v=Math.max(1,m.speed)
   if(a&&a.h.left){
    const dist=nav.length[m.goal][nav.id(m.p.x,m.p.y)]
    const heavy=m.type===8
    if(dist<=Math.min(51,v*(heavy?15:m.type===9?12:10))){
     if(heavy)a.heavy=true
     else if(m.type===0)a.pair++
     else a.pressure+=G.infected.kinds[m.type][4]
    }
   }
   if(!moving||m.type===8||m.jump||m.bank||m.wade>.02)continue
   for(const u of op.unit)if(u.phase==='walk')exposed=Math.min(exposed,m.p.distanceTo(u.p))
   if(van?.hp>0)exposed=Math.min(exposed,m.p.distanceTo(van.p))
  }
  let best=null,bestRank=-1
  for(const a of lanes){
   const h=a.h
   h.urgency=0
   if(!h.left)continue
   const here=moving&&op.sh===h
   // Once the first relief team is inside, the upcoming hoist still
   // needs two at this door even during the handover.
   const leg=flight.legs.find(l=>l.goal===h.index&&l.state!=='complete'&&l.state!=='failed'&&
    !(here&&!op.med&&l.step===task?.step&&op.arrived>=l.need))
   const pickup=leg&&(leg.kind==='convoy'||leg.kind==='lift')
   const need=pickup?leg.need:0
   // Once enough patients are outside, hoisting must not look like deaths.
   const short=pickup?Math.max(0,need-(here&&op.med?possible:0)):0
   const duty=leg&&(!here||leg.step!==task.step||(!op.med?op.arrived<leg.need:short>0))
   const needed=Math.max(minimum,short+1)
   const left=minimum>1?stats.people:h.left
   const margin=left-needed
   const mandatory=road?h.index===0:!!duty||occupied<=required
   const aid=game.campaign?.run?.ward?Math.max(0,2-stats.treated):0
   const danger=a.pressure+Math.floor(a.pair/2)-(h.shield||0)-aid
   const close=danger>0&&(danger>margin||margin<=1||danger>=Math.max(2,margin-1))
   const reduced=margin<=1&&left<h.start
   const imminent=here&&(exposed<18||op.threat>0&&exposed<30)
   const exposedTeam=imminent&&leg?.step===task?.step&&leg&&(op.med?(op.loaded<leg.need||van?.hp>0):op.arrived<leg.need)
   const canReach=here?possible+Math.min(waiting,op.med?Math.max(0,h.left-1):waiting):0
   const pressing=exposedTeam&&(canReach<=leg.need+1||op.threat>0||van&&van.hp<.45||exposed<10)
   const urgent=mandatory&&(close||a.heavy)||pressing
   const attention=mandatory&&(reduced||danger>0&&danger>=margin*.5)||a.heavy||close||exposedTeam
   if(urgent)a.until=t+1.6
   const level=urgent||attention&&t<a.until?2:attention?1:0
   if(level>0&&level!==a.previous)event(level===2?'critical':'warning',h,{reason:exposedTeam?'team':a.heavy?'giant':duty&&pickup?'pickup':'door',needed})
   a.previous=level
   if(!level)continue
   h.urgency=level
   const rank=100*level+Number(!!exposedTeam)*16+Number(a.heavy)*15+Number(!!duty)*10+Number(mandatory)*7+Math.min(6,danger-margin)
   if(bestRank>=rank)continue
   bestRank=rank
   const channel=exposedTeam?op.kind:a.heavy?'giant':road?'convoy':'door'
   const single=id==='M06'?'LAST BANK':'LAST SHELTER'
   const order=road?(h.index?'Protect the escort':id==='F28'?'Protect the bus':'Protect the van'):a.heavy?'Stop Big Boy':
    exposedTeam?op.lift?'Cover the hoist':op.med?'Cover the van':'Cover the team':
    duty&&pickup?'Keep '+needed+' for pickup':
    duty?(id==='M06'?'Hold for pickup':'Hold for relief'):minimum>1?'Keep '+minimum+' alive':required>1?'Hold '+required+' positions':
    occupied===1&&shelters.length>1?single:level===2?'Protect the door':'Low headcount'
   best={level,channel,post:h,order,rank,ready:urgent,where:exposedTeam?(van?.hp>0?van.p:op.unit.find(u=>u.phase==='walk')?.p):null}
  }
  risk=best
  if(!best?.ready)return
  const a=lanes[best.post.index]
  if(t-ring>8&&t-a.spoken>10){
   game.sound.warning?.()
   ring=t
  }
  if(t-lastCall>(lastPost===best.post.index?17:7)&&t-a.spoken>16&&radio.distress?.(best.channel)){
   lastCall=a.spoken=t;lastPost=best.post.index
   event('call',best.post,{reason:best.channel})
  }
 }
 return {tick,get risk(){return risk}}
}
// The log is its own native dialog above a paused panel. Closing it restores
// the previous screen, scroll position and any unsaved settings verbatim.
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
// Mission IDs are durable radio keys. Only display the number assigned
// to this sortie. Old reports without a number retain their title and mode.
const flightLabel=r=>r.mode==='Story'&&r.flightNo?'Flight '+r.flightNo:r.mode
function download(rows,parent=document.body,campaign=campaignLog().read()){
 if(!rows.length&&!campaign.length)return
 const link=document.createElement('a')
 link.download='Nightfall-flight-log-B'+(G.build||Number(rows[0]?.build||campaign.at(-1)?.recent.at(-1)?.build)||0)+'.json'
 link.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,flights:rows,campaign},null,2)],{type:'application/json'}))
 parent.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
function status(h){return h.left?h.left+' inside':h.damage>=1?'Destroyed':'Lost'}
function summary(r){
 return '<div class="nf-positions">'+r.posts.map(h=>{
  const e=r.events.findLast(e=>e.key==='loss'&&e.post===h.name&&!e.left)
  return '<span class="'+(h.left?'':'down')+'"><strong>'+esc(h.name)+'</strong> '+esc(status(h))+(e?' · '+elapsed(e.t):'')+'</span>'
 }).join('')+'</div>'
}
function lines(row){
 return row.events.slice().reverse().map(e=>{
  const title=kindName(e.kind),source=e.source
  let detail=''
  switch(e.key){
   case 'wave':detail='Wave '+e.wave+' of '+row.stages+' · '+e.scheduled+' incoming · '+e.people+' inside';break
   case 'start':detail=title+' inbound';break
   case 'board':detail='Passenger left shelter for '+title.toLowerCase();break
   case 'relief':detail='Reinforcement reached safety';break
   case 'safe':detail=title+' clear · '+e.n+' rescued';break
   case 'depart':detail=title+' outbound · '+e.n+' aboard';break
   case 'team':detail=source+' · '+(e.kind==='lift'||e.kind==='convoy'?'Passenger':'Team member')+' lost '+(e.phase==='aboard'?'aboard':e.phase==='winch'?'on hoist':'en route');break
   case 'vehicle':detail=source+' · '+title+' destroyed';break
   case 'extracted':detail='Tern reached the pickup · '+e.n+' returned';break
   case 'critical':detail=({team:'Team in danger',pickup:'Pickup at risk',giant:'Big Boy closing in',door:'Critical approach'})[e.reason];break
   case 'pulse':detail=source+' pulse · '+e.n+' m';break
   case 'brace':detail='Brace stopped '+source;break
   case 'treated':detail='Mira saved '+e.n+' · '+source;break
   case 'loss':detail=source+' · '+e.n+' lost'+(!e.left?' · Position lost':'');break
   case 'blocked':detail=title+' unable to start · Needed '+e.minimum+' inside';break
   case 'result':detail=title+' · '+e.n+' safe · '+e.need+' required'+(e.n<e.need?' · Failed':'');break
   default:return ''
  }
  const tone=e.key==='wave'?'wave':e.key==='critical'?'risk':e.key==='loss'||e.key==='team'||e.key==='vehicle'||e.key==='blocked'||e.key==='result'&&e.n<e.need?'down':''
  return '<li class="'+tone+'"><time>'+elapsed(e.t)+'</time><b>'+esc(e.post)+'</b><span>'+esc(detail)+'</span><small>'+(e.left!=null?esc(e.left)+' left':'')+'</small></li>'
 }).join('')
}
function open(game,root,view='report'){
 const history=game.recorder.history,rows=history.read()
 if(!rows.length||root.querySelector('#nf-log'))return
 const dlg=document.createElement('dialog')
 dlg.id='nf-log';dlg.setAttribute('aria-labelledby','nf-log-title')
 const stamp=row=>new Date(row.at).toLocaleString(undefined,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hour12:false})
 const option=(r,i)=>'<option value="'+i+'">'+esc([stamp(r),flightLabel(r),r.title,r.result==='won'?'Complete':r.result==='lost'?'Lost':'Left'].join('  ·  '))+'</option>'
 dlg.innerHTML=`<style>
 #nf #nf-log{--line:#94bdc733;background:#091822;color:#eff6f3;width:min(760px,94vw);max-width:96vw;max-height:92dvh;border:1px solid #536a74;border-top:3px solid #e8c287;padding:0;box-shadow:0 12px 80px #000b;font:14px/1.45 Helvetica,Arial,sans-serif;letter-spacing:0;text-transform:none;text-shadow:none;color-scheme:dark;pointer-events:auto;margin:auto}
 #nf #nf-log[open]{display:flex;flex-direction:column}
 #nf-log::backdrop{background:#020a10bb;backdrop-filter:blur(6px)}
 #nf-log .nf-logtop,#nf-log .nf-logfoot{display:flex;justify-content:space-between;align-items:center;gap:14px;padding:13px 22px;flex-shrink:0}
 #nf-log .nf-logtop{border-bottom:1px solid var(--line)}
 #nf-log .nf-logtop strong{font-size:21px;letter-spacing:-.03em;white-space:nowrap}
 #nf #nf-log button{font:650 13px/1.2 Helvetica,Arial,sans-serif;border:1px solid #69858c;background:#102732;color:#eaf7eb;padding:11px 15px;white-space:nowrap;min-height:36px}
 #nf #nf-log button:hover{border-color:#ffcd83;color:#ffcd83}
 #nf #nf-log .nf-log-x{width:37px;font-size:26px;padding:0;border-color:transparent;flex-shrink:0}
 #nf-log select{min-width:0;width:100%;margin-left:auto;max-width:442px;padding:9px 10px;color:#d9ebec;font:600 13px/1.3 Helvetica,Arial,sans-serif;background:#10232d;border:1px solid #435863;text-overflow:ellipsis}
 #nf-log article{padding:21px 26px;overflow:auto;overscroll-behavior:contain}
 #nf-log .nf-logfoot{border-top:1px solid var(--line);font-size:13px;color:#abbdc5}
 #nf-log .nf-mono{color:#efc380;letter-spacing:.07em}
 #nf-log h2{color:#f6faf8;font:700 clamp(25px,2.4vw,36px)/1.04 Helvetica,Arial,sans-serif;letter-spacing:-.036em;margin:8px 0}
 #nf-log p{font-size:15px;line-height:1.45;color:#d7e4e6;margin:0 0 14px}
 #nf-log .nf-table{display:flex;flex-wrap:wrap;gap:4px 21px;color:#aec4c9;font:600 12px/1.45 var(--mono);margin:14px 0 22px}
 #nf-log .nf-table b{color:#fbf4df}
 #nf-log ol{list-style:none;padding:0;margin:6px 0 0}
 #nf-log li{display:grid;grid-template-columns:46px 83px 1fr 68px;gap:9px;align-items:center;padding:8px 0;border-top:1px solid var(--line);font-size:14px}
 #nf-log li time,#nf-log li small{font:600 12px/1.3 var(--mono);color:#aac0c7}
 #nf-log li small{text-align:right}
 #nf-log li.down span{color:#ffac94}
 #nf-log li.wave{color:#8edaca;background:#5291a111}
 #nf-log li.risk span{color:#ffce85}
 @media(max-height:520px),(max-width:600px){
  #nf-log .nf-logtop,#nf-log .nf-logfoot{padding:5px 10px;gap:7px}
  #nf-log article{padding:12px 15px}
  #nf-log .nf-logtop strong{font-size:16px}
  #nf-log li{grid-template-columns:36px 55px 1fr 53px;gap:5px;font-size:12px;padding:5px 0}
  #nf-log li time,#nf-log li small{font-size:10px}
  #nf-log .nf-logfoot{font-size:11px}
 }
 </style>
 <div class="nf-logtop"><strong id="nf-log-title">Flight log</strong><select aria-label="Choose a flight">${rows.map(option).join('')}</select><button type="button" class="nf-log-x" aria-label="Close flight log" autofocus>×</button></div>
 <div class="nf-logtabs" role="group" aria-label="Flight record">
  <button type="button" data-tab="report">Report</button>
  <button type="button" data-tab="events">Timeline</button>
  <button type="button" data-tab="medals">Medals</button>
 </div>
 <article tabindex="0"></article>
 <div class="nf-logfoot"><span>${history.local?'Last '+limit+' attempts on this device.':'Storage unavailable. This session only.'} Newest first.</span><button type="button" data-export>Save log · JSON</button></div>`
 const content=dlg.querySelector('article'),select=dlg.querySelector('select')
 function draw(){
  const r=rows[Number(select.value)]||rows[0]
  const top=[flightLabel(r),r.attempt?'Attempt '+r.attempt:'',r.location,r.stages?'Wave '+r.wave+' / '+r.stages:'',elapsed(r.duration),r.reserve?'Reserves':'','Build '+r.build].filter(Boolean).join('  ·  ')
  const stats=[['Kills',r.kills],['Losses',r.lost],['Friendly fire',r.friendly],['Rescued',r.rescued],...r.guns.map(g=>[g.name,g.shots])]
  const medals=game.recorder.medals
  for(const b of dlg.querySelectorAll('[data-tab]')){
   b.setAttribute('aria-pressed',String(b.dataset.tab===view))
   if(b.dataset.tab==='medals')b.textContent='Medals '+Object.keys(medals.read(!!r.testing)).length+' / '+G.merit.honours.length
  }
  const header='<div class="nf-mono">'+esc(top)+'</div><h2>'+esc(r.summary?.title)+'</h2><p>'+esc(r.summary?.text)+'</p>'
  const old='<div class="nf-table">'+stats.map(([k,v])=>'<span>'+esc(k)+' <b>'+esc(v||0)+'</b></span>').join('')+'</div>'
  if(view==='medals')content.innerHTML=G.merit.portfolio(r,medals)
  else if(view==='events')content.innerHTML=header+G.merit.timeline(r)+(r.events.length?'<div class="nf-mono">Sequence of events</div><ol>'+lines(r)+'</ol>':'')
  else content.innerHTML=header+summary(r)+(r.shooting?G.merit.numbers(r,true)+G.merit.breakdown(r):old)
  content.scrollTop=0
 }
 dlg.querySelector('.nf-logtabs').addEventListener('click',e=>{
  if(!e.target.dataset.tab)return
  view=e.target.dataset.tab;draw()
 })
 select.addEventListener('change',draw)
 dlg.querySelector('[data-export]').addEventListener('click',()=>download(rows,dlg,game.recorder.attempts.read()))
 dlg.addEventListener('click',e=>{e.stopPropagation();if(e.target.closest('.nf-log-x'))dlg.close()})
 dlg.addEventListener('keydown',e=>e.stopPropagation())
 dlg.addEventListener('close',()=>dlg.remove(),{once:true})
 root.append(dlg);draw();dlg.showModal()
}
G.debrief=Object.assign(debrief,{storage,attemptKey,campaignLog,download,flightLabel,describe,elapsed,source,gun,kindName,key,limit,open,summary})
})(window.Nightfall ||= {})
