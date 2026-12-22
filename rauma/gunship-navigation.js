// Reverse, weighted street navigation. One field per shelter serves every
// incoming group. Only the selected sector is decoded. The same worker also
// recomputes routes when the column discovers a break in the ice.
;(function(G){
'use strict'
const rand=Math.random
// Find short cuts opened or blocked by ground damage. A solid core is
// accepted only if its immediate perimeter remains connected over dry
// terrain. Across the only causeway, keep a slow, climbable way through.
function obstacles(grid,weight,closed,n,ox,oy,doors,banks,causeway){
 const offsets=[-n,-1,n,1],protect=new Set(doors.flat())
 const border=new Set(),pending=[],seen=new Set(),core=[]
 const rough=new Uint8Array(grid.length),height=new Float32Array(grid.length)
 let blocked=0,climb=0,deep=0
 for(const [x,y,r,h] of banks){
  const u=Math.round(x-ox),v=Math.round(y-oy),a=Math.ceil(r)+1
  const x0=Math.max(1,u-a),x1=Math.min(n-2,u+a)
  const y0=Math.max(1,v-a),y1=Math.min(n-2,v+a)
  if(x1<x0||y1<y0)continue
  core.length=0
  for(let i=y0;i<=y1;i++)for(let j=x0;j<=x1;j++){
   const k=i*n+j
   if((grid[k]!==1&&grid[k]!==2)||closed[k]||protect.has(k))continue
   const d=((j+ox-x)**2+(i+oy-y)**2)/(r*r)
   if(d>=1)continue
   if(h>0)height[k]=Math.max(height[k],h*(1-d))
   weight[k]=Math.max(weight[k],d<.69?18:9)
   rough[k]=Math.max(rough[k],Math.round((1-d)*(h>0?215:159)))
   if(!causeway&&d<.53)core.push(k)
  }
  if(!core.length)continue
  // Test in a bounded window. The ground outside this cut is unchanged.
  // Never rely on destructible ice or a bridge as the only alternative.
  const allowed=k=>!closed[k]&&(grid[k]===1||grid[k]===2)
  const orig=core.map(k=>grid[k])
  for(const k of core)grid[k]=0
  border.clear();seen.clear();pending.length=0
  let shoreline=false
  for(const k of core)for(const d of offsets){
   if(allowed(k+d))border.add(k+d)
   else if(grid[k+d]>=3)shoreline=true
  }
  if(border.size){
   const start=border.values().next().value
   pending.push(start);seen.add(start);border.delete(start)
   for(let j=0;j<pending.length&&border.size;j++){
    const k=pending[j]
    for(const delta of offsets){
     const t=k+delta
     if(!allowed(t)||seen.has(t)||Math.abs(t%n-u)>a+7||Math.abs((t/n|0)-v)>a+7)continue
     pending.push(t);seen.add(t);border.delete(t)
    }
   }
  }
  if(border.size||!pending.length||shoreline){
   // Cut would isolate a lane. Give the flow solver an expensive scramble.
   for(let j=0;j<core.length;j++)grid[core[j]]=orig[j]
   climb++
  }else if(h>0)blocked++
  else deep++
 }
 return {rough,height,blocked,climb,deep}
}
// A canal and its deck can both be reachable, at different heights.
// Use the same edge rule in the worker, steering and crowd sidesteps.
// The banks remain valid approaches to either level in both seasons.
function overRail(a,b){
 return a===4?(b===3||b===5):b===4&&(a===3||a===5)
}
function build({n,grid,weight,doors,frozen,closed,banks,ox,oy,causeway,stubs}){
 let burden=null
 if(banks?.length){
  // The synchronous fallback shares input arrays with the live game.
  grid=grid.slice();weight=weight.slice()
  burden=obstacles(grid,weight,closed,n,ox,oy,doors,banks,causeway)
 }
 const paths=[]
 const N=n*n,dx=[0,-1,0,1,-1,0,1,-1,0,1],dy=[0,-n,-n,-n,0,0,0,n,n,n]
 const traversable=new Uint8Array(N),usable=new Uint8Array(N),steps=[],length=[]
 for(let i=0;i<N;i++)usable[i]=traversable[i]=grid[i]&&(grid[i]!==3||frozen)&&!closed[i]?1:0
 // Dial's algorithm. Every edge costs 4..54, so a 64 slot circular
 // bucket queue is sufficient. The grid has a wall around its perimeter.
 const next=new Int32Array(N),prev=new Int32Array(N),cost=new Int32Array(N),buckets=new Int32Array(64)
 for(const starts of doors){
  const field=new Uint8Array(N),len=new Float32Array(N),gates=new Uint16Array(N)
  paths.push(gates)
  let count=0,current=0
  cost.fill(2147483647);buckets.fill(-1)
  function put(i,d){
   const b=d&63,h=buckets[b]
   if(h!==-1)prev[h]=i
   next[i]=h;prev[i]=-1;buckets[b]=i;cost[i]=d;count++
  }
  for(const i of starts)if(traversable[i]){field[i]=5;put(i,0)}
  while(count){
   while(buckets[current&63]===-1)current++
   const k=buckets[current&63],after=next[k]
   buckets[current&63]=after;if(after!==-1)prev[after]=-1
   count--
   // Inherit one gate on the downhill path. Two bytes per cell tell
   // every group which ford, bridge, lane or ice shelf it will actually
   // cross. Only the worker scans the map. No per-agent route traces.
   let gate=gates[k+dx[field[k]]+dy[field[k]]],type=gate>>>12
   if(len[k]>20&&len[k]<143){
    let route=0
    if(grid[k]===4&&!stubs?.[k])route=5
    else if(grid[k]===5&&!frozen)route=4
    else if(grid[k]===3||grid[k]===5)route=6
    else if(len[k]<84&&len[k]>32&&grid[k]===2&&type<3){
     const u=k%n,v=k/n|0
     if(u>9&&v>9&&u<n-10&&v<n-10){
      const cross=dx[field[k]]?n:1
      const walled=d=>!traversable[k+d*3]||!traversable[k+d*5]
      if(walled(cross)&&walled(-cross))route=3
      else if(len[k]<56)route=traversable[k+9]&&traversable[k-9]&&traversable[k+n*9]&&traversable[k-n*9]?2:1
     }
    }
    if(route>type)gate=route*4096+(k%n>>3)+((k/n|0)>>3)*64
   }
   gates[k]=gate
   for(let code=1;code<=9;code++){
    if(code===5)continue
    const a=dx[code],b=dy[code],i=k+a+b,diag=code&1
    if(!traversable[i]||cost[i]<=current||overRail(grid[k],grid[i]))continue
    if(diag&&(!traversable[k+a]||!traversable[k+b]))continue
    const d=current+(diag?3:2)*weight[i]
    if(d>=cost[i])continue
    if(field[i]){
     const p=prev[i],q=next[i]
     if(p===-1)buckets[cost[i]&63]=q
     else next[p]=q
     if(q!==-1)prev[q]=p
     count--
    }
    put(i,d);field[i]=10-code;len[i]=len[k]+(diag?Math.SQRT2:1)
   }
  }
  steps.push(field);length.push(len)
  for(let i=0;i<N;i++)if(!field[i])usable[i]=0
 }
 const streets=[],ice=[]
 for(let i=0;i<N;i++)if(usable[i]){
  if(grid[i]===2)streets.push(i)
  if(frozen&&(grid[i]===3||grid[i]===5))ice.push(i)
 }
 // A gate represents a real stretch shared by many candidate approaches,
 // not an authored spawn point. Keep the highest-traffic examples in a
 // few different directions for each shelter. Live closures redo the list.
 const approaches=paths.map((tags,g)=>{
  const bins=new Map(),len=length[g]
  function count(i){
   if(len[i]<74||len[i]>210)return
   const gate=tags[i]
   if(!gate)return
   bins.set(gate,(bins.get(gate)||0)+1)
  }
  for(const i of streets)count(i)
  if(ice.length)for(let k=0;k<ice.length;k+=2)count(ice[k])
  const best=new Map()
  for(const [gate,hits] of bins){
   if(hits<10)continue
   const mode=gate>>>12
   if(!best.has(mode))best.set(mode,[])
   best.get(mode).push({gate,hits,mode})
  }
  const picked=[]
  for(const group of best.values())picked.push(...group.sort((a,b)=>b.hits-a.hits).slice(0,3))
  return picked.sort((a,b)=>b.mode-a.mode||b.hits-a.hits)
 })
 return {steps,length,usable,road:Int32Array.from(streets),ice:Int32Array.from(ice),paths,approaches,burden}
}
function pathWorker(){
 let worker=null,request=0
 const pending=new Map()
 // A blocked worker or a lost response must not strand the mission under
 // the loading fade. The inputs were cloned, so the exact solve is retryable.
 function fallback(){
  if(!worker)return
  worker.terminate();worker=null
  for(const {done,args,reject,timer} of pending.values()){
   clearTimeout(timer)
   try{done(build(args))}catch(e){reject(e)}
  }
  pending.clear()
 }
 try{
  const source='const overRail='+overRail.toString()+';const obstacles='+obstacles.toString()+';const build='+build.toString()+';onmessage=({data})=>{const r=build(data);postMessage([data.key,r],[r.usable,r.road,r.ice,...r.steps,...r.length,...r.paths,...(r.burden?[r.burden.rough,r.burden.height]:[])].map(a=>a.buffer))}'
  const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
  worker=new Worker(url);URL.revokeObjectURL(url)
  worker.onmessage=({data:[key,r]})=>{
   const job=pending.get(key)
   if(!job)return
   clearTimeout(job.timer);pending.delete(key);job.done(r)
  }
  worker.onerror=worker.onmessageerror=fallback
 }catch{worker=null}
 return args=>new Promise((done,reject)=>{
  if(!worker){done(build(args));return}
  const key=++request
  pending.set(key,{done,reject,args,timer:setTimeout(fallback,3200)})
  try{worker.postMessage({...args,key})}catch{fallback()}
 })
}
G.navigation=function(){
 const compute=pathWorker()
 return async function(area,frozen,bridges=[],debris=[]){
  const data=Uint8Array.from(atob(area.planes),s=>s.charCodeAt(0))
  const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))
  const raw=new Uint8Array(await new Response(stream).arrayBuffer())
  const {n,goals}=area,N=n*n
  if(raw.length!==2*N)throw Error('Invalid sector map')
  const ox=area.originX??(area.x-(n-1)/2),oy=area.originY??(area.y-(n-1)/2)
  const mx=ox+(n-1)/2,my=oy+(n-1)/2
  const grid=raw.slice(0,N),weight=raw.slice(N),closed=new Uint8Array(N)
  const deck=new Float32Array(N),spans=[]
  const doors=goals.map(g=>g[6])
  const x=i=>ox+i%n,y=i=>oy+Math.floor(i/n)
  const id=(a,b)=>Math.round(a)-ox+(Math.round(b)-oy)*n
  const directions=[0,-n-1,-n,-n+1,-1,0,1,n-1,n,n+1]
  const pads=(area.pads||[]).flatMap(([id,...cells])=>cells.map(k=>({id,x:x(k),y:y(k),next:[]})))
  // Local links are only a preference. Real surfaces can be missing,
  // unusually high or already collapsed when the group arrives.
  const bins=new Map()
  for(const p of pads){
   const h=Math.floor(p.x/33)*65536+Math.floor(p.y/33)
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const bucket=bins.get(h+i*65536+j)
    if(!bucket)continue
    for(const q of bucket)if(q.id!==p.id&&(p.x-q.x)**2+(p.y-q.y)**2<33*33){
     p.next.push(q);q.next.push(p)
    }
   }
   if(!bins.has(h))bins.set(h,[])
   bins.get(h).push(p)
  }
  // Project the actual deck widths instead of treating every road segment
  // tagged as a bridge (including parallel paths) as a separate crossing.
  for(const b of bridges){
   const {center:[a,c],L,w}=b
   if(Math.max(Math.abs(a-mx),Math.abs(c-my))>n/2+L+w)continue
   const r=Math.ceil(L*.5+w+2),cells=[]
   for(let v=Math.max(oy+1,Math.floor(c-r));v<Math.min(oy+n-1,c+r);v++){
    for(let u=Math.max(ox+1,Math.floor(a-r));u<Math.min(ox+n-1,a+r);u++){
     const k=id(u,v)
     if(!grid[k])continue
     const along=(u-a)*b.cos+(v-c)*b.sin,across=(v-c)*b.cos-(u-a)*b.sin
     if(Math.abs(along)>L*.5+.35||Math.abs(across)>Math.max(.92,w-.49))continue
     cells.push([k,along])
    }
   }
   if(cells.length)spans.push({b,cells})
  }
  let stubs
  function stamp(){
   grid.set(raw.subarray(0,N));weight.set(raw.subarray(N));deck.fill(0);stubs=null
   if(!frozen)for(let k=0;k<N;k++)if(grid[k]===5)weight[k]=11
   for(const {b,cells} of spans)for(const [k,d] of cells){
    if(b.broken&&Math.abs(d-b.cut)<b.gap){
     if(grid[k]===2||grid[k]===1){grid[k]=0;weight[k]=18}
    }else{
     if(b.broken)(stubs||=new Uint8Array(N))[k]=1
     grid[k]=4;weight[k]=b.rail?5:2;deck[k]=b.z+(b.slope||0)*d
    }
   }
   area.patch?.({ox,oy,n,grid,weight,deck,doors,id,x,y})
  }
  stamp()
  // This causeway is the only approach even in a winter defence.
  const blocked=new Map()
  function note(key,banks){
   if(blocked.has(key)||!banks?.length||goals.some(g=>key==='b'+g[0]))return false
   const near=banks.filter(([a,b,r])=>a>=ox-r&&a<ox+n+r&&b>=oy-r&&b<oy+n+r)
   if(!near.length)return false
   blocked.set(key,near)
   return true
  }
  for(const [key,banks] of debris)note(key,banks)
  const solve=()=>compute({n,grid,weight,doors,frozen:frozen&&!area.causeway,closed,ox,oy,stubs,
    banks:Array.from(blocked.values()).flat(),causeway:!!area.causeway})
  let {steps,length,usable,road,ice,paths,approaches,burden}=await solve()
  let busy=false,dirty=false,revision=0
  if(!road.length)throw Error('No street approaches in '+area.location)
  async function close(){
   if(busy){dirty=true;return}
   busy=true
   try{
    do{
     dirty=false
     const r=await solve()
     if(!dirty&&r.road.length){
      steps=r.steps;length=r.length;usable=r.usable;road=r.road;ice=r.ice
      paths=r.paths;approaches=r.approaches;burden=r.burden;revision++
     }
    }while(dirty)
   }finally{busy=false}
  }
  // Update the two moving doorways as one worker request. Coalesce
  // stale positions if a bridge or ground hit is already being solved.
  function retarget(points){
   for(let j=0;j<points.length;j++){
    const [u,v]=points[j],k=id(u,v),options=[]
    for(let i=0;i<5&&!options.length;i++)for(let dx=-i;dx<=i;dx++)for(let dy=-i;dy<=i;dy++){
     const a=k+dx+n*dy
     if(usable[a]&&!closed[a]&&(grid[a]===2||grid[a]===1||grid[a]===4))options.push(a)
    }
    if(options.length)doors[j]=options
   }
   return close()
  }
  function obstruct(key,banks){
   if(note(key,banks))return close()
  }
  function refresh(b){
   if(b&&!spans.some(v=>v.b===b))return
   stamp();close()
  }
  const valid=(a,b)=>Math.abs(a-mx)<n/2-1&&Math.abs(b-my)<n/2-1&&usable[id(a,b)]===1
  function line(a,b,u,v,walking=false){
   const count=Math.ceil(Math.max(Math.abs(u-a),Math.abs(v-b))*2)
   let from=grid[id(a,b)]
   if(walking&&overRail(from,grid[id(u,v)]))return false
   for(let j=1;j<=count;j++){
    const x=a+(u-a)*j/count,y=b+(v-b)*j/count
    if(!valid(x,y))return false
    if(walking){
     const to=grid[id(x,y)]
     if(overRail(from,to))return false
     from=to
    }
   }
   return true
  }
  function nearby(i,goal,range){
   for(let j=0;j<18;j++){
    const k=i+Math.round((rand()-.5)*range*2)+n*Math.round((rand()-.5)*range*2)
    if(usable[k]&&!closed[k]&&grid[k]===grid[i]&&Math.abs(length[goal][k]-length[goal][i])<range*1.6)return k
   }
   return i
  }
  // Score reachable samples by remaining route and view framing. Ice is a
  // second approach only in winter. Never spawn a new group in a known hole.
  function entry(goal,distance,angle,orbit,first,overIce=false){
   const a=goals[goal],u=a[1]+Math.cos(angle)*distance,v=a[2]+Math.sin(angle)*distance
   const c=Math.cos(orbit),s=Math.sin(orbit)
   let best=Infinity,chosen=-1
   const candidates=overIce?ice:road
   const stride=first?1:3
   for(let j=Math.floor(rand()*stride);j<candidates.length;j+=stride){
    const i=candidates[j],d=length[goal][i]
    if(d<38||d>181||closed[i])continue
    const px=x(i),py=y(i),dx=px-area.x,dy=py-area.y
    const radial=dx*c+dy*s,cross=dy*c-dx*s
    const edge=Math.max(0,Math.abs(cross)-124,radial-80,-radial-106)
    const score=Math.abs(d-distance)*1.6+Math.hypot(u-px,v-py)*.39+
      Math.max(0,Math.hypot(dx,dy)-142)*2.6+edge*1.7+
      (first?Math.max(0,Math.abs(radial)-59,Math.abs(cross)-94)*4:0)+rand()*4
    if(score<best){best=score;chosen=i}
   }
   if(chosen===-1&&overIce)return entry(goal,distance,angle,orbit,first)
   return chosen===-1?road[0]:chosen
  }
  // Short visible chords smooth stair steps without cutting through corners.
  function steer(m){
   const a=m.p.x,b=m.p.y,i=id(a,b),field=steps[m.goal]
   if(!field[i])return
   let k=i
   for(let j=0;j<(m.stuck?1:6);j++){
    const next=k+directions[field[k]]
    if(next===k||!line(a,b,x(next),y(next),true))break
    k=next
   }
   const dx=x(k)-a,dy=y(k)-b,r=Math.max(.001,Math.hypot(dx,dy))
   const shift=m.stuck?0:m.lane*Math.min(1,r*.24)
   const px=x(k)-dy/r*shift,py=y(k)+dx/r*shift
   const lane=shift!==0&&line(a,b,px,py,true)&&grid[id(px,py)]!==1
   m.tx=lane?px:x(k);m.ty=lane?py:y(k)
   m.refresh=.082+rand()*.067
  }
  function advance(m,dx,dy){
   const p=m.p,x=p.x,y=p.y,from=grid[id(x,y)]
   const can=(u,v)=>valid(u,v)&&!overRail(from,grid[id(u,v)])&&
    (Math.max(Math.abs(u-x),Math.abs(v-y))<=.5||line(x,y,u,v,true))
   if(can(x+dx,y+dy)){p.x+=dx;p.y+=dy;return true}
   m.refresh=0
   if(Math.abs(dx)>.001&&can(x+dx,y))p.x+=dx
   else if(can(x,y+dy))p.y+=dy
   return false
  }
  function closest(j,shelters){
   let best=Infinity,goal=0
   for(const s of shelters)if(s.left&&length[s.index][j]<best){best=length[s.index][j];goal=s.index}
   return goal
  }
  return {x,y,id,grid,causeway:area.causeway,pads,spans,deck,refresh,n,goals,ox,oy,closed,close,valid,line,entry,nearby,steer,advance,closest,
    obstruct,retarget,get burden(){return burden},get approaches(){return approaches},get paths(){return paths},
    get usable(){return usable},get steps(){return steps},get length(){return length},get revision(){return revision},
    get road(){return road},get ice(){return ice},get busy(){return busy}}
 }
}
})(window.Nightfall ||= {})
