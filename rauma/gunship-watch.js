// Shore watch · two lists. Aava takes the passenger manifest. The ground
// stations keep reporting to the crew on patrol. Neither list gates the other.
;(function(G){
'use strict'
const KEY='nightfall.shore.2',range=185,hold=10
// Each district opens its own listening post. Older posts are persistent.
// A dispatch can be taken immediately, even before leaving the debrief.
const stations=[
 [4,'The bell rope','The sexton missed roll call. Try the church.',
  'Church here. Fourteen in the crypt. We tied the bell rope up.',
  'Someone tried ringing for help. They saw every head in the square turn at once. Now a pair of white gloves hangs from the rope. A reminder for the next shift.'],
 [7,'Lost property','Someone at the rink is reading out children’s names.',
  'The boy with the green mittens is here. His mum just came in.',
  'The rink attendant emptied the lost property box onto the counter. He has been matching children to parents by asking them to describe the missing glove.'],
 [29,'Extra service','A driver in Uotila wants to know what EXTRA means.',
  'Saw the sign. We’ve got a torch at the stop now.',
  'The timetable is still up. A pencilled line underneath says that any bus marked EXTRA will take you, even if you have no money and even if you are going the wrong way.'],
 [9,'A warm room','A caretaker on the hill has found a working stove.',
  'Leave the kettle here. I’ve got enough cups for another class.',
  'The little classroom is warm enough for the coldest arrivals. Each mug has a strip of masking tape for a name. The caretaker is saving the chipped blue one for his wife.'],
 [3,'The echo','Someone took a pocket radio up the water tower.',
  'Same voice again. My watch says eleven minutes exactly.',
  'They set a kitchen timer when the voice signed off. The second hand was at twelve when the next call started. Someone has written the interval on the back of a receipt.'],
 [21,'The chart table','The museum has an old chart of the port cable runs.',
  'We found a chart with the old berth numbers. Sending a copy.',
  'The chart is covered with pinholes. A retired pilot knows every change of berth by the colour of the pencil. He has put a mug on each corner to hold it flat.'],
 [0,'Harbour light','A watchkeeper by the marina has a signal lamp.',
  'Two short flashes out past the islands. Somebody saw us.',
  'They carried a car battery to the top floor and ran wire through the letterbox. The woman on watch used to signal to her father this way when he came in from fishing.'],
 [40,'Window checks','The wardens in Merirauma are counting lit windows.',
  'Third floor answered at last. She was looking for her glasses.',
  'Each building has a partner across the street. Every hour they hold up a light and wait for an answer. One missed check brings a neighbour to the door.'],
 [22,'One more chair','The street kitchen has an empty place at its table.',
  'Tell the sisters we found their cat. He’s eaten twice.',
  'A bowl of fish brought him out from under the steps. He is sleeping in the flour box while a volunteer writes two copies of a note for the sisters on bus six.'],
 [31,'Gate book','The dockers are looking for their missing night shift.',
  'All six checked in. They walked the rails all the way back.',
  'The last man kept his punch card dry inside his glove. His foreman stamped it and signed for the overtime. Neither of them could find a better way of saying welcome back.'],
 [53,'The switch room','A fitter on Suojantie can hear the port relay clicking.',
  'The contact is stuck. There’s an old handset here as well.',
  'An electrician found a telephone exchange behind the stores. A single wire is still live. The first call he made was to the flat over the bakery, where his daughter lives.'],
 [24,'The other list','The coast station is asking for the names of the people who stayed.',
  'We’re still here. Would you keep our names on your copy?',
  'On the back of the last passenger sheet Sini started a second list. No cabin numbers. Each line gives a name, a place on shore and the time someone has promised to call again.'],
 [28,'Factory whistle','A maintenance team has the factory radio on a hand crank.',
  'Water is running again. Send the clean cans to the north door.',
  'A machinist fitted a borrowed handle to the pump. The pipe still knocks three times before it runs clear. The queue outside has started answering with three knocks of its own.'],
 [56,'Home team','A dozen volunteers stayed back at the second rink.',
  'Team bench is full. Put us down for the night shift.',
  'The fixture board now lists street names and watch times. The goalkeeper can sleep through the generator, so her bed is the one beside it.'],
 [44,'The spare key','A neighbour has a key and a medicine bag with the same tag.',
  'Right house. He was waiting on the stairs in his good coat.',
  'The district nurse has started leaving a spare key with the next house along. Every medicine bag now carries a small tag that says who should knock in the morning.'],
 [54,'Last light','Maanpää heard another station beyond the harbour.',
  'A call from the south. Faint, but they knew our call sign.',
  'The operator drew a line out past the edge of the chart. Under it he wrote the unfamiliar call sign, the time and a request for the morning watch to listen again.']
].map(([index,title,hint,reply,copy],i)=>({index,title,hint,reply,copy,stage:Math.min(i+1,12),id:'shore-'+index}))

function create(game,open=()=>localStorage){
 const book=game.campaign.book,sites=game.sites
 const posts=stations.filter(p=>sites[p.index]).map(p=>({...p,site:sites[p.index],watch:true}))
 const heard=new Set()
 const district=()=>book.districts??book.completed()
 let stage=district(),dirty=false,local=true
 let pending=null,link=null,seconds=0,candidate=null,nextScan=0,message='',until=0
 function read(){
  try{
   const value=JSON.parse(open().getItem(KEY)||'null')
   return value?.version===1&&value.stage===stage&&Array.isArray(value.heard)?value:null
  }catch(e){if(!(e instanceof SyntaxError))local=false;return null}
 }
 function merge(data){
  if(!data)return
  for(const p of posts)if(p.stage<=stage&&data.heard.includes(p.index))heard.add(p.index)
 }
 function flush(){
  if(!dirty||!local||book.stale)return
  const data=read()
  merge(data)

  try{
   open().setItem(KEY,JSON.stringify({version:1,stage,heard:[...heard]}))
   dirty=false
  }catch{local=false}
 }
 function clearSignal(){
  link=candidate=null;seconds=nextScan=0;message='';until=0
 }
 function reset(){
  stage=0;heard.clear();clearSignal();pending=null
  dirty=true;flush()
 }
 function arm(d){
  if(!d||d.side||book.completed()!==d.index+1||stage>=district())return
  stage=district();clearSignal()
  dirty=true;flush()
  if(stage===1)game.journal?.learn('shore-watch')
  if(!book.next)game.journal?.learn('shore-list')
 }
 function active(p){return p.stage<=stage&&!heard.has(p.index)}
 // The latest message comes first. Older unanswered stations can be
 // collected in any order even after the ship clears the breakwater.
 function lead(){
  if(!stage)return null
  return posts.find(p=>p.stage===stage&&active(p))||posts.find(active)||null
 }
 function suggestion(){
  if(book.next)return null
  const p=link||lead()
  if(!p)return null
  p.distance=Math.hypot(game.base.x-p.site.x,game.base.y-p.site.y)
  return p
 }
 function listen(dt){
  if(!stage||game.patrol.leg||!game.practice||heard.size===posts.length){
   link=candidate=null;seconds=0;nextScan=0;return
  }
  if((nextScan-=dt)<=0){
   nextScan=.2
   let near=range
   candidate=null
   for(const p of posts)if(active(p)){
    const gap=Math.hypot(game.base.x-p.site.x,game.base.y-p.site.y)
    if(gap<=near){candidate=p;near=gap}
   }
   if(candidate!==link){link=candidate;seconds=0}
  }
  if(!link)return
  seconds+=dt
  if(seconds+1e-7<hold)return
  const p=link
  link=candidate=null;seconds=0
  game.city?.flush()
  heard.add(p.index)
  game.journal?.visit(p.index)
  game.journal?.learn(p.id,p.index)
  if(heard.size===posts.length)game.journal?.learn('shore-south',p.index)
  game.journal?.flush()
  dirty=true;flush()
  message=p.reply;until=game.t+9
  pending=p
 }
 function tick(dt){
  if(!(dt>0)||game.paused||game.isTitle)return

  listen(dt)
  if(!game.practice||game.patrol.leg||game.t<game.messageEnd||game.trigger)return
  if(pending){
   if(game.t<until)game.notice('Shore watch   /   '+pending.site.location.split(' · ')[0]+'   ·   '+heard.size+' of '+posts.length,3)
   pending=null

  }
 }
 merge(read())
 return {tick,arm,flush,reset,lead,suggestion,posts,heard,active,
  get local(){return local},get stage(){return stage},waiting:false,
  get signal(){return link?link.site.location.split(' · ')[0]+'  ·  Listening '+Math.min(hold,Math.floor(seconds))+' / '+hold+' s':game.t<until?message:''},
  get tuning(){return link?Math.max(1,Math.ceil(hold-seconds)):0}
 }
}
G.watch={create,stations,hold,range,KEY}
})(window.Nightfall ||= {})
