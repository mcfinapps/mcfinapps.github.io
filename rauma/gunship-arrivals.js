// Arrival points belong to the current camera, not to the briefing view.
// Every member of a group must be out of frame or completely behind cover.
;(function(G){
'use strict'
const {Frustum,Matrix4,Vector3:V,Ray}=THREE
const {cos,sin,abs,min,max,hypot,random}=Math
const clearance=140
G.arrivals=function(game){
 const frustum=new Frustum(),matrix=new Matrix4(),eye=new V(),ray=new Ray()
 const groups=new Map()
 let nav,bounds,roadEntry,revision=-1,streets,ice,verges,active,checks,bins,traffic
 function clear(){groups.clear();traffic?.fill(0)}
 // Track earlier groups on an 8 m grid. Keep each pack together, but
 // prefer another entry for the next one, even if it is a little farther.
 function pressure(i){return traffic[((i/nav.n|0)>>3)*bins+((i%nav.n)>>3)]}
 function remember(i,n){
  const u=(i%nav.n)>>3,v=(i/nav.n|0)>>3,weight=min(100,14+4*n)
  for(let y=max(v-7,0);y<=min(v+7,bins-1);y++)for(let x=max(u-7,0);x<=min(u+7,bins-1);x++){
   const k=y*bins+x,r=(x-u)**2+(y-v)**2
   if(r<49)traffic[k]=min(200,traffic[k]+weight*(1-r/49))
  }
 }
 function reset(paths){
  clear();revision=-1;nav=paths
  if(!nav)return
  bins=Math.ceil(nav.n/8)
  traffic=new Uint8Array(bins*bins)
  bounds=nav.goals.map(g=>{
   const poly=g[5],xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1])
   return {poly,left:min(...xs),right:max(...xs),low:min(...ys),high:max(...ys)}
  })
  // Do the initial footprint pass while the sector is still fading in.
  rebuild()
 }
 // A route may wind around an entire block and end up within metres of
 // another occupied door. Measure plan distance to every wall as well.
 function safe(x,y,terrainOnly=false){
  const r=clearance+2
  // The lens can disqualify an entry. It can never shrink either buffer.
  // Vehicle paths update on a worker cadence. Test the live hulls here.
  if(!terrainOnly&&game.swarm?.support?.clearOfTeam?.(x,y)===false)return false
  if(game.site?.story?.kind==='road'){
   if(!terrainOnly)for(const sh of game.swarm.shelters){
    if((x-sh.pos.x)**2+(y-sh.pos.y)**2<(r+4)**2)return false
   }
   return true
  }
  for(const {poly,left,right,low,high} of bounds){
   if(x<left-r||x>right+r||y<low-r||y>high+r)continue
   let inside=false
   for(let j=0,k=poly.length-1;j<poly.length;k=j++){
    const a=poly[k],b=poly[j],dx=b[0]-a[0],dy=b[1]-a[1],u=x-a[0],v=y-a[1]
    if((a[1]>y)!==(b[1]>y)&&u<dx*v/dy)inside=!inside
    const t=max(0,min(1,(dx*u+dy*v)/(dx*dx+dy*dy||1)))
    if((u-t*dx)**2+(v-t*dy)**2<r*r)return false
   }
   if(inside)return false
  }
  return true
 }
 function rebuild(){
  revision=nav.revision
  if(game.site?.story?.kind==='road'){
   for(let j=0;j<bounds.length;j++){
    const box=bounds[j],poly=nav.goals[j][5]
    box.left=min(...poly.map(p=>p[0]));box.right=max(...poly.map(p=>p[0]))
    box.low=min(...poly.map(p=>p[1]));box.high=max(...poly.map(p=>p[1]))
   }
  }
  const filter=i=>safe(nav.x(i),nav.y(i),true)
  roadEntry=null
  if(nav.causeway){
   // Stay on the landward approach. Exclude the turning apron, piers
   // and isolated shoreline cells even if the camera points seaward.
   roadEntry=new Set()
   const path=nav.causeway
   for(let j=1;j<path.length;j++){
    const [x,y]=path[j-1],[u,v]=path[j]
    for(let a=Math.max(x,-3218);a<u;a++){
     const b=Math.round(y+(a-x)*(v-y)/(u-x))
     for(let q=b-1;q<=b+1;q++){
      const i=nav.id(a,q)
      if(nav.usable[i]&&nav.grid[i]===2)roadEntry.add(i)
     }
    }
   }
  }
  streets=roadEntry?Array.from(roadEntry).filter(filter):nav.road.filter(filter)
  ice=nav.ice.filter(filter)
  // Fallback when every safe street is on screen, e.g. a seaward orbit.
  // The flow at a verge leads straight back onto the road network.
  verges=[]
  for(let y=2;y<nav.n-2;y+=4)for(let x=2;x<nav.n-2;x+=4){
   const i=y*nav.n+x
   if(nav.grid[i]===1&&nav.usable[i]&&filter(i))verges.push(i)
  }
  clear()
 }
 function view(){
  if(revision!==nav.revision)rebuild()
  const camera=game.env.camera
  active=!!camera?.isCamera
  if(active){
   eye.setFromMatrixPosition(camera.matrixWorld)
   frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  }
  checks=0
 }
 function margin(x,y,z){
  if(!active)return -10
  let d=Infinity
  for(let j=0;j<4;j++){
   const p=frustum.planes[j],n=p.normal
   d=min(d,x*n.x+y*n.y+z*n.z+p.constant)
  }
  return d
 }
 // Check the near side of a plausible occluder in the blocked-cell map
 // before paying for triangle tests. A tree, sign or marker is not a wall.
 function possible(x,y){
  if(!active||!game.world.cover)return false
  const ax=eye.x-x,ay=eye.y-y,len=hypot(ax,ay)
  if(len<18)return false
  for(let i=1.6;i<10;i+=1.95){
   const k=nav.id(x+ax*i/len,y+ay*i/len)
   if(nav.grid[k]===0)return true
  }
  return false
 }
 function blocked(x,y,z,high,width){
  const dx=eye.x-x,dy=eye.y-y,scale=width/max(1,hypot(dx,dy))
  ray.origin.copy(eye)
  function wall(a,b,h){
   ray.direction.set(a-eye.x,b-eye.y,h-eye.z)
   const range=ray.direction.length()
   ray.direction.multiplyScalar(1/range)
   return game.world.cover(ray,range-.18)
  }
  // The centre alone would allow heads and arms to appear around corners.
  const owner=wall(x,y,z+high)
  if(!owner)return false
  return wall(x+dy*scale,y-dx*scale,z+high)===owner&&wall(x-dy*scale,y+dx*scale,z+high)===owner&&
   wall(x,y,z+.13)===owner
 }
 function spot(i,kind,allowCover,jitter){
  if(!nav.usable[i]||nav.closed[i]||roadEntry&&!roadEntry.has(i))return
  const x=nav.x(i)+(jitter?random()*.66-.33:0),y=nav.y(i)+(jitter?random()*.66-.33:0)
  if(!safe(x,y)||game.ice.open(x,y))return
  const z=game.swarm.floor(x,y)+.045
  const high=kind===8?6.95:kind===4?4.25:3.18,r=kind===8?5.8:kind===4?3.7:3.15
  if(margin(x,y,z+high*.5)<-r)return {i,x,y,z,hidden:false}
  if(allowCover&&checks<6&&possible(x,y)){
   checks++
   if(blocked(x,y,z,high,kind===8?2.95:kind===4?1.67:1.28))return {i,x,y,z,hidden:true}
  }
 }
 function choose(pool,g,kind,desired,px,py,allowCover,first,deep=false,gate=null){
  if(!pool.length)return
  let best=Infinity,index=-1,back=Infinity,behind=-1
  const stride=deep?1:max(1,pool.length/1150|0),dist=nav.length[g]
  const z=game.base.z+1.6
  for(let j=random()*stride|0;j<pool.length;j+=stride){
   const i=pool[j],d=dist[i]
   if(!d||nav.closed[i]||!nav.usable[i])continue
   const x=nav.x(i),y=nav.y(i),f=margin(x,y,z)
   const price=abs(d-desired)*1.12+hypot(x-px,y-py)*(first?.17:.38)+
    max(0,d-168)*1.48+max(0,d-214)*3+max(0,-f-8)*(first?2:.47)+pressure(i)+random()*5-
    (gate&&d<187&&nav.paths[g][i]===gate.gate?(gate.mode<3?48:89):0)
   if(f< -3.4&&price<best&&safe(x,y)){best=price;index=i}
   else if(allowCover&&f>3&&price<back&&possible(x,y)&&safe(x,y)){back=price;behind=i}
  }
  // Give a covered flank preference over sending every group through
  // the bottom of the operator's screen.
  if(behind>=0&&back<best+22){
   const point=spot(behind,kind,true,false)
   if(point){point.cost=back;return point}
  }
  if(index>=0){
   const p=spot(index,kind,false,true)
   if(p){p.cost=best;return p}
   // An approximate altitude was used for ranking. Recheck the real
   // height, then walk outward in the same lane if a hill spoiled it.
   for(let i=0;i<14;i++){
    const q=nav.nearby(index,g,7)
    if(nav.grid[q]===nav.grid[index]){
     const p=spot(q,kind,false,true)
     if(p){p.cost=best;return p}
    }
   }
  }
  if(deep){
   // Very wide or panned views can leave only a handful of cells.
   for(let j=0;j<pool.length;j++){
    const k=pool[j]
    if(margin(nav.x(k),nav.y(k),z)<4){
     const p=spot(k,kind,false,false)
     if(p)return p
    }
   }
  }
 }
 // A wide, high view can include the entire navigation square. Use the
 // reverse side of a real roof in the view, even for large groups. Test
 // only a few candidates per frame and reuse the covered exit of the pack.
 const low=new V()
 function covered(goal,kind,x,y,dist,limit=Infinity){
  const shortlist=[]
  let exit
  if(game.world.cover&&active)for(const pad of nav.pads){
   const dx=pad.x-eye.x,dy=pad.y-eye.y,d=hypot(dx,dy)
   if(d<5)continue
   const ax=dx/d,ay=dy/d
   // Walk outward from a roof sample to the first free cell on its far side.
   let k
   for(let j=1;j<39;j++){
    const cell=nav.id(pad.x+j*ax,pad.y+j*ay)
    if(nav.grid[cell]){k=cell;break}
   }
   if(!nav.usable[k]||nav.closed[k]||nav.grid[k]>2||nav.length[goal][k]>limit)continue
   const u=nav.x(k),v=nav.y(k)
   if(!safe(u,v))continue
   const price=hypot(u-x,v-y)*.34+abs(nav.length[goal][k]-dist)+pressure(k)+random()*56
   let j=shortlist.length
   while(j>0&&price<shortlist[j-1].price)j--
   if(j<5){shortlist.splice(j,0,{price,at:k});if(shortlist.length>5)shortlist.pop()}
  }
  for(const {at} of shortlist){
   const u=nav.x(at),v=nav.y(at),z=game.swarm.floor(u,v)+.05
   const h=kind===8?6.95:kind===4?4.25:3.18
   // Try the shoulder of a higher building. If the view is too steep
   // for its shadow, let the contact walk out through the back door.
   if(blocked(u,v,z,h,kind===8?2.95:kind===4?1.67:1.28))return {i:at,x:u,y:v,z,hidden:true}
   const d=hypot(eye.x-u,eye.y-v)||1
   const a=(eye.x-u)/d,b=(eye.y-v)/d
   for(const r of [2.4,4.7]){
    const ax=u+a*r,ay=v+b*r
    if(!safe(ax,ay))break
    if(!blocked(ax,ay,z,h,kind===8?2.4:kind===4?1.4:1.02))continue
    return {i:at,x:u,y:v,z,hidden:true,from:[ax,ay,z]}
   }
  }
  return exit
 }
 // A cleared block can have no surviving roofs. Look for an outlying
 // wooded verge next, with a buried approach as the very last resort.
 function outskirts(g,kind,x,y,limit=Infinity){
  let best=Infinity,index=0
  for(const k of verges.length?[verges,streets]:[streets,ice])for(const i of k){
   if(!nav.usable[i]||nav.closed[i]||nav.length[g][i]<74||nav.length[g][i]>limit)continue
   const a=nav.x(i),b=nav.y(i)
   const cost=margin(a,b,game.base.z)+abs(nav.length[g][i]-171)*.85+pressure(i)+hypot(a-x,b-y)*.2
   if(cost>=best||!safe(a,b)||game.ice.open(a,b))continue
   const z=game.swarm.floor(a,b)+.05
   if(game.env.woods?.obscured(low.set(a,b,z),kind===8?6:3,eye))return {i,x:a,y:b,z,hidden:true,woods:true}
   best=cost;index=i
  }
  if(index){
   const x=nav.x(index),y=nav.y(index),z=game.swarm.floor(x,y)+.045
   return {i:index,x,y,z,hidden:true,from:[x,y,z-(kind===8?7:kind===4?4.5:3.5)]}
  }
 }
 const kindHeight=k=>k===8?6.95:k===4?4.25:3.18
 function place(event,g,serial,leaps){
  const {type,heading,amount}=event,first=game.stats.wave===1
  const old=groups.get(heading),allowCover=amount<=8
  // At high altitude a whole sector may fit on screen. Cap the actual
  // walking route, including detours around large stores and rail yards.
  const slow=type===0||type===4||type===7||type===8
  const limit=roadEntry||game.site?.story?.kind==='road'?Infinity:slow?196:221
  if(old&&old.goal===g&&nav.usable[old.i]&&!nav.closed[old.i]){
   const q=old.exit
   if(q&&safe(q.x,q.y)&&!game.ice.open(q.x,q.y)){
    const a=kindHeight(type)
    if(q.from&&q.from[2]<q.z-.5)return {...q,from:[q.x,q.y,q.z-a-.1]}
    if(q.from&&safe(q.from[0],q.from[1])&&blocked(...q.from,a,1.3))return q
    if(!q.from&&blocked(q.x,q.y,q.z,a,1.3))return q
   }
   const range=amount>10?11:amount>3?6:3
   for(let j=0;j<8;j++){
    const i=nav.nearby(old.i,g,range)
    if(nav.length[g][i]>Math.max(limit,nav.length[g][old.i]+3))continue
    const p=spot(i,type,allowCover,true)
    if(p)return p
   }
  }
  if(roadEntry){
   // A high, wide optic can see every reachable metre of the road.
   // In that case use the covered edge of the bend and let the column
   // emerge from the evergreens. Never wedge the event queue.
   const lane=choose(streets,g,type,first?171:195,-3198,2565,false,first,true)
   let p=lane
   if(!lane||nav.length[g][lane.i]>285){
    const j=serial%2
    for(const k of [j,1-j]){
     const i=nav.id(-3129+k*2,2558+k)
     if(!roadEntry.has(i)||nav.closed[i]||!nav.usable[i])continue
     const x=nav.x(i)+random()*.42-.21,y=nav.y(i)+random()*.28
     if(!safe(x,y))continue
     p={i,x,y,z:game.swarm.floor(x,y)+.045,hidden:true}
     break
    }
   }
   // A helicopter may be directly over the usual exit. Keep the
   // pack back until the causeway is clear, or feed it from farther east.
   if(!p)for(const i of streets){
    const x=nav.x(i),y=nav.y(i)
    if(!safe(x,y)||nav.closed[i]||!nav.usable[i])continue
    const z=game.swarm.floor(x,y)+.045
    p={i,x,y,z,hidden:true,from:[x,y,z-kindHeight(type)-.25]}
    break
   }
   if(p)groups.set(heading,{goal:g,i:p.i})
   return p
  }
  const distance=first?163+random()*17:slow?161+random()*18:175+random()*28
  const a=nav.goals[g],pad=type===2?leaps.entry(g,distance,heading):null
  const x=pad!=null?nav.x(pad):a[1]+cos(heading)*distance
  const y=pad!=null?nav.y(pad):a[2]+sin(heading)*distance
  const gate=event.gate?.goal===g&&event.gate.revision===nav.revision?event.gate:null
  const frozen=type!==2&&ice.length>200&&(gate?gate.mode===6:first?serial===1||serial===4:random()<.37)
  const pick=(pool,cover,deep=false)=>choose(pool,g,type,distance,x,y,cover,first,deep,gate)
  let p=pad!=null&&spot(pad,type,true,false)
  if(!p){
   const lane=pick(streets,allowCover),over=frozen&&pick(ice,false)
   p=over&&(!lane||over.cost<lane.cost+80)?over:lane
   // A canal or rail yard may turn the nearest visible street into a
   // long detour. Keep the assigned shelter and look at side approaches.
   if(!p||nav.length[g][p.i]>222||pressure(p.i)>84){
    const edge=pick(verges,allowCover)
    if(edge&&(!p||edge.cost+42<p.cost))p=edge
   }
   if(!p)p=pick(ice,false)||pick(streets,true,true)||pick(verges,true,true)||pick(ice,false,true)
  }
  // A zoomed-out lens can see the entire near road network. Prefer a
  // checked door to a long walk from beyond the opposite edge of town.
  // Never teleport or speed up a mob that has already been seen.
  let fallback=!p
  if(!p||nav.length[g][p.i]>limit){
   const door=covered(g,type,x,y,distance,limit)
   // Keep air and street entries real. A group can emerge under a
   // canopy or climb out of the ground when there is no standing cover.
   const entry=door||(active&&game.world.cover&&outskirts(g,type,x,y,limit))
   if(entry){p=entry;fallback=true}
   if(!p)p=covered(g,type,x,y,distance,limit+35)
   if(!p&&event.tries>=3)p=outskirts(g,type,x,y,limit+35)||outskirts(g,type,x,y)
  }
  if(p){
   if(!old)remember(p.i,amount)
   groups.set(heading,{goal:g,i:p.i,exit:fallback?p:null})
  }
  return p
 }
 return {reset,clear,view,place}
}
})(window.Nightfall ||= {})
