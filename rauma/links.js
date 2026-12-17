const addressKey=s=>s.normalize('NFC').toLocaleLowerCase('fi').replace(/[,\s]+(?:\d{5}\s+)?rauma\s*$/,'').replace(/\s+/g,'').replace(/[–—]/g,'-')
let indexPromise
function addressIndex(){
 if(!indexPromise)indexPromise=packed('addresses',true).then(entries=>
  new Map(Object.entries(entries).map(([a,p])=>[addressKey(a),[a,p]]))
 ).catch(err=>{indexPromise=null;throw err})
 return indexPromise
}
async function addressMatch(name){
 return (await addressIndex()).get(addressKey(name))
}
async function viewLinks(params,state,go){
 const el=id=>document.getElementById(id),field=el('address'),note=el('linkStatus')
 const error=()=>note.textContent='Address index unavailable. You can still copy a camera link.'
 async function locate(name){
  const match=await addressMatch(name)
  if(!match){note.textContent='Address not in the local index. Position the camera and copy the view instead.';return}
  const [addr,[x,y]]=match
  if(reach(x,y)>1){note.textContent='Address outside the explorable area.';return}
  field.value=addr;note.textContent=addr
  go([x,y,surfaceElevation(x,y)+4,149,28,79],addr,true)
 }
 field.onfocus=field.oninput=async()=>{
  try{
   const book=await addressIndex(),query=addressKey(field.value),list=el('streets')
   list.replaceChildren()
   for(const [key,[a]] of book)if(key.startsWith(query)){
    list.append(new Option(a,a))
    if(list.children.length===40)break
   }
  }catch{error()}
 }
 el('find').onsubmit=e=>{e.preventDefault();locate(field.value).catch(error)}
 el('share').onclick=async()=>{
  const url=new URL(location.href)
  url.search='';url.hash=''
  const p=url.searchParams
  p.set('view',state().map(n=>n.toFixed(3)).join(','))
  if(!el('reflections').checked)p.set('reflections','0')
  p.set('mode',el('mode').value);p.set('lens',el('focus').value)

  for(const id of ['day','hour','sky','snow','haze','aperture','softness','styling']){
   if(el(id)&&(!['sky','snow'].includes(id)||el('status').textContent==='Manual weather'))p.set('s_'+id,el(id).value)
  }
  el('copyUrl').value=url.href
  el('copyUrl').hidden=false
  el('copyUrl').select()
  note.textContent='Copy this view link'
  try{
   await navigator.clipboard.writeText(url.href)
   note.textContent=['localhost','127.0.0.1'].includes(url.hostname)?'Copied · local preview only. Public sharing needs hosting.':'View link copied'
  }catch{
   el('copyUrl').hidden=false;el('copyUrl').select();note.textContent='Copy this view link'
  }
 }
 if(params.has('view')){
  const v=sharedPose(params)
  if(v)go(v,'Shared view',false)
  else note.textContent='Invalid camera link. Showing the default location.'
 }else if(params.has('address')){
  field.value=params.get('address')
  await locate(field.value).catch(error)
 }
}

// Available before the full city scripts load.
function sharedPose(params){
 const parts=(params.get('view')||'').split(','),v=parts.map(Number)
 if(parts.length!==6||!parts.every(x=>x.trim())||!v.every(Number.isFinite))return null
 const [x,y,z,a,b,d]=v
 const radius=Math.hypot((x<0?x/5860:x/4100)**2,((y-200)/3380)**2)**.5
 return radius<=1.00001&&z>=-20&&z<=450&&Math.abs(a)<=361&&b>=-88&&b<=90&&d>=3&&d<=6750?v:null
}
