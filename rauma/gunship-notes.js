// The pilot's copy. Personal recollections are fiction, attached to
// existing call signs. Movement, armament and records come from the game.
;(function(G){
'use strict'
// Index by the simulation's type, never by order of introduction.
// Field recognition, movement, response, local account.
const contacts=[
 ['Uneven shoulders','Shuffles to one door','Split the pair with the 25 mm.',
  'The first figure waited on the library steps long enough for someone inside to fetch a coat for him. He was waiting for a second walker. A lone walker can’t force a door. The guards get a few seconds to deal with it.'],
 ['Long forward stride','Straight sprint','Lead with short 25 mm bursts.',
  'From above, the first warning is the gap opening between one person and the crowd. A runner covers a crossing before the people behind it leave the kerb. Watch the far side of the junction.'],
 ['Tucked knees','Roof to roof','Aim a 40 mm round at the roof where it lands. Fire during the pause.',
  'The people on the top floor heard footsteps above their ceiling. Jumpers can leave the street altogether. One will rest on a roof for a few seconds, then cross the next gap. Pick up its track on the roof edge before it comes down.'],
 ['Tight column','Fast in numbers','Catch the turn with a 40 mm round.',
  'A row of small heat traces can merge into one bright shape. Each member can get through a door alone. The head of the column often slows at a corner while the back keeps coming. That is the moment for a single heavy round.'],
 ['Thick shoulder line','Slow, steady push','Use repeated 40 mm hits.',
  'One of the crews at the gate reported a big man down three times. It was the same brute getting back up. Its bulk absorbs a shove. Keep watching until it stops trying to stand.'],
 ['Tank across the back','Walks with the crowd','Set it off away from friendly positions.',
  'The canister is easier to see than the person carrying it. When a volatile falls the second flash can take the rest of the group with it. Stop it before the column reaches the rescue party.'],
 ['Low, wide outline','Moves on all fours','Sweep beside parked cars with the 25 mm.',
  'A driver thought something was dragging under the van. There were two of them keeping pace beside it. Crawlers sit below the roofline of parked cars. Look for movement in the gaps and follow it into open ground.'],
 ['Helmet and rigid vest','Armoured advance','Use direct hits or a tight rotary burst.',
  'The plates are colder than the arms around them. The edge of a 40 mm blast does less than you might expect. Check for the moving limbs before calling a plated contact down.'],
 ['Hunched back, huge arms','Slow, unstoppable mass','Land a direct 120 mm service hit.',
  'The first call described a truck coming down the pavement. Then it stepped over a wall. A single Big Boy can bring down an occupied shelter. Door braces and the ward cannot stop it. A heavy concussion round buys a short pause. Ground fire alone will not finish it.'],
 ['Crouch before launch','Short street bounds','Aim a short burst at the landing, beyond the crouch.',
  'A leaper keeps to the street and covers the last stretch in low bounds. Watch for the dip in its shoulders. A shot aimed at that dip often lands behind it. This is the one to stop before the last turn.']
]
const people={
 tern:['Antti Holm','Tern One · Reconnaissance','Antti and three other former Finnish coastal jaegers answered the harbour call. They brought their own radios. Before anyone crosses a road he counts four voices, even when he can see all three of the others.','Tern One','Four blue diamonds. Give them room on both sides of the doorway.'],
 air:['Bravo Two','Aircrew','One photograph made it into every crew bag. It was taken on the warmest afternoon of the year. Nobody remembers who set the timer. The crew change between watches. The voice on the radio stays Bravo Two.','OH-CAD','Keep the port side over the streets.'],
 base:['Overwatch','Evacuation desk','They used to keep a box of spare headsets for visiting crews. Now every socket has a different shelter on it. If two people give different numbers, Overwatch asks for the names again.','Port radio','Confirm every count before changing watch.'],
 sini:['Sini Laine','City librarian','People stopped bringing their books back on Tuesday. By Thursday, the returns desk held a battery radio and the nearest thing Rauma had to a passenger office. Sini keeps a separate slip for every person, even when the caller can only give a first name.','City library','Read each name back. A count can hide a missing person.'],
 mira:['Mira Salmi','Night nurse','Mira used to bring her own mug for nights. It spent the first hours of the evacuation propping a fire door open. She can tell which generator is on by holding a telephone receiver to her ear.','Ward four','Give her the landing time before the aircraft arrives.'],
 olli:['Olli Laine','Retired bus driver','Sini’s father kept a depot key after his last shift. He still thinks in stops and journey times. When he says a street is clear, he means a bus can turn out the other end.','Bus six','Watch the next bend. A van cannot turn as fast as the people around it.'],
 eeva:['Eeva Ranta','Master of M/V Aava','Eeva signed for a cargo of paper. Now she needs a name for every berth she can make on a ship built for freight. She checks her watch against the pilot boat, even when she cannot see the sea.','M/V Aava','Keep a clear route between the quay and the ramp.']
}
// A place is recorded on station or during an actual pass overhead.
const areas=[
 'The sea is on one side and a belt of trees is on the other. Scan the last line of cover before the marina.',
 'Street fronts close around a wide square. Keep an eye on the narrow approaches when a vehicle turns out into the open.',
 'The tracks are a good way to find the station again. A contact running parallel to them can be well ahead of the crossing.',
 'The water tower casts a long shadow. Check the footpaths among the trees at its base.',
 'The river bends beside the church. Look at both ends of a crossing before you break it.',
 'Water divides the shore into pockets. A group can disappear behind the boat sheds and emerge at the head of the pier.',
 'The theatre roof is an easy landmark. The open ground nearby makes it tempting to ignore the streets at the back.',
 'Find the broad roof beside the pitches. Watch the car park where people emerge between buildings.',
 'Paths meet under a canopy here. The distant ends of the paths are easier to read than their centre.',
 'Trainee teachers study at the Department of Teacher Education on the University of Turku’s Rauma campus. The long halls divide Seminaarinmäki into narrow courtyards. Check them one at a time.',
 'A bridge is a shortcut. Losing it slows the infected, but the shallow canal is still passable.',
 'The roof occupies much more of the view than the loading lanes. Keep the entrances at the edge of the sight.',
 'The nearest blocks almost touch from this angle. A little movement of the sight opens up the gaps.',
 'The silos are visible from across the harbour. Check the ground between tanks before firing. One ignition can spread.',
 'The roofs overlap around the inner court. Use the far side of the campus as a second reference.',
 'The square opens into narrow streets. Hold the exits in view and check for a second group behind the first.',
 'The cemetery paths make straight lines through the trees. Look for movement across them.',
 'The returns room was never meant to be a shelter. The main roads give a long look at anyone approaching.',
 'There is plenty of room to see an approach on the parking side. The roof can hide the last part of the trip.',
 'Rows of flats form a long corridor. A sprint along the street is easy to follow. A crossing between roofs is easier to miss.',
 'The beach gives way to dense trees. Patrols can slip into cover within a few steps of the open shore.',
 'Watch the streets on either side of the museum. A roof can hide a turn at the rear entrance.',
 'The main street gives a useful line through the district. Take a second look down the side roads.',
 'The wards spread out behind the main building. A clear landing area is only part of a safe pickup.',
 'The road follows the shore. In winter, watch the water as closely as the road.',
 'Trees close around the house. A signal in the garden may be the only warning before the gate.',
 'The track and ball grounds make a bright landmark. Look beyond the floodlights at the approaches.',
 'The broad roofs leave thin gaps between the service roads. Follow the gaps to see where a group will emerge.',
 'The long factory buildings break sight lines across the yard. Keep the ends of the lanes in view.',
 'The roads bend around a wooded slope. A slow group can spend most of its journey below the canopy.',
 'Follow the sidings to the ends of the sheds. The rail lines can divide a rescue team from its destination.',
 'The water edge helps with orientation. Watch the spaces between the long rows of cargo.',
 'The streets run behind layers of houses. Move the sight ahead of the first row to find the next crossing.',
 'The park opens beside the water. Scan under the trees before assuming a wide path is clear.',
 'The shop frontage is the easy side. Look around the rear of the roof for a second approach.',
 'The lake changes the shape of the district in winter. An approach that once ended at the bank can go straight across.',
 'The narrow causeway is the main way in from land. Check for movement on the ice before relying on it.',
 'The hall sits back from the busier streets. There is little distance between the last patch of trees and the door.',
 'Use the church roof to keep your bearings. Check the road beyond the trees before the group turns in.',
 'Open ground makes a good observation lane. Movement often disappears again at the edge of the woods.',
 'The blocks stand close to the shore. Follow the corners of each building back to the road.',
 'Check the bends between the roofs. A straight line on the sight can pass over several separate streets.',
 'Several roads feed the same group of buildings. Use the radar to keep the far side in view.',
 'The streets curve around the housing. Long bursts aimed down a bend waste rounds.',
 'Trees fill the spaces between houses. Watch for a pair becoming visible on different sides of a drive.',
 'Water separates the approaches. The inland side gives contacts more cover.',
 'The long road is a useful landmark. Groups feeding in from side streets can arrive almost together.',
 'Watch the ends of the workshops. A small gap can put an entire group into the same lane.',
 'The industrial roofs hide most of the ground behind them. Check the far fence before the vehicle turns.',
 'A line of trees runs close to the buildings. Look for a contact changing direction at the edge of cover.',
 'The shore curves away from the street. Watch the ground between the water and the nearest houses.',
 'The dock road and the edge of the quay run together. Leave room for a boarding party to turn.',
 'Several side roads meet near the workshops. Keep the approaches in view as the orbit turns.',
 'The narrow street ends in wider yards. Pick up the first contact before the road splits.',
 'The port approaches stretch along the coast. Long buildings can screen the next yard almost completely.',
 'The main road carries movement quickly across the sight. Look for groups entering from the margins.',
 'The rink has a very broad roof. Zoom out enough to keep the access roads in the same frame.',
 'A short gap separates the streets from the woods. Check that gap again before an arriving patrol crosses it.',
 'Groups can cross between the housing and the nearby trees. Scan both sides of the street.',
 'The streets branch around the blocks. A wider orbit gives you time to see the next group.'
]
// Label, map insignia, first action, complication, practical response.
const missions={
 raid:['Recon cover','foot','Get Tern back with the objective','Tern walks the marked route to recover something the evacuation depends on. Bandits can fire from the street and the infected can reach the team on foot. Their diamonds disappear briefly while they work inside.','Keep the building and street clear. At least one of the four must get back to the pickup. Hold a shelter through the last wave.'],
 hold:['Shelter defence','hold','Hold the marked posts','A breach costs people. Watch the count at each post and the number of posts the order requires. A second walker can turn a quiet door into a breach.','Pan back to the smallest headcount between waves.'],
 lift:['Helicopter rescue','lift','Cover the pickup','The helicopter needs people waiting below it. A clear landing is only half the job. Keep the pickup post occupied until the required number have boarded.','Check the evacuation count before switching posts.'],
 convoy:['Convoy escort','convoy','Cover the evacuation van','A van has to reach the post, collect passengers and leave. Stay ahead of the driver, especially at corners where the buildings cut off the view.','Leave the road clear for the return trip.'],
 foot:['Relief on foot','foot','Get the patrol inside','The relief party moves on foot. Their route can cross an entire wave. Anyone who reaches the shelter joins the people inside.','Keep blue diamonds clear of the blast.'],
 airborne:['Airborne relief','airborne','Protect the landing','Relief can arrive by air or parachute. Once on the ground the team is exposed until it reaches the post.','Watch the route from the landing area to the door.'],
 lifeline:['Lifeline','lifeline','Bring help in, then lift patients out','The two legs share a post. The inbound team must reach the shelter and leave enough people there for the later helicopter lift.','Check both numbers. Finishing the first leg does not finish the call.'],
 split:['Split rescue','split','Cover two different posts','A van handles the first evacuation. A helicopter follows at a different post. Check which call sign is on the radio before shifting the sight.','Keep the second pickup point occupied.'],
 road:['Moving convoy','convoy','Stay with Bus Six','The vehicle is the moving objective. Olli can only report what he sees through the windscreen. Watch the road beyond the next junction.','Let the orbit follow the vehicle. Clear the next bend.'],
 ship:['Ship defence','hold','Keep the boarding route open','The quay and Aava’s deckhouse are separate positions. The ramp is a funnel for anything trying to board.','Keep the ramp and the shore party in the same view.'],
 galleries:['Close the galleries','nest','Silence the source','Three openings keep sending out infected while the tower is under attack. Follow the marked ground back to each opening.','Destroy all three and keep the tower occupied.'],
 sweep:['Swarm sweep','sweep','Thin the moving pack','The counter is your task. Groups split at corners and can move a street away before you finish the nearest one.','Search beyond the last mark for stragglers.'],
 nest:['Nest hunt','nest','Find the vents','Watch for a faint pulse in night vision. The amber circle covers a search area. Its centre can be several buildings away from the vent.','Hold the sight on a pulse to mark it. In Flight 03 only a confirmed mark can be destroyed. Use the 40 or 120 mm.'],
 cut:['Cut the crossing','cut','Drop the marked spans','The order includes a target count as well as the bridges. Infected already across the water still count. A broken crossing changes their approach.','Check for a second span. Thin the pack as well.'],
 point:['Close the vent','nest','One opening','The vent is below street level. NV picks up a faint pulse. Follow emerging infected if you have no NV.','A direct hit from the 120 mm seals the opening. Clearing the street is optional.'],
 flush:['Break up the pack','sweep','Break up a gathering','Find the leading group and work back towards the rest. The required count appears beside the call.','Let the column bunch up on a corner.'],
 heavy:['Big Boy hunt','heavy','Find the heavy contacts','The only required targets are the giants. Lesser infected often surround one and draw attention away from another.','Look for the largest silhouette first.'],
 cordon:['Street clearance','cordon','Search separate blocks','Several packs are moving independently. Thin each one by two thirds before moving on. One large total does not clear a missed group.','Check each amber report for an unfinished group.'],
 spear:['Break the column','spear','Stop the heavy spearhead','A giant leads a column. This order includes a total count as well as the heavy targets. Keep the smaller groups in view.','Use the reload window to thin the column.'],
 trace:['Trace the source','trace','Seal the last openings','The final search area contains more than one nest. Close the openings and check how many infected are still required.','Hold the sight on an NV pulse. Follow emerging groups and check the count.'],
 search:['Search & destroy','cordon','Work across several sectors','The crew plots the next search automatically. You keep credit for cleared sectors if you break off. Completing the entire route counts as one mission win.','N cancels the next leg while in transit.']
}
const city={
 watch:[31,'The port channel','Emergency network','Before the phones went out, the harbour could fit a working day on one sheet of paper. Now the radio desk takes a new sheet every hour. Names go down the left. A tick on the right means someone has actually heard them answer.','A violet star marks the next story flight. You decide when to take it.'],
 time:[20,'Two clocks','Flight calendar','The city changes while you patrol. Daylight fades and the seasons turn. A flight to a destination speeds the clock. The passenger list opens in June, moves to the theatre in October and closes over three days on the ice in February. Going back to the city restores the patrol clock.','The forecast in aircraft view describes the weather ahead.'],
 canopy:[8,'Below the canopy','Cover','A roof and a tree crown can look the same from the orbit. Thermal helps you follow a contact beneath branches. A solid roof still blocks the camera. Some infected hide inside until the street is quiet again.','A burned or fallen crown no longer conceals movement.'],
 ice:[10,'Winter crossings','Frozen routes','The shore stops being a boundary when the water freezes. Groups can come straight over the ice. A heavy impact opens a hole and later groups look for another way around. In the shallow canal, watch for the pause as they climb out.','40 mm and 120 mm rounds can open the ice.'],
 fire:[13,'Tank farm','Industrial hazard','The first report is a high flame without a shower of fragments. A second tank can go before the column of smoke has risen. People in the yard are in danger even if the workshop beside them stays up.','Check the next tank and the friendly positions before firing.'],
 relief:[17,'The blue diamonds','Road patrols','Sometimes a van, a column of trucks or a small party on foot comes through without calling for an aircraft. Blue diamonds are friendly. Coral triangles mark attackers. A carrier can still be stopped after taking the supplies.','Help clear the road without hitting friendlies. Earn up to 15 CR. Ground teams can isolate up to 10 infected, shown separately from your kills in the City report.'],
 calls:[1,'Local calls','Dispatch','People still ask for help between the flights on Sini’s list. A crew call adds to the evacuation record. Local calls, quick strikes and longer searches also pay for upgrades.','Story Flight 02 unlocks night vision. Flight 05 adds thermal.'],
 ruins:[30,'What remains','City damage','A collapsed roof stays down when you return. The people with the radio can move to another building or a field position. Read the current dispatch before using an old landmark to line up a shot.','Use Repair city damage in the pause menu to restore the map.']
}
const stations=[
 ['25 mm rotary','Short bursts','The rotary puts several rounds across the same strip of road in a moment. A close hit can drop a walker. Miss by a little and the follow-up matters. Keep an eye on heat when the magazine is full.','Fire short bursts to cool the gun. HE Rounds upgrade the whole belt automatically.'],
 ['40 mm cannon','Moving targets','The medium gun works well on a small pack changing direction. There is still a delay between the report inside the aircraft and the impact on the ground.','HE Rounds give every shot more power. Each magazine uses the fitted upgrade automatically.'],
 ['120 mm howitzer','Heavy contacts','A standard round can stop Big Boy on a direct hit and break a crowd spread across the road. It can also demolish a friendly shelter. The loader calls when the next round is ready.','HE and VHE increase standard power permanently. Press 3 again to cycle unlocked specialty rounds.']
]
const titles=['Story','People','City','Areas','Missions','Enemies','Aircraft & guns','Medals']
const pretty=n=>String(n).padStart(2,'0')
function catalog(game){
 const {main,people:cast,variants,opening}=G.manifest,book=game.campaign.book
 const entries=new Map(),home=game.patrol.home,sites=game.sites
 const area=(i,frozen=false)=>[frozen?'winter':'area',i],person=id=>id==='tern'?['tern',0]:['faces',['sini','mira','olli','eeva','air','base'].indexOf(id)]
 function row(id,section,title,tag,image,copy,hint,stats=[],extra={}){
  entries.set(id,{id,section,title,tag,image,copy,hint,stats,...extra})
 }
 const watch=game.watch
 const next=watch?.stage===12?'Aava has sailed. Shore watch is still listening.':'Find the violet star on the map.'
 row('opening',0,'The first call','New Hope',area(31),opening.join(' '),next,[
  ['Story flights',book.completed()+' / '+main.length],['Optional calls',book.totals().optional+' / '+G.manifest.side.length],
  ['Accounted for',book.totals().saved],['Lost',book.totals().lost]])
 for(const d of book.all){
  const line=book.data.log[d.id]
  if(!line)continue
  const p=sites[d.site],tag=(d.leadNo?'The Passenger · Lead ':d.side?'Crew call ':'Flight ')+d.number+'   /   '+p.location
  row('story-'+d.id,0,d.title,tag,d.id==='F02'?['autumn',d.site]:area(d.site,G.campaign.routeTime(d).frozen),d.side||d.leadNo?d.after:d.brief+' '+d.after,d.exit||d.line,[
   ['Call sign',cast[d.lead][0]],['Time',d.time||'Local'],
   ...(line.cleared?[['Objective',d.kind==='search'?line.nests+' nests sealed':'Field clear'],['Rounds fired',line.shots]]:
    [['Accounted for',line.saved],['Lost',line.lost],['Evacuated',line.evac]]),['Infected stopped',line.kills]],{quote:true,links:['person-'+d.lead,'area-'+d.site],clip:d.id+(d.exit?'D':'A')})
 }
 if(book.data.log.F06){
  const n=book.findings,lead=book.lead,end=!!book.data.log.M12
  const trail=G.manifest.investigation.slice(0,n)
  const text=end?'The freighter Oriole brought Dr Elias Venn ashore. He died in a chapel. He was already infected when he escaped a laboratory. Passengers who travelled with him became the first cases at two airports. Aboard Aava, the radio officer matched his trial number to a weapons file. The outbreak began with a biological weapon. The laboratory’s location is still unknown.':
   n?trail.at(-1).after:'A watchman says someone came ashore sick from a freighter. The night register could tell us who he was. The calls are voluntary. Aava will sail with or without the file.'
  row('story-passenger',0,'The Passenger',end?'Case file · Aava outbound':'Harbour investigation · '+n+' / 6',area(lead?.site??31,true),text,
   end?'“Please make another copy.” The only line Venn wrote on the cover.':
    lead?'Next lead · '+lead.title+' at '+sites[lead.site].location+'. Select the cyan file on the map.':'The papers are aboard. Eeva is waiting for a match.',
   [['Leads followed',n+' / 6'],['File',end?'Confirmed':n===6?'With Eeva':'Open']],{clip:end?'FILEPROOF':n?trail.at(-1).id+'D':'FILESTART',links:trail.map(t=>'story-'+t.id)})
 }
 if(watch?.stage){
  const n=watch.heard.size,p=watch.lead()
  row('shore-watch',2,'Shore watch','Optional radio checks',area(p?.index??54),
   'A voice on a working radio can warn the next street. The crew keeps a log of every station that answers. Once Aava sails, each station slows new local infections. A full network cuts them by a quarter.',
   p?'Open Local calls on the map, select All and choose a radio check from the list. Circle for '+G.watch.hold+' seconds. No deadline.':'All stations have answered. Keep an ear on the southern channel.',
   [['Stations logged',n+' / '+watch.posts.length],['Local infections',watch.stage===12?'−'+Number((n*100/64).toFixed(1))+'%':'After departure']],
   {links:['shore-list',...watch.posts.filter(q=>watch.heard.has(q.index)).slice(-2).map(q=>q.id)]})
  for(const q of watch.posts)if(watch.heard.has(q.index)){
   row(q.id,2,q.title,q.site.location+'   /   Shore watch',area(q.index),q.copy,q.reply,[],
    {quote:true,links:['area-'+q.index,'shore-watch'],at:q.index})
  }
  if(watch.stage===12)row('shore-list',0,'The second list','Chapter I   /   Aava outbound',area(24,true),
   'There were two lists on the back of Eeva’s clipboard. The first went aboard. The second stayed on shore, pinned beside the radio. In block letters under the last name someone has written the time of the next watch.',
   'Keep patrolling. Earlier radio checks stay open, and five more stations are listening.',[['On the air',n+' / '+watch.posts.length]],{links:['shore-watch','person-eeva']})
  if(n===watch.posts.length)row('shore-south',0,'South of the chart','Shore watch   /   03:17',area(54,true),
   'The operator at Maanpää brought the tape over in a mitten. The voice was nearly lost under the carrier tone. Sini heard it on the third pass, then made him go back to the beginning.',
   'Bravo Two, we can hear you. Is there room on that list for another town?',[],{quote:true,links:['shore-watch','person-sini']})
 }
 const choice=variants[book.data.power]
 if(choice)row('generator',0,choice.title,'Karin kampus   /   One generator',person(choice.who),choice.text,
   choice.line,[['Assigned to',cast[choice.who][0]],['Effect','Automatic on story flights']],{quote:true,clip:'P_'+book.data.power})
 for(const [id,[name,role,copy,call,hint]] of Object.entries(people)){
  const past=book.all.filter(d=>d.lead===id&&book.data.log[d.id])
  row('person-'+id,1,name,role,person(id),copy,hint,[['Radio',call],['Calls logged',past.length||'On watch']],
    past.length?{links:['story-'+past.at(-1).id],clip:past.at(-1).id+'A'}:{})
 }
 for(const [id,[site,name,tag,copy,hint]] of Object.entries(city))
  row('city-'+id,2,name,tag,area(site,id==='ice'),copy,hint,[],{links:['area-'+site]})
 for(const [i,s] of sites.entries()){
  const n=s.goals.length
  const dist=Math.hypot(s.x-home.x,s.y-home.y)
  const calls=book.all.filter(d=>d.site===i&&book.data.log[d.id]).map(d=>'story-'+d.id)
  const black=G.black?.all.find(v=>v.index===i)
  const offer=black?' Open M, then Black for '+black.name+' ('+black.profile.strength+' infected).'+(black.kit?' First win earns the '+G.hangar.charges[black.kit].name+' sonic charge or spare parts.':''):''
  row('area-'+i,3,s.location,'Sector '+pretty(i+1),area(i,[24,35,36].includes(i)),areas[i],'M opens the world map. Choose a call or fly to the area.'+offer,[
   ['Defence posts',n],['Standard defence',['','Easy','Medium','Hard'][n]],['From last orbit',dist<1000?Math.round(dist)+' m':(dist/1000).toFixed(1)+' km'],['Calls logged',calls.length]],
    {links:calls,pos:s})
 }
 for(const [id,[name,sign,aim,copy,hint]] of Object.entries(missions))
  row('job-'+id,4,name,aim,['mark',sign],copy,hint)
 for(const [i,[form,move,hint,copy]] of contacts.entries()){
  const [pace,hp,,name,cost]=G.infected.kinds[i]
  row('enemy-'+i,5,name,'Infected   /   '+pretty(i+1),['enemy',i],copy,hint,[
   ['Recognition',form],['Movement',move],['Base speed',pace.toFixed(2)+' m/s'],['Health',hp+' HP'],
   ['At the door',i===0?'Two together':'One alone'],['Breach loss',!Number.isFinite(cost)?'Entire shelter':cost+(cost===1?' person':' people')]])
 }
 row('enemy-10',5,'Looter','Hostile   /   On foot',['enemy',10],
  'A looter can work the side of a column while the others hold its attention. One will run up to the nearest occupied vehicle and stop to take supplies. Watch for the yellow bag as the carrier runs away.',
  'Wait for space between the carrier and the friendly diamonds. Recover the bag before it disappears.',[
   ['Marker','Coral triangle'],['Type','Human'],['Health','15 HP'],['Theft','5.5 seconds'],['Carrier','Yellow pack'],['Recovery','12 seconds']])
 row('enemy-11',5,'Bandits','Hostile   /   Mounted',['enemy',11],
  'Bandits guard stolen supplies and ambush convoys. On missions, a nearby impact sends them running for cover. Watch for muzzle flashes as they stop to fire. On patrol, the crew can still rob a convoy after you disable their pickup.',
  'Watch the shoulder for dismounts. Let the truck clear friendly traffic before engaging.',[
   ['Marker','Coral triangle'],['Type','Human'],['Vehicles','1–2 pickups'],['Dismounts','2 bandits'],['Pickup','82 HP'],['Bandit','20 HP']])
 const gear=G.hangar.fit(game.hangar.bank.data)
 row('airframe',6,'OH-CAD','AC-130C   /   Bravo Two',['airframe',0],
  'The pilot flies a left-hand orbit so the port guns can keep the ground in sight. The gunner controls the sight. The orbit keeps turning even when the sight reaches a stop.',
  'Press C to change view. In aircraft view, click the city to set a destination.',[
  ['Minimum',gear.min+' m'],['Maximum',gear.max+' m'],['Traverse','W A S D'],['Optics','V'],['Map','M'],['View','C']])
 for(const [i,[name,tag,copy,hint]] of stations.entries()){
  const g=gear.guns[i]
  row('gun-'+i,6,name,tag,['airframe',i+1],copy,hint,[
   ['Station',i+1],['Magazine',g.capacity+(g.capacity===1?' round':' rounds')],['Reload',g.reload.toFixed(1)+' s'],
   [i===2?'Breech reset':'Cyclic rate',i===2?g.interval.toFixed(2)+' s':Math.round(60/g.interval)+' rpm'],
   ['Blast radius',g.radius.toFixed(1)+' m'],['Ammunition',g.round==='wave'?'Concussion':g.round==='ember'?'Thermal':g.designation]],{links:['airframe']})
 }
 const honours=game.recorder.medals.read(game.hangar.testing)
 for(const m of G.merit.honours){
  const award=honours[m.id]
  row('medal-'+m.id,7,m.name,award?'Awarded ×'+award.times:'Not yet earned',['medal',m],m.detail,
   'Finish the mission without a friendly fire death to qualify. Nightfall citations are fictional.',award?[['First issue',new Date(award.at).toLocaleDateString('en-GB')],['Awards',award.times]]:[],{pending:!award})
 }
 return entries
}
G.notes={catalog,titles,areas,missions,city,contacts}
})(window.Nightfall ||= {})
