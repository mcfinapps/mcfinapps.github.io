// Graphics limits are local to Nightfall. They never affect navigation,
// collision, sight magnification or radio timing.
;(function(G){
'use strict'
const storage='nightfall-quality-v1',pending='nightfall-briefing'
const options={
 resolution:['auto','720','1080','1440','2160'],
 textures:['auto','low','medium','high'],
 shadows:['auto','low','medium','high'],
 effects:['auto','low','medium','high'],
 fps:['60','30'],adaptive:['on','off']
}
const clean=p=>Object.fromEntries(Object.entries(options).map(([k,all])=>[k,all.includes(p?.[k])?p[k]:all[0]]))
const pixels={720:1280*720,1080:1920*1080,1440:2560*1440,2160:3840*2160}
const sizes={low:[900,520,704,768,.5],medium:[1575,910,1408,1536,.75],high:[2025,1170,2112,2304,1]}
const maps=['textures','shadows','effects']
G.display=function(renderer){
 const mobile=navigator.maxTouchPoints>0&&(matchMedia('(pointer:coarse)').matches||/iPhone|iPad|Android/.test(navigator.userAgent))
 const cores=navigator.hardwareConcurrency||6,limited=mobile||cores<=4||(navigator.deviceMemory||8)<=4
 const gl=renderer.getContext(),max=renderer.capabilities.maxTextureSize
 const middle=!limited&&(cores<8||max<8192||/Version\/.*Safari/.test(navigator.userAgent))
 const tier=limited?'low':middle?'medium':'high'
 let saved=clean()
 try{saved=clean(JSON.parse(localStorage.getItem(storage)))}catch{}
 const actual=p=>Object.fromEntries(maps.map(k=>[k,p[k]==='auto'?tier:p[k]]))
 const setup=actual(saved)
 const msaa=renderer.capabilities.isWebGL2&&setup.effects==='high'&&gl.getParameter(gl.MAX_SAMPLES)>=2?2:0
 const [w,h,mid,near,scale]=sizes[setup.textures]
 // A wide exterior at 4K has a very different cost to the narrow sight.
 // Keep two budgets so a trip over the harbour cannot soften the gunner's view.
 let scaleNow=1,frames=0,miss=0,span=0,good=0,warmup=1.5,current=-1
 const history=[1,null,null]
 function reset(){
  frames=miss=span=good=0;scaleNow=1;warmup=1.5;current=-1;history[0]=1;history[1]=history[2]=null
 }
 function pixelRatio(){
  const cap=pixels[saved.resolution]||(limited?960000:middle?3100000:pixels[2160])
  return Math.min(devicePixelRatio,Math.sqrt(cap/(innerWidth*innerHeight)),max/Math.max(innerWidth,innerHeight))
 }
 // A stall while fetching a tile isn't evidence that pixels cost too much.
 // Reduce in small steps and require multiple good windows before recovery.
 function adapt(dt,paused,exterior=false,rate=Number(saved.fps),title=false){
  if(saved.adaptive==='off')return 1
  const side=title?2:exterior?1:0,c=renderer.domElement,wide=side&&c.width*c.height>4500000
  if(current!==side){
   if(current>=0)history[current]=scaleNow
   current=side
   scaleNow=history[side]??(wide&&saved.resolution==='auto'&&saved.fps==='60'?.87:1)
   frames=miss=span=good=0
   warmup=wide?.41:.75
  }
  if(paused||document.hidden||dt<=0||dt>.28)return scaleNow
  if(warmup>0){warmup-=dt;return scaleNow}
  frames++;span+=dt
  const ideal=1/rate
  if(dt>ideal*1.23)miss++
  if(span>=1.15||wide&&span>=.64&&frames>=8&&miss>frames*.39){
   const ratio=miss/frames
   if(ratio>.13){
    scaleNow=Math.max(limited||wide?.60:.66,scaleNow-(wide&&ratio>.39?.13:ratio>.55?.10:.05));good=0
   }else if(ratio<.045){
    if(++good>=4){scaleNow=Math.min(1,scaleNow+.035);good=0}
   }else good=0
   scaleNow=Math.round(scaleNow*1000)/1000
   frames=miss=span=0
  }
  return scaleNow
 }
 const reload=p=>maps.some(k=>actual(clean(p))[k]!==setup[k])
 function apply(input){
  const next=clean(input)
  let persisted=false
  try{localStorage.setItem(storage,JSON.stringify(next));persisted=true}catch{}
  saved=next;reset();window.onresize?.()
  return {persisted,reload:reload(next)}
 }
 function restart(site,index){
  // A graphics restart shouldn't consume a new random opening mission.
  try{sessionStorage.setItem(pending,JSON.stringify({site,index}))}catch{}
  location.reload()
 }
 function resume(sites){
  let b
  try{
   const data=sessionStorage.getItem(pending)
   sessionStorage.removeItem(pending)
   b=JSON.parse(data)
  }catch{}
  const i=b?.index,original=sites[i],s=b?.site
  if(!original||s?.location!==original.location||!Number.isInteger(i)||!s?.order||
   !(G.orders.choices(original).includes(s.order.mode)||G.hunts?.sites[i]&&s.order.offense)||!Number.isFinite(s.hour)||typeof s.date!=='string')return
  // Only restore presentation and the task choice. Never trust a stored
  // route, labels, goal counts or geometry over the current atlas.
  const site={...original,order:G.orders.dispatch(original,s.order.offense?'':s.order.mode),people:original.goals.reduce((n,g)=>n+g[4],0)}
  if(!/^20\d\d-\d\d-\d\d$/.test(s.date)||!/^\d\d:\d\d$/.test(s.time)||
     !['Winter','Spring','Summer','Autumn'].includes(s.season)||
     !['Clear','Overcast','Rain','Sun flurries','Snow','Fog'].includes(G.weather.skyFor(s.weather))||
     !Number.isFinite(s.snow)||s.snow<0||s.snow>100)return
  for(const key of ['date','time','hour','season','snow','frozen','weather'])site[key]=s[key]
  return {index:i,site}
 }
 // The coast and archipelago maps are single-channel masks. Their CPU
 // images remain full resolution for water tests and vessel collisions.
 function mask(texture){
  if(!renderer.capabilities.isWebGL2)return texture
  texture.format=THREE.RedFormat
  texture.needsUpdate=true
  return texture
 }
 return {get settings(){return {...saved}},defaults:clean(),tier,setup,mobile,adapt,pixelRatio,apply,reload,restart,resume,mask,
  get fps(){return +saved.fps},get factor(){return scaleNow},
  textures:{w:w*2,h:h*2,mid,near,scale},
  shadowSize:{low:1024,medium:1536,high:2048}[setup.shadows],
  // On high-density displays prioritise native pixels over a second
  // multisample surface. Selecting high effects explicitly keeps MSAA.
  get samples(){
   const c=renderer.domElement
   return saved.effects==='auto'&&c.width*c.height>4500000?0:msaa
  },
  taps:saved.effects==='auto'&&setup.effects==='high'&&innerWidth*innerHeight*devicePixelRatio**2>4500000?5:{low:3,medium:5,high:8}[setup.effects],particles:{low:1792,medium:2816,high:4096}[setup.effects]}
}
})(window.Nightfall ||= {})
