// Nightfall · the ground net carries paired conversations. A short local
// intercom call is independent of the selected weapon and of radio traffic.
;(function(G){
'use strict'
G.radio=function(game){
 const [rate,original,folder,standard,,recorded={}]=G.transmissions
 const {start,lines:additions,keys:catalog,exchanges,variants}=G.callbook
 const lines=original.slice()
 // Join each tactical line to its numbered recording. A partial bank
 // still gets captions without requests for unavailable takes.
 function register(start,rows){
  rows.forEach(([who,text],n)=>{
  const id=start+n,take=recorded[id]
  const read=Math.min(5.5,Math.max(2.35,.8+text.length/16))
  lines[id]=[who,text,...(take||[Math.ceil(read*rate)])]
  })
 }
 register(start,additions)
 if(G.compass)register(G.compass.start,G.compass.lines)
 const fieldNet=G.fieldNet
 if(fieldNet)register(fieldNet.start,fieldNet.lines)
 const shelter=G.breachNet
 if(shelter){
  register(shelter.start,shelter.lines.map(([,text])=>[0,text]))
  shelter.lines.forEach(([who],i)=>{lines[shelter.start+i].speaker=[who,'Shelter']})
 }
 // Scripted lines reserve the ground channel but always yield to check-fire.
 const cast=new Map()
 function story(keys,opportunistic=false,contact=null){
  if(opportunistic&&!available())return false
  const script=G.manifest
  if(!script)return false
  const ids=[]
  for(const key of keys){
   const line=script.catalog[key]
   if(!line)continue
   let id=cast.get(key)
   if(id==null){
    id=lines.length;cast.set(key,id)
    const voice=recorded[line.clip]
    lines.push([line.who==='air'?1:0,line.text,...(voice||[Math.ceil(rate*Math.max(3,1+line.text.length/17))])])
    lines[id].speaker=script.people[line.who]
   }
   ids.push(id)
  }
  if(!ids.length)return false
  if(contact){
   if(!available())return false
   clip=play(ids[0]);clip.key='manifest';clip.contact=contact
   cool=clip.duration+1.5
  }else enqueue(ids,'manifest')
  return true
 }
 // A contact report belongs to a sighting, never a later wave. The
 // journal samples the real camera, occlusion and canopy every 240 ms.
 const lessons={M02:1,M03:3,M04:2,M05:6,M06:9,M07:5,M08:4,M09:7,M10:8}
 let lesson=null
 function sighting(m){
  if(!lesson||lesson.type!==m.type||lesson.id!==game.site?.story?.id||!G.canTrack(game)||!G.visibleContact(m)||game.swarm.ending||game.route)return
  if(lesson.type===5){lesson.seen=m;lesson.at=game.t;return}
  if(!lesson.seen){lesson.seen=m;lesson.at=game.t}
  if(lesson.seen!==m)return
  // Never pre-empt distress calls or leave tactical calls in a backlog.
  if(game.t-lesson.at>4.5||!story([lesson.id+'C'],true,m))return
  guide.introduced(m)
  lesson=null
 }
 // Reuse only the final command from Bravo Two's one o'clock call.
 const focus=lines.length,offset=.96
 if(lines[369]){
  lines[focus]=lines[369].slice()
  lines[focus][1]='Focus fire!'
  lines[focus][2]-=Math.round(rate*offset)
 }
 let bombAt=0
 function bomb(m,sh){
  if(mic?.bite||!shelter||!lines[1665]||!lines[focus]||game.t<bombAt||important>0||dispatch||mic||crew||game.swarm.ending)return false
  enqueue([1665,focus],'bomb',true,true)
  for(const q of queue)q.threat=m
  bombAt=game.t+14
  game.notice('Volatile approaching '+sh.name+'  /  Focus fire!',2.6)
  return true
 }
 function volatile(m){
  // This line describes the detonation itself, rather than a live target.
  if(lesson?.type!==5||lesson.seen!==m||game.t-lesson.at>.53||game.swarm.ending)return
  if(story([lesson.id+'C'],true))lesson=null
 }
 let postCall=null,fieldAt=0
 const fieldTimes=new Map()
 let orbitChat=0,outsideSince=0
 let scenicIn=0,iceGate=0,lastVoice=-1,loader=-1,opticalAck=false,weatherCall=false,transitTime=0
 function warm(id){
  const row=lines[id]
  if(!row[3])return
  return game.sound.warm?.(folder+row[3]+'?v='+row[4])
 }
 const roles=['Overwatch','Bravo Two','Gunner','Loader']
 const stations=['Ground','Air','Intercom','Intercom']
 const singles={
  close:[12,20,25],breach:[13,21],lost:[14,22],overrun:[15],clear:[17,18,19,28,43,46],safe:[16],
  pack:[23,31,32,48],bridge:[35],ice:[34],bank:[36],
  near:[53,54,55],direct:[50,51,52,70,71],casualty:[50,56,57,58],destroyed:[59,60],
  outstanding:[61,62,63,64,65,66,67,68,69]
 }
 // A pair is selectable only once both speakers have been recorded.
 // Brand-new cues still have a text fallback during partial imports.
 const pairs={...standard},keys={...catalog,trees:[441]}
 function bank(base=[],extra=[],pair=false){
  const pool=base.concat(extra)
  const ready=pool.filter(i=>lines[i]?.[3]&&(!pair||lines[i+1]?.[3]))
  return ready.length?ready:pool
 }
 for(const [key,ids] of Object.entries(exchanges))pairs[key]=bank(standard[key],ids,true)
 for(const [key,ids] of Object.entries(variants)){
  if(key==='loaded')pairs.loaded=bank(standard.loaded,ids)
  else if(exchanges[key])singles[key]=bank(singles[key],ids)
  else{
   const name=key==='iceGuide'?'ice':key
   keys[name]=bank(catalog[name],ids)
  }
 }
 // The old final banter exchange also refers to lifting a heavy round.
 const heavyLine=standard.banter.at(-1),light=pairs.banter.filter(id=>id!==heavyLine)
 const allBanter=bank(pairs.banter,exchanges.banterHeavy,true)
 const danger={near:1,direct:2,casualty:3,destroyed:4}
 const bags=new Map(),last=new Map(),queue=[]
 const storage='nightfall.net.2'
 // Keep the remaining decks across reloads. Validate against the live
 // library before reusing them after a change to the dialogue script.
 let saved={}
 try{saved=JSON.parse(localStorage.getItem(storage))||{}}catch{}
 if(typeof saved!=='object'||Array.isArray(saved))saved={}
 const recent=Array.isArray(saved.recent)?saved.recent.filter(Number.isInteger).slice(0,20):[]
 saved.recent=recent
 function persist(){
  try{localStorage.setItem(storage,JSON.stringify(saved))}catch{}
 }
 let dispatch=null,clip=null,crew=null,cool=0,tail=0,alert=0,level=0,quiet=0,praise=0,important=0,chatter=0,reloading=0
 // Shuffle without replacement. Keep the bags across sorties, so repeated
 // attempts and the single-round loader each have real variety.
 function take(key,items){
  let bag=bags.get(key)
  if(!bag&&Array.isArray(saved[key])){
   const [prior,...rest]=saved[key]
   if(items.includes(prior))last.set(key,prior)
   // Discard a smaller pre-expansion queue but remember its last take.
   if(saved['#'+key]===items.length&&rest.length<items.length&&rest.every(id=>items.includes(id))&&new Set(rest).size===rest.length){
    bag=rest;bags.set(key,bag)
   }
  }
  if(!bag?.length){
   bag=items.slice()
   for(let j=bag.length-1;j>0;j--){
    const i=Math.floor(Math.random()*(j+1))
    ;[bag[j],bag[i]]=[bag[i],bag[j]]
   }
   bags.set(key,bag)
  }
  // Some callouts share a recording (e.g. short warnings and replies).
  // Prefer one that has not just aired in another context or sortie.
  const end=bag.length-1
  let best=-1,slot=end
  for(let j=end;j>=0;j--){
   if(bag[j]===last.get(key))continue
   const age=recent.indexOf(bag[j])
   const rank=age<0?recent.length:age
   if(rank>best){slot=j;best=rank}
   if(rank===recent.length)break
  }
  const id=bag[slot]
  bag[slot]=bag[end];bag.pop()
  saved['#'+key]=items.length
  last.set(key,id)
  saved[key]=[id,...bag]
  persist()
  return id
 }
 function pair(key,extras=[]){
  const first=take(key,pairs[key].concat(extras))
  return [first,first+1]
 }
 function stop(msg){
  if(msg)msg.stopped=true
  if(msg?.audio){try{msg.audio.stop()}catch{}msg.audio=null}
 }
 const drama=shelter?.create(game,take)
 let mic=null
 function cut(){
  if(!mic)return
  stop(mic.cry)
  for(const fire of mic.fire)fire?.stop?.()
  mic=null
 }
 function silence(){
  stop(clip);stop(crew)
  if(mic){
   cut()
   while(queue[0]?.mic)queue.shift()
   if(clip?.mic){clip=null;tail=important=0}
  }
 }
 function reset(){
  bombAt=0;lesson=null;postCall=null;fieldAt=0;fieldTimes.clear();orbitChat=outsideSince=0
  drama?.reset()
  lastVoice=-1;guide.reset();silence();queue.length=0;dispatch=clip=crew=null;loader=-1
  opticalAck=weatherCall=false;transitTime=scenicIn=iceGate=0
  cool=tail=alert=level=quiet=praise=important=chatter=reloading=0
 }
 function play(id,urgent=false,subdued=false,scene=null,joining=false,contact=null){
  // A bearing is one live call with two recorded parts. Never put its
  // second half in the dispatch queue where it could outlive the first.
  const second=Array.isArray(id)?id[1]:null
  if(second)id=id[0]
  const [who,words,size]=lines[id]
  const text=second?words+' '+lines[second][1]:words
  const duration=size/rate+(second?lines[second][2]/rate-.118:0)
  if(!second&&!lines[id].speaker){
   recent.unshift(id)
   if(recent.length>20)recent.length=20
   persist()
  }
  const msg={who:roles[who],station:stations[who],ground:!who,text,duration,id,left:duration,urgent}
  if(contact)msg.contact=contact
  if(lines[id].speaker){[msg.who,msg.station]=lines[id].speaker;msg.keep=true}
  if(scene){
   msg.mic=scene
   if(msg.who!=='Overwatch'&&msg.who!=='Mira')msg.station=scene.sh.name
   if(msg.who==='Mira')msg.station='Ward'
  }
  const sound=game.sound
  if(!lines[id][3]||second&&!lines[second][3]||!sound.enabled||!sound.context)return msg
  const entry=warm(id),part=second?warm(second):null
  const ready=e=>!!(e?.buffer||e?.element)
  Object.defineProperty(msg,'audio',{value:null,writable:true})
  const begin=()=>{
   if(msg.stopped||msg.contact?.gone||game.paused||!sound.enabled||!ready(entry)||second&&!ready(part))return
   if(second&&(!G.canTrack(game)||!G.visibleContact(msg.contact)||game.swarm.ending||
    !game.swarm.mobs.includes(msg.contact)||game.swarm.incomingBlast?.(msg.contact)))return
   if(who<2&&!joining)sound.squelch?.(true)
   msg.audio=sound.voice(id===focus?{...entry,offset}:entry,who,duration,subdued,part,part?size/rate-.118:0)
   msg.left=scene?.bite?scene.end:duration
   if(scene?.bite)scene.age=0
  }
  if(ready(entry)&&(!second||ready(part)))begin()
  else if(entry)(second?Promise.all([entry.pending,part?.pending]):entry.pending)?.then(()=>{
   // Ignore a slow response if another call superseded this one.
   if((clip===msg||crew===msg||mic?.cry===msg)&&duration-msg.left<.65)begin()
  })
  return msg
 }
 function loading(i){
  if(i===2){loader=take('loaded',pairs.loaded);warm(loader)}
  call(['reload25','reload40','reload120'][i])
 }
 function loaded(){
  if(game.swarm?.ending||mic?.bite)return
  stop(crew)
  crew=play(loader<0?take('loaded',pairs.loaded):loader,false,clip?.urgent||clip?.keep||queue[0]?.urgent)
  loader=-1
  if(clip&&!clip.urgent&&!clip.keep)clip.audio?.duck?.(crew.duration)
 }
 function enqueue(ids,key,priority=false,urgent=false){
  if(mic?.bite&&priority&&!['lost','overrun','direct','openMic'].includes(key))priority=false
  if(priority){
   if(urgent)dispatch=null
   cut()
   stop(clip);clip=null;queue.length=0;tail=.085
   if(urgent)crew?.audio?.duck?.(crew.left)
   important=tail+ids.reduce((a,id)=>a+lines[id][2]/rate+.2,0)
  }
  for(const id of ids){warm(id);queue.push({id,key,urgent})}
 }
 function transmit(plan,urgent){
  enqueue(plan.ids,'openMic',urgent,urgent)
  mic=plan;mic.fire=[]
  if(plan.bite){
   stop(crew);crew=null
   plan.report=lines[plan.ids[0]][2]/rate+.22
   plan.end=plan.report+.36
   warm(plan.ids[0])
  }
  if(plan.shock)warm(plan.shock)
  for(let i=0;i<plan.ids.length;i++){
   const q=queue[queue.length-plan.ids.length+i]
   q.mic=plan;q.joining=i>0
  }
  if(urgent){
   important=tail+plan.ids.reduce((sum,id)=>sum+lines[id][2]/rate-.105,.15)
   if(plan.bite)important=tail+plan.end
   quiet=Math.max(quiet,important+2.55);cool=Math.max(cool,important+1.5)
  }
 }
 // Return true for a deliberately suppressed repeat as well. A rush
 // through the same door must not also trigger the generic breach call.
 function incident(sh,type,outcome='hit'){
  if(!drama||!shelter.types[type])return false
  if(mic?.bite&&sh.left)return true
  if(alert>0&&(clip?.urgent||queue[0]?.urgent))return true
  const plan=drama.plan(sh,type,outcome,available())
  if(plan)transmit(plan,true)
  return true
 }
 function room(dt){
  if(!mic){
   if(drama&&available()&&quiet<=0){
    const c=drama.after()
    if(c)transmit(c,false)
   }
   return
  }
  if(clip?.mic!==mic)return
  if(!mic.age&&mic.struggle)mic.fire.push(game.sound.breachRoom?.())
  mic.age+=dt
  if(mic.bite&&!mic.fired&&mic.age>=mic.report){
   mic.fired=true
   mic.fire.push(game.sound.breachShot?.(true))
  }
  while(mic.shots.length&&mic.age>=mic.shots[0]){
   mic.shots.shift()
   mic.fire.push(game.sound.breachShot?.())
  }
  if(mic.shock&&mic.age>=mic.under){
   mic.cry=play(mic.shock,false,true,mic,true)
   mic.shock=null
  }
 }
 function acknowledge(first){
  const pool=first===6?[7,26,5,45]:first===39?[26,45,11]:[3,5,11,26,45,49]
  return [first,take(first===6?'roofsAck':first===39?'visAck':'copy',pool)]
 }
 function visibility(){
  if(game.hangar?.thermal===false||game.swarm?.hunt?.searching)return
  if((!game.air?.poor()&&!game.air?.dark)||weatherCall||game.practice)return
  weatherCall=true
  if(take('weather',[0,1,2])===0)enqueue([162,163],'weather')
  else enqueue([39],'weather')
 }
 function optics(){
  if(opticalAck||game.practice||game.swarm?.hunt?.searching||!game.air?.thermal()||(!game.air.poor()&&!game.air.dark))return
  if(important>0||quiet>0||queue.length>4)return
  opticalAck=true
  enqueue([take('optics',[24,40])],'optics')
 }
 function transit(){
  lesson=null;guide.sector()
  weatherCall=opticalAck=false
  scenicIn=1.45
  transitTime=3.4+Math.random()*3
  cool=1.5
 }
 function field(key,immediate=false){
  const pool=fieldNet?.cat[key]||fieldNet?.subset?.[key],t=game.t
  if(!pool?.length||!available()||quiet>0||alert>0||game.route)return false
  if(!immediate&&(t<fieldAt||t<(fieldTimes.get(key)||0)||lastVoice>=0&&t-lastVoice<2.1))return false
  // Prefer complete recorded exchanges as batches of audio arrive. Fall
  // back to captions on a new event, never to a synthesised voice.
  const recorded=pool.filter(group=>group.every(id=>lines[id]?.[3]))
  const options=recorded.length?recorded:pool
  const head=take('ground.'+key,options.map(a=>a[0]))
  const ids=options.find(a=>a[0]===head)||options[0]
  enqueue(ids,'field.'+key)
  fieldAt=t+5.25
  fieldTimes.set(key,t+(key==='alarm'?17:28))
  return true
 }
 function localReport(){
  if(!postCall)return
  const {t,stats,swarm}=game
  if(t>postCall.end||!game.patrol?.active||game.practice||game.route||swarm?.ending||
    stats.lost||stats.friendly||alert>0||quiet>0){postCall=null;return}
  if(t<postCall.at||game.trigger||game.rounds?.length||stats.assignment?.state==='inbound')return
  // Drop the joke outright if the sector needs the channel.
  if(swarm?.mobs?.some(m=>!m.gone&&!m.sinking&&!m.street&&!m.inside&&
    swarm.shelters.some(s=>s.left&&m.p.distanceToSquared(s.pos)<78*78))){postCall=null;return}
  if(field(postCall.key))postCall=null
 }
 function opening(n){
  lesson=null;guide.sector()
  const key=['','one','two','three'][n]
  const routed=game.patrol?.active
  if(routed){
   const post=game.site?.post
   if(post&&!post.empty){
    const choices=post.key==='tower'?['tower','tower','ruins']:post.key==='damaged'?['damaged']:['ruins','fallback']
    postCall={key:choices[Math.floor(Math.random()*choices.length)],at:game.t+6,end:game.t+36}
   }
   if(!fieldNet||Math.random()>.33||!field('arriveTask',true))
    enqueue([take('missionStation',[74,47,530,646])],'station')
  }
  const brief=game.site?.order?.brief
  if(brief&&pairs[brief]?.some(id=>lines[id][3]&&lines[id+1]?.[3])){
   enqueue(pair(brief),brief)
   if(game.air?.poor()&&!game.air.thermal())visibility()
   return
  }
  const style=take('opening',[0,1,2,3,4,5,6])
  const isTransfer=game.tour?.secured>0
  // Short net calls alternate with positive radio checks and air-led
  // exchanges. The shelter count is always appropriate to this sector.
  if(!routed&&!isTransfer&&(style===1||style===3||style===5))enqueue(pair('check',[0,41]),'check')
  else if(!routed&&(style===4||isTransfer&&style===6))enqueue([take('onStation',[47,74])],'check')
  if((game.air?.poor()||game.air?.dark)&&(style===2||style===0)&&!isTransfer)visibility()
  const lead=take(key+'Lead',pairs[key].concat([2,29,30][n-1]))
  if(lead<31)enqueue(style===5?[lead]:acknowledge(lead),key)
  else if((style===0||style===6)&&[80,82,88].includes(lead))enqueue(acknowledge(lead),key)
  else enqueue([lead,lead+1],key)
  if(game.ice.active&&game.swarm.nav.ice.length>240)enqueue(pair('frozen',[37]),'frozen')
  else if(game.air?.poor()&&queue.length<=3&&!game.air.thermal())visibility()
 }
 function wave(w,n){
  const d=game.site?.story
  if(d){
   if(w===1){
    guide.sector()
    lesson=Object.hasOwn(lessons,d.id)?{id:d.id,type:lessons[d.id]}:null
    story([d.id+'A',d.id+'B',...(d.id==='M12'?[d.id+'C']:d.id==='F16'?['RAID']:[])])
    if((d.id==='M04'||d.id==='M07')&&game.air?.poor()){weatherCall=true;story(['FOG'])}
    else if(game.air?.poor()||game.air?.dark)visibility()
    cool=11;return
   }
   if(game.stats.wave===2&&d.kind!=='raid'&&!Object.hasOwn(lessons,d.id)&&d.id!=='M12'&&story([d.id+'C'])){cool=6;return}
   if(d.id==='M12'&&game.stats.wave===3){story(['ROPE']);cool=6;return}
   if(d.id==='M12'&&w===5){story(['NAME']);cool=6;return}
   // Do not call an enemy type that has not entered the story yet.
   if(w!==5)return
  }
  if(w===1){
   opening(n)
  }else if(w===3){
   // A roof landing has its own sighting. Do not report a jump or the
   // location of a leaper before one is actually airborne.
   const id=take('roofWarning',[6,23,48,31,27])
   enqueue(acknowledge(id),'warning')
  }else{
   const key=['','','fast','','heavy','final'][w]
   const [first,reply]=pair(key,w===2?[4,44]:w===4?[8]:[10])
   enqueue(lines[first][0]===0&&Math.random()<.36?acknowledge(first):[first,reply],key)
  }
  cool=w===1?10:4.8
 }
 function call(key,priority=false,count=0){
  if(mic?.bite&&!['lost','overrun','direct'].includes(key))return false
  if(!pairs[key]||key==='loaded')return false
  if(game.practice&&(key!=='outstanding'||!available()||cool>0||game.patrol?.paging||
   lastVoice>=0&&game.t-lastVoice<8))return false
  if(key==='crack'||key==='ice'||key==='sinking'){
   if(quiet>0||important>0||game.t<iceGate||game.route)return false
   iceGate=game.t+8
  }
  let ids
  const severity=danger[key]||0
  const urgent=!!severity||['overrun','lost','breach','close'].includes(key)
  if(severity){
   quiet=10
   if(alert>0&&severity<4&&(severity<=level||alert>2.9))return false
   level=severity;alert=4.4;priority=true
  }else if(key==='outstanding'){
   if(praise>0||quiet>0||important>0||!game.practice&&game.stats.people<1)return false
   praise=game.practice?52:20;priority=true
   if(game.practice)ids=[take('patrolPraise',[61,62,64,65,66,69])]
   else if(count>=12||Math.random()<.58)ids=pair('outstanding')
   else ids=[take('praise',singles.outstanding)]
  }else if(important>0&&key!=='overrun'&&key!=='lost'&&!(key==='breach'&&alert<=0)){
   // A winning salvo might already have a two-part acknowledgement.
   if(key==='safe'&&important<1.65){enqueue([16],key);important+=lines[16][2]/rate+.25}
   return false
  }
  if(key==='breach'&&alert<=0&&quiet<=0)priority=true
  if(key==='close'&&alert<=0&&quiet<=0)priority=true
  if(key==='breach'&&count>1){
   const variant=count===2?'doubleLoss':'tripleLoss'
   ids=[take(variant,keys[variant])]
  }
  if((key==='lost'||key==='overrun')&&count<0)ids=[take('giantLoss',keys.giantLoss)]
  if(urgent)quiet=10
  if(!priority&&(cool>0||queue.length||clip)){
   if(['bridge','ice','bank','sinking','crack'].includes(key)&&quiet<=0&&!queue.some(q=>q.key===key)&&clip?.key!==key&&queue.length<2)
    enqueue([take(key+'Short',singles[key])],key)
   return false
  }
  if(key.startsWith('reload')){
   if(reloading>0||quiet>0||game.swarm?.waiting||game.swarm?.ending||Math.random()>.38)return false
   reloading=30
  }
  if(key==='clear'&&quiet<=0&&chatter<=0&&!game.stats.lost&&!game.stats.teamLost&&!game.swarm?.support?.active&&Math.random()<.55){
   const id=game.stats.byGun?.[2]?take('banter',allBanter):take('banterLight',light)
   ids=[id,id+1];key='banter';chatter=55
  }
  if(!ids){
   if(singles[key]&&Math.random()<(severity?.65:.40)){
    ids=[take(key+'Short',singles[key])]
    if(key==='pack')ids.push(26)
   }else ids=pair(key)
  }
  enqueue(ids,key,priority,urgent)
  cool=6
  return true
 }
 // A current support update supersedes an older one. Check-fire calls
 // interrupt immediately. Routine updates wait for a free channel.
 function support(key,urgent=false){
  if(!keys[key]?.length)return
  if(game.practice&&(!game.swarm?.encounters?.current||
   !['friendlyNear','friendlyHit','convoyThreat'].includes(key)))return
  if(key.endsWith('Threat')&&(clip?.key==='distress'||queue[0]?.key==='distress'))return
  const id=take('support.'+key,keys[key])
  if(urgent){
   dispatch=null
   // The loss of the same post can abort its pickup on the next
   // frame. Let its final call finish, then give the failed objective.
   if(mic?.lost&&!key.startsWith('friendly')){
    if(!queue.some(q=>q.key===key)){
     enqueue([id],key,false,true);important+=lines[id][2]/rate+.22
    }
    return
   }
   enqueue([id],key,true,true)
   return
  }
  dispatch={id,key,until:game.t+5.25}
  warm(id)
 }
 // Ground distress takes the channel ahead of routine chatter. Do
 // not cut a check-fire order, a real loss, or an active rescue alert.
 const distressBank={
  door:[679,681,683,685,840],giant:[1049,1050],
  lift:[906,912,913,914],convoy:[943,944,946],team:[906,1029]
 }
 function distress(channel){
  if(game.practice||game.route||alert>0||clip?.urgent||queue[0]?.urgent)return false
  const pool=distressBank[channel]||(['foot','para','air'].includes(channel)?distressBank.team:distressBank.door)
  const ids=pool.filter(id=>lines[id]?.[3])
  if(!ids.length)return false
  const id=take('distress.'+channel,ids)
  quiet=10
  enqueue([id],'distress',true,true)
  return true
 }
 // A station call is never allowed to displace an urgent warning.
 function arrive(){
  if(!game.practice||!available()||game.trigger||game.rounds?.length||quiet>0||lastVoice>=0&&game.t-lastVoice<4)return false
  if(fieldNet&&Math.random()<.54&&field(game.airView?.active&&Math.random()<.5?'idle':'arrival',true))return true
  const lines=[take('waypoint',[45,74,612])]
  if(game.airView?.active&&Math.random()<.30){
   const a=take('holdingChat',[1099,1101,1103])
   lines.push(a,a+1)
  }
  enqueue(lines,'waypoint')
  return true
 }
 // Open World uses short ground requests for the appropriate task.
 function request(offer){
  if(!game.practice||!available()||cool>0||quiet>0||game.t-lastVoice<12)return false
  if(offer.order.offense)return field(offer.order.mode+'Call',true)
  if(fieldNet&&Math.random()<.31&&field('tasking',true))return true
  const n=offer.site.goals.length,type=offer.order.plan?.kind
  const pool=n===1?[541,545,551]:n===2?[553,557,559,563]:[565,569,571]
  if(type==='lift')pool.push(858)
  if(type==='convoy')pool.push(868)
  const intro=take('open.hail',[0,72,76,537])
  enqueue([intro,intro+1,take('open.help.'+n+'.'+type,pool)],'distress')
  return true
 }
 function available(){return !dispatch&&!crew&&!clip&&!queue.length&&tail<=0&&important<=0}
 function speak(key,hint,m,hour,priority,location){
  // Compute bearings at the instant of transmission. Never play stale
  // sightings that were waiting for a reply or the loader to finish.
  // Don't fill every gap in air/ground traffic. Tactical warnings can
  // follow a reply immediately. Routine observations give it some room.
  if(!available()||(!priority&&(quiet>0||lastVoice>=0&&game.t-lastVoice<1.78||cool>1.3)))return false
  if(game.practice&&lastVoice>=0&&game.t-lastVoice<8)return false
  const atDoor=key==='pair'&&m?.atDoor
  let pool=key==='pair'&&!atDoor?keys.pair.slice(0,2):keys[key]
  // Use only recorded recommendations for modes this crew has fitted.
  if(key==='dark'){
   if(game.hangar?.thermal===false){
    if(!game.hangar.nv)return false
    pool=[1069]
   }else if(game.hangar?.nv===false)pool=[440,441,1068]
  }
  const id=location|| (hour===null?take('crew.'+key+(atDoor?'.door':''),pool):pool[hour])
  clip=play(id,false,false,null,false,m)
  Object.assign(clip,{key,hint,contact:m,bearing:hour,keep:true})
  cool=Math.max(cool,clip.duration+.36)
  return true
 }
 const guide=G.crewGuide(game,available,speak)
 function freeChat(){
  if(!game.practice||!game.chase||game.airView?.progress!==1){outsideSince=0;return}
  const t=game.t
  if(!outsideSince)outsideSince=t
  const patrol=game.patrol
  if(t-outsideSince<19||t<orbitChat||patrol?.paging||quiet>0||cool>0||!available()||
   lastVoice>=0&&t-lastVoice<19||game.trigger||game.rounds?.length)return
  const leg=patrol?.leg
  if(leg&&leg.path.duration-leg.elapsed<13)return
  // Only talk about scenery which can be seen. In bad weather choose
  // a general cockpit exchange, never a fictional distress report.
  if(game.air.poor()){
   if(!field('idle'))return
  }else{
   const tags=[]
   if(game.conditions?.snow>.38||game.site?.frozen)tags.push('winterView')
   if(game.air.dark)tags.push('nightView')
   if(!game.air.dark&&game.base.x< -1850)tags.push('seaView')
   const key=tags.length&&Math.random()<.57?tags[Math.floor(Math.random()*tags.length)]:'scenic'
   enqueue(pair(key),'scenery')
  }
  orbitChat=t+74+Math.random()*48
  cool=5
 }
 function scenicChat(){
  const route=game.route
  // Check the actual light and season before choosing a specific joke.
  // Reserve the end of each leg for inbound instructions.
  if(!route||route.eta<13||!available()||important>0)return
  const seasonal=[]
  if(game.site.frozen)seasonal.push('winterView')
  if(game.air?.dark)seasonal.push('nightView')
  if(Math.min(game.site.x,route.target.x)<-1850&&!game.air?.poor?.()&&!game.air?.dark)seasonal.push('seaView')
  const key=seasonal.length&&Math.random()<.42?seasonal[Math.floor(Math.random()*seasonal.length)]:'scenic'
  enqueue(pair(key),'scenery')
  cool=5
 }
 function tick(dt){
  cool-=dt;tail-=dt;alert-=dt;quiet-=dt;praise-=dt;important-=dt;chatter-=dt;reloading-=dt
  if(game.route&&scenicIn>0&&(scenicIn-=dt)<=0){
   if(available())scenicChat()
   else if(game.route.elapsed<7)scenicIn=.38
  }
  if(game.route&&!game.route.scenic&&transitTime>0&&(transitTime-=dt)<=0){
   if(available()&&important<0){
    if(game.air?.poor()&&!game.air.thermal())visibility()
    else if(game.swarm.mobs.length>10)enqueue(acknowledge(take('crossing',[23,31,48])),'crossing')
   }
  }
  if(crew&&(crew.left-=dt)<=0)crew=null
  room(dt)
  const linked=!!mic&&clip?.mic===mic&&queue[0]?.mic===mic
  const cutOff=!!mic&&mic.lost&&!linked&&clip?.mic===mic
  // Let the next civilian interrupt. Keep the first voice cancellable
  // until the channel closes, including during a check-fire override.
  if(clip&&(clip.left-=dt)<=(linked?Math.min(mic.overlap,.4*clip.duration):cutOff?.233:0)){
   if(linked)mic.fire.push(clip.audio)
   if(cutOff)stop(clip)
   if(cutOff||(!linked&&clip.audio&&clip.station!=='Intercom'))game.sound.squelch?.(false)
   if(!linked&&mic&&clip.mic===mic)cut()
   clip=null;tail=linked?0:.19;lastVoice=game.t
  }
  if(dispatch&&dispatch.until<game.t)dispatch=null
  if(dispatch&&!clip&&!crew&&tail<=0&&!queue[0]?.urgent&&important<=0){
   clip=play(dispatch.id);clip.key=dispatch.key;clip.keep=true
   dispatch=null;cool=clip.duration+1.6
  }
  if(!clip&&tail<=0&&queue.length&&(!crew||queue[0].urgent)){
   const q=queue.shift()
   if(q.threat&&(q.threat.gone||q.threat.sinking||q.threat.hp<=0)){
    queue.length=0;important=0;return
   }
   if(q.key==='manifest'&&q.id===cast.get('M10B')&&game.stats.giants>0)return
   if((q.key==='weather'||q.key==='optics')&&game.swarm?.hunt?.searching)return
   if(q.key==='optics'&&!game.air?.thermal())return
   if(q.key==='weather'&&q.id===39&&game.air?.thermal())return
   clip=play(q.id,q.urgent,false,q.mic,q.joining);clip.key=q.key
   if(q.mic?.bite){clip.left=q.mic.end;clip.text='It bit me… it bit me…'}
  }
  if(lesson&&(game.site?.story?.id!==lesson.id||game.swarm.ending||lesson.type!==5&&lesson.seen&&
    (lesson.seen.gone||lesson.seen.sinking||lesson.seen.hp<=0||game.t-lesson.at>4.5)))lesson=null
  guide.tick()
  freeChat()
  if(postCall)localReport()
 }
 return {guide,story,field,sighting,bomb,volatile,get watching(){return lesson?.type},incident,arrive,request,support,distress,reset,transit,optics,visibility,wave,tick,call,loaded,reloading:loading,get remaining(){return Math.max(0,important)},
  get current(){return clip?.urgent||clip?.keep?clip:crew||clip},
  get loader(){return clip?.keep?crew:null},silence}
}
})(window.Nightfall ||= {})
