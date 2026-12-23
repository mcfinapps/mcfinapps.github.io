// Nightfall · opening reel. The thirteen cues share one audio clock with the
// three independently mixed tracks and the live flight over the harbour.
;(function(G){
'use strict'
const seen='nightfall.opening.1'
const cues=[[1.77,4.55,"Some say it came from space."],
 [6.48,9.1,"Some believe it was always here."],
 [11.5,14.58,"Some say we made it ourselves."],
 [15.46,16.99,"And it got out."],
 [18.05,19.04,"By accident."],
 [19.93,21.78,"Or on purpose."],
 [23.74,26.17,"It doesn’t really matter anymore."],
 [26.99,29.09,"The world we knew is gone."],
 [30.4,35,"For a long time, all we could do was survive."],
 [35.65,38.14,"One day at a time."],
 [39,40.9,"Then we heard about a ship."],
 [42.4,43.32,"Aava."],
 [45.65,48.86,"Now we need to find a way to get everyone there."]]
const pictures=[[0,'orbit'],[5.46,'deep'],[10.89,'glass'],[17.45,'outbreak'],[23.06,'aftermath'],[29.84,'survivors'],[38.68,'signal'],[41.99,'aava']]
const layers=[
 ['dialogue',92,'audio/music/opening_voice.m4a?v=b3171bfc61ee3903'],
 ['music',65,'audio/music/opening_theme.m4a?v=1884d8ce2996b4af'],
 ['effects',80,'audio/music/opening_air.m4a?v=469de400871fb2ca']
]
const titles=[[52.1,.051,'Somewhere over Rauma  /  20:12 LT'],[54.8,.048,'Callsign Bravo Two  /  Close air support']]
const end=65.0,approach=50.12
const ramp=(t,a,b)=>Math.min(1,Math.max(0,(t-a)/(b-a)))
const ease=(t,a,b)=>{const u=ramp(t,a,b);return u*u*(3-2*u)}
const wall=()=>performance.now()/1000
const css=`
#nf-reel{--cream:#fff4db;--mercury:#afccc8;--edge:clamp(22px,5vw,120px);position:fixed;inset:0;max-width:none;max-height:none;width:100%;height:100%;margin:0;padding:0;border:0;background:transparent;color:var(--cream);font:500 16px/1.35 -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;overflow:hidden;text-align:center;user-select:none;touch-action:manipulation;isolation:isolate}
#nf-reel::backdrop{background:transparent}
#nf-reel [hidden]{display:none!important}
#nf-reel .film-scenes,#nf-reel .film-images,#nf-reel .film-scene,#nf-reel .film-frame{position:absolute;inset:0;pointer-events:none}
#nf-reel .film-scenes{background:#010306;overflow:hidden}
#nf-reel .film-scene{object-fit:cover;width:100%;height:100%;opacity:0}
#nf-reel .film-frame{background:linear-gradient(180deg,#05090c44 0%,transparent 23%,transparent 60%,#0306083d 72%,#020507bc 95%)}
#nf-reel .film-cue{position:absolute;bottom:max(9.8%,env(safe-area-inset-bottom));left:7%;right:7%;margin:0 auto;text-wrap:balance;color:#fbf8f2;text-shadow:0 2px 6px #000b;font-size:clamp(17px,2.1vw,39px);line-height:1.28;letter-spacing:-.012em;font-weight:520}
#nf-reel button{appearance:none;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;background:none;font:inherit;color:inherit;padding:0;border:0}
#nf-reel button:focus-visible{outline:2px solid #ffc680;outline-offset:6px}
#nf-reel .film-skip{position:absolute;right:max(3.2vw,env(safe-area-inset-right));top:max(4vh,env(safe-area-inset-top));padding:10px 15px;border:1px solid #f4eddd44;gap:12px;background:#0410177a;line-height:1.05;font-size:clamp(13px,1vw,17px);border-radius:3px;font-weight:600;opacity:.73}
#nf-reel .film-skip:hover,#nf-reel .film-skip:focus-visible{opacity:1;border-color:#fff1cd}
#nf-reel kbd,#nf-reel .film-type{font-family:"SFMono-Regular",Menlo,Consolas,monospace}
#nf-reel kbd{font-weight:550;font-size:.81em;color:#ffe0a2}
#nf-reel .film-start{position:absolute;inset:0;display:grid;place-items:center;background:#03070b}
#nf-reel .film-play{padding:1em 2.85em;color:#081822;background:#ffcf89;font-weight:700;clip-path:polygon(0 0,100% 0,100% calc(100% - 11px),calc(100% - 11px) 100%,0 100%);font-size:clamp(17px,1.3vw,24px)}
#nf-reel .film-play:hover,#nf-reel .film-play:focus-visible{background:#fff1c8}
#nf-reel .film-play:disabled{opacity:.62;cursor:progress}
#nf-reel #gs-loader{pointer-events:auto}
#nf-reel #gs-loader i::before{animation:none;width:100%}
#nf-reel #gs-loader .film-play{padding:.8em 3.1em;font-family:-apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;letter-spacing:.018em;line-height:1.2}
@media(max-height:360px){#nf-reel #gs-loader .film-play{padding:.65em 2.8em}}
#nf-reel .film-type{position:absolute;left:max(6.6vw,env(safe-area-inset-left));right:4%;bottom:max(10vh,env(safe-area-inset-bottom));text-align:left;text-transform:uppercase;font-size:clamp(14px,1.44vw,32px);line-height:1.74;letter-spacing:.054em;font-weight:650;color:#ffdda0;text-shadow:0 1px 5px #000,0 1px 25px #05131e}
#nf-reel .film-chapter{position:absolute;inset:65% 0 auto;opacity:0;font-size:min(15vh,clamp(36px,6vw,104px));font-weight:650;letter-spacing:-.04em;text-shadow:0 2px 20px #000}
#nf-reel .film-chapter small{display:block;color:#ffda99;font:600 .28em monospace;letter-spacing:.3em}
#nf-reel .film-type div{white-space:pre-wrap}
#nf-reel .film-type div:first-child{color:#e6eeed;font-size:.82em;letter-spacing:.108em}
#nf-reel .film-type .typing::after{content:'';display:inline-block;background:currentColor;height:1.03em;width:.47em;vertical-align:-.12em;margin-left:.23em;animation:nf-caret .83s steps(2) infinite}
@keyframes nf-caret{50%{opacity:.05}}
@media(max-height:500px),(pointer:coarse){#nf-reel kbd{display:none}#nf-reel .film-skip{min-height:40px}}
@media(prefers-reduced-motion:reduce){#nf-reel .film-type .typing::after{animation:none}}
`
// The camera tracks a different point of interest on each cut. Keep the
// artwork rigid. Foreground motion and practical lights live on their own
// lower resolution layer, driven by the audio clock (including on resume).
function photography(frames,canvas){
 const still=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 const shots=[
 // focus x, y, start and end magnification, pan as fractions of the frame
  [.36,.32,1.012,1.056,-.010,.007],  // crossing the limb
  [.45,.46,1.022,1.082,.010,.008],   // drifting in the water
  [.62,.39,1.006,1.061,-.013,.003],  // the open door
  [.32,.45,1.074,1.018,.009,.006],   // retreat with the crowd
  [.48,.47,1.055,1.003,-.007,.002],  // hold on the empty bus
  [.59,.38,1.008,1.065,-.004,.003],
  [.48,.60,1.009,1.062,.009,-.008],
  [.52,.38,1.062,1.01,.003,.001]   // close in on the receiver
 ]
 const c=still?null:canvas.getContext('2d')
 const W=canvas.width=1080,H=canvas.height=604
 let seed=8140,last=-1,previous=-1
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const dust=Array.from({length:96},()=>[random(),random(),.18+random()*.82,random()*6.28])
 function glow(x,y,r,color,strength){
  if(strength<=0)return
  const g=c.createRadialGradient(x*W,y*H,0,x*W,y*H,r)
  g.addColorStop(0,'rgba('+color+','+strength+')')
  g.addColorStop(.4,'rgba('+color+','+strength*.32+')')
  g.addColorStop(1,'rgba('+color+',0)')
  c.fillStyle=g;c.fillRect(x*W-r,y*H-r,r*2,r*2)
 }
 const wrap=v=>v-Math.floor(v)
 function atmosphere(i,t){
  c.clearRect(0,0,W,H)
  if(i===0){
   glow(.314,.275,97,'255,171,91',.17+.051*Math.sin(5.5*t))
   glow(.837,.351,131,'255,219,158',.13+.085*Math.sin(t*.68))
   return
  }
  if(i===1)glow(.31,.09,200,'125,236,255',.048+.025*Math.cos(.82*t))
  if(i===2)glow(.730,.205,91,'255,146,52',.126+.079*Math.sin(2.2*t))
  if(i===3)glow(.458,.376,154,'111,162,255',.055+.215*Math.pow(.5+.5*Math.cos(t*6.2),4))
  if(i===5)glow(.11,.62,48,'255,162,68',.09+.02*Math.sin(t*4))
  if(i===7)glow(.125,.53,50,'255,183,91',.105)
  if(i===6)glow(.515,.587,35,'255,160,40',.091+.159*Math.pow(.5+.5*Math.sin(t*2.7),3))
  const rain=i===3||i===4
  c.fillStyle=i===1?'#bdf6f6':'#ffe6b3'
  c.strokeStyle='#e2f1ff'
  for(let j=0;j<(rain?96:i===1?68:48);j++){
   const [u,v,z,p]=dust[j]
   if(rain){
    const speed=(.38+.51*z)*(i===3?1:.73)
    const x=wrap(u-t*speed*.061)*W,y=wrap(v+t*speed)*H
    c.globalAlpha=(.04+.146*z)*(.38+.62*Math.sin(Math.PI*y/H))
    c.lineWidth=.71+.76*z
    c.beginPath();c.moveTo(x,y);c.lineTo(x-1.6*z,y+14*z);c.stroke()
    continue
   }
   const x=wrap(u+t*(i===1?.018:-.016)*z+.012*Math.sin(p+t*.65))
   const y=wrap(v+t*(i===1?-.033:.012)*z+.014*Math.cos(p+t*.78))
   const beam=i===1?1-x*.7:i===2?1-Math.abs(x-.65)*4:1-Math.abs(x-.34)*2.1
   const power=Math.max(0,beam)*(.65+.35*Math.sin(t*1.6+p))*(1-ease(y,.62,.97))
   if(power<=0)continue
   c.globalAlpha=(i===1?.56:.49)*power*(z>.87?.52:1)
   c.beginPath();c.arc(x*W,y*H,.59+z*z*(z>.87?3.13:1.93),0,Math.PI*2);c.fill()
  }
  c.globalAlpha=1
 }
 return function expose(t){
  let current=0
  for(let i=0;i<frames.length;i++){
   const from=pictures[i][0],to=pictures[i+1]?.[0]??approach
   if(t<from-.32)break
   const img=frames[i]
   if(img.hidden)continue
   const alpha=i?ease(t,from-.32,from+.36):1
   if(alpha>=.5)current=i
   if(t>to+.4&&frames[i+1]?.complete&&frames[i+1]?.naturalWidth){
    if(img.style.opacity!=='0')img.style.opacity=0
    continue
   }
   img.style.opacity=alpha
   if(still)continue
   const [x,y,a,b,dx,dy]=shots[i],u=ramp(t,from-.32,to+.4)
   const z=a+(b-a)*u
   const tx=(.5-x)*(z-1)+dx*(u-.5),ty=(.5-y)*(z-1)+dy*(u-.5)
   img.style.transform='translate3d('+tx*100+'%,'+ty*100+'%,0) scale('+z+')'
  }
  if(!c)return
  const from=pictures[current][0],to=pictures[current+1]?.[0]??approach
  canvas.style.transform=frames[current].style.transform
  canvas.style.opacity=ease(t,from+.02,from+.54)*(1-ease(t,to-.49,to))
  if(current!==previous||last!==Math.floor(t*30)){
   previous=current;last=Math.floor(t*30);atmosphere(current,t-from)
  }
 }
}
function soundMix(ac,levels){
 // The approved preview used the same soft limiter on the sum. A music
 // slider at zero must also mute the theme in the opening.
 const gain=ac.createGain(),trim=ac.createGain(),master=ac.createWaveShaper()
 const curve=new Float32Array(4097)
 for(let i=0;i<curve.length;i++)curve[i]=.92*Math.tanh((i-2048)/512)
 master.curve=curve
 trim.gain.value=.25;trim.connect(master);master.connect(gain);gain.connect(ac.destination)
 const buffer=new Map(),parts=[],disks=[]
 async function load([id,ref,url],signal){
  if(!levels[id])return
  const response=await fetch(url,{signal})
  if(!response.ok)throw Error('Missing opening audio')
  const clip=await ac.decodeAudioData(await response.arrayBuffer())
  if(signal.aborted)return
  const fader=ac.createGain()
  fader.gain.value=Math.min(1.34,levels[id]/ref)
  fader.connect(trim)
  buffer.set(id,{clip,fader})
 }
 function stop(){
  for(const node of parts){node.onended=null;try{node.stop()}catch{}node.disconnect()}
  parts.length=0
 }
 function run(start,offset){
  stop()
  for(const {clip,fader} of buffer.values()){
   if(offset>=clip.duration)continue
   const player=ac.createBufferSource()
   player.buffer=clip;player.connect(fader);parts.push(player)
   player.start(start,offset)
  }
  // Schedule every keystroke from the exact same clock as its glyph.
  // A short felt-damped key strike. Keep the low stop and give the
  // return just a hint of air. Deterministic takes sound the same on replay.
  if(!levels.effects)return
  let seed=812
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5
  if(!disks.length)for(const hz of [1040,1370,855,990,1230,908,1135]){
   const b=ac.createBuffer(1,Math.ceil(ac.sampleRate*.058),ac.sampleRate),x=b.getChannelData(0)
   const release=.009+random()*.004,force=.95+random()*.20
   let dull=0,body=0
   for(let j=0;j<x.length;j++){
    const t=j/ac.sampleRate,q=random()
    dull+=.54*(q-dull);body+=.16*(dull-body)
    const attack=(q-dull)*.55+(dull-body)*1.12+body*.83
    const down=Math.sin(6.283*hz*t)*.04+Math.sin(6.283*307*t)*.17
    x[j]=force*(down*Math.exp(-t*325)+attack*1.12*Math.exp(-t*425)
      +(t>release?(dull-body)*.8*Math.exp(-(t-release)*375):0))
   }
   disks.push(b)
  }
  const keys=ac.createGain(),space=ac.createGain()
  keys.gain.value=.25*10**(3/20)*levels.effects/80 // +3 dB on the typewriter only
  space.gain.value=.31;space.connect(keys)
  keys.connect(trim)
  for(const [at,gap,text] of titles)for(let j=0;j<text.length;j++){
   const t=at+j*gap
   if(t<offset)continue
   const tap=ac.createBufferSource()
   tap.buffer=disks[(j*3+text.charCodeAt(j))%disks.length];tap.connect(text[j]===' '?space:keys);tap.start(start+t-offset);parts.push(tap)
  }
 }
 function close(){
  gain.gain.setTargetAtTime(0,ac.currentTime,.022)
  setTimeout(()=>{stop();gain.disconnect();buffer.clear()},180)
 }
 return {load,run,stop,close}
}
G.opening=function(game){
 const {sound,ui}=game
 let reel=null
 function first(){
  try{if(localStorage.getItem(seen)==='1')return}catch{}
  play(false)
 }
 // Menu and Journal replays already have a gesture. A first visit waits
 // for Begin, even if the browser would allow autoplay.
 function play(confirmed=true){
  if(reel||!game.isTitle)return
  if(sound.enabled)sound.init(true)
  const ac=sound.enabled&&sound.context,root=ui.root,stage=document.createElement('dialog')
  const voiced=ac&&Object.values(sound.levels).some(v=>v>0)
  const mix=voiced?soundMix(ac,sound.levels):null
  const abort=new AbortController()
  let offset=0,base=0,closed=false,running=false,prepared=false,revealed=false,live=false
  const now=()=>mix?ac.currentTime:wall()
  const elapsed=()=>running?Math.max(offset,now()-base):offset
  const state=reel={tick,key,holdFrame,present,approach:0}
  let filmFrame=-1
  // The dialog is opaque until the flight reveal. Keep the audio timeline
  // independent of the city renderer, including on irregular/120 Hz displays.
  function holdFrame(){
   if(!live)return false
   if(!running)return true
   const t=elapsed()
   if(t>=approach-1)return false // warm the shot under the last still
   const frame=Math.floor(30*t)
   if(frame!==filmFrame){filmFrame=frame;tick(t)}
   return true
  }
  const prior=document.activeElement
  sound.opening(0)
  root.style.opacity=0
  stage.id='nf-reel'
  stage.setAttribute('aria-label','Nightfall opening film')
  stage.innerHTML=`<style>${css}</style><div class="film-scenes"><div class="film-images"></div></div>
    <div class="film-frame"></div><p class="film-cue" aria-live="polite"></p>
    <div class="film-chapter"><small>CHAPTER I</small>New Hope</div><div class="film-type"><div></div><div></div></div>
    <div class="film-start"><button class="film-play" type="button">Begin</button></div>
    <button type="button" class="film-skip" hidden>Skip <kbd>Esc</kbd></button>`
  const $=s=>stage.querySelector(s)
  const gate=$('.film-start'),screen=$('.film-scenes'),images=$('.film-images'),caption=$('.film-cue')
  const chapter=$('.film-chapter'),type=$('.film-type'),frame=$('.film-frame'),skip=$('.film-skip')
  const begin=$('.film-play')
  const frames=pictures.map(([,name])=>{
   const img=new Image()
   img.alt='';img.className='film-scene'
   img.src='nightfall-'+name+'.jpg'+(name==='survivors'?'?v=31393a40f6dcf228':'')
   img.onerror=()=>{img.hidden=true}
   images.append(img)
   return img
  })
  const effects=document.createElement('canvas')
  effects.className='film-scene';effects.setAttribute('aria-hidden','true')
  images.append(effects)
  const expose=photography(frames,effects)
  frames[0].style.opacity=1
  const promises=[frames[0].decode()]
  if(mix)for(const layer of layers)promises.push(mix.load(layer,abort.signal))
  const timeout=setTimeout(ready,7500)
  Promise.allSettled(promises).then(ready)
  function ready(){
   if(closed||prepared)return
   clearTimeout(timeout);prepared=true
   if(live)start()
  }
  function start(){
   if(closed||running||!live||document.hidden||!confirmed)return
   if(mix&&ac.state!=='running'){gate.hidden=false;begin.disabled=false;skip.hidden=true;return}
   if(!prepared)return
   gate.hidden=true;skip.hidden=false
   const stamp=now()+.055
   base=stamp-offset;running=true
   if(mix)mix.run(stamp,offset)
  }
  function activate(){
   if(closed||running||begin.disabled)return
   confirmed=true;begin.disabled=true
   if(sound.enabled){sound.init(true);sound.unlock()}
   if(mix&&ac.state!=='running')ac.resume().then(start,()=>{gate.hidden=false;begin.disabled=false})
   else start()
  }
  function finish(){
   if(closed)return
   closed=true
   clearTimeout(timeout);abort.abort();mix?.close()
   sound.opening(1)
   // Only completion or an explicit skip consumes the first viewing.
   try{localStorage.setItem(seen,'1')}catch{}
   reel=null;root.style.opacity=''
   stage.close();stage.remove()
   if(prior?.isConnected)prior.focus({preventScroll:true})
  }
  function key(e){
   if(e.key==='Tab'||e.metaKey||e.altKey||e.ctrlKey)return
   if(!e.repeat){
    if(e.key==='Escape')finish()
    else if(!running&&['Enter',' '].includes(e.key))activate()
    else if(running&&(e.key===' '||e.key==='Enter'))finish()
   }
   e.preventDefault();e.stopImmediatePropagation()
  }
  function visibility(){
   if(document.hidden&&running){
    offset=elapsed();running=false;mix?.stop()
   }else if(!document.hidden)start()
  }
  document.addEventListener('visibilitychange',visibility,{signal:abort.signal})
  stage.addEventListener('cancel',e=>{e.preventDefault();finish()})
  begin.addEventListener('click',activate)
  skip.addEventListener('click',finish)
  function present(loader){
   if(closed||live)return
   if(loader){
    // Retain the actual title card. The progress bar fills and stops,
    // and the single button replaces its status without shifting the title.
    const status=loader.querySelector('div')
    status.style.height=status.getBoundingClientRect().height+'px'
    loader.removeAttribute('role')
    status.replaceChildren(begin)
    gate.replaceChildren(loader)
   }
   live=true;document.body.append(stage);stage.showModal()
   if(!confirmed)begin.focus({preventScroll:true})
   start()
  }
  function tick(time){
   if(!live){
    if(document.getElementById('gs-loader'))return
    present()
   }
   if(!running){start();return}
   const t=time??elapsed()
   if(t>=end){finish();return}
   if(t<approach+.66){
    expose(t)
    images.style.opacity=.38+.62*ease(t,.02,.98)
    screen.style.opacity=1-ease(t,approach-.21,approach+.39)
    const row=cues.find(([a,b])=>t>=a-.10&&t<b+.32)
    const words=row?row[2]:''
    if(caption.textContent!==words)caption.textContent=words
    if(row)caption.style.opacity=ease(t,row[0]-.10,row[0]+.15)*(1-ease(t,row[1]+.03,row[1]+.32))
   }else if(!revealed){revealed=true;screen.hidden=true;caption.hidden=true}
   state.approach=ease(t,49.65,62.35)
   if(t>51.7){
    for(let i=0;i<2;i++){
     const [a,gap,line]=titles[i],l=type.children[i]
     const length=Math.max(0,1+Math.floor((t-a)/gap)),next=line.slice(0,length)
     if(l.textContent!==next)l.textContent=next
     l.classList.toggle('typing',t>=a&&(i===1||t<titles[1][0]))
    }
    chapter.style.opacity=ease(t,59,60.1)*(1-ease(t,62,63))
    type.style.opacity=1-ease(t,58,59.25)
    frame.style.opacity=1-ease(t,61.6,64.4)
    if(t>62.2){
     const u=ease(t,62.2,64.85)
     root.style.opacity=u;skip.style.opacity=(1-u)*.74;sound.opening(u)
    }
   }
  }
 }
 return {first,play,present:loader=>reel?.present(loader),holdFrame:()=>reel?.holdFrame()??false,get active(){return !!reel},get approach(){return reel?.approach??1},tick(){reel?.tick()},key(e){reel?.key(e)}}
}
})(window.Nightfall ||= {})
