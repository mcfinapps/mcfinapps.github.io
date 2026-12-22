// Nightfall · Last Line / Dawn Over Rauma. Two reusable media decks.
// Cue points refer to the supplied gap-closed masters. The opening
// and Aava's departure keep the original theme.
;(function(G){
'use strict'
const {min,max,sin,cos,PI}=Math
// Entry, out point (0 = play out), tail fade, crossfade, level, replay gap.
// The menu alternates themes. A quiet patrol favours the build and
// the last phrase of the hold. Avoid the climax until commitment.
const cues={
 menu:     [ 57.42,111.42,4.6,3.2,1.31, 7],
 // Take the first complete Dawn statement after the break. End before
 // the march and leave its sparse opening for the first patrol.
 dawnMenu: [ 50.14, 90.14,4.0,3.2,1.37, 7],
 islands:  [ 11.42, 79.42,6.6,4.4, .94,36],
 standby:  [ 26.42, 75.42,4.6,3.4, .98,12],
 hold:     [ 78.42,146.42,3.4,2.7,1.00, 5],
 crossing: [158.42,200.78,1.1,2.3,1.02, 4],
 names:    [231.05,     0,  0,1.6,1.08, 0],
 short:    [238.05,     0,  0,1.5,1.06, 0],
 lost:     [184.42,200.78, .7,1.4,1.14, 0],
 home:     [200.62,     0,  0,2.2,1.13, 0],
 approach: [ 11.42,     0,  0,2.5,1.00, 0],
 advance:  [ 27.43,     0,  0,2.5,1.00, 0],
 contact:  [ 48.42,     0,  0,2.5,1.00, 0],
 drive:    [ 78.42,     0,  0,2.5,1.00, 0],
 last:     [200.62,     0,  0,1.9,1.00, 0],
 // Dawn’s actual breaks are at 48 and 92 s. Keep the two swells for
 // action and let only the quiet, unscored tail fall away on patrol.
 firstLight:[ 7.64,49.34,2.4,4.2,1.03,36],
 rising:   [ 20.14,     0,  0,2.5,1.00, 0],
 anthem:   [ 50.14,     0,  0,2.5,1.00, 0],
 march:    [ 95.14,     0,  0,2.5,1.00, 0],
 triumph:  [215.14,     0,  0,2.5, .99, 0],
 sunrise:  [267.64,     0,  0,2.3,1.02, 0],
 clear:    [275.14,     0,  0,1.8,1.01, 0]
}
const titleCue=key=>key==='menu'||key==='dawnMenu'
const isDawn=key=>['dawnMenu','firstLight','rising','anthem','march','triumph','sunrise','clear'].includes(key)
const isLine=key=>['approach','advance','contact','drive','last','rising','anthem','march','triumph'].includes(key)
const patrolCue=key=>key==='islands'||key==='firstLight'
const takeOf=key=>isDawn(key)?'dawn':'lastLine'
const seconds=key=>cues[key][3]
// Preserve the range of the performance, with gentle headroom for
// the louder latter part. Independent of radio, guns and optics.
function lineTrim(t,dawn){
 const ramp=(a,b)=>min(1,max(0,(t-a)/(b-a)))
 // Match perceived levels without compressing the quieter opening.
 if(dawn)return .52-.18*ramp(43,54)-.046*ramp(89,99)-.04*ramp(173,226)+.028*ramp(250,279)
 return .407-.078*ramp(27,48)-.032*ramp(66,91)-.038*ramp(225,247)
}
// Do not leak the location of concealed contacts through music.
// Sample at four hertz, never per drawn frame.
function pressure(game){
 const {swarm:s,stats}=game
 if(!s||s.hunt||game.site?.order?.offense)return 0
 if(game.site?.story?.id==='M12'&&stats.nests===2)return 2
 let moving=0,close=0,edge=0
 for(const m of s.mobs){
  if(m.gone||m.sinking||m.hidden||m.inside||m.street||m.emerging||m.fall)continue
  moving++
  let r2=Infinity
  for(const sh of s.shelters){
   if(sh.left<=0)continue
   const x=m.p.x-sh.pos.x,y=m.p.y-sh.pos.y
   r2=min(r2,x*x+y*y)
  }
  if(r2<125*125)close++
  if(r2<43*43)edge++
  if(edge>=3||m.type===8&&r2<79*79)return 2
 }
 if(stats.people>0&&stats.people<=3&&close>=4)return 2
 return moving>=17||close>=6?1:0
}
function director(){
 let replied=false,result='',run=null,level=0,attack=0,calm=0,scan=0,lost=0,alarm=0,rank=0
 let dawn=false,previous='',line='',want='',waitForBeat=0,holdUntil=0,flight=0,wave=0,since=0,elapsed=0
 function beginLine(game){
  wave=0;elapsed=since=waitForBeat=holdUntil=0;want=''
  // Story flights alternate. A retry swaps the arrangement. Keep
  // the original first flight, stealth search and departure themes.
  const d=game.site?.story
  const serial=++flight,id=d?.id||''
  const variant=d?.number?Number(d.number):serial
  dawn=!!game.site&&Array.isArray(game.stats.stages)&&id!=='M12'&&id!=='F03'&&
   (id&&previous===id?!dawn:variant%2===0)
  previous=id
  line=!Array.isArray(game.stats.stages)?'':dawn?'rising':
   (game.swarm?.hunt||serial%3===2?'advance':'approach')
 }
 function follow(game,dt){
  const {stages}=run,hunt=game.swarm?.hunt
  if(wave!==run.wave){wave=run.wave;since=0}
  since+=dt;elapsed+=dt
  if(elapsed<holdUntil)return
  const finish=hunt?hunt.quota>0&&hunt.cleared>=.72*hunt.quota:
   wave===stages.length&&wave>=2&&since>10||game.site?.story?.id==='M12'&&run.nests>=2
  // Only advance at a sustained change in the fight. Never jump
  // back to the start of a passage when a single runner goes down.
  if(finish&&elapsed>=30)want=dawn?'triumph':'last'
  else if(elapsed>=16&&level===2&&!hunt&&(!want||want==='contact'||want==='anthem'))want=dawn?'march':'drive'
  else if(elapsed>=10&&!want&&(level>=1||wave>=2||hunt&&run.shots>=2))want=dawn?'anthem':'contact'
  if(want)waitForBeat+=dt
 }
 function passage(time){
  if(!want||!Number.isFinite(time))return line
  // The actual recording is already arriving here, or has gone on.
  if(cues[want][0]-time<16||cues[line][0]>=cues[want][0]){
   want='';waitForBeat=0;return line
  }
  // Land on this recording's own pulse at normal speed. Allow one
  // beat for the hand-off even if a slow frame misses the boundary.
  const beat=dawn?.625:.5
  const phase=(time+(dawn?beat-.14:want==='last'?.21:.07))%beat
  if(phase<.063||waitForBeat>beat+.15){line=want;want='';waitForBeat=0;holdUntil=elapsed+18}
  return line
 }
 function finishLine(key){if(key===line){line=want=''}}
 function conclude(game,won,final=false){
  run=game.stats;replied=false
  result=!won?'lost':final?'home':game.campaign?.run?(dawn?'sunrise':'names'):(dawn?'clear':'short')
 }
 function update(game,dt){
  if(game.ui?.open==='city-victory')return 'home'
  if(game.isTitle){
   result='';run=null
   return game.campaign?.coda?'home':'menu'
  }
  // An Open World debrief can close before the short reply finishes.
  // Leave the final words over the flight until the first phrase ends.
  if(game.route)return replied?'islands':result==='clear'?'clear':'short'
  if(game.practice){
   run=null
   if(!replied&&(result==='short'||result==='clear')&&!game.patrol?.leg?.mission)return result
   result=''
   return game.patrol?.leg?.mission?'standby':'islands'
  }
  if(game.stats!==run){
   run=game.stats;lost=run.lost||0
   attack=calm=scan=level=rank=alarm=0;result=''
   beginLine(game)
  }
  if(result)return result
  if(!game.paused){
   if(run.lost>lost)alarm=3.5
   lost=run.lost||0
   alarm=max(0,alarm-dt)
   if((scan-=dt)<=0){rank=pressure(game);scan=.25}
   const urgency=alarm>0?2:rank
   attack=urgency>level?attack+dt:0
   calm=urgency<level?calm+dt:0
   if(urgency===2||attack>=3.25||calm>=(level===2?9:15)){
    level=urgency;attack=calm=0
   }
   if(line)follow(game,dt)
  }
  if(line)return dawn?'dawnLine':'lastLine'
  return level===2?'crossing':level===1?'hold':'standby'
 }
 function settled(){replied=true}
 return {update,conclude,settled,passage,finishLine}
}
G.scoreFlow=director
// Preload only the selected cue. Two reusable media elements keep the
// five-minute flight recording compressed, even during a crossfade.
G.soundtrack=function(ac,destination,flow){
 const decks=[],music=ac.createGain(),pauseGain=ac.createGain()
 music.gain.value=0;music.connect(pauseGain);pauseGain.connect(destination)
 const local=location.protocol==='file:'
 // Cache one compressed blob per score on first use. Neither track
 // needs a full decoded AudioBuffer or a server with byte ranges.
 let enabled=false,hidden=document.hidden,film=false,last=ac.currentTime,attenuate=0
 const masters=new Map()
 let selected='',replay=0,patrolKey='firstLight',nextPatrol='firstLight'
 // Remember what actually reached the speakers, so a refresh also gives
 // a different title. Never count autoplay blocks, the Begin screen or
 // changing panels in a single visit as a new listen.
 const menuHistory='nightfall.menu.score'
 let nextMenu='menu'
 try{
  const prior=localStorage.getItem(menuHistory)
  if(prior==='menu'||!prior&&localStorage.getItem('nightfall.opening.1')==='1')nextMenu='dawnMenu'
 }catch{}
 const direct=(d,v)=>{d.level=v;d.gain.gain.setTargetAtTime(v,ac.currentTime,.017)}
 function deck(){
  const audio=new Audio(),gain=ac.createGain()
  audio.preload='auto';audio.playsInline=true
  gain.gain.value=0
  ac.createMediaElementSource(audio).connect(gain);gain.connect(music)
  const d={audio,gain,tag:0,key:'',value:0,level:0}
  decks.push(d)
  return d
 }
 function clear(d){
  d.tag++
  d.fetch?.abort();d.fetch=null
  const a=d.audio
  a.onerror=a.onended=null
  a.pause();a.removeAttribute('src');a.load()
  if(d.url){URL.revokeObjectURL(d.url);d.url=null}
  d.key='';d.value=0;d.heard=false;d.armed=d.pending=d.blocked=d.live=false;d.stopAt=0;d.born=0;direct(d,0)
 }
 function end(d,failed=false){
  const key=d.key
  clear(d)
  if(selected!==key)return
  if(key==='short'||key==='clear')flow.settled()
  if(isLine(key))flow.finishLine(key)
  // Debriefs are one-shots. Long holds restart only after the actual
  // tail. A flight has quiet engine-only stretches of varying length.
  const gap=cues[key][5]
  replay=gap?ac.currentTime+(failed?max(60,gap):patrolCue(key)?gap+Math.random()*40:gap):Infinity
 }
 function play(d){
  if(d.pending||hidden||!d.key||!d.audio.hasAttribute('src'))return
  const tag=d.tag
  d.pending=true;d.armed=d.blocked=false
  const done=()=>{if(d.tag===tag){d.pending=false;d.live=true}}
  const denied=e=>{
   if(d.tag!==tag)return
   d.pending=false
   if(e?.name==='NotAllowedError'){d.blocked=true;return}
   if(e?.name!=='AbortError')end(d,true)
  }
  try{Promise.resolve(d.audio.play()).then(done,denied)}catch(e){denied(e)}
 }
 function begin(d,key){
  const take=takeOf(key)
  const a=d.audio,tag=++d.tag
  d.take=take;d.key=key;d.born=ac.currentTime
  const ended=()=>{if(d.tag===tag)end(d)}
  const failed=()=>{if(d.tag===tag)end(d,true)}
  const set=url=>{
   if(d.tag!==tag)return
   a.onended=ended;a.onerror=failed
   a.src=url
   const at=cues[key][0]
   if(at)a.currentTime=at
   // Load and seek even when the browser is waiting for input. Hold
   // at the cue point so the opening is still there on the first tap.
   if(ac.state==='running'&&!hidden)play(d)
   else d.armed=true
  }
  const url=G.tracks[take].url
  if(local){set(url.split('?')[0]);return}
  // Both media decks can seek the same compressed bytes without another
  // request or keeping four minutes of decoded stereo in memory.
  if(masters.has(take)){set(d.url=URL.createObjectURL(masters.get(take)));return}
  d.fetch=new AbortController()
  fetch(url,{signal:d.fetch.signal}).then(response=>{
   if(!response.ok)throw Error('Missing audio')
   return response.blob()
  }).then(data=>{
   if(d.tag===tag){
    masters.set(take,data)
    set(d.url=URL.createObjectURL(data))
   }
  }).catch(failed)
 }
 function unlock(){
  if(!enabled||hidden)return
  for(const d of decks)if(d.armed||d.blocked||d.key&&d.audio.paused&&!d.audio.ended)play(d)
 }
 function suspend(v){
  hidden=v||film
  if(hidden){for(const d of decks)if(d.key)d.audio.pause()}
  else{
   last=ac.currentTime
   // The title deck may have been armed since the Begin screen. Start
   // its loading grace period when it can actually play. Otherwise a
   // normal 53 s viewing can discard the cue on the first frame back.
   for(const d of decks)if(d.key&&!d.live)d.born=last
   unlock()
  }
 }
 function opening(active){
  if(film===active)return
  film=active
  suspend(document.hidden)
 }
 document.addEventListener('visibilitychange',()=>suspend(document.hidden))
 window.addEventListener('pagehide',()=>suspend(true))
 window.addEventListener('pageshow',()=>suspend(document.hidden))
 function level(v){
  enabled=v>0
  music.gain.setTargetAtTime(v,ac.currentTime,.028)
  if(!enabled)for(const d of decks)if(d.key)clear(d)
 }
 // Only the pause menu attenuates the score. Radio and music have
 // independent levels, including the silences between replies.
 function balance(quiet){
  const v=quiet?.54:1
  if(v===attenuate)return
  pauseGain.gain.setTargetAtTime(v,ac.currentTime,v<attenuate?.025:.32)
  attenuate=v
 }
 function tick(key,quiet){
  const t=ac.currentTime,dt=min(.25,max(0,t-last))
  last=t
  if(key==='menu')key=titleCue(selected)&&(!replay||t<replay)?selected:nextMenu
  if(key==='standby'&&selected==='firstLight'&&decks.some(d=>d.key===selected))key=selected
  if(key==='islands'){
   // Change the next quiet stretch only after the previous recording
   // has ended. Repeated HUD ticks never restart a track.
   if(!patrolCue(selected)||t>=replay&&replay>0)patrolKey=nextPatrol
   key=patrolKey
  }
  if(key==='lastLine'||key==='dawnLine'){
   const playing=decks.find(d=>selected===d.key&&d.live&&isLine(d.key))
   key=flow.passage(quiet?null:playing?.audio.currentTime)
   if(!key)return
  }
  if(selected!==key){
   // A pilot who accepts a task below the orbit has already heard
   // the opening. Continue the same recording right through the turn.
   const flying=decks.find(d=>d.key===selected&&d.live&&!d.stopAt)
   if(flying&&flying.take===takeOf(key)&&!decks.some(d=>d.key===key)){
    const x=flying.audio.currentTime
    const leading=patrolCue(selected)||selected==='standby'
    const flight=key==='advance'||key==='approach'||key==='rising'
    const resolved=['names','short','home','sunrise','clear'].includes(key)
    if((leading&&(flight||key==='standby')&&x>9&&x<69)||
       (isLine(selected)&&resolved&&x>=cues[key][0]-3&&x<(isDawn(key)?280:247))||
       Math.abs(cues[key][0]-x)<1.9){
     flying.key=key
    }
   }
   selected=key;replay=0
  }
  if(!enabled&&(key==='short'||key==='clear'))flow.settled()
  if(!enabled||hidden||ac.state!=='running'&&!titleCue(key))return
  balance(quiet)
  let target=decks.find(d=>d.key===key)
  if(!target&&t>=replay){
   let slot=decks.find(d=>!d.key)
   if(!slot&&decks.length<2)slot=deck()
   if(!slot){
    // A rapid exit or retry may interrupt an existing crossfade.
    // Recycle only the quieter source after removing its signal.
    const d=decks[0].value<=decks[1].value?decks[0]:decks[1]
    if(!d.live||d.value<.02){clear(d);slot=d}
    else if(!d.stopAt)d.stopAt=t+.105
   }
   if(slot){
    if(patrolCue(key))nextPatrol=key==='firstLight'?'islands':'firstLight'
    target=slot;begin(slot,key)
   }
  }
  if(ac.state!=='running')return
  if(target?.armed)play(target)
  const ready=!!target?.live&&!target.audio.paused
  for(const d of decks){
   if(!d.key)continue
   if(d.stopAt){
    if(d===target)d.stopAt=0
    else if(t>=d.stopAt){clear(d);continue}
    else{direct(d,0);continue}
   }
   if(d!==target&&!d.live){clear(d);continue}
   if(!d.live){
    if(!d.blocked&&t-d.born>12)end(d,true)
    continue
   }
   if(d===target&&d.value<1){
    const secs=titleCue(key)&&!decks.some(x=>x.key&&x!==d)?.94:seconds(key)
    d.value=min(1,d.value+dt/secs)
   }else if(d!==target&&(ready||!target||t-target.born>2)){
    d.value=max(0,d.value-dt/seconds(key))
    if(!d.value){clear(d);continue}
   }
   if(d===target&&ready&&!d.heard&&titleCue(key)&&d.value>=.9){
    d.heard=true
    nextMenu=key==='menu'?'dawnMenu':'menu'
    nextPatrol=key==='menu'?'firstLight':'islands'
    try{localStorage.setItem(menuHistory,key)}catch{}
   }
   const x=d.audio.currentTime,[,to,tail,,level]=cues[d.key]
   let v=sin(.5*PI*d.value)*lineTrim(x,d.take==='dawn')*level
   if(to){
    if(x>=to){end(d);continue}
    if(x>to-tail)v*=cos(.5*PI*(x-to+tail)/tail)**2
   }
   if(v!==d.level)direct(d,v)
  }
 }
 return {level,tick,opening,unlock,get needsGesture(){return enabled&&decks.some(d=>d.blocked||d.armed)}}
}
})(window.Nightfall ||= {})

