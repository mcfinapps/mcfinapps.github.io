// Aircraft equipment belongs to the pilot. The Manifest's relief supplies,
// credits for the aircraft and lasting damage each have their own journal.
;(function(G){
'use strict'
const KEY='nightfall.hangar.2',TEST=KEY+'.test'
function testing(store){
 // Only the local loadout page can opt a browser into a test hangar.
 try{return ['127.0.0.1','localhost','[::1]'].includes(location.hostname)&&store.getItem(TEST+'.active')==='1'&&!!unpack(store.getItem(TEST))?.owned}
 catch{return false}
}
const spec=(id,group,tile,cost,code,title,stat,base,boost,desc,detail,recover='')=>
 ({id,group,tile,cost,code,title,stat,base,boost,desc,detail,recover})
// A symbol always means the same upgrade, including on the detail card.
// Each station still owns its purchase rank and its hardware description.
const attributes={
 he:  {tile:8, stat:'HE Rounds',premium:5},
 rate:{tile:23,stat:'Fire rate'},
 load:{tile:16,stat:'Reload speed',premium:5},
 fast:{tile:15,stat:'Projectile velocity'},
 box: {tile:9, stat:'Magazine capacity'}
}
const paths=Object.keys(attributes)
function weapon(group,path,code,title,base,boost,desc,detail,recover){
 const {tile,stat,premium=0}=attributes[path]
 const id=path+[0,25,40,120][group],cost=75+(group-1)*5+premium
 return {...spec(id,group,tile,cost,code,title,stat,base,boost,desc,detail,recover),
  path,stages:id==='box120'?1:2,upper:2*(cost+10)+150}
}
// One slot. Tier IDs also identify Black rewards and legacy saves.
// The first broadband transient in all three CAF masters is at 1.34 s.
const pulseDuration=1.2,windup=1.34
const charges={
 pulse:{name:'Experimental',tile:28,radius:150,seconds:60,cost:950,sound:'sonic_field',duration:pulseDuration,windup,
  desc:'Repel the crowd on nearby streets. Knocks down even Big Boy without harming survivors.'},
 military:{name:'Military',tile:29,radius:300,seconds:120,cost:5400,sound:'sonic_army',duration:pulseDuration,windup,
  desc:'Cover several blocks in one pulse. The heavier coils need two minutes between firings.'},
 forbidden:{name:'Forbidden',tile:30,radius:450,seconds:300,cost:28800,sound:'sonic_limit',duration:pulseDuration,windup,
  desc:'Sweep the whole district around the post. It takes five minutes to charge again. Save it for a breach.'}
}
const tiers=Object.keys(charges)
const mode=data=>tiers.findLast(id=>data?.owned.includes(id))||''
const sonicRank=data=>tiers.indexOf(mode(data))+1
function installTier(data,id){
 data.owned=data.owned.filter(key=>!tiers.includes(key))
 if(id)data.owned.push(id)
 data.charge=id
}
const catalog=[
 spec('high',0,0,180,'O₂ / A-9','High ceiling','Ceiling','6,000 m','9,000 m',
  'Go wide. Keep distant approaches and several posts in the same picture. A longer fall calls for more lead.',
  'Reserve oxygen and a second pressure controller keep the crew on station in thin air.'),
 spec('low',0,1,145,'RW / L-3','Low orbit','Floor','6,000 m','3,000 m',
  'Close in for a faster impact and a better look at individual runners. You give up some coverage.',
  'A terrain radar and a second height channel let the pilot hold a tighter circuit below cloud.'),
 spec('nv',0,18,95,'NV / L-2','Night vision','Optics','Daylight','Low light',
  'Keep ground detail after sunset. V switches between fitted views. Snow and cloud still obscure the picture.',
  'A light intensifier brings up unlit streets without losing the outline of a rooftop.','F02'),
 spec('thermal',0,2,135,'IR / W-B','Thermal vision','Optics','Visible light','White & black hot',
  'See heat signatures through the canopy, fog and low cloud. V cycles white hot, black hot and your other fitted views.',
  'A cooled infrared sensor on a stabilised turret holds the picture when the visible band washes out.','M03'),
 spec('watch',0,21,175,'TS / 4','Track processor','Threat ranking','Contact dots','Chevrons',
  'Visible enemies get amber chevrons on the sight and radar. Two marks flag the top threat. Only Big Boy gets a name.',
  'Full signal within 125 m of shelter walls and rescue teams. Aircraft coverage fades from 420 to 720 m. Thermal sees through trees, never walls.','M04'),
 spec('computer',0,19,1000,'FC / ΔT','Targeting computer','Lead cue','Manual','Predictive',
  'Sweep the crosshair over a moving contact. Aim for the cyan ring ahead of it. Change weapons or altitude and the lead changes with you.',
  'The computer uses the last visible track and the time to impact. A sudden turn can still beat the prediction. It never fires for you.'),
 ...Object.entries(charges).map(([id,c])=>spec(id,4,c.tile,c.cost,'SR / '+c.radius,c.name+' sonic charge','Area denial',
  'None',c.radius+' m',c.desc,'Z releases the wave at the marked post. Only one sonic charge can be fitted.')),
 weapon(1,'rate','CY / R5','Rotary governor','Restricted','High cadence',
  'Put more rounds into a narrow gap before a runner reaches cover. Watch the heat bar on a long burst.',
  'The revised governor trades time on the trigger for a denser burst.'),
 weapon(1,'he','SK / 25-E','Firecrest','75%','125%',
  'Boost the power of every 25 mm hit. Short bursts work well against individual walkers.',
  'This upgrade applies to the whole belt automatically. Long bursts still build heat.'),
 weapon(1,'box','LT / 45','Long belt','29 rounds','45 rounds',
  'Stay on a moving group for longer between belt changes. Long bursts still build heat.',
  'A cold gun overheats on round 37. Leave gaps between bursts to use the whole belt.'),
 weapon(1,'load','RD / B2','Belt drive','Manual feed','Power assisted',
  'Spend less time staring at an empty belt. Heat stays in the barrels until they cool.',
  'A powered take-up drum seats the first link while the crew clears the spent belt.','F09'),
 weapon(1,'fast','RK / 25-V','Swift','Standard','Short lead',
  'Get the burst there sooner. Less lead makes it easier to follow a runner around a corner.',
  'Faster projectiles shorten the delay between firing and impact.'),
 weapon(2,'rate','CY / C4','Feed synchroniser','Restricted','High cadence',
  'Follow a moving group with a second shot sooner. Does not shorten a magazine change.',
  'A synchronised transfer drive shortens the pause between shots.'),
 weapon(2,'he','SK / 40-E','Peregrine','75%','125%',
  'Boost the power of every 40 mm hit. Lead a group as it turns a corner.',
  'This upgrade applies to every magazine automatically. Watch for friendlies near the blast.'),
 weapon(2,'box','LT / 12','Twin cassette','8 rounds','12 rounds',
  'Keep firing longer before a magazine change. Save the last one for a rooftop jumper.',
  'Two linked cassettes share a common feed path and change over automatically.','M07'),
 weapon(2,'load','RD / C4','Shuttle','Manual feed','Twin drive',
  'Bring the cannon back sooner after a long run. Other stations stay available during the change.',
  'The second drive stages the replacement magazine as the first one comes clear.'),
 weapon(2,'fast','RK / 40-V','Kestrel','Standard','Short lead',
  'Cut the wait for each hit. Keep tracking the target through the turn.',
  'A matched flight pack narrows the lead needed on a winding road.'),
 weapon(3,'rate','CY / H6','Return drive','Restricted','Fast cycle',
  'Shorten the recovery after every heavy shot, including a second round from a ready tray.',
  'The return drive resets the mounting between shots. The power hoist handles the separate refill.'),
 weapon(3,'he','SK / 120-E','North star','75%','125%',
  'Permanently increase the power and blast radius of the 120 mm standard round. Concussion and Thermal keep their own effects.',
  'The burst and pressure front arrive together. This is the round for a hard target.'),
 spec('wave',3,5,185,'SR / 120-C','Breaker','Heavy round','Standard','Concussion',
  'Drop a whole street at once. The core kills lighter targets. The outer wave knocks down even Big Boy.',
  'Our widest shock wave. Big Boy gets up fast. Follow with a direct hit with the main round.'),
 spec('ember',3,6,220,'FT / 120-T','Ember','Heavy round','Standard','Thermal',
  'Torch a crossing for 10 seconds. Anyone entering catches fire and keeps burning as they run.',
  'Little knockback. The first hit wounds, then fire finishes the job. Water puts it out. Big Boy is immune.'),
 weapon(3,'box','LT / 2R','Ready tray','Single shot','Two staged rounds',
  'A second round waits on the tray. Fire again after the breech cycles, then the crew refills both positions.',
  'The isolated cradle keeps the next round within reach. Use E after one shot to refill early.'),
 weapon(3,'load','RD / H6','Power hoist','Manual lift','Power assisted',
  'Faster resupply after the last round. Combine with the return drive to shorten both stages.',
  'A powered overhead carriage gives the loader a head start on each cycle.','M10'),
 weapon(3,'fast','RK / 120-V','Meteor','Standard','Short lead',
  'Faster shells reach moving groups sooner. Applies to every heavy round.',
  'The flight computer adjusts the sight timer for the fast pack at the current altitude.')
]
// Former campaign stores live in the same aircraft inventory. Pilots
// can use earned supply at the old price or credits from any flight.
catalog.push(spec('sentry',4,27,145,'PX / 65','Early Warning','Perimeter','Unaided','65 m warning',
 'Hear a double chirp when a group comes within 65 m of a shelter. The threatened post lights up amber.',
 'Ground sensors identify the post and reset once the approach is clear. A swarm triggers one alert.'))
const crew=[
 ['gate',22,185,'DP / 1','Door braces','Protection','Standard','First breach stopped',
  'Hold off one breach at each fixed shelter. Big Boys break straight through.'],
 ['guard',24,200,'RF / 1','Defence kits','Defenders','Handguns','Rifles and radios',
  'Post defenders can engage earlier and do more damage while you cover another approach.'],
]
for(const [id,tile,cost,code,title,stat,base,boost,desc] of crew)
 catalog.push(spec(id,4,tile,cost,code,title,stat,base,boost,desc,'Fitted in every mode. Ground equipment travels with your aircraft and is issued at each defended post.'))
const steps=['Limited','Standard','Enhanced'],scale=[.75,1,1.25]
// Tune by time to the centre of a 6,000 m orbit. Each upgrade saves
// the same number of seconds for a given gun, across all payloads.
const rotaryTOF=[3.6,3,2.4],relativeVelocity=[1,.7,.4]
for(const k of catalog)if(!k.path)k.stages=1
const order=k=>k.path?paths.indexOf(k.path):paths.length
const groundOrder=['gate','guard','sentry',...Object.keys(charges)]
catalog.sort((a,b)=>a.group-b.group||(a.group===4?groundOrder.indexOf(a.id)-groundOrder.indexOf(b.id):order(a)-order(b)))
// Preserve each named reward but expose only one upgrade in the shop.
const byId=Object.fromEntries(catalog.map(k=>[k.id,k]))
catalog.splice(catalog.indexOf(byId.military),2)
Object.assign(byId.pulse,{title:'Sonic charge',code:'SR',stages:3,
 desc:'Press Z to drive infected away from a defended post. Higher tiers reach farther and take longer to recharge.',
 detail:'Each upgrade replaces the previous tier.'})
const powerNames=['Standard','HE','VHE']
const rounds={plain:'Standard',wave:'Concussion',ember:'Thermal'}
const letter={plain:'STD',wave:'CON',ember:'THM'}
// Rewards are bound to a named sortie, never a count of unrelated wins.
const optics=['nv','thermal']
const shipments={F11:'low',F13:'load40',F17:'sentry',F19:'fast40',M09:'high',F23:'rate120',F25:'rate25',F28:'wave',M12:'computer'}
for(const [flight,id] of Object.entries(shipments))byId[id].recover=flight
const bonus=Object.fromEntries(catalog.filter(k=>k.recover).map(k=>[k.recover,k.id]))
function rewardFor(data,d){
 if(d&&data.paid.includes(d.id))return ''
 const id=bonus[d?.id]
 return id&&!data.recovered.includes(id)?id:''
}
const has=(data,id)=>tiers.includes(id)?sonicRank(data)>tiers.indexOf(id):data.owned.includes(id),payload=(data,id)=>Object.hasOwn(rounds,id)&&(id==='plain'||has(data,id))
const cycleList=data=>Object.keys(rounds).filter(id=>payload(data,id)&&!data.unloaded?.includes(id))
const rank=(data,id)=>id==='pulse'?sonicRank(data):!has(data,id)?0:data.mastered?.includes(id)?2:1
const price=(data,id)=>id==='pulse'?(charges[tiers[sonicRank(data)]]?.cost||0):tiers.includes(id)?0:rank(data,id)===0?byId[id].cost:rank(data,id)<byId[id].stages?byId[id].upper:0
const nat=(n,max=1e9)=>Number.isSafeInteger(n)&&n>=0?Math.min(max,n):0
// Legacy crew entries are retired at their original credit prices.
const retired={cool:120,feed:180,filter:135,shell:200,charge:185,wave40:110,ember40:130}
const fresh=()=>({version:1,revision:0,credits:0,wins:0,flight:0,parts:0,owned:[],mastered:[],round:'plain',unloaded:[],charge:'',failsafe:false,black:[],paid:[],recovered:[],last:null})
const storyCode=id=>/^(M(0[1-9]|1[0-2])|S(0[1-9]|1[0-6])|I0[1-6]|F(02|03|06|08|09|11|13|14|16|17|19|20|2[2-578]))$/.test(id)
function unpack(raw){
 if(!raw)return null
 try{
  const v=JSON.parse(raw)
  if(v?.version>1)return {future:true}
  if(v?.version!==1||!Array.isArray(v.owned)||!Array.isArray(v.paid)||!Array.isArray(v.recovered)||
      v.credits!==nat(v.credits)||v.revision!==nat(v.revision))return null
  const d=fresh()
  for(const k of ['credits','wins','flight','revision'])d[k]=nat(v[k])
  d.parts=nat(v.parts,3)
  // Former Flight 13 and 23 gifts are replaced by the grants in sync.
  // A purchased kit already paid back on recovery must not pay twice.
  const obsolete=Object.keys(retired).filter(id=>v.owned.includes(id)&&!v.recovered.includes(id))
  if(obsolete.length)d.obsolete=obsolete
  d.owned=catalog.filter(k=>v.owned.includes(k.id)).map(k=>k.id)
  installTier(d,mode(v))
  d.failsafe=!!d.charge&&v.failsafe===true
  d.mastered=d.owned.filter(id=>byId[id].stages===2&&Array.isArray(v.mastered)&&v.mastered.includes(id))
  if(payload(d,v.round))d.round=v.round
  d.unloaded=Object.keys(rounds).filter(id=>id!==d.round&&payload(d,id)&&Array.isArray(v.unloaded)&&v.unloaded.includes(id))
  // Discard any legacy 40 mm selector. Both light guns always use HE.
  d.paid=[...new Set(v.paid.filter(id=>typeof id==='string'&&storyCode(id)))]
  if(Array.isArray(v.black))d.black=[...new Set(v.black.filter(id=>typeof id==='string'&&/^B0[1-6]$/.test(id)))]
  d.recovered=d.owned.filter(id=>v.recovered.includes(id)&&byId[id].recover)
  if(v.last&&nat(v.last.pay))d.last={pay:nat(v.last.pay),id:storyCode(v.last.id)?v.last.id:'',bonus:has(d,v.last.bonus)?v.last.bonus:''}
  return d
 }catch{return null}
}
// A clean evacuation is a bonus. Credit is never deducted for a restart,
// spent ammunition or damage. Replaying a normal sector pays in full.
function quote(d,row,posts=1,task='hold'){
 if(!d&&task?.black)return G.black.byCode(task.black).pay+(row?.clean?25:0)
 if(!d&&G.hunts?.pay){
  const rate=G.hunts.pay(task,posts,row?.clean)
  if(rate!=null)return rate
 }
 task=task?.mode||task
 const b=d?[100,125,155,180][G.campaign.tier(d)-1]-(d.side?10:0):
  [100,140,175][Math.min(3,Math.max(1,posts))-1]+(task&&task!=='hold'?10:0)
 return b+(row?.clean?10:0)
}
function account(store,key=KEY){
 let data=fresh(),volatile=false,damaged=false
 const mirror=key+'.recovery'
 function refresh(){
  if(volatile)return
  try{
   const a=store.getItem(key),b=store.getItem(mirror)
   const source=unpack(a),saved=unpack(b)
   if(source?.future||saved?.future){volatile=true;return}
   const good=!source||saved?.revision>source.revision?saved:source
   if((a||b)&&!good){damaged=volatile=true;return}
   data=good||fresh()
  }catch{volatile=true}
 }
 function write(){
  data.revision++
  if(volatile)return
  try{
   const raw=JSON.stringify(data)
   store.setItem(key,raw)
   try{store.setItem(mirror,raw)}catch{}
  }catch{volatile=true}
 }
 const owned=id=>has(data,id)
 function buy(id){
  refresh()
  if(!Object.hasOwn(byId,id))return false
  const cost=price(data,id)
  if(!cost||data.credits<cost)return false
  data.credits-=cost
  if(id==='pulse')installTier(data,tiers[sonicRank(data)])
  else if(owned(id))data.mastered.push(id);else data.owned.push(id)
  if(Object.hasOwn(rounds,id)&&byId[id].path!=='he')data.round=id
  write();return true
 }
 function setFailsafe(id,enabled){
  refresh()
  if(id!=='pulse'||!mode(data)||typeof enabled!=='boolean')return false
  if(data.failsafe!==enabled){data.failsafe=enabled;write()}
  return true
 }
 function toggleRound(id){
  refresh()
  if(!payload(data,id))return false
  if(data.unloaded.includes(id))data.unloaded=data.unloaded.filter(k=>k!==id)
  else{
   const next=cycleList(data).find(k=>k!==id)
   if(!next)return false
   data.unloaded.push(id)
   if(id===data.round)data.round=next
  }
  write();return true
 }
 function select(id,i=2){
  refresh()
  if(i!==2||!payload(data,id))return false
  if(id!==data.round){data.unloaded=data.unloaded.filter(k=>k!==id);data.round=id;write()}
  return true
 }
 function grant(id,r){
  if(!id||data.recovered.includes(id))return
  data.recovered.push(id)
  const refund=owned(id)?byId[id].cost:0
  if(!owned(id))data.owned.push(id)
  if(r){r.bonus=id;r.refund=refund;r.pay+=refund}
  else data.credits+=refund
  return true
 }
 function pay(d,row,n,task){
  if(d&&data.paid.includes(d.id))return null
  const r={pay:quote(d,row,n,task),id:d?.id||'',bonus:'',refund:0}
  // Search legs pay individually. Only completing the route counts as a win.
  if(!task?.op||task.op.step===task.op.stops.length-1){
   grant(rewardFor(data,d),r)
   // A Black reward can skip tiers, never downgrade the rig.
   if(!d&&task?.black&&!data.black.includes(task.black)){
    const {id,kit,salvage}=G.black.byCode(task.black)
    data.black.push(id)
    r.black=id
    if(kit){
     if(owned(kit)){r.salvage=salvage;r.pay+=salvage}
     else installTier(data,kit)
     r.extra=r.bonus
     r.bonus=kit
    }
   }
   data.wins++
  }
  if(d)data.paid.push(d.id)
  data.last=r;data.credits+=r.pay
  return r
 }
 function win(d,row,n,task){
  refresh()
  const r=pay(d,row,n,task)
  if(r)write()
  return r
 }
 function sync(book){
  // Also covers wins made before the hangar shipped, or a tab closed
  // between signing a flight record and advancing the account.
  refresh();let changed=false
  if(data.obsolete){
   // A previous story purchase has already been returned as supply.
   // Commit the refund and deletion together so reloads cannot pay twice.
   for(const id of data.obsolete){
    if(!book.previouslyIssued?.(id)&&!book.data.issued?.includes(id))data.credits+=retired[id]
   }
   delete data.obsolete;changed=true
  }
  if((book.previouslyIssued?.('watch')||book.data.issued?.includes('watch'))&&!owned('watch')){data.owned.push('watch');changed=true}
  for(const id of book.data.issued||[])if(byId[id]?.group===4&&!owned(id)){data.owned.push(id);changed=true}
  for(const [id,row] of Object.entries(book.data.log)){
   const d=book.find(id)
   if(d&&(row.saved||row.cleared)&&pay(d,row))changed=true
  }
  // Recover a partial credit transaction once, with its original reward.
  for(const key of data.paid)if(grant(bonus[key]))changed=true
  if(changed)write()
 }
 function newStory(){refresh();data.paid=[];write()}
 function pass(n){
  n=nat(n,10000)
  if(!n)return 0
  refresh()
  const add=Math.floor((n+data.parts)/4)
  data.parts=(n+data.parts)%4
  data.credits+=add;data.flight+=add;write()
  return add
 }
 refresh()
 return {get data(){return data},get volatile(){return volatile},get damaged(){return damaged},refresh,owned,buy,select,toggleRound,setFailsafe,win,sync,newStory,pass}
}

// Guns in handling.js are the old service reference. A station gets a
// private profile at takeoff. Airborne rounds keep their original profile.
function fit(data){
 const kit=new Set(data.owned),high=kit.has('high'),low=kit.has('low')
 const type=payload(data,data.round)?data.round:'plain'
 const guns=G.handling.guns.map((w,i)=>{
  const cal=[25,40,120][i]
  const heavy=i===2,round=heavy?type:'he'+cal
  const level=p=>rank(data,p+cal)
  const targetTOF=rotaryTOF[level('fast')]/relativeVelocity[i]
  const delay=w.delay*targetTOF/G.handling.centreDelay(w,6000)
  const loader=scale[level('load')],rate=scale[level('rate')]
  const capacity=heavy?1+level('box'):[[29,38,45],[8,10,12]][i][level('box')]
  // The base round permanently inherits this station's power upgrade.
  const special=round==='wave'||round==='ember'
  const tier=special?0:level('he')
  const mult=scale[tier]
  // HE radius follows power linearly, anchored at the previous top
  // radius. Keep the rotary and the howitzer's specialty profiles intact.
  const maxHE=w.radius*(heavy?Math.sqrt(1.25):1)
  const reach=i===0?[w.radius*Math.sqrt(.75),3.47,3.80][tier]:
   round==='wave'||round==='ember'?w.radius*Math.sqrt(.75):maxHE*mult/1.25
  const volume=reach/w.radius
  const g={...w,capacity,round,designation:special?letter[round]:powerNames[tier],mult,impulse:volume,power:w.power*mult,radius:reach,
   size:w.size*volume,damage:mult*(w.force??1),delay,reload:w.reload/loader,interval:w.interval/rate}
  if(heavy){
   // Visual dust and refraction only. Keep the starter front close to
   // the damage radius and reserve the full overrun for VHE.
   if(!special)g.waveRadius=reach*[1.15,1.325,1.5][tier]
   // A single-shot station still benefits from both independent drives.
   // Return takes 40% of the service cycle. A staged shell skips the hoist.
   g.interval=w.interval*.4/rate
   g.reload=g.interval+w.reload*.6/loader
   if(round==='wave')Object.assign(g,{power:62*mult,radius:55*volume,size:10.1*volume,waveTime:1.04,impulse:1.34*volume,damage:.51*mult,mult:.28*mult})
   if(round==='ember')Object.assign(g,{power:40,radius:20.25,size:8.1,waveTime:.54,fireTime:10,flashRadius:8.1,flashCap:.42,impulse:.19,damage:.27,mult:.18})
  }
  return g
 })
 return {guns,round:type,min:low?3000:6000,max:high?9000:6000,sonic:!!mode(data),charge:mode(data)}
}
// Build each rung with the actual loadout rules. Only the item being
// inspected changes. No preview spends credits or changes a loaded round.
function readings(data,k){
 const ranges=G.handling.ranges
 const n=rank(data,k.id),last=k.stages
 const round=(v,d=1)=>Number(v.toFixed(d))
 const pick=(what,values,unit='',more='',symbol=unit)=>{
  const text=i=>String(values[i])+(unit==='%'?'':unit?' ':'')+
   (values[i]===1&&['rounds','modes'].includes(unit)?unit.slice(0,-1):unit)
  const span=i=>i<last?[values[i],values[i+1]]:[values[i]]
  return {what,values,stages:values.map((_,i)=>text(i)),more,symbol,band:span(n),
    summary:n<last?text(n)+' to '+text(n+1):text(n)}
 }
 const optical=1+(has(data,'nv')?1:0)+(has(data,'thermal')?2:0)
 switch(k.id){
  case 'high':return pick('Maximum altitude',[6000,9000],'m')
  case 'low':return pick('Minimum altitude',[6000,3000],'m')
  case 'nv':case 'thermal':{
   const plus=k.id==='nv'?1:2,base=optical-(n?plus:0)
   return pick('Optics available',[base,base+plus],'modes','', 'views')
  }
  case 'watch':return {...pick('Top threat',[0,1],'','','priority'),stages:['Dots','1 priority'],summary:'Dots to chevrons with one priority mark'}
  case 'computer':return pick('Lead memory',[0,ranges.lock],'s','Only the last visible contact is held. A turn can still beat the prediction.')
  case 'gate':return {...pick('Breaches blocked',[0,1],'','','/ post'),stages:['None','1 per post']}
  case 'guard':return pick('Defender range',ranges.guard,'m','Rifles also raise hit chance from 39% to 56% at posts that start with handguns.')
  case 'sentry':return pick('Warning distance',[0,ranges.alarm],'m','The alarm resets once the approach is clear. One alert covers a whole swarm.')
  case 'military':case 'forbidden':return pick('Pulse radius',[0,charges[k.id].radius],'m',k.detail)
  case 'pulse':return {...pick('Pulse radius',[0,...tiers.map(id=>charges[id].radius)],'m',k.detail),
   stages:['Off',...tiers.map(id=>charges[id].radius+' m')]}
 }
 const index=k.group-1,heavy=index===2
 const profiles=Array.from({length:last+1},(_,i)=>{
  const set={...data,owned:data.owned.filter(id=>id!==k.id),mastered:(data.mastered||[]).filter(id=>id!==k.id)}
  if(i)set.owned.push(k.id)
  if(i===2)set.mastered.push(k.id)
  if(k.path==='he')set.round='plain'
  if(Object.hasOwn(rounds,k.id))set.round=i?k.id:'plain'
  return fit(set).guns[index]
 })
 const vals=fn=>profiles.map(fn)
 const change=(fn,unit)=>[...new Set(vals(fn).slice(n,n+2))].join(' → ')+' '+unit
 const seconds=w=>round(w.reload,2)
 const reach=w=>round(w.radius)
 if(!k.path){
  if(k.id.startsWith('wave'))return pick('Knockdown radius',vals(reach),'m',k.detail)
  return pick('Ground fire',vals(w=>w.fireTime||0),'s','Fire radius '+reach(profiles[1])+' m. Flash radius '+profiles[1].flashRadius+' m. Water puts it out. Big Boy is immune.')
 }
 switch(k.path){
  case 'he':{
   const r=pick('Round power',vals(g=>Math.round(g.power/G.handling.guns[index].power*100)),'%',
    'Blast radius '+change(reach,'m')+'. HE means high explosive. VHE means very high explosive.')
   return {...r,stages:r.stages.map((s,i)=>powerNames[i]+' '+s)}
  }
  case 'rate':return heavy?
    pick('Breech reset',vals(w=>round(w.interval,2)),'s','Full reload '+change(seconds,'s')+'. A staged second round only needs the breech reset.'):
    pick('Cyclic fire rate',vals(g=>Math.round(60/g.interval)),'rpm','Time between shots '+change(g=>Math.round(g.interval*1000),'ms')+'. Reload time is unchanged.')
  case 'load':return pick('Full reload',vals(seconds),'s',heavy?'The hoist and the return drive both affect a full reload. The ready tray skips the hoist.':k.detail)
  case 'box':return pick('Rounds per magazine',vals(w=>w.capacity),'rounds',k.detail,'rds')
  case 'fast':return pick('Projectile velocity',vals(g=>Math.round(G.handling.velocity(g))),'m/s',
   'Time to impact at the centre of a 6,000 m orbit '+change(g=>round(G.handling.centreDelay(g,6000),2),'s')+'.')
 }
}
function create(game){
 let store
 try{store=localStorage}catch{}
 const test=testing(store)
 const bank=account(store,test?TEST:KEY)
 // Keep explicitly disabled story rewards off during a test flight.
 if(!test)bank.sync(game.campaign.book)
 let data,creditPending=0,flightPay=0,last=null
 let fired=-Infinity,ready=-Infinity,charge=null
 const cooldown=()=>Math.max(0,Math.ceil(ready-game.t-1e-6))||0
 const live=()=>data.owned
 function refit(){
  bank.refresh()
  data={...bank.data,owned:bank.data.owned.slice(),mastered:bank.data.mastered.slice()}
  const kit=game.campaign.run?.kit
  if(kit)for(const id of data.owned)if(byId[id].group===4)kit.add(id)
  const config=fit(data)
  charge=charges[config.charge]||null
  game.sound?.armPulse?.(charge?.sound)
  // Switching away cannot clear the capacitor lock. A larger unit
  // also needs its own charge interval after the last discharge.
  if(charge)ready=Math.max(ready,fired+charge.seconds)
  game.guns=config.guns
  game.altitude.min=config.min;game.altitude.max=config.max
 }
 function begin(){
  flightPay=0;last=null;fired=ready=-Infinity
  refit()
 }
 // Equipment can be requisitioned during a long patrol. Changes never
 // refill a magazine, skip a reload, alter an airborne shot or rearm Z.
 function resume(){
  const gate=data.owned.includes('gate'),prior=game.guns
  refit()
  if(prior[2].round!==game.guns[2].round)game.handling.exchange(2)
  if(!gate&&data.owned.includes('gate')&&!game.practice&&!game.route&&!game.campaign.run?.scene?.convoy){
   for(const sh of game.swarm.shelters)if(sh.left)sh.shield=(sh.shield||0)+1
  }
 }
 function next(){last=null;fired=ready=-Infinity}
 function canCycle(i){
  return i===2&&!!data&&cycleList(data).length>1
 }
 function cycle(i=game.weapon){
  if(i!==2||game.weapon!==2||!canCycle(i))return
  const options=cycleList(data)
  const id=options[(options.indexOf(data.round)+1)%options.length]
  if(!bank.select(id))return
  data.round=id
  game.guns[2]=fit(data).guns[2]
  game.handling.exchange(2)
  game.notice(game.guns[2].name+'   /   Loading '+(id==='plain'?game.guns[2].designation:rounds[id]),1.5)
 }
 function target(){
  const s=game.swarm.shelters
  if(!s?.length)return null
  const live=s.filter(p=>p.left>0)
  if(!live.length)return null
  // Prefer the central living post, including the moving convoy. A pair
  // has no unique middle, so use the one with the closest approaching crowd.
  let x=0,y=0
  for(const q of live){x+=q.pos.x/live.length;y+=q.pos.y/live.length}
  let best=Infinity,at=null
  for(const q of live){
   let d=(q.pos.x-x)**2+(q.pos.y-y)**2
   if(live.length===2){
    d=0
    for(const m of game.swarm.mobs)if(!m.gone&&!m.sinking)d-=Math.max(0,(charge?.radius||50)+1-m.p.distanceTo(q.pos))
   }
   if(d<best){at=q;best=d}
  }
  return at
 }
 function pulse(){
  if(game.isTitle||game.paused||game.route||game.swarm.ending)return
  if(!charge)return game.notice('Sonic charge   /   Available in Hangar',1.6)
  if(cooldown())return game.notice('Sonic charge   /   Ready in '+cooldown()+' s',1)
  const q=target()
  if(!q||game.practice||game.swarm.hunt)return game.notice('Sonic charge   /   Requires a defended post',1.3)
  return discharge(q,false)
 }
 // A threatened outer post is not the last line if the objective
 // would survive losing it. A moving escort cannot replace its own van.
 function failsafe(post){
  if(!data?.failsafe||!charge||cooldown()||post.left!==1||game.isTitle||game.paused||
   game.practice||game.route||game.swarm.ending||game.swarm.hunt)return false
  const run=game.campaign?.run,posts=game.swarm.shelters
  if(!posts.includes(post)||run?.scene?.failed)return false
  const held=posts.reduce((n,q)=>n+Number(q.left>0),0)
  if(held>(run?.d.hold||1)&&!(run?.scene?.convoy&&posts[0]===post))return false
  return discharge(post,true)
 }
 function discharge(q,auto){
  fired=game.t;ready=fired+charge.seconds
  game.swarm.pulse(q,charge)
  game.recorder?.event('pulse',q,{source:charge.name,n:charge.radius,auto})
  game.notice(q.name+'   /   '+charge.name+(auto?'   /   Failsafe':'   /   Charging')+'   ·   '+charge.radius+' m',charge.windup)
  return true
 }
 function won(d=null,row=null){
  if(last||game.practice||game.route)return last
  flush()
  const s=game.stats
  last=bank.win(d,row||{clean:game.swarm?.hunt?game.swarm.hunt.clean:!s.lost&&!s.teamLost&&!s.friendly&&!s.teamFriendly},game.site.goals.length,game.site.order)
  if(last)flightPay+=last.pay
  return last
 }
 function rescue(credits){
  // Use the ordinary patrol account. Field assists are never mission wins.
  if(game.practice)flightPay+=bank.pass(4*credits)
 }
 // Accumulate at the kill site, persist once per simulation step.
 function flush(){
  if(!creditPending)return
  flightPay+=bank.pass(creditPending);creditPending=0
 }
 return {bank,testing:test,begin,resume,next,won,cycle,target,pulse,failsafe,rescue,flush,has(id){return !!data&&live().includes(id)},contact(){creditPending++},
  get round(){return data?.round||bank.data.round},
  get payloads(){return canCycle(2)},canCycle,
  selected(i){return i===2?(data||bank.data).round:''},
  get nv(){return game.campaign?.run?.d?.kind==='search'||(data?live().includes('nv'):bank.owned('nv'))},
  get computer(){return !!data&&live().includes('computer')},
  get thermal(){return data?live().includes('thermal'):bank.owned('thermal')},
  get armed(){return !!charge},get charge(){return charge},get recharge(){return cooldown()},
  get spent(){return cooldown()>0},get receipt(){return last},get net(){return flightPay}}
}
G.hangar={cycleList,powerNames,tiers,installTier,charges,mode,catalog,byId,readings,KEY,TEST,testing,rounds,names:rounds,letter,bonus,optics,rewardFor,quote,price,steps,rank,account,fit,create}
})(window.Nightfall ||= {})
