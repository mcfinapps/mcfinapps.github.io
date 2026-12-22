// An open-world call belongs to the neighbourhood. Its occupied building
// depends on surviving cover. Campaign plans always use the dated atlas.
;(function(G){
'use strict'
const {hypot,min,max}=Math
function health(mark,x,y){
 if(!mark)return 0
 if(mark.loss>=1||G.sections.inside(mark.zones,x,y,1.08))return 1
 return mark.loss||0
}
function locate(base,list,rows){
 const bad=[],used=new Set(base.goals.map(g=>g[0]))
 let scar=false
 for(let j=0;j<base.goals.length;j++){
  const [id,x,y]=base.goals[j],record=rows.get('b'+id),loss=health(record,x,y)
  if(loss>=.78)bad.push(j)
  else if(loss>.18||record?.zones?.some(z=>z[3]>.65))scar=true
 }
 if(!bad.length)return scar?{...base,post:{key:'damaged',info:'Damaged shelter',note:'Survivors are holding a damaged position.'}}:base
 // Solve the small matching problem together. A greedy assignment can
 // strand Charlie if Alpha has two viable choices but Charlie only one.
 let best=Infinity,match=null
 const path=[]
 function pair(step,total){
  if(total>=best)return
  if(step===bad.length){match=path.slice();best=total;return}
  const [,x,y,,n]=base.goals[bad[step]]
  for(const p of list){
   const [id,u,v]=p
   if(used.has(id)||health(rows.get('b'+id),u,v)>.05)continue
   const gap=hypot(u-x,v-y)
   if(gap>124||path.some(a=>hypot(a[1]-u,a[2]-v)<18))continue
   const tooClose=base.goals.some(([name,a,b],i)=>!bad.includes(i)&&hypot(a-u,b-v)<17)
   if(tooClose||!G.patrolRoute.inside({x:u,y:v}))continue
   used.add(id);path.push(p)
   pair(step+1,total+gap+max(0,n-12)*max(0,5-p[3]))
   path.pop();used.delete(id)
  }
 }
 pair(0,0)
 if(!match)return {...base,post:{key:'clear',empty:true,info:'Sector evacuated',
  note:'The team got out. Clear the gathering around the ruins.'}}
 const goals=base.goals.slice(),ids=new Set()
 let metres=0
 for(let k=0;k<match.length;k++){
  const [id,u,v,z,shape,doors]=match[k],i=bad[k],g=base.goals[i]
  goals[i]=[id,u,v,z,g[4],shape,doors];ids.add(id)
  metres=max(metres,Math.round(hypot(u-g[1],v-g[2])))
 }
 let x=0,y=0
 if(goals.length===1){x=goals[0][1];y=goals[0][2]}
 else{
  // Preserve the original aim on mixed sites unless the moved crews
  // would sit far outside the original view.
  const xs=goals.map(g=>g[1]),ys=goals.map(g=>g[2])
  x=Math.round((min(...xs)+max(...xs))*.5)
  y=Math.round((min(...ys)+max(...ys))*.5)
 }
 const extent=max(...goals.flatMap(g=>g[5].map(([u,v])=>hypot(u-x,v-y))))
 const frame=max(base.frame||1,1+min(.54,max(0,extent-88)*.0106))
 const ox=base.originX??base.x-(base.n-1)/2,oy=base.originY??base.y-(base.n-1)/2
 const name=bad.map(j=>['Alpha','Bravo','Charlie'][j]).join(' + ')
 const info=bad.length===1?name+' moved '+metres+' m':bad.length+' crews relocated'
 const key=base.location==='Vesitorni'?'tower':'fallback'
 const note=bad.length===1?info+' to nearby cover.':name+' moved to new shelters.'
 return {...base,goals,x,y,originX:ox,originY:oy,frame,pads:(base.pads||[]).filter(p=>!ids.has(p[0])),
  post:{key,info,note,bad,metres,from:base.goals[bad[0]][0]}}
}
G.posts=function(game){
 const {records}=game.world
 const table=new Map()
 function site(i){
  const base=game.sites[i]
  if(!base)return null
  const old=table.get(i)
  if(old&&old.rev===records.version)return old.site
  const result=locate(base,G.refuges[i]||[],records.rows)
  table.set(i,{site:result,rev:records.version})
  return result
 }
 function muster(i,order){
  const s=site(i)
  if(!s)return null
  const cover=s.goals.map(g=>g[0]).join('/')
  if(order?.black&&order.at===i&&!s.post?.empty)
   return G.black.operation(i,s,G.black.byCode(order.black),order)
  const call=G.hunts.select(game,i,s,order)
  if(call)return call
  if(order?.offense)order=null
  if(order?.cover===cover&&order.kind===s.post?.key)return order
  // Never send a convoy or a helicopter down a lane which still ends
  // at an abandoned building. Keep unrelated valid multi-site legs.
  const replaced=s.post?.bad
  const wrong=(order?.legs||[order]).some(leg=>leg?.plan&&
   (replaced?.includes(leg.goal)||leg.plan.id&&leg.plan.id!==s.goals[leg.goal]?.[0]))
  const stale=order?.cover!=null||order?.kind!=null
  if(!s.post&&!stale)return order||G.orders.dispatch(s)
  const task=wrong||stale||!order?G.orders.dispatch(s,wrong?'hold':''):order
  return {...task,cover,kind:s.post?.key}
 }
 return {site,muster}
}
})(window.Nightfall ||= {})
