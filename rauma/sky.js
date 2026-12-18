// Civil time in Finland, including the summer-time transition days.
const helsinkiHour=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Helsinki',hour:'2-digit',hourCycle:'h23'})
function finnishOffset(noon,minutes){
 const probe=new Date(+noon+(minutes-720-180)*60000)
 return (+helsinkiHour.format(probe)-probe.getUTCHours()+24)%24
}
// J2000 to local east/north/up, with approximate general precession.
// Mean sidereal time from https://aa.usno.navy.mil/faq/GAST
function starRotation(ms){
 const days=ms/86400000-10957.5,t=days/36525
 const angle=((18.697375+24.065709824279*days)%24*15+21.5115)*rad
 const a=cos(angle),b=sin(angle),u=sin(61.1284*rad),v=cos(61.1284*rad)
 return new T.Matrix4().set(-b,a,0,0,-u*a,-u*b,v,0,v*a,v*b,u,0,0,0,0,1)
  .multiply(new T.Matrix4().makeRotationZ(.6406*t*rad))
  .multiply(new T.Matrix4().makeRotationY(-.55675*t*rad))
  .multiply(new T.Matrix4().makeRotationZ(.6406*t*rad))
}
const cloudField=`
 float cloudCover(vec3 d,out float n){
  float h=max(0.,d.z);
  vec2 uv=d.xy*vec2(1.12,1.94)/(h+.105);
  n=.76*mist(uv+elapsed*vec2(.008,.0026))+
          .24*mist(uv*1.72+vec2(3.1,-.4)+elapsed*vec2(.018,.004));
  // Billowing cells above a softer, advecting lower deck.
  vec2 flow=uv+elapsed*vec2(.012,.003);
  float cell=field(flow*1.35+vec2(n,-n)*1.6);
  n=mix(n,cell,.34)+.075*(field(flow*5.+elapsed*.004)-.5);
  float edge=.97-clouds*.75;
  return smoothstep(edge-.085,edge+.075,n)*smoothstep(.0,.13,h);
 }`
