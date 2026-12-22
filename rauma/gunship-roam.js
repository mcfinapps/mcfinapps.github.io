// Walking patrols in Open World. The road bake carries only closed,
// obstruction-cleared paths. Individuals share junction decisions, never
// a screen-space target or a single set of poses.
;(function(G){
'use strict'
const {abs,min,max,hypot,sin,cos,random,floor,atan2,exp}=Math
const {clamp}=THREE.MathUtils
const cell=(x,y)=>(floor(x/128)+64)*128+floor(y/128)+64
let streets
function index(){
 if(streets)return streets
 const buckets=new Map(),vertices=new Map()
 const loops=G.blocks.map(([share,...raw])=>{
  const route={share,parts:[],len:0}
  const a=route.parts
  for(let i=0;i<raw.length;i+=2){
   const x=raw[i],y=raw[i+1],k=10000*x+y
   let links=vertices.get(k)
   if(!links)vertices.set(k,links=[])
   const point={x,y,links,i:a.length,route}
   links.push(point);a.push(point)
  }
  for(const p of a){
   const q=p.next=a[(p.i+1)%a.length]
   q.prev=p
   const len=p.len=hypot(q.x-p.x,q.y-p.y)
   route.len+=len
   p.u=(q.x-p.x)/len;p.v=(q.y-p.y)/len
   include(p)
  }
  return route
 })
 function include(p){
  const {len}=p
  // Routes are indexed in segments, so a long street can be joined
  // between corners. No per-frame search or shortest path calculation.
  const n=Math.ceil(len/56)
  for(let j=0;j<n;j++){
   const t=(j+.5)*len/n,x=p.x+p.u*t,y=p.y+p.v*t,k=cell(x,y)
   let list=buckets.get(k)
   if(!list)buckets.set(k,list=[])
   list.push({x,y,t,p})
  }
 }
 // Crossings are part of the same landing mask as the streets. Long,
 // single-access roads also let a pack approach from the far district.
 const approaches=[]
 function paths(first,last,mid){
  const chain=[first,...mid.map(([x,y])=>({x,y,route:first.route})),last]
  let prior
  for(let i=chain.length-2;i>=0;i--){
   const a=chain[i],b=chain[i+1],len=hypot(b.x-a.x,b.y-a.y)
   const part={from:a,to:b,x:a.x,y:a.y,u:(b.x-a.x)/len,v:(b.y-a.y)/len,len,via:prior||null}
   prior=part
  }
  for(const p of first.links)(p.exits??=[]).push(prior)
  if(hypot(first.x-last.x,first.y-last.y)>155){
   let end=prior
   while(end.via)end=end.via
   // Either turn is fair when both lead away from the access road.
   const ahead=end.u*last.u+end.v*last.v
   const back=-(end.u*last.prev.u+end.v*last.prev.v)
   const dir=min(ahead,back)>-.38?0:ahead>back?1:-1
   approaches.push({x:first.x,y:first.y,p:first,road:prior,land:last,dir})
  }
  return prior
 }
 for(const q of G.walkLinks||[]){
  const a=vertices.get(q[0]*10000+q[1])[0],b=vertices.get(q.at(-2)*10000+q.at(-1))[0]
  const mid=[]
  for(let k=2;k<q.length-2;k+=2)mid.push([q[k],q[k+1]])
  const path=paths(a,b,mid)
  paths(b,a,mid.reverse())
  for(let p=path;p;p=p.via)include(p)
 }
 function within(x,y,range,fn){
  const k=cell(x,y),n=Math.ceil((range+28)/128)
  for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){
   const list=buckets.get(k+i*128+j)
   if(list)for(const e of list)if(fn(e))return true
  }
  return false
 }
 function closest(x,y,range,allow){
  let best=null,dd=range*range
  within(x,y,range,({p})=>{
   if(!p.route)return
   const t=clamp((x-p.x)*p.u+(y-p.y)*p.v,0,p.len)
   const u=p.x+p.u*t,v=p.y+p.v*t,d=(x-u)**2+(y-v)**2
   if(d<dd&&(!allow||allow(u,v))){dd=d;best={x:u,y:v,p,t}}
   return d<.01&&!!best
  })
  return best
 }
 function valid(x,y){
  return within(x,y,2,({p})=>{
   const t=clamp((x-p.x)*p.u+(y-p.y)*p.v,0,p.len)
   return (p.x+p.u*t-x)**2+(p.y+p.v*t-y)**2<1.8**2
  })
 }
 return streets={within,closest,valid,loops,approaches}
}
function edge(from,dir,left){
 const to=dir>0?from.next:from.prev,p=dir>0?from:to
 return {from,to,u:p.u*dir,v:p.v*dir,len:p.len,dir,left,next:null}
}
// Allocate the chosen crossing just once per group. Intermediate bends
// carry the next segment so there is no new decision mid-crossing.
function connect(path,dir,landing){
 return {...path,dir,next:path.via?connect(path.via,dir,landing):landing}
}
// A leader chooses once at the junction. Cache the entire turn, including
// the far end of an open crossing, so a straggler can follow it later.
function alternate(e,g){
 const p=e.to,D=hypot(g.x-p.x,g.y-p.y)
 let best=e.left-e.len< -95?-1.5:.18,choice
 for(const path of p.exits){
  const alignment=e.u*path.u+e.v*path.v
  if(alignment<-.38)continue
  let last=path
  while(last.via)last=last.via
  const q=last.to
  const drift=D-hypot(g.x-q.x,g.y-q.y)
  if(D>290&&drift<-8)continue
  for(const a of q.links)for(const dir of [-1,1]){
   if(a.route===p.route&&dir!==e.dir)continue
   const b=dir>0?a:a.prev
   const dot=dir*(last.u*b.u+last.v*b.v)
   if(dot<-.38)continue
   const score=random()+.10*(alignment+dot)+clamp((D-145)/125,0,1.3)*clamp(drift*.015,-1,1)
   if(score>best){best=score;choice={path,a,dir}}
  }
 }
 if(!choice)return null
 const {path,a,dir}=choice
 const onRoad=edge(a,dir,min(330,a.route.len*(.26+random()*.48)))
 const turn=connect(path,dir,onRoad)
 turn.from=p
 return turn
}
function continuation(e,g){
 if(e.next)return e.next
 const {to:p,u,v}=e,left=e.left-e.len
 // A detour is a turn into an adjoining block, never an about-face.
 // Take the whole group with us and favour a turn back into this
 // neighbourhood if the previous street led away from it.
 if(left<=0&&p.exits){
  const other=alternate(e,g)
  if(other)return e.next=other
 }
 if(left<=0&&p.links.length>1){
  // Once overdue, use any legal turn, even if it briefly leads away
  // from home. A long block can have just one junction on its far side.
  let best=left< -85?-Infinity:.16,out
  for(const a of p.links){
   if(a.route===p.route)continue
   for(const dir of [-1,1]){
    const b=dir>0?a:a.prev,U=b.u*dir,V=b.v*dir,dot=U*u+V*v
    if(dot<-.5||dot>.994)continue
    const D=hypot(g.x-p.x,g.y-p.y)
    const home=((g.x-p.x)*U+(g.y-p.y)*V)/max(1,D)
    const score=random()+.035*a.route.share+home*clamp((D-115)/140,0,1.3)
    if(score>best){best=score;out=edge(a,dir,min(430,a.route.len*(.44+random()*.62)))}
   }
  }
  if(out)return e.next=out
 }
 return e.next=edge(p,e.dir,left)
}
function advance(w,g,d){
 w.t+=d
 while(w.t>=w.e.len){
  w.t-=w.e.len
  w.e=continuation(w.e,g)
 }
}
function begin(start,dir){
 if(start.road){
  const {land,road}=start,exit=start.dir||dir
  const landing=edge(land,exit,land.route.len*(.88+random()*.51))
  return {e:connect(road,exit,landing),t:0}
 }
 const {p,t}=start,first=dir>0?p:p.next
 return {e:edge(first,dir,min(440,p.route.len*(.62+random()*.59))),t:dir>0?t:p.len-t}
}
function walker(w,side,pace){
 return {...w,side,pace,travel:0,rest:0,stop:3+random()*13,phase:random()*6.28,lean:0,brake:0}
}
function bind(m,g,w){
 m.street=g;m.walk=w
 m.face=atan2(w.e.v,w.e.u)
}
// Irregular small clusters along the street, offset in both directions.
// Run the visibility check on the actual spawn points including bends.
function column(g,create,start,visible){
 start=start||index().closest(g.x+g.dirX*g.len*.5,g.y+g.dirY*g.len*.5,300)
 if(!start)return false
 const first=begin(start,g.sign),wide=g.count>8&&(!g.roster||g.roster.has(3)),pair=g.count===2
 const pace=(wide?3.7:g.type===1?5.4:g.type===8?2.45:2.13)*(.82+.21*random())
 const people=[]
 let d=0,last=0,side=random()<.5?1:-1
 for(let j=0;j<g.count;j++){
  if(j){
   side=pair||d-last<1.25?-side:random()<.5?1:-1
   last=d
   d+=pair?.46+random()*1.25:wide?.61+random()*.91:1.04+random()*2.15
   if(!pair&&j%4===0)d+=random()*2.9
  }
  const w=walker(first,side*(.43+.58*random()),pace)
  advance(w,g,d)
  const {e,t}=w
  const x=e.from.x+e.u*t-e.v*w.side,y=e.from.y+e.v*t+e.u*w.side
  if(visible?.(x,y))return false
  const type=wide?(random()<.86?3:random()<.5?5:7):random()<.82||pair||g.type===8?g.type:random()<.58?4:6
  people.push({w,x,y,type:g.roster&&!g.roster.has(type)?g.type:type})
 }
 g.block=start.p.route;g.u=start.x;g.v=start.y;g.phase=random()*6.28
 for(const {w,x,y,type} of people)bind(create(type,x,y),g,w)
 return true
}
// Neighbours are sampled at walking cadence. Indices into this tick's
// live array never retain dead contacts or a discarded route.
const heads=new Uint16Array(4096)
function spacing(mobs){
 heads.fill(0)
 for(let i=0;i<mobs.length;i++){
  const m=mobs[i],w=m.walk
  if(!w||m.gone||m.fall||m.hideout)continue
  const k=w.cell=(floor(m.p.x*.5)+64*floor(m.p.y*.5))&4095
  w.link=heads[k];heads[k]=i+1
 }
 for(const m of mobs){
  const w=m.walk
  if(!w||m.gone||m.fall||m.hideout)continue
  const {p}=m,{u,v}=w.e
  let lean=0,brake=0
  // Same or adjacent two-metre cells only. Wrapped hash collisions
  // are discarded by the exact distance test.
  for(let a=w.cell-64;a<=w.cell+64;a+=64)for(let b=a-1;b<=a+1;b++){
   let k=heads[b&4095]
   while(k){
    const j=k-1,h=mobs[j]
    k=h.walk.link
    if(h===m)continue
    const x=h.p.x-p.x,y=h.p.y-p.y,d=x*x+y*y
    if(d>3.61)continue
    const ahead=u*x+v*y,across=u*y-v*x
    if(abs(across)>1.05||ahead<-.94)continue
    const aligned=u*h.walk.e.u+v*h.walk.e.v
    if(aligned<-.4){
     // Keep the open side. Pass to the right if directly opposed.
     if(ahead>=-.15)lean+=(across<-.26?1:-1)*(.92-.82*abs(across))
    }else{
     const side=abs(across)
     if(ahead>0){
      const desire=clamp((1.56-ahead)*.87,0,1)*clamp((.88-side)*1.95,0,1)
      brake=max(brake,desire)
     }
     if(d<1.6){
      const away=side>.09?(across>0?-1:1):(w.phase<h.walk.phase?1:-1)
      lean+=away*(1.12-side)*max(0,1.04-d*.81)
     }
    }
   }
  }
  w.lean=clamp(lean,-1.3,1.3)
  w.brake=brake
 }
}
function move(m,dt,world){
 if(dt<=0)return
 const g=m.street,w=m.walk
 // Other missions release survivors with their own dry-ground steering.
 if(!w){g.coast?.(m,dt);return}
 const {p,age}=m
 const rush=age<m.rushUntil
 if(age>w.stop){
  w.rest=.28+random()*(m.type===1?.36:1.08)
  w.stop=age+7+random()*21
 }
 w.rest=max(0,w.rest-dt)
 const pace=w.pace,group=.98+.086*sin(age*.43+g.phase)
 const behind=clamp((age*pace-w.travel)*.14,-pace*.15,pace*.17)
 let speed=(pace*group+behind+.12*(m.speed-pace))*(1+.07*sin(age*1.41+w.phase)+m.limp*sin(m.stride+m.flaw))
 if(rush)speed*=1.33
 else if(w.rest>0)speed*=.05
 speed*=1-.56*w.brake
 const step=max(0,speed)*dt
 const e0=w.e,X=e0.from.x+e0.u*w.t,Y=e0.from.y+e0.v*w.t
 // A thrown survivor or one emerging through a window walks back to
 // the trail. Never teleport a contact to the rest of the group.
 const away=(p.x-X)**2+(p.y-Y)**2
 if(away<2.1**2){advance(w,g,step);w.travel+=step}
 const {e,t}=w
 const side=clamp(w.side+.29*sin(age*.89+w.phase)+.19*sin(age*.33+m.flaw)+w.lean,-1.50,1.50)
 const x=e.from.x+e.u*t-e.v*side,y=e.from.y+e.v*t+e.u*side
 // Match forward motion, then smoothly close the remaining error.
 // Converting an entire offset to velocity in a single frame makes a
 // sidestep or bend noticeably twitch at high frame rates.
 const lead=away<2.1**2?max(0,speed)*max(0,1-dt*6.4):0
 const dx=(x-p.x)*6.4+e.u*lead,dy=(y-p.y)*6.4+e.v*lead,d=hypot(dx,dy)
 const stepLimit=away<2.1**2?max(speed,pace*.44)*1.24:pace*1.2
 const k=d>stepLimit?stepLimit/d:1
 const vx=dx*k,vy=dy*k
 const a=1-exp(-16*dt)
 m.vx+=(vx-m.vx)*a;m.vy+=(vy-m.vy)*a
 const u=p.x+m.vx*dt,v=p.y+m.vy*dt
 p.set(u,v,world.floor(u,v)+.05)
 const face=atan2(m.vy,m.vx)-m.face
 if(m.vx*m.vx+m.vy*m.vy>.015)m.face+=atan2(sin(face),cos(face))*(1-exp(-7.3*dt))
 G.footfall(m,dt*hypot(m.vx,m.vy))
}
function roam(base,create,game,leaving=false){
 const net=index(),recent=new Map(),groups=new Set(),eye=new THREE.Vector3()
 // Don't give away a new silhouette during the approach to its lesson.
 // Authored side missions still draw from their own rosters.
 const completed=game.campaign?.book?.completed?.()
 const chapter=completed!=null&&G.manifest?.main[max(0,completed-1)]
 const roster=chapter?new Set(G.campaign.progress.slice(0,chapter.rank)):null
 function visible(x,y){
  eye.set(x,y,game.env.ground(x,y)+2.5).project(game.env.camera)
  return abs(eye.x)<1.17&&abs(eye.y)<1.17&&eye.z>=-1&&eye.z<=1
 }
 let bag=[],refreshAt=0,retryAt=0,scanX=0,scanY=0
 function enter(first){
  const near=[],range=first?475:660,t=game.t
  net.within(base.x,base.y,range,start=>{
   const {x,y,p}=start,r=hypot(x-base.x,y-base.y)
   if(!p.route||r>range||!first&&r<182||(recent.get(p.route)??-1)>t)return
   near.push({start,cost:r+random()*88-4*p.route.share})
  })
  // A quiet harbour stays quiet for a while after it is cleared. Start
  // occasional arrivals at the other end, never on a visible causeway.
  for(const start of net.approaches){
   const {x,y,land}=start,r=hypot(x-base.x,y-base.y)
   const d=hypot(land.x-base.x,land.y-base.y)
   if(r<225||r>range||d>232||r-d<120||(recent.get(start.road)??-1)>t)continue
   near.push({start,cost:d+64+random()*51})
  }
  let added=0
  for(const {start} of near.sort((a,b)=>a.cost-b.cost)){
   const {x,y,p}=start
   if((recent.get(start.road||p.route)??-1)>t)continue
   let close=false
   for(const g of groups)if((g.u-x)**2+(g.v-y)**2<65**2){close=true;break}
   if(close)continue
   // The bag guarantees lone wanderers and pairs on every full pass,
   // together with knots of walkers, running packs and a larger swarm.
   if(!bag.length)bag=[1,2,2,3+floor(random()*3),4+floor(random()*4),6+floor(random()*3),12+floor(random()*8)]
   const pick=floor(random()*bag.length),count=bag[pick]
   const type=count===1&&random()<.28?8:random()<.31?1:0
   const g={x,y,type:roster&&!roster.has(type)?0:type,roster,len:p.route.len,sign:random()<.5?1:-1,count}
   if(!column(g,create,start,first?null:visible))continue
   bag.splice(pick,1)
   groups.add(g);recent.set(start.road||p.route,t+(start.road?147+random()*95:68))
   added++
   if(groups.size>=(first?8:12)||added>=8)break
  }
 }
 if(!leaving)enter(true)
 function refresh(mobs){
  if(game.t<refreshAt)return
  refreshAt=game.t+.75
  groups.clear()
  let keep=0
  for(const m of mobs){
   if(m.gone)continue
   const p=m.p
   if((p.x-base.x)**2+(p.y-base.y)**2>760**2&&!m.fall&&!m.hurt){
    eye.copy(p).project(game.env.camera)
    if((abs(eye.x)>1.3||abs(eye.y)>1.3||eye.z< -1||eye.z>1)&&!game.rounds.some(q=>q.hit.p.distanceToSquared(p)<84**2))continue
   }
   if(m.walk){
    const g=m.street
    g.u=p.x;g.v=p.y;groups.add(g)
   }
   mobs[keep++]=m
  }
  mobs.length=keep
  // Empty sea, sparse islands, and a wide camera can all leave no
  // hidden arrivals. Retry less often unless we have moved on.
  if(groups.size<10&&mobs.length<85&&(game.t>=retryAt||(base.x-scanX)**2+(base.y-scanY)**2>65**2)){
   const count=groups.size
   enter(false)
   retryAt=game.t+(groups.size===count?3:0)
   scanX=base.x;scanY=base.y
  }
 }
 return {valid:net.valid,refresh}
}
function join(m,q){
 const dir=cos(m.face)*q.p.u+sin(m.face)*q.p.v>=0?1:-1
 const g={x:q.x,y:q.y,phase:random()*6.28,block:q.p.route,len:q.p.route.len,count:1}
 const angle=m.face
 bind(m,g,walker(begin(q,dir),random()-.5,m.speed*(.74+.17*random())))
 m.face=angle
}
G.roamers={spacing,roam,column,move,index,join}
})(window.Nightfall ||= {})
