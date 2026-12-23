// Nightfall · approved local WAV files. Only the game requests these.
// A small cache holds the next dialogue plus recent replies. A missing
// effect can fall back to its own procedural counterpart independently.
;(function(G){
'use strict'
G.recordings=function(ac,bus,speechBus=bus){
 let directSpeech=1,directEffects=1
 function directMix(voice,effects){
  if(!direct)return
  directSpeech=voice;directEffects=effects
  for(const item of active)item.refresh?.()
 }
 // Keep alternate cannon reports in the asset bank for later comparison.
 // Filter before preloading as well as playback. Impacts retain all takes.
 const bank=G.transmissions[4]
 const effects={...bank,fire_40:bank.fire_40.filter(url=>url.split('?')[0]==='audio/sfx/fire_40_02.wav')}
 const radio=new Map(),assets=new Map(),last=new Map(),active=new Set()
 const fx=ac.createGain()
 fx.connect(bus)
 const direct=location.protocol==='file:'
 let duckUntil=0,preparing,exterior=true,burning=false,enabled=false
 const beds=new Map()
 let thrust=0,range=62,outsideGain=.3525,cut=11600,onTitle=true
 const engineLevel=()=>onTitle?.066:outsideGain
 function title(value){
  if(onTitle===value)return
  onTitle=value
  if(exterior)beds.get('airframe_outside')?.set?.(engineLevel())
 }
 // Keep the engine playhead and prop rate continuous during a camera
 // move. Only the outside microphone changes with viewing distance.
 function distance(metres){
  const next=Math.max(36,Math.min(295,metres))
  if(Math.abs(next-range)<.32)return
  range=next
  // Mix the opening 130 m hold just below the flight cue. Avoid
  // losing the engine entirely on cameras pulled back for portrait.
  outsideGain=Math.max(.098,.3525*(62/range)**(range>62?1.41:.87))
  cut=Math.min(17500,Math.max(1450,11600*(62/range)**1.85))
  const mic=beds.get('airframe_outside')
  if(exterior)mic?.set?.(engineLevel())
  mic?.cutoff?.(cut)
 }
 function power(k){
  if(Math.abs(k-thrust)<.022&&k!==0||k===thrust)return
  thrust=k
  if(enabled)for(const key of ['airframe_inside','airframe_outside'])beds.get(key)?.pitch?.(k)
 }
 function request(url,cache){
  let entry=cache.get(url)
  if(entry){
   cache.delete(url);cache.set(url,entry)
   return entry
  }
  entry={url}
  cache.set(url,entry)
  if(cache===radio&&cache.size>28)cache.delete(cache.keys().next().value)
  if(direct){
   const a=new Audio()
   a.preload='auto';a.src=url.split('?')[0];entry.element=a
  }else{
   entry.pending=fetch(url).then(response=>{
    if(!response.ok)throw Error('Missing recording '+response.status)
    return response.arrayBuffer()
   }).then(data=>ac.decodeAudioData(data)).then(buffer=>{
    entry.buffer=buffer
   }).catch(error=>{
    cache.delete(url)
    console.warn('Nightfall audio unavailable',url,error.message)
   })
  }
  return entry
 }
 function warm(url){return request(url,radio)}
 function warmEffects(key){
  return (effects[key]||[]).map(url=>request(url,assets))
 }
 // Give first shots priority. Load the rest two at a time so that
 // recordings don't monopolize city streaming or delay the opening call.
 async function preload(){
  const names=['fire_25_loop','fire_40','fire_120','impact_25','impact_40','impact_120','impact_120_farther','impact_120_tail',
   'fire_25_start','fire_25_stop','radio_open','radio_close','selector','weapon_ready','reload_25','reload_120','reload_40','defender_pistol','shelter_room','shelter_shot']
  const first=names.map(key=>effects[key]?.[0]).filter(Boolean)
  // Large, mutually exclusive units are requested only when fitted.
  const rest=Object.entries(effects).flatMap(([key,files])=>key.startsWith('sonic_')?[]:files).filter(url=>!first.includes(url))
  const work=async list=>{while(list.length)await request(list.shift(),assets).pending}
  await Promise.all([work(first),work(first),work(first)])
  await Promise.all([work(rest),work(rest)])
 }
 function prepare(titleOnly=false){
  if(enabled&&(titleOnly||preparing))return preparing
  enabled=true
  if(titleOnly)warmEffects('fire_40')
  if(!titleOnly&&!preparing)preparing=preload()
  mix(exterior,burning)
  return preparing
 }
 // The two engine perspectives share a continuous playhead. One fire
 // bed covers all burning structures, independent of the number of hits.
 function bed(key,level){
  const item=beds.get(key)
  if(item){item.set?.(level);return}
  if(!enabled||(!level&&key==='fire_bed')||!effects[key])return
  const entry=warmEffects(key)[0]
  beds.set(key,{})
  const begin=()=>{
   if(!enabled||beds.get(key)?.set)return
   const player=play(entry,0,0,true,false,false,false,null,key==='airframe_outside')
   if(!player){beds.delete(key);return}
   beds.set(key,player)
   if(key!=='fire_bed')player.pitch?.(thrust)
   mix(exterior,burning)
  }
  if(entry.buffer||entry.element)begin()
  else entry.pending.then(begin)
 }
 function mix(outside,fire){
  exterior=outside;burning=fire
  if(!enabled)return
  // Raise both perspectives by 3.5 dB. Speech still ducks the effects bus.
  bed('airframe_inside',outside?0:.1425)
  bed('airframe_outside',outside?engineLevel():0)
  bed('fire_bed',fire?(outside?.077:.117):0)
 }
 function duck(seconds){
  if(direct)return
  const t=ac.currentTime
  duckUntil=Math.max(t+seconds-.07,duckUntil)
  fx.gain.cancelScheduledValues(t)
  fx.gain.setTargetAtTime(.51,t,.022)
  fx.gain.setTargetAtTime(1,duckUntil,.105)
 }
 // Keep nearby debris behind the distant outdoor recordings.
 let secondary
 function surface(){
  if(!secondary){
   const f=secondary=ac.createBiquadFilter()
   f.type='lowpass';f.frequency.value=740;f.Q.value=-3
   const level=ac.createGain()
   level.gain.value=.5
   f.connect(level);level.connect(fx)
  }
  return secondary
 }
 // A single, band-limited set of returns for the two lighter ground
 // impacts. A finite delay (no feedback) keeps a long burst intelligible.
 let reflections
 const impactTrim=10**(3/20)
 function landscape(){
  if(reflections)return reflections.input
  const input=ac.createBiquadFilter(),low=ac.createBiquadFilter(),out=ac.createGain()
  input.type='highpass';input.frequency.value=94;input.Q.value=-3
  low.type='lowpass';low.frequency.value=965;low.Q.value=-3
  input.connect(low)
  for(const [seconds,level] of [[.183,.195],[.318,.104],[.503,.043]]){
   const delay=ac.createDelay(.55),gain=ac.createGain()
   delay.delayTime.value=seconds;gain.gain.value=level
   low.connect(delay);delay.connect(gain);gain.connect(out)
  }
  out.connect(fx);reflections={input,out}
  return input
 }
 function play(entry,volume,pan,loop=false,speech=false,field,reflect=false,layer=null,outsideMic=false){
  if(!entry)return
  if(entry.element){
   // A local file opened directly has no same-origin fetch permission.
   const a=entry.element.cloneNode()
   if(entry.offset)a.currentTime=entry.offset
   a.loop=loop
   let current=volume,timer
   function refresh(){a.volume=Math.min(1,current*.68*(speech?directSpeech:directEffects))}
   const node={refresh,set(v){current=v;refresh()},stop(){clearTimeout(timer);a.pause();active.delete(node)},duck(){current=volume*.32;refresh()}}
   refresh()
   a.onended=()=>active.delete(node)
   active.add(node)
   const start=()=>a.play().catch(()=>active.delete(node))
   if(entry.delay)timer=setTimeout(start,entry.delay*1000)
   else start()
   return node
  }
  if(!entry.buffer)return
  const player=ac.createBufferSource(),gain=ac.createGain(),panner=ac.createStereoPanner()
  player.buffer=entry.buffer;player.loop=loop;gain.gain.value=volume;panner.pan.value=pan
  const start=ac.currentTime+(layer?.delay||entry.delay||0)
  let high,low,end
  if(layer){
   high=ac.createBiquadFilter();low=ac.createBiquadFilter()
   high.type='highpass';high.frequency.value=layer.floor||34;high.Q.value=-3
   low.type='lowpass';low.frequency.value=layer.cut;low.Q.value=-3
   player.playbackRate.value=layer.rate
   player.connect(high);high.connect(low);low.connect(panner)
   const life=Math.min((player.buffer.duration-layer.offset)/layer.rate,layer.duration)
   end=start+life
   gain.gain.setValueAtTime(0,start)
   gain.gain.linearRampToValueAtTime(volume,start+Math.min(layer.attack??.032,life*.15))
   gain.gain.setValueAtTime(volume,start+life*.59)
   gain.gain.linearRampToValueAtTime(0,end)
  }else if(outsideMic){
   low=ac.createBiquadFilter()
   low.type='lowpass';low.frequency.value=cut;low.Q.value=-3
   player.connect(low);low.connect(panner)
  }else player.connect(panner)
  panner.connect(gain);// Local sounds on an open handset follow the effects slider, but
  // are part of the call and must survive dialogue ducking.
  gain.connect(speech?speechBus:layer?.handset?bus:field?surface():fx)
  if(reflect)gain.connect(landscape())
  const node={
   set(v){gain.gain.setTargetAtTime(v,ac.currentTime,outsideMic?.13:.25)},
   cutoff(hz){low.frequency.setTargetAtTime(hz,ac.currentTime,.16)},
   cadence(ratio){player.playbackRate.value=ratio},
   pitch(k){player.playbackRate.setTargetAtTime(1+.058*k,ac.currentTime,.46)},
   stop(){
    // A very quick click needs one report, without a coast or another round.
    const t=loop?Math.max(ac.currentTime,start+.048):ac.currentTime
    gain.gain.cancelScheduledValues(t)
    gain.gain.setTargetAtTime(0,t,.004)
    player.stop(t+.024)
   },
   duck(seconds){
    const t=ac.currentTime
    gain.gain.cancelScheduledValues(t)
    gain.gain.setTargetAtTime(volume*.29,t,.012)
    gain.gain.setTargetAtTime(volume,t+seconds,.06)
   }
  }
  player.onended=()=>{active.delete(node);player.disconnect();high?.disconnect();low?.disconnect();panner.disconnect();gain.disconnect()}
  active.add(node)
  if(layer){player.start(start,layer.offset);player.stop(end)}else player.start(start,entry.offset||0)
  return node
 }
 function pick(key){
  const choices=warmEffects(key).filter(x=>x.element||x.buffer)
  if(!choices.length)return
  const available=choices.length===1?choices:choices.filter(x=>x!==last.get(key))
  const entry=available[Math.floor(Math.random()*available.length)]
  last.set(key,entry)
  return entry
 }
 // A failure arrives behind the report. Build the short shower, the
 // falling mass and the ground return from the existing location recordings.
 // No dedicated long convolution or continuously running rumble is needed.
 function structure(entry,large,level,pan){
  const varied=(base,range)=>base+(Math.random()-.5)*range
  const layer=(file,vol,bearing,rate,cut,delay,duration,offset=0,echo=false)=>{
   const take=typeof file==='string'?pick(file):file
   if(!take?.buffer)return
   return play(take,vol*level,bearing,false,false,false,echo,{rate,cut,delay,duration,offset})
  }
  if(large){
   const fall=layer(entry,1.35,pan,varied(.77,.085),850,.16,6.1)
   layer('building_partial',1.85,pan,varied(.88,.09),1760,.055,2.1)
   layer('impact_120_tail',1.66,pan*.56,varied(.82,.1),178,.41,5.3,.22)
   layer('debris_masonry',.88,pan*.7,varied(.69,.11),1040,varied(1.05,.34),1.85,.05)
   return fall
  }
  const split=layer(entry,1.31,pan,varied(.86,.12),1730,.073,2.05)
  layer('building_collapse',.38,pan*.91,varied(.69,.085),530,.21,1.9,varied(.27,.18))
  return split
 }
 // A vessel bursting is a separate ground event, whichever gun lit it.
 // Lead with the same distant report as a heavy shell, then let a lower,
 // stretched take and a reflected tail roll across it. Chain reactions
 // share the long return and leave room for the next distinct report.
 let tankAt=-Infinity,tailAt=-Infinity
 function fuel(pan,size,chain){
  if(!enabled)return false
  const head=pick('impact_120_farther'),body=pick('impact_120')
  const main=head||body
  if(!main)return false
  const now=ac.currentTime,spacing=now-tankAt
  tankAt=now
  const scale=Math.min(1.14,.86+size*.22)
  const level=impactTrim*scale*(spacing<.30?.45:spacing<.60?.65:chain?.81:1)
  play(main,level*(head?1.86:1.04),pan)
  if(body?.buffer&&head){
   play(body,level*.79,pan*.73,false,false,false,false,{
    rate:.91-.088*size+Math.random()*.042,cut:940,delay:.135+Math.random()*.088,duration:3.85,offset:0
   })
  }
  if(now-tailAt>1.82){
   const tail=pick('impact_120_tail')
   if(tail?.buffer){
    tailAt=now
    play(tail,level*.83,-pan*.42,false,false,false,false,{
     rate:.89+Math.random()*.06,cut:540,delay:.51,duration:6.4,offset:.06
    })
   }
  }
  return true
 }
 function detail(key,volume,pan,range,delay){
  if(!enabled)return
  const take=pick(key==='water'?'impact_25':'foley_'+key)
  if(!take)return
  const far=Math.min(1,Math.max(0,(range-2800)/6400))
  return play(take,volume*(1-.65*far),pan,false,false,false,false,{
   floor:80,cut:5600-3950*far,rate:.86+.19*Math.random(),delay,duration:2.2,offset:0,attack:.004})
 }
 function effect(key,level,pan=0,loop=false){
  if(!enabled||!effects[key])return
  const entry=pick(key)
  if(!entry)return
  if(entry.buffer&&(key==='building_collapse'||key==='building_partial'))
   return structure(entry,key==='building_collapse',level,pan)
  if(key==='impact_40'||key==='impact_25'||key==='impact_25_burst')
   return play(entry,level*impactTrim,pan,loop,false,false,true)
  if(key==='impact_120'||key==='impact_120_farther'||key==='impact_120_tail')level*=impactTrim
  return play(entry,level,pan,loop,false,/^(?:building_|debris_|bridge_|vehicle_tumble|ice_break_)/.test(key))
 }
 // Handset spill stays on the speech-ducked effects bus, with no
 // landscape reflection or extra transmission competing with the caller.
 function fieldRadio(key,volume,pan,duration){
  if(!enabled)return
  return play(pick(key),volume,pan*.16,false,false,false,false,
   {floor:275,cut:3250,rate:.97+.06*Math.random(),duration,offset:0,attack:.004})
 }
 function struggle(){
  if(!enabled)return
  return play(pick('shelter_room'),.74,-.14,false,false,false,false,
   {handset:true,floor:240,cut:3600,rate:.97+.07*Math.random(),duration:1.62,offset:0,attack:.004})
 }
 function handset(accent=false){
  if(!enabled)return
  return play(pick('shelter_shot')||pick('defender_pistol'),accent?1.77:1.02,.02+Math.random()*.2,false,false,false,false,
   {handset:true,floor:accent?145:205,cut:accent?4800:3870,delay:0,rate:accent?.89:.93+.145*Math.random(),duration:.39,offset:0,attack:.001})
 }
 function voice(entry,who,duration,subdued=false,ending=null,delay=0){
  duck(duration)
  const volume=[1.06,1.04,1.05,1.19][who]*(subdued?.32:1),pan=[.12,-.14,-.27,.33][who]
  const first=play(entry,volume,pan,false,true)
  if(!ending||!first)return first
  // Keep the 118 ms overlap inside the recorded trailing room tone.
  // Both sources use the audio clock and a single cancellation handle.
  const last=play({...ending,delay},volume,pan,false,true)
  return {stop(){first.stop();last?.stop()},duck(s){first.duck(s);last?.duck(s)}}
 }
 function stop(){
  tankAt=tailAt=-Infinity
  enabled=false;beds.clear()
  if(reflections){reflections.out.disconnect();reflections.input.disconnect();reflections=null}
  for(const item of active)item.stop()
  active.clear()
  duckUntil=0;fx.gain.cancelScheduledValues(ac.currentTime);fx.gain.setTargetAtTime(1,ac.currentTime,.02)
 }
 const material=(key,index)=>assets.get(effects[key]?.[index])?.buffer
 return {detail,prepare,voice,warm,warmEffects,effect,fieldRadio,handset,struggle,fuel,stop,mix,power,distance,directMix,title,material}
}
})(window.Nightfall ||= {})