function makeStars(scene,air,dome){
 let skyPoints,loading=false,next=0,start=-1,ms=0
 async function load(){
  loading=true
  try{
   const data=new Int16Array((await packed('stars')).buffer)
   const pos=[],photometry=[]
   for(let j=0;j<data.length;j+=4){
    const ra=data[j]/180*rad,dec=data[j+1]/360*rad
    pos.push(cos(ra)*cos(dec),sin(ra)*cos(dec),sin(dec))
    photometry.push(data[j+2]/100,data[j+3]/100)
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   g.setAttribute('photometry',new T.Float32BufferAttribute(photometry,2))
   const source=dome.material.fragmentShader
   const clouds=source.slice(source.indexOf('float randAt'),source.indexOf('void main'))
   skyPoints=new T.Points(g,new T.ShaderMaterial({
    uniforms:air,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
    attribute vec2 photometry;
    uniform mat4 localSky;
    varying vec3 direction;
    varying vec2 phot;
    void main(){
     direction=mat3(localSky)*position;
     phot=photometry;
     gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*direction*11900.,1.);
     gl_PointSize=clamp(6.25-.77*phot.x,1.8,7.);
    }`,
    fragmentShader:`
    uniform float elapsed,clouds,starlight;
    varying vec3 direction;
    varying vec2 phot;
    `+clouds+`
    void main(){
     if(direction.z<.008)discard;
     float r=length(gl_PointCoord-.5);
     float brightness=clamp(pow(10.,-.21*(phot.x-2.85)),.14,2.);
     float cloudNoise;
     float transmission=starlight*smoothstep(.008,.25,direction.z)*(1.-cloudCover(direction,cloudNoise));
     vec3 tone=mix(vec3(.64,.79,1.),vec3(1.,.72,.46),smoothstep(-.25,1.65,phot.y));
     gl_FragColor=vec4(tone,transmission*brightness*(.69*exp(-25.*r*r)+.31*exp(-8.*r*r)));
    }`
   }))
   skyPoints.frustumCulled=false;skyPoints.renderOrder=11
   scene.add(skyPoints)
  }catch(err){console.warn('Star catalogue unavailable',err)}
 }
 function setTime(utc,up,clear){
  if(utc!==ms){air.localSky.value.copy(starRotation(utc));ms=utc}
  air.starlight.value=T.MathUtils.smoothstep(-up,.075,.27)*(clear?1:.065)
  if(air.starlight.value>.01&&!loading)load()
 }
 function animate(now){
  const visible=dome.visible&&air.starlight.value>.01
  if(skyPoints)skyPoints.visible=visible
  air.trail.value=-1
  if(!visible||air.starlight.value<.32){next=0;return}
  if(!next)next=now+12+Math.random()*40
  if(now>=next){
   start=now;next=now+55+Math.random()*155
   const a=Math.random()*2*pi,h=.27+Math.random()*.86
   air.originRay.value.set(cos(a)*cos(h),sin(a)*cos(h),sin(h))
   air.sweep.value.set(-sin(a),cos(a),0).multiplyScalar(Math.random()<.5?-1:1)
    .addScaledVector(new T.Vector3(cos(a)*sin(h),sin(a)*sin(h),-cos(h)),.53).normalize()
  }
  if(start>=0&&now-start<.95)air.trail.value=(now-start)/.95
 }
 return {setTime,animate}
}

// Low-order lunar ephemeris in the ecliptic of date, then local ENU.
// Diurnal parallax matters especially near the sea horizon.
function raumaMoon(ms,out){
 const d=ms/86400000-10957.5
 const L=(218.316+13.176396*d)*rad,M=(134.963+13.064993*d)*rad
 const F=(93.272+13.22935*d)*rad,D=(297.85+12.190749*d)*rad,S=(357.529+.98560028*d)*rad
 const lon=L+rad*(6.289*sin(M)+1.274*sin(2*D-M)+.658*sin(2*D)+.214*sin(2*M)-.186*sin(S)-.114*sin(2*F))
 const lat=rad*(5.128*sin(F)+.28*sin(M+F)+.277*sin(M-F)+.173*sin(2*D-F))
 const ob=(23.4393-.000000356*d)*rad
 const x=cos(lon)*cos(lat),y=sin(lon)*cos(lat)*cos(ob)-sin(lat)*sin(ob),z=sin(lon)*cos(lat)*sin(ob)+sin(lat)*cos(ob)
 const a=(280.460618+360.985647*d+21.5115)*rad,b=61.1284*rad
 const v=x*cos(a)+y*sin(a)
 return out.set(y*cos(a)-x*sin(a),z*cos(b)-v*sin(b),v*cos(b)+z*sin(b)-6371/(385001-20905*cos(M))).normalize()
}
// UTC internally. Only the controls and the demo calendar use Finnish civil time.
function raumaClimate(ui,paint){
 const H=3600000,D=24*H,iso=t=>new Date(t).toISOString().slice(0,10)
 const zone=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Helsinki',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
 const mix=(a,b,t)=>a+(b-a)*t, smooth=T.MathUtils.smoothstep
 const local=t=>Date.parse(zone.format(t).replace(' ','T')+':00Z')+((t%60000+60000)%60000)
 const utc=t=>{let v=t-3*H;for(let i=0;i<2;i++)v+=t-local(v);return v}
 const cache=new Map()
 let clock=Date.now(),live=true,wasDemo=false,started=false,tick=0,manual=false,transition,previous,lastSeason=-100,lastFetch=0
 let sample,controller,request='',failed='',retry=0,timer
 const state={demoRate:240,ms:clock,cloud:.35,depth:0,fog:0,wet:0,cold:0,minutes:0}
 function fetchDay(t){
  const key=iso(t),age=(Date.now()-t)/D,old=age>8
  if(cache.has(key)||request===key||failed===key&&Date.now()<retry)return
  if(age < -15||key<'1940-01-02'){failed=key;retry=Date.now()+60000;return}
  controller?.abort()
  const gate=controller=new AbortController()
  request=key
  const stop=setTimeout(()=>gate.abort(),9500)
  const base=old?'archive-api.open-meteo.com/v1/archive':'api.open-meteo.com/v1/forecast'
  const fields='temperature_2m,weather_code,snow_depth,cloud_cover'+(old?'':',visibility')
  const url='https://'+base+'?latitude=61.1284&longitude=21.5115&hourly='+fields+'&timeformat=unixtime&start_date='+iso(t-D)+'&end_date='+iso(t+(age< -14?0:D))
  fetch(url,{signal:gate.signal}).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(({hourly:h})=>{
   if(gate!==controller)return
   if(!h?.time?.length||!h.cloud_cover.some(Number.isFinite))throw Error('Missing weather')
   cache.set(key,h);lastFetch=Date.now();failed=''
   if(cache.size>8)cache.delete(cache.keys().next().value)
  }).catch(()=>{if(gate===controller){failed=key;retry=Date.now()+60000}}).finally(()=>{clearTimeout(stop);if(gate===controller)request=''})
 }
 function observed(t){
  const data=cache.get(iso(t))
  if(!data)return
  const x=t/H-data.time[0]/3600,i=Math.floor(x),j=Math.min(i+1,data.time.length-1)
  const read=(k,fallback)=>{const a=data[k]?.[i],b=data[k]?.[j];return a==null?fallback:mix(a,b??a,x-i)}
  const code=data.weather_code[x-i<.5?i:j],temp=read('temperature_2m'),cloud=read('cloud_cover')
  if(code==null||temp==null||cloud==null)return
  const snowing=(code>=71&&code<=77)||code===85||code===86
  return {cloud:cloud/100,depth:Math.min(1,read('snow_depth',snowing?.025:0)*10),
   wet:snowing?1:code>=51?-1:0,fog:Math.max(code===45||code===48?.85:0,1-smooth(read('visibility',30000),500,15000)),temp}
 }
 function sync(dt,force=false){
  if(!started)return
  const demo=ui('demo').checked
  if(demo!==wasDemo){
   if(!demo){clock=state.ms;live=false;transition=null}
   else{manual=false;live=false;previous=null;lastSeason=-100}
   wasDemo=demo;force=true
  }
  const opening=demo&&transition?.opening
  const progress=opening?ui.descent()??1:0
  tick+=dt
  if(!force&&progress<1&&tick<(demo||sample?.changing ? .065 : .5))return
  const delta=tick;tick=0
  if(live)clock=Date.now()
  else if(delta>0&&ui('running').checked){
   if(!demo)clock+=delta*1000
   else{
    // Account for dawn/dusk inside a slow frame without replaying camera,
    // rendering or weather updates. Bound work after a suspended machine.
    const steps=Math.min(600,Math.max(1,Math.ceil(delta*15)))
    let advance=0
    for(let i=0;i<steps;i++){
     const rate=i&&ui.rateAt?ui.rateAt(advance):state.demoRate
     const ms=delta*1000/steps
     // Midpoint integration keeps the smooth day/night ramp consistent.
     advance+=(ui.rateAt?ui.rateAt(advance+rate*ms*.5):rate)*ms
    }
    clock+=advance
   }
  }
  let civil=local(clock),season=civil,offset=civil-clock
  state.blend=null
  if(demo){
   const f=ui.flight()
   if(f&&f!==previous&&ui('running').checked){
    previous=f
    if(!f.next?.central&&f.next?.kind!=='golden'&&f.duration>22&&performance.now()/1000-lastSeason>65){
     const m=new Date(civil).getUTCMonth()
     // Hold each season between transfers. Catch leaf-out and autumn colour.
     const [month,date]=m<4?[4,17]:m<5?[5,21]:m<9?[9,4]:m<11?[11,21]:[16,17]
     const to=Date.UTC(new Date(civil).getUTCFullYear(),month,date)
     transition={start:f.time+Math.min(9,(f.duration-10)*.34),flight:f,days:to-Math.floor(civil/D)*D}
     lastSeason=performance.now()/1000
    }
   }
   if(transition){
    const tr=transition,u=opening?smooth(progress,.12,1):smooth(tr.flight.time,tr.start,tr.start+10)
    // Interpolate civil offset too, so crossing DST never jumps the sun.
    const dest=utc(civil+tr.days)
    state.blend={from:clock,to:dest,u}
    season=civil+tr.days*u
    offset=mix(offset,civil+tr.days-dest,u)
    civil+=Math.round(tr.days*u/D)*D
    if(u>=1){clock=dest;transition=null}
   }
  }
  const time=demo?utc(civil):clock
  state.ms=time
  state.solarTime=civil-offset
  state.minutes=((civil%D+D)%D)/60000
  const day=iso(civil)
  const year=new Date(season).getUTCFullYear()
  state.year=(season-Date.UTC(year,0,1))/(Date.UTC(year+1,0,1)-Date.UTC(year,0,1))*12
  const cold=smooth(Math.abs(state.year-6.1),2.6,4.7)
  state.cold=cold
  if(ui('day').value!==day)ui('day').value=day
  ui('hour').value=Math.floor(state.minutes)
  let goal,label
  if(demo){
   let breeze=ui.opening?.() ? .06 : .5+.5*sin((civil%D)/D*12*pi+3.45)
   if(ui.earlyTour?.())breeze=Math.min(.32,breeze)
   goal={cloud:mix(.09,.93,breeze)+.05*cold,depth:smooth(Math.abs(state.year-6.1),3.15,5.48),fog:cold*breeze*.32,wet:cold*breeze}
   if(opening){
    // Keep snow at the top, then melt it in step with the camera.
    goal.depth=1-smooth(progress,.15,.96)
    goal.wet=1-smooth(progress,.22,.62)
   }
   label=ui('running').checked?'Demo · '+Math.round(state.demoRate)+'× · simulated weather':'Demo · paused · simulated weather'
  }else if(manual){
   const k=ui('sky').value
   goal={depth:+ui('snow').value/100,cloud:k==='Clear'?.1:k==='Sun flurries'?.37:.97,fog:k==='Fog'?1:0,wet:k==='Rain'?-1:k==='Snow'||k==='Sun flurries'?1:0}
   label='Manual weather'
  }else{
   if(live&&Date.now()-lastFetch>900000&&lastFetch){cache.delete(iso(time));lastFetch=0}
   if(!timer)fetchDay(time)
   goal=observed(time)
   label=goal?(live?'Rauma now':time>Date.now()?'Forecast':'Historical estimate')+' · '+goal.temp.toFixed(1)+' °C · '+Math.round(goal.cloud*100)+'% cloud':(failed===iso(time)||cache.has(iso(time))?'Weather unavailable · seasonal estimate':'Loading Rauma weather…')
   goal??={cloud:.41,depth:cold*.55,fog:0,wet:0}
  }
  let changing=false
  for(const key of ['cloud','depth','fog','wet']){
   const diff=goal[key]-state[key]
   state[key]=force||opening||!sample||Math.abs(diff)<.001?goal[key]:mix(state[key],goal[key],1-Math.exp(-delta*(demo?4:1.6)))
   changing||=Math.abs(diff)>1e-6
  }
  sample={changing}
  if(!manual){
   ui('sky').value=state.wet>.08?(state.cloud<.54?'Sun flurries':'Snow'):state.wet<-.08?'Rain':state.fog>.72?'Fog':state.cloud>.65?'Overcast':'Clear'
   ui('snow').value=Math.round(100*state.depth)
  }
  if(ui('status').textContent!==label)ui('status').textContent=label
  if(force||ui('running').checked||changing||state.blend)paint()
 }
 function select(override=false){
  ui.stop();wasDemo=false;transition=null;live=false;manual=override
  const d=Date.parse(ui('day').value+'T00:00Z')
  if(!Number.isFinite(d))return
  clock=utc(d+Number(ui('hour').value)*60000)
  clearTimeout(timer);timer=setTimeout(()=>{timer=null;sync(0)},260)
  sync(0,true)
 }
 function init(params){
  started=true;wasDemo=ui('demo').checked
  if(wasDemo){
   live=false
   const summer=Date.parse(ui('day').value+'T00:00Z')
   const start=ui.descent?.()!=null?Date.UTC(new Date(summer).getUTCFullYear(),0,15):summer
   if(start!==summer)transition={opening:true,days:summer-start}
   clock=utc(start+Number(ui('hour').value)*60000)
  }
  else if(['day','hour','sky','snow'].some(k=>params.has('s_'+k)))return select(params.has('s_sky')||params.has('s_snow'))
  sync(0,true)
 }
 ui('day').onchange=ui('hour').oninput=()=>select()
 ui('sky').onchange=ui('snow').oninput=()=>select(true)
 ui('running').onchange=()=>{
  if(!ui('running').checked&&!transition?.opening){live=false;clock=state.ms;transition=null}
  sync(0,true)
 }
 ui('live').onclick=()=>{ui.stop();transition=null;wasDemo=false;manual=false;live=true;ui('running').checked=true;sync(0,true)}
 return {state,init,sync}
}
