// Nightfall · the pilot's journal. A sighting is a fact, not a reward.
// Store just discovery keys and first locations. Text and current loadout
// are resolved when the book is opened, outside the render loop.
;(function(G){
'use strict'
const KEY='nightfall.journal.2'
const initial=['opening','person-air','person-base','city-watch','city-time','city-calls','airframe','gun-0','gun-1','gun-2']
const badge=id=>id.startsWith('enemy-')?0:id.startsWith('story-')?1:id.startsWith('person-')?2:id.startsWith('job-')?3:4
const priority=a=>[...new Set(a)].sort((a,b)=>badge(a)-badge(b))
const outbreak={
 S01:{"title": "A wedding on Saturday", "source": "The bell rope", "tag": "Rauma · Day 5", "hint": "The bell ringer climbed down with a wedding photograph in his breast pocket. He asked Sini to make a copy for the bride.", "copy": "There are forty people in this picture, all looking up. The photographer had climbed into the bell tower to get everybody in.\n\nThe sirens went off halfway through the service. They made it as far as the church steps before the police turned them back. For two nights the guests slept in the pews. They ate the cake with their hands.\n\nThe bride wants a copy because the photographer was her dad. It’s the last picture he took. She says if she holds it just right, she can almost see him in the windscreen of the wedding car."},
 S02:{"title": "Two scoops", "source": "Cold store", "tag": "New York · Day 9", "hint": "The pharmacy patrol brought the insulin in a blue cooler. Taped inside the lid was a picture the pharmacist’s brother sent from Queens.", "copy": "My brother drove an ice cream truck. When the lights went out at the hospital, he got a call asking how cold he could keep it and how much petrol he had.\n\nBy morning there were eleven trucks outside the children's ward, full of medicine. You can see the nurses running between them in the rain.\n\nOne driver left his music on. My brother went over to tell him to turn it off.\n\nUp on the fifth floor one window was still lit. A nurse had called down to ask if he’d keep playing it.\n\nIt was the only thing drowning out the noise from the stairwell."},
 S03:{"title": "The short queue", "source": "High water", "tag": "Helsinki · Day 13", "hint": "Once the pumps were running, an engineer unfolded a newspaper cutting. He was the man holding the spanner.", "copy": "The city put up the quarantine fence overnight. In the morning the people on one side had the water tap. The people on the other had the key.\n\nWe cut a hole just big enough for a bucket. Somebody brought a length of pipe. By lunchtime we could fill cans on both sides.\n\nA girl in white boots stood behind me all day counting the buckets. At six she came over to ask me how many days it would take to fill a bath.\n\nHer little brother was due home from hospital. She’d promised him bubbles."},
 S04:{"title": "Red sleeves", "source": "Lost property", "tag": "Stockholm · Day 3", "hint": "A woman waiting for the helicopter recognised the red coat on the lost property table. She let Olli record the story behind the photograph in its pocket.", "copy": "At the airport they gave us clear sacks for our coats. They said somebody would wash them and bring them to the hotel.\n\nMy husband was on the other side of the glass. He couldn’t hear me, so I pressed my hand against the glass. He put his over mine.\n\nThat’s the picture he took. He had it printed on the ferry.\n\nI got the coat back in Rauma this morning. If you’re writing down names, his is Anders Lind. He was supposed to be on the next boat."},
 S05:{"title": "Mind the handle", "source": "The long way round", "tag": "London · Day 6", "hint": "When the second bus cleared the school gate, the caretaker showed Olli a photograph. His daughter had sent it from London.", "copy": "The school caretaker brought this photograph to the library. He’d printed out the email his daughter sent with it.\n\nDad, remember when you taught me to lift a door off its hinges?\n\nBy four, the infected were in the stairwell. The radio kept telling us to take the children to the buses. We could reach them from the upstairs windows.\n\nI stood there saying “Mind the handle” twenty-six times.\n\nThat yellow bag belongs to Sam. He left it there so his mum would know which way we’d gone.\n\nDad, she’s just texted.\n\n“Tell Sam I’ve got his bag.”"},
 S06:{"title": "The last boat out", "source": "The night shift", "tag": "New York · Day 11", "hint": "A patient in the van used to work the Staten Island Ferry. He gave Mira the last photograph his deckhand took that night.", "copy": "You can see Manhattan burning all the way down to the water. That orange stripe on the slip is our loading ramp. We held it there for forty minutes.\n\nThe hospital had called for a boat for the night shift. Every few minutes I asked the terminal where the nurses were. Every time, the same answer. On their way.\n\nAt dawn we took the boat out empty. Halfway across, my deckhand picked up the hospital on a portable radio.\n\nThey’d taken the nurses down to the river. They were waiting at the place the ferry used to leave from, before the new terminal opened."},
 S07:{"title": "In pairs", "source": "First aid", "tag": "London · Day 7", "hint": "A trainee teacher dressing a volunteer’s hand noticed the school crest on his cuff. His wife had photographed him at the station during the London evacuation.", "copy": "The children came into the railway station in pairs. Each had a name and a telephone number written on the inside of one arm. The little ones kept their elbows bent to keep the rain off.\n\nWe put them on trains as fast as we could. By evening the line south was blocked. The departures board still said everything was running on time.\n\nA boy called Sam asked if he could borrow my pen. He wrote his mum’s number on my arm, too.\n\nI’ve still got the photo. That’s me on the bench, trying to get through. The line rang until the battery went flat."},
 S08:{"title": "The snow road", "source": "Borrowed wheels", "tag": "Northern Finland · Seven months after the outbreak", "hint": "The van driver learned to put chains on from a picture his sister sent south with a fuel convoy. Olli turned it over and found her letter.", "copy": "The first heavy snow bought us eleven nights. Every morning we went out on skis and found the infected stuck up to their hips in the drifts. By the time they reached the houses we were ready.\n\nThen the district sent a plough. It came through before dawn, cleared the road to the clinic and turned round in our yard.\n\nSee those two black lines between the pines? By breakfast the infected were walking up them, two abreast.\n\nWe took the chains off the school bus and put them on the tractor. We spent the afternoon pushing the snow back."},
 S09:{"title": "One more for Rauma", "source": "The chart drawer", "tag": "Stockholm · Day 1", "hint": "Under the chart, the navigation team found the Oriole’s sailing log. The mate had tucked a photograph of the Stockholm berth between the pages.", "copy": "The man running along the quay has a leather case in one hand and his shoes in the other. The mate remembers laughing. He thought the fellow had taken them off to run faster.\n\nThe harbour was closing. They hauled him up with a rope ladder and entered one extra passenger in the log. Next port, Rauma.\n\nLater the mate went to collect the shoes. The man had wrapped them separately in pillowcases and written a warning on each one.\n\n“Please burn these. I wore them at work.”"},
 S10:{"title": "Hold the line", "source": "Quiet moorings", "tag": "Baltic emergency network · Day 2", "hint": "The radio crew brought a battery recorder aboard the helicopter. It held a relay of a distress call that had been circulating for two days.", "copy": "A woman gives a staff number. She says she’s a technician and she’s calling from a laboratory in lockdown. The operator asks for her location.\n\n“Wait. Can you hear that?”\n\nThere’s a little tune. Three notes rising. She tells him it’s the sound the doors make when they open. All along the corridor, one after another, we hear the same three notes.\n\n“Who’s opening them?” he asks.\n\nShe starts calling out people’s names. The operator keeps the channel clear for another nine minutes.\n\nIn the photograph of his desk, he’s written down every one."},
 S11:{"title": "All clear", "source": "The flag", "tag": "Reykjavík · Six weeks after the outbreak", "hint": "The rink manager had worked a tournament in Iceland. One of the players sent him this picture by mail on a relief flight.", "copy": "For five weeks we watched the empty sky. The last aeroplane stood in the middle of the runway so nobody else could land. Ships lay at anchor beyond the harbour wall.\n\nWhen the government declared the island clear, we hung the national flag from the roof of the rink. That’s my brother up there a few days later, tying it down in the storm.\n\nThat evening an old man walked into casualty with a bite on his arm. His daughter had been too frightened to take her sick husband to the isolation centre. She’d been feeding him through a hatch in the cellar door.\n\nThe flag stayed up. It was how the ambulances found the extra beds."},
 S12:{"title": "Seats by the window", "source": "Spare bunks", "tag": "Copenhagen and Stockholm · Day 2", "hint": "The camp nurse kept an airport health bulletin under the glass on her desk. Mira noticed two different arrival stamps on the same seating plan.", "copy": "The first call came from Copenhagen. A passenger had fallen ill before takeoff and been helped back into the terminal. The aircraft left with one empty seat.\n\nStockholm called that afternoon. Three people off the same flight had been taken to separate hospitals. One had already bitten a porter.\n\nThe nurses drew circles round their seats. Then they asked the airline for the names of everyone who’d helped the sick passenger get off.\n\nIn the margin somebody had drawn a fourth circle, halfway down the aisle. Beside it, in Danish, two words.\n\n“The doctor.”"},
 S13:{"title": "The owner’s cabin", "source": "Door to door", "tag": "A private island in the Caribbean · One month after the outbreak", "hint": "The volunteers found a retired steward living with his sister. He lent them the yacht cook’s album and translated the last letter from her son.", "copy": "The owner had paid enough to keep twelve people on that island for a year. He told the captain to leave the crew’s families on the quay.\n\nThat night the engineer took the keys to the launch. By morning the owner was peeling potatoes and thirty-one people were eating breakfast on his lawn.\n\nYou can see the yacht out in the bay, flying a yellow flag. One of the deckhands was ill. Every evening his wife rowed out with his dinner. She always came back alone.\n\nOn the sixth morning the little boat was on the beach. There were two sets of wet footprints up the steps."},
 S14:{"title": "Where the trains were", "source": "Above the tracks", "tag": "Finland · Five weeks after the outbreak", "hint": "A dispatcher carried her old control-room log down the dark stairs. Olli found a photograph folded inside the last page.", "copy": "The warning said the nuclear blasts would be high above us. They were meant to stop the outbreak. We were to stay indoors and wait for instructions.\n\nThere was a flash bright enough to see the bones in my hand. Then every train disappeared from the board. The electromagnetic pulses knocked out computers and digital networks across the country.\n\nThe drivers who still had working radios called in their positions. We drew the railway on the floor in chalk. Each coffee cup was a train.\n\nThat little blue one is my son’s. It was the only thing I had small enough to fit on the siding. There were six hundred people on it."},
 S15:{"title": "A hole in the fence", "source": "The welding crew", "tag": "Rauma · Day 3", "hint": "A welder recognised the brown case in Olli’s description. He kept a photograph because he thought he’d be charged for damaging the yard fence.", "copy": "The boy outside the fence was asking us to cut a hole. There was a gate ten metres away. He could see it perfectly well.\n\nI asked him why he wouldn’t go through it. He pointed at the queue of men waiting to clock in.\n\nSo I cut a little square down by his feet. He pushed a brown case through and stood well back. He said the doctor at the chapel had told him to keep away from people. He wanted copies made before the shift changed.\n\nLook at the top sheet. There’s a photograph of a corridor with a row of open doors. Someone’s gone along it with a pen and put a cross over every face except one."},
 S16:{"title": "The warning", "source": "Second shift", "tag": "Rauma · Day 2", "hint": "A tug hand asked the relief crew to take his statement. His mate had photographed the Oriole arriving while the night shift was still on the quay.", "copy": "We thought he was drunk. He came down the gangway sideways, hanging on with both hands. When I went to steady him he shouted at me to get back.\n\nHe put the papers on the ground. He said a doctor had to see them. He made me promise we’d get copies made, even if somebody came asking for the originals.\n\nThen he asked if any planes had landed in Stockholm since yesterday.\n\nI said hundreds, probably.\n\nHe sat down right there on the wet concrete. We had to bring the ambulance round him."},
 I01:{"title": "The carbon copy", "source": "The night register", "tag": "Rauma · Day 2", "hint": "The watchman wouldn’t get into the helicopter until someone went back for the pad beneath his chair. The bottom copy of a shore pass was still in it.", "copy": "He pressed so hard with the pen that you can read his answers on the next three forms. Occupation, doctor. Purpose of visit, medical assistance. Onward address, left blank.\n\nI ticked the box for a man coming ashore to give medical assistance. He reached across and moved the tick down one line.\n\nIn those days we still had a choice of two ambulances. I asked him which one to send.\n\nHe pointed to the one with nobody else in it."},
 I02:{"title": "His name in pencil", "source": "The spare berth", "tag": "Baltic Sea · Night after Day 1", "hint": "The first mate opened the crew book to a page he’d tried to rub clean. Held up to a window, the name was easy to read.", "copy": "Dr Elias Venn. He wrote it himself. He slept in the pilot’s spare bunk, or at least that’s where we put him.\n\nIn the morning I found him out on deck with his blanket over his shoulders. He’d spent the night drawing a map of the ship. Every place he’d been, every handrail he’d touched. He’d even drawn the handle of the kettle.\n\nI rubbed his name out when they started asking who’d let him aboard.\n\nYou can leave my name on the recording. It was me."},
 I03:{"title": "A change of destination", "source": "The fare", "tag": "Rauma · Day 2", "hint": "After the escort, the ambulance driver gave Mira a snapshot from his cab. A chapel reflected in the mirror settled the question of where Venn went.", "copy": "I told him the casualty department was full and we’d have to wait in the corridor. He asked how many people were waiting there.\n\nThen he saw the chapel. He asked me to pull over and ring the hospital from outside. He’d wait alone until they could send somebody.\n\nIn the mirror you can see him sitting on the steps. He put his coat down first. I remember thinking how careful he was with a good coat.\n\nI called three times. On the fourth try I got a woman in the maternity ward. She was answering every phone she could hear."},
 I04:{"title": "The visitor", "source": "The coat on the chair", "tag": "Rauma · Day 4", "hint": "The caretaker found Venn dead in the vestry. A bus luggage ticket in his coat sent Olli to the depot. The caretaker also gave us a page from the visitors’ book.", "copy": "I brought soup the second evening. He asked me to leave it on the step. The bowl from yesterday was still there, full to the brim.\n\nHe’d pulled a chair up to the window. From outside I could see him writing in the visitors’ book. I thought he was saying a prayer.\n\nHe’d made a list of the people who’d come near him since he left home. A taxi driver. A porter. A woman who’d lent him a pen.\n\nThe last entry says “Lady with soup. Stayed outside.”\n\nHe’d underlined that twice."},
 I05:{"title": "The empty seat", "source": "Left on the bus", "tag": "Copenhagen · Day 1", "hint": "The depot clerk found the case. A shipyard receipt lay under the lining with two boarding passes and a strip of pictures from an airport photo booth.", "copy": "Both passes bear Venn’s name. Same flight, different seats. The airline moved him up front after he helped a sick man off the plane.\n\nIn the first picture he’s looking straight ahead. In the second he’s turning his head. In the third he’s gone. The last one shows a pair of feet sticking out from under the curtain.\n\nThe airport appeal asked for the doctor who’d gone to help. They wanted him to call the hospital immediately.\n\nBy the time the appeal went out, his flight had landed in Stockholm."},
 I06:{"title": "Six envelopes", "source": "The carbon set", "tag": "Rauma · Day 3", "hint": "The print room team found the trial report on the back of a shift roster. Inside the copier was a test print of six photographs. The operator told us where the others went.", "copy": "A boy brought me the case from the chapel on bus six. I passed the empty case back through the fence with a receipt and the papers from the inside pocket. The boy left it on bus six and walked back to the chapel with the luggage stub.\n\nThe report had a number on every page. Somebody had cut the address out with a knife. I made a copy for the hospital and another for the union office. I never saw the originals again.\n\nThere were six pictures, each with a time and a few lines on the back. One had a letter folded round it. The doctor had written a note on the envelope.\n\n“Give these to different people. They took everything the first time.”\n\nSix men and women finished their shift that morning. I stood at the door with the envelopes."},
 B01:{"title": "The girl in the photograph", "source": "Breakwater", "tag": "Day Zero · 05.42", "hint": "A docker who held the quay gave the crew a sealed shipyard envelope. He’d been looking for the little girl in the picture for months.", "copy": "A man is kneeling on the floor of a changing room, tying a little girl’s shoelace. She’s wearing his white coat. The hem has gathered round her shoes.\n\nLook closely at the bottom of the picture. You can see four drawing pins and a strip of cork. It’s a photograph of a photograph.\n\nOn the back, in the doctor’s handwriting,\n\n“My daughter was six when we took this. She’s nineteen now. I took the picture off my locker this morning because today was supposed to be my last day.”\n\nJust above it, someone had pushed a folded slip of paper through the vent.\n\n“Don’t sign the discharge forms. Come downstairs.”"},
 B02:{"title": "Breakfast for twelve", "source": "Closing time", "tag": "Day Zero · 06.17", "hint": "A former shipyard cook had sewn her print into the lining of a shopping bag. She’d copied the time from the recording onto the back.", "copy": "Twelve identical bowls of porridge on a trolley. Somebody has drawn a smile in the jam on one of them.\n\nBeyond the glass are twelve beds. The straps on eleven of them have been cut through. At the far end of the room somebody is sitting beside the only bed still occupied. The nurse by the trolley is still wearing her coat. She’s wedged a chair under the door handle.\n\nThe note on the back says the volunteers had been certified fit to travel at six that morning.\n\nAt six the previous evening, the doctor who signed those forms had recorded twelve deaths in the same ward."},
 B03:{"title": "The other side of the glass", "source": "Both banks", "tag": "Day Zero · 06.31", "hint": "One of the people brought out by the relief team was the shipyard glazier. He’d kept his photograph between two panes of safety glass.", "copy": "A dozen people are pressed up against a window. Some have their mouths open. A woman has wedged the heel of her shoe into the gap beneath the door.\n\nAt first I thought they were trying to get out.\n\nThe doctor drew an arrow pointing to the reflection of a green exit sign. It takes a moment to see which side of the glass they’re on.\n\nThey’re the morning shift. They’ve seen what’s coming up the stairs behind them. They’re begging the people inside the isolation ward to let them in.\n\nOn the other side, a nurse has her hand on the release button."},
 B04:{"title": "Three notes", "source": "Last train", "tag": "Day Zero · 06.32", "hint": "A retired yard shunter kept his envelope in the station safe. Inside were two consecutive frames printed on a single sheet.", "copy": "The nurse is still there. In the first picture she’s reaching for the button. In the second she’s covering her ears. Through the widening gap in the doors you can see a man carrying another man on his back.\n\nThe doctor copied the control-room log underneath.\n\nThe first door opened in the basement. Then the stairwell. Then every ward on the floor. Three rising notes at each door. The nurse’s button was the last signal the system received.\n\nBy then her door had been open for eleven seconds.\n\nSomeone had drawn a line through the accusation at the bottom of the page. You can still read her name."},
 B05:{"title": "The field test", "source": "Tree line", "tag": "Day Zero · 07.08", "hint": "The helicopter crew lifted out a former yard surveyor. He’d spent the winter trying to place the hills in his photograph. He wanted us to see the back first.", "copy": "There’s a photograph of a town taken from a hillside. A school, a railway platform, a little square with a fountain. On the platform a woman is pushing a pram.\n\nThe surveyor spotted the tracks first. They stop at the edge of the square. The houses have no back walls. The woman has been standing in the same place for three winters.\n\nThe paper on the back is an invoice for the town. The customer is a military trials office. The trial number is printed across the top.\n\nIn the doctor’s hand, below it,\n\n“They told us we were making a treatment for the people who survived the weapon. Today I found our names on the invoice for the weapon itself.”"},
 B06:{"title": "The one who stayed", "source": "Last bell", "tag": "Day Zero · 08.03", "hint": "The last print was inside a shipyard electrician’s family album. On the back she’d written a question for the library. Can you find Anna?", "copy": "A man with a brown leather case is standing at the perimeter gate. Behind him a woman in a white coat is leaning against the glass. They’ve put their palms together, one on either side.\n\nThere’s a letter folded round the print.\n\n“Anna, your mother got me as far as the gate. I asked her to come with me. She said somebody had to stay on the radio.\n\n“She made me promise to take the papers to the hearing in Stockholm. She’d spent two years getting a judge to agree to see us. She said if I missed that flight they’d bury the whole thing again.\n\n“I found the bite when I washed my hands at the airport.\n\n“I could see the doctor’s office from where I was standing. I sat there until they called my name over the loudspeaker.\n\n“Then I got on the plane.”\n\nHe signed it Dad. On the back, beside his signature, he’s written his wife’s staff number. It matches the number the technician gave on the distress call."},
 L01:{"title": "Quiet upstairs", "source": "Shelter defence", "tag": "Rauma · Day 8", "hint": "Once the street fell quiet, a defender brought down a drawing from the attic. His daughter explained the rules on the back.", "copy": "We got a point for every hour we could play without making a sound. Dad took the bell out of the little hotel on the board. We rolled the dice into his slipper.\n\nThere are gold stars along the edge of the drawing. Mum gave us those for sleeping.\n\nI used to think they played too, after we went to bed. Now I can see what my sister drew in the corner. They were holding the wardrobe against the door."},
 L02:{"title": "The white cross", "source": "Helicopter rescue", "tag": "Turku · Day 12", "hint": "The pilot recognised a tailor aboard the helicopter. She’d made the signal he photographed on his first rescue flight.", "copy": "They said to lay out a white cross if we needed a doctor. We had a whole building full of people and nobody could find a white sheet.\n\nIn the picture you can see the lace down one side and the little satin buttons along the other.\n\nMy husband helped me cut it up. He’d always wanted to see me in that dress again. I put it on for him first."},
 L03:{"title": "Following distance", "source": "Convoy escort", "tag": "Highway 8 · Day 10", "hint": "The driver handed Olli an instant photograph clipped to his sun visor. It showed a single bicycle on an empty stretch of road between two solid lines of cars.", "copy": "On the road north they told us to leave room for an ambulance. Ten thousand cars moved over. The lane down the middle stayed empty for hours.\n\nThen a woman came down it on a bicycle with a red cooler strapped to the back. A policeman tried to stop her. She showed him the label and he waved her through.\n\nThe next morning we heard on the radio that the transplant had gone ahead."},
 L04:{"title": "Good shoes", "source": "Relief on foot", "tag": "Riga · Three weeks after the outbreak", "hint": "A volunteer recognised the cobbler who had repaired his boots. The old man showed him a picture of his shop.", "copy": "People walked out of Riga in whatever they’d been wearing when the warning came. By the bridge some were walking barefoot.\n\nI put all the shoes waiting for collection on the pavement. That afternoon I gave away a pair of brown brogues to a man in a dressing gown.\n\nTwo weeks later their owner came in. I was still trying to explain when he put another pair on the counter.\n\n“Same size,” he said. “In case he comes back.”"},
 L05:{"title": "Orange silk", "source": "Airborne relief", "tag": "Finnish archipelago · Two months after the outbreak", "hint": "The relief team found a piece of parachute cloth sewn into a baby’s coat. Her grandmother had kept a picture of the first drop.", "copy": "The food landed in the sea. The medicine went through the roof of the sauna. We got most of it back.\n\nThe best thing they sent us was the parachute. We cut it into strips and tied one to every front door where somebody was still alive. The boat crew could see them through binoculars.\n\nIn November the baby grew out of her coat. We took our strip down.\n\nFor a week the men came ashore every morning to check on us."},
 L06:{"title": "Visiting hours", "source": "Lifeline", "tag": "Oslo · Day 16", "hint": "A patient asked the incoming relief team to take a photograph out of her suitcase before she flew. There were two messages on the back.", "copy": "The first is in his granddaughter’s handwriting.\n\n“Grandad, I’m in the red canoe. We’ll come past again after tea.”\n\nThe hospital had closed its doors to visitors. On the water below the ward there are rowing boats, kayaks, even a man on a paddleboard holding up a dog.\n\nThe second message is dated a week later.\n\n“He saw you. He asked me to move his bed so the man in the next bed could see you too.”"},
 L07:{"title": "One each", "source": "Split rescue", "tag": "Tallinn · Day 14", "hint": "Two brothers arrived by different routes. On the ferry, each had carried half of the same photograph. A passenger caught the moment they put it back together.", "copy": "They’d been told to send one adult with each group of children. Their mother tore the picture through the middle so the people at the other end would know the children belonged together.\n\nThe boys spent the crossing worrying about the dog. The tear ran right beside his head.\n\nOn the back of each half she’d written the address of a cousin in Finland. Underneath, twice, so neither boy would have to ask,\n\n“He’s coming with me.”"},
 L08:{"title": "The ferryman", "source": "Cut the crossing", "tag": "Rauma · Three months after the outbreak", "hint": "Once the span was down, a canal volunteer showed the crew how people crossed after the first bridge was lost.", "copy": "There’s a fishing line running from one upstairs window to another. Suspended halfway across is a child’s red lunch box.\n\nWe sent insulin one way and fresh batteries the other. On Sundays the man opposite sent a slice of cake wrapped in greaseproof paper.\n\nI only met him once. By then the canal had frozen and we could walk across. He was much taller than I’d pictured.\n\nHe said exactly the same thing about me."},
 L09:{"title": "The home end", "source": "Swarm sweep", "tag": "Manchester · Day 8", "hint": "A man who came out after the sweep had worked stadium security. He kept a frame from the last match on his phone. The library found a charger.", "copy": "The stadium was an evacuation centre by then. We left the floodlights off and kept the gates open until midnight.\n\nAt ten past, someone in the control room played the usual announcement asking supporters to use the nearest exit. You can see the people inside turning round.\n\nLook past them, through the gates. All the way up the road the infected have turned round too.\n\nThat was the night we took the speakers down."},
 L10:{"title": "The bakery", "source": "Nest hunt", "tag": "Rauma · First winter", "hint": "A baker came back for her keys after the nests were cleared. Her apprentice had photographed the first one they found.", "copy": "We kept finding damp footprints in the flour. They began at the cellar door every morning, even after we put a chain across it.\n\nThe boys went round the back with a torch. Under the pavement, the old heating passage ran the length of the block. The infected had packed themselves into the warm end by the ovens.\n\nWe counted nine coming out of the bakery. The butcher next door counted twenty more.\n\nWe’d been watching the front door of an empty shop for a week."},
 L11:{"title": "The missing grate", "source": "Close the vent", "tag": "Rauma · First frost", "hint": "The street crew recognised the opening in the gun camera still. They sent an earlier photograph of the same pavement.", "copy": "The snow has settled everywhere except on one square of iron. There’s a tabby cat stretched out on it, warming her stomach.\n\nThe next morning she sat across the street instead. All day she watched that grate.\n\nHer owner took this picture because she thought it was funny. When the iron started lifting, the cat had already gone."},
 L12:{"title": "The rehearsal", "source": "Break up the pack", "tag": "Copenhagen · Day 4", "hint": "A musician retrieved his violin after the street cleared. He had a photograph of the station concourse tucked under the strings.", "copy": "We were playing at the far end of the platform when people started running. My brother left his cello standing on its spike.\n\nIt fell against the piano. That great low sound went on and on. Half the crowd turned and ran towards it.\n\nThat’s how my brother knew which half to run with."},
 L13:{"title": "The height of the door", "source": "Big Boy hunt", "tag": "Rauma · Four months after the outbreak", "hint": "A carpenter emerged with an old measuring stick. Mira asked him to show her where he’d made the mark near the top.", "copy": "For years we put the children’s heights on the kitchen doorframe. The last mark was our daughter’s, the day she left for university.\n\nThat winter something bent down to look in through the fanlight above the door.\n\nThe patrol asked how tall it was. I took the frame off and brought it to them. In their photograph three men are holding it upright.\n\nThe little pencil marks stop at the middle man’s shoulder."},
 L14:{"title": "Green blocks", "source": "Two sectors · Street clearance", "tag": "Rotterdam · Day 15", "hint": "The last street team brought in a civil defence volunteer. She still had her evacuation map folded into the back of her passport.", "copy": "We painted a block green when we’d knocked on every door. By Friday the whole district was green.\n\nOn Saturday the water company asked why so many taps were still running.\n\nThat’s when we found out the other team had a different key to the map. Green meant everybody was out. They’d been driving straight past the houses we’d marked for collection."},
 L15:{"title": "Baggage reclaim", "source": "Three sectors · Trace the source", "tag": "Stockholm · Day 3", "hint": "A baggage handler recognised the service tunnels on the search team’s plan. He drew the route his crew had taken under the airport.", "copy": "They shut the glass doors between arrivals and the railway station. Police at every exit. For an hour they thought they’d sealed the terminal.\n\nDownstairs a belt kept bringing suitcases through the wall. The bags went round twice. Then a man in a torn airport shirt came through on his hands and knees.\n\nThe photograph shows a row of abandoned luggage carts. Every one has a small child’s seat.\n\nWe used them to take the children to the trains. Nobody asked us which side of the glass we’d come from."},
 L16:{"title": "The correction", "source": "Four sectors", "tag": "Copenhagen · Day 2", "hint": "When the last sector cleared, a former emergency broadcaster gave Sini her marked-up script. The page had been folded into a paper aeroplane.", "copy": "At a quarter past eight I read the official announcement. All passengers from the affected flight had been accounted for. There was no reason to delay onward travel.\n\nAt twenty past, a woman from the airline rang the studio. They’d counted the people who’d boarded. Nobody had counted the people who’d got off before departure, or the staff who’d helped them.\n\nI wrote the correction in red. My producer took it to the duty officer.\n\nThat’s his little boy in the picture, flying it across the studio. I took it out of his hand and read it on air at eleven.\n\nBy then the morning departures board was empty."},
 W01:{"title": "The man in the yellow suit", "source": "Relief on foot", "tag": "Seoul · Day 4", "hint": "A volunteer recognised the yellow suits in a Korean news photograph at the shelter. She used to watch the morning bulletin with her little boy.", "copy": "They’d put a row of white decontamination tents down the middle of an eight-lane road. Men in yellow hazmat suits took people in at one end. At the other they came out in paper slippers, carrying their clothes in clear bags.\n\nThe woman on her knees was asking for her husband. She had his clothes in the bag. They’d come in together at the other end.\n\nThe man with the hose turned off the water to hear her. For a moment we saw his face through the visor.\n\nMy son put his hand on the television.\n\n“Dad.”"},
 W02:{"title": "Full", "source": "Shelter defence", "tag": "Nairobi · Day 7", "hint": "A teacher at the shelter remembered a live report from the stadium in Nairobi. Sini found the same gate on the front page of a Finnish newspaper.", "copy": "From the helicopter you could see people coming in along all four roads. Inside the fence, tents filled every inch of the pitch. Families were sleeping on the steps between the seats.\n\nA soldier climbed a ladder and turned the sign round. CAMP FULL. People at the back kept pushing forward. They couldn’t see it.\n\nLook at the woman pressed up against the wire. That yellow band on her wrist meant she already had a bed inside.\n\nShe’d come out to look for her sister. She thought they’d let her back in."},
 W03:{"title": "The tank at the lights", "source": "Convoy escort", "tag": "Warsaw · Day 10", "hint": "The van driver told Olli about a clip his daughter used to play over and over. A Polish driver in the convoy knew what happened after it ended.", "copy": "Three tanks came down the tram tracks at dawn. The first went straight through a parked car. At the next junction all three stopped for a red light.\n\nFor a day or two it was the funniest thing anybody had seen.\n\nThe longer recording came on the evening news. You could see the commander standing up in the hatch, waving both arms. Behind the tanks, filling the road from one side to the other, were hundreds of people on foot.\n\nA nurse was leading the last residents of a home for the blind across the tram tracks. Each had a hand on the shoulder in front.\n\nWhen the line broke, the man at the back kept walking in the direction he’d been facing. The commander had to climb down and go after him."},
 W04:{"title": "The away team", "source": "Helicopter rescue", "tag": "São Paulo · Day 12", "hint": "A rescued camera operator had worked on a Brazilian football broadcast. His crew stayed on the stadium roof for two days after the match was cancelled.", "copy": "We had the long lenses. The police had a helicopter but nowhere to land. So the director gave each of us a few streets to watch, and we started putting addresses up where the score used to be.\n\nAll across the city, people came out on the roofs waving towels. When a helicopter picked somebody up we put a little football beside the address.\n\nIn this picture there are seventeen footballs.\n\nThat evening my wife rang the studio. She could see our apartment block behind the presenter. Could I turn the camera a little to the left?\n\nI turned the camera until I could see our roof. I knew the man kneeling there with a towel in his hand. He lived upstairs.\n\nI asked him later how long he’d waited after the last helicopter went over.\n\nHe thought they were coming back for him. So did we."},
 W05:{"title": "The President’s chair", "source": "Split rescue", "tag": "Mount Weather, Virginia · Day 16", "hint": "Two evacuees remembered different endings to the same emergency broadcast. A recording from the library’s language class settled it.", "copy": "The last time we saw the President in Washington there were trees moving in the windows behind her. By evening she was speaking from a room at Mount Weather. A flag, a low ceiling, a row of folding chairs.\n\nShe said the government had moved to keep the country running. Federal departments were to tell their surviving staff where to report.\n\nThen she stood up. The camera stayed on.\n\nA young man in shirtsleeves sat in her chair and began reading the names of towns where the water was still safe to drink.\n\nThat’s the part the evening news cut. In our classroom, somebody had taken down the whole list."},
 W06:{"title": "Inside the mountain", "source": "Airborne relief", "tag": "Cheyenne Mountain, Colorado · Day 17", "hint": "A relief team found an old satellite receiver in the school. Its recorder held the last report filed by a television crew travelling with the command staff.", "copy": "They brought the military watch teams in by bus. Civilian officials followed in government cars. At the mouth of the tunnel everybody got out and walked. You could hear the wheels of their little suitcases rattling over the concrete.\n\nThe reporter explained that if headquarters went silent, the people going into the mountain could take over the watch.\n\nA great steel blast door began to swing shut. The cameraman stepped backwards to get the whole thing in the shot.\n\nHis wife told the station later that she’d watched those few seconds a hundred times. She knew he’d been there. She was trying to work out which side he was on."},
 W07:{"title": "The orange line", "source": "Cut the crossing", "tag": "Cairo · Day 19", "hint": "A bridge engineer watched the Cairo footage in a café on the night the army divided the city. He drew the missing half of the picture on a napkin.", "copy": "On television the orange line ran along the Nile. The announcer said the army had closed every crossing. On the west bank the last tanks were backing off the bridges.\n\nThe camera looked down at the water. Thousands of little lights were coming on. Fishing boats, excursion boats, men in rowing boats carrying whole families across.\n\nThe engineer drew a second line, well upstream. That was where the buses had been taking the people who passed inspection.\n\nBoth lines ended at the same railway station."},
 W08:{"title": "Sunset over the runway", "source": "Swarm sweep", "tag": "Dyess Air Force Base, Texas · Day 23", "hint": "After the street cleared, a teenager brought a television into the shelter on a shopping trolley. The screen was cracked. The recording of the American bombers still played.", "copy": "We were having breakfast here in Finland. In Texas the sun was just touching the runway.\n\nA B-1 came through the heat haze with four long flames behind it. The sound reached the reporter halfway through a sentence. By the time we could hear her again, a second bomber was lifting its wheels.\n\nShe said the crews were going out with conventional bombs. The army had lost the roads south. They were trying to keep one way open for the buses.\n\nMy father flew aeroplanes. He made us watch the report again.\n\n“Look at the other end of the runway,” he said.\n\nThere were buses coming in."},
 W09:{"title": "The ice road", "source": "Lifeline", "tag": "Hokkaido · First winter", "hint": "A radio amateur brought out with the relief team had copied a Japanese winter broadcast. His granddaughter translated it for the library.", "copy": "The sea froze around the little harbour. For the first time in months the men could walk out to the supply ship. On the news we watched them coming home across the ice with sacks of rice on children’s sledges.\n\nThe presenter was laughing. Behind her, a sailor on the ship was waving a red coat over his head.\n\nThey went back to the studio. When the harbour came on again, the camera was lying on its side.\n\nYou could see a split sack of rice beside a toppled sledge. Beyond it, coming down off the ship along the path the men had made, were people in bare feet."},
 W10:{"title": "A second sunset", "source": "Big Boy hunt", "tag": "Whiteman Air Force Base, Missouri · Day 30", "hint": "A woman in the all-clear crowd recognised a bomber on the cover of an old magazine. Her son had sent her a photograph taken from the same field that evening.", "copy": "The B-2 is almost edge-on to the camera. For a moment it looks like somebody has taken a pair of scissors and cut a narrow black slit in the sunset.\n\nMy son was one of the last people they let drive through. A police car pulled across the road behind him. He took this picture through the back window.\n\nOn the news they said the strategic bombers had gone up to wait for orders.\n\nI can see his eyes in the glass. He was looking at the people on the other side of the fence.\n\nHe’d promised his wife he’d wait there for her."},
 W11:{"title": "The interpreter", "source": "Four-sector street clearance", "tag": "Offutt Air Force Base, Nebraska · Day 31, morning", "hint": "The last block held a retired radio journalist. She had translated a surviving member of Strategic Command’s watch team for Finnish radio. She read us her original notes.", "copy": "He described the moment the President’s order reached the operations floor. The people who had spent their careers rehearsing a nuclear war stood up to make room for the next watch. Then somebody asked them to stay.\n\nThe first nuclear strikes had been authorised against districts already declared lost to the infected.\n\nI stopped the interview. I thought I’d misunderstood the word “domestic”.\n\nHe asked me how we said it in Finnish. I told him.\n\nHe repeated it back to me, very carefully. Then he asked if he’d pronounced it properly.\n\nI had to go outside for a minute. When I came back, he was still waiting for an answer."},
 W12:{"title": "The first launches", "source": "Four-sector Trace the source", "tag": "Western United States · Day 31, morning", "hint": "A weather observer gave the search team a strip of stills from a television bulletin. His station had received the same pictures from three different news agencies.", "copy": "The first trail rose behind a grain elevator. The second was already high enough to catch the sun. We could hear a woman on the farm telling somebody to get the horses in.\n\nThe television station split the screen. On the left, the missiles climbing out of the American plains. On the right, a Russian newsreader listening to a voice in his earpiece.\n\nFor a little while our own announcer had nothing to say. We could hear him breathing.\n\nThen the Russian took his glasses off and read a statement. His government had been warned in advance. The missiles were coming down inside the country that had launched them.\n\nWhen they went back to the farm, the horses were halfway across the field. The farmer was standing where he’d dropped the bucket. You could still see the oats spilling out."},
 W13:{"title": "Above the waterline", "source": "Helicopter rescue", "tag": "North Atlantic · Day 31, afternoon", "hint": "A Finnish merchant captain handed the flight crew a page from his log. A photograph taken from the bridge shows a black hull in a field of whitecaps.", "copy": "We’d been picking people off pleasure boats for three days. We had nine hundred aboard and a galley built for twenty-two.\n\nThen an American nuclear missile submarine surfaced alongside us. My first thought was that they’d come to take some of the people.\n\nTheir captain wanted the news.\n\nHe’d heard the military broadcasts. He knew about the launches. What he wanted to know was whether there was anybody left in Norfolk, Virginia.\n\nWe had a woman from Norfolk on the bridge within five minutes. He asked her about a particular street. She knew it well.\n\nI gave her the handset and took everybody outside."},
 W14:{"title": "The second sun", "source": "Four-sector Search & destroy", "tag": "Jersey City, looking across the Hudson · Day 31, late afternoon", "hint": "A dockworker gave the search team a print his brother had sent to the family from Jersey City. The news had cropped out the passengers.", "copy": "My brother went down to the river because the radio said there was still a ferry coming out of Manhattan.\n\nMy brother said the flash turned the river white. By the time he got the camera up, he could barely see the tops of the buildings through the ash.\n\nThe news showed just the skyline when the United States confirmed it had used a nuclear weapon on Manhattan.\n\nLook at the faces along the rail. Every one of them is searching the landing for somebody.\n\nThe woman nearest the camera is his wife.\n\nShe’s looking straight at him. He said he had to call her name three times before she knew who he was."},
 W15:{"title": "The receiving end", "source": "Convoy escort", "tag": "Pennsylvania · Day 32", "hint": "Olli found a Finnish newspaper interview in the glovebox of the van. The driver in the photograph had collected passengers from the last Manhattan ferry.", "copy": "We were halfway to Pennsylvania when we heard what they’d done to Manhattan. The passengers made me stop. Everybody got out and stood on the hard shoulder looking east.\n\nAt the reception camp there were floodlights, field hospitals and two lines of soldiers in respirators. They waved us straight through. Our passengers had been examined before they got on the ferry.\n\nBy morning the whole camp was under quarantine.\n\nThe first sick man had arrived on the night shift, in a truck full of folding beds. He’d never been to New York.\n\nFor weeks they’d been drawing circles round the places they thought they could afford to lose."},
 W16:{"title": "The northern lights", "source": "Break the column", "tag": "Finnish coast · Five weeks after the outbreak", "hint": "The last survivors brought out a television repairman’s album. On facing pages he’d put a northern sky and a photograph of the departures board at the station.", "copy": "After the cities burned, the emergency broadcasts said the next explosions would be high above us. Governments were trying to shut down transport across whole regions at once. If nothing moved, they said, the outbreaks could be kept apart.\n\nThe night turned green over the islands. In the shop window, thirty televisions went dark together. The electromagnetic pulses knocked out computers and digital networks. At the railway station every departure froze on the board.\n\nI walked home along the tracks. Out by the paper mill I met a crowd coming the other way. A few had luggage. One man had tied a little red coat to the handle of his suitcase. Every few steps it caught under a wheel. Each time he stopped to shake it out.\n\nA long way behind them, keeping exactly the same pace, came the infected.\n\nIt took me a while to understand why the people with the suitcases never sat down to rest."}
}
const outbreakPages=new Map(Object.entries(outbreak).map(([code,data])=>{
 const id='outbreak-'+code
 return [id,{...data,id,code,section:8}]
}))
const calls='hold lift convoy foot airborne lifeline split cut sweep nest point flush heavy'.split(' ')
const broadcasts='foot hold convoy lift split airborne cut sweep lifeline heavy op op lift op convoy op'.split(' ')
function discovery(game,row,known){
 const order=game.site.order
 if(row.id)return /^[SI]/.test(row.id)?row.id:null
 if(order?.black)return order.black
 if(!order||row.mode!=='Open world')return
 const op=order.op
 if(op&&op.step+1!==op.stops.length)return
 const kind=op?'op':order.profile||order.mode
 const index=op?12+op.stops.length:calls.indexOf(kind)+1
 if(!index)return
 const code='L'+String(index).padStart(2,'0')
 if(!known.has('outbreak-'+code))return code
 const tier=G.orders.difficulty(order,game.site.goals?.length||1)
 // Keep hard broadcasts for hard calls. Prefer the original source.
 const options=broadcasts.map((type,i)=>({type,rank:i<3?1:i<9?2:3,code:'W'+String(i+1).padStart(2,'0')}))
  .filter(b=>b.rank<=tier&&!known.has('outbreak-'+b.code))
  .sort((a,b)=>b.rank-a.rank)
 return (options.find(b=>b.type===kind)||options[0])?.code
}
function journal(game,open=()=>localStorage){
 const {sites,recorder,hangar,campaign:{book}}=game,key=KEY+(hangar.testing?'.test':'')
 const known=new Map(),unread=new Set(),pending=new Set(),probe=new THREE.Vector3()
 let scanAt=0,flushAt=0,place=-1,flight=null,mask=0,dirty=false,local=true
 function learn(id,i=place,announce=true){
  if(known.has(id))return
  known.set(id,sites[i]?i:-1)
  if(id.startsWith('enemy-'))mask|=1<<Number(id.slice(6))
  if(announce){
   unread.add(id)
   if(id.startsWith('enemy-'))pending.add(id)
   if(flight)flight.push(id)
  }
  dirty=true
 }
 function contact(type,announce=true){
  if(!Number.isInteger(type)||type<0||type>=12||mask&(1<<type))return
  const id='enemy-'+type
  if(!known.has(id))learn(id,place,announce)
  else{
   // A previous patrol or interruption may have revealed the page.
   // Require fresh evidence from this flight before showing its card.
   if(announce&&flight&&pending.has(id))flight.push(id)
   mask|=1<<type
  }
 }
 function visit(i,announce=true){
  if(!sites[i])return
  place=i
  learn('area-'+i,i,announce)
 }
 function role(mode,announce=true){
  if(Object.hasOwn(G.notes.missions,mode))learn('job-'+mode,place,announce)
 }
 function crew(d,complete,announce=true){
  if(!d)return
  visit(d.site,announce)
  learn('person-'+d.lead,place,announce)
  role(d.kind==='nest'?'galleries':d.kind==='search'?'nest':d.kind,announce)
  if(complete&&d.id==='F06')learn('story-passenger',place,announce)
  if(complete)learn('story-'+d.id,place,announce)
 }
 function load(){
  for(const id of initial)learn(id,-1,false)
  let data
  try{data=JSON.parse(open().getItem(key)||'null')}catch(e){if(!(e instanceof SyntaxError))local=false}
  if(Array.isArray(data)){
   const valid=G.notes.catalog(game)
   // A first sighting can predate the mission by seconds, or survive a
   // restart. Earlier saves have only an unread flag and flight history.
   const shown=new Set(data.some(a=>Array.isArray(a)&&a.length===3&&a[2]&&String(a[0]).startsWith('enemy-'))?
    recorder.history.read().filter(r=>!!r.testing===!!hangar.testing&&r.result!=='left').flatMap(r=>r.learned||[]):[])
   for(const a of data.slice(0,480)){
    if(!Array.isArray(a))continue
    const [id,i,unseen,queued]=a
    if(typeof id!=='string'||!/^[a-zA-Z0-9-]{1,48}$/.test(id))continue
    if(!valid.has(id)&&!outbreakPages.has(id))continue
    learn(id,Number.isInteger(i)?i:-1,false)
    if(unseen)unread.add(id)
    if(id.startsWith('enemy-')&&(queued??(unseen&&!shown.has(id))))pending.add(id)
   }
  }else{
   // Old reports can prove a contact or a visit. Never infer an entire
   // population from the scheduled waves of a failed or diverted flight.
   for(const r of recorder.history.read().slice().reverse()){
    if(!!r.testing!==!!hangar.testing||r.id&&!book.data.log[r.id])continue
    const i=sites.findIndex(s=>s.location===r.location)
    if(i<0)continue
    visit(i,false)
    role(r.hunt?.mode||Object.keys(G.orders.tasks).find(k=>G.orders.tasks[k].name===r.title),false)
    for(const e of r.events||[]){
     if(e.source==='Walker pair')contact(0,false)
     else if(e.source)contact(G.infected.kinds.findIndex(k=>k[3]===e.source),false)
    }
    if(r.giants)contact(8,false)
   }
  }
  for(const id of Object.keys(book.data.log))crew(book.find(id),true,false)
  for(const code of [...Object.keys(book.data.log),...hangar.bank.data.black||[]]){
   if(outbreak[code])learn('outbreak-'+code,-1,false)
  }
  if(book.data.power)learn('generator',14,false)
  const w=game.watch
  if(w?.stage){
   learn('shore-watch',-1,false)
   if(w.stage===12)learn('shore-list',24,false)
   for(const p of w.posts)if(w.heard.has(p.index)){
    visit(p.index,false)
    learn(p.id,p.index,false)
   }
   if(w.heard.size===w.posts.length)learn('shore-south',54,false)
  }
  if(game.patrol.home.saved&&!game.patrol.home.custom)visit(game.patrol.home.index,false)
  place=-1
  flush()
 }
 function flush(){
  if(!dirty||!local)return
  try{
   open().setItem(key,JSON.stringify([...known].map(([id,i])=>[id,i,+unread.has(id),+pending.has(id)])))
   dirty=false
  }catch{local=false}
 }
 function resetStory(){
  // Restarting the passenger list must not remove place or threat notes.
  for(const id of known.keys())if(id.startsWith('story-')||id.startsWith('shore-')||id==='generator'||id.startsWith('person-')&&!initial.includes(id)){
   known.delete(id);unread.delete(id)
  }
  flight=null;dirty=true;flush()
 }
 function begin(){
  flight=[];scanAt=0
  for(const id of pending)mask&=~(1<<Number(id.slice(6)))
  visit(game.siteIndex)
  const d=game.campaign.run?.d,o=game.site.order
  if(d)crew(d,false)
  else{
   if(o.op)role('search')
   role(o.offense&&o.profile||o.mode)
  }
  if(game.site.frozen)learn('city-ice')
  if(game.site.post)learn('city-ruins')
 }
 function finish(row){
  const won=row.result==='won'
  if(row.structures>0)learn('city-ruins')
  if(won&&row.id&&book.data.log[row.id])crew(book.find(row.id),true)
  for(const id of row.issued||[])learn('medal-'+id)
  const reported=row.result==='won'||row.result==='lost'
  if(won&&flight){
   const code=discovery(game,row,known)
   if(outbreak[code])learn('outbreak-'+code)
  }
  row.learned=priority(flight||[])
  // A journal backlog is never a debrief. Consume only actual sightings.
  if(reported)for(const id of row.learned)if(pending.delete(id))dirty=true
  flight=null
  flush()
 }
 function scan(){
  if(game.t<scanAt)return
  scanAt=game.t+.24
  if(game.practice){
   const {x,y}=game.base
   let near=-1,gap=170**2
   for(let i=0;i<sites.length;i++){
    const s=sites[i],d=(s.x-x)**2+(s.y-y)**2
    if(d<gap){near=i;gap=d}
   }
   place=near
   if(near>=0)visit(near)
  }
  if(game.ice.active)learn('city-ice')
  const camera=game.env.camera
  const visible=(p,h)=>{
   probe.copy(p);probe.z+=h;probe.project(camera)
   return probe.z>=-1&&probe.z<=1&&Math.abs(probe.x)<1&&Math.abs(probe.y)<1
  }
  const op=game.swarm.encounters?.current
  if(op&&(game.practice||op.mission)&&!op.end&&op.age>.8)for(const u of op.units){
   if(u.hp&&(!u.red||u.seen)&&visible(u.p,1.3)){
    if(game.practice)learn('city-relief')
    if(u.red)contact(u.kind==='looter'?10:11)
   }
  }
  const radio=game.swarm.radio,watching=radio?.watching
  if(watching!=null||(mask&1023)!==1023||!known.has('city-canopy')){
   const optics=!game.chase&&(game.sensor===1||game.sensor===2)
   for(const m of game.swarm.mobs){
    if(m.gone||m.hidden>0||m.sinking||m.inside||m.age<.12)continue
    if(m.wall||m.exitAfter&&!game.practice)continue
    if(m.type!==watching&&!m.leaves&&mask&(1<<m.type))continue
    const h=(m.lift||0)+1.2
    if(!visible(m.p,h))continue
    if(m.leaves&&!optics){learn('city-canopy');continue}
    if(m.screened&&!m.leaves)continue
    if(game.world.screened(m.p,h,camera.position))continue
    if(!optics&&game.env.groves?.obscured(m.p,h,camera.position)){learn('city-canopy');continue}
    if(m.type===watching)radio.sighting(m)
    contact(m.type)
   }
  }
  if(dirty&&game.t>flushAt){flush();flushAt=game.t+3}
 }
 function pages(){
  const all=G.notes.catalog(game)
  let preview=false
  try{preview=open().getItem('nightfall.outbreak.preview')==='1'}catch{}
  for(const [id,e] of outbreakPages){
   if(!preview&&!known.has(id))continue
   all.set(id,e.code==='B06'&&!preview&&!known.has('outbreak-S10')?
    {...e,copy:e.copy.split(' It matches the number')[0]}:e)
  }
  return [...all.values()].filter(e=>known.has(e.id)||e.section>=7).map(e=>{
   const at=known.get(e.id)
   if(sites[at]&&(e.section===4||e.section===5)){
    e.where=sites[at].location;e.links=['area-'+at];e.at=at
   }
   return e
  })
 }
 function read(id){
  if(unread.delete(id)){pending.delete(id);dirty=true;flush()}
 }
 function updateBadge(root){
  const n=unread.size
  const b=root.querySelector('[data-act="journal"]')
  if(!b)return
  const span=b.querySelector('sup')
  span.hidden=!n;span.textContent=n||''
  b.setAttribute('aria-label','Journal'+(n?', '+n+' unread entries':''))
 }
 load()
 return {begin,finish,learn,scan,visit,contact,resetStory,pages,read,flush,updateBadge,unread,known,get local(){return local}}
}

const esc=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const sizes={faces:[3,2,'nightfall-people',1],enemy:[4,3,'nightfall-contacts',1],area:[4,3,'',4/3],winter:[4,3,'',4/3],airframe:[2,2,'nightfall-aircraft',4/3]}
function art(entry){
 if(entry.section===8)return '<img class="jr-visual" loading="lazy" alt="" style="--jr-aspect:16/9;object-fit:cover" src="outbreak/'+entry.code+'-thumb.webp">'
 let [type,i]=entry.image
 if(type==='autumn')return '<i class="jr-visual jr-area" style="--jr-aspect:4/3;--jr-url:url(nightfall-theatre-october.jpg);--jr-w:100%;--jr-pos:50% 50%" aria-hidden="true"></i>'
 if(type==='faces'&&i===1)return '<i class="jr-visual jr-faces" style="--jr-aspect:1;--jr-url:url(nightfall-mira.jpg);--jr-w:100%;--jr-pos:50% 50%" aria-hidden="true"></i>'
 if(type==='tern')return '<i class="jr-visual jr-faces" style="--jr-aspect:1;--jr-url:url(nightfall-tern.jpg);--jr-w:100%;--jr-pos:50% 34%" aria-hidden="true"></i>'
 if(type==='mark'){
  const photo=entry.at!=null?art({image:['area',entry.at]}):''
  return '<i class="jr-visual jr-sign" aria-hidden="true">'+photo+G.orders.marker(i,0)+'</i>'
 }
 if(type==='medal')return '<i class="jr-visual jr-medal'+(entry.pending?' pending':'')+'" aria-hidden="true">'+G.merit.ribbon(i)+'</i>'
 let [cols,rows,asset,ratio]=sizes[type]
 if(type==='area'||type==='winter'){asset='nightfall-'+(type==='area'?'sector':'winter')+'-'+Math.floor(i/12);i%=12}
 const left=100*(i%cols)/(cols-1),top=100*Math.floor(i/cols)/(rows-1)
 return '<i class="jr-visual jr-'+type+'" style="--jr-aspect:'+ratio+';--jr-url:url('+asset+'.jpg);--jr-w:'+(cols*100)+'%;--jr-pos:'+left+'% '+top+'%" aria-hidden="true"></i>'
}
function findings(game,record,contactsOnly=false){
 if(contactsOnly&&!record?.learned?.some(id=>id.startsWith('enemy-')))return ''
 if(!record?.learned?.length||!game.journal)return ''
 const entries=new Map(game.journal.pages().map(e=>[e.id,e]))
 const list=priority(record.learned).map(id=>entries.get(id)).filter(e=>e&&e.section!==7)
 if(!list.length)return ''
 const story=list.find(e=>e.section===8)
 if(story&&!contactsOnly){
  const card='<button class="jr-contact" type="button" data-act="findings" data-contact="'+story.id+'">'+art(story)+'<span><small>Outbreak · Open in Journal</small><b>'+esc(story.title)+'</b><span>'+esc(story.hint)+'</span></span><i aria-hidden="true">›</i></button>'
  return card+findings(game,record,true)
 }
 const first=list.filter(e=>e.section===5)
 if(first.length)return first.map(e=>{
  const move=e.stats.find(([key])=>key==='Movement')?.[1]
  const tip=(move?move+'. ':'')+e.hint
  return '<button class="jr-contact" type="button" data-act="findings" data-contact="'+e.id+'" aria-label="New enemy · '+esc(e.title)+' · Open Journal">'+art(e)+'<span><small>New enemy &nbsp; / &nbsp; Journal</small><b>'+esc(e.title)+'</b><span>'+esc(tip)+'</span></span><i aria-hidden="true">›</i></button>'
 }).join('')
 if(contactsOnly)return ''
 const e=list[0],n=list.length-1
 const tag=e.section===0?'Story updated':'Journal updated'
 const hint=e.section===1?e.tag:e.section===4?e.tag:'Open the journal'
 return '<button class="jr-find" type="button" data-act="findings">'+art(e)+'<span><small>'+tag+(n?' &nbsp;·&nbsp; +'+n+' more':'')+'</small><b>'+esc(e.title)+'</b><span>'+esc(hint)+'</span></span><i aria-hidden="true">›</i></button>'
}
function open(game,root,flightIds,area=null,entry=null){
 if(root.querySelector('#nf-journal'))return
 const store=game.journal,all=store.pages(),titles=[...G.notes.titles,'Outbreak']
 const tabs=[0,8,1,2,3,4,5,6,7]
 const flight=Array.isArray(flightIds)&&flightIds.length>0
 const ids=flight?priority(flightIds):priority([...store.unread].reverse())
 const byId=new Map(all.map(e=>[e.id,e])),special=ids.map(id=>byId.get(id)).filter(Boolean)
 const dialog=document.createElement('dialog'),previous=document.activeElement
 dialog.id='nf-journal';dialog.setAttribute('aria-labelledby','jr-heading')
 dialog.innerHTML=`<div class="jr-head">
   <div><span class="jr-kicker">BRAVO TWO &nbsp; / &nbsp; OH-CAD${game.hangar.testing?' &nbsp; / &nbsp; TEST':''}</span><h2 id="jr-heading">Journal</h2></div>
   <div class="jr-tools">${game.isTitle&&game.campaign.book.completed()?'<button type="button" data-roster>Passenger list</button>':''}${game.isTitle?'<button type="button" data-opening aria-label="Replay intro">▶ &nbsp; Replay intro</button>':''}<button type="button" data-list="-1" ${special.length?'':'hidden'}>${flight?'This flight':'Unread'} <b>${special.length}</b></button>
   <button type="button" class="jr-close" data-close aria-label="Close journal" autofocus>×</button></div></div>
  <div class="jr-tabs" role="navigation" aria-label="Journal sections">${tabs.map(i=>'<button type="button" data-list="'+i+'">'+titles[i]+'<sup></sup></button>').join('')}</div>
  <div class="jr-body"><div class="jr-rail"><div class="jr-tally"></div><div class="jr-list"></div></div>
    <article tabindex="0" aria-label="Entry"></article></div>`
 const $=q=>dialog.querySelector(q),article=$('article'),list=$('.jr-list')
 const lastByGroup=new Map()
 let active=null,group=byId.get(entry)?.section===8?8:area!=null?3:flight&&special.length?-1:0,rows=[],stop=null,target=null
 const has=(id)=>byId.has(id)
 function sync(){
  store.updateBadge(root)
  for(const a of dialog.querySelectorAll('.jr-tabs button')){
   const i=+a.dataset.list
   a.querySelector('sup').hidden=!all.some(e=>e.section===i&&store.unread.has(e.id))
  }
 }
 function stopClip(){
  stop?.();stop=null
  const b=$('[data-voice]')
  if(b){b.innerHTML='<i aria-hidden="true">▶</i> Play call';b.setAttribute('aria-pressed','false')}
 }
 function play(){
  if(stop){stopClip();return}
  const b=$('[data-voice]')
  if(!b||!active?.clip)return
  game.ui.board.quiet()
  if(!game.sound.enabled){b.textContent='Audio off';return}
  game.sound.init()
  b.innerHTML='<i aria-hidden="true">■</i> Stop call';b.setAttribute('aria-pressed','true')
  stop=G.board.recording(game,null,[active.clip],stopClip)
 }
 function pick(id,focus=false){
  stopClip()
  const e=active=byId.get(id)
  if(!e)return
  store.read(id);sync();lastByGroup.set(group,id)
  for(const b of list.querySelectorAll('button')){
   const on=b.dataset.id===id
   b.setAttribute('aria-current',String(on))
   b.querySelector('sup').hidden=!store.unread.has(b.dataset.id)
   if(on){
    if(focus)b.focus({preventScroll:true})
    b.scrollIntoView({block:'nearest',inline:'nearest'})
   }
  }
  if(e.section===8){
   article.dataset.section=8
   article.innerHTML='<div class="jr-kicker">'+esc(e.tag)+'</div><h3>'+esc(e.title)+'</h3>'+
    '<img class="jr-still" src="outbreak/'+e.code+'.webp" alt="'+esc(e.title)+'">'+
    e.copy.split('\n\n').map(p=>'<p>'+esc(p)+'</p>').join('')+
    '<div class="jr-note"><small>'+esc(e.source)+'</small><span>'+esc(e.hint)+'</span></div>'
   article.scrollTop=0
   return
  }
  const links=(e.links||[]).filter(has)
  const map=game.isTitle&&e.section===3?'<button data-map type="button">Show on map <span>↗</span></button>':''
  const file=G.manifest.catalog[e.clip]
  const voice=file&&G.transmissions[5]?.[file.clip]
  const extra=e.where?'First contact &nbsp; / &nbsp; '+esc(e.where):e.section===6?'Current loadout':e.section===1?'From the crew album':e.section===3?'Aerial survey':''
  const note=e.quote?'“'+esc(e.hint)+'”':esc(e.hint)
  article.dataset.section=e.section
  article.innerHTML=`<div class="jr-entry">
   <div class="jr-photo">${art(e)}${extra?'<small>'+extra+'</small>':''}</div>
   <div class="jr-heading"><div class="jr-kicker">${esc(e.tag)}</div><h3>${esc(e.title)}</h3>
   ${e.stats.length?'<dl>'+e.stats.map(([name,value])=>'<div><dt>'+esc(name)+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl>':''}</div></div>
   <p>${esc(e.copy)}</p>
   <div class="jr-note${e.quote?' voice':''}">${e.quote?'<small>Radio transcript</small>':'<small>'+(e.section===7?'Eligibility':e.section===1?'Radio note':'Crew note')+'</small>'}
   <span>${note}</span></div>
   ${links.length||voice||map?'<div class="jr-links">'+map+
    (voice?'<button type="button" data-voice aria-pressed="false"><i aria-hidden="true">▶</i> Play call</button>':'')+
    links.map(k=>'<button type="button" data-link="'+esc(k)+'">'+esc(byId.get(k).title)+' <span>↗</span></button>').join('')+'</div>':''}
   ${!store.local?'<p class="jr-warning">Storage unavailable. New notes will last for this session.</p>':''}`
  article.scrollTop=0
 }
 function show(i,id){
  group=i;stopClip()
  rows=i<0?special:all.filter(e=>e.section===i)
  const label=i<0?(flight?'This flight':'Unread'):titles[i]
  for(const tab of dialog.querySelectorAll('[data-list]')){
   tab.setAttribute('aria-pressed',String(group===+tab.dataset.list))
   if(group>=0&&group===+tab.dataset.list)tab.scrollIntoView({block:'nearest',inline:'nearest'})
  }
  const tally=i===8?rows.length+' / '+outbreakPages.size:i===7?rows.filter(e=>!e.pending).length+' / '+rows.length:i===3?rows.length+' / '+game.sites.length:rows.length
  $('.jr-tally').innerHTML='<span>'+label+'</span><b>'+tally+'</b>'
  list.innerHTML=rows.map(e=>'<button type="button" data-id="'+esc(e.id)+'">'+art(e)+'<span><b>'+esc(e.title)+'</b><small>'+esc(e.tag)+'</small></span><sup aria-label="Unread"></sup></button>').join('')
  list.scrollTop=0
  if(rows.length){
   pick(id||lastByGroup.get(i)||rows.find(e=>store.unread.has(e.id))?.id||rows[0].id)
  }else{
   sync();active=null
   delete article.dataset.section
   if(i===8){
    article.innerHTML='<div class="jr-empty"><span class="jr-kicker">Outbreak</span><h3>Before Aava</h3><p>Complete side missions on the world map to recover photographs and accounts of the outbreak. Black operations reveal what happened on Day Zero.</p></div>'
    return
   }
   const info=['','','','Fly over a location or take a call there','Start a mission','Identify a hostile contact in flight'][i]
   article.innerHTML='<div class="jr-empty"><span class="jr-kicker">Field notes</span><h3>'+label+'</h3><p>'+info+' to add your first entry.</p></div>'
  }
 }
 dialog.addEventListener('click',ev=>{
  ev.stopPropagation()
  const b=ev.target.closest('button')
  if(!b)return
  if(b.hasAttribute('data-roster')){target='roster';dialog.close();return}
  if(b.hasAttribute('data-opening')){
   stopClip();dialog.close();game.opening.play()
  }
  else if(b.hasAttribute('data-close'))dialog.close()
  else if(b.hasAttribute('data-voice'))play()
  else if(b.hasAttribute('data-map')){target=active.image[1];dialog.close()}
  else if(b.dataset.list)show(+b.dataset.list)
  else if(b.dataset.id)pick(b.dataset.id)
  else if(has(b.dataset.link))show(byId.get(b.dataset.link).section,b.dataset.link)
 })
 dialog.addEventListener('keydown',e=>{
  e.stopPropagation()
  if(e.ctrlKey||e.altKey||e.metaKey||e.key==='Tab')return
  const dir=e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0
  if(e.key.toLowerCase()==='j'&&!e.repeat){e.preventDefault();dialog.close()}
  if(dir&&active&&e.target!==article){
   e.preventDefault();pick(rows[(rows.indexOf(active)+dir+rows.length)%rows.length].id,true)
  }
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.preventDefault()
   show(tabs[(tabs.indexOf(group)+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length])
   $('[data-list="'+group+'"]').focus({preventScroll:true})
  }
 })
 dialog.addEventListener('close',()=>{
  stopClip();dialog.remove();store.flush();store.updateBadge(root)
  if(previous?.isConnected)previous.focus({preventScroll:true})
  if(target==='roster')game.action('roster')
  else if(target!=null)game.action('journal-map',target)
 },{once:true})
 root.append(dialog);dialog.showModal();show(group,area!=null?'area-'+area:byId.has(entry)?entry:undefined)
}

const css=`
/* Show the first contact before accuracy and medals, including on a loss. */
#nf #nf-modal button.jr-contact{display:flex;box-sizing:border-box;align-items:center;width:100%;margin:12px 0 0;padding:10px;gap:14px;min-height:0;white-space:normal;text-align:left;text-transform:none;text-shadow:none;letter-spacing:0;border:1px solid #e6ad745a;border-left:3px solid #f6bd7f;background:linear-gradient(112deg,#67483a50,#d9926004);color:#f5f6ef;cursor:pointer}
#nf #nf-modal button.jr-contact:is(:hover,:focus-visible){background-color:#b687652a;border-color:#ffc471}
#nf #nf-modal .jr-contact .jr-visual{width:clamp(72px,10vh,99px);background:#10232d}
#nf #nf-modal .jr-contact>span{display:flex;flex-direction:column;flex:1;align-items:flex-start;gap:4px;line-height:1.18}
#nf #nf-modal .jr-contact small{color:#ffd097;font:650 11px/1.26 var(--mono);letter-spacing:.08em;text-transform:uppercase}
#nf #nf-modal .jr-contact b{font:740 21px/1.05 -apple-system,Helvetica,Arial}
#nf #nf-modal .jr-contact>span span{font:500 14px/1.29 -apple-system,Helvetica,Arial;color:#d1dfe2}
#nf #nf-modal .jr-contact>i:last-child{font:400 25px/1 Helvetica,sans-serif;color:#f5c984;margin-left:auto}
#nf #nf-modal .rw-panel:has(.jr-contact) .rw-body{padding-bottom:4px}
#nf #nf-modal .rw-panel .jr-contact{margin-bottom:14px}
@media (max-height:650px),(max-width:980px){
 #nf #nf-modal button.jr-contact{gap:9px;padding:7px;margin:6px 0 0}
 #nf #nf-modal .jr-contact .jr-visual{width:64px}
 #nf #nf-modal .jr-contact b{font-size:17px}
 #nf #nf-modal .jr-contact small{font-size:10px}
 #nf #nf-modal .jr-contact>span span{font-size:12px}
 #nf #nf-modal .rw-panel .jr-contact{margin-bottom:7px}
}
@media (max-height:420px) and (orientation:landscape){
 #nf #nf-modal .rw-panel:has(.jr-contact) .rw-body{padding:5px 0}
 #nf #nf-modal .rw-panel:has(.jr-contact) .rw-picture{width:min(27%,29vh)}
 #nf #nf-modal .rw-panel:has(.jr-contact) .rw-picture b{display:none}
 #nf #nf-modal .rw-panel:has(.jr-contact) .rw-bottom{padding:6px 0}
 #nf #nf-modal .jr-contact>span{gap:2px}
 #nf #nf-modal .jr-contact .jr-visual{width:52px}
}
#nf [data-act="journal"] sup{display:inline-flex;align-items:center;justify-content:center;min-width:19px;height:19px;padding:0 4px;color:#0b1821;background:#ffcd83;font:bold 11px var(--mono);border-radius:11px}
#nf .jr-visual{display:block;position:relative;flex:none;width:100%;aspect-ratio:var(--jr-aspect,1);overflow:hidden;background:#162932}
#nf .jr-visual::before{content:"";position:absolute;inset:0;background:var(--jr-url,none) no-repeat var(--jr-pos,center)/var(--jr-w,100%) auto;transform:scale(1.02)}
#nf .jr-medal,#nf .jr-sign{display:grid;place-items:center;background:radial-gradient(ellipse at 50% 40%,#203f4b,#08141c 79%)}
#nf .jr-medal .nf-ribbon{width:60%;position:relative}
#nf .jr-medal.pending .nf-ribbon{filter:saturate(.34) brightness(.78)}
#nf .jr-sign>.jr-area{position:absolute;inset:0;aspect-ratio:auto;height:100%;opacity:.42}
#nf .jr-sign svg{position:relative;width:55%;height:auto;color:#ffdd99;filter:drop-shadow(0 1px 3px #010811)}
#nf #nf-journal .jr-photo>.jr-sign:has(.jr-area){aspect-ratio:4/3}
#nf #nf-journal .jr-photo>.jr-sign:has(.jr-area) svg{width:34%}
#nf #nf-journal .jr-list .jr-sign .jr-area,#nf .jr-find .jr-sign .jr-area{width:100%;transform:scaleX(1.35)}
#nf .nf-analysis button.jr-find{display:flex;width:100%;text-align:left;justify-content:flex-start;gap:14px;padding:10px 12px 10px 10px;margin-top:12px;background:#a0e3ce0d;border:1px solid #91c7c24f;white-space:normal;min-height:0}
#nf .nf-analysis button.jr-find:hover{background:#96efce14;border-color:#ffc471}
#nf .jr-find .jr-visual{width:58px}
#nf .jr-find>span{display:flex;flex-direction:column;gap:3px;min-width:0}
#nf .jr-find small,#nf #nf-journal .jr-kicker,#nf #nf-journal .jr-tally,#nf #nf-journal dt,#nf #nf-journal .jr-note small,#nf #nf-journal .jr-photo small{color:#a7dfd7;font:650 11px/1.26 var(--mono);text-transform:uppercase;letter-spacing:.085em}
#nf .jr-find>span b{color:#f5f6ef;font-size:17px}
#nf .jr-find>span span{font-size:13px;font-weight:450;line-height:1.28;color:#c5d5da}
#nf .jr-find>i:last-child{font:400 25px/1 Helvetica,sans-serif;color:#f5c984;margin-left:auto}
#nf #nf-journal{--jr-line:#92c4cf36;--jr-gold:#ffcf8a;--jr-muted:#a2b9c3;--jr-blue:#8be2d7;--jr-space:clamp(22px,2.4vw,36px);
 --jr-max:min(96vw,calc(100vw - var(--safe-l) - var(--safe-r) - 16px));width:min(var(--jr-max),1170px);max-width:var(--jr-max);height:min(91dvh,795px);max-height:calc(100dvh - var(--safe-t) - var(--safe-b) - 16px);color-scheme:dark;pointer-events:auto;
 box-sizing:border-box;position:fixed;inset:0;color:#f4f4ec;background:#091822;margin:auto;border:1px solid #4d6973;border-top:2px solid #e8c287;box-shadow:0 24px 96px #000b;padding:0;text-shadow:none;text-transform:none;text-align:left;letter-spacing:0;font:500 15px/1.42 'Helvetica Neue',Helvetica,Arial,sans-serif;overflow:hidden}
#nf #nf-journal[open]{display:flex;flex-direction:column}
#nf #nf-journal *{box-sizing:border-box}
#nf #nf-journal::backdrop{background:#020a10bb;backdrop-filter:blur(8px)}
#nf #nf-journal :focus-visible{outline:2px solid var(--jr-gold);outline-offset:-3px}
#nf #nf-journal :is(h2,h3,p,dl,dd){margin:0}
#nf #nf-journal .jr-head{display:flex;flex:none;justify-content:space-between;align-items:center;padding:20px var(--jr-space) 9px;background:linear-gradient(115deg,#182e38,#08151e)}
#nf #nf-journal .jr-head .jr-kicker{display:block;letter-spacing:.16em;color:var(--jr-gold)}
#nf #nf-journal h2{color:#fff7e6;font-size:36px;line-height:1.1;letter-spacing:-.043em;font-weight:750;margin-top:4px}
#nf #nf-journal .jr-tools{display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:center;gap:22px}
#nf #nf-journal .jr-tools button{border:1px solid var(--jr-line);padding:10px 13px;font-size:13px;font-weight:650;min-height:38px}
#nf #nf-journal .jr-tools [data-opening]{border-color:#e6bc7894;background:#e6bc7818;color:#ffdc9b;white-space:nowrap}
#nf #nf-journal .jr-tools [data-opening]:is(:focus-visible,:hover){background:#ffda92;color:#081822}
#nf #nf-journal .jr-tools b{color:var(--jr-gold);font:700 13px var(--mono)}
#nf #nf-journal .jr-tools button[aria-pressed=true]{border-color:#e4bd7e;color:var(--jr-gold)}
#nf #nf-journal .jr-tools .jr-close{border-color:transparent;font:400 30px/.85 Arial;padding:0;width:40px;height:40px}
#nf #nf-journal .jr-close:hover{border-color:var(--jr-line)}
#nf #nf-journal .jr-tabs{display:flex;align-items:stretch;justify-content:space-between;border-bottom:1px solid var(--jr-line);padding:0 calc(var(--jr-space) - 6px);gap:10px;overflow-x:auto;background:linear-gradient(115deg,#182e38,#08151e);flex:none;touch-action:pan-x;scrollbar-width:none}
#nf #nf-journal .jr-tabs button{position:relative;white-space:nowrap;min-height:52px;color:#b5c8cf;padding:0 clamp(5px,1vw,15px);font-size:15px;line-height:1.2;font-weight:650;border-bottom:3px solid transparent;letter-spacing:-.018em}
#nf #nf-journal .jr-tabs button[aria-pressed=true]{color:var(--jr-gold);border-color:var(--jr-gold)}
#nf #nf-journal .jr-tabs button:hover{color:white}
#nf #nf-journal sup{background:#ffc877;border-radius:50%;width:6px;min-width:6px;height:6px}
#nf #nf-journal .jr-tabs sup{position:absolute;right:2px;top:11px}
#nf #nf-journal .jr-body{display:grid;min-height:0;flex:1;grid-template-columns:clamp(235px,28vw,325px) minmax(0,1fr)}
#nf #nf-journal .jr-rail{display:flex;flex-direction:column;min-height:0;border-right:1px solid var(--jr-line);background:#081620}
#nf #nf-journal .jr-tally{flex:none;padding:17px 20px;display:flex;justify-content:space-between;align-items:center;color:var(--jr-muted);border-bottom:1px solid var(--jr-line)}
#nf #nf-journal .jr-tally b{color:#d6e5e6}
#nf #nf-journal .jr-list,#nf #nf-journal article{overflow-y:auto;overflow-x:hidden;min-width:0;min-height:0;scrollbar-color:#50646c transparent;scrollbar-width:thin;touch-action:pan-y;overscroll-behavior:contain}
#nf #nf-journal .jr-list button{position:relative;min-width:0;width:100%;white-space:normal;justify-content:flex-start;padding:12px 17px;gap:13px;line-height:1.3;text-align:left;border-bottom:1px solid #acc6ca1c}
#nf #nf-journal .jr-list .jr-visual{width:55px}
#nf #nf-journal .jr-list button>span{display:flex;white-space:normal;flex:1;flex-direction:column;min-width:0;gap:3px;overflow-wrap:anywhere}
#nf #nf-journal .jr-list button small{color:var(--jr-muted);font-size:12px}
#nf #nf-journal .jr-list button b{font-size:15px;line-height:1.2;letter-spacing:-.02em;color:#e4efed}
#nf #nf-journal .jr-list button:hover{background:#132834}
#nf #nf-journal .jr-list button[aria-current=true]{background:linear-gradient(90deg,#314349,#172e3b);box-shadow:inset 3px 0 var(--jr-gold)}
#nf #nf-journal .jr-list button[aria-current=true] b{color:#ffe0a6}
#nf #nf-journal .jr-list sup{margin-left:auto}
#nf #nf-journal article{padding:var(--jr-space);background:radial-gradient(ellipse at 2% 0%,#1d3540,transparent 65%),#0c1d27}
#nf #nf-journal .jr-entry{display:grid;grid-template-columns:min(38%,280px) 1fr;align-items:center;gap:clamp(20px,2.3vw,34px);margin-bottom:clamp(16px,2.8vh,29px)}
#nf #nf-journal .jr-photo{display:flex;flex-direction:column;gap:11px;min-width:0}
#nf #nf-journal .jr-photo .jr-visual{box-shadow:0 9px 22px #0003,0 0 0 1px var(--jr-line)}
#nf #nf-journal .jr-photo .jr-faces{transform:rotate(-1.3deg);border:6px solid #dfdac9;border-bottom-width:15px;aspect-ratio:.96;box-shadow:0 9px 29px #03090ec7}
#nf #nf-journal .jr-photo .jr-faces::before{transform:scale(1.059)}
#nf #nf-journal .jr-photo .jr-enemy::after{content:'';position:absolute;inset:0;box-shadow:inset 0 0 0 2px #e8d49f;clip-path:polygon(0 0,14% 0,14% 14%,86% 14%,86% 0,100% 0,100% 14%,86% 14%,86% 86%,100% 86%,100% 100%,86% 100%,86% 86%,14% 86%,14% 100%,0 100%,0 86%,14% 86%,14% 14%,0 14%)}
#nf #nf-journal .jr-photo small{font-size:10px;color:var(--jr-muted);line-height:1.4;overflow-wrap:anywhere}
#nf #nf-journal h3{margin:8px 0 0;font:750 clamp(28px,3.2vw,46px)/1.01 'Helvetica Neue',Helvetica,sans-serif;letter-spacing:-.048em;text-wrap:balance;overflow-wrap:anywhere}
#nf #nf-journal .jr-heading{min-width:0}
#nf #nf-journal .jr-kicker{color:var(--jr-gold)}
#nf #nf-journal dl{margin-top:20px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:17px}
#nf #nf-journal dl>div{border-top:1px solid var(--jr-line);padding:10px 0 9px}
#nf #nf-journal dt{font-size:10px;color:#95afb9}
#nf #nf-journal dd{margin-top:4px;font-size:15px;line-height:1.22;color:#e8f4f2;overflow-wrap:anywhere}
#nf #nf-journal p{font-size:clamp(15px,1.26vw,19px);font-weight:400;line-height:1.48;text-wrap:pretty;letter-spacing:-.011em;color:#dce7e9;max-width:74ch}
#nf #nf-journal .jr-note{display:flex;align-items:start;gap:18px;margin-top:20px;padding:15px 19px;background:#0a141e85;border-left:2px solid #75c4bb;color:#f0f3f1;font-size:clamp(14px,1.15vw,17px)}
#nf #nf-journal .jr-note small{flex:none;padding-top:4px}
#nf #nf-journal .jr-note.voice{border-color:#ffce85;font:500 18px/1.42 system-ui,sans-serif;color:#f7d8a8}
#nf #nf-journal .jr-links{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px}
#nf #nf-journal .jr-links button{border:1px solid var(--jr-line);padding:10px 15px;font-size:13px;font-weight:650;min-height:38px;line-height:1.2}
#nf #nf-journal .jr-links span{color:var(--jr-blue)}
#nf #nf-journal [data-voice],#nf #nf-journal [data-map]{color:var(--jr-gold)}
#nf #nf-journal [data-voice] i{font-style:normal;font-size:11px}
#nf #nf-journal .jr-empty{margin-top:10%}
#nf #nf-journal .jr-empty p{margin-top:20px}
#nf #nf-journal .jr-warning{font:12px var(--mono);margin-top:18px;color:#ffd9ac}
@media(max-height:780px),(max-width:970px){
 #nf #nf-journal{--jr-space:20px;height:94dvh}
 #nf #nf-journal .jr-head{padding:10px 20px 4px}
 #nf #nf-journal h2{font-size:27px}
 #nf #nf-journal .jr-tabs{gap:4px;padding:0 12px}
 #nf #nf-journal .jr-tabs button{min-height:43px;padding:0 8px;font-size:13px}
 #nf #nf-journal .jr-tabs sup{width:5px;height:5px;min-width:5px;right:1px;top:7px}
 #nf #nf-journal .jr-list button{padding:11px 13px;gap:10px}
 #nf #nf-journal .jr-list button b{font-size:14px}
 #nf #nf-journal .jr-list .jr-visual{width:45px}
 #nf #nf-journal h3{font-size:clamp(23px,3vw,34px);margin-top:5px}
 #nf #nf-journal .jr-tally{padding:11px 14px}
 #nf #nf-journal dl{margin-top:12px}
 #nf #nf-journal dl>div{padding:7px 0}
 #nf #nf-journal dd{font-size:13px}
 #nf #nf-journal p{font-size:15px}
 #nf #nf-journal .jr-note{margin-top:12px;padding:12px;font-size:14px}
 #nf #nf-journal .jr-links{margin-top:12px}
 #nf #nf-journal .jr-entry{margin-bottom:16px;grid-template-columns:min(38%,235px) 1fr}
 #nf #nf-modal .nf-analysis button.jr-find{padding:7px 9px;margin:6px 0 0;gap:10px}
 #nf .jr-find .jr-visual{width:45px}
 #nf .jr-find small{font-size:10px}
 #nf .jr-find>span b{font-size:15px}
 #nf .jr-find>span span{font-size:12px}
}
@media(max-width:850px){
 #nf .nf-foot .nf-row{gap:12px}
 #nf .nf-foot .nf-record{display:none}
}
@media(max-width:740px),(max-height:490px){
 #nf #nf-journal{--jr-space:12px;--jr-max:calc(100vw - var(--safe-r) - var(--safe-l) - 12px);max-height:calc(100dvh - var(--safe-t) - var(--safe-b) - 8px);height:99dvh}
 #nf #nf-journal .jr-head{padding:3px 12px 0}
 #nf #nf-journal h2{font-size:22px;margin-top:0}
 #nf #nf-journal .jr-tools{gap:8px}
 #nf #nf-journal .jr-tools button{min-height:31px;height:31px;padding:6px 10px;font-size:12px}
 #nf #nf-journal .jr-tools .jr-close{width:32px;height:32px;font-size:25px;padding:0}
 #nf #nf-journal .jr-head .jr-kicker{display:none}
 #nf #nf-journal .jr-tabs{gap:0;padding:0 6px}
 #nf #nf-journal .jr-tabs button{font-size:clamp(10px,1.95vw,13px);padding:0 5px;min-height:34px;border-bottom-width:2px}
 #nf #nf-journal .jr-tabs sup{top:3px;right:1px;width:4px;height:4px;min-width:4px}
 #nf #nf-journal .jr-body{grid-template-columns:clamp(142px,26vw,228px) minmax(0,1fr)}
 #nf #nf-journal .jr-list button{gap:8px;padding:7px 9px;min-height:49px}
 #nf #nf-journal .jr-list button small{font-size:10px;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}
 #nf #nf-journal .jr-list button b{font-size:12px}
 #nf #nf-journal .jr-list .jr-visual{width:34px}
 #nf #nf-journal .jr-tally{padding:7px 10px;font-size:9px}
 #nf #nf-journal .jr-kicker,#nf #nf-journal .jr-photo small,#nf #nf-journal dt,#nf #nf-journal .jr-note small{font-size:9px;letter-spacing:.04em}
 #nf #nf-journal .jr-entry{margin-bottom:8px;gap:13px;grid-template-columns:min(33%,160px) 1fr}
 #nf #nf-journal .jr-photo{gap:6px}
 #nf #nf-journal .jr-photo .jr-faces{border-width:3px;border-bottom-width:7px}
 #nf #nf-journal h3{font-size:22px}
 #nf #nf-journal dl{margin-top:7px;column-gap:8px}
 #nf #nf-journal dl>div{padding:4px 0}
 #nf #nf-journal dd{font-size:12px;line-height:1.13;margin-top:2px}
 #nf #nf-journal p{font-size:13px;line-height:1.34}
 #nf #nf-journal .jr-note,#nf #nf-journal .jr-note.voice{font-size:13px;line-height:1.3;gap:9px;margin-top:9px;padding:8px 10px}
 #nf #nf-journal .jr-note small{padding-top:2px}
 #nf #nf-journal .jr-links{margin-top:9px}
 #nf #nf-journal .jr-links button{min-height:34px;padding:7px 12px;font-size:12px}
 #nf .jr-find .jr-visual{width:40px}
}
@media(max-width:640px){
 #nf #nf-intro .nf-foot>.nf-row:first-child{gap:7px;justify-content:space-between}
 #nf #nf-intro .nf-foot button{font-size:11px}
 #nf #nf-intro .nf-foot .nf-reference{gap:4px;padding:0 6px}
 #nf #nf-intro .nf-foot button svg{width:16px}
}
@media(max-width:530px){
 #nf #nf-intro .nf-foot button svg{display:none}
 #nf #nf-intro .nf-foot .nf-row{flex-wrap:wrap}
 #nf #nf-journal .jr-body{grid-template-columns:1fr;grid-template-rows:auto minmax(0,1fr)}
 #nf #nf-journal .jr-tally{display:none}
 #nf #nf-journal .jr-list{display:flex;flex-direction:row;overflow-x:auto;touch-action:pan-x}
 #nf #nf-journal .jr-list button{flex:none;width:163px}
 #nf #nf-journal .jr-tabs button{font-size:12px;padding:0 7px}
}
#nf #nf-journal .jr-still{display:block;width:100%;height:auto;margin:16px 0;border:1px solid var(--jr-line)}
#nf #nf-journal article[data-section="8"] p{margin:0 auto 1em;line-height:1.55}
`
G.journal={create:journal,open,findings,css}
})(window.Nightfall ||= {})
