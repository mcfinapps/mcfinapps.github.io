// NIGHTFALL · local aerial defence. Registered only for ?game=gunship.
;(function(G){
'use strict'
const T=THREE,V=T.Vector3,pi=Math.PI,TAU=2*pi
const {lerp,smoothstep,smootherstep,clamp}=T.MathUtils
const damping=(n,t)=>1-Math.exp(-n*t)
function briefing(site){
 return {...site,order:G.orders.dispatch(site),...G.weather.forecast(),
  people:site.goals.reduce((n,g)=>n+g[4],0)}
}
// Linear scene render and single-pass sensor processing. All HUD lettering is
// drawn at screen resolution, independent of the 3D render budget.
function sensors({renderer,scene,camera,canvas,display}){
 const screen=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1)
 // Store RGB with finer steps in shadow. Hardware decodes samples back
 // to linear light before filtering. The heat channel stays linear.
 const pass=new T.WebGLRenderTarget(1,1,{samples:display.samples,
  colorSpace:renderer.capabilities.isWebGL2?T.SRGBColorSpace:T.NoColorSpace})
 const distort={ring:{value:new T.Vector4()},eye:{value:new V()},rayX:{value:new V()},rayY:{value:new V()},rayZ:{value:new V()},force:{value:0}}
 const imagePoint=new V()
 const u={...distort,port:{value:new T.Vector2()},exterior:{value:0},squall:{value:new T.Vector4()},resolveHeat:{value:0},dazzle:{value:new T.Vector4(0,0,0,0)},lightDir:{value:new V()},cloudField:{value:G.weather.field()},deck:{value:new T.Vector4()},wind:{value:new T.Vector4()},src:{value:pass.texture},time:{value:0},optics:{value:0},fade:{value:0},stepUV:{value:new T.Vector2()},hero:{value:1},zoom:{value:1}}
 const clouds=G.weather.volume(renderer,lens,u,display)
 const precipitation=G.weather.precipitation(display)
 const shader=new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:u,
 vertexShader:`varying vec2 v;
 void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 v;
 uniform sampler2D src;
 uniform float time,optics,fade,hero,zoom,force,resolveHeat,exterior;
 uniform vec4 ring,dazzle;
 uniform vec3 eye,rayX,rayY,rayZ;
 uniform vec2 stepUV,port;
 ${G.weather.shader}
 float grain(vec2 p){
  vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
 }
 void main(){
  vec2 q=v-.5;
  float edge=dot(q,q);
  float night=step(.5,optics);
  vec2 b=stepUV*1.22;
  vec2 tex=v;
  if(force>0.){
   vec3 dir=rayZ+rayX*q.x+rayY*q.y;
   vec2 delta=(eye+dir*((ring.z-eye.z)/min(-.03,dir.z))).xy-ring.xy;
   float x=(length(delta)-ring.w)/(ring.w*.062+1.);
   vec2 outward=vec2(dot(delta,rayX.xy),dot(delta,rayY.xy));
   tex-=normalize(outward+.0001)*stepUV*x*exp(-1.6*x*x)*force;
  }
  vec4 sample0=texture2D(src,tex);
  // A clear exterior is already lit and depth-faded in the city pass.
  // Don't blow out snow or mist by blooming the entire bright landscape.
  if(port.x>0.){
   // The sensor image survives inside the moving window only. Hold the
   // aircraft paint in daylight colour even when leaving infrared.
   float radius=length(q*vec2(stepUV.y/stepUV.x,1.))/port.x;
   if(radius>=1.||port.y>=.9999||exterior>0.){
    vec3 hull=linearToOutputTexel(vec4(sample0.rgb,1.)).rgb;
    if(radius<1.)hull=mix(hull,vec3(.034,.12,.166)*(.96-.38*radius*radius),port.y);
    gl_FragColor=vec4(mix(hull,vec3(.014,.028,.034),fade),1.);
    return;
   }
  }
  if(exterior>=.9999){
   vec3 city=linearToOutputTexel(vec4(sample0.rgb,1.)).rgb;
   gl_FragColor=vec4(mix(city,vec3(.014,.028,.034),fade),1.);
   return;
  }
  vec4 neighbours=(texture2D(src,tex+b)+texture2D(src,tex-b)+
       texture2D(src,tex+vec2(b.x,-b.y))+texture2D(src,tex+vec2(-b.x,b.y)))*.25;
  vec3 center=sample0.rgb,box=neighbours.rgb;
  vec3 c=max(center+(center-box)*.22,vec3(0.));
  vec3 glow=vec3(0.);
  for(int i=0;i<${display.taps};i++){
   float a=float(i)*2.39996;
   vec2 off=stepUV*vec2(cos(a),sin(a))*(2.5+float(i)*(12.96/${display.taps}.0));
   glow+=max(texture2D(src,tex+off).rgb-vec3(.39),vec3(0.));
  }
  // A wide, sunlit field is not a light source. Retain the glow
  // around small hot sources without adding a roof to itself.
  float veil=(1.-night)*(1.-hero)*smoothstep(.2,.68,min(box.r,min(box.g,box.b)));
  c+=glow*(.067+.04*hero)*(8./${display.taps}.0)*(1.-.91*veil);
  float n=grain(gl_FragCoord.xy+floor(time*26.));
  vec3 rgb=linearToOutputTexel(vec4(c,1.)).rgb;
  float l=dot(rgb,vec3(.27,.58,.15));
  if(night<.5){
   rgb=mix(vec3(l),rgb,1.08+hero*.14);
   rgb=(rgb-.35)*(1.075+.125*hero)+.35;
   rgb+=vec3(.034,.026,.016)*(1.-hero)*(1.-smoothstep(.05,.45,l));
   rgb+=vec3(-.04,.018,.042)*(1.-smoothstep(.15,.55,l))+
        vec3(.06,.018,-.015)*smoothstep(.5,.8,l);
   // Compress the top of the photographic curve before display.
   // Preserve the contrast of dark streets and the thermal palettes.
   float peak=max(rgb.r,max(rgb.g,rgb.b));
   float over=max(0.,peak-.76);
   rgb*=1.-(1.-hero)*over*over/((.34+over)*max(.76,peak));
  }else{
   float heat=max(center.r,max(center.g,center.b));
   float hot=smoothstep(.57,.987,heat);
   // Body heat is stored in the spare alpha channel and resolved with the
   // same depth and antialiasing as the rest of the city.
   // Preserve sub-pixel heat at long range. At closer magnification the
   // sight resolves the cooler gaps between arms, shoulders and clothing.
   float signature=clamp(dot(vec2(1.-sample0.a,1.-neighbours.a),
    mix(vec2(1.75,1.38),vec2(.975,.145),resolveHeat)),0.,1.);
   // Map the narrow terrain heat band onto more of the usable range.
   // Preserve the brightest signatures for bodies and fresh impact heat.
   float slope=dot(center-box,vec3(.27,.58,.15));
   float terrain=optics>2.5?clamp(.039+l*.78+hot*.26,0.,.86):
    clamp(.37+2.14*(l-.31)+clamp(slope*.86,-.053,.053),.055,.775)+hot*.19;
   float grey=mix(terrain,.998,signature);
   if(optics<1.5)rgb=vec3(grey)*vec3(.955,.988,1.);
   else if(optics<2.5)rgb=vec3(1.-grey*.988)*vec3(.986,1.,.973);
   else rgb=vec3(.43,1.,.658)*pow(grey,.66)+vec3(.4,.1,.33)*hot;
   rgb*=.99+.019*sin(gl_FragCoord.y*3.14159);
  }
  if(hero<.5&&deck.x+deck.y+squall.w>.015)rgb=throughCloud(rgb,v);
  // Keep the gunner's image at uniform exposure. Only the title and
  // cinematic views use an optical vignette.
  if(hero>.5)rgb*=1.-smoothstep(.04,.62,edge)*.37;
  // A heavy impact overloads the sensor after palette selection. Even
  // black-hot clips white briefly before polarity and contrast recover.
  // Normal frames skip the glare math and use no additional texture taps.
  if(dazzle.w>0.){
   vec2 d=(v-dazzle.xy)*vec2(stepUV.y/stepUV.x,1.)/dazzle.z;
   float r2=dot(d,d);
   float scatter=exp2(-.32*r2);
   float core=exp2(-1.68*r2);
   float exposure=(1.74*core+(.54+.17*l)*scatter)*dazzle.w;
   vec3 clip=optics>2.5?vec3(.923,1.,.945):vec3(.991,1.,1.);
   rgb=mix(rgb,clip,clamp(exposure,0.,1.));
  }
  rgb+=(n-.5)*(.022+.044*night);
  if(port.x>0.){
   float radius=length(q*vec2(stepUV.y/stepUV.x,1.))/port.x;
   rgb=mix(rgb,vec3(.034,.12,.166)*(.96-.38*radius*radius),port.y);
  }
  if(exterior>0.)rgb=mix(rgb,linearToOutputTexel(vec4(center,1.)).rgb,exterior);
  gl_FragColor=vec4(mix(max(rgb,vec3(.005,.012,.017)),vec3(.014,.028,.034),fade),1.);
 }`})
 screen.add(new T.Mesh(new T.PlaneGeometry(2,2),shader))
 // Exterior daylight bypasses the sensor grade. Draw the same low bank
 // in the world before the aircraft, so it has depth and never covers
 // the wings or the sky. Clear air has no additional draw call.
 const stratus=new T.Mesh(new T.PlaneGeometry(15500,15500),new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{stepUV:u.stepUV,cloudPass:u.cloudPass},
  vertexShader:`void main(){
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
  fragmentShader:`uniform vec2 stepUV;
  uniform sampler2D cloudPass;
  void main(){
   vec4 cloud=texture2D(cloudPass,gl_FragCoord.xy*stepUV);
   gl_FragColor=vec4(pow(cloud.rgb,vec3(2.2)),cloud.a);
  }`
 }))
 stratus.name='Low cloud';stratus.visible=false;stratus.renderOrder=980
 stratus.frustumCulled=false;stratus.raycast=()=>{}
 scene.add(stratus)
 let primed=false
 return (game,quality)=>{
  // Resolve the previous framebuffer with its original sample count.
  const w=Math.max(1,Math.round(canvas.width*quality)),ph=Math.max(1,Math.round(canvas.height*quality))
  const samples=display.samples
  if(pass.width!==w||pass.height!==ph)pass.setSize(w,ph)
  else if(pass.samples!==samples)pass.dispose()
  pass.samples=samples
  u.stepUV.value.set(1/pass.width,1/pass.height)
  u.port.value.copy(game.airView.iris)
  const beauty=game.isTitle||game.chase||!!game.campaign?.coda
  u.time.value=game.t;u.optics.value=beauty||game.chase?0:game.sensor
  const outside=!game.isTitle&&(beauty||game.chase)
  u.exterior.value=outside?.31+.69*smoothstep(game.env.solar.value.z,-.12,.025):0
  u.hero.value=beauty?1:0;u.fade.value=game.fade
  u.deck.value.copy(game.air.deck);u.wind.value.copy(game.air.flow);u.squall.value=game.signals.squall
  const h=2*Math.tan(camera.fov*pi/360)
  u.resolveHeat.value=smoothstep(2.4*pass.height/(h*Math.max(1,camera.position.distanceTo(game.focus))),7,18)
  u.eye.value.copy(camera.position)
  u.lightDir.value.copy(game.env.solar.value).normalize()
  const bank=u.deck.value
  stratus.visible=outside&&bank.x+bank.y+u.squall.value.w>.015
  if(stratus.visible)stratus.position.set(camera.position.x,camera.position.y,bank.w+28)
  u.rayX.value.setFromMatrixColumn(camera.matrixWorld,0).multiplyScalar(h*camera.aspect)
  u.rayY.value.setFromMatrixColumn(camera.matrixWorld,1).multiplyScalar(h)
  u.rayZ.value.setFromMatrixColumn(camera.matrixWorld,2).negate()
  const thermal=u.optics.value===1||u.optics.value===2
  const flash=game.fx.dazzle
  const bloom=u.dazzle.value
  bloom.w=0
  if(u.optics.value>0&&flash.age<.64){
   const t=flash.age
   // Project again each frame so slewing the sight doesn't drag the
   // flash along. Bound its angular size at both ends of the zoom range.
   imagePoint.copy(flash.p).applyMatrix4(camera.matrixWorldInverse)
   const depth=-imagePoint.z
   if(depth>0){
    imagePoint.applyMatrix4(camera.projectionMatrix)
    const edge=Math.max(Math.abs(imagePoint.x),Math.abs(imagePoint.y))
    const release=1-smoothstep(t,.082,.64)
    const gain=(.54+.46*smoothstep(t,0,.042))*release*release
    const radius=clamp(.078+14/(h*depth),.104,.203)*(.78+.22*smoothstep(t,0,.084))
    // The 120 mm heat pulse briefly saturates twice the diameter.
    // Fall back to the original halo before the pressure ring emerges.
    const pulse=thermal?smoothstep(t,0,.036)*(1-smoothstep(t,.095,.235)):0
    bloom.set(.5+.5*imagePoint.x,.5+.5*imagePoint.y,radius*(1+pulse),
     gain*flash.strength*(1-smoothstep(edge,1,1.42))*(u.optics.value===3?1.13:1))
   }
  }
  u.force.value=0
  if(!game.airView.active)for(const w of game.fx.waves){
   const phase=w.phase||0,r=w.r*phase*(2-phase)
   const k=w.sonic?(.34+.037*r)*(1-phase):(w.heavy?17:5)*(w.force??1)*(1-phase)
   if(k<=u.force.value)continue
   u.ring.value.set(w.p.x,w.p.y,w.p.z,r);u.force.value=k
  }
  if(!game.isTitle&&bank.x+bank.y+u.squall.value.w>.015)clouds(pass.width,pass.height)
  renderer.setRenderTarget(pass)
  if(!primed){
   primed=true
   game.env.warmLandmarks()
   game.swarm.prepare()
  }
  const {sensorBand,flakes}=game.env
  sensorBand.value=u.optics.value
  game.env.groves?.sensor(sensorBand.value)
  const wasVisible=flakes.visible
  const density=scene.fog.density
  if(thermal||outside)flakes.visible=false
  if(thermal)scene.fog.density=density*.15
  game.fx.commit()
  const {gridNight}=game.env,level=gridNight.value
  gridNight.value=level*(1-.98*game.signals.cut)
  try{renderer.render(scene,camera)}
  finally{
   gridNight.value=level
   scene.fog.density=density
   flakes.visible=wasVisible
  }
  const drops=precipitation(game,pass.height,outside&&wasVisible)
  game.ship.render(renderer,game.t,game.dt,game.shipAmount,game.isTitle,game.airView.lens,drops,game.opening.approach)
  renderer.setRenderTarget(null);renderer.render(screen,lens)
 }
}
function flyTitle(game){
 const {titleTime:t,env:{camera,target,solar}}=game
 // In the tracking shot the nose points left, slightly towards the eye.
 // Translate with it on a continuous, shallow left turn. The landscape
 // flows towards the tail without the old sinusoidal reversals.
 const heading=Math.atan2(solar.value.y,solar.value.x)+.135
 const away=1-game.opening.approach
 const phase=.013*t,a=heading+phase-.27*away,turn=heading+2.34
 const vx=Math.cos(turn),vy=Math.sin(turn),eye=camera.position
 const x=1190*Math.sin(phase),y=1190*(1-Math.cos(phase))
 eye.set(-777+x*vx-y*vy,588+x*vy+y*vx,319+6*Math.sin(.124*t))
 // Carry the city camera down the same line as the tracking camera.
 eye.x-=Math.cos(a)*away*280;eye.y-=Math.sin(a)*away*280;eye.z+=away*41
 target.set(eye.x+948*Math.cos(a),eye.y+948*Math.sin(a),eye.z-195+4*Math.cos(.102*t)+away*47)
 camera.fov=43;camera.updateProjectionMatrix()
}
const optics=['Optical','White hot','Black hot','Night vision']
function initialStats(){return {kills:0,wave:0,shots:0,hits:0,breaks:0,drowned:0,structures:0,bridges:0,vehicles:0,assisted:0,tossed:0,groups:0,byGun:[0,0,0]}}
G.start=function(env){
 const {camera,target,renderer,ground}=env
 const sites=G.atlas,restore=env.display.resume(sites),first=restore?.index??G.patrolRoute.recall(sites).index,{guns,freshBarrels}=G.handling
 const draw=sensors(env),held=new Set(),rays=new T.Raycaster(),ndc=new T.Vector2()
 const ship=G.airframe(),fx=G.effects(env),sound=G.audio(),world=G.destruction(env)
 const base=new V(),beacon=new V(),focus=new V(),offset=new V()
 let mouseX,mouseY,aimWidth=innerWidth,aimHeight=innerHeight
 const pivot={x:0,y:0,goal:0},zoomShift=new V(),zoomEye=new V()
 const rounds=[],texts=[],aim={x:innerWidth*.5,y:innerHeight*.5}
 const game={env,base,beacon,ship,fx,sound,world,aim,guns,optics,focus,held,rounds,texts,detailEye:new V(),slew:0,
  titleTime:0,isTitle:true,practice:false,chase:false,paused:false,shipAmount:1,t:0,dt:0,flightTime:0,near:2,fade:0,sensor:0,
  sites,site:restore?.site??briefing(sites[first]),siteIndex:first,barrels:freshBarrels(),weapon:0,stats:initialStats(),zoom:1,desiredZoom:1,
  shake:0,hitFlash:0,hitConfirm:0,angle:0,trigger:false,message:'',messageEnd:0,queued:0,
  track:m=>{world.track(m);vehicles.track(m);harbour.track(m);cranes.track(m);spans.track(m)},action,update,orient,render,finish,notice,pan,pointOfAim,zoomBy}
 const handling=game.handling=G.handling(game)
 const airView=game.airView=G.airView(game)
 game.groundSound=handling.ground
 const flight=game.flight=G.flight(game),air=game.air=G.weather(game)
 flight.reset()
 const ice=game.ice=G.ice(game)
 const spans=game.spans=G.spans(game)
 const swarm=game.swarm=G.infected(game)
 game.recorder=G.debrief(game)
 const signals=game.signals=G.signals(game)
 const roadside=game.roadside=G.roadside(game)
 const vehicles=game.vehicles=G.vehicles(game),harbour=game.harbour=G.harbour(game),cranes=game.cranes=G.cranes(game)
 const timber=game.timber=env.groves?G.timber(game,env.groves):null
 const campaign=game.campaign=G.campaign.director(game)
 const posts=game.posts=G.posts(game)
 const patrol=game.patrol=G.patrol(game)
 const hangar=game.hangar=G.hangar.create(game)
 const watch=game.watch=G.watch.create(game)
 const city=game.city=G.rauma.ledger(campaign.book,hangar.testing,undefined,undefined,()=>watch.heard.size)
 hangar.begin()
 const journal=game.journal=G.journal.create(game)
 const clock=G.weather.clock(game)
 game.outlook=clock.outlook
 if(!restore)game.site=G.weather.dispatch(game.site,hangar)
 clock.preview(game.site)
 let restarting=false
 const saveFlight=()=>{if(restarting)return;clock.save();watch.flush();city.flush();journal.flush()}
 // Another Nightfall tab may have an older patrol in memory. Retire that
 // session before pagehide can write its clock or passenger notes back.
 const restartSignal='nightfall.restart'
 window.addEventListener('storage',e=>{
  if(e.key!==restartSignal||!e.newValue||restarting)return
  restarting=true
  try{sessionStorage.removeItem('nightfall-briefing')}catch{}
  location.reload()
 })
 window.addEventListener('pagehide',e=>{
  saveFlight()
  if(!restarting&&!e.persisted)game.recorder.interrupt()
 })
 document.addEventListener('visibilitychange',()=>{if(document.hidden)saveFlight()})
 const ui=game.ui=G.interface(game)
 const hud=G.hud(game,ui.flight)
 ui.sound(sound.enabled)
 // Start the engine under the title as soon as the browser allows it.
 // A browser may initially suspend the context. Resume on the first
 // genuine gesture, including keyboard, tapping the scene or a selector.
 sound.init(true)
 const opening=game.opening=G.opening(game)
 if(!restore)opening.first()
 function unlock(e){
  if(!sound.enabled||e.target.closest?.('[data-act="sound"]'))return
  const cold=sound.state!=='running'
  if(cold)sound.init(game.isTitle)
  if(cold||sound.needsGesture)sound.unlock()
 }
 for(const event of ['pointerdown','pointerup','keydown','touchend','click'])window.addEventListener(event,unlock,true)
 let transition=null,drawn=0,recordReady=false,keyFire=false
 // A paused dialog is painted by the DOM over the last composited frame.
 // Keep the soundtrack and its fades alive without restreaming the city.
 let heldAt=-Infinity,redraw=false
 game.requestFrame=()=>{redraw=true}
 game.frameRate=now=>{
  if(document.hidden)return 0
  const fps=env.display.fps
  if(drawn<3||transition||opening.active||campaign.coda||city.pending&&ui.open!=='city-victory'){
   heldAt=-Infinity
   return fps
  }
  const reading=(game.isTitle||game.paused)&&document.getElementById('nf-journal')?.open
  if(reading||game.paused&&ui.open&&!(game.isTitle&&ui.open==='manifest')){
   // A resize clears the canvas, including while a modal is open.
   // The rate limiter may still skip this RAF on a 30 Hz flight.
   // Clear the request only once the replacement frame is actually drawn.
   if(redraw)return fps
   if(now-heldAt>=80){
    sound.score(game,Math.min(.1,(now-heldAt)*.001))
    heldAt=now
    ui.tick()
   }
   return 0
  }
  heldAt=-Infinity
  return game.isTitle?Math.min(fps,30):fps
 }
 document.addEventListener('visibilitychange',game.requestFrame)
 env.canvas.addEventListener('webglcontextrestored',game.requestFrame)
 world.ready.then(()=>{recordReady=true})
 function notice(label,duration=2){
  game.message=label;game.messageEnd=game.t+duration
 }
 function pan(p){return clamp(p.clone().project(camera).x,-1,1)}
 function release(){
  mouseX=mouseY=undefined
  handling.stop()
  aim.edgeMouse=false
  held.clear();keyFire=false;game.trigger=false;game.queued=0
  touches.clear();panning=null;beforeTouch=null;stopRadar();stationTap=null;pinching=false;controlPointers.clear()
 }
 function pause(flag,screen='pause',detail=null){
  release();game.paused=flag;sound.pause(flag)
  if(flag){swarm.radio.silence();watch.flush();city.flush();journal.flush()}
  ui.show(flag?screen:'',detail)
 }
 // A search is a sequence of live overwatch tasks, joined by ordinary
 // Open World flight. Each successful sector is paid exactly once before
 // departure. Cancelling N or selecting another location keeps that pay.
 function moveSearch(next){
  const dest=game.sites[next.index],order=next.order,op=order.op
  if(!dest||!G.patrolRoute.inside(dest))return false
  release()
  patrol.leave();patrol.begin(true)
  game.practice=true
  game.stats=initialStats()
  signals.reset();ice.rebind(null);swarm.flyOn()
  game.feedbackEnd=0
  patrol.remember()
  if(!patrol.plot([dest],next.index,order)){
   notice('Sector clear   /   Returning to patrol',3.3)
  }else{
   const pay=op.bills.at(-1).pay
   notice('Sector clear   +'+pay+' CR    /    '+(op.step+1)+' of '+op.stops.length+'   '+dest.location,4)
  }
  hud.reset()
  return true
 }
 function finish(won){
  if(game.paused||game.isTitle||game.practice)return
  if(campaign.run){
   const signed=campaign.conclude(won)
   if(signed)clock.align(campaign.book.next)
   sound.conclude(game,signed,campaign.run.d.id==='M12')
   if(signed)campaign.report.credit=hangar.won(campaign.run.d,campaign.report.row)
   if(signed&&campaign.run.d.id==='M12'){
    // Commit the log before staging the final exchange. The player can
    // always close the sequence or reopen the manifest from the menu.
    signals.reset();sound.burning(false);sound.power(0)
    airView.reset();campaign.coda=G.scenery.departure(game)
   }
   return pause(true,signed&&campaign.report.credit?.bonus?'reward':'manifest')
  }
  game.recorder.end(!!won)
  if((!game.route||!won)&&!(won&&swarm.hunt?.next))sound.conclude(game,won)
  if(!won){
   if(game.route)acceptDestination()
   return pause(true,'lost')
  }
  if(game.route)return
  const pay=hangar.won()
  const next=G.hunts.nextOrder(game)
  if(next&&moveSearch(next))return
  if(patrol.active)return pause(true,pay?.bonus?'reward':'won')
  if(!flight.depart())return pause(true,'won')
  const r=game.route
  game.stats=initialStats()
  signals.reset();ice.rebind(null);swarm.depart()
  air.front(r)
  exterior(r)
 }
 function view(outside,auto=false){
  release()
  pivot.goal=0
  airView.request(outside)
  sound.mix(outside)
  // Carry on coasting at gunner speed as soon as the player returns.
  const shot=game.route?.scenic
  if(shot&&!outside&&!auto)shot.manual=true
  if(!outside&&!airView.active)endExterior()
 }
 function exterior(r){
  const shot=flight.scenic(r,game)
  if(!shot)return
  const lens=airView.lens
  if(lens?.point)shot.from={point:lens.point.clone(),heading:lens.heading,bearing:lens.bearing,range:lens.range}
  r.scenic=shot
  view(true)
 }
 function endExterior(){
  if(game.route)game.route.scenic=null
  airView.reset();sound.mix(false)
  release()
 }
 function acceptDestination(){
  const {route:r,tour,site}=game
  endExterior()
  tour.visited.add(r.index);tour.enRoute+=r.kills;tour.kills+=r.kills
  tour.relief=Math.min(12,r.kills)
  game.siteIndex=r.index
  game.site={...r.target,date:site.date,hour:site.hour,weather:site.weather,snow:site.snow,
   season:site.season,time:site.time,frozen:site.frozen,people:r.target.goals.reduce((n,g)=>n+g[4],0)}
  game.route=null
  ui.updateSector()
 }
 function arrive(){
  const {route:r}=game
  if(r.failed){pause(true,'failed');return}
  acceptDestination();hangar.next()
  game.stats.kills=0
  // Keep the gun, heat, reload, sensor, clock, effects and shells live.
  // Terrain and camera have already flown here. Nothing teleports.
  signals.reset();ice.rebind(r.paths);swarm.reset(r.paths,true,r.ground)
  hud.reset()
  notice('On station   /   '+(game.tour.relief?game.tour.relief+' fewer inbound':game.site.location),2.6)
 }
 // Taking a call in flight only changes the task. The engine, timeline,
 // camera and airframe stay live while the terrain worker finds routes.
 // Store the result on this leg so cancelling or selecting another pin
 // can never start a late mission or change the current location.
 function takeStation(leg){
  if(!recordReady||rounds.length||world.tanks.pending)return
  if(leg.mission.chapter){
   // Finish the return from the exterior camera even on very short hops.
   if(airView.active)return
   const d=leg.mission.chapter
   if(leg.autoStart&&!campaign.book.choose){
    if(!startStory(d)){patrol.cancel();notice('Mission unavailable   /   Check the map',3)}
   }else briefStory(d)
   return
  }
  const order=patrol.call(leg.mission.index,leg.mission.order),iceNow=ice.active
  if(!order){patrol.cancel();return}
  if(leg.mission.order?.black&&!order.order.black){
   patrol.cancel();notice('Post evacuated   /   Check the new location on the map',4)
   return
  }
  const job=leg.dispatch
  if(!job||job.frozen!==iceNow||job.entry.order!==order.order){
   const work=leg.dispatch={entry:order,frozen:iceNow}
   Promise.resolve().then(()=>env.paths(order.site,iceNow,spans.all,world.banks)).then(
    paths=>{work.paths=paths},error=>{work.error=error||true})
   return
  }
  if(job.error){
   console.warn('Patrol routing unavailable',job.error)
   patrol.cancel();notice('Unable to join   /   Retry from map',3)
   return
  }
  if(!job.paths)return
  patrol.commit(order)
  game.practice=false
  game.stats=initialStats()
  flight.reset();hangar.begin()
  aim.sampleUntil=aim.edgeTime=aim.deniedUntil=aim.risk=0
  game.feedbackEnd=0
  signals.reset();ice.rebind(job.paths);swarm.reset(job.paths)
  hud.reset()
  const where=game.site.post?.info||'On station'
  notice(where+'   /   '+game.site.location,2.6)
 }
 function briefStory(d){
  if(!patrol.episode(d)){
   if(!game.isTitle)patrol.cancel()
   return
  }
  campaign.briefing=d
  ui.board.enter()
  pause(true,'manifest')
 }
 function startStory(d){
  if(!patrol.episode(d)||campaign.book.choose||campaign.book.stale)return false
  if(!game.isTitle)clock.save()
  if(!campaign.prepare(d))return false
  const overhead=!game.isTitle&&game.practice&&patrol.leg?.mission?.chapter===d
  campaign.home.world=true;patrol.clear()
  if(overhead)patrol.snapshot()
  launch(false,false,false,null,null,overhead)
  return true
 }
 function returnToWorld(next=null){
  // Rejoin the patrol at this location with the calendar saved on completion.
  if(!campaign.run)return
  const i=campaign.run.d.site,{x,y}=game.site
  const scene=campaign.run.scene
  if(campaign.report?.won&&scene?.convoy&&scene.delivered)swarm.support.handoff(scene.vehicles,game.site.motor,13.7,4.65)
  game.recorder.end(null)
  campaign.reset();campaign.home=null
  patrol.clear()
  setSite(i,true)
  launch(true,false,false,{x,y},next)
 }
 function setSite(index,newSortie=false){
  game.siteIndex=(index+sites.length)%sites.length
  const s=sites[game.siteIndex]
  game.site=newSortie?G.weather.dispatch(briefing(s),hangar):
   {...game.site,...s,order:G.orders.dispatch(s),people:s.goals.reduce((n,g)=>n+g[4],0)}
  if(newSortie)clock.preview(game.site)
  ui.updateSector()
 }
 function launch(free,retry=false,resume=false,start=null,next=null,overhead=false){
  game.recorder.end(null,'',retry?'restart':'leave')
  if(free&&!start&&!resume){
   if(game.isTitle){
    start=patrol.home
    if(game.siteIndex!==start.index)setSite(start.index)
   }else if(retry)start={x:base.x,y:base.y}
  }
  const site=retry&&game.route?{...game.route.target,frozen:game.site.frozen}:game.site
  if(campaign.run)G.special.frame(game)
  const task={pending:!free,overhead,run:paths=>startFlight(free,paths,retry,resume,start,next,overhead)}
  if(!free)world.ready.then(()=>{
   if(!campaign.run&&!game.route){
    // Recheck at commitment, after any rounds in flight and after the
    // persistent damage journal has finished loading.
    const sector=posts.site(game.siteIndex),order=posts.muster(game.siteIndex,site.order)
    const {date,hour,snow,weather,season,frozen,time}=site
    const active=game.site={...sector,order,date,hour,snow,weather,season,frozen,time,
     people:order.offense?0:sector.goals.reduce((n,g)=>n+g[4],0)}
    return env.paths(active,active.frozen,spans.all,world.banks)
   }
   return env.paths(site,site.frozen,spans.all,world.banks)
  }).then(paths=>{
   task.paths=paths;task.pending=false
  },error=>{
   console.error(error);task.pending=false;task.run=()=>{leaveFlight();ui.show('failed')}
  })
  transfer(task)
 }
 function startFlight(free,paths,retry,resume,start,next,overhead){
  const arrival=overhead&&focus.clone()
  const fromMenu=game.isTitle
  if(fromMenu||retry||campaign.run)swarm.support.withdraw()
  const carry=!fromMenu&&(resume||patrol.active||retry&&!campaign.run)
  if(free)patrol.begin(resume)
  hangar.begin();handling.reset()
  if(retry&&game.route)acceptDestination()
  if(!retry||free)flight.reset()
  sound.power(0)
  airView.reset()
  game.practice=free;game.isTitle=false;game.chase=false;game.shipAmount=0;game.sensor=0
  game.weapon=0;game.stats=initialStats();game.barrels=freshBarrels()
  for(let i=0;i<game.barrels.length;i++)game.barrels[i].ammo=game.guns[i].capacity
  pivot.goal=0
  game.zoom=game.desiredZoom=G.lens.initial(game.site);game.flightTime=0
  game.hitFlash=game.hitConfirm=game.shake=0;game.messageEnd=game.feedbackEnd=0
  const site=game.site
  const centre=free&&G.patrolRoute.inside(start)?start:site
  base.set(centre.x,centre.y,ground(centre.x,centre.y))
  beacon.copy(base);beacon.z+=7
  focus.copy(beacon);offset.set(0,0,0)
  game.angle=site.theta
  if(!overhead)patrol.apply()
  clock.start(game.site,carry)
  // Start on daylight optics. Weather advice is advisory and the
  // operator's choice persists through every subsequent sector.
  mouseX=mouseY=undefined;aim.edgeMouse=false;pivot.goal=0
  aim.x=innerWidth*.5;aim.y=innerHeight*.5;aim.risk=aim.sampleUntil=aim.edgeTime=aim.deniedUntil=0;aim.blocked='';aim.limited=false
  vehicles.settle();harbour.settle();cranes.settle();roadside.settle();timber?.settle()
  world.tanks.stop();texts.length=rounds.length=0;fx.clear()
  signals.reset()
  if(carry&&ice.active===site.frozen)ice.rebind(paths)
  else ice.reset(site.frozen,paths)
  // Plot before spawning ambient groups. Reuse normal transit, N to
  // cancel, the live map clock and all story briefing/decision gates.
  if(free&&next){
   const ok=next.chapter?patrol.storyRoute(next.chapter,!!campaign.book.data.intro):patrol.plot([next.site],next.index,next.order)
   if(!ok)notice('Route unavailable   /   Press M for the map',3)
  }
  swarm.reset(paths);world.wet(site.x,site.y)
  if(overhead){
   // Mission setup can move the base onto a convoy or ship. Reuse the
   // live lens and orbit after setup, then ease onto that base normally.
   patrol.apply()
   focus.copy(arrival)
  }
  if(free){
   airView.overview()
   patrol.remember()
  }
  else if(!free&&site.post)notice(site.post.info+'   /   '+site.location,4.6)
  else if(campaign.run?.reserve)notice('Reserve team   /   Diversion in place',3.2)
  ui.screen(false);hud.reset(free&&fromMenu&&!resume&&!retry)
  sound.mix(free)
 }
 function leaveFlight(){
  watch.flush();city.flush()
  game.recorder.end(null)
  clock.stop()
  const home=campaign.home
  patrol.clear()
  campaign.reset();campaign.home=null
  hangar.begin()
  signals.reset()
  handling.reset();flight.reset();game.titleTime=0;sound.power(0)
  world.tanks.stop();fx.clear();sound.burning(false);vehicles.settle();harbour.settle();cranes.settle();roadside.settle();timber?.settle();swarm.support.withdraw();swarm.clear();ice.reset(false);texts.length=rounds.length=0
  airView.reset()
  game.isTitle=true;game.shipAmount=1;game.sensor=0;game.chase=false
  env.weather('2026-09-10',1212,'Clear');ui.screen(true)
  if(home){game.site=home.site;game.siteIndex=home.index;clock.preview(game.site);ui.updateSector()}
  else setSite(patrol.home.index,true)
  ui.board.refresh();sound.mix(true)
 }
 function transfer(task){
  if(transition)return
  release();transition={t:0,task}
  if(!task.overhead)sound.transition()
 }
 function setWeapon(n){
  if(n<0||n>=guns.length||n===game.weapon)return
  handling.stop();keyFire=false;game.trigger=false;stopRadar();game.weapon=n;game.queued=0;sound.select(n)
 }
 function selectTier(n){
  if(!game.isTitle||game.site.goals.length===n)return
  // Change sector, never swap buildings underneath a chosen location.
  const next=sites.findIndex((s,i)=>i>game.siteIndex&&s.goals.length===n)
  const index=next<0?sites.findIndex(s=>s.goals.length===n):next
  if(index<0)return
  const s=sites[index]
  game.siteIndex=index
  game.site={...game.site,...s,order:G.orders.dispatch(s),people:s.goals.reduce((n,g)=>n+g[4],0)}
  ui.updateSector()
 }
 let guideFromPause=false,resetting=false,draft=null,returnScreen=''
 async function newGame(){
  resetting=true
  const panel=ui.root.querySelector('#nf-modal'),status=panel.querySelector('#nf-reset-status')
  status.textContent='Restoring Rauma…'
  panel.setAttribute('aria-busy','true')
  try{
   await world.ready
   // Only Nightfall owns these saves. Other Rauma tools and the city
   // mesh cache share this origin and must survive a fresh start.
   const store=window.localStorage
   if(!await world.records.reset({requireCommit:true})){
    status.textContent='The damage log is unavailable. Reload the page and try again. Your saved game is still here.'
    return
   }
   restarting=true
   try{sessionStorage.removeItem('nightfall-briefing')}catch{}
   for(const k of Object.keys(store))if(k.startsWith('nightfall.')||k==='nightfall-quality-v1')store.removeItem(k)
   try{store.setItem(restartSignal,'1');store.removeItem(restartSignal)}catch{}
   location.reload()
  }catch(error){
   restarting=false
   console.error(error)
   status.textContent='Could not finish the reset. Allow storage for this site and try again.'
  }finally{
   if(!restarting){resetting=false;panel.removeAttribute('aria-busy')}
  }
 }
 async function resetMap(){
  resetting=true
  try{
   await world.ready
   if(!game.isTitle&&!game.practice)leaveFlight()
   handling.reset();swarm.support.withdraw();vehicles.repair();harbour.repair();cranes.repair();roadside.repair();timber?.repair();spans.repair()
   ice.reset(!game.isTitle&&ice.active)
   rounds.length=texts.length=0;fx.clear();sound.burning(false)
   game.shake=game.hitFlash=game.hitConfirm=game.feedbackEnd=0
   const persisted=await world.repair()
   if(!game.isTitle)hud.reset()
   pause(false)
   ui.notify(persisted?'Map restored in all sectors':'Map restored for this session. Device storage is unavailable.')
  }catch(error){
   console.error(error);ui.notify('Could not reset the map. Try reloading the game.')
  }finally{resetting=false}
 }
 let mapFromPause=false,mapFromJournal=null,cityReturn='',clearDelay=0
 function canPlot(){
  return game.isTitle||game.practice&&!game.route
 }
 function action(cmd,selection){
  if(!cmd||transition||resetting||restarting)return
  if(cmd==='new-game'&&game.isTitle&&!ui.open){pause(true,'new-game');return}
  if(ui.open==='new-game'){
   if(cmd==='back')pause(false)
   else if(cmd==='erase-save'&&game.isTitle)newGame()
   return
  }
  if(cmd==='replay'&&game.isTitle&&!ui.open){game.opening.play();return}
  if(cmd==='journal'&&game.isTitle&&!ui.open){G.journal.open(game,ui.root);return}
  if(cmd==='journal-map'&&game.isTitle&&!ui.open&&Number.isInteger(selection)&&game.sites[selection]){
   mapFromPause=false;mapFromJournal=selection
   pause(true,'chart',{area:selection});return
  }
  if(cmd==='sound'){sound.toggle();ui.sound(sound.enabled);sound.click();return}
  sound.init()
  if(cmd==='fullscreen'){
   const el=document.documentElement
   if(document.fullscreenElement||document.webkitFullscreenElement)(document.exitFullscreen||document.webkitExitFullscreen)?.call(document)?.catch?.(()=>{})
   else{
    const help=()=>{
     if(navigator.standalone||matchMedia('(display-mode: standalone)').matches)alert('Nightfall is already running as a web app.')
     else if(/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
      alert('For a larger view, open Nightfall in Safari. Tap Share → Add to Home Screen, enable Open as Web App if shown, then tap Add. Launch from the new icon. Your web app may have a separate save.')
     else alert('Full screen is unavailable in this browser.')
    }
    const request=el.requestFullscreen||el.webkitRequestFullscreen
    if(!request||(document.fullscreenEnabled??document.webkitFullscreenEnabled)===false)help()
    else try{request.call(el)?.catch?.(help)}catch{help()}
   }
   return
  }
  if(ui.open==='city'||ui.open==='city-victory'){
   if(cmd==='back'){
    if(ui.open==='city-victory')city.acknowledge()
    if(cityReturn)pause(true,cityReturn)
    else pause(false)
    cityReturn=''
   }
   return
  }
  if(cmd==='city'&&!ui.open&&game.isTitle){
   cityReturn='';pause(true,city.cleared?'city-victory':'city')
   return
  }
  if(!game.isTitle&&!game.paused){
   if(cmd==='complete')return swarm.hunt?.finish()
   if(game.practice&&cmd==='near-story'){patrol.selectStory();sound.click();return}
   if(game.practice&&cmd==='accept-story'){
    if(!patrol.leg&&patrol.storyRoute(patrol.story?.chapter))sound.click()
    return
   }
   if(game.practice&&cmd.startsWith('accept-')){
    const i=Number(cmd.slice(7))
    if(!patrol.leg&&patrol.nearby.includes(i)&&patrol.plot([game.sites[i]],i))sound.click()
    return
   }
   if(game.practice&&cmd.startsWith('near-')){
    patrol.choose(Number(cmd.slice(5)));sound.click();return
   }
   if(cmd==='view'||cmd==='sight'){
    sound.click()
    if(cmd==='sight'||airView.open)return view(false)
    if(game.route&&!game.route.scenic)return exterior(game.route)
    return view(true)
   }
   if(airView.active){
    if(cmd==='center')return airView.center()
    if(!['pause','help','hangar','chart','respond','zoom-in','zoom-out'].includes(cmd))return
   }
  }
  if(cmd==='sensor')sound.select(game.weapon)
  else if(!cmd.startsWith('weapon'))sound.click()
  if(ui.open==='reward'){
   if(cmd==='back'||cmd==='reward-close'){
    if(!campaign.run&&!campaign.briefing&&!game.isTitle)ui.show('won')
    else if(returnScreen==='manifest'||!game.isTitle)ui.show('manifest')
    else pause(false)
    returnScreen=''
   }
   return
  }
  if((game.isTitle||campaign.briefing)&&cmd.startsWith('reward-')&&(!ui.open||ui.open==='manifest')){
   const d=campaign.book.find(cmd.slice(7))
   if(!d||!G.awards.preview(game,d))return
   returnScreen=ui.open
   pause(true,'reward',d);return
  }
  if(ui.open==='chart'){
   if(cmd==='back'||cmd==='chart'){
    if(mapFromPause)pause(true,'pause')
    else{
     pause(false)
     if(mapFromJournal!=null&&game.isTitle)G.journal.open(game,ui.root,null,mapFromJournal)
    }
    mapFromJournal=null
   }else if(cmd==='chart-resume'&&!game.isTitle&&game.practice&&patrol.leg){
    pause(false)
   }else if(cmd==='chart-stop'&&!game.isTitle&&game.practice){
    patrol.cancel();pause(false)
   }else if(cmd==='chart-apply'&&selection&&canPlot()){
    const {index,order,mark,call,chapter}=selection
    if(chapter){
     if(!patrol.episode(chapter))return
     if(game.isTitle){mapFromJournal=null;briefStory(chapter)}
     else if(patrol.storyRoute(chapter))pause(false)
     return
    }
    if(game.isTitle){
     const s=posts.site(index)
     if(!s||!order||!(order.offense?G.hunts.select(game,index,s,order):G.orders.choices(s).includes(order.mode)))return
     mapFromJournal=null
     game.siteIndex=index
     game.site={...game.site,...s,order,people:s.goals.reduce((n,g)=>n+g[4],0)}
     ui.updateSector()
     pause(false)
     if(call!=null){
      patrol.begin(false)
      patrol.takeOff()
      launch(false)
     }else launch(true,false,false,mark)
    }else if(patrol.plot([mark],call,order))pause(false)
   }
   return
  }
  if(cmd==='chart'&&canPlot()&&(!ui.open||ui.open==='pause')){
   mapFromPause=ui.open==='pause';pause(true,'chart');return
  }
  if(ui.open==='hangar'){
   if(cmd==='back'||cmd==='bay-close'||cmd==='hangar'){
    if(ui.workshop.hideDetails())return
    ui.workshop.refresh()
    if(!game.isTitle&&(!returnScreen||returnScreen==='pause'))hangar.resume()
    if(returnScreen==='manifest'){pause(true,'manifest')}
    else if(returnScreen)pause(true,returnScreen)
    else pause(false)
   }else if((cmd==='bay-easy'||cmd==='bay-patrol')&&game.isTitle){
    campaign.briefing=null
    pause(false)
    if(cmd==='bay-easy'){
     const easy=sites.map((s,i)=>s.goals.length===1?i:-1).filter(i=>i>=0&&i!==game.siteIndex)
     const shelters=easy.filter(i=>!G.hunts.sites[i]&&!posts.site(i).post?.empty)
     const choices=shelters.length?shelters:easy
     setSite(choices[Math.floor(Math.random()*choices.length)]??game.siteIndex)
     game.site.order=G.orders.dispatch(game.site,'hold')
     ui.updateSector();mapFromPause=false;pause(true,'chart','easy')
    }else launch(true)
   }else if(cmd.startsWith('bay-'))ui.workshop.action(cmd.slice(4))
   return
  }
  if((cmd==='hangar'||cmd==='ops-gear')&&(['','manifest','pause','lost','won'].includes(ui.open))&&!campaign.coda){
   if(cmd==='ops-gear')ui.workshop.station(4)
   returnScreen=ui.open||''
   pause(true,'hangar');return
  }
  if(cmd==='roster'&&game.isTitle&&campaign.book.completed()){
   ui.board.enter(true)
   pause(true,'manifest');return
  }
  if(patrol.active&&game.paused&&(
   cmd==='next-mission'&&ui.open==='won'||
   cmd==='resume-story'&&(ui.open==='won'||ui.open==='lost')&&!campaign.book.stale)){
   // Keep the side suggestion separate. The first story visit still
   // gets the opening message and briefing before accepting Flight 01.
   const next=cmd==='resume-story'?patrol.story:patrol.following()
   if(next){patrol.snapshot();patrol.leave();launch(true,false,true,null,next)}
   return
  }
  if(cmd==='leave-task'&&ui.open==='pause'&&game.paused&&!game.isTitle&&!game.practice&&!game.route){
   ui.show('leave-task');return
  }
  if(cmd==='leave-confirm'&&ui.open==='leave-task'&&game.paused&&!game.isTitle&&!game.practice&&!game.route){
   // The recorder marks this attempt as left. Never commit the mission,
   // issue a reward or advance the story.
   if(campaign.run){returnToWorld();return}
   patrol.snapshot();patrol.leave()
   launch(true,false,true,{x:base.x,y:base.y})
   return
  }
  if(cmd==='ops-world'&&game.paused&&campaign.home?.world){
   returnToWorld();return
  }
  if(cmd==='ops-next'&&ui.open==='manifest'&&campaign.report?.won&&campaign.book.next){
   returnToWorld({chapter:campaign.book.next});return
  }
  if(cmd==='ops-room'&&campaign.run){
   transfer({run(){leaveFlight();ui.board.enter(true);pause(true,'manifest')}});return
  }
  if(ui.open==='manifest'){
   if(cmd==='ops-chart'&&game.isTitle&&!campaign.briefing){
    mapFromPause=false;pause(true,'chart');return
   }
   if(cmd==='ops-launch'&&campaign.briefing){
    startStory(campaign.briefing)
    return
   }
   if(cmd==='ops-home'&&campaign.briefing){
    campaign.briefing=null
    if(!game.isTitle){patrol.cancel();pause(false)}
    else pause(true,'chart')
    return
   }
   if((cmd==='ops-retry'||cmd==='ops-cover')&&campaign.retry(cmd==='ops-cover')){launch(false,true);return}
   if(cmd==='ops-home'){if(game.isTitle)pause(false);else transfer({run:leaveFlight});return}
   if(cmd==='back'||cmd.startsWith('ops-'))ui.board.action(cmd)
   return
  }
  if(cmd==='settings'&&(game.isTitle||ui.open==='pause')){pause(true,'settings');return}
  if(cmd==='reset-map'&&(ui.open==='settings'||ui.open==='pause')){
   draft=ui.open==='settings'?ui.settings():null
   ui.show('reset-map');return
  }
  if(cmd==='reset-confirm'&&ui.open==='reset-map'){draft=null;resetMap();return}
  if(cmd==='apply'&&ui.open==='settings'){
   const {persisted,reload}=env.display.apply(ui.settings())
   if(persisted&&reload&&game.isTitle){world.records.flush();env.display.restart(game.site,game.siteIndex);return}
   if(game.isTitle)pause(false);else pause(true,'pause')
   ui.notify(!persisted?'Settings apply for this session only':reload?'Graphics saved. Reload to apply all changes.':'Settings saved')
   return
  }
  if(cmd==='back'){
   if(ui.open==='reset-map'){ui.show(draft?'settings':'pause',draft);draft=null}
   else if(ui.open==='help'&&!guideFromPause)pause(false)
   else if(!game.isTitle&&ui.open!=='pause')pause(true,'pause')
   else pause(false)
  }else if(game.isTitle&&cmd.startsWith('order-')){
   game.site.order=G.orders.dispatch(game.site,cmd.slice(6));ui.updateSector()
  }else if(cmd==='help'){
   guideFromPause=ui.open==='pause'
   pause(true,'help')
  }else if(cmd==='credits')pause(true,cmd)
  else if(cmd==='resume')pause(false)
  else if(cmd==='pause')pause(true)
  else if(cmd==='deploy'||cmd==='practice'){
   game.remindStory=game.isTitle&&cmd==='practice'
   launch(cmd==='practice')
  }
  else if(cmd.startsWith('tier-'))selectTier(Number(cmd.slice(5)))
  else if(cmd==='random')setSite(game.siteIndex+1+Math.floor(Math.random()*(sites.length-1)))
  else if(cmd.startsWith('site-'))setSite(Number(cmd.slice(5)))
  else if(cmd==='previous'||cmd==='next')setSite(game.siteIndex+(cmd==='next'?1:-1))
  else if(cmd==='quit')transfer({run:leaveFlight})
  else if(cmd==='retry')launch(game.practice,true)
  else if(cmd==='respond')patrol.respond()
  else if((cmd==='return-patrol'||cmd==='advance')&&patrol.active&&game.paused){
   patrol.snapshot();patrol.leave();launch(true,false,true)
  }
  else if(cmd==='advance'){
   const pool=sites.flatMap((s,i)=>s.goals.length===game.tour.tier&&i!==game.siteIndex?[i]:[])
   setSite(pool[Math.floor(Math.random()*pool.length)]??game.siteIndex,true);launch(false)
  }
  // Only the howitzer switches loads. Reselecting either light gun is inert.
  else if((cmd==='payload'||cmd==='weapon2')&&game.weapon===2&&hangar.canCycle(2)&&!game.isTitle&&!game.paused)hangar.cycle()
  else if(cmd==='pulse')hangar.pulse()
  else if(cmd==='center'){pivot.goal=0;offset.set(0,0,0);game.desiredZoom=1}
  else if((cmd==='climb'||cmd==='descend')&&!game.paused&&!game.isTitle){
   handling.level(cmd==='climb'?1:-1)
  }else if(cmd==='sensor'){
   const views=[0]
   if(hangar.thermal)views.push(1,2)
   if(hangar.nv)views.push(3)
   if(views.length===1)return notice('Night vision   /   Complete Flight 02 or visit Hangar',2.4)
   game.sensor=views[(views.indexOf(game.sensor)+1)%views.length]
   swarm.radio.optics();notice(optics[game.sensor],1.28)
  }
  else if(cmd==='reload'&&!game.isTitle&&!game.paused){
   if(handling.reload()){handling.stop();game.queued=0}
  }
  else if(cmd.startsWith('weapon'))setWeapon(Number(cmd.at(-1)))
  else if(cmd==='zoom-in')zoomBy(1.38)
  else if(cmd==='zoom-out')zoomBy(1/1.38)
 }
 function cameraRay(x=aim.x,y=aim.y){
  ndc.set(x/innerWidth*2-1,1-2*y/innerHeight)
  rays.setFromCamera(ndc,camera)
  return rays.ray
 }
 function pointOfAim(x,y){
  const ray=cameraRay(x,y)
  let surface=roadside.intercept(ray,cranes.intercept(ray,harbour.intercept(ray,world.cast(ray))))
  if(campaign.run?.scene)surface=campaign.run.scene.intercept(ray,surface)
  if(swarm.hunt)surface=swarm.hunt.intercept(ray,surface)
  const hit=surface&&vehicles.intercept(ray,surface)
  if(!hit)return null
  // A bullet can intercept a leaper. Shells always land on the city surface.
  if(game.weapon===0&&!game.practice){
   const out=new V()
   let nearest=hit.p.distanceToSquared(ray.origin),air
   for(const m of swarm.mobs)if(!m.inside&&m.lift>1){
    ray.closestPointToPoint(m.p,out)
    if(out.distanceToSquared(m.p)<2.6&&out.distanceToSquared(ray.origin)<nearest){
     nearest=out.distanceToSquared(ray.origin);air={p:out.clone(),air:true}
    }
   }
   if(air)return air
  }
  return hit
 }
 function fire(lag=0,first=false){
  const i=game.weapon,w=game.guns[i],b=game.barrels[i]
  if(swarm.ending)return false
  const spread=i===0?(.19+.52*b.heat)*innerHeight/(2*Math.tan(camera.fov*pi/360)*camera.position.distanceTo(target)):0
  const hit=pointOfAim(aim.x+spread*(Math.random()+Math.random()-1),aim.y+spread*(Math.random()+Math.random()-1))
  const reason=aim.limited?'ARC LIMIT':handling.inhibit(hit?.p,focus)
  if(reason){
   aim.blocked=reason;aim.deniedUntil=game.t+.24;game.queued=0
   if(reason!=='ARC LIMIT'){
    aim.edgeBlock=reason;aim.edgeTime=game.t+.09;aim.edgeX=aim.x;aim.edgeY=aim.y
   }
   return false
  }
  const dist=handling.distance(hit.p),delay=handling.delay(i,dist)
  const start=new V(-16,-3,-30)
  // In the magnified sight the barrel is just out of frame. Keep the
  // apparent parallax useful across the full zoom range.
  if(i)start.set(-27*Math.tan(camera.fov*pi/360),-1.6,-30)
  const from=camera.position.clone().add(start.applyQuaternion(camera.quaternion))
  swarm.radio.guide?.track(hit,i)
  hit.trace=game.recorder.fire(i)
  const origin=swarm.encounters?.active?camera.position.clone():null
  rounds.push({hit,i,origin,profile:w,start:game.t-lag,delay,range:dist,serial:game.stats.byGun[i]})
  if(game.route)game.route.hold=Math.max(game.route.hold,game.t+delay+.32)
  if(i===0&&(first||game.stats.byGun[0]%3===0))fx.trail(from,hit.p,delay-lag,.132)
  else if(i)fx.shell(from,hit.p,delay-lag,i)
  game.stats.byGun[i]++
  if(i)sound.fire(i)
  if(i||first||game.stats.byGun[0]%3===1)ship.fire(i)
  // Recoil is a firing cue. Events downrange never displace the lens.
  game.shake=i?Math.max(w.shake,game.shake):w.shake*(.48+Math.random()*.8)
  game.stats.shots++;game.queued=0
  return true
 }
 function impact({hit,i,origin,serial=0,profile:w=game.guns[i]}){
  if(origin&&swarm.encounters?.active)hit=swarm.encounters.crossing(hit,origin)
  const {p,water,air}=hit
  if(hit.tank&&world.tanks.hit(hit,i,game))return
  const groundHit=!air
  // A large round can punch through a vehicle into the surface directly
  // beneath it. Never transfer that hit into a building behind the car.
  let surface=hit
  if((hit.vehicle||hit.unit?.vehicle||hit.layer==='furniture')&&i){
   const z=world.floor(p.x,p.y)
   if(Math.abs(p.z-z)<3.15&&!world.wet(p.x,p.y))surface={p:new V(p.x,p.y,z),n:new V(0,0,1),id:null,layer:'terrain'}
   else if(hit.under?.id&&hit.under.p.distanceTo(p)<3.5)surface=hit.under
  }
  const effect=groundHit&&!surface.loose?world.damage(surface,i,w.damage,w.round,w.radius):null
  if(effect?.fragments)for(const f of effect.fragments)fx.scatter(game,f.origin,f.fabric,i,f.fall)
  const bridge=groundHit&&spans.impact(hit,i,w)
  if(bridge&&swarm.hunt?.mode==='cut'&&swarm.hunt.targets.some(t=>t.b===bridge||t.b?.id===hit.bridge))G.merit.contact(hit.trace)
  const cracked=water&&ice.impact(p,i,w)
  // Sample before casualties can remove the last friendly at the post.
  const closeReport=sound.enabled&&swarm.exposure(hit,i)>=2
  swarm.impact(hit,i,w)
  campaign.run?.scene?.hit(hit,i,w)
  if(groundHit){
   harbour.blast(hit,i,w);cranes.blast(hit,i,w);roadside.blast(hit,i,w)
   const trunk=timber?.blast(hit,i,w)
   // These are airborne returns. The danger-close handset stays immediate.
   if(sound.enabled&&!closeReport&&water&&!i&&(!ice.active||ice.open(p.x,p.y)))
    handling.ground(p,'detail','water',pan(p))
   if(sound.enabled&&!closeReport&&!water){
    const direct=effect?.fragments?.find(f=>f.direct)
    const metal=hit.vehicle||hit.unit||hit.loose||hit.layer==='fixture'||hit.layer==='furniture'
    const detail=key=>handling.ground(p,'detail',key,pan(p))
    if(!i)detail(metal?'steel':hit.bridge?spans.material(hit.bridge):hit.id?
     (direct?.fabric==='wood'?'wood':direct?.fabric==='sheet'?'steel':'wall'):
     trunk?'wood':world.roadAt(p.x,p.y)?'road':'soil')
    if(direct&&direct.fabric!=='sheet'&&(direct.fall||Math.abs(hit.n?.z)<.45)&&
       Math.random()<(direct.fall?.45:i?.18:.04))detail('glass')
    if(bridge?.broken)handling.ground(p,'detail',bridge.wood?'snap':'stone',pan(p),true)
    else if(effect?.destroyed||effect?.section===2)detail(effect.fragments.some(f=>f.fall&&f.fabric==='wood')?'snap':'stone')
   }
   if(!water)vehicles.blast(p,i,hit.vehicle,w)
  }
  {
   const radius=w.size
   if(i===2)fx.overload(p,w.round==='ember'?.39:water&&!cracked?.48:1)
   if(water&&ice.active&&!cracked&&!ice.open(p.x,p.y))fx.emit(4,p,0,0,3.8,1.63,.43,11,.88)
   else fx.burst(p,radius,water,0,hit.id,w.round,w.radius)
   if((!water||cracked)&&groundHit&&i>0){
    const type=w.round==='wave'?26:w.round==='ember'?27:23
    fx.pressure(p,w.waveRadius??w.radius,w.waveTime,i===2,water?null:world.floor,type,0,w.radius)
   }
   if(groundHit&&w.fireTime&&!water)fx.incendiary(p,w.radius,w.fireTime,world.floor,world.wet,effect?.surface,i===2)
   if(effect)for(const burn of effect.burns){
    const c=new V().fromArray(burn.p)
    fx.ignite(c,burn.r,burn.life,burn.id,true,burn.roof&&effect.surface,i===2)
    if(burn.fall)fx.settle(burn.id,burn.base)
   }
   if(effect?.section===2)fx.collapse(p)
   if(effect?.section===2||effect?.destroyed)
    handling.ground(p,'fracture','building_collapse',pan(p),false,effect.collapseSize)
   if(effect?.destroyed){
    game.stats.structures+=effect.destroyed
    journal.learn('city-ruins')
   }
   if(cracked)handling.ground(p,'fracture',i===2?'ice_break_120':'ice_break_40',pan(p))
   else if(bridge?.wood){
    if(!bridge.broken)handling.ground(p,'fracture','bridge_wood',pan(p))
   }
   else if(bridge||hit.layer==='fixture'||hit.loose&&i)handling.ground(p,'fracture','debris_metal',pan(p))
   else if(hit.id||effect?.burns.length){
    if(!effect?.destroyed&&effect?.section!==2&&effect?.burns.length)handling.ground(p,'fracture','building_partial',pan(p),false,effect.partialSize)
    if(i||serial%8===0)handling.ground(p,'fracture','debris_masonry',pan(p))
   }
   if(closeReport)sound.radioHit(i,water&&!cracked,pan(p))
   // +2 dB on the returning 25/40 mm reports only.
   else handling.ground(p,'hit',i,water&&!cracked,pan(p),i<2?.73*10**(2/20):undefined)
   if(game.practice){
    game.feedback=hit.unit?(hit.unit.wreck?'Wreck hit':hit.unit.red?'Hostile hit':'Friendly hit'):hit.vehicle?'Vehicle hit':hit.layer==='furniture'?'Direct hit':hit.loose?(hit.layer==='boat'?'Vessel hit':hit.layer==='crane'?'Crane hit':'Container hit'):bridge?(bridge.broken?'Span down':'Span hit'):cracked?'Ice breached':water?(ice.active&&!ice.open(p.x,p.y)?'Ice':'Splash'):hit.id?(effect?.section===2?'Section down':(effect?.section?'Section   ':'Structure   ')+Math.round(100*(effect?.loss||0))+'% damage'):hit.layer==='fixture'?'Contact':'Ground impact'
    game.feedbackEnd=game.t+1.12
   }
  }
 }

 // Input changes the requested zoom only. Several scroll events may
 // arrive between frames, or reverse before the lens has moved at all.
 function zoomBy(factor,x=aim.x,y=aim.y){
  if(!(factor>0&&Number.isFinite(factor)))return
  if(airView.active)return airView.zoom(factor)
  if(game.route)game.route.manual=game.route.elapsed+.5
  const to=G.lens.limit(game.desiredZoom*factor)
  if(to===game.desiredZoom)return
  game.desiredZoom=pivot.goal=to
  pivot.x=clamp(x/innerWidth*2-1,-1,1)
  pivot.y=clamp(1-y/innerHeight*2,-1,1)
 }
 function advanceZoom(dt,rise){
  const before=game.zoom,to=game.desiredZoom
  if(to===before){pivot.goal=0;return}
  game.zoom=before+(to-before)*damping(11,dt)
  if(Math.abs(to-game.zoom)<.00001)game.zoom=to
  // Scripted transfers and recentring own their own camera movement.
  if(pivot.goal!==to||airView.active){pivot.goal=0;return}
  if(game.zoom===to)pivot.goal=0
  const eye=zoomEye.copy(handling.orbit())
  eye.z=lensHeight()
  const t=G.lens.halfSpan(game.altitude.scale,before,camera.aspect)/lensRange(eye.z)
  G.lens.shift(eye,focus,t*camera.aspect*pivot.x,t*pivot.y,before/game.zoom,zoomShift,rise)
  // Apply the same permitted shift to both ends of the pan spring.
  // Damping the correction a second time makes the target slide away.
  const x=offset.x,y=offset.y
  offset.add(zoomShift)
  limitPan()
  focus.x+=offset.x-x
  focus.y+=offset.y-y
 }
 function lensHeight(){return base.z+686+(game.altitude.now-4000)*.032}
 function lensRange(z){return Math.hypot(560,z-base.z-7)}
 function limitPan(){
  handling.constrain(offset)
  // Keep the aim point on terrain. All stations, even Tuki-Areena
  // and Pursikasino, need room on both sides of their neutral sight.
  const b=G.patrolRoute.bounds
  offset.x=clamp(base.x+offset.x,b.west,b.east)-base.x
  offset.y=clamp(base.y+offset.y,b.south,b.north)-base.y
 }
 function move(dx,dy){
  if(dx||dy)game.panUsed=true
  if(game.route&&(dx||dy))game.route.manual=game.route.elapsed+.5
  // Key directions are screen relative even with the port sight slewed.
  const a=game.angle-game.slew
  offset.x+=-Math.sin(a)*dx-Math.cos(a)*dy
  offset.y+=Math.cos(a)*dx-Math.sin(a)*dy
  limitPan()
 }
 function tickFlight(dt){
  game.flightTime+=dt
  clock.tick(dt);watch.tick(dt)
  const progress=game.route?Math.sin(pi*game.route.ratio)**2:0
  // Crossfade orbit speed with ground-track speed instead of stopping
  // or starting the 560 m orbit in a single frame.
  if(!game.route)game.angle+=dt*G.flight.turnSpeed*(1-(game.practice?patrol.leg?.cruise||0:0))
  if(game.route&&!swarm.ending&&flight.track(dt,offset))arrive()
  air.tick(dt);signals.tick(dt)
  sound.power(.62*progress+.38*game.altitude.rate/137)
  const speed=(held.has('shift')?580.5:222)*1.15*dt/game.zoom
  const finalApproach=game.practice&&patrol.leg?.mission&&patrol.leg.path.duration-patrol.leg.elapsed<1.6
  if(finalApproach&&airView.open&&!patrol.leg.returning){
   patrol.leg.returning=true;view(false,true)
  }
  if(!finalApproach&&!airView.active){
   let x=held.has('d')-held.has('a'),y=held.has('w')-held.has('s')
   if(!x&&!y&&aim.edgeMouse&&!panning&&!touches.size&&!game.overFlightControls?.(aim.x,aim.y)){
    const rate=edgeRate()
    x=rate.x;y=rate.y
   }
   move(x*speed,y*speed)
  }
  if(game.practice&&patrol.fly(dt,offset)){
   // Leave the pressure fronts and any previous shots in this sector
   // until their damage is resolved. No late hit on the new shelter.
   release()
   takeStation(patrol.leg)
   if(game.paused||transition)return
  }
  if(held.has('+')||held.has('-'))zoomBy(Math.exp(dt*(held.has('+')?1.18:-1.18)))
  const f=damping(9.2,dt)
  const point=displacement.copy(offset)
  point.x+=game.route?.stabilizeX||0;point.y+=game.route?.stabilizeY||0
  handling.constrain(point)
  focus.x+=f*(base.x+point.x-focus.x)
  focus.y+=f*(base.y+point.y-focus.y)
  const rise=f*(ground(focus.x,focus.y)+7-focus.z)
  advanceZoom(dt,rise)
  focus.z+=rise
  const shot=game.route?.scenic
  if(shot&&airView.open&&shot.total-shot.time<airView.duration+.08)view(false,true)
  airView.tick(dt,held)
  if(shot&&!airView.active)endExterior()
  game.shake*=Math.exp(-dt*11.3)
  game.hitConfirm=Math.max(0,game.hitConfirm-dt)
  game.hitFlash=Math.max(0,game.hitFlash-dt*1.6)
  while(texts.length&&game.t-texts[0].start>1.3)texts.shift()
  handling.tick(dt)
  world.tanks.step(dt,game)
  fx.tick(dt);timber?.step(dt);sound.burning(fx.burning||!!timber?.burning);world.step(dt,fx,game.route?.paths||swarm.nav);vehicles.step(dt);harbour.step(dt);cranes.step(dt);roadside.step(dt);spans.step(dt)
  for(let i=rounds.length-1;i>=0;i--)if(game.t-rounds[i].start>=rounds[i].delay)impact(rounds.splice(i,1)[0])
  ice.tick(dt,swarm.mobs)
 }
 const displacement=new V()
 function position(){
  const scale=game.altitude.scale
  // The lens sits over the aircraft's ground position. The compressed
  // vertical scale gives an oblique view of the street. Only magnification
  // and pointing change when the operator drags, zooms or slews the sight.
  camera.position.copy(handling.orbit())
  camera.position.z=lensHeight()
  target.copy(focus)
  const yaw=game.angle-Math.atan2(camera.position.y-focus.y,camera.position.x-focus.x)
  game.slew=Math.atan2(Math.sin(yaw),Math.cos(yaw))
  const span=G.lens.halfSpan(scale,game.zoom,camera.aspect)
  const range=lensRange(camera.position.z)
  camera.fov=2*Math.atan(span/range)*180/pi
  // Keep the streamed detail centred on the patch in the magnified lens.
  game.detailEye.copy(target).lerp(camera.position,Math.min(.37,span/range*1.72))
  if(airView.active){
   airView.pose(camera,target)
   if(airView.open)sound.distance(airView.lens.position.length())
  }
  if(!game.chase)camera.updateProjectionMatrix()
 }
 function update(dt,now){
  if(transition?.task?.overhead){
   // Already on target. Hold the final view (or briefing) until paths
   // are ready, without a second launch fade or a frame of menu camera.
   const task=transition.task
   if(recordReady&&!task.pending){
    transition=null;pause(false);task.run(task.paths)
   }
  }else if(transition){
   transition.t+=dt
   if(transition.task&&transition.t>.365){
    if(!recordReady||transition.task.pending)transition.t=.365
    else{pause(false);transition.task.run(transition.task.paths);transition.task=null}
   }
   game.fade=transition.task?smoothstep(transition.t,0,.365):1-smoothstep(transition.t,.5,1.04)
   if(transition.t>=1.04){transition=null;game.fade=0}
  }
  // Deliver the final all-clear at a safe break. Do not lose the
  // debrief, interrupt an active objective, or strand a player after a reload.
  if(city.pending&&!opening.active&&!transition&&ui.open!=='city-victory'){
   const report=ui.open==='won'||ui.open==='lost'
   if(report||(!ui.open&&(game.isTitle||game.practice)&&!game.route)){
    clearDelay+=dt
    if(report||clearDelay>=(game.isTitle?.74:2.4)){
     cityReturn=ui.open;pause(true,'city-victory')
    }
   }
  }
  if(opening.active)opening.tick()
  game.dt=game.paused?0:dt
  game.t+=game.dt
  if(campaign.coda)campaign.coda.move(dt)
  else if(game.isTitle){
   if(opening.active&&!opening.approach)game.titleTime=0
   else game.titleTime+=game.paused&&ui.open==='manifest'?dt*.31:game.dt
   flyTitle(game)
  }
  else{
   if(!game.paused&&!transition)tickFlight(dt)
   position()
  }
  // The world seen through the sight starts hundreds of metres away.
  sound.score(game,dt)
  // Reserve precision for road paint, bridge decks and roofs. The external
  // aircraft owns its own projection and is unaffected by this lens.
  game.near=Math.max(2,Math.min(230,(camera.position.z-80)*.44))
 }
 function orient(){
  camera.lookAt(target)
  if(!game.isTitle&&!airView.active){
   camera.rotateX(game.shake*.82)
   camera.rotateZ(game.shake*.39*Math.sin(32*game.t))
  }
  camera.updateMatrixWorld()
  if(!game.isTitle&&!game.paused&&!transition){
   // Spawn tests need the same projection as this exact render, including a fast zoom or pan.
   swarm.tick(game.dt);journal.scan();hangar.flush();city.tick(game.dt)
   if(airView.active)return
   const ray=cameraRay()
   // The camera is directly over the aircraft. Planar azimuth is
   // identical at the roof and the street. Only near the range limit
   // can height change the answer, so sample there instead of raycasting
   // every triangle under the pointer every frame.
   ray.at((focus.z-7-ray.origin.z)/Math.min(-.12,ray.direction.z),sight)
   aim.range=handling.distance(sight)
   let blocked=handling.inhibit(sight,focus)
   const d=sight.distanceToSquared(focus)
   if(blocked!=='ARC LIMIT'&&d>780**2&&d<1250**2){
    if(!(game.t<aim.edgeTime)||Math.abs(aim.edgeX-aim.x)+Math.abs(aim.edgeY-aim.y)>3){
     aim.edgeBlock=handling.inhibit(pointOfAim(aim.x,aim.y)?.p,focus)
     aim.edgeTime=game.t+.066;aim.edgeX=aim.x;aim.edgeY=aim.y
    }
    blocked=aim.edgeBlock
   }else aim.edgeTime=0
   aim.limited=blocked==='ARC LIMIT'
   aim.blocked=blocked
   if(game.chase||game.practice&&!swarm.encounters?.current)aim.risk=0
   else if(!(game.t<aim.sampleUntil)||aim.lastWeapon!==game.weapon||
     Math.abs(aim.lastX-aim.x)+Math.abs(aim.lastY-aim.y)>9){
    const near=swarm.clearance(sight)<96
    aim.risk=near?swarm.exposure(pointOfAim(aim.x,aim.y),game.weapon):0
    aim.lastWeapon=game.weapon;aim.lastX=aim.x;aim.lastY=aim.y;aim.sampleUntil=game.t+.075
   }
   const tap=game.queued>game.t
   game.queued=0
   handling.trigger(game.dt,(game.trigger||keyFire||radarPointer!==null)&&!swarm.ending,fire,tap&&!swarm.ending)
  }
 }
 function render(now,quality){
  draw(game,quality)
  redraw=false
  if(!game.isTitle)hud.frame()
  ui.tick()
  if(++drawn===3){
   const loader=document.getElementById('gs-loader')
   // First visit hands the same opaque loading screen to the opening.
   // Only a returning player should see the menu through a fading loader.
   if(loader&&opening.active)opening.present(loader)
   else if(loader){loader.style.opacity='0';setTimeout(()=>loader.remove(),600)}
  }
 }
 const sight=new V()
 const touches=new Map(),controlPointers=new Set()
 let pinching=false
 const radarFire=ui.flight.querySelector('#nf-radarFire')
 let panning=null,beforeTouch=null,stationTap=null,radarPointer=null
 function stopRadar(){
  radarPointer=null
  radarFire.setAttribute('aria-pressed','false')
 }
 function pickStation(e){
  const tap=stationTap
  stationTap=null
  if(!tap||tap.id!==e.pointerId||e.type!=='pointerup'||!live()||!game.practice||
     !airView.open||airView.progress<1||patrol.leg?.mission||e.timeStamp-tap.time>550||
     Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>tap.slop)return
  const ray=cameraRay(tap.x,tap.y)
  if(ray.direction.z>=0||ship.covers(ndc))return
  const mark=G.patrolRoute.destination(ray,world.cast(ray))
  if(!mark)return
  if(mark.clipped)mark.z=ground(mark.x,mark.y)
  // Re-centre the gunner on the new station, even after a manual slew.
  if(patrol.plot([mark])){
   patrol.leg.picked=mark;offset.set(0,0,0)
   if(mark.clipped)notice('Orbit set at map edge   /   '+G.patrolRoute.range(patrol.leg.path.length),1.85)
   sound.click()
  }
 }
 const live=()=>!game.isTitle&&!game.paused&&!transition
 function fingerPair(){
  const [a,b]=touches.values()
  return {x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,distance:Math.hypot(a.x-b.x,a.y-b.y)}
 }
 function inFrame(e){
  return e.clientX>=0&&e.clientX<innerWidth&&e.clientY>=0&&e.clientY<innerHeight
 }
 // Sample outward pointer velocity in viewport heights per second.
 // The band gates each axis, never scales it by distance from the border.
 const edge={x:0,y:0,stamp:0},idleEdge={x:0,y:0}
 function edgeRate(){
  return aim.edgeMouse?edge:idleEdge
 }
 function sampleEdge(x,y,stamp){
  const dt=stamp-edge.stamp
  const dx=x-mouseX,dy=y-mouseY
  if(aim.edgeMouse&&dx===0&&dy===0)return
  edge.stamp=stamp
  const short=Math.min(innerWidth,innerHeight)
  const band=Math.min(short*.25,clamp(short*.20,72,360))
  const gain=aim.edgeMouse&&dt>0&&dt<=100?1000/(Math.max(1,dt)*short):0
  // At the physical border mouse events stop. Hold the approach speed
  // until the sights leave the band, including while firing.
  function axis(pos,size,delta,old){
   const side=pos<band?-1:pos>size-band?1:0
   if(!side)return 0
   if(gain&&Number.isFinite(delta)&&delta*side>0)return delta*gain
   return aim.edgeMouse&&old*side>0?old:side*.25
  }
  const vx=axis(x,innerWidth,dx,edge.x)
  const vy=-axis(y,innerHeight,dy,-edge.y)
  const scale=Math.max(1,Math.hypot(vx,vy)/1.6)
  const mix=gain&&edge.sampled?1-Math.exp(-dt/18):1
  edge.sampled=!!gain
  function filter(old,v){
   if(!v)return 0
   if(!aim.edgeMouse)return v/scale
   const target=v/scale
   return old*v>0?old+(target-old)*mix:target
  }
  edge.x=filter(edge.x,vx);edge.y=filter(edge.y,vy)
 }
 // The reticle and DOM hit testing share one CSS coordinate system.
 // Ignore stationary overlay replays and stale Safari wheel coordinates.
 // A small absolute step still counts when Safari rounds movement to zero.
 function trackMouse(e,overUI){
  const x=e.clientX,y=e.clientY
  const travel=Math.hypot(x-mouseX,y-mouseY)
  if(!overUI&&!e.movementX&&!e.movementY&&Math.hypot(x-aim.x,y-aim.y)>8&&!(travel>0&&travel<=8)){
   if(!Number.isFinite(travel)){mouseX=x;mouseY=y}
   return
  }
  if(!overUI)sampleEdge(x,y,e.timeStamp)
  setPointer(e)
  if(overUI)aim.edgeMouse=false
 }
 function setPointer(e){
  if(!inFrame(e))return false
  if(e.type==='pointerdown')sampleEdge(e.clientX,e.clientY,e.timeStamp)
  aim.edgeMouse=e.pointerType==='mouse'
  if(aim.edgeMouse){mouseX=e.clientX;mouseY=e.clientY}
  aim.x=e.clientX;aim.y=e.clientY
  return true
 }
 const instant=()=>{if(live())sound.init()}
 ui.root.addEventListener('contextmenu',e=>e.preventDefault())
 ui.flight.addEventListener('pointerleave',()=>{aim.edgeMouse=false})
 ui.flight.addEventListener('pointercancel',()=>{aim.edgeMouse=false})
 ui.flight.addEventListener('pointerdown',e=>{
  aim.edgeMouse=false
  if(!live()||!inFrame(e))return
  controlPointers.delete(e.pointerId)
  // Keep the firing thumb independent of the aim and pinch contacts.
  if(e.target===radarFire&&e.pointerType==='touch'&&!airView.active){
   e.preventDefault()
   if(radarPointer!==null)return
   instant()
   radarFire.setPointerCapture(e.pointerId)
   radarPointer=e.pointerId
   radarFire.setAttribute('aria-pressed','true')
   game.queued=game.t+.145
   return
  }
  if(e.target.closest('button,.nf-pin-info')){controlPointers.add(e.pointerId);return}
  instant();e.preventDefault()
  ui.flight.setPointerCapture(e.pointerId)
  if(airView.active){
   stationTap=game.practice&&airView.progress===1&&airView.open&&!patrol.leg?.mission&&!touches.size&&e.button===0?
    {id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp,slop:e.pointerType==='touch'?10:5}:null
   touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
   return
  }
  if(e.pointerType==='touch'){
   touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
   if(touches.size>1){
    // Restore the sight when the first contact becomes part of a pinch.
    if(beforeTouch){aim.x=beforeTouch.x;aim.y=beforeTouch.y}
    pinching=true;beforeTouch=null;return
   }
   beforeTouch={x:aim.x,y:aim.y}
   setPointer(e);return
  }
  if(e.button===2||e.button===1)panning={x:e.clientX,y:e.clientY,id:e.pointerId}
  else if(e.button===0){
   setPointer(e)
   game.trigger=true;game.queued=game.t+.145
  }
 })
 ui.flight.addEventListener('pointermove',e=>{
  const overUI=e.target.closest('button,.nf-pin-info')||game.overFlightControls?.(e.clientX,e.clientY)
  if(!inFrame(e)||overUI)aim.edgeMouse=false
  if(!live()||controlPointers.has(e.pointerId)||!inFrame(e))return
  if(airView.active){
   const prev=touches.get(e.pointerId)
   if(!prev)return
   if(stationTap){
    if(Math.hypot(e.clientX-stationTap.x,e.clientY-stationTap.y)<=stationTap.slop)return
    stationTap=null
   }
   const old=touches.size>=2?fingerPair():null
   touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
   if(old){
    const pair=fingerPair()
    if(old.distance>5&&pair.distance>5)airView.zoom(pair.distance/old.distance)
    airView.drag(pair.x-old.x,pair.y-old.y)
   }else airView.drag(e.clientX-prev.x,e.clientY-prev.y)
   return
  }
  const dx=2*camera.position.distanceTo(target)*Math.tan(camera.fov*pi/360)/innerHeight
  if(panning&&panning.id===e.pointerId){
   move((panning.x-e.clientX)*dx,(e.clientY-panning.y)*dx*1.27)
   panning.x=e.clientX;panning.y=e.clientY;return
  }
  if(e.pointerType==='touch'){
   if(!touches.has(e.pointerId))return
   const a=touches.size>=2?fingerPair():null
   touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
   if(a){
    const b=fingerPair()
    if(a.distance>5)zoomBy(b.distance/a.distance,b.x,b.y)
    move((a.x-b.x)*dx,(b.y-a.y)*dx*1.27);return
   }
   if(pinching)return
  }
  if(e.pointerType==='mouse')trackMouse(e,overUI)
  else if(!e.target.closest('button,.nf-pin-info'))setPointer(e)
 })
 const lift=e=>{
  controlPointers.delete(e.pointerId)
  if(stationTap)pickStation(e)
  if(panning?.id===e.pointerId)panning=null
  touches.delete(e.pointerId)
  if(!touches.size){pinching=false;beforeTouch=null}
  if(e.pointerType==='touch'||e.pointerId===radarPointer){
   if(e.pointerId===radarPointer){
    stopRadar()
    if(e.type!=='pointerup')game.queued=0
    if(!keyFire&&!game.trigger)handling.stop()
   }
   return
  }
  if(e.type==='pointercancel')game.queued=0
  if(e.button===0||e.type==='pointercancel'){
   game.trigger=false
   if(!keyFire)handling.stop()
  }
 }
 window.addEventListener('pointerup',lift)
 window.addEventListener('pointercancel',lift)
 ui.flight.addEventListener('lostpointercapture',e=>{
  // A system gesture or a slide between desktops may take capture
  // without a matching release. Never turn that event into a tap.
  if(e.pointerId===radarPointer||e.pointerType==='touch'){lift(e);return}
  if(touches.has(e.pointerId)||panning?.id===e.pointerId||e.pointerType==='mouse'&&game.trigger){
   game.trigger=false;game.queued=0
   if(!keyFire)handling.stop()
   lift(e)
  }
 })
 ui.flight.addEventListener('wheel',e=>{
  if(!live())return
  stationTap=null;e.preventDefault()
  // The wheel also fires over pass-through overlays. Only real aiming
  // events move the sight. Never use a wheel's stale HUD coordinates.
  zoomBy(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?.036:.0027),-.48,.48)))
 },{passive:false})
 const key=e=>e.code==='Equal'||e.code==='NumpadAdd'?'+':e.key.toLowerCase()
 window.addEventListener('keydown',e=>{
  if(opening.active)return opening.key(e)
  if(e.target.closest?.('#nf-log, #nf-journal'))return
  if(e.ctrlKey||e.metaKey||e.altKey||e.key==='Tab')return
  if(e.target.closest?.('select,input[type="range"]')&&e.key!=='Escape'&&!(ui.open==='chart'&&e.key.toLowerCase()==='m')){e.stopImmediatePropagation();return}
  e.stopImmediatePropagation()
  const k=key(e)
  if(e.repeat&&(k==='enter'||k===' ')&&ui.open){e.preventDefault();return}
  if((e.key==='Enter'||e.key===' '&&(ui.open||e.target.closest?.('#nf-callpins')))&&e.target.closest?.('button,a'))return
  e.preventDefault()
  if(transition)return
  if(k==='m'&&!e.repeat){
   const chart=!e.shiftKey&&canPlot()&&(!ui.open||ui.open==='chart'||ui.open==='pause')
   if(chart)return action('chart')
   if(e.shiftKey)return action('sound')
   return
  }
  if(ui.open==='chart'){
   if(k==='escape'&&!e.repeat)return action('back')
   return ui.chartKey(k,e.repeat)
  }
  if(ui.open){
   if((ui.open==='city'||ui.open==='city-victory')&&k==='enter'&&!e.repeat)return action('back')
   if(ui.open==='reward'&&k==='enter'&&!e.repeat)return action('reward-close')
   if(k==='g'&&!e.repeat)return action('hangar')
   if((k==='escape'||k==='h'&&ui.open==='help'&&!e.repeat||k==='p'&&ui.open==='pause')&&!['won','lost'].includes(ui.open))action('back')
   if(k==='enter'&&ui.open==='manifest'&&!e.repeat)ui.board.confirm()
   if(k==='enter'&&['won','lost'].includes(ui.open))action(ui.open==='won'?'advance':'retry')
   return
  }
  if(game.isTitle){
   if(!e.repeat)action(({g:'hangar',j:'journal',enter:'practice',f:'practice',h:'help'})[k])
   return
  }
  if(e.repeat)return
  if(k==='enter'&&swarm.hunt?.met)return action('complete')
  // N always answers the dispatch shown on the aircraft. A pin under
  // the cursor is just a preview until it is explicitly selected.
  if(k==='g')return action('hangar')
  if(airView.active&&!['a','s','d','w','+','-','escape','h','p','c','r','n'].includes(k))return
  held.add(k)
  if(k===' '){instant();keyFire=true;game.queued=game.t+.14;return}
  const cmd=({escape:'pause',p:'pause',h:'help',v:'sensor',c:'view',arrowup:'climb',arrowdown:'descend',r:'center',e:'reload',q:'payload',z:'pulse',n:'respond',
   '1':'weapon0','2':'weapon1','3':'weapon2'})[k]
  if(cmd)action(cmd)
 },true)
 window.addEventListener('keyup',e=>{
  e.stopImmediatePropagation();held.delete(key(e));if(e.code==='Space'){keyFire=false;if(!game.trigger)handling.stop()}
 },true)
 function suspend(){
  release()
  if(live())pause(true)
 }
 window.addEventListener('blur',suspend)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()})
 window.addEventListener('resize',()=>{
  if(!innerWidth||!innerHeight)return
  aim.x*=innerWidth/aimWidth;aim.y*=innerHeight/aimHeight
  aimWidth=innerWidth;aimHeight=innerHeight
  mouseX=mouseY=undefined;aim.edgeMouse=false
 })
 return game
}
})(window.Nightfall ||= {})
