// The Manifest. Fiction written for Nightfall, set in the playable city.
// Sector numbers index the existing atlas. Names and populations are fictional.
// A message has a stable recording ID independent of its position in the script.
;(function(G){
'use strict'
const people={
 sini:['Sini','City library','Sini Laine, librarian. She writes the names on return slips and reads every one back.'],
 mira:['Mira','Ward four','Mira Salmi, night nurse. She can tell which generator is running by the sound it makes over the phone.'],
 olli:['Olli','Bus six','Olli Laine, Sini’s father. A retired driver who still carries a working depot key.'],
 eeva:['Eeva','M/V Aava','Eeva Ranta, master of the Aava. She signed for a load of paper. Now she needs a passenger list.'],
 air:['Bravo Two','Air','A relief crew flying successive watches over Rauma. The gunner has the only clear view of several streets at once.'],
 base:['Overwatch','Ground','The joint evacuation desk, operating on the port’s backup radio net.']
}
const opening=[
 'The last bus out of Rauma came back with its windscreen gone. Our only way out now is aboard Aava, bound for Sanctuary in Åland.',
 'Nuclear blasts high in the atmosphere were meant to contain the outbreak. The electromagnetic pulses knocked out computers and digital networks. The port’s backup radio still works, but the only records we can check are on paper.',
 'Sanctuary requires a name and a medical clearance for every passenger. Sini at the library collects names by radio. Mira at the hospital checks each person for infection. Together they’re writing Aava’s passenger list by hand.',
 'You’re the gunner on Bravo Two. Keep the shelters safe and cover the journey to the ship.'
]
// Date, local time, weather and dispatch are set per watch. A sortie can
// replay without rolling into another season or changing the operation.
const main=[
 {site:17,minAlive:11,title:'Read it back',kind:'hold',day:19,time:'11:42',sky:'Clear',
  lead:'sini',brief:'Nuclear blasts high above the outbreak knocked out computers and digital networks. Only paper records remain. Protect the library while Sini takes names by radio for Aava, the ship bound for Sanctuary in Åland.',
  task:'Keep at least 11 people alive through two waves. Walkers need a pair to get in.',
  line:'Library calling. I’ve got sixteen here. Is anybody writing this down?',
  reply:'Library, Bravo Two. Sixteen. Go ahead with the names.',
  beat:'My dad drives the number six. If you see his bus, tell him to call me.',
  after:'Sini set up the evacuation office in the library. With the computers down, she has to write down every name the shelters call in. Before anyone can board Aava, Mira and the hospital staff must check them for infection.',
  exit:'Hospital, you’re next. Take your time. I’ve got plenty of paper.'},
 {site:23,minAlive:11,title:'Four minutes of heat',kind:'lift',day:19,time:'13:10',sky:'Clear',need:2,
  lead:'mira',brief:'Ward Four has lost its heating. Cover the helicopter pickup for patients too sick to travel by road. Mira found an ambulance call from the quay in the old dispatch log. The date fits the Patient Zero story, but the patient’s name is missing.',
  task:'Fly at least two patients out in wave 2. Keep at least 11 people in the ward through wave 3.',
  line:'The beds won’t fit through the fire doors. We’re carrying them out in blankets.',
  reply:'Mira, we have your roof. Tell me when the last blanket is clear.',
  beat:'One just ran the length of the car park. Watch the ones that break away.',
  after:'The helicopter took the sickest patients to the receiving station. There are too many people left to evacuate by air. Sini’s father, Olli, has the key to bus six. A mechanic found him in Uotila.',
  exit:'That last patient gave me his house keys. Just so I’d have to come and find him.'},
 {site:37,title:'The spare key',kind:'foot',day:19,time:'14:55',sky:'Overcast',need:2,
  lead:'olli',brief:'The helicopter can only take a few people at a time. Sini’s father Olli can drive the rest to the port. Protect the patrol bringing him a battery for bus six.',
  task:'Get two patrol members to the hall on foot. Keep the hall occupied.',
  line:'This is bus six. Sini, I tried your phone. I know, I know. Old habits.',
  reply:'Olli, the library can hear you. Wait for the patrol to come to you.',
  beat:'Look at them bunch up in the tyre tracks. They all want the same gap.',
  after:'The patrol brought Olli a replacement battery. Bus six is running again. Its first stop is the loading entrance at Prisma, where the survivors are waiting out of sight of the main road.',
  exit:'Sini, have you eaten? That’s all I wanted to ask.'},
 {site:14,title:'The warm room',kind:'airborne',day:19,time:'17:06',sky:'Low cloud',post:true,need:2,
  lead:'mira',brief:'The school kitchen still has heat. Mira is opening a forward post in the campus hall. The relief team has blankets and the last portable generator. Watch the roofs.',
  task:'Bring two relief crew inside and hold the forward post. Roof jumpers pause before crossing.',
  line:'We’ve got one dry room. If the kitchen stays warm, we can take the next two buses.',
  reply:'Relief is inbound. Keep the landing area clear. We’ll take the roofs.',
  beat:'They’re jumping between buildings. You’ve got a moment when they land.',
  after:'The relief team reached Karin campus and opened a shelter. There’s only enough power for one more service. You can give Mira a working treatment room or give Olli traffic cameras to find safer routes for the buses.',
  exit:'The cook remembered how I take my tea. I left this school twenty years ago.'},
 {site:1,title:'Extra service',kind:'road',day:19,time:'18:32',sky:'Snow',
  lead:'olli',brief:'Ward Four needs oxygen. Cover Olli’s supply van through Old Rauma. At each stop he’ll check whether any of the twelve missing passengers rode his bus.',
  task:'Keep the white van moving to the marked exit. Protect its escort. The van must arrive with crew alive.',
  line:'I know this run in my sleep. Tonight I’d rather you looked around the corners for me.',
  reply:'We’re with you, Six. You set the pace. We’ll watch the side streets.',
  beat:'Low ones under the parked cars. I can’t see them from this seat.',
  after:'The oxygen reached Ward Four. None of the twelve missing passengers had taken Olli’s bus. On the way through town, Olli noticed something strange. Every time he heard a countdown on the radio, the infected turned west together.',
  exit:'That woman on the radio. Didn’t she say exactly the same thing ten minutes ago?'},
 {site:10,title:'Both banks',kind:'lifeline',day:19,time:'21:50',sky:'Clear',need:1,
  lead:'sini',brief:'A woman across the canal recognises the countdown that draws the infected. Protect both banks while a relief team reaches her and the helicopter takes her out.',
  task:'Bring relief in, then fly a patient out. Hold at least one bank. Broken ice redirects later groups.',
  line:'One bank keeps answering for the other. Can we get someone across to check?',
  reply:'We’ll cover the relief party. Keep the pickup frequency open.',
  beat:'Something just cleared the last few metres in one leap. It was down on the ice.',
  after:'The patient you helped evacuate used to work at the rail yard. She recognised the countdown from an old evacuation drill. Her husband kept the written instructions at their campsite. Those papers could tell us where the recording is sending people.',
  exit:'She knew the next sentence before the voice said it.'},
 {site:30,title:'The wrong platform',kind:'foot',day:20,time:'07:40',sky:'Fog',hold:2,need:2,
  lead:'base',brief:'A patrol at the sidings has found an old port alert receiver. If the technicians get inside, they can trace the repeating call. Watch for infected that burst when hit.',
  task:'Escort two technicians to the receiver. Cover both rail buildings through the last wave.',
  line:'Rail team here. The message says to assemble at a berth that closed years ago.',
  reply:'Copy. Keep that receiver on. We need the source.',
  beat:'That one went up and took the rest with it. Keep those things clear of the team.',
  after:'The rail crew heard the full message. It tells survivors to go to the grain berth, and the loudspeakers are drawing infected to the same place. We need to warn Aava and find out whether the twelve missing passengers went there.',
  exit:'Two days of people going to the wrong end of the harbour. Get me the pilot station.'},
 {site:36,title:'The pilot and the ice',kind:'lift',day:20,time:'09:16',sky:'Heavy snow',need:2,
  lead:'eeva',brief:'Aava is outside the breakwater. Her pilot and a radio operator are stuck at Pursikasino. The single causeway is their only land approach. The pilot has the second bearing.',
  task:'Cover the causeway. Fly two out by Black Hawk so Aava can enter port.',
  line:'Aava calling. You can have my vehicle deck. First I need my pilot back.',
  reply:'Aava, we’ve got the road. Helicopter is coming to the island.',
  beat:'There’s a heavy one on the causeway. It’s still moving.',
  after:'The helicopter brought Aava’s pilot and the radio operator to safety. The pilot spotted infected crowding the grain berth and found another place to dock farther east. Tern can now go after the radio that sent the false boarding report.',
  exit:'All right, I have the pilot. Tell your librarian I’m going to need her list.'},
 {site:19,title:'Lights in the stairwell',kind:'split',day:20,time:'12:44',sky:'Clear',need:2,
  lead:'sini',brief:'Three stairwells are still flashing torches along Syväraumankatu. The first pickup goes by road, the second by air. Some of the infected are still wearing heavy rescue gear.',
  task:'Get two out by van, then two by helicopter at a different block. Keep a shelter open.',
  line:'The ones flashing a torch twice are ours. Three buildings. I counted twice.',
  reply:'Three confirmed. We’ll cover the van first. Keep your lights on.',
  beat:'The ones in the heavy gear keep getting up. I can still see them.',
  after:'The bus and helicopter reached the apartment blocks. Sini found two sisters on separate shelter lists and arranged for them to travel together. The evacuation route still passes loudspeakers that attract the infected. A factory crew knows how to silence them.',
  exit:'I put them next to each other on the list. Olli says he’ll do the same on the bus.'},
 {site:52,title:'Gate watch',kind:'airborne',day:20,time:'16:19',sky:'Overcast',post:true,hold:2,need:3,
  lead:'olli',brief:'The port workshops have become the last forward post. Three crews are opening the gates in sequence. Something larger than the bus shelter has come out of the freight yard.',
  task:'Get three relief crew in. Keep two posts occupied. A giant can bring down a whole shelter.',
  line:'They’ve got the gate half open. I can get a bus through if nobody breathes.',
  reply:'Six, hold short. There’s a large contact moving between the sheds.',
  beat:'That’s not a crowd. That’s one of them. Please tell me you see it.',
  after:'You held the workshops long enough for the crews to open the port gates. Olli dropped his passengers at the quay and went back for one last trip. The loudspeakers are still drawing infected towards the people waiting to board.',
  exit:'You can see the ship from here. First time it’s gone quiet on this bus.'},
 {site:51,title:'All hands',kind:'ship',day:20,time:'17:24',sky:'Clear',hold:2,
  lead:'eeva',brief:'Aava is alongside. At the ramp, the crew check each name and Mira’s medical clearance against Sini’s paper list. Defend the quay and the white deckhouse until the last passengers board.',
  task:'Hold the deckhouse and the quay until boarding ends. Watch the ramp and the ice.',
  line:'You asked how many I can take. I’ve just put the whole crew in my cabin. Send the rest.',
  reply:'Aava, we see the white deckhouse. We’ll keep them off your ramp.',
  beat:'I can hear them under the bridge windows. We still have people on the quay.',
  after:'Captain Eeva found Sini alone at the foot of the ramp, holding the box of library slips. Eeva checked the passenger list twice. Sini had written down everyone’s name except her own.',
  exit:'Someone’s at the bottom of the ramp with a box of library slips. Do I count her?'},
 {site:13,title:'One more name',kind:'nest',day:20,time:'19:08',sky:'Low cloud',
  lead:'sini',brief:'Eeva is holding the ramp open for Sini. Mira has cleared her, but Sanctuary needs her name on the manifest. Bravo Two has been copying the list since the first library call. We can read back the missing name. Meanwhile, three nests have trapped the mooring crew in the silo tower. Aava can’t sail until we get them out.',
  task:'Break the three marked nests and defend the tower. Each open gallery sends another group.',
  line:'Bravo Two, you can stop writing. I’ve read you every name on the list.',
  reply:'Negative, library. I’ve got one more. Laine, Sini. Will you read that back?',
  beat:'Laine, Sini. Here.',
  after:'Eeva wrote the last name on the manifest. Laine, Sini. At the top of the ramp, Olli finally handed his daughter her ticket. The crew you rescued cast off the lines. Aava is underway for Sanctuary in Åland.',
  exit:'Aava clear of the breakwater. I have your list, Bravo Two. You can go home now.'}
]
// Optional calls change the manifest but never gate a required flight.
const side=[
 [1,4,'The bell rope','hold','sini','A bell ringer has locked a group in the church porch. He is holding the rope still with both hands.','There’s a man up in the tower doing his very best not to ring a bell.','The bell ringer kept the church bells silent so the noise wouldn’t draw more infected to the porch. Once you cleared the entrance, he led the survivors out and gave Sini their names.'],
 [1,11,'Cold store','foot','mira','A pharmacy patrol is sheltering in the loading bay. They still have the insulin in an insulated box.','I need that blue box to stay with the team all the way inside.','The patrol brought the insulin out of the pharmacy in a cold box. It will stay cold for the crossing, so Mira can send patients on the next bus to Aava.'],
 [2,3,'High water','airborne','base','The tower crew can put the water pumps back on manual. A relief team is ready to drop.','If that tank freezes, we lose the kitchens. Cover the relief crew.','The relief team helped the tower crew restart the pumps by hand. Both shelter kitchens have running water again.'],
 [2,7,'Lost property','lift','olli','The arena is full of people in borrowed coats. The stretcher team has reached the dressing rooms.','I’ve got a whole team in the wrong jackets. Look after the ones who can’t walk.','The stretcher team brought the injured out of the dressing rooms. Many had left home without winter clothes. The arena staff sent spare gloves to the quay, where families are waiting in the cold.'],
 [3,29,'The long way round','hold','olli','The east road is shut. A second bus is waiting for the school caretaker to open the yard gate.','We’re going in through the school yard. Never thought I’d be allowed to do that.','The caretaker opened the school gate. The second bus can now get through the yard and pick up passengers despite the road closure.'],
 [4,34,'The night shift','convoy','mira','A food shop has become an overnight ward. Cover the van while the staff bring out the most fragile patients.','They’ve been running that ward by the lights in the freezer cabinets.','The van got the most vulnerable patients out of the shop. The staff packed food for the crossing while they waited for the driver.'],
 [4,9,'First aid','lifeline','mira','Trainee teachers at the Rauma campus are looking after the wounded in the staff room. Bring the first aid volunteers in before the helicopter takes the patients out.','They’ve turned the staff room into a dressing station. Get those volunteers in here.','The first aid volunteers reached the campus and the helicopter took patients out. A trainee teacher has volunteered to look after the children aboard Aava.'],
 [5,8,'Borrowed wheels','convoy','olli','Two shelters share a working van. The driver has never been out in this much snow.','He’s got his licence. Yesterday, as it happens. Be patient with him.','The van made it through the snow. It’s the only working vehicle shared by the two shelters. The driver can now take a group from each shelter to the harbour on alternating trips.'],
 [6,21,'The chart drawer','foot','eeva','The navigation team is looking for a paper chart in the maritime museum. Cover the walk back.','We’re going to do this the old way. Paper, pencil, and a steady hand.','The team recovered a paper chart from the museum. Aava’s crew can now plot a route through the ice to a safe anchorage beyond the pilot lights.'],
 [7,0,'Quiet moorings','lift','eeva','A harbour radio crew is pinned in the restaurant at the marina. Their spare batteries are still charged.','They can see the navigation lights from the windows. Bring them out.','The marina crew got a second radio working on Aava’s bridge. Captain Eeva can stay in touch with the tug while she listens for warnings from Bravo Two.'],
 [7,56,'The flag','hold','sini','The last rink staff have made beds out of foam mats. They are waiting for a driver to spot their flag.','The flag’s a goalie shirt tied to a broom. You’ll know it when you see it.','The flag showed the driver where the rink staff had taken shelter overnight. Sini has added their names to the pickup list so the bus won’t pass them by.'],
 [8,5,'Spare bunks','split','eeva','The winter campers have turned two cabins into a clinic. Stagger the road and air pickups.','We can use those folding bunks. Get the people on them out first.','The clinic patients got out by road and air. Aava’s carpenter fitted the camp bunks to the ship’s mess deck, making room for another family.'],
 [8,40,'Door to door','foot','sini','A volunteer team has gone back for the neighbours missing from the roll call. Cover their return.','They know who lives behind every door. They’ve lived here their whole lives.','The volunteers found seven neighbours missing from the roll call. Sini now knows where to send the bus for each of them.'],
 [9,22,'Above the tracks','split','olli','One block is out of stair lights. Cover two pickups on opposite sides of the apartment court.','I’m leaving my lights on for the people coming down the stairs.','Both teams found the families in the dark stairwells. At the ramp, Sini now has a place to lay out the hospital records beside the passenger list and check each family before they board.'],
 [9,53,'The welding crew','airborne','eeva','A rescue team is dropping at the shipyard. The welders have a mobile ramp winch and nowhere to run.','If we can get that winch to the ship, I can put two vehicles on at a time.','The welders got the ramp winch running. The crew can now load two vehicles onto Aava at a time.'],
 [10,31,'Second shift','lifeline','base','The dock crew has stopped a runaway tug at the cost of a few injuries. Send relief in and lift the injured out.','Two crews at the port. Bring the fresh hands in first.','The injured dock workers were flown out. The remaining crew have the tug ready to pull Aava away from the quay.']
].map(([unlock,site,title,kind,lead,brief,line,after],i)=>({unlock,site,title,kind,lead,brief,line,after,side:true}))
const variants={
 ward:{title:'Power the ward',who:'mira',benefit:'Up to 2 lives saved per flight',text:'Mira saves the first two people who would die in a breach, across all shelters combined. Friendly fire and Big Boy attacks bypass the ward.',line:'Ward lights just came on. We can take the next two walking wounded.'},
 radio:{title:'Light the streets',who:'olli',benefit:'Advance radar warnings',text:'Olli’s traffic cameras flag groups of 3 or more. A dashed amber ring marks their likely approach on your radar and shrinks as they get closer.',line:'I’ve got pictures again. I’ll call the busy streets before you get there.'}
}
const catalog={}
const save=(key,who,text)=>{if(text)catalog[key]={who,text}}
for(const [i,d] of [...main,...side].entries()){
 d.index=d.side?i-main.length:i
 d.id=(d.side?'S':'M')+String(d.index+1).padStart(2,'0')
 d.unlock=d.side?d.unlock:i
 d.phase=d.unlock<4?0:d.unlock<8?1:2
 save(d.id+'A',d.lead,d.line);save(d.id+'B','air',d.reply)
 save(d.id+'C',d.lead,d.beat);save(d.id+'D',i===1?'mira':i===11?'eeva':d.lead,d.exit)
}
for(const [id,d] of Object.entries(variants))save('P_'+id,d.who,d.line)
// The return calls are also heard over the flight record. Stable numbers
// follow the existing radio bank. Append new cues after the table.
const replies=[
 'He’s climbed down. I can hear the thermos rattling in his bag.',
 'Blue box is cold. That buys us the whole crossing.',
 'I’ve got water at the tap again. Well done up there.',
 'The kit man’s brought enough gloves for two teams. Put those on the list.',
 'The caretaker lent me his keys. I’m meant to have them back by Monday.',
 'They’ve wrapped the sandwiches in till receipts. Clever.',
 'One of the trainee teachers is coming with us. She wants to know if this counts as a school trip.',
 'He wants to know if that counts as his driving test. I told him he passed.',
 'I’ve got a pencil line through the ice. Thank the museum for me.',
 'Second set is working. I can talk to the tug and listen for you.',
 'They brought the shirt. The whole team’s signed it.',
 'We’ve got their bunks lashed down in the mess. I can take another family.',
 'That’s seven question marks I get to rub out. Thank you.',
 'They’ve brought a folding table. My girl finally has a desk.',
 'Winch is turning. Bring them up two at a time.',
 'Tug standing by. We can get her away from the wall now.'
]
side.forEach((v,i)=>{v.exit=replies[i];save(v.id+'D',v.lead,v.exit)})
const extra={
 OPEN:['base','Bravo Two, the road is closed. We need the harbour. You’ve got the whole city on this frequency.'],
 FIRST:['air','Overwatch, Bravo Two. We’re on station. Who’s reading out those numbers?'],
 WARD:['mira','Send that one down to me. I’ve still got a light over this bed.'],
 EYES:['olli','Got them on the traffic cameras. I’ve put the next group on your scope.'],
 POST:['base','Blue lights are ours. The barricades will buy us a little time.'],
 BRACE:['base','The brace held. We won’t get another one on that door.'],
 SIX:['sini','Dad? It’s me. You left your sandwiches on the bus.'],
 ANSWER:['olli','Top of the dashboard, love. I know exactly where they are.'],
 STALL:['olli','I’m down to walking pace here. I need a gap.'],
 ROAD:['olli','There’s the turn. Keep them off us until we’re through.'],
 ESCORT:['olli','I’ve lost the other vehicle. Can you stay with me?'],
 BLEED:['mira','We’ve lost the second team. Get me another flight.'],
 MARK:['air','Two red lights on the quay. That’s the old terminal.'],
 TAPE:['base','Hear that? Same message. Same break in the middle. It’s been running on a loop.'],
 CLOCK:['sini','There. Listen. It’s coming out of the street speakers.'],
 WINCH:['eeva','Both lanes open. Get the next two vehicles up that ramp.'],
 QUAY:['eeva','I’ve got people on both sides of that ramp. Watch where you put those rounds.'],
 DOCK:['eeva','They’re on the deck. Keep them off the steps!'],
 ROPE:['eeva','We’re down to one line ashore. I can’t let it go until the tower is clear.'],
 NEST1:['air','One gallery down. Two still open.'],
 NEST2:['air','Second one’s gone. Find the last opening.'],
 NEST3:['base','That’s it. The speakers just went quiet. Get the last crew out.'],
 FINAL:['olli','Sini? Keep me a seat by the window.'],
 SEAT:['sini','I have, Dad. I’ve kept it all night.'],
 MISSING:['sini','There are gaps in the list. I’m keeping the slips, just in case.'],
 EXTRA:['sini','You answered every call we heard. I wrote that at the bottom.'],
 SILENCE:['air','Copy, Aava. We’ll stay with you to the pilot light. Bravo Two, out.'],
 FAIL1:['sini','Can you hear me? The line’s gone dead. Try them again.'],
 FAIL2:['base','Bravo Two, we’ve lost contact. Break off. Let’s try that approach again.'],
 FAIL3:['base','Hold the next departure. We still have people out there.'],
 FOG:['air','We’re going into cloud. Switch to thermal. Watch for movement along the edges.'],
 ICE:['base','They’ve found a way over the ice. Watch the gap between the bridges.'],
 NAME:['sini','I’ve put your call sign in the margin. I didn’t know what else to write.']
}
for(const [id,[who,text]] of Object.entries(extra))save(id,who,text)
const ids=Object.keys(catalog)
ids.forEach((key,i)=>{catalog[key].clip=1287+i})
// Keep the twelve recorded watch IDs stable. Flight numbers are positions
// on the new schedule, never a lookup key for a recording or a saved result.
people.tern=['Tern One','Reconnaissance','Antti Holm leads four Finnish veterans of the coastal jaegers. On the radio he counts his men every time they cross a door.']
const transmissions={
 F02A:[1818,'mira',"The theatre is our waiting room now. Fourteen people. I can hear the seats folding up behind me."],
 F02B:[1819,'air',"We’re overhead, Mira. We’ll take them in the square, well clear of your doors."],
 F02C:[1820,'mira',"They’re moving in pairs again. Don’t wait for the second one to get here."],
 F02D:[1821,'mira',"I found fourteen ticket stubs. Even today they tried to sit in the right seats."],
 F03A:[1822,'base',"Two nests in the service yard. We lose them as soon as the streetlights go out."],
 F03B:[1823,'air',"Switching to night vision. Gunner, look for a pulse in the snow."],
 F03C:[1824,'base',"One more. Keep the sight still for a second when you find that pulse."],
 F03D:[1825,'base',"The ambulance is through. Ward four, you can have your driver back."],
 F06A:[1826,'olli',"The bus is full. We’ve still got people at the loading doors. I’m coming back for them."],
 F06B:[1827,'air',"We’ve lost the road in cloud. Gunner, switch to thermal. Find the warm shapes moving in."],
 F06C:[1828,'olli',"See that line of trees? They’re coming out the other side, right by the doors."],
 F06D:[1829,'olli',"Got them. All this way for a bag of groceries. Now they’re feeding half the bus."],
 F08A:[1830,'sini',"There’s a team at the ice rink. The driver took the ones who could walk. The others need a lift."],
 F08B:[1831,'air',"We’ll bring the helicopter in. Tell them to stay inside until it lands."],
 F08C:[1832,'sini',"The coach is counting blue shirts. He’s forgotten the goalkeeper wears yellow."],
 F08D:[1833,'sini',"The goalkeeper just called. Still got his pads on. Asked if the other team made it out."],
 F09A:[1834,'sini',"Two trainee teachers have the ward register. If we can get it inside, I can check the names."],
 F09B:[1835,'air',"We see the team crossing on foot. Give them room at the door."],
 F09C:[1836,'sini',"There are two halls on that hill. I need somebody answering in each one."],
 F09D:[1837,'sini',"Same name on both lists. Same birthday. Dad’s driven that man to hospital twice today."],
 F11A:[1838,'olli',"They were scattered all over the field. Then that whistle sounded and they all turned together."],
 F11B:[1839,'air',"We have the field, Six. Hold the bus until we clear that pack."],
 F11C:[1840,'olli',"That sound again. Even the ones on the track turned towards the port."],
 F11D:[1841,'olli',"We’re rolling. If that whistle’s for us, somebody ought to tell me where to stop."],
 F13A:[1842,'mira',"The woman from the canal says the drill instructions are in a suitcase at the camp. So is her husband."],
 F13B:[1843,'air',"Van’s on its way. We’ll stay over the pickup until they get clear."],
 F13C:[1844,'mira',"She wants him to bring the carbon copy. She never could read his handwriting."],
 F13D:[1845,'mira',"We’ve got the case. He wrote the date right across the front. That drill was twelve years ago."],
 F14A:[1846,'base',"Our listeners need height. Get the aerial team into the water tower before the next transmission."],
 F14B:[1847,'air',"We see the tower. We’ll cover the team all the way inside."],
 F14C:[1848,'base',"Eleven minutes between calls. Same voice. Same cough in the background."],
 F14D:[1849,'base',"Strongest signal’s coming down the railway. There’s an old receiver in the yard."],
 F16A:[1850,'tern',"Bravo Two, Tern One. Four of us going in for the station ledger. We’ve got armed men at the far end."],
 F16B:[1851,'air',"Tern, we have your team in blue. Gunner, confirm the bandits before you fire."],
 F16C:[1852,'tern',"They stripped the passengers and locked their coats in here. There are names sewn into the collars."],
 F16D:[1853,'tern',"Ledger’s out. Twelve marked aboard. I’ve got twelve coats, and the ship’s still at sea."],
 F17A:[1854,'tern',"We’re taking the ledger to the coast. The same pickup’s been behind us since the station."],
 F17B:[1855,'air',"Two friendly vehicles on the road. We’ll cover the van and watch your rear."],
 F17C:[1856,'tern',"They know where the road narrows. Watch the side roads for that pickup."],
 F17D:[1857,'tern',"We’re clear. Coast station’s got the names. The pilot’s calling from the island."],
 F19A:[1858,'tern',"There’s a second radio in the coast station. Someone used it to sign those twelve aboard."],
 F19B:[1859,'air',"We’ll keep the road clear. Get the set and come back the way you went in."],
 F19C:[1860,'tern',"It’s still on. One of the passengers is calling on the other channel. Wait. I know that voice."],
 F19D:[1861,'tern',"It’s my old swimming teacher. She says they’ve moved everyone to the loading bay."],
 F20A:[1862,'olli',"I’ve sent the van to the loading bay. The bandits are back at the shops, looking for their radio."],
 F20B:[1863,'air',"Copy, Six. We’ll cover the pickup. Keep the last two inside until the van stops."],
 F20C:[1864,'olli',"Tern’s teacher got ten out on foot. They’re waiting for these last two at the school."],
 F20D:[1865,'olli',"That’s all twelve accounted for. The teacher made me count them in front of her."],
 F22A:[1866,'mira',"The factory electricians can shut down those speakers. Their tools are coming in by air."],
 F22B:[1867,'air',"We’ve got the loading court. Tell the electricians to wait for the last man."],
 F22C:[1868,'mira',"They can kill the street circuit. The port’s got its own supply somewhere."],
 F22D:[1869,'mira',"They gave me a little spool of copper. I’ve been holding this phone together with tape."],
 F23A:[1870,'tern',"The workshop’s got the port cabinet key. So far every man who’s gone to get it has turned back."],
 F23B:[1871,'air',"Tern One, take your team in. We’ll deal with the bandits outside."],
 F23C:[1872,'tern',"Row of hooks, all numbered. There’s one worn down to bright brass. That’s our key."],
 F23D:[1873,'tern',"Got it. Whoever put that little strip of tape round the handle was wearing gloves. Smart."],
 F24A:[1874,'mira',"The fitter who knows that cabinet is hurt. The first team needs to get inside before we can lift him."],
 F24B:[1875,'air',"Copy the sequence. Foot team first. We’ll cover the helicopter on the way out."],
 F24C:[1876,'mira',"Keep the ice in sight. The snow’s filled in every footprint out there."],
 F24D:[1877,'mira',"He’s awake. He drew me a wiring diagram on the back of his dressing."],
 F25A:[1878,'sini',"I’ve got three blocks and half the door numbers are missing. We’ll need the van and the helicopter."],
 F25B:[1879,'air',"We’ll cover the road pickup first. Keep the second party ready for the lift."],
 F25C:[1880,'sini',"One of them gave me a name and a bench in the park. I’m writing that down as an address."],
 F25D:[1881,'sini',"Dad knew the bench. Says the man’s been there for the first bus every morning for years."],
 F27A:[1882,'tern',"Tern One. We have the key and the diagram. We’re going for the shore switch. Cover our way back."],
 F27B:[1883,'air',"We’ve got you, Tern. We’ll keep the bandits away from the switch house."],
 F27C:[1884,'tern',"Shore circuit open. Listen to that. You can hear the sea again."],
 F27D:[1885,'tern',"The street speakers are dead. I can still hear one voice from the grain berth."],
 F28A:[1886,'olli',"One last run. Tern’s team are riding escort. Nobody’s getting left at this stop."],
 F28B:[1887,'air',"We’re overhead, Six. Bandits on the route and a lot of infected between you and the turn."],
 F28C:[1888,'olli',"The ticket machine’s still working. Would you believe it’s just asked me to put in tomorrow’s date?"],
 F28D:[1889,'olli',"That’s the last of them. I kept one blank ticket. There’s a librarian who never carries change."],
 BASICS:[1890,'air',"Gunner, start with the twenty-five. Short bursts. Let the barrels cool."],
 LEAD:[1891,'air',"Watch the time to impact. Put the sight ahead of them and let them walk into it."],
 PAIR:[1892,'sini',"One at the door we can handle. It’s when the second one gets here."],
 FORTY:[1893,'air',"Try the forty on that group. Give it a little more lead."],
 HEAVY:[1894,'air',"Save the big gun for a pack in open ground. Well away from our people."],
 SLEW:[1895,'air',"Move the sight over to the next street. The pilot will hold the turn."],
 LENS:[1896,'air',"Open the lens up a little. You’ll see both sides of the building."],
 NIGHT:[1897,'air',"Night vision’s fitted. Cycle the optics to night vision. Watch for a faint pulse."],
 FIX:[1898,'air',"There. A faint pulse. Hold the crosshair over it until the mark settles."],
 CLEAR:[1899,'base',"Both nests are quiet. Send the ambulance."],
 LIFT:[1900,'mira',"The pilot wants two on that first flight. I’ll have them at the door."],
 QUICK:[1901,'air',"See the runner? Lead it farther. You’ll need a second burst if it turns."],
 WARM:[1902,'air',"Try white hot or black hot. You’ll see movement through those trees."],
 PICK:[1903,'air',"We have a hostile pickup. Check the mark. Our vehicles are blue."],
 RAID:[1904,'base',"Tern is a Finnish reconnaissance team. Former coastal jaegers. You’re their air cover."],
 BAND:[1905,'base',"Those men have been taking food and fuel at gunpoint. They’re firing on our people now."],
 RIN1:[1906,'tern',"Moving now. Watch our flanks."],
 RIN2:[1907,'tern',"We’re moving. Keep them off the entrance."],
 RIN3:[1908,'tern',"Going in on foot. Keep an eye on the road behind us."],
 RDOOR1:[1909,'tern',"Inside. Give us a few seconds. Watch the door."],
 RDOOR2:[1910,'tern',"We’re in. Hold fire on the building."],
 RDOOR3:[1911,'tern',"Team’s under cover. Keep the way back open."],
 ROUT1:[1912,'tern',"Coming out now. Same route back. Watch your fire."],
 ROUT2:[1913,'tern',"Job done inside. We’re heading back to the pickup."],
 ROUT3:[1914,'tern',"We’re clear of the door. Cover us back to the start point."],
 RSAFE1:[1915,'tern',"We’re at the pickup. Hold the street until it’s clear."],
 RSAFE2:[1916,'tern',"We made the pickup. You can shift your fire."],
 RDANGER:[1917,'tern',"Bravo Two, we’re taking fire! Get those shooters off us!"],
 RWOUND:[1918,'tern',"Man down! Keep them back. We’re still moving."],
 RFAIL:[1919,'base',"Tern can’t complete the run. Break off. We’ll send another team."],
 RRED:[1920,'base',"Check fire! Blue marks are Tern. They’re our people!"],
 RDONE:[1921,'air',"That’s the last of the bandits. Watch for infected coming in behind them."],
 RTEAM:[1922,'tern',"We used to do this in the dark with wet boots. I like having you up there."],
 NEWROAD:[1923,'air',"Keep the van in sight. The escort can look after itself for a few seconds."],
 BENGINE:[1924,'base',"Bandits coming in by road. Watch for the pickup."],
 THERETURN:[1925,'eeva',"Have the next one mind that step. I don’t want anybody hurt with one metre to go."],
 I01A:[1926,'base',"A freighter called the Oriole docked the night before the first call. Her watchman wants to talk."],
 I01B:[1927,'air',"We have the port office. Send the relief team. We’ll cover the pickup."],
 I01C:[1928,'base',"He remembers one passenger. High fever, brown leather case. No one came to meet him."],
 I01D:[1929,'eeva',"The Oriole sailed light. Her mate stayed behind. Try the maritime museum."],
 I02A:[1930,'eeva',"That’s the mate’s brother crossing the square. He knows which door to use."],
 I02B:[1931,'air',"We’ll keep the way in clear. Ask him about the passenger."],
 I02C:[1932,'eeva',"Doctor Elias Venn. He came aboard at the last port. The crew gave him a bunk in the mess."],
 I02D:[1933,'mira',"I remember that name. We sent a car for him. I’ll find the driver."],
 I03A:[1934,'mira',"Venn never made it to the ward. The driver’s in that ambulance. Bring him through."],
 I03B:[1935,'air',"Copy. We have the ambulance. Keep it moving."],
 I03C:[1936,'mira',"He says Venn made him stop by a chapel. Kept asking if the bells meant somebody had died."],
 I03D:[1937,'olli',"Only one chapel on that run. I know where he got out."],
 I04A:[1938,'sini',"There’s a coat on a chair by the vestry. The caretaker thinks there’s someone under it."],
 I04B:[1939,'air',"We’ve got the doors. Give him time."],
 I04C:[1940,'sini',"It’s Venn. He’s dead. I keep thinking how long he must have sat there on his own."],
 I04D:[1941,'olli',"The case is missing. There’s a luggage ticket in his pocket. I wrote that ticket."],
 I05A:[1942,'olli',"At the quay, before they took him away, he asked me to put his case on a ship. Any ship."],
 I05B:[1943,'air',"Two pickups. We’ll take them in order. Keep the clerk with the case."],
 I05C:[1944,'olli',"Found it. Someone cut the lining open. There’s an envelope in there, flat as a pancake."],
 I05D:[1945,'sini',"Two boarding passes. Two airports in one day. And a receipt for copies at the shipyard."],
 I06A:[1946,'base',"The print room’s on battery power. Get the team in before the shutters close."],
 I06B:[1947,'air',"We’ll cover the landing. Bring every sheet, even the blanks."],
 I06C:[1948,'sini',"He copied a trial report. The lab address is blacked out. There’s a second number on every page."],
 I06D:[1949,'eeva',"Send the copies to Aava. My radio officer can check those numbers against the alerts."],
 FILESTART:[1950,'base',"We may have a name for our first case. Check the harbour call when you have a clear minute."],
 FILEFOUND:[1951,'mira',"We thought he might be patient zero. That only meant he was the first one we knew about."],
 FILEPART:[1952,'eeva',"While you covered the quay, the shore team brought the rest of Venn’s papers aboard."],
 FILEFULL:[1953,'eeva',"We have the papers you brought us. My radio officer just got a match."],
 FILECATCH:[1954,'base',"A scientist named Elias Venn came ashore sick from the Oriole. We found him dead in a chapel. His papers are on Aava."],
 FILELAB:[1955,'sini',"Venn worked at a laboratory. He was already infected when he escaped. We still don’t know where it was."],
 FILEAIR:[1956,'mira',"The first cases at both airports were people who shared his flights. By the time he reached us, it was already out."],
 FILEPROOF:[1957,'eeva',"The trial number matches a weapons file. It was made in that lab. A biological weapon."],
 FILECOPY:[1958,'sini',"He wrote one line on the cover. Please make another copy."],
 FILEEND:[1959,'air',"Copy that, Sini. We have it here too."]
}
for(const [key,[clip,who,text]] of Object.entries(transmissions))catalog[key]={who,text,clip}
function dialogue(d){
 const text=suffix=>catalog[d.id+suffix].text
 return Object.assign(d,{line:text('A'),reply:text('B'),beat:text('C'),exit:text('D')})
}
const core=main.splice(0)
const schedule=[
 {core:1,rank:1,date:"2025-06-18",time:"11:42",sky:"Clear"},
 {id:"F02",site:6,minAlive:7,title:"The matinee",kind:"hold",lead:"mira",rank:1,date:"2025-10-01",time:"17:08",sky:"Clear",
  brief:"October. Sanctuary requires a name and medical clearance for everyone boarding Aava. The hospital is full. Protect the theatre while Mira checks fourteen patients and writes their names on ticket stubs.",
  task:"Keep at least 7 people alive through two waves. Lead the walkers with the 40 mm. Use the 120 mm on groups well clear of the doors.",
  after:"Mira wrote each passenger’s medical clearance on a ticket stub. Several people at the theatre told her the same story. A man came ashore with a fever the night before Rauma’s first outbreak. Around the harbour, people call him Patient Zero."},
 {id:"F03",site:47,title:"Under the snow",kind:"search",lead:"base",rank:1,day:18,time:"19:28",sky:"Clear",
  brief:"February. Aava has three days to get through the ice. An ambulance bound for Ward Four is trapped in a service yard. Clear the two nests so the patients can reach Mira for their checks.",
  task:"Clear the walkers in each circle. Switch to night vision [V] and hold the sight on each faint pulse. Destroy both marked nests with the 40 or 120 mm.",
  after:"The walkers were coming out of two vents under the snow. The crews call these places nests. In night vision, look for a faint pulse where the walkers emerge. Once you sealed both vents, the ambulance got through to Ward Four."},
 {core:2,rank:2,day:19,time:"09:14",sky:"Clear"},
 {core:3,rank:3,day:19,time:"10:37",sky:"Clear"},
 {id:"F06",site:11,title:"The cold aisle",kind:"hold",lead:"olli",rank:3,day:19,time:"11:21",sky:"Low cloud",
  brief:"Olli’s first load is aboard bus six. The people still waiting at the supermarket have barricaded the delivery entrance with trolleys. Hold the entrance until Olli can come back.",
  task:"Keep the loading doors clear. Cycle optics [V] to thermal to spot the infected in the trees.",
  after:"Olli picked up survivors at the supermarket. They told him the kitchen at Karin campus still has heat. Mira will set up a relief post there. You can now investigate the Patient Zero rumour through optional side missions. Open the map and select the cyan file marked “The Passenger”."},
 {core:4,rank:4,day:19,time:"12:46",sky:"Overcast"},
 {id:"F08",site:7,title:"Away colours",kind:"lift",lead:"sini",need:2,rank:4,day:19,time:"14:02",sky:"Clear",
  brief:"An ice hockey team has spent the night in the visitors’ dressing room. Three injured players need to fly. The coach refuses to go until he has counted every shirt.",
  task:"Keep the entrance and landing area clear. Get two people out by helicopter and hold the arena.",
  after:"The helicopter took the injured players to safety. Sini spotted a duplicate name when the coach read out the team roster. Two trainee teachers at Seminaarinmäki will check the rest of the passenger list against the hospital register."},
 {id:"F09",site:9,title:"The second register",kind:"foot",lead:"sini",need:2,hold:2,rank:4,day:19,time:"15:48",sky:"Overcast",
  brief:"With the registry offline, two trainee teachers at Seminaarinmäki are comparing Mira’s paper hospital register with Sini’s list. Some patients are marked aboard Aava. The ship is still offshore. Protect the teachers while they check every name.",
  task:"Cover the two trainees as they cross the campus on foot. Keep both halls occupied through the last wave.",
  after:"The teachers found twelve people marked as already aboard Aava. The ship is still offshore. Unless Sini finds out where those people are, the evacuation buses will skip them. Olli will check his tickets on the way to Ward Four."},
 {core:5,rank:5,day:19,time:"17:26",sky:"Snow"},
 {id:"F11",site:26,title:"At the whistle",kind:"sweep",lead:"olli",rank:5,day:19,time:"18:14",sky:"Clear",
  brief:"A whistle has drawn a pack onto the sports fields. Bus six is waiting behind the changing rooms. Olli wants to know why every head turned in the same direction.",
  task:"Sweep the fields and clear the whole pack. Follow the remaining contacts on the radar. The bus will wait.",
  after:"You cleared a path for bus six. Olli recorded the whistle that drew the infected onto the sports fields. A woman across the canal recognised both the whistle and the countdown. She can tell us where they came from."},
 {core:6,rank:6,day:19,time:"19:41",sky:"Clear"},
 {id:"F13",site:5,title:"Carbon paper",kind:"convoy",lead:"mira",need:2,rank:6,day:19,time:"21:22",sky:"Low cloud",
  brief:"The rescued rail worker recognised an old evacuation drill. Her husband kept paper copies of the drill instructions at the campsite. They could tell us where the countdown is coming from.",
  task:"Cover the van and get two people out of the camp. Keep a shelter open until the road is clear.",
  after:"The papers recovered from the campsite match the broadcast word for word. People are following evacuation orders from a drill held twelve years ago. The instructions identify a radio aerial at the water tower where we can trace the signal."},
 {id:"F14",site:3,title:"The eleventh minute",kind:"airborne",lead:"base",need:2,rank:6,day:20,time:"06:37",sky:"Fog",
  brief:"The tower was built to hold water. Tonight its railings hold three lengths of wire and a radio balanced on a lunch box. The listeners need another pair of hands before dawn.",
  task:"Get two radio operators into the tower by air. Keep the receiver manned.",
  after:"The operators you flew to the tower heard the same evacuation message every eleven minutes. They traced the signal towards the rail yard. Technicians need to reach the receiver there to hear the full instructions."},
 {core:7,rank:7,day:20,time:"07:40",sky:"Fog"},
 {id:"F16",site:2,title:"The left luggage room",kind:"raid",lead:"tern",target:"Ledger",bandits:true,rank:7,day:20,time:"08:04",sky:"Overcast",
  brief:"The station kept a handwritten luggage ledger. It could tell us what happened to the twelve people marked aboard. Cover Antti Holm and Tern, his Finnish reconnaissance team, as they retrieve it.",
  task:"Cover Tern in blue. Bandits scatter after the first impact. Watch for muzzle flashes near the walls. Get at least one team member back to the pickup with the ledger.",
  after:"Tern found twelve coats at the station with the missing passengers’ names inside. The station records say the coast radio operator confirmed all twelve were aboard Aava. Tern will ask him how he could have confirmed that while the ship was still offshore."},
 {id:"F17",site:0,title:"Under escort",kind:"road",lead:"tern",bandits:true,rank:7,day:20,time:"08:56",sky:"Clear",
  brief:"The ledger names the coast station as the source of the false boarding report. Escort Tern’s white van there so the operator can check it. A pickup is following them.",
  task:"Cover the van and its escort. Stop the bandits and keep the van crew alive to the drop point.",
  after:"Tern delivered the ledger. The coast operator says he never reported anyone aboard. Aava’s pilot has heard a second radio using the same call sign. The pilot and the operator are stranded at Pursikasino, and Aava needs her pilot to enter port."},
 {core:8,rank:8,day:20,time:"09:16",sky:"Heavy snow"},
 {id:"F19",site:24,title:"The spare set",kind:"raid",lead:"tern",target:"Stolen radio",bandits:true,rank:8,day:20,time:"10:04",sky:"Snow",
  brief:"Someone is using the coast operator’s call sign. That could explain how twelve people were marked aboard. Protect Tern as they recover the second radio from the building behind the operator.",
  task:"Protect Tern on the way in and out. Hold fire on the building while they recover the stolen set.",
  after:"Tern recovered the radio the bandits used to impersonate the coast operator. They reported twelve people aboard Aava so they could steal their supplies. Antti reached a teacher who’s helping the group. Two of them still need a ride."},
 {id:"F20",site:18,title:"Twelve fares",kind:"convoy",lead:"olli",bandits:true,need:2,rank:8,day:20,time:"11:27",sky:"Overcast",
  brief:"Bandits used the stolen radio to report twelve people aboard Aava and steal their supplies. Ten reached a school. Cover Olli while he picks up the last two.",
  task:"Cover the road pickup against bandits and infected. Get two people out by van. Keep one shelter open.",
  after:"Olli picked up the last two passengers. All twelve people falsely marked aboard are now accounted for. Sini has corrected the list. She’s sending Olli to Syväraumankatu, where people are flashing lights from three stairwells."},
 {core:9,rank:9,day:20,time:"12:44",sky:"Clear"},
 {id:"F22",site:28,title:"A length of copper",kind:"airborne",lead:"mira",need:2,rank:9,day:20,time:"13:06",sky:"Low cloud",
  brief:"The factory crew knows how to stop the public address system. Their tools are across town. Mira has persuaded the helicopter crew to make one more trip.",
  task:"Bring two electricians in by helicopter and hold the factory until the tools are inside.",
  after:"The electricians silenced the speakers near the factory. The harbour speakers are on a separate circuit and still draw infected to the boarding ramp. Tern needs the key to the port’s electrical cabinet."},
 {id:"F23",site:48,title:"The brass key",kind:"raid",lead:"tern",target:"Cabinet key",bandits:true,rank:9,day:20,time:"13:39",sky:"Overcast",
  brief:"The port loudspeakers are drawing infected towards the boarding ramp. Cover Tern at the machine shop while they collect the key to the switch cabinet. Watch for bandits.",
  task:"Cover Tern through the workshop yard and back. Keep the pickup clear of bandits and infected.",
  after:"Tern found the key to the port’s electrical cabinet. Cutting all the power would stop the loading equipment too. The injured fitter by the lake knows how to switch off just the loudspeakers."},
 {id:"F24",site:35,title:"Across the lake",kind:"lifeline",lead:"mira",need:1,rank:9,day:20,time:"14:15",sky:"Heavy snow",
  brief:"The only fitter who knows the shore cabinet is injured. The rescue team will cross on foot. The helicopter must wait until someone has him ready to travel.",
  task:"Escort relief into shelter first. Then fly the fitter out. Watch the approaches across the ice.",
  after:"The rescued fitter drew a wiring diagram for Tern. With the key and the diagram, the team can shut down the loudspeakers without cutting power to the rest of the port. Sini still has passengers to locate before the gates open."},
 {id:"F25",site:12,title:"No fixed address",kind:"split",lead:"sini",need:2,rank:9,day:20,time:"15:17",sky:"Clear",
  brief:"Sini still has names without pickup addresses. Someone is flashing a light on the third floor. Cover the search there and the pickup by the road so nobody is left behind.",
  task:"Take two people out by van and two more by air from another block. Hold at least one shelter.",
  after:"The search team found people whose names had no pickup address, including a man Olli knew from his morning bus route. Sini has given Olli the pickup locations. The buses now need a safe way through the port gates."},
 {core:10,rank:10,day:20,time:"16:19",sky:"Overcast"},
 {id:"F27",site:54,title:"The last switch",kind:"raid",lead:"tern",target:"Shore switch",bandits:true,rank:10,day:20,time:"16:47",sky:"Snow",
  brief:"The gate is open. The people waiting on the ramp can hear the drill recording even over the engines. Tern has the key, the diagram and one last shore circuit to open.",
  task:"Guard Tern at the switch house, then cover the return to the pickup. Keep at least one team member alive.",
  after:"Tern used the fitter’s diagram to cut power to the street speakers along the boarding route. One speaker at the grain berth is still playing the drill. Olli has a chance to bring the last bus through the gate."},
 {id:"F28",site:22,title:"Last bus in",kind:"road",lead:"olli",bandits:true,rank:10,day:20,time:"17:08",sky:"Clear",
  brief:"Olli went back through the open gate. A driver who promised his daughter every name on the list is bringing in the very last passengers. Tern is riding escort.",
  task:"Protect bus six and its escort from bandits and infected. Keep someone alive on the bus until it reaches the drop point.",
  after:"Olli stopped the last bus at Aava’s ramp. He still has one ticket in his pocket. His daughter Sini promised she’d come as soon as she’d checked the last name. He can’t see her in the queue."},
 {core:11,rank:10,day:20,time:"17:36",sky:"Clear"},
 {core:12,rank:10,day:20,time:"19:08",sky:"Low cloud"}
]
const pad=n=>String(n).padStart(2,'0')
for(const [index,row] of schedule.entries()){
 const d=row.core?{...core[row.core-1],...row}:dialogue(row)
 // The first two calls open the passenger list over the summer and autumn.
 // From Flight 03 onward the ice pilot gives Aava three days to get away.
 d.date??='2026-02-'+pad(d.day)
 d.day=Number(d.date.slice(-2))
 d.index=d.unlock=index
 d.number=pad(index+1)
 d.coverRequired=index<9&&d.kind!=='search'&&d.kind!=='sweep' 
 d.phase=index<9?0:index<21?1:2
 d.introduces=d.rank>(main.at(-1)?.rank||0)
 main.push(d)
}
const coreFlights=main.filter(d=>d.core).map(d=>d.index+1)
for(const d of side){
 d.rank=d.unlock
 d.unlock=coreFlights[d.rank-1]
 d.phase=main[d.unlock-1].phase
 d.number=pad(d.index+1)
}
// The passenger is a separate, optional chain. The next lead appears
// after the previous witness is safe. The evacuation never waits for it.
const investigation=[
 {id:"I01",site:31,kind:"lifeline",title:"The night register",lead:"base",rank:3,need:1,
  brief:"The injured watchman says he signed a shore pass for the man people call Patient Zero. He kept a copy. Send relief to the port office, then get the watchman out by helicopter.",
  after:"The watchman saved a shore pass for a sick passenger from the Oriole. He remembers the man carrying a brown leather case. The ship’s first mate has the crew register at the maritime museum. He may be able to identify the passenger."},
 {id:"I02",site:21,kind:"foot",title:"The spare berth",lead:"eeva",rank:4,need:2,
  brief:"Cover the walk to the maritime museum. A ship’s mate and the crew book are inside.",
  after:"The crew book identifies the sick passenger as Dr Elias Venn. Mira sent a car to collect him, but the hospital never admitted him. The ambulance driver can tell us where Venn went instead."},
 {id:"I03",site:23,kind:"convoy",title:"The fare",lead:"mira",rank:5,need:2,
  brief:"Escort the ambulance at the hospital. The driver who collected Venn from the quay is bringing out the last patients.",
  after:"The driver says Venn asked to get out at a chapel instead of going to the hospital. There’s only one chapel on that route. The caretaker may know what happened to him."},
 {id:"I04",site:16,kind:"hold",title:"The coat on the chair",lead:"sini",rank:5,need:0,
  brief:"Hold the chapel while the caretaker checks the vestry. The driver last saw Venn on the steps.",
  after:"The caretaker found Venn dead in the chapel. His leather case is missing, but Olli recognised the luggage ticket in his pocket. It was issued on bus six. A depot clerk collected the bags after its last trip."},
 {id:"I05",site:45,kind:"split",title:"Left on the bus",lead:"olli",rank:6,need:1,
  brief:"Cover separate road and air pickups. A depot clerk took Venn’s luggage off the last bus to Syvärauma.",
  after:"The depot clerk found two boarding passes and a receipt in Venn’s case. He flew from Copenhagen to Stockholm that day. The receipt shows he had documents copied at the shipyard. The originals are missing."},
 {id:"I06",site:53,kind:"airborne",title:"The carbon set",lead:"base",rank:7,need:2,
  brief:"Get a relief team to the shipyard print room. Someone copied the missing pages on the back of a shift roster.",
  after:"The print room team recovered copies of a laboratory report. Someone crossed out the lab’s address, but the trial number is still legible. Aava’s radio officer will compare it with the emergency alerts when the ship sails."}
]
for(const [i,d] of investigation.entries()){
 Object.assign(d,{index:side.length,number:pad(i+1),leadNo:i+1,side:true,unlock:6,phase:1})
 side.push(dialogue(d))
}
const decision=coreFlights[3]
// The radio always confirms the discovery on Aava. Supporting evidence
// comes only from calls this player completed, in chronological order.
const clues={
 S09:'Inside the chart drawer, the crew found the Oriole’s sailing log. Her last stop before Rauma was Stockholm. One passenger boarded there just before departure.',
 S10:'The radio crew saved a distress call from a laboratory. A technician said the doors had opened during lockdown. The recording cuts off when the operator asks who opened them.',
 S12:'A nurse at the camp kept an airport health bulletin. The first patients in Copenhagen and Stockholm had travelled on the same flight. Both airports reported cases before Rauma did.',
 S16:'A dockworker remembers the sick passenger trying to warn him. He made the crew step back, left his papers on the ground and asked them to get copies to a doctor.'
}
for(const d of side)if(clues[d.id])d.after+=' '+clues[d.id]
function caseSummary(log){
 const lines=[
  log.I06?'Aava’s radio officer matched the trial number you recovered to a weapons file.':'Aava’s radio officer matched a trial number in the papers the shore team recovered to a weapons file.',
  'Dr Elias Venn was already infected when he escaped the laboratory that made the biological weapon.',
  log.I05?'His boarding passes put him on the flight from Copenhagen to Stockholm.':'He travelled through two airports.',
  log.S12?'The camp nurse’s bulletin dates the first known outbreaks to those airports, among his fellow passengers, before Rauma reported a case.':'His fellow passengers were the first known cases at both airports.',
  log.S09?'The ship’s log completes the route. He boarded the Oriole in Stockholm and sailed to Rauma.':'He came ashore in Rauma from the Oriole.',
  log.I04?'The caretaker found him dead in the chapel.':'He died in a chapel.',
  'People here called him Patient Zero. We still don’t know who was infected first.'
 ]
 if(log.S16)lines.push('The dockworker’s account explains the copies. Venn wanted a doctor to see the evidence.')
 if(log.S10)lines.push('The technician reported that the lab doors opened during lockdown. It doesn’t tell us whether someone let the infection out deliberately or by accident.')
 else lines.push('We still don’t know whether the release was deliberate.')
 return lines.join(' ')
}
G.manifest={caseSummary,clues,people,opening,main,side,catalog,variants,coreFlights,decision,investigation,acts:['The roll call','The signal','The crossing']}
})(window.Nightfall ||= {})
