// Nightfall · shared low cloud and weather for optical and exterior views.
// A single prefiltered texture supplies density, fine relief and slope.
;(function(G){
'use strict'
const {min,max,floor}=Math
const T=THREE,{clamp,smoothstep}=T.MathUtils
const N=256,mask=N-1
const unit=t=>t*t*(3-2*t)
function field(){
 let seed=36178
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const heights=new Float32Array(N*N),pixels=new Uint8Array(N*N*4)
 for(let n=4,gain=.57;n<=128;n*=2,gain*=.63){
  const grid=Float32Array.from({length:n*n},rand)
  const val=(x,y)=>grid[(x&(n-1))+n*(y&(n-1))]
  for(let y=0;y<N;y++){
   const j=y*n/N|0,v=unit(y*n/N-j)
   for(let x=0;x<N;x++){
    const i=x*n/N|0,u=unit(x*n/N-i)
    const a=val(i,j)*(1-u)+val(i+1,j)*u,b=val(i,j+1)*(1-u)+val(i+1,j+1)*u
    heights[x+y*N]+=gain*(a*(1-v)+b*v-.5)
   }
  }
 }
 // Rounded lobes below the fine turbulence. Blend overlapping caps
 // smoothly on a torus, so the filtering stays seamless at the edges.
 const bumps=new Float32Array(N*N)
 const lobes=(n,w)=>{
  for(let j=0;j<n*n;j++){
   const u=rand()*N,v=rand()*N,r=N/n*(.39+rand()*.48)
   for(let y=Math.ceil(v-r);y<v+r;y++)for(let x=Math.ceil(u-r);x<u+r;x++){
    const d=((x-u)**2+(y-v)**2)/(r*r)
    if(d>=1)continue
    const a=1-d*d,b=(x&mask)+N*(y&mask)
    bumps[b]=Math.max(bumps[b],w*(.56*a+.44*(1-d)))
   }
  }
 }
 lobes(9,1);lobes(26,.68)
 for(let i=0;i<heights.length;i++)heights[i]=heights[i]*.93+.225*(bumps[i]-.38)
 const h=(x,y)=>heights[(x&mask)+N*(y&mask)]
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const k=4*(x+y*N)
  pixels[k]=255*clamp(.5+h(x,y),0,1)
  pixels[k+1]=255*clamp(bumps[x+y*N],0,1)
  pixels[k+2]=255*clamp(.5+(h(x-5,y)-h(x+5,y))*1.68,0,1)
  pixels[k+3]=255*clamp(.5+(h(x,y-5)-h(x,y+5))*1.68,0,1)
 }
 const map=new T.DataTexture(pixels,N,N,T.RGBAFormat)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true
 return map
}
// A four-briefing shuffle always offers two open daylight scenes, a
// dawn and a night watch. Deal season and time together: an independent
// "clear" draw used to be just as likely to fall after dark as at noon.
// Columns are winter, spring, summer, autumn. The time bands run from 04:00.
const watches=[
 [1,3,2,0],[3,0,1,2],[1,2,0,3],[0,1,3,2],
 [1,0,2,3],[3,2,1,0],[1,3,0,2],[0,2,1,3]
]
const fronts=[
 ['Snow & fog','Heavy snow','Sun flurries','Snow'],
 ['Fog','Low cloud','Overcast','Rain & fog'],
 ['Rain','Fog','Low cloud','Overcast'],
 ['Dense fog','Rain','Rain & fog','Low cloud']
]
const pad=n=>String(n).padStart(2,'0')
function forecast(freeze=false){
 const r=n=>floor(Math.random()*n),draw=G.orders.draw
 const [s,watch]=freeze?[0,[1,0,1,3][draw('iceWatch',[0,1,2,3])]]:
  draw('daylight',[0,1,2,3],null,watches)
 const clear=watch===1||watch===2
 const months=[[1,2],[4,5],[6,7,8],[9,10]][s]
 const month=clear&&s===0?2:clear&&s===3&&watch===2?9:months[r(months.length)]
 const date='2026-'+pad(month)+'-'+pad(clear&&s===0?11+r(18):1+r(28))
 const minute=watch===1?(s===0?678+r(155):620+r(309)):
  watch===2?960+r([0,105,154,65][s]):(240+360*watch+r(360))%1440
 const weather=clear?'Clear':draw('front'+s,fronts[s])
 const snow=s?0:clear||weather==='Snow & fog'?100:weather==='Heavy snow'?96+r(5):72+r(29)
 return {date,hour:minute,time:pad(floor(minute/60))+':'+pad(minute%60),weather,
  season:['Winter','Spring','Summer','Autumn'][s],frozen:s===0,snow}
}
const skyFor=weather=>({'Low cloud':'Overcast','Dense fog':'Fog','Snow & fog':'Snow','Heavy snow':'Snow','Rain & fog':'Rain'})[weather]||weather
// The Manifest runs from June to the February evacuation. Other calls are
// later entries in the crew's log, including the following winter. A
// forecast belongs to one sortie, never to its individual map markers.
function dispatch(site,kit){
 const s={...site}
 if(s.frozen)s.date='2027'+s.date.slice(4)
 if(!kit.thermal){
  // A new pilot must be able to earn the sensors in clear sight.
  if(!['Clear','Overcast','Sun flurries','Snow'].includes(s.weather))s.weather=s.frozen?'Snow':'Overcast'
  if(!kit.nv&&(s.hour<635||s.hour>855)){
   s.hour=660+s.hour%181
   s.time=pad(floor(s.hour/60))+':'+pad(s.hour%60)
  }
 }
 return s
}
// In Open World the same clock survives a route, a call, the menu and
// the next visit. The sun makes one turn per 24 minutes of flight. The
// vegetation and solar declination take sixteen turns to complete a year.
// Never run a month of solar hours in fast forward to get a new season.
const DAY=1440,YEAR=16*DAY,worldKey='nightfall.openWorld.1'
const seasonOf=phase=>['Winter','Spring','Summer','Autumn'][floor(((phase+1)%12)/3)]
const clockText=h=>pad(floor(h/60))+':'+pad(floor(h%60))
const calendarStart=Date.UTC(2026,0,1)
const anchor=s=>calendarStart+((s.day-1)%365)*86400000
const monthDays=[31,28,31,30,31,30,31,31,30,31,30,31]
function phaseFor(date){
 const [,m,d]=date.split('-').map(Number)
 return m-1+(d-1)/monthDays[m-1]
}
function dateFor(phase,year=2026){
 const m=floor(phase)
 return year+'-'+pad(m+1)+'-'+pad(1+floor(monthDays[m]*(phase-m)+1e-9))
}
// Sky cloudiness, atmosphere, precipitation, sensor cloud field and
// sensor haze. Rain and snow only arrive through a bank of cloud.
const skies={
 'Clear':[.1,0,0,0,0],
 'Broken cloud':[.49,.018,0,.235,.034],
 'Overcast':[.95,.05,0,.39,.064],
 'Rain':[.99,.12,-.94,.665,.208],
 'Rain & fog':[1,.66,-.83,.82,.86],
 'Low cloud':[.99,.195,0,.95,.135],
 'Fog':[.86,.8,0,.59,.72],
 'Dense fog':[.98,1,0,.83,1.05],
 'Sun flurries':[.37,0,.54,.27,.03],
 'Snow':[.93,.115,.9,.47,.055],
 'Heavy snow':[1,.27,1,.78,.47],
 'Snow & fog':[.99,.78,.96,.86,.96]
}
const frozenAt=p=>Math.max(smoothstep(p,10.64,11.24),1-smoothstep(p,1.92,2.52))
const winterAt=p=>Math.max(smoothstep(p,10.24,11.58),1-smoothstep(p,1.74,2.94))
const mix=(a,b,t)=>a+(b-a)*t
function makeYear(site,saved){
 const seed=()=>{
  return {year:Number(site.date.slice(0,4)),phase:phaseFor(site.date),minute:site.hour,day:1,depth:site.snow/100,ice:site.frozen?1:0,
   frozen:site.frozen,from:site.weather,to:site.weather,left:0,span:1,hold:90+Math.random()*70,seed:floor(Math.random()*4294967296)}
 }
 const s=saved||seed()
 const rnd=()=>((s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0)/4294967296)
 function next(equipped){
  const wet=s.frozen||winterAt(s.phase)>.54,early=s.minute<570&&s.minute>177
  const p=rnd(),rain=wet?'Snow':'Rain',haze=wet?'Snow & fog':'Rain & fog'
  switch(s.to){
   case 'Clear':return wet&&p<.23?'Sun flurries':'Broken cloud'
   case 'Broken cloud':return p<.37?'Clear':early&&equipped&&p>.85?'Fog':'Overcast'
   case 'Overcast':
    if(p<.25)return 'Broken cloud'
    if(!equipped)return wet?'Snow':p<.65?'Rain':'Broken cloud'
    return p<.67?rain:p<.82?'Low cloud':'Fog'
   case 'Low cloud':return p<.52?'Overcast':p<.77?rain:'Fog'
   case 'Rain':case 'Snow':return p>.76&&equipped?(wet?'Heavy snow':haze):wet&&p<.42?'Sun flurries':'Overcast'
   case 'Heavy snow':return p<.42&&equipped?'Snow & fog':'Snow'
   case 'Sun flurries':return p<.7?'Clear':wet?'Snow':'Broken cloud'
   case 'Snow & fog':case 'Rain & fog':return p<.4?'Fog':'Overcast'
   case 'Fog':return equipped&&p<.25?'Dense fog':p<.57?'Overcast':'Broken cloud'
   case 'Dense fog':return 'Fog'
   default:return 'Broken cloud'
  }
 }
 const weather={cloud:0,depth:0,fog:0,wet:0,deck:0,haze:0}
 function read(){
  const u=smoothstep(1-s.left/s.span,0,1),a=s.departure||skies[s.from],b=skies[s.to]
  weather.cloud=mix(a[0],b[0],u);weather.fog=mix(a[1],b[1],u)
  weather.wet=mix(a[2],b[2],u);weather.deck=mix(a[3],b[3],u);weather.haze=mix(a[4],b[4],u)
  weather.depth=s.depth;weather.ice=s.ice;weather.phase=s.phase;weather.minutes=s.minute
  weather.name=u>=.5?s.to:s.from
  // Keep the text in step with the first and last visible precipitation.
  if(u>0&&u<1&&a[2]!==b[2])weather.name=Math.abs(weather.wet)>.084?(b[2]?s.to:s.from):(b[2]?s.from:s.to)
  return weather
 }
 function step(dt,equipped,holdIce){
  // One simulation minute per real second. Split long updates at weather
  // boundaries so a slow frame can't skip a front or reset its random draw.
  while(dt>1e-8){
   if(s.left<=0&&s.hold<=0){
    delete s.departure
    s.from=s.to;s.to=next(equipped)
    s.span=s.left=34+31*rnd()
    s.hold=(s.to==='Clear'?157:s.to==='Dense fog'?40:73)+94*rnd()
   }
   const seconds=min(dt,2,s.left>0?s.left:s.hold)
   if(s.left>0)s.left-=seconds
   else s.hold-=seconds
   dt-=seconds
   s.minute+=seconds
   if(s.minute>=DAY){s.minute-=DAY;s.day++}
   s.phase=(s.phase+12*seconds/YEAR)%12
   const cold=winterAt(s.phase),w=read()
   const target=clamp(.827*cold+.195*max(0,w.wet),0,1)
   s.depth=mix(s.depth,target,1-Math.exp(-seconds/(target>s.depth&&w.wet>.15?46:186)))
   if(s.depth<.001&&!cold)s.depth=0
   // Keep traversable ice and its visual surface together. The defence
   // routes are committed for a call, so finish the thaw back on patrol.
   const goal=frozenAt(s.phase)
   if(!holdIce){
    if(s.ice>=.65&&!s.frozen)s.frozen=true
    else if(s.ice<.59&&s.frozen)s.frozen=false
   }
   s.ice=mix(s.ice,holdIce?(s.frozen?max(goal,.65):min(goal,.58)):goal,1-Math.exp(-seconds/39))
   if(Math.abs(s.ice-goal)<.0002)s.ice=goal
  }
  return read()
 }
 // Project an independent copy up to the next visible weather
 // change. It follows precipitation blending and never draws live RNG.
 function forecast(equipped,holdIce){
  const copy=makeYear(null,{...s}),name=read().name
  for(let n=0;n<150;n++){
   const k=copy.state
   const future=copy.step(k.left>0?1:Math.max(1,k.hold),equipped,holdIce)
   if(future.name!==name)return {name:future.name,time:clockText(Math.round(k.minute)%DAY),day:k.day,minutes:(k.day-s.day)*DAY+k.minute-s.minute}
  }
  return null
 }
 return {state:s,read,step,forecast}
}
function previousYear(){
 try{
  const v=JSON.parse(localStorage.getItem(worldKey))
  const valid=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b
  if(v&&(!v.departure||Array.isArray(v.departure)&&v.departure.length===5&&v.departure.every(n=>valid(n,-1,2)))&&valid(v.phase,0,11.999999999)&&valid(v.minute,0,1439.999999999)&&Number.isSafeInteger(v.day)&&v.day>=1&&
     valid(v.depth,0,1)&&valid(v.ice,0,1)&&typeof v.frozen==='boolean'&&
     valid(v.seed,0,4294967295)&&valid(v.span,1,70)&&valid(v.left,0,v.span)&&valid(v.hold,0,360)&&
     Object.hasOwn(skies,v.from)&&Object.hasOwn(skies,v.to)&&typeof v.from==='string'&&typeof v.to==='string')return v
 }catch{}
 return null
}
function station(sky,field){
 const s=sky.state,w=sky.read()
 field.hour=floor(s.minute);field.seconds=s.minute*60;field.time=clockText(s.minute)
 field.date=dateFor(s.phase,s.year);field.day=s.day;field.season=seasonOf(s.phase)
 field.weather=w.name;field.snow=s.depth*100;field.frozen=s.frozen
 return field
}
function clock(game){
 const {env}=game
 let missionSky,lastPaint=0,writeIn=0,sky=null,story=false,running=false
 function apply(site){
  const c=game.conditions
  for(const key of ['date','time','hour','season','snow','weather','frozen'])site[key]=c[key]
 }
 function save(){
  if(!sky||!running||story)return
  game.patrol?.remember?.()
  try{localStorage.setItem(worldKey,JSON.stringify(sky.state))}catch{}
  writeIn=8
 }
 // Set up the next patrol behind the debrief. Never repaint the outgoing
 // mission or rewind the player's day counter, patrol position or RNG.
 function align(d){
  if(!d)return
  const old=sky?.state||previousYear()
  sky=makeYear(G.campaign.routeTime(d))
  const s=sky.state
  if(old){s.day=old.day;s.seed=old.seed}
  s.chapter=d.id;stamp=''
  try{localStorage.setItem(worldKey,JSON.stringify(s))}catch{}
 }
 function preview(site){
  const old=sky?.state||previousYear()
  const next=game.campaign?.book.next
  if(next&&(!old||old.chapter&&old.chapter!==next.id))align(next)
  else if(old)sky=makeYear(site,old)
  if(sky)station(sky,site)
  return site
 }
 function stop(){save();running=false}
 function paint(){
  const w=sky.read(),s=sky.state
  const c=station(sky,game.conditions)
  apply(game.site)
  game.fx.snow(c.snow)
  env.solarClock(anchor(s)+s.minute*60000,w)
  game.air.sky(w)
 }
 function start(site,carry=false){
  if(carry&&game.conditions){apply(site);return}
  story=!!site.story;running=true
  lastPaint=0
  game.conditions={}
  if(story){
   // A previous attempt may have advanced the cached site clock.
   if(game.campaign?.run)Object.assign(site,G.campaign.routeTime(game.campaign.run.d))
   const {date,hour,weather,snow=0,frozen,season}=site
   // Use the very same lighting, ice and precipitation inputs as final approach.
   missionSky=makeYear(site)
   missionSky.state.day=sky?.state.day||1
   env.solarClock(anchor(missionSky.state)+hour*60000,missionSky.read())
   game.conditions={date,hour,time:clockText(hour),weather,snow,frozen,season,seconds:hour*60}
   game.fx.snow(snow);game.air.set(weather)
  }else{
   if(!sky)sky=makeYear(site)
   paint();save()
  }
  env.renderer.shadowMap.needsUpdate=true
 }
 // Interpolate on the short arc across midnight and December. Store
 // intermediate conditions in the patrol itself so cancelling never snaps back.
 function approach(leg,dt){
  const s=sky.state
  if(leg.climate?.settled)return false
  if(!leg.climate){
   const dest=makeYear(G.campaign.routeTime(leg.mission.chapter)).state
   const w=sky.read()
   leg.climate={start:{...s},dest}
   s.departure=[w.cloud,w.fog,w.wet,w.deck,w.haze]
   s.from=w.name;s.to=dest.to;s.span=s.left=40;s.hold=dest.hold
   stamp=''
  }
  const {start:a,dest:b}=leg.climate
  const u=smoothstep((leg.elapsed+dt)/leg.path.duration,0,.9)
  const arc=(x,y,n)=>(x+u*((y-x+1.5*n)%n-n/2)+n)%n
  if(u===1)s.year=b.year
  s.phase=u===1?b.phase:arc(a.phase,b.phase,12)
  s.minute=u===1?b.minute:arc(a.minute,b.minute,DAY)
  s.depth=mix(a.depth,b.depth,u);s.ice=mix(a.ice,b.ice,u)
  s.frozen=s.ice>=.65
  s.left=(1-u)*s.span
  if(u===1){delete s.departure;s.from=s.to;leg.climate.settled=true}
  return true
 }
 function tick(dt){
  const c=game.conditions
  if(!running||!c||dt<=0)return
  lastPaint+=dt
  if(!story){
   const s=sky.state
   // Only a plotted free-flight leg compresses the civil clock further.
   // Physics, cooldowns and missions continue to use unscaled dt.
   const rate=game.practice?(game.patrol?.clockScale??1):1
   const leg=game.practice&&game.patrol?.leg
   const approaching=leg?.mission?.chapter
   if(approaching){if(!approach(leg,dt))return}
   else sky.step(dt*rate,game.hangar.thermal,!game.practice)
   c.seconds=s.minute*60
   if((writeIn-=dt)<=0)save()
   const iceChange=s.frozen!==c.frozen
   if(!approaching&&lastPaint<.18&&floor(s.minute)===c.hour&&!iceChange)return
   if(iceChange)game.ice.reset(s.frozen,null)
   paint()
  }else{
   // Story always starts under the conditions in the briefing. Real
   // elapsed seconds preserve the authored daylight throughout the watch.
   c.seconds+=dt
   if(lastPaint<1&&floor(c.seconds/60)===c.hour)return
   const s=missionSky.state
   if(c.seconds>=86400){
    c.date=new Date(Date.parse(c.date)+floor(c.seconds/86400)*86400000).toISOString().slice(0,10)
    s.phase=phaseFor(c.date);s.day+=floor(c.seconds/86400);c.seconds%=86400
   }
   s.minute=c.seconds/60
   env.solarClock(anchor(s)+s.minute*60000,missionSky.read())
   const next=floor(s.minute)
   if(next!==c.hour||game.site.date!==c.date){
    c.hour=next;c.time=clockText(next)
    apply(game.site)
   }
  }
  lastPaint=0
 }
 let prediction,stamp=''
 function outlook(){
  if(!running||story||!sky)return null
  const s=sky.state,key=[s.seed,s.day,game.conditions.weather,game.hangar.thermal,game.practice].join('/')
  if(stamp!==key){
   stamp=key;prediction=sky.forecast(game.hangar.thermal,!game.practice)
  }
  return prediction
 }
 return {start,tick,stop,preview,save,outlook,align}
}
G.weather=function(game){
 const {env}=game
 const deck=new T.Vector4(),flow=new T.Vector4()
 let base=0,target=0,haze=0,day=0,interval=0,clear=false,continuous=false
 const density=weather=>({'Low cloud':.99,Fog:.58,'Dense fog':.83,'Snow & fog':.86,'Heavy snow':.78,'Rain & fog':.8,Overcast:.39,Rain:.66,Snow:.47,'Sun flurries':.28}[weather]||0)
 function sky(w){
  continuous=true;clear=w.cloud<.23
  base=target=game.hangar.thermal?w.deck:Math.min(.52,w.deck)
  haze=w.haze;tick(0)
 }
 function set(weather){
  continuous=false
  clear=weather==='Clear'
  base=target=density(weather)
  haze=({'Dense fog':1.06,'Snow & fog':.96,'Heavy snow':.47,'Rain & fog':.86,Fog:.72,Rain:.24})[weather]??.045*base
  interval=game.flightTime+34+Math.random()*23
  flow.set(Math.random()*466,Math.random()*441,Math.random()*375,Math.random()*390)
  tick(0)
 }
 function front(route){
  // A local bank can drift through on a crossing. Keep the date, lighting,
  // snow and frozen-water state coherent for the whole sortie.
  route.initial=base;route.cloudBank=clear?.035:Math.random()<.54?.95:.05
 }
 function tick(dt){
  const r=game.route
  day=smoothstep(env.solar.value.z,-.12,.18)
  if(continuous){
   // A connected weather system owns the deck, including during calls.
   target=base
  }else if(r){
   target=r.initial+(r.cloudBank-r.initial)*Math.sin(Math.PI*r.ratio)
   interval=game.flightTime+34
  }else if(clear)target=0
  else if(!game.practice&&game.flightTime>=interval){
   target=Math.random()<.48?Math.max(.09,base*.42):Math.min(.99,base+.43)
   interval=game.flightTime+28+Math.random()*38
  }
  // Passing clouds alone must not completely blind a starter crew.
  if(game.hangar?.thermal===false&&density(game.conditions?.weather)<=.5)target=Math.min(.51,target)
  base=base+(target-base)*(1-Math.exp(-dt*.34))
  // Keep one city datum. Moving the orbit across a cliff should not
  // lift the whole deck or shift the patch that hides a street.
  deck.set(base,haze,day,74)
  flow.x+=dt*3.35;flow.y-=dt*1.25;flow.z+=dt*1.85;flow.w-=dt*1.42
 }
 function thermal(){return !game.chase&&(game.sensor===1||game.sensor===2)}
 function poor(){return base>.58||haze>.44||!!game.signals?.mist||game.signals?.cut>.38}
 function advice(){
  if(thermal()||game.chase||game.swarm?.hunt?.searching)return ''
  if(game.hangar?.thermal===false)return game.hangar.nv&&day<.2&&game.sensor===0?'Low light  ·  Night vision':''
  if(game.signals?.cut>.38)return 'Power out  ·  Try thermal'
  if(game.signals?.mist)return 'Mist bank  ·  Try thermal'
  if(poor())return (haze>.44?(game.conditions?.weather||'Fog'):'Low cloud')+'  ·  Try thermal'
  if(day<.2&&game.sensor===0)return game.hangar?.nv===false?'Low light  ·  Try thermal':'Low light  ·  Try thermal or NV'
  return ''
 }
 return {deck,flow,set,sky,tick,front,poor,advice,thermal,get clear(){return clear},get dark(){return day<.2}}
}
G.weather.forecast=forecast
G.weather.dispatch=dispatch
G.weather.clock=clock
G.weather.calendar=makeYear
G.weather.skyFor=skyFor
G.weather.field=field
// Orthographic silhouettes under an oblique sight look like a flat sheet.
// Sample the same moving bank at four heights on the actual ray. A broad
// weather field groups smaller lobes. Their prefiltered slopes catch the sun.
// Both views share world metres, drift, shading and optical depth.
// Sample a volume between the common cloud base and its rolling tops.
// March at a capped resolution. A 4K frame doesn't need 8 million rays
// through the same smooth, translucent layer. Neither view shades the plane.
// A 256 KiB tile of soft-edged, periodic billows. No download or
// per-frame CPU noise. The low tier uses the existing 2D field alone.
function turbulence(){
 let seed=7172
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const n=64,count=n*n*n
 const layer=new Float32Array(count)
 for(let m=4,w=.67;m<=32;m*=2,w*=.565){
  const grid=Float32Array.from({length:m*m*m},rand)
  const index=i=>(i*m/n)|0
  const t=Float32Array.from({length:n},(_,i)=>unit(i*m/n-index(i)))
  for(let z=0,k=0;z<n;z++){
   const k0=index(z)*m*m,k1=((index(z)+1)&(m-1))*m*m
   for(let y=0;y<n;y++){
    const j0=index(y)*m,j1=((index(y)+1)&(m-1))*m
    const a=k0+j0,b=k0+j1,c=k1+j0,d=k1+j1
    for(let x=0;x<n;x++){
     const l=index(x),r=(l+1)&(m-1)
     const f=t[x],s=t[y],v=t[z]
     const q=(grid[a+l]*(1-f)+grid[a+r]*f)*(1-s)+(grid[b+l]*(1-f)+grid[b+r]*f)*s
     const u=(grid[c+l]*(1-f)+grid[c+r]*f)*(1-s)+(grid[d+l]*(1-f)+grid[d+r]*f)*s
     layer[k++]+=w*(q+(u-q)*v-.5)
    }
   }
  }
 }
 const pixels=new Uint8Array(count)
 for(let i=0;i<count;i++)pixels[i]=clamp(128+300*layer[i],0,255)
 const tex=new T.Data3DTexture(pixels,n,n,n)
 tex.format=T.RedFormat
 tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping
 tex.magFilter=tex.minFilter=T.LinearFilter
 tex.needsUpdate=true
 return tex
}
G.weather.bank=`
 uniform vec3 lightDir,eye,rayX,rayY,rayZ;
 uniform vec4 deck,wind,squall;
 uniform sampler2D cloudField;
 #ifdef VOLUME_NOISE
  uniform highp sampler3D vapour;
 #endif
 varying vec2 uv0;
 float cap(vec4 field,vec4 puff,float cover){
  return (.19+.15*field.g+.078*puff.g+.395*field.r+.1*puff.r)*smoothstep(.278,.644,cover);
 }
 vec4 lowBank(vec3 ray){
  if(ray.z>=-.008)return vec4(0.);
  vec2 slope=ray.xy/max(.008,-ray.z);
  float slant=length(slope);
  vec2 ground=eye.xy+slope*(eye.z-deck.w);
  vec2 centre=ground-slope*34.;
  float range=length(centre-eye.xy);
  if(range>5250.)return vec4(0.);
  vec2 sun=lightDir.xy/max(.14,length(lightDir.xy));
  float vertical=clamp(lightDir.z,0.,1.);
  float sunset=(1.-smoothstep(.015,.315,abs(lightDir.z)))*smoothstep(-.16,-.036,lightDir.z);
  float forward=max(0.,dot(sun,ray.xy/max(.2,length(ray.xy))));
  float mist=clamp(deck.y,0.,.94);
  // Divergent winds and vertical shear give the ragged lower edge an
  // independent motion. All positions are in the same frame as the city.
  float stepZ=1./float(BANK_STEPS);
  float optical=stepZ*mix(6.7,12.,smoothstep(.5,3.8,slant));
  vec2 base=ground-wind.xy+slope*19.;
  vec2 path=vec2(8.,-6.)-slope*91.;
  vec2 lightTravel=sun*mix(.048,.019,vertical);
  float energy=0.,opacity=0.,fringe=0.;
  float sunsetEdge=forward*forward*sunset;
  float lift=.05*(deck.x-.987)-.039;
  // Fixed, screen-space stratification keeps the deck quiet when paused.
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  float q=1.-stepZ*(.5+jitter*.885);
  float re=1.-smoothstep(1080.,4800.,range);
  for(int i=0;i<BANK_STEPS;i++){
   vec2 air=base+path*q;
   vec4 front=texture2D(cloudField,mat2(.91,.4146,-.4146,.91)*air/2060.);
   vec2 warp=(front.ba-.5)*48.;
   vec2 slab=(air+warp)/784.;
   vec4 field=texture2D(cloudField,slab,-.66);
   vec2 detail=(air+wind.xy-wind.zw+warp*.45+vec2(-35.,17.)*q)/232.;
   vec4 puff=texture2D(cloudField,detail,-1.);
   float cover=field.r*.485+front.r*.42+puff.r*.095+lift;
   #ifdef VOLUME_NOISE
    vec3 shape=vec3((air+wind.xy-wind.zw+warp*.18)/232.,q*.47);
    float billow=texture(vapour,shape).r-.5;
    float lace=texture(vapour,shape.yzx*2.36+vec3(.11,.07,.29)).r-.5;
    float erosion=.37*billow+.166*lace;
    cover+=.14*billow;
   #else
    vec4 wisps=texture2D(cloudField,detail*2.7+vec2(.405,.16)*q);
    float erosion=.136*(wisps.r-.59)+.077*(wisps.g-.57);
   #endif
   float peak=cap(field,puff,cover)+erosion;
   float bottom=.063+.095*(1.-puff.r)+.027*(front.g-.5);
   float body=min(peak-q,(q-bottom)*1.6);
   // Continuous extinction avoids a stack of visible sheets at grazing angles.
   float density=smoothstep(-.079,.12,body)*smoothstep(.397,.612,cover+erosion*.775);
   float weight=(1.-opacity)*(1.-exp2(-density*optical));
   vec4 upstream=texture2D(cloudField,slab+lightTravel);
   float obstacle=cap(upstream,puff,cover+.485*(upstream.r-field.r));
   #ifdef VOLUME_NOISE
    obstacle+=.35*(texture(vapour,shape+vec3(lightTravel*1.52,.075+.043*vertical)).r-.5);
   #endif
   float shadow=smoothstep(-.148,.244,obstacle-q-.21*vertical);
   vec2 normal=field.ba-.5+.47*(puff.ba-.5);
   float relief=dot(normal,sun)*.176;
   float light=(.255*q-.084)+.173*erosion+relief+(.123-.263*shadow)+.052*(puff.g-.5);
   light+=.086*sunsetEdge*(1.-shadow);
   energy+=light*weight;
   fringe+=weight*(puff.r-.5);
   opacity+=weight;
   q-=stepZ;
  }
  float bright=(energy+.075*fringe)/max(.18,opacity);
  bright*=1.-.52*mist;
  bright*=.19+.81*re;
  float veil=min(.991,opacity*deck.x*1.038);
  veil=mix(veil,.975,mist*.79);
  if(squall.w>.001){
   float along=dot(ground-squall.xy,vec2(.94,-.342))*squall.z;
   float frontEdge=1.-smoothstep(.2,1.26,abs(along)+.54*fringe);
   veil=mix(veil,.88,frontEdge*squall.w*(.845+.31*fringe));
  }
  vec3 colour=mix(vec3(.107,.137,.177),vec3(.613,.662,.724),deck.z);
  colour+=bright*(.205+.795*deck.z)*vec3(1.,.959,.887);
  colour+=vec3(.28,.11,-.053)*sunset*(.37+forward*.42+bright);
  float distant=1.-smoothstep(1260.,5250.,range);
  return vec4(clamp(colour,.025,.995),veil*distant);
 }
 void main(){
  vec2 q=uv0-.5;
  gl_FragColor=lowBank(rayZ+rayX*q.x+rayY*q.y);
 }`
G.weather.volume=function(renderer,lens,u,display){
 const compact=display.setup.effects==='low',high=display.setup.effects==='high'
 const target=new T.WebGLRenderTarget(1,1,{depthBuffer:false,stencilBuffer:false})
 u.cloudPass={value:target.texture}
 const scene=new T.Scene()
 const uniforms={}
 for(const k of ['eye','lightDir','rayX','rayY','rayZ','cloudField','deck','wind','squall'])uniforms[k]=u[k]
 const volume=!compact&&renderer.capabilities.isWebGL2&&!!T.Data3DTexture
 if(volume)uniforms.vapour={value:turbulence()}
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,defines:{VOLUME_NOISE:volume,BANK_STEPS:compact?12:high?22:16},
  vertexShader:'varying vec2 uv0; void main(){uv0=uv; gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:G.weather.bank
 }))
 quad.frustumCulled=false;scene.add(quad)
 return (width,height)=>{
  const limit=compact?480:high?976:708
  const factor=Math.min(.75,limit/Math.max(width,height))
  // Quantize the dimensions to avoid reallocating on small adaptive changes.
  const w=Math.max(32,32*Math.round(width*factor/32)),h=Math.max(16,16*Math.round(height*factor/16))
  if(target.width!==w||target.height!==h)target.setSize(w,h)
  renderer.setRenderTarget(target);renderer.render(scene,lens)
 }
}
// Relative wind, in aircraft coordinates. Project the whole drop through
// the chase lens so the streaks fan out when looking straight ahead. The
// aircraft and city have separate depth ranges, both too far for flakes.
G.weather.precipitation=function(display){
 const compact=display.setup.effects==='low'
 const size=compact?11600:19600
 const basis=new T.Matrix3(),course=new T.Matrix3()
 const geometry=new T.InstancedBufferGeometry()
 geometry.setIndex([0,1,2,2,3,0])
 geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
 let seed=29872564
 const points=Float32Array.from({length:size*4},()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296))
 geometry.setAttribute('particle',new T.InstancedBufferAttribute(points,4))
 const u={basis:{value:basis},frustum:{value:new T.Vector3()},light:{value:0},wet:{value:0},time:{value:0}}
 const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,uniforms:u,
  vertexShader:`
  uniform mat3 basis;
  uniform vec3 frustum;
  uniform float light,wet,time;
  attribute vec4 particle;
  varying vec2 offset;
  varying vec4 pigment;
  void main(){
   float seed=particle.w;
   bool snow=wet>0.;
   vec3 drift;
   vec3 p=particle.xyz*144.;
   if(snow){
    // Like the free camera, let us see individual settling, tumbling flakes.
    drift=vec3(-.34,.16,-.52-.79*seed);
    p.xy+=vec2(.79*sin(13.*seed+time*.82),.43*cos(41.*seed+time*.7));
   }else{
    drift=vec3(-56.-17.*seed,.33,-2.14-2.*seed);
   }
   vec3 pos=mod(p+drift*time+72.,144.)-72.;
   vec3 cam=basis*pos;
   float z=-cam.z;
   offset=position.xy;
   pigment=vec4(0.);
   gl_Position=vec4(4.,4.,0.,1.);
   if(z<4.||z>72.||abs(cam.x)>z*frustum.x*1.52||abs(cam.y)>z*frustum.y*1.52)return;
   float distanceToLens=length(cam);
   float fade=smoothstep(5.,snow?9.:14.,z)*(1.-smoothstep(50.,71.97,distanceToLens));
   float near=1.-smoothstep(7.,45.,z);
   vec2 xy=cam.xy/z;
   float pixel=2.*frustum.y/frustum.z;
   float alpha=fade*smoothstep(.04,.82,abs(wet));
   if(snow){
    float size=(.078+.074*seed)/z;
    float defocus=near*near;
    float radius=clamp(.5*size*(1.+.88*defocus),pixel*.84,.010);
    xy+=offset*radius;
    float spin=.82+.17*sin(97.*seed+1.6*time);
    pigment=vec4(vec3(.86,.931,1.)*mix(.24,1.,light),alpha*spin*(.55+.45*seed)*(.92-.53*defocus));
   }else{
    vec3 speed=basis*drift;
    vec2 slip=(speed.xy+xy*speed.z)/z;
    float w=length(slip);
    vec2 tangent=w>.0002?slip/w:vec2(1.,0.);
    float halfWidth=max(pixel*.74,(.016+.012*seed)/z);
    float blur=clamp(w*(.011+.006*seed),halfWidth*1.7,.103);
    xy+=offset.x*blur*tangent+offset.y*halfWidth*vec2(-tangent.y,tangent.x);
    vec3 reflection=mix(vec3(.53,.666,.81),vec3(.906,.966,1.),seed)*mix(.158,1.,light);
    pigment=vec4(reflection,alpha*(.105+.285*seed)*(.83-.33*near));
   }
   gl_Position=vec4(xy/frustum.xy,0.,1.);
  }`,
  fragmentShader:`
   uniform float wet;
   varying vec2 offset;
   varying vec4 pigment;
   void main(){
    float mask=wet>0.?1.-smoothstep(.085,1.,dot(offset,offset)):
     (1.-smoothstep(.08,1.,abs(offset.y)))*(1.-offset.x*offset.x)*(.81+.19*offset.x);
    gl_FragColor=vec4(pigment.rgb,pigment.a*mask);
   }`
 }))
 mesh.name='Relative wind';mesh.frustumCulled=false;mesh.renderOrder=2000
 return (game,height,enabled)=>{
  const {climate,camera}=game.env
  const view=game.airView.lens
  const wet=climate?.wet||0
  mesh.visible=enabled&&!!view&&Math.abs(wet)>.08
  if(!mesh.visible)return mesh
  const a=view.heading,c=Math.cos(a),s=Math.sin(a)
  course.set(c,-s,0,s,c,0,0,0,1)
  basis.setFromMatrix4(camera.matrixWorldInverse).multiply(course)
  const tangent=Math.tan(camera.fov*Math.PI/360)
  u.frustum.value.set(tangent*camera.aspect,tangent,height)
  u.time.value=game.t;u.light.value=game.air.deck.z
  u.wet.value=wet*smoothstep(game.airView.progress,.32,.94)
  geometry.instanceCount=Math.floor(size*Math.min(1,.27+.85*Math.abs(wet))*(wet>0?1:.74))
  return mesh
 }
}
G.weather.shader=`
 uniform sampler2D cloudPass;
 uniform vec4 deck,squall;
 vec3 throughCloud(vec3 rgb,vec2 uv0){
  vec4 layer=texture2D(cloudPass,uv0);
  if(optics>.5&&optics<2.5){
   float cloud=.37+.29*(layer.g-mix(.124,.743,deck.z));
   layer.rgb=vec3(optics<1.5?cloud:1.-cloud);
   layer.a*=.14;
  }else if(optics>2.5){
   layer.rgb=vec3(.37,.88,.565)*(.58+layer.g-mix(.124,.743,deck.z));
   layer.a*=.70;
  }
  return mix(rgb,layer.rgb,layer.a);
 }`
})(window.Nightfall ||= {})
