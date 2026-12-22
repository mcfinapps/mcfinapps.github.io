// Nightfall · the recording sheet and the in-game captions share this
// script. Run "node gunship-calls.js" to export the additional TSV.
// IDs 000–235 are the existing radio bank. Keep recorded numbers stable.
;(function(G){
'use strict'
const start=236,lines=[],keys={}
function add(key,speaker,text){
 const id=start+lines.length
 lines.push([speaker,text])
 ;(keys[key]||=[]).push(id)
}
const hours=['twelve','one','two','three','four','five','six','seven','eight','nine','ten','eleven']
// Each line is a complete take. In particular there is no audible join
// between an operator's contact name and their clock bearing.
const calls=[
 ["Slow walker, @.", "I've got a walker at @.", "Walker at @. Just one."],
 ["Runner, @!","Runner at @. He's moving fast.","Eyes on a runner, @."],
 ["Jumper, @.","I've got a jumper at @.","Jumper at @. Keep eyes on him."],
 ["Swarm at @!","Large group, @. That's a swarm.","Swarm, @. They're packed tight."],
 ["Brute at @.","I've got a brute, @.","Brute, @. He can take a hit."],
 ["Volatile, @.","Got a volatile at @.","Volatile at @. Watch the blast."],
 ["Crawler, @.","Low to the ground. Crawler at @.","Crawler at @."],
 ["Plated contact, @.","I've got a plated one at @.","Plated, @. Watch the armor."],
 ["Big Boy, @! Take him first!","Big Boy at @. Don't let him through.","Eyes on Big Boy, @. Priority target."],
 ["Leaper at @!","Leaper, @. Watch that stride.","I've got a leaper at @. Take him."],
 ["Slow walkers, @.","Walkers at @. Moving together.","Group of slow walkers, @."],
 ["Multiple runners at @. Focus fire!","Runners, @! They're closing fast.","I've got runners at @. Cut them off."],
 ["Jumpers at @. Keep them in sight.","Multiple jumpers, @!","Jumpers, @. Watch the rooftops."],
 ["Multiple leapers at @!","Leapers at @. Priority targets.","Leapers, @. Catch them on landing."]
]
for(let i=0;i<calls.length;i++)for(let h=0;h<12;h++){
 const k=(i+h+Math.floor(h/3))%3
 add('clock'+i,(h+i)%3===1?2:1,calls[i][k].replace('@',hours[h]+" o'clock"))
}
const cues={
 pair:[
  [0,"We can hold one walker. A pair at the door costs us a civilian."],
  [1,"One walker won't get in. Stop the second one reaching that door."],
  [0,"We've got one at the door. Keep his buddy off us."]],
 runner:[
  [1,"Runners first. We lose two people if one gets through."],
  [0,"See that runner? He'll take two of us if he gets inside."]],
 roof:[
  [2,"Jumper's on the roof. He's holding still. Take the shot."],
  [1,"Jumper on the roof. He's worth two lives. Catch him before he moves."],
  [1,"Roof jumper's stopped. You've got a window."]],
 bound:[
  [1,"Leapers take three at a time. Watch where they land."],
  [2,"That leaper's in the street. Let him land, then lead him."],
  [0,"One leaper through and we lose three people."]],
 giant:[
  [1,"Big Boy can level a shelter. One direct hit with the one twenty."],
  [2,"Big Boy. Make it a direct hit. Splash won't stop him."],
  [0,"That's Big Boy! If he gets here, we lose the whole building."]],
 heavyBusy:[
  [2,"Heavy gun's loading. Put three good forties into Big Boy."],
  [1,"Big Boy's still up. Switch to the forty. Three direct hits."],
  [2,"Don't wait on the loader. Use the forty on Big Boy."]],
 giantHit:[
  [1,"Big Boy's still moving. Get the next one right on him."],
  [2,"You've got his attention. Keep it on target."],
  [1,"Near miss on Big Boy. You need a direct hit."]],
 giantDown:[
  [1,"Big Boy's down. Back to the streets."],
  [2,"That's it. Big Boy's finished."],
  [1,"Good hit. Big Boy is down. Check the flanks."]],
 lead:[
  [1,"You're hitting where they were. Aim a little farther ahead."],
  [2,"See that splash behind them? Give them more lead."],
  [1,"Watch the flight time. Put the next round in front of them."],
  [2,"They're outrunning your shots. Get ahead of them."]],
 leadHigh:[
  [1,"We're way up here. Give those rounds more time to get there."],
  [2,"At this height, you need to lead them more. Watch the timer."],
  [1,"You're landing behind them. Aim farther ahead or take us lower."]],
 climb:[
  [1,"We're losing the flanks. Take us higher for a wider view."],
  [2,"Try a little more altitude. Get both approaches in the picture."],
  [1,"Climb a bit. You'll see more of the streets."]],
 wide:[
  [1,"Watch your flanks. Pull the zoom back a touch."],
  [2,"You're tight on that street. Zoom out and check the others."]],
 dark:[
  [1,"We're losing the light. Try thermal or night vision."],
  [2,"It's dark down there. Switch to thermal."],
  [1,"Go white hot. They'll stand out against the road."]],
 cloud:[
  [1,"Low cloud over the streets. Recommend switching to thermal."],
  [2,"Cloud's in the way. Try white hot."],
  [1,"Let's go thermal. We're losing them under the clouds."]],
 mist:[
  [1,"Fog's getting thick. Try thermal."],
  [2,"Hard to see through that mist. Switch to white hot."],
  [1,"Go thermal. We can still track them through the fog."]],
 danger:[
  [1,"Danger close. Switch to the twenty-five. Watch the roof."],
  [2,"They're right on our people. Short bursts on the twenty-five."],
  [1,"Hold the big guns. Use the twenty-five at the door."],
  [2,"That close, use the twenty-five. Keep it off the building."]],
 heat:[
  [2,"Easy on the trigger. Short bursts keep the rotary cool."],
  [1,"Let that barrel cool. You've got the forty if you need it."]],
 lane:[
  [1,"Street's clear here. We've got movement on the way to the next sector."],
  [1,"We're moving on. Thin out those groups before they reach the next shelter."],
  [2,"We're in transit. Anything you stop here makes the next job easier."]],
 relief:[
  [1,"Good work on the way in. Fewer of them to deal with here."],
  [0,"You cut their numbers on the road. We saw it from here."]],
 doubleLoss:[
  [0,"They got through! We lost two!"],
  [0,"Two people down inside. Keep that door clear!"]],
 tripleLoss:[
  [0,"That leaper got inside! We just lost three!"],
  [0,"Three down! That leaper came straight through!"]],
 giantLoss:[
  [1,"Big Boy took the building down. We've lost that shelter."],
  [1,"That shelter's gone. Big Boy got through."]],
 ice:[
  [1,"They're crossing the ice. The forty will open a hole."],
  [2,"You can break the ice in front of them. Use the forty."]],
 cluster:[
  [2,"They're bunched up. A heavy round will cover that group."],
  [1,"That's a good group for the one twenty. Keep clear of the shelters."]]
}
for(const [key,takes] of Object.entries(cues))for(const [who,text] of takes)add(key,who,text)
// Optional support missions use the same production format and crew.
// Existing clip numbers are immutable. Export just these new takes with
// node gunship-calls.js --support
const supportStart=start+lines.length
const support={
 airIn:[
  [1,"Overwatch, friendly Black Hawk inbound. Keep the landing zone clear."],
  [2,"That's our bird coming in low. Reinforcements on board."],
  [0,"We've got a relief team coming in by air. Cover their drop."]],
 ropes:[
  [2,"Ropes out. Friendlies coming down under the bird."],
  [1,"Our team's on the ropes. Watch the streets around them."]],
 paraIn:[
  [1,"Friendly parachutes. Do not engage. That's our relief team."],
  [2,"Chutes coming down. Those are friendlies. Cover them when they land."],
  [0,"We're getting reinforcements by parachute. Watch where they touch down."]],
 footIn:[
  [1,"Friendly team on foot. They're marked in blue. Get them to the shelter."],
  [0,"Reinforcements coming up the street. Cover them on the way in."],
  [2,"Blue markers are our guys. They're on foot. Don't shoot the friendlies."]],
 landed:[
  [1,"Team's on the ground. Keep a path open to the door."],
  [2,"They're down and moving. Watch their backs."]],
 reliefThreat:[
  [1,"Our people have company. Get those things off them!"],
  [2,"They're right on the relief team! Watch your fire!"],
  [0,"Your team's getting surrounded out there. Help them through!"]],
 reliefSafe:[
  [0,"Reinforcements are inside. We've got more hands on the doors."],
  [1,"Whole team's through. Good cover."],
  [0,"They're in! That's a few more of us holding the line."]],
 reliefSome:[
  [0,"Part of the team made it. We'll take it from here."],
  [1,"We've got survivors inside. We lost some on the way in."]],
 reliefLost:[
  [0,"No one's made it through. We're still on our own."],
  [1,"We've lost the relief team. Stay with the shelter."]],
 medIn:[
  [0,"Rescue One is coming in for the wounded. Protect that vehicle."],
  [1,"Friendly transport inbound. White van, blue lights. Keep it covered."],
  [2,"See the blue strobes? That's our ride out. Watch the road ahead."]],
 medAtDoor:[
  [0,"Transport's in position. Civilians coming out now. Hold fire at the door."],
  [1,"Rescue One's stopped. Cover the people crossing to the van."],
  [2,"People moving from the shelter. Those are friendlies."]],
 medWounded:[
  [0,"Wounded coming out first. We need a little more time."],
  [1,"They're helping the wounded aboard. Keep that street clear."],
  [2,"Slow group by the van. Those are our wounded. Hold your fire."]],
 medThreat:[
  [0,"They're on the transport! Get them off us!"],
  [2,"The van's taking a beating. Clear the road ahead!"],
  [1,"Protect that vehicle! We've got civilians down there."]],
 medAway:[
  [1,"Rescue One's rolling. Cover them all the way out."],
  [0,"Civilians aboard. Keep an eye on them until they're clear."],
  [2,"Van's moving again. Watch those side streets."]],
 medSafe:[
  [0,"Transport's clear. Those people are safe. Thank you."],
  [1,"Rescue One is through. Good work. Back to the shelter."],
  [2,"Blue lights are clear. One less thing to worry about."]],
 medLost:[
  [1,"We've lost the transport. Stay with the people still inside."],
  [0,"Rescue One's gone. We're holding everyone else here."]],
 supportAbort:[
  [1,"That route's closed. Break off the pickup."],
  [0,"We can't get anyone through. Calling off the evacuation."]],
 teamAbort:[
  [1,"Relief team's turning back. We can't get them through there."],
  [0,"The team's falling back. Stay with us, Bravo Two."]],
 friendlyNear:[
  [1,"Check fire! Blue markers are friendly!"],
  [0,"You're too close to our people! Watch where those rounds are landing!"],
  [2,"Easy! We've got friendlies right under that sight."]],
 friendlyHit:[
  [1,"Cease fire! You're hitting friendlies!"],
  [0,"That's our team you're firing on! Check fire!"],
  [2,"Hold it! Those are our people!"]],
 friendlyVan:[
  [0,"Stop shooting at the transport! That's our rescue crew!"],
  [1,"Check fire! White van is friendly!"],
  [2,"That's Rescue One! Get off the trigger!"]]
}
for(const [key,takes] of Object.entries(support))for(const [who,text] of takes)add(key,who,text)
// New calls follow the last published clip. Append only. A colon groups
// consecutive question / answer takes. A plus groups single alternatives.
// O = ground, B = aircraft, G and L = intercom. Delivery notes go to the
// recording sheet but stay off the player's captions.
const expansionStart=start+lines.length,directions=[],exchanges={},variants={}
let channel,paired
for(const line of `:check
O Bravo Two, Overwatch. Give me a radio check.|B Reading you five by five. Go ahead.
B Overwatch, we're on the turn now. You still up?|O Still up. Good to hear you again.
O Aircraft on this net, identify.|B Bravo Two, friendly overhead. We're with you.
B Overwatch, we've got the picture. How's the link?|O Much better now. You're coming through clear.
O Bravo Two, the whole room can hear you.|B Copy. Tell them we've got the watch.
B Overwatch, this is Bravo Two. Ready for your count.|O Stand by one. Checking the doors.
O Overwatch calling Bravo Two. Come in, please.|B Loud and clear. What have you got for us?
B Ground station, do you have us overhead?|O Affirmative. Heard you before we saw you.
:one
O One building occupied. Everyone's under that roof.|B One shelter, marked. We'll cover the approaches.
B Overwatch, I have a single blue marker.|O That's Alpha. Everybody made it inside.
O Alpha's the last place with power. Keep us open.|B We've got Alpha in sight. Stay inside.
O We've brought them all to one address.|B Copy one position. We're looking down your street.
B One shelter to hold, correct?|O Correct. We're all in here together.
O Alpha checking in. We can hear them outside.|B Stand by, Alpha. We've got your door.
:two
O We've got families in both buildings.|B Alpha and Bravo in sight. Both marked friendly.
B Overwatch, confirm two occupied shelters.|O Confirmed. Don't let either one get cut off.
O The group split up. Two doors to watch.|B Two positions copied. Keep them on the net.
O Alpha's full. We opened Bravo across the way.|B Roger. We'll keep an eye on both.
B I make two blue marks. Any more coming?|O Negative. That's the full count.
O We've got a team in each shelter. That's two.|B Copy both. Tell them to stay back from the glass.
:three
O Three groups down here. We couldn't get them together.|B We see all three. Hold where you are.
B Alpha, Bravo, Charlie. All occupied?|O All three. We just finished the count.
O Charlie's on the air now. That's three shelters.|B Roger, three. We picked up the last marker.
O Three buildings, Bravo Two. We've got people in each.|B All three are on our screen.
B Three blue diamonds. Check my count.|O That's right. We're spread thin down here.
O I need eyes on Alpha, Bravo and Charlie.|B Three positions. We've got the whole block.
:fast
O They're picking up speed out there.|B I see them breaking away from the pack.
B Overwatch, this next lot can run.|O Copy. We'll pull back from the doors.
O Hear those footsteps? They're running now.|B Fast ones in view. We're on them.
B Movement just doubled. Watch your entrances.|O Roger. Everybody's clear of the doors.
O They're coming in short bursts this time.|B Understood. We'll keep looking between groups.
:heavy
B Larger contacts coming in behind the small ones.|O Copy. Keep those big ones out of here.
O We're hearing something heavy on the pavement.|B We see the next group. Stand by.
O The big ones are moving up!|B Eyes on. Let us handle the street.
B Overwatch, new group inbound. Some heavy contacts.|O Roger. We're braced for them.
:final
B Last push coming your way. Stick with us.|O Copy. Everybody here is listening.
O How many more do you see up there?|B One last group coming in. Hold on.
B Overwatch, this should be the last wave.|O Let's get everybody through it.
O Bravo Two, we're running on fumes here.|B Stay with me. One more push.
B Final group on the move. Keep the doors shut.|O They're shut. We'll call you when it's clear.
O Is there an end to this, Bravo Two?|B We're looking at it. Last wave.
:clear
O We have a break. Checking on the back room.|B Take a breath. We'll keep watch.
B Street looks empty. What can you hear?|O Just the radio. Keep it that way.
O That's bought us some time.|B Copy. We're still turning overhead.
B Overwatch, that's a pause in the movement.|O Good. I need a second to count heads.
O Our people are asking if you're still there.|B Tell them to listen for the engines.
O We can move the wounded now. Keep eyes out.|B Understood. Keep the move inside.
:safe
O That's it, Bravo Two. Nothing at the doors.|B Copy all clear. Take care down there.
B We're clear this side. Overwatch, report.|O We've got survivors. Thanks for staying.
O Bravo Two, you can pass us on to the ground team.|B Copy handover. We're moving to the next call.
O I wish you could hear this room right now.|B We can hear enough. Glad you made it.
B Overwatch, sector looks secure.|O Confirmed from here. Good luck on the next one.
O The street's ours again. We'll take it from here.|B Understood. Keep that radio close.
O They're asking who to thank up there.|B Tell them it was the whole crew.
B We're making one last check. Anybody else moving?|O Negative, Bravo Two. We're clear.
:near
O [shouts] Check fire! You're walking it right up to our door!|B Copy. Bringing it away from you.
O [urgent] Bravo Two, ease off! We've got people against that wall!|B I hear you. Confirming the marker.
O [shouts] Too close! Too close! That's our roof!|B Understood. Shifting clear.
O [urgent] You've got to give us some room down here!|B Roger. Holding the heavy gun.
B [urgent] Watch the splash! Friendlies in that building!|G I see the blue. Coming off it.
O [shouts] Back it up! We felt the floor lift!|B Copy, Overwatch. We've got your position.
O [urgent] Check that last one! We're right here!|B Roger. We're checking the sight.
:direct
O [shouts] Check fire, check fire! That was our building!|B Understood. Break off that mark.
O [shouts] That's a hit on us! Get off this roof!|B Copy friendly hit. Hold fire there.
B [urgent] Cease fire! That's a blue position!|O You just hit us! Get your eyes back on the street!
O [urgent] Round came right through! Are you hearing me?|B We hear you. Stop firing on that building.
O [shouts] Stop! You're putting rounds into the shelter!|B Roger, cease fire. Recheck the blue mark.
O [urgent] Bravo Two! We're on the other side of that wall!|B Understood, Overwatch. Checking the damage.
:casualty
O [shouts] Medic! Bravo Two, you just hit our people!|B Copy casualties. Hold fire on the shelter.
O [urgent] Friendly casualties! Get those rounds away from us!|B Roger. Stay on the line.
O [shouts] That was ours! Somebody get a stretcher in here!|B Copy, we've hit friendlies. Check fire.
O [urgent] People down inside from your last hit!|B Understood. We're pulling off that position.
O [shouts] Friendly down! That came from the aircraft!|B Copy. Gunner, stop. Check that blue mark.
:destroyed
B [urgent] Overwatch, we just lost your roof. Do you read?|O You hit the shelter! It's down!
O [shouts] Bravo Two, you brought the place down!|B Overwatch, do you have anyone on the radio?
B Overwatch, we have a collapse on our last round.|O That was a friendly building. We've lost it.
O [urgent] You hit it dead on! The whole shelter's gone!|B Copy. All guns, hold there.
:close
O [urgent] They're on the steps. Do you see them?|B We've got eyes on the entrance.
O [shouts] Get away from that door! Bravo Two, they're here!|B We hear you. Everybody stay back.
O [urgent] They're right outside. I can see them through the glass.|B Copy, keep low. We're watching the approach.
O [shouts] They're up against the wall! We need help here!|B Roger. Careful at the blue marker.
B Overwatch, you've got movement right at the building.|O We hear it. Get them off us!
:breach
O [shouts] Breach! Breach! One got through!|B Copy one inside. Watch the next one.
O [urgent] Door gave way! We've got one down!|B I hear you. We're staying overhead.
O [shouts] They're in the hall! We lost one!|B Roger. Covering the entrance.
O [urgent] We couldn't stop that one. One person down.|B Understood. Stay with me, Overwatch.
O [shouts] Inside! Get the others back! We've lost one!|B Copy the loss. Keep that radio open.
O [urgent] One down in here! Seal that door again!|B We've got the street. Hold on.
:lost
O We lost the team in that building.|B Copy. We're watching the remaining positions.
B Overwatch, one of your markers just went dark.|O No answer from them. Cover the others.
O Nothing coming back from that shelter.|B I understand. Stay with the people you have.
O That shelter's overrun. We've lost contact.|B Confirmed. Shifting to the survivors.
:overrun
O [shouts] They're through the last door! We can't hold it!|B Overwatch, answer me. Overwatch!
O [urgent] They've got the whole building. There's nobody left.|B All stations, anyone still receiving?
B Overwatch, we've lost your last marker. Respond.|O [strained] We're overrun. It's gone.
O [shouts] We lost the last room! They're everywhere!|B Overwatch, talk to me. Are you there?
+near
O [shouts] Hey! Our people are under that blue diamond!
O [urgent] Check fire! That's close enough!
B [urgent] You're crowding the shelter! Back off!
G [urgent] Mind that blue roof marker. We're too close!
O [shouts] Windows just blew in! Move it away!
O [urgent] Any closer and it's coming through the wall!
O [shouts] Watch it, Bravo Two! We're in here!
+direct
O [shouts] Friendly position! Stop hitting the building!
O [urgent] That's us! For God's sake, check fire!
B [shouts] Blue on blue! Come off the shelter!
G [urgent] Wrong side of the street! That's friendly!
O [shouts] Direct hit on the shelter! Hold your fire!
O [shouts] Check your picture! You're shooting at us!
+casualty
O [urgent] We have casualties from that strike. Stop firing here!
B [urgent] We've hit civilians. Check fire immediately!
O [shouts] Friendly down! Your round, Bravo Two!
O [shouts] Our people are hurt! Get off the building!
+destroyed
B [urgent] We hit the shelter. It's come down.
O [shouts] That shot cost us the whole shelter!
O [urgent] Bravo Two, your last round destroyed our position!
+breach
O [shouts] One down! They got past the door!
O [urgent] One slipped inside. We lost somebody!
O [shouts] Breach in the hallway! One down!
O [strained] We just lost one. Keep the others out!
+doubleLoss
O [shouts] Breach! Two down in here!
O [urgent] That one got past us. We lost two people.
O [shouts] Two of ours down! I need a medic right now!
O [strained] Two of ours are gone. They got in that fast.
+tripleLoss
O [urgent] Three people down! That leaper got past us!
O [shouts] Three! We just lost three to that thing!
O [urgent] Leaper through the door. Three casualties!
+giantLoss
B Big Boy brought it down. That position's gone.
O [shouts] The big one's through! We're losing the building!
G He just went straight through the shelter. It's gone.
+danger
B [urgent] Danger close! Twenty-five only by that door.
G [urgent] Blue under the sight. Go small. Twenty-five!
B [urgent] Hold the heavy. Switch to the rotary for this.
O [shouts] We're right next to them! Use the small gun!
G They're touching the wall. Easy bursts on the twenty-five.
:frozen
B Overwatch, the ice is holding their weight.|O Then the shoreline's an entrance too.
O We usually have water on that side. It's solid now.|B Copy. We'll keep the crossing in view.
B Water's frozen over. They can come straight across.|O Roger. We'll watch the bank.
O We're counting on that ice to keep them out. Will it?|B Negative. If it holds, they'll walk on it.
:crack
G Ice just opened up under that round.|B Copy open water. Watch the edge.
B That's a hole in the ice, Overwatch.|O We heard it split from here.
O Was that the ice letting go?|B Affirmative. There's open water now.
B Ice is breaking up. Keep your people back.|O Copy that. We're staying on shore.
G That patch of ice just gave way.|B Got the opening. Watch the sides.
:ice
O They're going in! Right through the ice!|B We see it. Watch the rest turn off.
B One just went under. Eyes on the gap.|O Copy. We'll watch the near bank.
G Lost a heat signature in the water.|B Confirmed. Check where the rest are going.
O Did that one just disappear?|B Right through the ice. Keep watching the edge.
B We've got a contact in the water.|O Copy. The ice gave way.
G Right off the lip and straight down.|B Confirmed through the ice.
:sinking
O A whole bunch of them went under!|B I saw it. They're peeling off now.
B Multiple contacts through the ice.|O That should buy us some time on this side.
G That's three already. They're still slipping in.|B They're in the water. Stay with the ones still moving.
O They're piling into that opening!|B Roger. Watch for the ones going around.
G [surprised] They just followed each other in.|B Copy multiple in the water.
:bridge
G That span just dropped out of the picture.|B Copy. Watch both ends.
B Bridge is down. Check for movement on the banks.|O We'll watch from this side.
O We heard a hell of a crash. What went down?|B The bridge. That crossing's gone.
:bank
O They're pulling themselves up the bank!|B We've got them on the wall.
B Contacts coming out of the canal.|O Copy. We'll watch the top of the bank.
G Slow coming up that wall, aren't they?|B That's the canal bank. Watch the top.
:pack
B You've got a dense group moving through the sector.|O We're hearing them now. Stay over us.
G They're shoulder to shoulder down there.|B I see the pack. Check for blue.
O The whole street's moving!|B We've got the group. Hold your people inside.
:low
G Close to the ground. See that one dragging itself?|B Crawler. I have it.
B Overwatch, watch your step. Crawlers mixed in.|O Roger, we'll check down low.
:armour
G Look at the shoulders on that one.|B That's armor. Keep an eye on him.
B Plated contact in the sector.|O Copy. We'll keep clear of that one.
+crack
G Ice just fractured. Open water showing.
O That's the lake cracking! Stay off the ice!
B New opening in the ice. Watch that gap.
G Round went right through the sheet.
+ice
G Contact went straight under the ice.
B One in the water. Lost him.
O It went in! I saw it go through!
G No heat at the surface. He's under.
+sinking
G They're slipping in one after another.
B Multiple lost in the water. Check the edges.
G Look at that. The front of the pack's gone.
O They're falling in together. The ice is open!
+bank
G They're hanging on the edge of the canal.
O Watch the top of that wall! They're climbing out!
+bridge
B Bridge out. Keep an eye on the shoreline.
G There goes the span. Check the approaches.
+close
O [urgent] I can hear them scratching at the door!
B [urgent] Movement inside the perimeter. Watch the blue!
O [shouts] Right outside! We need you now!
+pack
B Large group crossing into the open.
O Anything you can do about that crowd?
G Got a column moving together down there.
+lost
O That's one shelter gone. Stay with the others.
B We just lost a position. Cover the survivors.
+overrun
O [urgent] We're overrun! No one's left!
B All the shelters have gone quiet. Overwatch?
+clear
B Quiet for the moment. Keep scanning.
O We're checking the doors. Stand by.
B Hold on to that breath. We're still here.
+safe
O All clear down here. Thank your crew for us.
B Sector's quiet. Good work, everybody.
O You've got us through it, Bravo Two. Thanks.
:briefLift
O Bravo Two, we've got a Black Hawk coming for the wounded.|B Copy air pickup. We'll cover the walk out and the lift.
B Overwatch, air rescue is on the schedule.|O Understood. We'll move when the helicopter's in position.
O We need a way out for the people who can't stay here.|B Black Hawk's coming for them. We'll guard the pickup.
B We're covering an air evacuation this time.|O Copy. We'll keep the group inside until you call.
O Get that helicopter out with people aboard, Bravo Two.|B Roger. We'll keep watch right through the climb.
O We're sending people out to the rescue bird.|B Understood. Covering the shelter and the pickup point.
:briefConvoy
B Overwatch, you've got a convoy coming. Two vehicles.|O Copy. We'll load civilians into the white van.
O We need to get a rescue van through this sector.|B We see the route. We'll cover both vehicles.
O Two vehicles due here. The second one's taking passengers.|B Copy convoy. We'll keep the road open.
B We'll be escorting the evacuation convoy today.|O Understood. We need that van all the way out.
O Watch the road, Bravo Two. There's an escort with Rescue One.|B Copy both vehicles. White van's our priority.
B Overwatch, we're staying with that convoy until it's clear.|O Good. We'll have people waiting at the door.
:briefFoot
B We've got a team coming in on foot. They need a way through.|O We'll get the door open. Keep them on their feet.
O Our relief team got separated. They're walking in.|B Copy ground escort. We'll get them to you.
O We've got friendlies out there with no transport.|B Understood. Cover them all the way inside.
B Overwatch, expect a group on foot during this watch.|O Roger. We need them through the door.
O Bravo Two, our people are coming the rest of the way on foot.|B Copy. We'll cover the run to shelter.
:briefAir
B Overwatch, we're covering an air insertion in your sector.|O Copy. We'll make space for the relief team.
O We've got reinforcements coming in by air.|B We'll pick them up on the way down and stay with them.
B Relief's coming from above. They still have to reach the door.|O Copy, we'll be waiting for them.
O Get that relief team from the drop to our building.|B Roger. We'll keep watch until they're inside.
B Airborne team due in. Watch for the blue markers.|O Understood. We'll clear the way inside.
+liftIn
B Rescue bird inbound. Blue helicopter is friendly.
O I hear rotors. Get the pickup group ready.
G There's the Black Hawk. Watch the space underneath it.
B Rescue flight's coming in. Keep their hover point clear.
O That's our ride overhead. We're standing by at the door.
+liftHover
O Black Hawk's steady! We're moving out now!
B Bird's in the hover. Cover the people coming out.
G Here they come. Blue figures heading to the helicopter.
O We're out in the open! Keep them off us!
B Pickup underway. Watch the path from the shelter.
+liftCable
G First one's on the hoist. Watch the ones waiting.
B Cable's going up. Keep that patch clear.
O They're lifting the first one now. Stay with us.
G I see the winch moving. That's a friendly on the line.
+liftThreat
O [shouts] They're at the pickup point! Help us out here!
B [urgent] Contacts under the Black Hawk! Watch the people on the ground!
G [urgent] We've got company under the rotor. Keep clear of the cable!
O [urgent] They're on the rescue group! Get them off!
+liftAway
B People aboard. Rescue bird's lifting out.
O They're in! Get that helicopter clear!
G Cable's up. Here she goes.
B Rescue flight is climbing away. Give them room.
+liftSafe
B Rescue bird clear with survivors. Good cover.
O We got people out by air. Thank you, Bravo Two.
G Black Hawk's away. The passengers made it.
B Confirmed airborne evacuation. Back to the shelters.
+liftLost
O [strained] The helicopter's down. We've lost the pickup!
B Rescue flight is down. Repeat, rescue flight is down.
G We lost the Black Hawk. The lift's over.
+liftEmpty
B Pickup failed. The bird's leaving empty.
O Nobody made it to the hoist. We're calling it off.
B No passengers aboard. Rescue flight is breaking off.
+friendlyBird
O [shouts] That's the rescue helicopter! Stop shooting!
B [urgent] Check fire! Friendly aircraft in your sight!
G [urgent] Off the Black Hawk! That one's ours!
O [shouts] Bravo Two, you're hitting our ride!
+convoyIn
O Convoy is on the road. Both vehicles are friendly.
B Escort in front. Rescue One behind. Watch both blue marks.
G Two friendlies rolling in. Keep your eyes on the white van.
B Convoy approaching the stop. Check the road in front of them.
O That's our convoy. We need them here in one piece.
+convoyStop
B Convoy stopped. Cover the gap between the door and the van.
O The vehicles are here. We're loading the van now.
G Watch the passengers. They're crossing to the van.
O We're going out to the convoy. Keep that road clear.
+convoyThreat
B [urgent] Contacts closing on the convoy! Check your blue marks!
G [urgent] They're going after the van! Look along the road!
O [shouts] Get them away from those vehicles!
B [urgent] Convoy under pressure. Keep the road open!
+escortLost
G Lead vehicle's down. Rescue One's still with us.
B Lost the escort. Stay with Rescue One.
O The van's on its own now. Don't let us lose it!
+friendlyEscort
B [urgent] Check fire! That's the escort vehicle!
O [shouts] Stop shooting the lead car! They're with us!
G [urgent] Both vehicles are ours! Come off the lead!
+convoyAway
B Convoy rolling again. Guard the way out.
O They're loaded. Get the van clear of here.
G Rescue One's pulling away with passengers.
B Watch the next bend. Our people are on board now.
+convoySafe
O They made it out by road. Hell of a job.
B Evacuation van clear. Convoy job complete.
G Rescue One's out of the sector. Passengers safe.
B Transport's through with survivors. Good escort.
+convoyLost
O [urgent] We've lost the rescue van! No way out by road!
G White van's gone. The convoy can't finish the pickup.
B Evacuation transport lost. We couldn't get them out.
+convoyEmpty
B Rescue One's leaving empty. The convoy didn't get anyone out.
O No one made it aboard. Call off the convoy.
+reliefFailed
O No one's coming through that door. We've lost the team.
B Nobody from the relief team reached shelter.
G That was the last blue outside. We lost the relief team.
+routeAbort
B The route's closed. We can't complete the assignment.
O We can't reach the meeting point. Call it off.
B Negative on that route. We have to cancel the pickup.
+returnHold
B The evacuation is complete. Hold the building until we're clear.
O We've got people out. Stay with the ones still here.
G Pickup's done. Back to the doors.
+insideHold
O We've got new hands inside. Let's see this through.
B Relief made it. Keep watch on those buildings.
G They're under cover now. Back to the streets.
+friendlyNear
O [shouts] Those are our people moving! Give them some room!
B [urgent] That's close enough! Blue on the ground!
G [urgent] Watch the splash around our team!
B [urgent] Friendly group in the open! Ease up!
O [urgent] We can feel those hits out here! Back it off!
G [urgent] You're brushing the blue markers. Careful!
+friendlyHit
O [shouts] Get off that trigger! We're taking hits from you!
B [shouts] Friendly fire! Hold it, hold it!
G [urgent] You're on our team! Check your picture!
O [shouts] We're the ones running to safety! Stop shooting us!
B [urgent] Blue marker under fire from our aircraft! Cease fire!
O [urgent] Bravo Two, you've got the wrong group! Those are ours!
+friendlyVan
O [shouts] That's the ambulance! Get off it!
G [urgent] White van, blue mark! Friendly!
B [shouts] Rescue One's taking our fire! Stop!
O [shouts] You're firing on the evacuation vehicle!
+airIn
B Friendly Black Hawk approaching. Team aboard.
O There's the helicopter. They're bringing us help.
G Blue airframe low. Watch where they drop the team.
+ropes
G Ropes are out. Friendlies coming down.
B Team coming off the helicopter now. Give them room.
O I see them on the ropes! Cover the street!
+paraIn
B Chutes inbound. Watch the blue marks as they land.
O I can see parachutes! That's our relief team.
G Friendly drop. Keep the landing area clear for them.
+footIn
O Those people on foot are ours. See them through!
B Ground team's moving toward the shelter now.
G Eyes on the blue group. They're walking in.
O Relief's on the street. Watch their backs!
+landed
B Team on the ground. Stay with them to the door.
O They're down. We've opened up for them.
G Boots down, heading for cover.
+reliefThreat
O [shouts] They're catching our team! Help them!
B [urgent] Contacts on the relief group! Watch those blues!
G [urgent] Friendlies getting crowded on the way in!
+reliefSafe
O They're all here. You got the entire team inside.
G Last one through the door. Nice work.
B Full team in shelter. That's a clean run.
+reliefSome
O We have some of them inside. We couldn't get them all.
B Survivors of the relief team are in cover.
O We got help through. We lost people on the way.
+reliefLost
B No one from the team made it in.
O We couldn't get them to the door. The whole team's gone.
+medIn
B White rescue van approaching. Watch for the blue marker.
O Rescue One's coming to take people out. Cover them.
G Van inbound. That's a friendly on the road.
+medAtDoor
O Van's at the stop. We're crossing now.
G Transport's stopped. Watch for passengers on foot.
+medWounded
O We have wounded on the move. They need a little more time.
B Casualties coming out to the van. Keep that gap clear.
G They're helping the wounded out. Watch the slow ones.
+medThreat
O [shouts] They're on top of the rescue crew!
G [urgent] Watch the van! They're closing in on it!
B [urgent] Evac team needs help on the ground!
+medAway
O Van's loaded and moving. Stay with them a little longer.
G Rescue One's leaving the stop. People aboard.
+medSafe
B Evacuees confirmed clear. The van made it through.
O Just heard from the driver. They're safe.
+medLost
O Rescue One's gone. We can't get anybody else out.
B We've lost the white van. Stay with the shelter.
+supportAbort
O Pickup's off. Keep the rest of us safe.
B Cancel the move outside. The pickup's fallen through.
+teamAbort
O Call the team back. We can't get them inside.
B Stop the approach. Relief's been called off.
+runner
G Fast one loose. Get him before he reaches the door.
B Keep an eye on runners. Just one gets two people.
+roof
B That jumper's stopped up on the roof. You've got a moment.
G Watch the roofline. He's going to jump again.
+bound
B Leaper in motion. Watch the landing.
G He's bounding straight for them. A leaper costs us three.
+giant
G There's Big Boy. He's the one who can bring the place down.
B Stop the giant before he gets to the building. Go heavy.
O [urgent] Don't let the big one reach us. The walls won't hold.
+heavyBusy
B One twenty's busy. Go to the forty for the big one.
G The forty will do it. You'll need more than one hit.
+giantHit
G He's still on his feet. Big Boy's moving!
B Big one's still coming. Watch his track.
+giantDown
O The big one dropped! Tell me you saw that!
B Giant's down. Good. Find the next threat.
G That's it. Big Boy's had enough.
+lead
G Your hits are trailing him. Move the sight ahead.
B Look where the rounds landed. Give him another few steps.
G Try shooting where he's going. You're a little late.
+leadHigh
B Long way down from here. Allow more time for the shot.
G At this altitude he's got time to cross the street. Lead him.
B Try a lower orbit if they're beating the rounds there.
+climb
B Let's get some height. You can pick up the flanks from there.
G We could see more of the block a little higher up.
+wide
B Open the view up. Check the edges of the sector.
G Back out a touch. There's more than one way in.
+dark
B Losing the road in the dark? Try white hot.
G Switch the sight over. Night vision should help.
+cloud
G That cloud won't clear in time. Go thermal.
B Try black hot. It'll cut through that cloud.
+mist
B Haze over the sector. Thermal should give you a better picture.
G Fog's eating the contrast. Let's see it in white hot.
+heat
G Rotary's getting hot. Let it breathe.
B Ease up on the twenty-five. Watch the temperature.
+lane
B We've got a few on the route. Take what you can on the way.
G There's movement between sectors. We've got time.
B Pick off the ones in transit. That's fewer at the next door.
+relief
O We saw you working on the way over. That helped.
B That intercept paid off. We're seeing fewer of them here.
+cluster
G They're packed together. Good chance for the big gun.
B Dense group there. One twenty's available.
+iceGuide
G Forty will open that ice. Watch for the break.
B Try the forty on the frozen crossing.
:scenic
G You know, that's a beautiful city down there.|B Yeah. Let's make sure somebody gets to go home to it.
B Remind me to come back here on leave.|G [chuckles] You could finally see the other side of a building.
L Anybody else looking out the window?|B Just this once, I'll allow it.
G Pretty little place. I had no idea.|B You should see it without a crosshair in the middle.
B Gunner, are you taking pictures again?|G One for my daughter. She thinks I drive a bus.
G How much do you think they charge for this view?|L [dryly] By the hour. And we're way over.
L I can see my house from here.|G You live three countries away.
B Nice view off the left wing.|G That's lucky. It's the only window you gave me.
G Ever been down there on the ground?|B Once. Couldn't find my way around without the little blue diamonds.
B All that way and you still have your face in a screen.|G It's a really good screen.
G Look at those little streets. How do you park down there?|B You don't. That's why we're still circling.
L Is it always this pretty up here?|G Wouldn't know. They usually point me straight down.
G [quietly] For a minute there it all looks normal.|B I'd like to give them one of those.
B What are you looking at back there?|L The view. And for once I'm sitting down for it.
G I think I just saw the perfect place to retire.|L Good. Pick one with an elevator. I'm done lifting things.
B How's the ride back there?|G Much better since you stopped trying to parallel park.
L You promised a scenic flight.|B Look left. That's the expensive part of the tour.
G Would you look at that skyline.|B Take a second. I'll call the turn.
B My kid wants a postcard from Finland.|G Freeze the picture. I'll crop out the wing.
L I finally got a window seat.|G Yeah? Who's watching my coffee?
G You think anybody's got a camera on us?|B With that last turn? God, I hope not.
B Did you get the photo?|G [laughs] Half a city and your left propeller.
G That's quite a view from the office.|B Terrible commute, though.
L Know what that view needs?|B Five quiet minutes? I'll see what I can do.
G First time I've seen Rauma from this side.|B Enjoy it. We'll be back to turning left soon enough.
G I owe somebody down there a thank you.|B Yeah. For building something worth looking at.
:seaView
G Look at all those islands.|B Every one of them's got a better parking spot than we do.
L You can see the sea from back here.|B [dryly] You've discovered the coast. Excellent work.
B I want a cabin on one of those little islands.|G I'll take the one next door. You can fly in circles around mine.
G That water goes on forever.|B Yeah. It's a nice change from rooftops.
:winterView
L All that snow. Who shovels the runway?|B Whoever asks first.
G City looks like somebody dusted it with sugar.|L Don't start. I haven't eaten since we took off.
B Beautiful with the snow on it, isn't it?|G Yeah. I don't miss scraping the windshield, though.
G Bet there's a sauna going down there.|L Get us a spot on the bench.
:nightView
G Look at those lights. There's still a lot of people awake.|B Yeah. Let's make sure they see morning.
B From up here it looks like a handful of stars.|G Those are the streetlights, boss. We're right side up.
L All those windows. Somebody must have coffee on.|G Raise them on the radio. I'll take two.
G I've got the lights of the city off the wing.|B Good. Means we've still got power down there.
:banter
G Pilot, you got a license for this thing?|B [dryly] It's in the mail.
L Who's flying this plane, anyway?|B Whoever you just spilled that coffee on.
B You're awfully quiet back there.|G I'm trying to remember where I left my lunch.
G Is the left wing heavier than the right?|B Only when you lean on it.
L Are we there yet?|B [sighs] We passed it about twelve times.
B Somebody just keyed the mic to eat a sandwich.|L [sheepish] Sorry. Thought I was on intercom.
G Do you ever get tired of turning left?|B Every time I try right, you complain you can't see.
O Bravo Two, are you still with us?|B Right above you. Same seat, same bad coffee.
G I think I lost a glove back here.|L Check the ceiling. Remember that last turn?
L Was that bump supposed to happen?|B Sure. Charged extra for it.
B All stations, quick equipment check.|G Seat still squeaks. Otherwise good.
O Do you guys take requests?|B Anything in the key of left turn.
B How's your stomach doing back there?|G Better before you asked.
G Somebody remind me to call home after this.|L You're on speaker if you want to practice.
B Can I get a little less commentary from the back?|L [quietly] He's very sensitive about his flying.
G Anybody seen my pen?|B Last I saw, it was heading for the tail.
O You still have fuel up there?|B Plenty. The coffee situation's getting serious.
G So who gets the window seat on the way home?|L Same guy who keeps asking that question.
B What's that rattling sound?|G Your lucky mug. It survived another turn.
L Tell me that smell's the coffee.|B [dryly] Good news. It's the coffee.
:banterHeavy
L You want to come back here and lift the next one?|G No thanks. We've each found our calling.
G How many arms you got back there?|L Two when we started. Haven't checked lately.
L Any chance you could like the small gun a little more?|G [laughs] I'll put in a good word for it.
L That's my workout done for the week.|B Good. We've got another week starting in a minute.
G I could get used to this reload service.|L Then you can start leaving a tip.
:outstanding
O [laughs] Hot damn! Was that one round?|B One round, Overwatch. One very good round.
B Gunner, did you just clear that whole group?|G [chuckles] I'd like that entered in the record.
G Somebody get a count on that?|L I was counting. Then I started laughing.
O [laughs] I think you got the ones behind them too!|B We saw it. Hell of a shot.
L Now that one was worth carrying.|G [chuckles] Glad you approve.
B Hold on. I'm saving that replay.|G Get my good side.
O Bravo Two, tell the gunner he's got fans down here.|B He's smiling already. Don't encourage him.
B That was a beautiful shot.|G Thanks. I was trying to look cool.
G Was that enough lead for you?|B [laughs] I withdraw my earlier comment.
O We had a street full of them a second ago!|B That's the idea, Overwatch.
L Oh, I felt that one in my teeth.|G [laughs] You should see the other end.
B You got the front and the back with one round.|G I'm trying to save the loader's knees.
O [chuckles] Somebody owes you a dinner for that one.|B Make it four. The crew heard you.
G Got any more just like that one?|L Working on it, your highness.
B Whoever taught you that, give them a call.|G [dryly] I'm sitting right here.
O [excited] That was the whole pack!|B Confirmed. Nice work on the sight.
B You threaded that in there beautifully.|G [chuckles] That was the plan. Mostly.
G [laughs] Did everybody see that?|L The whole aircraft just felt it.
O Bravo Two, we just heard cheering in the next room.|B There's a little of that up here too.
B Save that frame. That's how it's done.|G Copy. Sending it straight to the loader.
+outstanding
L [laughs] Oh, that was a good one!
B Hot damn, gunner. Right in the middle!
G [laughs] I think that counts as a group discount.
O [laughs] That's the prettiest thing I've seen all day!
B Outstanding. That took a lot of pressure off them.
L [chuckles] Worth every pound.
O You just bought us a whole lot of breathing room!
B [chuckles] Remind me to stay on your good side.
G Well, that's one way to get the numbers down.
B That was exceptional. Eyes back on the street.
:reload25
G Changing the belt on the rotary.|B Copy. Keep the forty handy.
B How's the twenty-five?|G New belt going in. Give me a moment.
:reload40
G Forty's getting a fresh clip.|B Copy. Watch the timer.
B Forty available?|G Stand by. Feeding it now.
:reload120
L Loading another heavy round.|G Copy. Let me know when it's in.
G Give me one more back there.|L Already on it.
B How's the big gun doing?|L Give me a moment. Round's coming up.
+loaded
L [shouts] One twenty good to go!
L [shouts] Heavy's up!
L [shouts] Gun's ready!
L [shouts] Locked and ready!
L [shouts] You're up, gunner!
L [shouts] One twenty loaded!
L [shouts] Big one's ready!
L [shouts] Round seated!
L [shouts] Breech closed!
L [shouts] Ready on the big gun!
L [shouts] Heavy ready!
L [shouts] Gun loaded!`.split('\n')){
 if(line[0]===':'||line[0]==='+'){
  channel=line.slice(1);paired=line[0]===':'
  continue
 }
 const id=start+lines.length
 const bank=paired?exchanges:variants
 ;(bank[channel]||=[]).push(id)
 for(const segment of line.split('|')){
  const take=segment.slice(2)
  directions.push(take)
  add((paired?':':'+')+channel,'OBGL'.indexOf(segment[0]),take.replace(/^\[[^\]]+\]\s*/,''))
 }
}
G.callbook={start,lines,keys,supportStart,expansionStart,exchanges,variants}
if(typeof module!=='undefined'&&typeof require==='function'&&require.main===module){
 const rows=[['Clip ID','Speaker','Station','Spoken dialogue']]
 const mode=process.argv.includes('--expansion')?2:process.argv.includes('--support')?1:0
 const show=id=>process.argv.includes('--all')||mode===(id>=expansionStart?2:id>=supportStart?1:0)
 lines.forEach(([who,text],i)=>{
  const id=start+i
  if(show(id))rows.push([id,['Overwatch','Bravo Two','Gunner','Loader'][who],
   ['Ground','Air','Intercom','Intercom'][who],directions[id-expansionStart]||text])
 })
 console.log(rows.map(r=>r.join('\t')).join('\n'))
}
})((typeof window==='undefined'?globalThis:window).Nightfall ||= {})
