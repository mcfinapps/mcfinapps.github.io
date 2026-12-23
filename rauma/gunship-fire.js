// Local voice and weapon takes share a limiter with the engine, mechanics
// and procedural effects. Missing recordings fall back one event at a time.
;(function(G){
'use strict'
const T=THREE,V=T.Vector3,TAU=Math.PI*2
const rand=Math.random,clamp=T.MathUtils.clamp
// Calibrated positions leave headroom on every fader. They are shared
// by menu, story and free flight independently of the master switch.
const defaults={music:65,dialogue:92,effects:80}
const preference='nightfall.mix.1'
// Match the former solo gain, dynamics and latency on each path. Speech,
// engines and blasts must never drive the score's compressor. Peak safety
// after summing has no attack/release envelope to pull down the next note.
G.audioOutputs=function(ac){
 const sum=ac.createGain(),ceiling=ac.createWaveShaper()
 // Scale the mix into the shaper's [-1,1] domain with 12 dB of headroom.
 // Unity up to 0.875. Softly round only coincident peaks below full scale.
 sum.gain.value=.25
 const curve=new Float32Array(2049)
 for(let i=0;i<curve.length;i++){
  const x=(i-1024)/256
  curve[i]=Math.abs(x)<=.875?x:Math.sign(x)*(.875+.11*Math.tanh((Math.abs(x)-.875)/.11))
 }
 ceiling.curve=curve
 sum.connect(ceiling);ceiling.connect(ac.destination)
 // The pulse bypasses the dynamics used for engines, dialogue and music.
 // Duck their combined output once, without changing any saved fader.
 const world=ac.createGain()
 world.connect(sum)
 function input(){
  const c=ac.createDynamicsCompressor()
  c.threshold.value=-16;c.knee.value=12;c.ratio.value=5
  c.attack.value=.002;c.release.value=.165;c.connect(world)
  return c
 }
 return {flight:input(),score:input(),ceiling,world,charge:sum}
}
// Brief pieces of interior foley, excited by a sticking panel, a loose
// latch or a pair of dry contacts. Short filtered impacts, no idle loop.
// The private seed keeps the mechanical timing out of the mission RNG.
function cabinTake(kind,seed,sample){
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const rate=24000,duration=kind===0?.955:kind===1?.59:.48
 const a=new Float32Array(Math.round(duration*rate))
 const stress=.88+.24*random()
 // Short pieces of our own dry metal takes. Read the already decoded
 // buffer without consuming the permutation used for reloads and impacts.
 function layer(key,index,from,when,span,speed,amount,soft,rise=.008){
  const src=sample(key,index)
  if(!src)return
  const data=src.getChannelData(0),start=when*rate|0,n=Math.min(a.length-start,Math.floor(span*rate))
  const step=src.sampleRate*speed*stress/rate,ratio=1-Math.exp(-TAU*soft/rate)
  let low=0,base=0,pos=src.sampleRate*from
  for(let i=0;i<n;i++,pos+=step){
   const b=Math.floor(pos)
   if(b+1>=data.length)break
   const raw=data[b]+(data[b+1]-data[b])*(pos-b)
   low+=(raw-low)*ratio
   base+=(low-base)*.032
   const fade=Math.min(1,i/(rate*rise),(n-i)/(n*.29))
   a[start+i]+=(low-base)*fade*amount
  }
 }
 if(!kind){
  const b=.43+random()*.22
  layer('reload_120',0,.198+random()*.36,.008,b,.684,.66,1240,.078)
  layer('debris_metal',0,.19,.132,b*.57,.86,.19,1664,.056)
  layer('debris_metal',1,.19,b,.236,.74,.215,850)
 }else if(kind===1){
  const b=.122+.096*random()
  layer('debris_metal',1,.083,.012,.16,.686,.35,1020)
  layer('debris_metal',2,.16,b-.052,.26,1.12,.5,1190,.04)
  layer('selector',1,0,b,.179,.726,.39,1960,.0007)
  layer('selector',2,0,b+.068,.12,.89,.16,1580,.001)
 }else{
  layer('debris_metal',0,.041,.018,.116,1.08,.54,2540)
  layer('debris_metal',1,.136,.041,.226,1.06,.22,1190)
  layer('debris_metal',2,.263,.148,.186,.9,.366,2120)
  layer('selector',0,0,.225,.17,.62,.18,1576,.0006)
 }
 let energy=0,peak=0,rms=0
 const window=rate*.06
 for(let i=0;i<a.length;i++){
  const back=i<window?0:a[i-window]
  energy+=a[i]*a[i]-back*back
  peak=Math.max(peak,Math.abs(a[i]))
  rms=Math.max(rms,energy/window)
 }
 if(!peak)return null
 // Match by the loudest 60 ms so a single click never jumps out.
 const trim=Math.min(.09/peak,(kind===0?.0061:.0049)/Math.sqrt(rms))
 for(let i=0;i<a.length;i++)a[i]*=trim
 return a
}
G.cabin=function(ac,bus,sample,initial=(Math.random()*4294967296)>>>0){
 let seed=initial
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 let delay=5+random()*5,age=0,last=-1,live=null,overlap=0,changing=false
 function cancel(){
  if(!live)return
  const {source,gain}=live
  live=null
  gain.gain.setTargetAtTime(0,ac.currentTime,.009)
  source.stop(ac.currentTime+.05)
 }
 function play(kind){
  const track=cabinTake(kind,seed,sample)
  if(!track){delay=8;return}
  const buffer=ac.createBuffer(1,track.length,24000)
  buffer.getChannelData(0).set(track)
  const source=ac.createBufferSource(),gain=ac.createGain(),pan=ac.createStereoPanner()
  gain.gain.value=.78+.22*random()
  pan.pan.value=(random()<.5?1:-1)*(.18+.41*random())
  source.buffer=buffer
  source.connect(gain);gain.connect(pan);pan.connect(bus)
  source.onended=()=>{
   source.disconnect();gain.disconnect();pan.disconnect()
   if(live?.source===source)live=null
  }
  live={source,gain};source.start()
  last=kind;delay=12+random()*14;age=0
 }
 return {cancel,
  defer(seconds=1){overlap=Math.max(overlap,ac.currentTime+seconds+.35)},
  tick(dt,inside,busy,rate){
   if(!sample||!inside||ac.state!=='running'){
    cancel();delay=Math.max(delay,3);changing=false;return
   }
   if(!(dt>0))return
   const climbing=Math.abs(rate)>52
   // The frame sometimes settles when the pilot levels out. A change of
   // altitude can bring a creak forward, never stack two on top of each other.
   if(!climbing&&changing&&age>8&&last!==0&&random()<.7)delay=.38
   changing=climbing
   age+=dt;delay-=dt
   if(delay>0||busy||ac.currentTime<overlap||live)return
   const next=last<0?0:last===0?1+(random()<.5?1:0):random()<.63?0:3-last
   play(next)
  }
 }
}
G.cabin.take=cabinTake

// Short, unpitched body impacts. Generate a small reusable set of mono
// transients and mix one stereo buffer for a whole frame of contacts.
// A dense street and a single walker cost the same number of audio nodes.
function splashes(samples){
 const rate=24000
 let state=19735817
 const r=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const draws=Array.from({length:12},(_,draw)=>{
  const data=new Float32Array(Math.round(rate*(.203+r()*.05)))
  const w=(.79+r()*.4)/rate,thud=132+r()*82
  let low=0,wet=0
  for(let i=0;i<data.length;i++){
   const t=i*w,n=r()*2-1
   wet+=.59*(n-wet);low+=.16*(wet-low)
   const mass=Math.sin(6.283*(53*t+thud*.027*(1-Math.exp(-t*37))))
   const hit=.73*mass*Math.exp(-t*35)+2.4*low*Math.exp(-t*25)
   const rip=(n-wet)*.65*Math.exp(-t*136)+(wet-low)*1.12*Math.exp(-t*51)
   data[i]=(hit+rip)*Math.min(1,t*1850)
  }
  // Irregular, short, damped droplets after the heavy contact.
  for(let j=0;j<17;j++){
   const begin=Math.floor(rate*(.007+r()**1.5*.104)),f=380+1850*r()
   const gain=(.06+.3*r())*(1-.5*begin/data.length),damp=89+126*r()
   for(let i=begin;i<Math.min(data.length,begin+1030);i++){
    const t=(i-begin)/rate
    data[i]+=gain*(Math.sin(t*f*6.283*(1+13*t))+.4*(r()-.5))*Math.exp(-t*damp)*Math.min(1,t*2300)
   }
  }
  // Reuse the short, liquid part of the ice splash. Tightening the attack
  // and changing the start and rate keeps a crowd from flanging in unison.
  const source=samples[draw%samples.length]
  if(source){
   const pcm=source.getChannelData(0),stride=source.sampleRate/rate*(1.12+r()*.58)
   const start=r()*.04*source.sampleRate,delay=Math.round((.008+r()*.024)*rate)
   let mean=0
   for(let i=delay;i<data.length;i++){
    const j=start+(i-delay)*stride,k=Math.floor(j)
    if(k+1>=pcm.length)break
    const mix=pcm[k]+(pcm[k+1]-pcm[k])*(j-k)
    mean+=.096*(mix-mean)
    const t=(i-delay)/rate
    data[i]=.74*data[i]+1.11*(mix-mean)*Math.min(1,t*260)*Math.exp(-t*3.1)
   }
  }
  for(let i=0;i<data.length;i++)data[i]=Math.tanh(data[i])*Math.min(1,(data.length-1-i)/320)
  return data
 })
 return {rate,draws}
}
G.chargeAudio=function(ac,output,recordings){
 const level=ac.createGain(),sample=ac.createGain()
 sample.connect(level);level.connect(output.charge)
 let sheet,current,paused=false,volume=1
 const duck=output.world.gain,rand=Math.random
 // World and music follow one continuous -18 dB envelope. The charge
 // itself and the crowd impacts bypass the duck, each at its own level.
 const duration=5.52,close=.82,open=4.05,floor=10**(-18/20)
 const boost={sonic_field:2.5,sonic_army:2.3,sonic_limit:2.1}
 function envelope(at){
  const u=clamp(at<open?at/close:(duration-at)/(duration-open),0,1)
  return floor**(u*u*(3-2*u))
 }
 function elapsed(){return current?(paused?current.offset:ac.currentTime-current.start):0}
 function ramp(){
  const now=ac.currentTime,t=elapsed(),value=duck.value
  duck.cancelScheduledValues(now)
  duck.setValueAtTime(value,now)
  if(paused||!volume||!current||t>=duration){duck.linearRampToValueAtTime(1,now+.085);return}
  // Real AudioParam ramps keep the transition smooth even at low FPS.
  // Resume from the existing transport time without re-triggering the dip.
  if(t>.02)duck.linearRampToValueAtTime(envelope(t+.055),now+.055)
  for(const [a,b] of [[0,close],[open,duration]]){
   for(let j=0;j<=16;j++){
    const at=a+(b-a)*j/16
    if(at>t+(t>.02?.055:0))duck.linearRampToValueAtTime(envelope(at),now+at-t)
   }
  }
 }
 function stopSource(){
  if(!current)return
  current.source?.stop()
  current.element?.pause()
  current.source=current.element=null
 }
 function play(burst){
  if(paused||current!==burst||burst.source||burst.element)return
  const {buffer,element}=burst.entry,t=elapsed()
  if(buffer&&t<buffer.duration){
   const src=ac.createBufferSource(),stereo=ac.createStereoPanner()
   src.buffer=buffer;stereo.pan.value=burst.pan*.24
   src.connect(stereo);stereo.connect(sample);src.start(0,t)
   burst.source=src
  }else if(element&&t<open){
   const a=burst.element=element.cloneNode()
   a.volume=Math.min(1,volume);a.currentTime=t;a.play().catch(()=>{})
  }
 }
 function cancel(){stopSource();current=null;ramp()}
 function trigger(key,pan){
  stopSource()
  const entry=recordings.warmEffects(key)[0]
  if(!sheet)recordings.warmEffects('ice_fall_in')
  if(!entry){current=null;ramp();return}
  sample.gain.value=boost[key]||1
  const burst=current={start:ac.currentTime,offset:0,pan,entry,load:0,at:0}
  ramp()
  if(entry.buffer||entry.element)play(burst)
  else entry.pending?.then(()=>{
   if(current!==burst)return
   if(entry.buffer)play(burst)
   else cancel()
  })
 }
 function mix(gain,hold){
  if(volume===gain&&hold===paused)return
  volume=gain
  level.gain.setTargetAtTime(hold?0:gain,ac.currentTime,.009)
  if(current?.element)current.element.volume=Math.min(1,volume)
  if(hold!==paused){
   if(current&&hold){current.offset=elapsed();stopSource()}
   paused=hold
   if(current&&!hold){current.start=ac.currentTime-current.offset;play(current)}
  }
  ramp()
 }
 function contacts(pans){
  if(!current||paused||!volume||!pans.length||elapsed()>open)return
  const {rate,draws}=sheet??=splashes(recordings.warmEffects('ice_fall_in').map(e=>e.buffer).filter(Boolean)),n=pans.length
  const layer=ac.createBuffer(2,Math.ceil(rate*.46),rate)
  const l=layer.getChannelData(0),r=layer.getChannelData(1)
  const age=elapsed(),previous=current.load*Math.exp(-Math.max(0,age-current.at)*12)
  current.at=age;current.load=previous+n
  const scale=.29/(1+.18*(previous+n-1))**.5
  for(let j=0;j<n;j++){
   const pcm=draws[Math.floor(rand()*draws.length)]
   const at=Math.floor(rate*(.015+rand()*Math.min(.2,.044+n*.008)))
   const pan=clamp(.79*pans[j]+(rand()-.5)*.49,-1,1)
   const gain=scale*(.78+rand()*.41)
   const left=gain*Math.sqrt(.5-.5*pan),right=gain*Math.sqrt(.5+.5*pan)
   for(let k=0;k<pcm.length;k++){l[at+k]+=left*pcm[k];r[at+k]+=right*pcm[k]}
  }
  const src=ac.createBufferSource()
  src.buffer=layer;src.connect(level);src.start()
 }
 return {trigger,contacts,mix,cancel,elapsed}
}
G.audio=function(){
 const levels={...defaults},flow=G.scoreFlow()
 let music,voiceBus,effectsBus,cabin,lastCue='menu',quiet=false
 try{
  const saved=JSON.parse(localStorage.getItem(preference))
  for(const name in defaults)if(Number.isFinite(saved?.[name]))levels[name]=clamp(Math.round(saved[name]),0,100)
 }catch{}
 const trim=name=>(levels[name]/80)**1.55
 function volume(name,value){
  if(name==='reset')Object.assign(levels,defaults)
  else if(Object.hasOwn(defaults,name)&&Number.isFinite(value))levels[name]=clamp(Math.round(value),0,100)
  else return
  try{localStorage.setItem(preference,JSON.stringify(levels))}catch{}
  level()
 }
 function score(game,dt){
  recordings?.title(game.isTitle)
  lastCue=flow.update(game,dt)
  quiet=game.paused&&!game.isTitle&&!['won','lost','manifest','reward'].includes(game.ui.open)
  music?.tick(lastCue,quiet)
  cabin?.tick(dt,!exterior&&!game.chase&&!game.isTitle&&!game.paused&&!game.fade&&!muted&&!paused&&levels.effects>0,
   firing||game.trigger||reading,game.altitude?.rate||0)
 }

 let ac,bus,echo,noise,worldLevel,muted=false,paused=false,reading=false
 // Master mute is per session. Individual channel levels are persistent.
 const Audio=window.AudioContext||window.webkitAudioContext
 let fallbackBelt,firing=false,recordings,rotaryLoop
 const caliber=[25,40,120]
 let exterior=true,burning=false,previousPop=-10,burstUntil=0,streak=0
 let pulseKey='',chargeAudio
 const impactGain=10**(-6/20),distantGain=10**(-3/20),nextCue=new Map()
 function cue(key,gain,pan=0,cooldown=0){
  if(!ac||muted||paused||ac.currentTime<(nextCue.get(key)||0))return
  const played=sample(key,gain,pan)
  if(played&&cooldown)nextCue.set(key,ac.currentTime+cooldown)
  return played
 }
 const sample=(...args)=>!muted&&recordings?.effect(...args)
 function level(){
  if(!ac)return
  chargeAudio?.mix(muted?0:.68*trim('effects'),paused)
  bus.gain.setTargetAtTime(muted?0:paused&&!reading?.19:.68,ac.currentTime,.028)
  voiceBus.gain.setTargetAtTime(trim('dialogue')*.94,ac.currentTime,.024)
  effectsBus.gain.setTargetAtTime(trim('effects'),ac.currentTime,.024)
  music?.level(muted?0:trim('music'))
  recordings?.directMix?.(trim('dialogue')*.94,trim('effects'))
 }
 function init(titleOnly=false){
  if(muted)return
  if(ac&&ac.state!=='closed'){
   if(ac.state!=='running')ac.resume().catch(()=>{})
   if(!paused)recordings?.prepare(titleOnly)
   return
  }
  if(!Audio)return
  try{
   ac=new Audio()
   const output=G.audioOutputs(ac)
   worldLevel=output.world.gain
   bus=ac.createGain();bus.gain.value=0;bus.connect(output.flight)
   voiceBus=ac.createGain();voiceBus.connect(bus)
   effectsBus=ac.createGain();effectsBus.connect(bus)
   // An unsupported media element must leave the effects and radio intact.
   try{music=G.soundtrack(ac,output.score,flow)}catch(error){console.warn('Music unavailable',error)}
   recordings=G.recordings(ac,effectsBus,voiceBus)
   chargeAudio=G.chargeAudio(ac,output,recordings)
   if(pulseKey)recordings.warmEffects(pulseKey)
   cabin=G.cabin(ac,effectsBus,recordings.material)
   level();music?.tick(lastCue,quiet)
   if(!muted&&!paused){recordings.prepare(titleOnly);recordings.mix(exterior,burning)}
   // Quiet interface clicks and the network fallback use separate
   // generated noise. No synthetic engine, weapon or reverb loops run idle.
   echo=ac.createDelay(.3);echo.delayTime.value=.142
   const er=ac.createGain();er.gain.value=.093;echo.connect(er);er.connect(effectsBus)
   if(ac.state!=='running')ac.resume().catch(()=>{})
  }catch(error){ac?.close().catch(()=>{});ac=null;console.warn('Nightfall audio setup failed',error)}
 }
 function impulse(freq,end,amplitude,seconds,pan=0,delay=0,filterName='',q=.75,room=true){
  if(!ac||muted||!bus)return
  const t=ac.currentTime+delay,voice=filterName?ac.createBufferSource():ac.createOscillator()
  const envelope=ac.createGain(),panner=ac.createStereoPanner()
  panner.pan.value=clamp(pan,-1,1)
  let f
  if(filterName){
   if(!noise){
    noise=ac.createBuffer(1,Math.floor(ac.sampleRate*.26),ac.sampleRate)
    const a=noise.getChannelData(0)
    for(let i=0;i<a.length;i++)a[i]=rand()*2-1
   }
   voice.loop=true
   const filter=ac.createBiquadFilter()
   filter.type=filterName;filter.Q.value=q;voice.buffer=noise
   voice.connect(filter);filter.connect(envelope);f=filter.frequency
  }else{
   voice.type='sine';f=voice.frequency;voice.connect(envelope)
  }
  f.setValueAtTime(freq,t);f.exponentialRampToValueAtTime(end,t+seconds*.63)
  envelope.gain.setValueAtTime(.0001,t)
  envelope.gain.exponentialRampToValueAtTime(amplitude,t+.003)
  envelope.gain.exponentialRampToValueAtTime(.0001,t+seconds)
  envelope.connect(panner);panner.connect(effectsBus);if(room)panner.connect(echo)
  voice.onended=()=>{voice.disconnect();envelope.disconnect();panner.disconnect()}
  if(filterName)voice.start(t,rand()*.25);else voice.start(t)
  voice.stop(t+seconds+.01)
 }
 function fallbackRotary(interval){
  if(!fallbackBelt){
   const frames=Math.round(ac.sampleRate*G.handling.guns[0].interval)
   fallbackBelt=ac.createBuffer(1,frames*4,ac.sampleRate)
   const a=fallbackBelt.getChannelData(0)
   let low=0
   for(let j=0;j<a.length;j++){
    const t=j%frames/frames,n=rand()*2-1
    low+=.15*(n-low)
    a[j]=(.34*Math.sin(6*TAU*t)+low+.24*n)*(1-t)**2
   }
  }
  const src=ac.createBufferSource(),gain=ac.createGain(),start=ac.currentTime
  src.buffer=fallbackBelt;src.loop=true
  src.playbackRate.value=G.handling.guns[0].interval/interval
  src.connect(gain);gain.connect(effectsBus)
  src.onended=()=>{src.disconnect();gain.disconnect()}
  src.start()
  return {stop(){
   const t=Math.max(ac.currentTime,start+.042)
   gain.gain.setTargetAtTime(0,t,.005);src.stop(t+.024)
  }}
 }
 function rotary(on,interval=G.handling.guns[0].interval){
  if(!ac||on===firing||on&&(paused||muted))return
  firing=on
  if(on){
   rotaryLoop=sample('fire_25_loop',.88,-.19,true)||fallbackRotary(interval)
   // Follow the governor without pitching the entire gun up an octave.
   rotaryLoop.cadence?.(Math.sqrt(.05/interval))
   if(!sample('fire_25_start',.83,-.2))impulse(178,61,.38,.26,-.21)
  }else{
   rotaryLoop?.stop();rotaryLoop=null
   if(!paused&&!sample('fire_25_stop',.78,-.2))impulse(386,79,.62,.21,-.19,0,'lowpass')
  }
 }
 return {init,rotary,get enabled(){return !muted},get state(){return ac?.state||'off'},
  get context(){return ac},
  opening(value){
   // The film supplies its own mix. Hold the title cue at its downbeat
   // through Begin and the film, then let it rise with the reveal.
   music?.opening(value===0)
   if(!worldLevel)return
   const t=ac.currentTime
   worldLevel.cancelScheduledValues(t)
   worldLevel.setTargetAtTime(value,t,value===0?.016:.068)
  },
  get levels(){return levels},volume,score,conclude:flow.conclude,
  unlock(){music?.unlock()},
  get needsGesture(){return !!music?.needsGesture},
  warm(url){if(!muted&&levels.dialogue)return recordings?.warm(url)},
  voice(...args){
   if(muted||!levels.dialogue)return
   cabin?.defer(args[2])
   return recordings?.voice(...args)
  },
  squelch(open){if(levels.dialogue)cue(open?'radio_open':'radio_close',open?.32:.21,.08)},
  detail(key,pan,range,bridge=false){
   if(!ac||muted||paused||!levels.effects)return
   const walk=key==='step'||key==='snow',fall=key==='stone'||key==='snap',glass=key==='glass'
   const id=walk?'footstep':key
   if(ac.currentTime<(nextCue.get(id)||0))return
   const volume=walk?.21:fall?.59:glass?.39:key==='water'?.72:.43
   if(recordings?.detail(key,volume*(glass||bridge?distantGain:walk||fall?1:impactGain),pan,range,walk?0:fall?.27:glass?.04:.028))
    nextCue.set(id,ac.currentTime+(walk?.19:fall?.55:glass?3:.115))
  },
  fracture(kind,pan,bridge=false,volume=0){
   const gain={building_collapse:.59,building_partial:1.13,bridge_wood:.87,bridge_heavy:1.1,
     ice_break_40:1.14,ice_break_120:1.01,ice_fall_in:.48,debris_masonry:.96,debris_metal:.66}
   // About 6 dB per decade of cubic metres. Keep headroom for the largest halls.
   const sizeGain=volume>0?clamp((volume/8000)**.3,.2,1):1
   cue(kind,gain[kind]*sizeGain*(bridge?distantGain:1),pan,kind==='ice_fall_in'?.19:.27)
  },
  // Dry handgun reports picked up by the same handset. The outdoor
  // pistol sound below still travels the full distance to the aircraft.
  breachRoom(){
   if(!muted&&!paused&&levels.dialogue&&levels.effects)return recordings?.struggle()
  },
  breachShot(accent=false){
   if(muted||paused||!levels.dialogue||!levels.effects)return
   const shot=recordings?.handset(accent)
   if(!shot&&ac)impulse(2350,620,accent?.25:.13,.13,0,0,'bandpass',.78,false)
   return shot
  },
  radioHit(i,water,pan){
   if(!ac||muted||paused||!levels.effects)return
   const key='report'+i
   if(ac.currentTime<(nextCue.get(key)||0))return
   nextCue.set(key,ac.currentTime+[.063,.09,.16][i])
   const take=(water?'water_':'impact_')+caliber[i]
   if(recordings?.fieldRadio(take,[.36,.68,.84][i],pan,[.22,.46,.74][i]))return
   impulse(1250,350,[.06,.105,.15][i],.12+.07*i,pan*.16,0,'bandpass',.8,false)
  },
  pistol(pan,radio=false){
   if(radio){
    if(!ac||muted||paused||!levels.effects||ac.currentTime<(nextCue.get('guardRadio')||0))return
    nextCue.set('guardRadio',ac.currentTime+.036)
    if(!recordings?.fieldRadio('defender_pistol',.46,pan,.35))
     impulse(2350,620,.095,.13,pan*.16,0,'bandpass',.78,false)
    return
   }
   if(sample('defender_pistol',.36,pan))return
   const f=.89+rand()*.21
   impulse(2820*f,543,.17,.13,pan,0,'bandpass',.72)
   impulse(621*f,190,.207,.19,pan,.009,'lowpass')
   impulse(1980*f,280,.069,.31,pan,.068,'bandpass',.8)
  },
  armPulse(key){
   pulseKey=key||''
   if(key&&!muted)recordings?.warmEffects(key)
  },
  pulse(pan,key=pulseKey){chargeAudio?.trigger(key,pan)},
  pulseAge(){return chargeAudio?.elapsed()||0},
  pulseHits(pans){chargeAudio?.contacts(pans)},
  pulseEnd(){chargeAudio?.cancel()},
  tumble(pan){
   if((nextCue.get('vehicle_tumble')||0)>ac?.currentTime||cue('vehicle_tumble',.74,pan,.095))return
   impulse(987,84,.58,.34,pan,0,'lowpass',1.45)
   impulse(4180,670,.23,.22,pan,.023,'bandpass',1.36)
  },
  toggle(){
   muted=!muted
   if(!muted){init();if(!paused)recordings?.prepare()}
   else{rotary(false);cabin?.cancel();recordings?.stop()}
   level()
  },
  reading(flag){reading=flag;level()},
  pause(flag){
   paused=flag
   if(flag){cabin?.cancel();recordings?.stop()}
   else if(!muted)recordings?.prepare()
   level()
  },
  power(k){recordings?.power(k)},
  burning(flag){
   if(flag===burning)return
   burning=flag;recordings?.mix(exterior,burning)
  },
  distance(metres){recordings?.distance(metres)},
  mix(outside){
   if(!outside||exterior===outside)recordings?.distance(62)
   if(exterior===outside)return
   exterior=outside
   if(outside)cabin?.cancel()
   recordings?.mix(exterior,burning)
  },
  click(){impulse(2800,640,.21,.062,0,0,'bandpass',1,false)},
  select(i){
   cabin?.defer(.46)
   if(sample('selector',.57,-.2))return
   impulse(1730,360,.41,.122,0,0,'bandpass',1.8,false)
   impulse(760,116,.42,.18,0,.07+i*.033,'highpass',1.1,false)
   impulse(130,53,.13,.115,0,.072+i*.033,'',1,false)
  },
  load(i){
   cabin?.defer(1.35)
   if(sample('reload_'+caliber[i],.79,-.29))return
   const f=[1560,960,590][i]
   impulse(f,180,.39,.19+i*.04,-.3,.07,'bandpass',1.7,false)
   impulse(430,88,.43,.23,-.27,.15,'lowpass',1.3,false)
   for(let j=0;j<4-i;j++)impulse(f*1.72,f*.5,.15,.087,-.27,.21+j*(.055+i*.037),'highpass',1.2,false)
  },
  ready(i){
   if(sample('weapon_ready',.51,-.14))return
   impulse(1300-i*260,216,.27,.12,-.2,0,'bandpass',1.72,false)
   impulse(560,82,.39,.15,-.2,.026,'lowpass',1.32,false)
  },
  fire(i){
   cabin?.defer(.89)
   if(sample('fire_'+caliber[i],i===2?1.22:1.26,-.21)||i===1)return
   const j=.95+rand()*.1,pan=-.21+rand()*.08
   impulse([168,115,98][i]*j,[65,38,27][i],[.36,.63,1.05][i],[.16,.35,.72][i],pan)
   impulse(5100*j,713,[.55,.86,1.15][i],[.113,.22,.405][i],pan,0,'lowpass')
   impulse([840,576,315][i]*j,83,[1.15,2.4,4.1][i],[.18,.44,1.45][i],pan,.008,'lowpass',1.7)
   impulse(2450,820,.35,.09,-.42,[.042,.125,.23][i],'bandpass',2.4)
   if(i===2){
    impulse(1140,144,.76,.73,.11,.15,'lowpass')
    impulse(66,31,.74,.92,-.04,.022,'',.75,false)
    impulse(168,55,2.4,1.56,.04,.067,'lowpass',1.4)
   }
  },
  hit(i,water,pan=0,k=.73,distant=false){
   const w=[.37,.7,1][i]*k
   if(water&&sample('water_'+caliber[i],1.28*k,pan))return
   // Keep the first impacts distinct. Subdue the middle of sustained
   // streams under a short group take so that hits don't pile up.
   let detail=1
   if(!i&&!water&&ac){
    const t=ac.currentTime
    streak=t-previousPop<.098?streak+1:1;previousPop=t
    if(streak>=6&&t>=burstUntil&&cue('impact_25_burst',1.52*k,pan))burstUntil=t+.66
    if(t<burstUntil&&streak>=6)detail=.52
   }
   const impact='impact_'+caliber[i],gain=[1.20,2.24,1.61][i]*k*(water?.43:1)*detail
   const take=(i===2&&distant&&sample('impact_120_farther',gain*1.41,pan))||sample(impact,gain,pan)
   if(take&&!water){
    if(i===2)cue('impact_120_tail',(distant?.56:.53)*k,-pan*.22,1.8)
    return
   }
   if(!i&&!water){
    impulse(1250+rand()*2000,195,w*1.62,.092+rand()*.067,pan,rand()*.012,'lowpass',1.25)
    impulse(350+rand()*360,73,w*1.68,.22+rand()*.12,pan,.017,'lowpass',1.3)
    return
   }
   if(water){
    impulse(104,39,.32*w,.47,pan)
    impulse(5100,1460,1.14*w,1.28*w+.2,pan,.01,'bandpass',.6)
    impulse(1400,2100,.37*w,1.5,pan,.125,'highpass')
   }else{
    impulse(112,29,.72*w,.44+w*.45,pan)
    impulse(1170,87,3.8*w,.39+w*1.32,pan,.003,'lowpass',1.1)
    impulse(3400,250,1.16*w,.21+w*.5,pan,.023,'bandpass',.86)
    if(i>0)impulse(434,172,w*1.76,1.4,pan,.18,'lowpass',1.45)
    if(i===2){
     const jitter=rand()*.05
     // A sharp report, ragged rebound and scattered chips precede the
     // low rolling tail when the recorded hit is unavailable.
     impulse(3700,280,1.3*w,.153,pan,.009,'lowpass')
     impulse(680,121,2.4*w,.61,pan,.072+jitter,'lowpass',1.45)
     impulse(278,54,2.6*w,1.1,-pan*.56,.31+jitter,'lowpass',1.16)
     for(let j=0;j<7;j++){
      const d=.152+j*.081+rand()*.12
      impulse(1580+rand()*1960,310,.37*w*(1-.073*j),.052+rand()*.106,pan*.5+rand()-.5,d,'bandpass',1.15)
     }
     // Fast pressure front followed by a rolling sub tail and a low-mid
     // reflection that still reads on small laptop speakers.
     impulse(83,32,1.15*w,1.36,pan*.36,.012,'',.75,false)
     impulse(58,27,.88*w,2.35,pan*.24,.097,'',.75,false)
     impulse(165,46,3.8*w,2.84,pan*.46,.113,'lowpass',1.65)
     impulse(177,79,.22*w,1.12,-pan*.32,.14,'',.75,false)
     impulse(347,68,1.54*w,2.38,-pan*.67,.41,'lowpass',1.13)
    }
   }
  },
  crack(){impulse(1880,348,.81,.21,.2,.04,'highpass')},
  fuel(pan=0,size=1,chain=false){
   if(muted||paused||!ac)return
   // Report timing comes from the same ground queue as the guns.
   // Keep the low roar behind the recordings, or use it alone offline.
   const sampled=recordings?.fuel(pan,size,chain)
   const k=(.67+.34*size)*(chain?.59:1)*(sampled?.21:1),t=.74+.48*size
   impulse(79,24,.84*k,t*1.72,pan*.36,.02,'',.75,false)
   impulse(235,54,4.7*k,t*2.15,pan,.01,'lowpass',1.18)
   impulse(590,93,1.9*k,t*1.76,pan*.86,.111,'bandpass',.76)
   impulse(166,40,2.4*k,t*2.25,-pan*.66,.46,'lowpass',1.47)
  },
  perimeter(pan=0){
   if(muted||paused||!ac)return
   // A narrow double squelch sounds immediately on the intercom,
   // distinct from the distant gun reports and the loss alarm.
   for(const at of [0,.17]){
    impulse(1750,1470,.101,.112,pan*.45,at,'bandpass',2.4,false)
    impulse(1140,930,.159,.124,pan*.45,at,'',1,false)
   }
  },
  bombBeep(pan,level){impulse(1280,1250,.12*level,.105,pan,0,'',.75,false)},
  warning(){if(sample('warning',.71))return;impulse(875,437,.18,.38,0,0,'',1,false)},
  transition(){impulse(288,2100,.26,.81,0,.02,'bandpass',.7)}
 }
}

// GPU ballistic sprites. One ring buffer, a single draw and a tiny noise map.
// Premultiplied smoke and additive hot particles share a shader and depth test.
const vertex=`
attribute vec3 origin,velocity;
attribute vec4 timing,style;
uniform float time;
varying vec2 v;
varying float life,kind,seed,strength;
void main(){
 float age=time-timing.x;
 life=age/timing.y;
 v=uv*2.-1.;
 kind=timing.w;seed=style.y;strength=style.w;
 if(life<0.||life>=1.||timing.y<=0.){gl_Position=vec4(3.,3.,3.,1.);return;}
 vec3 pos=origin+velocity*age;
 pos.z-=style.x*.5*age*age;
 float size=timing.z;
 vec4 view=modelViewMatrix*vec4(pos,1.);
 if(kind==29.){
  // World-aligned embers keep the same pattern as the view rotates.
  vec3 spot=origin+vec3(v*size,0.);
  v=uv*2.-1.;seed=spot.x;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(spot,1.);
  return;
 }
 if(kind==23.||kind==32.||(kind>=26.&&kind<=28.)){
  // One strip of the ground-hugging shock front. Its two sides use the
  // same terrain samples as the adjacent strips, including near tile edges.
  vec2 left=velocity.xy;
  vec2 right=mat2(.99518473,.09801714,-.09801714,.99518473)*left;
  vec2 ray=mix(left,right,uv.x);
  float span=kind==32.?1.-.91*life*life:life*(2.-life);
  float f=span*mix(.52,1.08,uv.y);
  float mid=mix(style.x,style.y,uv.x),farZ=mix(style.z,style.w,uv.x);
  float z=mix(origin.z,mid,min(1.,f*2.));
  z=mix(z,farZ,max(0.,(f-.5)/.58));
  z+=mix(2.3,.52,uv.y)*(.74+.26*span);
  vec2 offset=ray*(size*f);
  seed=offset.x;strength=offset.y;
  v=vec2(kind==28.||kind==32.?size:uv.x,uv.y);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(origin.xy+offset,z,1.);
  return;
 }
 if(kind==33.){
  // Rifle fire stays anchored between the opening and the target. Give
  // a narrow streak a few frames to cross, even at a distant orbit.
  vec4 a=modelViewMatrix*vec4(origin,1.);
  vec4 b=modelViewMatrix*vec4(origin+velocity,1.);
  float travel=life*1.52;
  view=mix(a,b,mix(max(0.,travel-.62),min(1.,travel+.10),uv.y));
  vec2 heading=b.xy-a.xy*b.z/a.z;
  vec2 axis=heading*inversesqrt(max(.000001,dot(heading,heading)));
  float unit=-view.z/projectionMatrix[1][1];
  float w=clamp(size/unit,.0054,.014)*unit;
  view.xy+=vec2(axis.y,-axis.x)*v.x*w;
 }else if(kind==34.){
  float unit=-view.z/projectionMatrix[1][1];
  view.xy+=v*clamp(size/unit,.023,.062)*unit*(.83+life*.35);
 }else if(kind==6.||kind==7.||kind==13.){
  float r=kind==13.?size*(2.-life)*life*1.08:size*sqrt(life+.015);
  view=modelViewMatrix*vec4(pos+vec3(v*r,0.),1.);
  }else if(kind==14.||kind==15.){
  // A solid tumbling silhouette with a tiny motion smear, seen in
  // perspective. Its tangent and its centre follow the same parabola.
  vec3 dir=mat3(modelViewMatrix)*(velocity-vec3(0.,0.,style.x*age));
  vec2 heading=dir.xy-view.xy*dir.z/view.z;
  vec2 axis=normalize(heading+.0001);
  float unit=-view.z/projectionMatrix[1][1];
  // Separate apparent gauges even at the zoom limits. A faster cannon
  // shot used to smear into a larger silhouette than the howitzer.
  bool cannon=kind==14.;
  float w=(cannon?clamp(size/unit,.00335,.0064):clamp(size/unit,.0053,.0101))*unit;
  float smear=cannon?min(length(heading)*.011,2.7*w):min(length(heading)*.017,4.2*w);
  view.xy+=vec2(axis.y,-axis.x)*v.x*w*1.35+axis*(v.y*(1.9*w+smear)-smear*.7);
 }else if(kind==2.||kind==3.||kind==10.||kind==11.||kind==12.){
  vec3 dir=velocity-vec3(0.,0.,style.x*age);
  float seconds=kind==10.?min(age,timing.y*.022):min(age,.028);
  vec4 tail=modelViewMatrix*vec4(pos-dir*seconds,1.);
  vec2 heading=view.xy-tail.xy*view.z/tail.z;
  vec2 normal=normalize(heading+vec2(.0001));
  float w=size*(1.-.45*life);
  if(kind==10.){
   // Small luminous dashes seen in perspective, thinning into the aim
   // point. Bound the glow in screen space as the gunner zooms.
   float unit=-view.z/projectionMatrix[1][1];
   w=clamp(size/unit,.0031,.009)*unit*(1.-.33*life);
   view=mix(tail,view,.5+v.y*.5);
   view.xy+=normal*v.y*w*1.65;
  }else if(kind==3.){
   float a=seed+style.z*age;
   normal=vec2(cos(a),sin(a));
   view.xy+=normal*v.y*w*1.7;
  }else{
   view=mix(tail,view,.5+v.y*.5);
   view.xy+=normal*v.y*size;
  }
  view.xy+=vec2(normal.y,-normal.x)*v.x*w;
 }else{
  float a=seed*6.28+age*style.z*(kind==30.?.33:kind==31.?.175:1.);
  mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
  if(kind==0.||kind==4.||kind==17.||kind==18.||kind==19.||kind==22.||kind==24.)size*=.25+1.1*sqrt(life);
  if(kind==1.||kind==9.)size*=.38+.74*sin(life*3.14159);
  if(kind==5.)size*=.78+life;
  if(kind==31.)size*=.34+.91*sqrt(life);
  if(kind==30.)size*=.18+.82*smoothstep(0.,.19,life)+.46*life;
  if(kind==25.){
   view.xy+=vec2(v.x*.49+.16*sin(seed*41.+v.y*2.+life*7.),v.y)*(size*(1.-.52*life));
  }else view.xy+=rot*v*size;
 }
 gl_Position=projectionMatrix*view;
 // Projectiles originate just outside the lens. Preserve their actual
 // flight, including the first 30 m, under the long-range depth mapping.
 if((kind==10.||kind==14.||kind==15.)&&gl_Position.w>=2.)
  gl_Position.z=max(gl_Position.z,-.9999*gl_Position.w);
}`
const fragment=`
uniform sampler2D noiseMap;
uniform float snowCover;
varying vec2 v;
varying float life,kind,seed,strength;
void main(){
 float r=length(v);
 vec3 c=vec3(0.);
 float a=0.;
 if(kind==29.){
  vec2 p=vec2(seed*.13,v.y*.94);
  float q=texture2D(noiseMap,p*.66+vec2(.02*life,.1)).r;
  float lace=texture2D(noiseMap,p*2.52+vec2(-.21,-.19)*life).r;
  float rim=1.-smoothstep(.15,.94,r+.58*(q-.52));
  float glow=clamp(1.48*q+.89*lace-.73-r*.28,0.,1.);
  float cover=rim*smoothstep(0.,.44,life)*(1.-smoothstep(.46,1.,life))*strength;
  a=cover*.68;
  c=mix(vec3(.045,.018,.012),vec3(.75,.076,.003),glow*glow)*cover;
  c+=vec3(.85,.35,.035)*smoothstep(.74,.99,glow)*cover;
 }else if(kind==32.){
  // Faint inward-running streaks gather during the rising tone. Reserve
  // the hard white edge for the crack and the outward front.
  vec2 p=vec2(seed,strength);
  vec2 ray=p/(.03+length(p));
  float grain=texture2D(noiseMap,ray*3.1+vec2(life*.097)).r;
  float cloud=texture2D(noiseMap,ray*1.35+p*.018+ray*life*.8).r;
  float band=1.-smoothstep(.0,.44,abs(v.y-.51+.32*(cloud-.5)));
  float gather=smoothstep(.04,.77,life)*(1.-smoothstep(.939,1.,life));
  float strands=.21+.84*smoothstep(.34,.81,grain+.25*(cloud-.44));
  float density=band*strands*gather;
  vec3 tone=v.x<225.?vec3(.039,.25,.96):v.x<375.?vec3(.025,.73,.96):vec3(.49,.098,.96);
  a=.23*density;
  c=tone*density*(.28+life*.35);
 }else if(kind==28.){
  // The world-space edge is exactly the gameplay front, irrespective of
  // model. Use pixel derivatives to keep the white filament thin at zoom.
  float span=life*(2.-life);
  float distanceM=(.48-.56*v.y)*v.x*span;
  float px=max(.048,fwidth(distanceM));
  float width=max(.145,.56*px);
  float rim=1.-smoothstep(max(.0,width-.43*px),width+.65*px,abs(distanceM));
  float behind=max(0.,distanceM);
  float reach=v.x*span;
  float side=smoothstep(-1.35*px,.25*px,distanceM);
  vec2 p=vec2(seed,strength);
  vec2 ray=p/(.25+length(p));
  float striae=texture2D(noiseMap,ray*4.85+p*.016-vec2(life*.11)).r;
  float mist=texture2D(noiseMap,(p+ray*(1.-life)*9.)*.055).r;
  float tail=behind/(.42+reach);
  float veil=(1.-smoothstep(.0,.45,tail))*(.43+.4*striae+.22*mist);
  float wake=exp2(-tail*(13.+3.*striae));
  float glow=exp2(-abs(distanceM)/(.20+px*.8+reach*.012));
  float fade=smoothstep(.008,.066,life)*(1.-smoothstep(.66,1.,life));
  vec3 tone=v.x<225.?vec3(.031,.19,1.):v.x<375.?vec3(.008,.83,.97):vec3(.48,.073,1.);
  float wash=side*(.43*veil+.34*wake)+.18*glow;
  a=(rim*.95+wash*(1.-rim))*fade;
  c=(tone*(wash+.25*glow)*(1.-.73*rim)+vec3(1.13,1.15,1.19)*rim)*fade;
 }else if(kind==23.||kind==26.||kind==27.){
  // A thin compression edge leads an irregular bank of lifted dust.
  // Advect its large features outwards. Keep the fine breakup in map space.
  vec2 p=vec2(seed,strength);
  vec2 radial=p/(.21+length(p));
  float billow=texture2D(noiseMap,(p+radial*(1.-life)*9.)*.031).r;
  float fine=texture2D(noiseMap,p*.115+radial*(1.-life)*.81).r;
  float stream=texture2D(noiseMap,radial*3.1+life*.053).r;
  float d=v.y-.856+(.5-billow)*.079+(.5-fine)*.036;
  float edge=1.-smoothstep(.006,.048+fwidth(d),abs(d));
  float shadow=1.-smoothstep(.016,.095,abs(d+.052));
  float curl=d+.075+.27*life+(billow-.5)*.24;
  float dust=(1.-smoothstep(.007,.27,abs(curl)))*smoothstep(.23,.74,.36*fine+.42*billow+.22*stream);
  float wash=smoothstep(.04,.48,v.y)*(1.-smoothstep(.50,.92,v.y));
  float haze=wash*(.18+.45*billow+.37*stream);
  float decay=smoothstep(.015,.117,life)*(1.-smoothstep(.30,.99,life))*(1.-smoothstep(.92,.999,v.y))*smoothstep(.0,.13,v.y);
  vec3 smoke=mix(vec3(.48,.393,.293),vec3(.69,.78,.85),snowCover);
  vec3 tint=mix(vec3(.99,.88,.69),vec3(.84,.94,1.),snowCover);
  float volume=dust*(.37+.28*stream)+haze*.28;
  a=min(.86,edge*.41+shadow*.34+volume)*decay;
  c=(tint*edge*(.23+.36*stream)+smoke*volume*(.47+.93*billow)+.023*shadow)*decay;
  if(kind>=26.){
   // Rolling compression for concussion and an advancing thermal front.
   float crest=v.y-.856+(billow-.5)*(kind==26.?.069:.021);
   float echo=1.-smoothstep(.005,.037+fwidth(crest),abs(crest+.15));
   float ridge=1.-smoothstep(.012,.065+fwidth(crest),abs(crest));
   float fade=smoothstep(.01,.08,life)*(1.-smoothstep(.52,1.,life));
   vec3 col=vec3(.75,.88,1.);
   float lum=(.77*ridge+.35*echo+.27*volume)*fade;
   if(kind==27.){
    // Licking tongues and a broken incandescent rim. No clean shock
    // ring on the thermal round. The fire underneath outlives this flash.
    float finger=.38*stream+.28*billow+.34*fine;
    float front=v.y-.58-(finger-.42)*.78;
    float band=(1.-smoothstep(.028,.22+fwidth(front),abs(front)))*smoothstep(.31,.67,finger);
    float spark=band*(.63+fine)*fade;
    a=min(.94,a*.29+spark*.88);
    c=c*.12+vec3(1.7,.26+.37*fine,.018)*spark+vec3(.91,.18,.01)*(volume*fade);
   }else{
    lum*=.46+.33*stream+.24*fine;
    c+=col*(.76*lum+.12*echo*fade);
    a*=.84;
    a=min(.93,a+.54*lum);
   }
  }
 }else
 if(kind==33.){
  float w=abs(v.x);
  float veil=(1.-smoothstep(.0,.96,w))*smoothstep(-1.,.51,v.y)*(1.-smoothstep(.7,1.,v.y));
  float core=(1.-smoothstep(.0,.41,w))*smoothstep(-1.,-.12,v.y)*(1.-smoothstep(.86,1.,v.y));
  float fade=1.-smoothstep(.68,1.,life);
  // A little coverage keeps the amber rim distinct on sunlit snow.
  a=fade*min(.83,.78*veil+.55*core);
  c=(vec3(.8,.216,.025)*veil+vec3(1.,.79,.45)*core)*strength*fade;
 }else if(kind==34.){
  float edge=max(0.,1.-r);
  float tip=1.-smoothstep(.05,.34,r);
  float fade=1.-smoothstep(.08,.98,life);
  a=edge*edge*min(1.1,strength*.76)*fade;
  c=(vec3(1.,.36,.06)*edge*edge*edge+vec3(1.,.84,.49)*tip)*strength*fade;
 }else if(kind==14.||kind==15.){
  float body=length(vec2(v.x*1.6,(v.y-.43)*2.45));
  float core=(1.-smoothstep(.38,1.,body));
  float blur=(1.-smoothstep(.0,.63,abs(v.x)))*smoothstep(-1.,.51,v.y)*(1.-smoothstep(.41,.8,v.y));
  float rim=1.-smoothstep(.66,1.,length(vec2(v.x,(v.y-.32)*1.5)));
  a=max(.9*rim,.49*blur);
  c=mix(vec3(.032,.041,.046)*a,vec3(1.,.95,.79),.80*core)+vec3(.39,.39,.35)*blur;
 }else if(kind==10.){
  float core=(1.-smoothstep(.05,.46,abs(v.x)))*smoothstep(-1.,.51,v.y)*(1.-smoothstep(.65,.94,v.y));
  float halo=pow(max(0.,1.-abs(v.x)),2.)*smoothstep(-1.,.82,v.y)*(1.-smoothstep(.6,1.,v.y));
  c=(vec3(1.,.94,.76)*core+vec3(.94,.49,.21)*halo)*strength;
 }else if(kind==2.||kind==11.||kind==12.){
  float f=pow(1.-abs(v.x),2.)*(.54+.46*v.y)*(1.-smoothstep(.88,1.,v.y));
  c=(kind==11.?vec3(.65,.78,.85):mix(vec3(.94,.31,.095),vec3(1.,.96,.75),f))*f*strength*(1.-.68*life*life)*2.1;
 }else if(kind==3.){
  if(r>1.-.26*abs(v.y))discard;
  a=(1.-smoothstep(.68,1.,life))*.96;
  c=mix(vec3(.021,.017,.015),vec3(.91,.28,.05),max(0.,.5-2.*life))*(.5+seed)*a;
 }else if(r>1.)discard;
 else if(kind==20.||kind==21.){
  float fall=1.-r;
  float flare=fall*fall*fall*(.34+2.9*exp(-r*r*114.));
  vec3 bulb=kind==20.?vec3(.18,.74,1.):vec3(1.,.61,.26);
  c=bulb*strength*flare*smoothstep(0.,.17,life)*(1.-smoothstep(.42,1.,life));
 }else if(kind==5.){
  c=vec3(1.,.353,.069)*pow(1.-r,3.)*pow(1.-life,2.)*strength;
 }else if(kind==13.){
  float n=texture2D(noiseMap,v*2.7+seed).r;
  float fine=texture2D(noiseMap,v*8.6+life*.35).r;
  float rr=r+(.5-n)*.093+(.5-fine)*.038;
  float front=(1.-smoothstep(.003,.051,abs(rr-.925)))*(.2+.8*fine);
  float mist=(1.-smoothstep(.015,.14,abs(rr-.872)))*smoothstep(.24,.74,.67*n+.33*fine);
  float tail=1.-smoothstep(.005,.042,abs(rr-.69));
  float f=(1.-smoothstep(.13,1.,life))*strength;
  a=(.36*front+.47*mist)*f;
  c=mix(vec3(.52,.46,.37),vec3(.76,.83,.88),snowCover)*a+vec3(.98,.94,.79)*(.092*front+.013*tail)*f;
 }else if(kind==6.||kind==7.){
  float edge=smoothstep(.72,.93,r)*(1.-smoothstep(.93,.985,r));
  float ripple=smoothstep(.54,.65,r)*(1.-smoothstep(.65,.69,r));
  float n=texture2D(noiseMap,v*1.7).r;
  float f=(edge+.55*ripple)*(.4+n)*strength*(1.-life);
  c=f*(kind==6.?vec3(.52,.86,.98):vec3(1.,.7,.34));a=kind==6.?f*.52:0.;
 }else{
  float q=texture2D(noiseMap,v*.65+vec2(seed,life*.22)).r;
  float detail=texture2D(noiseMap,v*1.93+vec2(0.,-life*.38)).r;
  float n=q*.74+detail*.26;
  float edge=1.-smoothstep(.16,1.,r+(.5-n)*.97);
  edge*=1.-smoothstep(.84,1.,r);
  if(kind==30.){
   // Rolling cloud lobes cool from white through amber into oily smoke.
   // Their bright fronts break along the moving noise field.
   float lace=texture2D(noiseMap,v*4.74+q*.53+vec2(life*.51,seed)).r;
   float x=r+.48*(.5-q)+.20*(.5-detail)+.11*(.5-lace);
   float mass=(1.-smoothstep(.48,.91,x))*(1.-smoothstep(.8,1.,r));
   float heat=1.09-.48*x-.99*life+1.24*(n-.5)+.28*(lace-.5)+.075*sin(life*3.14159);
   vec3 tint=mix(vec3(.021,.013,.009),vec3(.11,.081,.071),n*life);
   tint=mix(tint,vec3(.71,.064,.003),smoothstep(.18,.47,heat));
   tint=mix(tint,vec3(1.,.38,.018),smoothstep(.48,.76,heat));
   tint=mix(tint,vec3(1.,.94,.56),smoothstep(.73,1.03,heat));
   a=mass*strength*smoothstep(0.,.063,life)*(1.-smoothstep(.48,1.,life));
   c=tint*a+vec3(.42,.062,.003)*smoothstep(.43,.88,heat)*mass*(1.-life);
  }else if(kind==31.){
   // Cooler, light-absorbing smoke. Curl the silhouette as the mass
   // rises and keep a faint fire-lit underside until the gas burns out.
   float curl=texture2D(noiseMap,v*3.1+vec2(seed+q*.5,life*.67-q*.46)).r;
   float x=r+(.5-n)*.86+(.5-curl)*.37;
   float soot=(1.-smoothstep(.42,.99,x))*(1.-smoothstep(.83,1.,r));
   float hot=(1.-smoothstep(0.,.24,life))*smoothstep(.51,.91,curl);
   a=soot*strength*smoothstep(0.,.071,life)*(1.-smoothstep(.52,1.,life));
   vec3 tint=mix(vec3(.0012,.0014,.0019),vec3(.014,.0145,.016),smoothstep(.31,.82,n+.21*(curl-.5)));
   c=(tint+vec3(.093,.016,.002)*hot)*a;
  }else if(kind==19.||kind==22.){
   // Blue smoke at the extraction point and cool steam from the paper mill.
   a=smoothstep(.04,.9,edge)*smoothstep(0.,.08,life)*(1.-smoothstep(.28,1.,life))*strength;
   vec3 tint=kind==22.?vec3(.73,.766,.795):mix(vec3(.026,.315,.74),vec3(.4,.68,.78),life);
   c=tint*(.38+1.18*n)*a;
  }else if(kind==25.){
   float heat=clamp(.65-.53*v.y+.62*(n-.5)-life*.59,0.,1.);
   float tip=1.-smoothstep(.17,1.,abs(v.x)*(.83+v.y*.49)+r*.45+.45*(.5-n));
   a=tip*edge*(1.-life)*.56;
   c=mix(vec3(.64,.014,.003),vec3(1.,.345,.022),heat)*a*strength*2.15;
  }else if(kind==24.){
   float dense=smoothstep(.04,.77,edge)*smoothstep(0.,.11,life)*(1.-smoothstep(.19,1.,life));
   a=strength*dense;
   c=mix(vec3(.39,.331,.274),vec3(.62,.648,.67),snowCover*.6)*(.52+.92*n)*a;
  }else if(kind==18.){
   // Dry, fast ground ejecta. Keep the edges broken as the bright
   // impact loses heat and the dust opens into a transparent veil.
   a=smoothstep(.04,.90,edge)*smoothstep(0.,.062,life)*(1.-smoothstep(.14,.97,life))*strength;
   vec3 tint=mix(vec3(.29,.259,.215),vec3(.74,.82,.88),snowCover);
   c=(tint*(.27+1.36*n)+vec3(1.,.69,.32)*.65*exp(-16.*life))*a;
  }else if(kind==0.||kind==4.||kind==17.){
   a=edge*smoothstep(0.,.085,life)*(1.-smoothstep(.24,1.,life))*strength;
   vec3 tint=kind==4.?vec3(.69,.86,.97):mix(vec3(.073,.055,.041),vec3(.114,.129,.15),life);
   if(kind==17.)tint=mix(vec3(.28,.225,.174),vec3(.68,.75,.80),snowCover);
   c=tint*(.22+1.53*n)*a;
  }else{
   float fire=clamp((1.-life)*.81+n*.56-r*.57,0.,1.);
   vec3 tint=mix(vec3(.92,.032,.006),vec3(1.,.44,.029),smoothstep(.12,.77,fire));
   tint=mix(tint,vec3(1.,.99,.75),smoothstep(.73,1.,fire));
   if(kind==9.)tint=vec3(.23,.82,1.);
   c=tint*edge*strength*(1.-smoothstep(.10,.99,life))*(.66+1.47*n);
   a=.38*edge*(1.-life);
  }
 }
 gl_FragColor=vec4(c,a);
}`
function noise(){
 const n=128,bytes=new Uint8Array(n*n),q=new Float32Array(n*n)
 for(let s=4;s<=n;s*=2){
  const grid=Float32Array.from({length:s*s},()=>rand()-.5)
  function sample(x,y){return grid[(x%s)+s*(y%s)]}
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
   const x=i*s/n,y=j*s/n,a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b
   let z=sample(a,b)*(1-u)*(1-v)+sample(a+1,b)*u*(1-v)+sample(a,b+1)*(1-u)*v+sample(a+1,b+1)*u*v
   q[i+n*j]+=z*Math.pow(4/s,.44)
  }
 }
 for(let i=0;i<bytes.length;i++)bytes[i]=Math.round(255*clamp(.5+q[i]*.67,0,1))
 const tex=new T.DataTexture(bytes,n,n,T.RedFormat)
 tex.magFilter=tex.minFilter=T.LinearFilter;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true
 return tex
}
G.effects=function(env){
 const {scene,impactLights}=env,plume=G.plume(env)
 const max=env.display?.particles??4096,quad=new T.PlaneGeometry(2,2)
 function particles(count,order){
  const geo=new T.InstancedBufferGeometry()
  geo.index=quad.index;geo.setAttribute('position',quad.attributes.position);geo.setAttribute('uv',quad.attributes.uv)
  const attrs=[]
  for(const k of ['origin','velocity','timing','style']){
   const n=attrs.length<2?3:4
   const attr=new T.InstancedBufferAttribute(new Float32Array(n*count),n).setUsage(T.DynamicDrawUsage)
   attrs.push(attr);geo.setAttribute(k,attr)
  }
  const batch=new T.Mesh(geo,material)
  batch.frustumCulled=false;batch.renderOrder=order;batch.visible=false;geo.instanceCount=0
  scene.add(batch)
  return {attrs,batch,geo}
 }
 const uniforms={time:{value:0},noiseMap:{value:noise()},snowCover:{value:0}}
 const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms,transparent:true,
  blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,depthTest:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
 const {attrs,geo,batch}=particles(max,23)
 // One instanced draw below drifting smoke. Horizontal slices share a
 // moving density field so their silhouettes stay attached during orbit.
 const fireLimit=max<2000?182:282,layers=max<2000?4:6
 const beds=particles(fireLimit*layers,21)
 beds.batch.name='120 mm residual fires'
 beds.batch.material=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
  blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:`
   attribute vec3 origin,velocity;
   attribute vec4 timing;
   varying vec2 uvFire;
   varying vec4 state;
   void main(){
    float z=timing.x;
    vec2 axis=velocity.xy;
    vec2 extent=vec2(velocity.z+timing.y,velocity.z);
    vec2 q=position.xy*(z<0.?extent*3.45:extent*1.25);
    uvFire=q/extent;
    state=vec4(z,timing.zw,velocity.z);
    vec3 p=origin;
    p.xy+=mat2(axis,vec2(-axis.y,axis.x))*q;
    if(z>0.)p+=vec3(.39,.21,1.5)*velocity.z*z;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   uniform sampler2D noiseMap;
   uniform float time;
   varying vec2 uvFire;
   varying vec4 state;
   void main(){
    float z=state.x,heat=state.y,phase=state.z;
    vec2 q=uvFire;
    float r=length(q);
    float pulse=.91+.06*sin(phase+time*6.7)+.03*sin(time*13.-phase);
    if(z<0.){
     // Soft additive spill preserves the texture of the street or snow.
     float mottling=texture2D(noiseMap,q*.23+phase).r;
     float spill=exp(-.55*r*r)*(1.-smoothstep(2.15,3.35,r+.42*(mottling-.5)));
     gl_FragColor=vec4(vec3(.43,.119,.014)*spill*heat*pulse*(.65+.69*mottling),0.);
     return;
    }
    vec2 flow=vec2(.13,.21)*(time-z*.8);
    vec2 base=q*vec2(.35,.31)+phase;
    float broad=texture2D(noiseMap,base*.69-flow*.47).r;
    float curl=texture2D(noiseMap,base*1.3-flow+vec2(.23*broad,-.14*broad)).r;
    float lace=texture2D(noiseMap,base*2.9-flow*1.27+curl*.15).r;
    float fuel=broad*.47+curl*.35+lace*.18;
    float edge=.69-.65*z-.91*r+(fuel-.5)*1.17;
    float a=smoothstep(-.15,.22,edge)*heat*(1.-smoothstep(.88,1.22,r))*.63;
    float hot=smoothstep(.02,.64,edge+.35*(lace-.4));
    vec3 col=mix(vec3(.74,.082,.003),vec3(1.53,.56,.05),hot);
    col=mix(col,vec3(1.85,1.27,.45),smoothstep(.64,.99,hot));
    gl_FragColor=vec4(col*pulse*a,a);
   }`})
 function firebed(p,r,angle,span,heat){
  const n=beds.geo.instanceCount
  if(n>=layers*fireLimit)return false; if(heat<=0)return true
  const [pos,axis,params]=beds.attrs,dx=Math.cos(angle),dy=Math.sin(angle)
  const phase=(p.x*.37+p.y*.19)%17
  for(let j=0;j<layers;j++){
   pos.setXYZ(n+j,p.x,p.y,p.z)
   axis.setXYZ(n+j,dx,dy,r)
   params.setXYZW(n+j,j?(j-1)/(layers-1):-1,span,heat,phase)
  }
  beds.geo.instanceCount+=layers;beds.batch.visible=true
 }
 // Keep long-lived soot out of the flash/spark ring. A burst of rotary
 // fire must not wipe a column out of the sky. Only allocate on rupture.
 const sootCount=max<2000?112:max<4096?160:224
 let soot=null,crown=0,clearAt=0
 let t=0,cursor=0,light=0,lastFX=0,smokeTick=0
 const fires=[],waves=[]
 // Keep this separate from short-lived particle lights and the pressure
 // front. A simultaneous smaller blast must not replace the heavy flash.
 const dazzle={p:new V(),age:Infinity,strength:0}
 function overload(p,strength){
  dazzle.p.copy(p);dazzle.p.z+=1.35
  dazzle.age=0;dazzle.strength=strength
 }
 geo.instanceCount=0
 // Publish only the new contiguous section of the particle ring. A wrap
 // needs two ranges, regardless of the number of bursts in this frame.
 let writes=0,debris=0
 function commit(){
  if(beds.batch.visible)for(const a of beds.attrs.slice(0,3)){
   a.clearUpdateRanges();a.addUpdateRange(0,beds.geo.instanceCount*a.itemSize);a.needsUpdate=true
  }
  if(!writes)return
  const n=Math.min(writes,max),start=(cursor-n+max)%max,first=Math.min(max-start,n)
  for(const a of attrs){
   const stride=a.itemSize
   a.clearUpdateRanges()
   a.addUpdateRange(start*stride,first*stride)
   if(first<n)a.addUpdateRange(0,(n-first)*stride)
   a.needsUpdate=true
  }
  writes=0
 }
 function billow(p,x,y,z,w,life,alpha,delay){
  if(!soot){soot=particles(sootCount,22);soot.batch.name='Tank smoke'}
  const {attrs,geo,batch}=soot,i=crown
  crown=(i+1)%sootCount
  attrs[0].setXYZ(i,p.x,p.y,p.z)
  attrs[1].setXYZ(i,x,y,z)
  attrs[2].setXYZW(i,t+delay,life,w,31)
  attrs[3].setXYZW(i,.86,rand(),rand()-.5,alpha)
  geo.instanceCount=Math.max(geo.instanceCount,i+1)
  clearAt=Math.max(clearAt,t+delay+life)
  batch.visible=true
 }
 function clearSmoke(){
  if(!soot)return
  soot.batch.visible=false;soot.geo.instanceCount=0;crown=clearAt=0
 }
 function emit(kind,p,x,y,z,size,duration,gravity=0,strength=1,delay=0){
  // Thin only secondary sparks and spray. Traces, impact cues, flames
  // and the heavy shock front keep their timing at every quality level.
  if((kind===4||kind===11&&gravity>0)&&max<4096&&++debris%(max<2000?2:3)===0)return
  const index=cursor
  cursor=(cursor+1)%max
  geo.instanceCount=Math.max(geo.instanceCount,index+1)
  attrs[0].setXYZ(index,p.x,p.y,p.z)
  attrs[1].setXYZ(index,x,y,z)
  attrs[2].setXYZW(index,t+delay,duration,size,kind)
  attrs[3].setXYZW(index,gravity,rand(),(rand()-.5)*(kind===3?28:2),strength)
  writes++
  lastFX=Math.max(lastFX,t+duration+delay);batch.visible=true
 }
 function flash(p,power){
  const f=impactLights.value[light++%impactLights.value.length]
  f.set(p.x,p.y,p.z+(power<.8?.64:2.1),power)
 }
 function trail(from,to,duration,width,blue=false){
  const speed=to.clone().sub(from).divideScalar(duration)
  const gravity=blue?0:41
  emit(blue?11:10,from,speed.x,speed.y,speed.z+gravity*duration*.5,width,duration,gravity,1.52)
 }

 function shell(from,to,duration,weapon){
  // Preserve the launch point and the point picked at trigger time.
  // The optic may keep slewing while several rounds are in flight.
  const v=to.clone().sub(from).divideScalar(duration)
  const g=weapon===1?52:32
  emit(weapon===1?14:15,from,v.x,v.y,v.z+g*duration*.5,weapon===1?.45:.81,duration,g)
 }
 const muzzle=new V()
 function guard(p,to,cover=false){
  // Clear the face of the wall, keeping the real line of fire and the
  // original occlusion test. All three cues use the existing FX batch.
  const dx=to.x-p.x,dy=to.y-p.y,d=Math.hypot(dx,dy)
  const out=Math.min(.32,.54/Math.max(.01,d))
  muzzle.set(p.x+dx*out,p.y+dy*out,p.z+.12)
  if(cover){
   // A slightly longer luminous trace, without impact or hit effects.
   emit(34,muzzle,0,0,0,1.8,.18,0,2.1)
   if(d>.32)emit(33,muzzle,to.x-muzzle.x,to.y-muzzle.y,to.z-muzzle.z,.31,.235,0,1.65)
   return
  }
  emit(34,muzzle,0,0,0,1.52,.172,0,1.92)
  emit(0,muzzle,.16,-.05,1,.62,.56,0,.32)
  if(d>.32)emit(33,muzzle,to.x-muzzle.x,to.y-muzzle.y,to.z-muzzle.z,.235,.177,0,1.31)
  emit(34,to,0,0,.24,.58,.103,0,.63,.103)
  if(rand()<.4)emit(0,to,0,0,.45,.5,.28,0,.31,.098)
 }
 function gather(p,radius,duration,height){pressure(p,radius,duration,true,height,32)}
 function pressure(p,radius,duration,heavy,height,mode=23,age=0,damageRadius){
  const con=mode===26,heat=mode===27
  const r=radius*(con?1.12:1)
  const h=p.clone()
  if(heavy||con||heat){
   // A roof impact still lifts dust from the street below. An ice breach
   // remains flat. The low skirt, refraction and its echo share one clock.
   const at=height||(()=>p.z)
   h.z=at(h.x,h.y)
   const arc=TAU/64
   const middle=[],far=[]
   for(let j=0;j<64;j++){
    const dx=r*Math.cos(j*arc),dy=r*Math.sin(j*arc)
    middle.push(at(h.x+dx*.5,h.y+dy*.5))
    far.push(at(h.x+dx*1.08,h.y+dy*1.08))
   }
   for(let j=0;j<64;j++){
    const k=(j+1)&63,index=cursor
    emit(mode,h,Math.cos(j*arc),Math.sin(j*arc),0,r,duration,0,1,-age)
    attrs[3].setXYZW(index,middle[j],middle[k],far[j],far[k])
   }
  }else{
   h.z+=.95
   emit(13,h,0,0,1.1,r,duration,0,.85)
  }
  if(mode===32)return
  // Constrain refraction at the origin. A large offset on a narrow
  // crest folds the sampled image back on itself, doubling a white rim.
  waves.push({p:h,start:t-age,duration,r,heavy,sonic:mode===28,force:heat?.075:con?1.22:1})
  // The non-destructive pulse refracts the scene but produces no ejecta.
  if(mode===28)return
  // Dust rises behind the crest. Leave room for outward travel and puff growth.
  const dustRadius=mode===23&&damageRadius?Math.min(r,damageRadius):0
  const skirt=dustRadius?.68*dustRadius/r:1
  const count=heavy?(max<2000?58:86):19
  const turn=rand()*TAU
  for(let i=0;i<count;i++){
   const a=turn+TAU*(i+rand())/count,f=skirt*(heavy?.51+.36*rand()+.075*Math.sin(9*a):rand()*.62+.29)
   const delay=duration*(1-Math.sqrt(1-f))
   const x=Math.cos(a),y=Math.sin(a)
   const spot=new V(p.x+x*f*r,p.y+y*f*r,p.z+.22)
   if((heavy||con||heat)&&height)spot.z=height(spot.x,spot.y)+.54
   const speed=dustRadius?dustRadius*(.08+.11*rand()):heavy?7+rand()*12:4+rand()*3
   const size=dustRadius?dustRadius*(.10+.10*rand()):heavy?4.8+rand()*5.6:1.55*(1+rand())
   const lifetime=heavy?.77+rand()*.98:.56+rand()*.72
   if(heat){
    emit(i%3?25:1,spot,x*speed*.27,y*speed*.27,2.4+rand()*4,size*(.39+.32*rand()),lifetime*.71,1,.97,delay)
    continue
   }
   if(con){
    emit(24,spot,x*speed*1.4,y*speed*1.4,1.67+rand()*2.1,size*1.18,lifetime*.87,1.7,.67,delay)
    continue
   }
   emit(17,spot,x*speed,y*speed,2+rand()*(heavy?4.2:2),size,lifetime,1.7,heavy?.51+.34*rand():.45,delay)
   if(heavy&&i%4===0){
    spot.z+=.44
    emit(3,spot,x*speed*1.18,y*speed*1.18,4+rand()*8,.12+rand()*.38,.41+rand()*.73,21,.98,delay+.043)
   }
  }
 }
 // Heat lingers on the surface for the same interval as the damage.
 // Re-emit short-lived patches into the existing particle ring. This keeps
 // the ground fire alive even if a long burst wraps the ring on a phone.
 const patches=[]
 function incendiary(p,r,seconds,height,wet,surface,heavy=false){
  const large=r>=12,n=large?(max<2000?19:31):(max<2000?8:11),turn=rand()*TAU
  // Keep the whole playable fire field represented even on a full 40 mm
  // magazine. Compact rounds share a smaller set of fire emitters.
  const cap=max<2000?134:194
  if(patches.length+n>cap)patches.splice(0,patches.length+n-cap)
  for(let i=0;i<n;i++){
   // Give every part of the footprint a flame. Area-stratified points
   // fill the centre too. Keep random motion within the assigned patch.
   const a=turn+2.39996323*i+(rand()-.5)*.105
   const span=.91*Math.sqrt(i/(n-1))
   const x=p.x+Math.cos(a)*span*r,y=p.y+Math.sin(a)*span*r
   const water=wet(x,y)
   if(water&&!surface)continue
   const at=t+(large?.54:.26)*(1-Math.sqrt(1-span))+.07*rand()
   const pos=new V(x,y,height(x,y)+.34)
   const size=r*(large?.26+.07*rand():.417+.088*rand())*(max<2000?1.16:1)
   patches.push({heavy,p:pos,size,age:at,next:at,end:t+seconds,glow:at,phase:rand()*8,
    water,surface,base:pos.z,probe:at})
  }
 }
 // Amortize the first contact and any resampling over the expanding front.
 // On a static roof the cost is one ray per patch over its entire life.
 let rays=0
 function placeFire(f){
  if(!f.surface)return true
  const moving=f.roof&&f.surface.moving(f.roof)
  if(moving&&f.probe===Infinity)f.probe=t
  if(t<f.probe)return true
  if(!rays)return f.roof!==undefined
  rays--
  const h=f.surface.sample(f.p.x,f.p.y)
  // A persistent ember may begin at a facade or on top of a tall roof.
  // Once it finds support, its fallback is the street beneath the rubble.
  if(h&&f.structure&&f.roof===undefined)f.base=f.surface.floor(f.p.x,f.p.y)+.34
  f.roof=h?.id||null
  f.p.z=h?Math.max(f.base,h.p.z+.34):f.base
  f.probe=f.roof&&f.surface.moving(f.roof)?t+.14:Infinity
  if(!h){
   f.surface=null
   if(f.water){f.end=t;return false}
  }
  return true
 }
 const lip=new V()
 function burn(){
  for(let i=patches.length-1;i>=0;i--){
   const f=patches[i]
   if(t>f.end){patches.splice(i,1);continue}
   if(f.heavy&&t>=f.age&&(!f.surface||f.roof!==undefined))firebed(f.p,Math.min(4,.51*f.size),f.phase,0,Math.min(1,(t-f.age)*4,f.end-t)*.73)
   if(t<f.next||!placeFire(f))continue
   f.next=t+.141+rand()*.083
   const r=f.size,age=t-f.age
   const flicker=.81+.16*Math.sin(age*3.1+f.phase)
   const heat=(1-Math.exp(-7*(age+.14)))*Math.min(1,(f.end-t)*.89)*flicker
   if(t>=f.glow){
    f.glow=t+.43
    emit(29,f.p,0,0,0,r*1.18,Math.min(.94,f.end-t),0,heat*.91)
   }
   lip.copy(f.p)
   lip.x+=.55*r*(rand()-.5);lip.y+=.55*r*(rand()-.5)
   const strength=.33+heat*.79
   const h=(.79+rand()*.68)*strength*Math.min(3.2,.35*r)
   if(!f.heavy)emit(25,lip,.86,.49,2.1+rand()*2.2,h,.44+rand()*.55,1.3,1.42*heat)
   if(!f.heavy&&rand()<.54)emit(1,lip,.46,.39,1.55,h*.68,.48,1.35,.76*heat)
   if(rand()<.53){
    lip.z+=.81
    emit(0,lip,3.8,1.32,2.71+rand()*3.24,2.6+rand()*2.66,1.92+rand()*.68,.28,.52*heat)
   }
   if(rand()<.33)emit(2,lip,.7+rand()*3,rand()*2,4.2+rand()*4.83,.083,.9,5,1.17*heat)
   if(rand()<.10)flash(lip,.14*heat)
  }
 }
 function ignite(p,r,life,id,smoulder=false,surface=null,heavy=false){
  const prior=fires.find(f=>f.structure===id)
  if(prior){
   prior.heavy||=heavy;prior.smoulder||=smoulder;prior.p.lerp(p,.72);prior.end=Math.max(prior.end,t+life);prior.size=Math.max(r,prior.size)
   if(surface)Object.assign(prior,{surface,probe:t,base:p.z,roof:undefined,fall:null})
   return
  }
  if(fires.length>=24)fires.shift()
  fires.push({p:p.clone(),end:t+life,size:r,next:t,structure:id,heavy,smoulder,surface,probe:t,base:p.z})
 }
 function fuel(p,u,chain){
  const r=u.radius,k=u.k,head=p.clone(),pos=p.clone()
  head.z+=u.h*.54
  const cost=max<2000?.5:max<4096?.74:1,count=Math.round((chain?18:26)*cost)
  flash(head,1.35+.68*k)
  overload(head,chain?.53:.91)
  emit(5,head,0,0,4,r*1.22,.49,0,1.35)
  // Retain the original envelope. Stretch the burning cloud's clock,
  // including drift, buoyancy and spin, independently of blast damage.
  // A hot cap rolls off first. Feed a narrower, darker stem from
  // below and let the wind carry the head away as the supply cuts off.
  // Emit behind the burning gas so soot never hides the initial flash.
  const wind=2.7+.62*k,rise=14.1+8.7*k
  const billows=Math.round((chain?21:30)*cost),life=15.8+2.25*k
  for(let i=0;i<billows;i++){
   const f=i/billows,cap=f<.22,a=2.4*i+u.id,s=Math.sin(a),c=Math.cos(a)
   const delay=cap?1.67+.55*rand():1.85+9.84*(f-.22)/.78
   const spread=cap?.215:.072,w=r*(cap?.54+.17*rand():.38+.18*rand())*(cost<.6?1.12:1)
   pos.copy(cap?head:p);pos.x+=c*r*spread;pos.y+=s*r*spread
   pos.z+=cap?.29*r:rand()*1.8
   const end=life-1.6*rand()-f*.39,drift=cap?1.13:.62
   billow(pos,wind+drift*c,1.08+drift*s,rise*(cap?.95+.11*rand():.66+.23*rand()),
    w,end-delay,cap?.91:.98,delay)
  }
  for(const attr of soot.attrs)attr.needsUpdate=true
  const slow=2.72+.41*k
  function lobe(p,vx,vy,vz,size,lifetime,gravity,alpha,lag=0){
   emit(30,p,vx/slow,vy/slow,vz/slow,size,lifetime*slow,gravity/(slow*slow),alpha,lag)
  }
  lobe(head,2.1,1.02,r*.74,r*.56,1.94,1,.97)
  // Wide skirt first, then a second, taller bloom over the crown.
  for(let j=0;j<count;j++){
   const a=j*2.4+rand()*.41,dx=Math.cos(a),dy=Math.sin(a)
   const top=j%3!==0,s=(top?.12:.29)*r*(.46+rand()*.58)
   const vz=(top?.80:.26)*r*(.84+.32*rand()),w=r*(.25+.25*rand())
   pos.copy(top?head:p);pos.x+=dx*s;pos.y+=dy*s;pos.z+=.14*r*rand()
   const v=r*(top?.072:.19)*(.84+rand()*.36),delay=top?.17+.69*rand():.25*rand()
   lobe(pos,dx*v+1.7,dy*v+.72,vz,w,(top?1.8:1.04)+rand()*.65,1.45,.95,delay)
  }
  ignite(p,Math.min(11.5,r*.25),6.8+.9*k,u.key)
 }
 function burst(p,size,water=false,linger=0,structure=null,round,damageRadius){
  const k=size/8
  if(water){
   const h=p.clone();h.z+=.45
   emit(6,h,0,0,.03,3+size*2.7,1.3+k*1.6,0,1.34)
   emit(6,h,0,0,.02,3+size*1.54,1+k*1.5,0,.86,.14)
   for(let j=0;j<7+size*2;j++){
    const a=rand()*TAU,r=(.36+rand())*size*1.2
    const speed=(.72+rand()*.83)*(7+size*1.6)
    emit(4,h,Math.cos(a)*r,Math.sin(a)*r,speed,.32+size*(.09+rand()*.34),speed/17,34,.81)
   }
   for(let j=0;j<size*6;j++){
    const a=rand()*TAU,r=(.56+rand())*size*1.6,speed=6+rand()*size*2.9
    emit(11,h,Math.cos(a)*r,Math.sin(a)*r,speed,.13+rand()*.16,speed/17,34,1.05)
   }
   return
  }
  const light=size<3,heavy=size>9,lip=p.clone()
  lip.z+=light?.38:.81
  if(round==='wave'||round==='ember'){
   // An impulse is a short flash and lateral grit. Burning fuel trails
   // orange droplets and secondary flashes without an HE debris tower.
   const heat=round==='ember',big=size>=8
   flash(p,heat?(big?2.35:.68):(big?2.85:.87))
   emit(5,lip,0,0,2,size*(heat?1.57:1.85),heat?.132:.108,0,heat?1.15:1.02)
   plume.burst(p,size,round)
   const count=big?34:14
   for(let j=0;j<count;j++){
    const a=TAU*(j+rand())/count,x=Math.cos(a),y=Math.sin(a)
    const v=(big?1:.5)*(heat?6+rand()*12:16+rand()*28)
    if(heat){
     const u=(big?1:.62)*(4.7+rand()*16),time=u/11
     emit(2,lip,x*v,y*v,u,.16+.18*rand(),time,22,1.61)
     if(j%2===0)emit(25,lip,.68*x*v,.68*y*v,.72*u,.68+.15*size*rand(),time*.64,16,1.35,.052)
     if(j%4===0)emit(1,lip,.3*x*v,.3*y*v,.6*u,size*(.37+.4*rand()),.49+rand()*.36,4,1.08,.12+.17*rand())
    }else{
     emit(3,lip,x*v,y*v,3+rand()*6,.12+rand()*.24,.44+rand()*.38,22,.86)
     emit(24,lip,x*.72*v,y*.72*v,1.7+rand()*3,size*(.27+.24*rand()),.67+.46*rand(),2.4,.48,.027)
    }
   }
   return
  }
  flash(p,light?.218:heavy?5.4:1.55)
  emit(5,lip,0,0,3,size*(light?1.06:1.93),light?.058:heavy?.205:.127,0,light?1.03:1.68)
  if(light){
   // Distinct per-round footprints. The plumes naturally run together
   // on a sustained sweep, with gaps through which targets stay visible.
   const a=rand()*TAU,x=Math.cos(a),y=Math.sin(a)
   emit(1,lip,x*.65,y*.65,4.2,1.08+rand()*.36,.088,0,1.44)
   const spread=damageRadius?damageRadius/4.2:1
   emit(18,lip,x*1.56*spread,y*1.56*spread,4.4+rand()*1.5,(1.34+rand()*.65)*spread,.75+rand()*.46,3.3,.52)
   emit(18,lip,-x*2.35*spread,-y*2.35*spread,2.1+rand()*2.9,1.5*spread,.51+rand()*.24,4.2,.56,.022)
   emit(0,lip,(.71+x*.46)*spread,-.36*spread,2.24,(1.4+rand()*.36)*spread,.92+rand()*.5,0,.24,.063)
   for(let j=0;j<5;j++){
    const a=rand()*TAU,r=2+rand()*5.7,v=3.3+rand()*5.2
    emit(3,lip,Math.cos(a)*r,Math.sin(a)*r,v,.075+rand()*.117,v/11,22,.88)
   }
   for(let j=0;j<2;j++)emit(2,lip,rand()*18-9,rand()*18-9,6+rand()*11,.11,.09+rand()*.08,16,1.09)
   return
  }
  plume.burst(p,size,round,damageRadius)
  // Solid fragments with ballistic ash trails, followed by slower
  // masonry and a few incandescent sparks breaking from the core.
  const chunks=heavy?49:17
  for(let j=0;j<chunks;j++){
   const a=TAU*(j+rand())/chunks,r=(heavy?15:7)+size*(.28+rand()*1.97)
   const x=r*Math.cos(a),y=r*Math.sin(a),z=5+rand()*(7+k*16)
   const width=.11+k*rand()*.31
   emit(3,lip,x,y,z,width,z*.057,34)
   if(j%2===0)emit(2,lip,x*1.26,y*1.26,z*1.53,.1+.144*rand(),.13+rand()*(.09+k*.18),25,1.31)
   if(j%4===0)for(let q=1;q<9;q++){
    const u=q*(.034+width*.057)
    if(u>z*.046)break
    const v=new V(lip.x+x*u,lip.y+y*u,lip.z+z*u-17*u*u)
    emit(0,v,1.4*x/(r+.1),.6,1.8,1.8*width+.45+.16*(8-q),.46+.48*rand(),0,.72,u)
   }
  }
  if(linger)fires.push({p:p.clone(),end:t+linger,size,next:t,structure})
 }
 function collapse(p){
  for(let k=0;k<34;k++){
   const a=k*2.4,r=4+rand()*6
   emit(17,p,Math.cos(a)*r,Math.sin(a)*r,rand()*5,3.2+r*.45,1.1+rand()*1.4,4,.79,.07+rand()*.34)
   emit(3,p,Math.cos(a)*r,Math.sin(a)*r,rand()*11,.32+rand()*.44,.65+rand()*.3,25,.71,.18)
  }
 }
 // Pressure escapes at the actual foundation perimeter as the floors
 // land. These delayed puffs are independent of the earlier shell burst.
 function dust(vents,material,id,box){
  const light=material==='wood'||material==='sheet'
  const scale=light?.62:1
  const p=new V(),extent=Math.min(9,Math.max(1,box.max.z-box.min.z))
  const n=vents.length
  for(let i=0;i<n;i++){
   const [x,y,z,dx,dy]=vents[i],jitter=rand()*.37
   p.set(x,y,z)
   const a=Math.atan2(dy,dx)+(rand()-.5)*.81,r=1.6+rand()*2.9
   const u=Math.cos(a)*r,v=Math.sin(a)*r
   emit(24,p,u,v,.57+rand()*.55,scale*(4.4+rand()*4),1.9+rand()*2.2,.23,.71,jitter)
   if(i%2===0){
    p.z+=.6
    emit(24,p,.41*u+1.24,.47*v+.32,1.05+rand()*1.14,scale*(6+rand()*6.41),
     3.9+rand()*2.58,.034,.38,jitter+.19)
   }
   if(i%3===0)emit(3,p,u*2,v*2,3+rand()*5,.22+rand()*.19,.68,19,.68,jitter)
  }
  // A sinking cloud grows through the remaining floor stack then drifts.
  const c=box.getCenter(new V())
  for(let i=0;i<8;i++){
   const a=i*2.4,r=rand()*.42
   p.set(c.x+Math.cos(a)*r*(box.max.x-box.min.x),c.y+Math.sin(a)*r*(box.max.y-box.min.y),c.z+extent*.14)
   emit(24,p,1.23+rand(),.52+rand()*.38,.86+rand()*.78,scale*(6+extent*.89),3.7+rand()*2.7,.14,.48,.12+rand()*.55)
  }
  const fire=fires.find(f=>f.structure===id)
  if(fire){
   fire.smoulder=true
   fire.size=material==='wood'?2.35:2.86
   fire.p.x=c.x;fire.p.y=c.y
   fire.end=t+(material==='wood'?33:11)
   fire.fall={from:fire.p.z,to:c.z+extent*.13,t}
  }
 }
 function settle(id,base){
  for(const f of fires)if(f.structure===id)f.fall={from:f.p.z,to:base+1.1,t}
 }
 function pulse(p,s=1){
  emit(9,p,0,0,.5,9*s,.58,0,2.3)
  emit(6,p,0,0,0,17*s,.76,0,2)
  for(let i=0;i<17;i++)emit(11,p,rand()*25-12,rand()*25-12,rand()*25,.25,.58,27,1.6)
 }
 // One reusable draw for airborne structure fragments. No saved objects,
 // collision targets or pathfinding obstacles are created by this effect.
 const fragments=[],limit=max<2000?72:160
 const pose=new T.Object3D(),tint=new T.Color()
 const palettes={wood:[0x945933,0xd9ad71,0x68432e],brick:[0x994c37,0x75392c,0xc38963],
  sheet:[0x75818b,0x46525b,0xb2afb0],concrete:[0x777570,0x494848,0xbab5a8]}
 let shards=null
 function scatter(game,p,fabric,i,broken,angle=0){
  if(!shards){
   const shape=new T.BoxGeometry(),pos=shape.attributes.position
   // Shear the ends and narrow one corner of the broken piece.
   for(let j=0;j<pos.count;j++){
    const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j)
    pos.setXYZ(j,x+.13*y+.09*z,y*(1-.37*x),z*(1-.51*x+.25*y))
   }
   shape.computeVertexNormals()
   shards=new T.InstancedMesh(shape,new T.MeshLambertMaterial(),limit)
   shards.name='Flying structural debris';shards.frustumCulled=false
   shards.instanceMatrix.setUsage(T.DynamicDrawUsage)
   shards.count=0;shards.visible=false;scene.add(shards)
  }
  const wood=fabric==='wood',sheet=fabric==='sheet',palette=palettes[fabric]||palettes.concrete
  const n=broken?(wood?38:29):[1,10,19][i]
  if(fragments.length+n>limit)fragments.splice(0,fragments.length+n-limit)
  for(let j=0;j<n;j++){
   const a=j*2.4+rand()*.65,r=(broken?1.7:.48)*rand(),dx=Math.cos(a),dy=Math.sin(a)
   const big=broken&&j%4===0
   const size=(broken?1:i===2?.84:i===1?.59:.21)*(big?1.35:.46+rand()*.54)
   const speed=(broken?1:i===2?.91:i===1?.76:.36)*(wood||sheet?1.22:1)*(big?.78:1)
   const lateral=(3+rand()*9)*speed,spin=(rand()-.5)*17
   const dim=wood?[1.6+rand()*1.25,.21+rand()*.24,.15]:sheet?[1.35,.76,.08]:[.6+rand()*.44,.4+rand()*.39,.28+rand()*.35]
   fragments.push({game,p:new V(p.x+r*dx,p.y+r*dy,p.z+.22),v:new V(dx*lateral,dy*lateral,(8+rand()*10)*speed),
    scale:new V(...dim).multiplyScalar(size),color:palette[j%3],angle:angle+(wood?Math.PI/2:a),spin,
    age:0,bounced:false})
  }
 }
 function advanceFragments(dt){
  if(!fragments.length)return
  let count=0
  for(const f of fragments){
   const {game,p,v,scale,spin}=f
   f.age+=dt
   p.addScaledVector(v,dt);p.z-=9*dt*dt;v.z-=18*dt
   if(f.age>3.5)continue
   if(v.z<0){
    const wet=game.world.wet(p.x,p.y)
    const z=wet?game.ice.surface(p.x,p.y):game.world.floor(p.x,p.y)
    if(p.z<=z){
     p.z=z+.04
     if(wet&&(!game.ice.active||game.ice.open(p.x,p.y))){
      if(scale.x>.55){
       emit(6,p,0,0,.03,1.15,.59,0,.72)
       emit(4,p,0,0,4,.54,.42,19,.83)
      }
      continue
     }
     if(f.bounced)continue
     f.bounced=true;v.multiplyScalar(.39);v.z*=-.67;f.spin*=.48
    }
   }
   pose.position.copy(p);pose.scale.copy(scale)
   pose.rotation.set(f.age*spin,f.age*(spin*.43+3),f.angle+f.age*spin*.61)
   pose.updateMatrix()
   shards.setMatrixAt(count,pose.matrix);shards.setColorAt(count,tint.setHex(f.color))
   fragments[count++]=f
  }
  fragments.length=shards.count=count;shards.visible=count>0
  if(count){shards.instanceMatrix.needsUpdate=true;shards.instanceColor.needsUpdate=true}
 }
 function tick(dt){
  beds.geo.instanceCount=0;beds.batch.visible=false
  advanceFragments(dt)
  t+=dt;uniforms.time.value=t;plume.update(dt)
  if(dazzle.age<.64)dazzle.age+=dt
  for(let j=waves.length-1;j>=0;j--){
   const w=waves[j];w.phase=(t-w.start)/w.duration
   if(w.phase>=1)waves.splice(j,1)
  }
  const fade=Math.exp(-dt*9.5)
  for(const f of impactLights.value)f.w=f.w>.002?f.w*fade:0
  rays=max<2000?2:4
  if(patches.length)burn()
  for(let j=fires.length-1;j>=0;j--){
   const f=fires[j]
   if(t>f.end){fires.splice(j,1);continue}
   if(f.heavy&&(!f.surface||f.roof!==undefined))firebed(f.p,Math.min(3.2,.7+f.size*.55),.45,0,Math.min(1,(f.end-t)*.35))
   if(t<f.next||!placeFire(f))continue
   f.next=t+.08+rand()*.05
   const c=Math.min(1,(f.end-t)*.4),r=c*f.size
   if(f.fall)f.p.z=T.MathUtils.lerp(f.fall.from,f.fall.to,T.MathUtils.smoothstep(t-f.fall.t,0,1.05))
   const p=f.p.clone().add(new V((rand()-.5)*r*.69,(rand()-.5)*r*.69,.54))
   if(f.smoulder){
    // Separate short tongues of flame from the longer-lived wind-blown
    // plume. A freshly hit floor should still be legible through the smoke.
    const heat=Math.min(1,(f.end-t)*.18),size=Math.min(1.34,.66+.21*r)
    p.z-=.36
    emit(0,p,1.56,1.12,2+rand()*1.75,1.1+rand()*1.42,2.6+rand(),0,.47*c)
    if(heat>.08){
     if(!f.heavy)emit(25,p,.44,.33,1.33+rand()*1.43,size,.48+rand()*.43,.5,1.28*heat)
     if(rand()<.43)emit(2,p,1.25,1.33,4+rand()*2,.065,.69,4,.93*heat)
     if(rand()<.28)flash(p,.118*heat)
    }
    continue
   }
   emit(0,p,2.75,1,3.7+rand()*3,1+r*(.26+rand()*.36),2.1+rand()*.91,0,.83*c)
   emit(1,p,1,.7,1+rand()*5,1.4+r*.35,.46+rand()*.58,0,1.08*c)
   emit(1,p,-.5,.4,4+rand()*4,.96+r*.23,.57,1.6,1.43*c)
   if(rand()<.51)flash(p,.23*c)
   emit(2,p,rand()*4,rand()*2,6+rand()*7,.126,.92,6,1.74*c)
  }
  if(t>lastFX)batch.visible=false
  if(clearAt&&t>clearAt)clearSmoke()
 }
 function clear(){
  dazzle.age=Infinity
  fragments.length=0
  if(shards){shards.count=0;shards.visible=false}
  beds.geo.instanceCount=0;beds.batch.visible=false
  clearSmoke();plume.clear();waves.length=fires.length=patches.length=0;geo.instanceCount=0;cursor=0;writes=0;lastFX=0
  for(const f of impactLights.value)f.w=0
  batch.visible=false
 }
 return {firebed,scatter,emit,commit,pulse,burst,fuel,dazzle,overload,trail,shell,collapse,dust,incendiary,get burning(){return fires.length>0||patches.length>0},snow(n){uniforms.snowCover.value=clamp(n/95,0,1)},tick,clear,flash,settle,guard,pressure,gather,ignite,waves}
}
})(window.Nightfall ||= {})
