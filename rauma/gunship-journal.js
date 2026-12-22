// Nightfall · the pilot's journal. A sighting is a fact, not a reward.
// Store just discovery keys and first locations. Text and current loadout
// are resolved when the book is opened, outside the render loop.
;(function(G){
'use strict'
const KEY='nightfall.journal.2'
const initial=['opening','person-air','person-base','city-watch','city-time','city-calls','airframe','gun-0','gun-1','gun-2']
const badge=id=>id.startsWith('enemy-')?0:id.startsWith('story-')?1:id.startsWith('person-')?2:id.startsWith('job-')?3:4
const priority=a=>[...new Set(a)].sort((a,b)=>badge(a)-badge(b))
function journal(game,open=()=>localStorage){
 const {sites,recorder,hangar,campaign:{book}}=game,key=KEY+(hangar.testing?'.test':'')
 const known=new Map(),unread=new Set(),pending=new Set(),probe=new THREE.Vector3()
 let scanAt=0,flushAt=0,place=-1,flight=null,mask=0,dirty=false,local=true
 function learn(id,i=place,announce=true){
  if(known.has(id))return
  known.set(id,sites[i]?i:-1)
  if(id.startsWith('enemy-'))mask|=1<<Number(id.slice(6))
  if(announce){
   unread.add(id)
   if(id.startsWith('enemy-'))pending.add(id)
   if(flight)flight.push(id)
  }
  dirty=true
 }
 function contact(type,announce=true){
  if(!Number.isInteger(type)||type<0||type>=12||mask&(1<<type))return
  const id='enemy-'+type
  if(!known.has(id))learn(id,place,announce)
  else{
   // A previous patrol or interruption may have revealed the page.
   // Require fresh evidence from this flight before showing its card.
   if(announce&&flight&&pending.has(id))flight.push(id)
   mask|=1<<type
  }
 }
 function visit(i,announce=true){
  if(!sites[i])return
  place=i
  learn('area-'+i,i,announce)
 }
 function role(mode,announce=true){
  if(Object.hasOwn(G.notes.missions,mode))learn('job-'+mode,place,announce)
 }
 function crew(d,complete,announce=true){
  if(!d)return
  visit(d.site,announce)
  learn('person-'+d.lead,place,announce)
  role(d.kind==='nest'?'galleries':d.kind==='search'?'nest':d.kind,announce)
  if(complete&&d.id==='F06')learn('story-passenger',place,announce)
  if(complete)learn('story-'+d.id,place,announce)
 }
 function load(){
  for(const id of initial)learn(id,-1,false)
  let data
  try{data=JSON.parse(open().getItem(key)||'null')}catch(e){if(!(e instanceof SyntaxError))local=false}
  if(Array.isArray(data)){
   const valid=G.notes.catalog(game)
   // A first sighting can predate the mission by seconds, or survive a
   // restart. Earlier saves have only an unread flag and flight history.
   const shown=new Set(data.some(a=>Array.isArray(a)&&a.length===3&&a[2]&&String(a[0]).startsWith('enemy-'))?
    recorder.history.read().filter(r=>!!r.testing===!!hangar.testing&&r.result!=='left').flatMap(r=>r.learned||[]):[])
   for(const a of data.slice(0,320)){
    if(!Array.isArray(a))continue
    const [id,i,unseen,queued]=a
    if(typeof id!=='string'||!/^[a-zA-Z0-9-]{1,48}$/.test(id))continue
    if(!valid.has(id))continue
    learn(id,Number.isInteger(i)?i:-1,false)
    if(unseen)unread.add(id)
    if(id.startsWith('enemy-')&&(queued??(unseen&&!shown.has(id))))pending.add(id)
   }
  }else{
   // Old reports can prove a contact or a visit. Never infer an entire
   // population from the scheduled waves of a failed or diverted flight.
   for(const r of recorder.history.read().slice().reverse()){
    if(!!r.testing!==!!hangar.testing||r.id&&!book.data.log[r.id])continue
    const i=sites.findIndex(s=>s.location===r.location)
    if(i<0)continue
    visit(i,false)
    role(r.hunt?.mode||Object.keys(G.orders.tasks).find(k=>G.orders.tasks[k].name===r.title),false)
    for(const e of r.events||[]){
     if(e.source==='Walker pair')contact(0,false)
     else if(e.source)contact(G.infected.kinds.findIndex(k=>k[3]===e.source),false)
    }
    if(r.giants)contact(8,false)
   }
  }
  for(const id of Object.keys(book.data.log))crew(book.find(id),true,false)
  if(book.data.power)learn('generator',14,false)
  const w=game.watch
  if(w?.stage){
   learn('shore-watch',-1,false)
   if(w.stage===12)learn('shore-list',24,false)
   for(const p of w.posts)if(w.heard.has(p.index)){
    visit(p.index,false)
    learn(p.id,p.index,false)
   }
   if(w.heard.size===w.posts.length)learn('shore-south',54,false)
  }
  if(game.patrol.home.saved&&!game.patrol.home.custom)visit(game.patrol.home.index,false)
  place=-1
  flush()
 }
 function flush(){
  if(!dirty||!local)return
  try{
   open().setItem(key,JSON.stringify([...known].map(([id,i])=>[id,i,+unread.has(id),+pending.has(id)])))
   dirty=false
  }catch{local=false}
 }
 function resetStory(){
  // Restarting the passenger list must not remove place or threat notes.
  for(const id of known.keys())if(id.startsWith('story-')||id.startsWith('shore-')||id==='generator'||id.startsWith('person-')&&!initial.includes(id)){
   known.delete(id);unread.delete(id)
  }
  flight=null;dirty=true;flush()
 }
 function begin(){
  flight=[];scanAt=0
  for(const id of pending)mask&=~(1<<Number(id.slice(6)))
  visit(game.siteIndex)
  const d=game.campaign.run?.d,o=game.site.order
  if(d)crew(d,false)
  else{
   if(o.op)role('search')
   role(o.offense&&o.profile||o.mode)
  }
  if(game.site.frozen)learn('city-ice')
  if(game.site.post)learn('city-ruins')
 }
 function finish(row){
  const won=row.result==='won'
  if(row.structures>0)learn('city-ruins')
  if(won&&row.id&&book.data.log[row.id])crew(book.find(row.id),true)
  for(const id of row.issued||[])learn('medal-'+id)
  const reported=row.result==='won'||row.result==='lost'
  row.learned=priority(flight||[])
  // A journal backlog is never a debrief. Consume only actual sightings.
  if(reported)for(const id of row.learned)if(pending.delete(id))dirty=true
  flight=null
  flush()
 }
 function scan(){
  if(game.t<scanAt)return
  scanAt=game.t+.24
  if(game.practice){
   const {x,y}=game.base
   let near=-1,gap=170**2
   for(let i=0;i<sites.length;i++){
    const s=sites[i],d=(s.x-x)**2+(s.y-y)**2
    if(d<gap){near=i;gap=d}
   }
   place=near
   if(near>=0)visit(near)
  }
  if(game.ice.active)learn('city-ice')
  const camera=game.env.camera
  const visible=(p,h)=>{
   probe.copy(p);probe.z+=h;probe.project(camera)
   return probe.z>=-1&&probe.z<=1&&Math.abs(probe.x)<1&&Math.abs(probe.y)<1
  }
  const op=game.swarm.encounters?.current
  if(op&&(game.practice||op.mission)&&!op.end&&op.age>.8)for(const u of op.units){
   if(u.hp&&(!u.red||u.seen)&&visible(u.p,1.3)){
    if(game.practice)learn('city-relief')
    if(u.red)contact(u.kind==='looter'?10:11)
   }
  }
  const radio=game.swarm.radio,watching=radio?.watching
  if(watching!=null||(mask&1023)!==1023||!known.has('city-canopy')){
   const optics=!game.chase&&(game.sensor===1||game.sensor===2)
   for(const m of game.swarm.mobs){
    if(m.gone||m.hidden>0||m.sinking||m.inside||m.age<.12)continue
    if(m.wall||m.exitAfter&&!game.practice)continue
    if(m.type!==watching&&!m.leaves&&mask&(1<<m.type))continue
    const h=(m.lift||0)+1.2
    if(!visible(m.p,h))continue
    if(m.leaves&&!optics){learn('city-canopy');continue}
    if(m.screened&&!m.leaves)continue
    if(game.world.screened(m.p,h,camera.position))continue
    if(!optics&&game.env.groves?.obscured(m.p,h,camera.position)){learn('city-canopy');continue}
    if(m.type===watching)radio.sighting(m)
    contact(m.type)
   }
  }
  if(dirty&&game.t>flushAt){flush();flushAt=game.t+3}
 }
 function pages(){
  const all=G.notes.catalog(game)
  return [...all.values()].filter(e=>known.has(e.id)||e.section===7).map(e=>{
   const at=known.get(e.id)
   if(sites[at]&&(e.section===4||e.section===5)){
    e.where=sites[at].location;e.links=['area-'+at];e.at=at
   }
   return e
  })
 }
 function read(id){
  if(unread.delete(id)){pending.delete(id);dirty=true;flush()}
 }
 function updateBadge(root){
  const n=unread.size
  const b=root.querySelector('[data-act="journal"]')
  if(!b)return
  const span=b.querySelector('sup')
  span.hidden=!n;span.textContent=n||''
  b.setAttribute('aria-label','Journal'+(n?', '+n+' unread entries':''))
 }
 load()
 return {begin,finish,learn,scan,visit,contact,resetStory,pages,read,flush,updateBadge,unread,known,get local(){return local}}
}

const esc=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const sizes={faces:[3,2,'nightfall-people',1],enemy:[4,3,'nightfall-contacts',1],area:[4,3,'',4/3],winter:[4,3,'',4/3],airframe:[2,2,'nightfall-aircraft',4/3]}
function art(entry){
 let [type,i]=entry.image
 if(type==='autumn')return '<i class="jr-visual jr-area" style="--jr-aspect:4/3;--jr-url:url(nightfall-theatre-october.jpg);--jr-w:100%;--jr-pos:50% 50%" aria-hidden="true"></i>'
 if(type==='faces'&&i===1)return '<i class="jr-visual jr-faces" style="--jr-aspect:1;--jr-url:url(nightfall-mira.jpg);--jr-w:100%;--jr-pos:50% 50%" aria-hidden="true"></i>'
 if(type==='tern')return '<i class="jr-visual jr-faces" style="--jr-aspect:1;--jr-url:url(nightfall-tern.jpg);--jr-w:100%;--jr-pos:50% 34%" aria-hidden="true"></i>'
 if(type==='mark'){
  const photo=entry.at!=null?art({image:['area',entry.at]}):''
  return '<i class="jr-visual jr-sign" aria-hidden="true">'+photo+G.orders.marker(i,0)+'</i>'
 }
 if(type==='medal')return '<i class="jr-visual jr-medal'+(entry.pending?' pending':'')+'" aria-hidden="true">'+G.merit.ribbon(i)+'</i>'
 let [cols,rows,asset,ratio]=sizes[type]
 if(type==='area'||type==='winter'){asset='nightfall-'+(type==='area'?'sector':'winter')+'-'+Math.floor(i/12);i%=12}
 const left=100*(i%cols)/(cols-1),top=100*Math.floor(i/cols)/(rows-1)
 return '<i class="jr-visual jr-'+type+'" style="--jr-aspect:'+ratio+';--jr-url:url('+asset+'.jpg);--jr-w:'+(cols*100)+'%;--jr-pos:'+left+'% '+top+'%" aria-hidden="true"></i>'
}
function findings(game,record,contactsOnly=false){
 if(contactsOnly&&!record?.learned?.some(id=>id.startsWith('enemy-')))return ''
 if(!record?.learned?.length||!game.journal)return ''
 const entries=new Map(game.journal.pages().map(e=>[e.id,e]))
 const list=priority(record.learned).map(id=>entries.get(id)).filter(e=>e&&e.section!==7)
 if(!list.length)return ''
 const first=list.filter(e=>e.section===5)
 if(first.length)return first.map(e=>{
  const move=e.stats.find(([key])=>key==='Movement')?.[1]
  const tip=(move?move+'. ':'')+e.hint
  return '<button class="jr-contact" type="button" data-act="findings" data-contact="'+e.id+'" aria-label="New enemy · '+esc(e.title)+' · Open Journal">'+art(e)+'<span><small>New enemy &nbsp; / &nbsp; Journal</small><b>'+esc(e.title)+'</b><span>'+esc(tip)+'</span></span><i aria-hidden="true">›</i></button>'
 }).join('')
 if(contactsOnly)return ''
 const e=list[0],n=list.length-1
 const tag=e.section===0?'Story updated':'Journal updated'
 const hint=e.section===1?e.tag:e.section===4?e.tag:'Open the journal'
 return '<button class="jr-find" type="button" data-act="findings">'+art(e)+'<span><small>'+tag+(n?' &nbsp;·&nbsp; +'+n+' more':'')+'</small><b>'+esc(e.title)+'</b><span>'+esc(hint)+'</span></span><i aria-hidden="true">›</i></button>'
}
function open(game,root,flightIds,area=null,entry=null){
 if(root.querySelector('#nf-journal'))return
 const store=game.journal,all=store.pages(),titles=G.notes.titles
 const flight=Array.isArray(flightIds)&&flightIds.length>0
 const ids=flight?priority(flightIds):priority([...store.unread].reverse())
 const byId=new Map(all.map(e=>[e.id,e])),special=ids.map(id=>byId.get(id)).filter(Boolean)
 const dialog=document.createElement('dialog'),previous=document.activeElement
 dialog.id='nf-journal';dialog.setAttribute('aria-labelledby','jr-heading')
 dialog.innerHTML=`<div class="jr-head">
   <div><span class="jr-kicker">BRAVO TWO &nbsp; / &nbsp; OH-CAD${game.hangar.testing?' &nbsp; / &nbsp; TEST':''}</span><h2 id="jr-heading">Journal</h2></div>
   <div class="jr-tools">${game.isTitle&&game.campaign.book.completed()?'<button type="button" data-roster>Passenger list</button>':''}${game.isTitle?'<button type="button" data-opening aria-label="Replay intro">▶ &nbsp; Replay intro</button>':''}<button type="button" data-list="-1" ${special.length?'':'hidden'}>${flight?'This flight':'Unread'} <b>${special.length}</b></button>
   <button type="button" class="jr-close" data-close aria-label="Close journal" autofocus>×</button></div></div>
  <div class="jr-tabs" role="navigation" aria-label="Journal sections">${titles.map((title,i)=>'<button type="button" data-list="'+i+'">'+title+'<sup></sup></button>').join('')}</div>
  <div class="jr-body"><div class="jr-rail"><div class="jr-tally"></div><div class="jr-list"></div></div>
    <article tabindex="0" aria-label="Entry"></article></div>`
 const $=q=>dialog.querySelector(q),article=$('article'),list=$('.jr-list')
 const lastByGroup=new Map()
 let active=null,group=area!=null?3:flight&&special.length?-1:0,rows=[],stop=null,target=null
 const has=(id)=>byId.has(id)
 function sync(){
  store.updateBadge(root)
  for(const a of dialog.querySelectorAll('.jr-tabs button')){
   const i=+a.dataset.list
   a.querySelector('sup').hidden=!all.some(e=>e.section===i&&store.unread.has(e.id))
  }
 }
 function stopClip(){
  stop?.();stop=null
  const b=$('[data-voice]')
  if(b){b.innerHTML='<i aria-hidden="true">▶</i> Play call';b.setAttribute('aria-pressed','false')}
 }
 function play(){
  if(stop){stopClip();return}
  const b=$('[data-voice]')
  if(!b||!active?.clip)return
  game.ui.board.quiet()
  if(!game.sound.enabled){b.textContent='Audio off';return}
  game.sound.init()
  b.innerHTML='<i aria-hidden="true">■</i> Stop call';b.setAttribute('aria-pressed','true')
  stop=G.board.recording(game,null,[active.clip],stopClip)
 }
 function pick(id,focus=false){
  stopClip()
  const e=active=byId.get(id)
  if(!e)return
  store.read(id);sync();lastByGroup.set(group,id)
  for(const b of list.querySelectorAll('button')){
   const on=b.dataset.id===id
   b.setAttribute('aria-current',String(on))
   b.querySelector('sup').hidden=!store.unread.has(b.dataset.id)
   if(on){
    if(focus)b.focus({preventScroll:true})
    b.scrollIntoView({block:'nearest',inline:'nearest'})
   }
  }
  const links=(e.links||[]).filter(has)
  const map=game.isTitle&&e.section===3?'<button data-map type="button">Show on map <span>↗</span></button>':''
  const file=G.manifest.catalog[e.clip]
  const voice=file&&G.transmissions[5]?.[file.clip]
  const extra=e.where?'First contact &nbsp; / &nbsp; '+esc(e.where):e.section===6?'Current loadout':e.section===1?'From the crew album':e.section===3?'Aerial survey':''
  const note=e.quote?'“'+esc(e.hint)+'”':esc(e.hint)
  article.dataset.section=e.section
  article.innerHTML=`<div class="jr-entry">
   <div class="jr-photo">${art(e)}${extra?'<small>'+extra+'</small>':''}</div>
   <div class="jr-heading"><div class="jr-kicker">${esc(e.tag)}</div><h3>${esc(e.title)}</h3>
   ${e.stats.length?'<dl>'+e.stats.map(([name,value])=>'<div><dt>'+esc(name)+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl>':''}</div></div>
   <p>${esc(e.copy)}</p>
   <div class="jr-note${e.quote?' voice':''}">${e.quote?'<small>Radio transcript</small>':'<small>'+(e.section===7?'Eligibility':e.section===1?'Radio note':'Crew note')+'</small>'}
   <span>${note}</span></div>
   ${links.length||voice||map?'<div class="jr-links">'+map+
    (voice?'<button type="button" data-voice aria-pressed="false"><i aria-hidden="true">▶</i> Play call</button>':'')+
    links.map(k=>'<button type="button" data-link="'+esc(k)+'">'+esc(byId.get(k).title)+' <span>↗</span></button>').join('')+'</div>':''}
   ${!store.local?'<p class="jr-warning">Storage unavailable. New notes will last for this session.</p>':''}`
  article.scrollTop=0
 }
 function show(i,id){
  group=i;stopClip()
  rows=i<0?special:all.filter(e=>e.section===i)
  const label=i<0?(flight?'This flight':'Unread'):titles[i]
  for(const tab of dialog.querySelectorAll('[data-list]')){
   tab.setAttribute('aria-pressed',String(group===+tab.dataset.list))
   if(group>=0&&group===+tab.dataset.list)tab.scrollIntoView({block:'nearest',inline:'nearest'})
  }
  const tally=i===7?rows.filter(e=>!e.pending).length+' / '+rows.length:i===3?rows.length+' / '+game.sites.length:rows.length
  $('.jr-tally').innerHTML='<span>'+label+'</span><b>'+tally+'</b>'
  list.innerHTML=rows.map(e=>'<button type="button" data-id="'+esc(e.id)+'">'+art(e)+'<span><b>'+esc(e.title)+'</b><small>'+esc(e.tag)+'</small></span><sup aria-label="Unread"></sup></button>').join('')
  list.scrollTop=0
  if(rows.length){
   pick(id||lastByGroup.get(i)||rows.find(e=>store.unread.has(e.id))?.id||rows[0].id)
  }else{
   sync();active=null
   const info=['','','','Fly over a location or take a call there','Start a mission','Identify a hostile contact in flight'][i]
   article.innerHTML='<div class="jr-empty"><span class="jr-kicker">Field notes</span><h3>'+label+'</h3><p>'+info+' to add your first entry.</p></div>'
  }
 }
 dialog.addEventListener('click',ev=>{
  ev.stopPropagation()
  const b=ev.target.closest('button')
  if(!b)return
  if(b.hasAttribute('data-roster')){target='roster';dialog.close();return}
  if(b.hasAttribute('data-opening')){
   stopClip();dialog.close();game.opening.play()
  }
  else if(b.hasAttribute('data-close'))dialog.close()
  else if(b.hasAttribute('data-voice'))play()
  else if(b.hasAttribute('data-map')){target=active.image[1];dialog.close()}
  else if(b.dataset.list)show(+b.dataset.list)
  else if(b.dataset.id)pick(b.dataset.id)
  else if(has(b.dataset.link))show(byId.get(b.dataset.link).section,b.dataset.link)
 })
 dialog.addEventListener('keydown',e=>{
  e.stopPropagation()
  if(e.ctrlKey||e.altKey||e.metaKey||e.key==='Tab')return
  const dir=e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0
  if(e.key.toLowerCase()==='j'&&!e.repeat){e.preventDefault();dialog.close()}
  if(dir&&active&&e.target!==article){
   e.preventDefault();pick(rows[(rows.indexOf(active)+dir+rows.length)%rows.length].id,true)
  }
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.preventDefault()
   show((group+(e.key==='ArrowRight'?1:-1)+titles.length)%titles.length)
   $('[data-list="'+group+'"]').focus({preventScroll:true})
  }
 })
 dialog.addEventListener('close',()=>{
  stopClip();dialog.remove();store.flush();store.updateBadge(root)
  if(previous?.isConnected)previous.focus({preventScroll:true})
  if(target==='roster')game.action('roster')
  else if(target!=null)game.action('journal-map',target)
 },{once:true})
 root.append(dialog);dialog.showModal();show(group,area!=null?'area-'+area:special.find(e=>e.id===entry)?.id)
}

const css=`
/* Show the first contact before accuracy and medals, including on a loss. */
#nf #nf-modal button.jr-contact{display:flex;box-sizing:border-box;align-items:center;width:100%;margin:12px 0 0;padding:10px;gap:14px;min-height:0;white-space:normal;text-align:left;text-transform:none;text-shadow:none;letter-spacing:0;border:1px solid #e6ad745a;border-left:3px solid #f6bd7f;background:linear-gradient(112deg,#67483a50,#d9926004);color:#f5f6ef;cursor:pointer}
#nf #nf-modal button.jr-contact:is(:hover,:focus-visible){background-color:#b687652a;border-color:#ffc471}
#nf #nf-modal .jr-contact .jr-visual{width:clamp(72px,10vh,99px);background:#10232d}
#nf #nf-modal .jr-contact>span{display:flex;flex-direction:column;flex:1;align-items:flex-start;gap:4px;line-height:1.18}
#nf #nf-modal .jr-contact small{color:#ffd097;font:650 11px/1.26 var(--mono);letter-spacing:.08em;text-transform:uppercase}
#nf #nf-modal .jr-contact b{font:740 21px/1.05 -apple-system,Helvetica,Arial}
#nf #nf-modal .jr-contact>span span{font:500 14px/1.29 -apple-system,Helvetica,Arial;color:#d1dfe2}
#nf #nf-modal .jr-contact>i:last-child{font:400 25px/1 Helvetica,sans-serif;color:#f5c984;margin-left:auto}
#nf #nf-modal .rw-panel:has(.jr-contact) .rw-body{padding-bottom:4px}
#nf #nf-modal .rw-panel .jr-contact{margin-bottom:14px}
@media (max-height:650px),(max-width:980px){
 #nf #nf-modal button.jr-contact{gap:9px;padding:7px;margin:6px 0 0}
 #nf #nf-modal .jr-contact .jr-visual{width:64px}
 #nf #nf-modal .jr-contact b{font-size:17px}
 #nf #nf-modal .jr-contact small{font-size:10px}
 #nf #nf-modal .jr-contact>span span{font-size:12px}
 #nf #nf-modal .rw-panel .jr-contact{margin-bottom:7px}
}
@media (max-height:420px) and (orientation:landscape){
 #nf #nf-modal .rw-panel:has(.jr-contact) .rw-body{padding:5px 0}
 #nf #nf-modal .rw-panel:has(.jr-contact) .rw-picture{width:min(27%,29vh)}
 #nf #nf-modal .rw-panel:has(.jr-contact) .rw-picture b{display:none}
 #nf #nf-modal .rw-panel:has(.jr-contact) .rw-bottom{padding:6px 0}
 #nf #nf-modal .jr-contact>span{gap:2px}
 #nf #nf-modal .jr-contact .jr-visual{width:52px}
}
#nf [data-act="journal"] sup{display:inline-flex;align-items:center;justify-content:center;min-width:19px;height:19px;padding:0 4px;color:#0b1821;background:#ffcd83;font:bold 11px var(--mono);border-radius:11px}
#nf .jr-visual{display:block;position:relative;flex:none;width:100%;aspect-ratio:var(--jr-aspect,1);overflow:hidden;background:#162932}
#nf .jr-visual::before{content:"";position:absolute;inset:0;background:var(--jr-url,none) no-repeat var(--jr-pos,center)/var(--jr-w,100%) auto;transform:scale(1.02)}
#nf .jr-medal,#nf .jr-sign{display:grid;place-items:center;background:radial-gradient(ellipse at 50% 40%,#203f4b,#08141c 79%)}
#nf .jr-medal .nf-ribbon{width:60%;position:relative}
#nf .jr-medal.pending .nf-ribbon{filter:saturate(.34) brightness(.78)}
#nf .jr-sign>.jr-area{position:absolute;inset:0;aspect-ratio:auto;height:100%;opacity:.42}
#nf .jr-sign svg{position:relative;width:55%;height:auto;color:#ffdd99;filter:drop-shadow(0 1px 3px #010811)}
#nf #nf-journal .jr-photo>.jr-sign:has(.jr-area){aspect-ratio:4/3}
#nf #nf-journal .jr-photo>.jr-sign:has(.jr-area) svg{width:34%}
#nf #nf-journal .jr-list .jr-sign .jr-area,#nf .jr-find .jr-sign .jr-area{width:100%;transform:scaleX(1.35)}
#nf .nf-analysis button.jr-find{display:flex;width:100%;text-align:left;justify-content:flex-start;gap:14px;padding:10px 12px 10px 10px;margin-top:12px;background:#a0e3ce0d;border:1px solid #91c7c24f;white-space:normal;min-height:0}
#nf .nf-analysis button.jr-find:hover{background:#96efce14;border-color:#ffc471}
#nf .jr-find .jr-visual{width:58px}
#nf .jr-find>span{display:flex;flex-direction:column;gap:3px;min-width:0}
#nf .jr-find small,#nf #nf-journal .jr-kicker,#nf #nf-journal .jr-tally,#nf #nf-journal dt,#nf #nf-journal .jr-note small,#nf #nf-journal .jr-photo small{color:#a7dfd7;font:650 11px/1.26 var(--mono);text-transform:uppercase;letter-spacing:.085em}
#nf .jr-find>span b{color:#f5f6ef;font-size:17px}
#nf .jr-find>span span{font-size:13px;font-weight:450;line-height:1.28;color:#c5d5da}
#nf .jr-find>i:last-child{font:400 25px/1 Helvetica,sans-serif;color:#f5c984;margin-left:auto}
#nf #nf-journal{--jr-line:#92c4cf36;--jr-gold:#ffcf8a;--jr-muted:#a2b9c3;--jr-blue:#8be2d7;--jr-space:clamp(22px,2.4vw,36px);
 --jr-max:min(96vw,calc(100vw - var(--safe-l) - var(--safe-r) - 16px));width:min(var(--jr-max),1170px);max-width:var(--jr-max);height:min(91dvh,795px);max-height:calc(100dvh - var(--safe-t) - var(--safe-b) - 16px);color-scheme:dark;pointer-events:auto;
 box-sizing:border-box;position:fixed;inset:0;color:#f4f4ec;background:#091822;margin:auto;border:1px solid #4d6973;border-top:2px solid #e8c287;box-shadow:0 24px 96px #000b;padding:0;text-shadow:none;text-transform:none;text-align:left;letter-spacing:0;font:500 15px/1.42 'Helvetica Neue',Helvetica,Arial,sans-serif;overflow:hidden}
#nf #nf-journal[open]{display:flex;flex-direction:column}
#nf #nf-journal *{box-sizing:border-box}
#nf #nf-journal::backdrop{background:#020a10bb;backdrop-filter:blur(8px)}
#nf #nf-journal :focus-visible{outline:2px solid var(--jr-gold);outline-offset:-3px}
#nf #nf-journal :is(h2,h3,p,dl,dd){margin:0}
#nf #nf-journal .jr-head{display:flex;flex:none;justify-content:space-between;align-items:center;padding:20px var(--jr-space) 9px;background:linear-gradient(115deg,#182e38,#08151e)}
#nf #nf-journal .jr-head .jr-kicker{display:block;letter-spacing:.16em;color:var(--jr-gold)}
#nf #nf-journal h2{color:#fff7e6;font-size:36px;line-height:1.1;letter-spacing:-.043em;font-weight:750;margin-top:4px}
#nf #nf-journal .jr-tools{display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:center;gap:22px}
#nf #nf-journal .jr-tools button{border:1px solid var(--jr-line);padding:10px 13px;font-size:13px;font-weight:650;min-height:38px}
#nf #nf-journal .jr-tools [data-opening]{border-color:#e6bc7894;background:#e6bc7818;color:#ffdc9b;white-space:nowrap}
#nf #nf-journal .jr-tools [data-opening]:is(:focus-visible,:hover){background:#ffda92;color:#081822}
#nf #nf-journal .jr-tools b{color:var(--jr-gold);font:700 13px var(--mono)}
#nf #nf-journal .jr-tools button[aria-pressed=true]{border-color:#e4bd7e;color:var(--jr-gold)}
#nf #nf-journal .jr-tools .jr-close{border-color:transparent;font:400 30px/.85 Arial;padding:0;width:40px;height:40px}
#nf #nf-journal .jr-close:hover{border-color:var(--jr-line)}
#nf #nf-journal .jr-tabs{display:flex;align-items:stretch;justify-content:space-between;border-bottom:1px solid var(--jr-line);padding:0 calc(var(--jr-space) - 6px);gap:10px;overflow-x:auto;background:linear-gradient(115deg,#182e38,#08151e);flex:none;touch-action:pan-x;scrollbar-width:none}
#nf #nf-journal .jr-tabs button{position:relative;white-space:nowrap;min-height:52px;color:#b5c8cf;padding:0 clamp(5px,1vw,15px);font-size:15px;line-height:1.2;font-weight:650;border-bottom:3px solid transparent;letter-spacing:-.018em}
#nf #nf-journal .jr-tabs button[aria-pressed=true]{color:var(--jr-gold);border-color:var(--jr-gold)}
#nf #nf-journal .jr-tabs button:hover{color:white}
#nf #nf-journal sup{background:#ffc877;border-radius:50%;width:6px;min-width:6px;height:6px}
#nf #nf-journal .jr-tabs sup{position:absolute;right:2px;top:11px}
#nf #nf-journal .jr-body{display:grid;min-height:0;flex:1;grid-template-columns:clamp(235px,28vw,325px) minmax(0,1fr)}
#nf #nf-journal .jr-rail{display:flex;flex-direction:column;min-height:0;border-right:1px solid var(--jr-line);background:#081620}
#nf #nf-journal .jr-tally{flex:none;padding:17px 20px;display:flex;justify-content:space-between;align-items:center;color:var(--jr-muted);border-bottom:1px solid var(--jr-line)}
#nf #nf-journal .jr-tally b{color:#d6e5e6}
#nf #nf-journal .jr-list,#nf #nf-journal article{overflow-y:auto;overflow-x:hidden;min-width:0;min-height:0;scrollbar-color:#50646c transparent;scrollbar-width:thin;touch-action:pan-y;overscroll-behavior:contain}
#nf #nf-journal .jr-list button{position:relative;min-width:0;width:100%;white-space:normal;justify-content:flex-start;padding:12px 17px;gap:13px;line-height:1.3;text-align:left;border-bottom:1px solid #acc6ca1c}
#nf #nf-journal .jr-list .jr-visual{width:55px}
#nf #nf-journal .jr-list button>span{display:flex;white-space:normal;flex:1;flex-direction:column;min-width:0;gap:3px;overflow-wrap:anywhere}
#nf #nf-journal .jr-list button small{color:var(--jr-muted);font-size:12px}
#nf #nf-journal .jr-list button b{font-size:15px;line-height:1.2;letter-spacing:-.02em;color:#e4efed}
#nf #nf-journal .jr-list button:hover{background:#132834}
#nf #nf-journal .jr-list button[aria-current=true]{background:linear-gradient(90deg,#314349,#172e3b);box-shadow:inset 3px 0 var(--jr-gold)}
#nf #nf-journal .jr-list button[aria-current=true] b{color:#ffe0a6}
#nf #nf-journal .jr-list sup{margin-left:auto}
#nf #nf-journal article{padding:var(--jr-space);background:radial-gradient(ellipse at 2% 0%,#1d3540,transparent 65%),#0c1d27}
#nf #nf-journal .jr-entry{display:grid;grid-template-columns:min(38%,280px) 1fr;align-items:center;gap:clamp(20px,2.3vw,34px);margin-bottom:clamp(16px,2.8vh,29px)}
#nf #nf-journal .jr-photo{display:flex;flex-direction:column;gap:11px;min-width:0}
#nf #nf-journal .jr-photo .jr-visual{box-shadow:0 9px 22px #0003,0 0 0 1px var(--jr-line)}
#nf #nf-journal .jr-photo .jr-faces{transform:rotate(-1.3deg);border:6px solid #dfdac9;border-bottom-width:15px;aspect-ratio:.96;box-shadow:0 9px 29px #03090ec7}
#nf #nf-journal .jr-photo .jr-faces::before{transform:scale(1.059)}
#nf #nf-journal .jr-photo .jr-enemy::after{content:'';position:absolute;inset:0;box-shadow:inset 0 0 0 2px #e8d49f;clip-path:polygon(0 0,14% 0,14% 14%,86% 14%,86% 0,100% 0,100% 14%,86% 14%,86% 86%,100% 86%,100% 100%,86% 100%,86% 86%,14% 86%,14% 100%,0 100%,0 86%,14% 86%,14% 14%,0 14%)}
#nf #nf-journal .jr-photo small{font-size:10px;color:var(--jr-muted);line-height:1.4;overflow-wrap:anywhere}
#nf #nf-journal h3{margin:8px 0 0;font:750 clamp(28px,3.2vw,46px)/1.01 'Helvetica Neue',Helvetica,sans-serif;letter-spacing:-.048em;text-wrap:balance;overflow-wrap:anywhere}
#nf #nf-journal .jr-heading{min-width:0}
#nf #nf-journal .jr-kicker{color:var(--jr-gold)}
#nf #nf-journal dl{margin-top:20px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:17px}
#nf #nf-journal dl>div{border-top:1px solid var(--jr-line);padding:10px 0 9px}
#nf #nf-journal dt{font-size:10px;color:#95afb9}
#nf #nf-journal dd{margin-top:4px;font-size:15px;line-height:1.22;color:#e8f4f2;overflow-wrap:anywhere}
#nf #nf-journal p{font-size:clamp(15px,1.26vw,19px);font-weight:400;line-height:1.48;text-wrap:pretty;letter-spacing:-.011em;color:#dce7e9;max-width:74ch}
#nf #nf-journal .jr-note{display:flex;align-items:start;gap:18px;margin-top:20px;padding:15px 19px;background:#0a141e85;border-left:2px solid #75c4bb;color:#f0f3f1;font-size:clamp(14px,1.15vw,17px)}
#nf #nf-journal .jr-note small{flex:none;padding-top:4px}
#nf #nf-journal .jr-note.voice{border-color:#ffce85;font:500 18px/1.42 system-ui,sans-serif;color:#f7d8a8}
#nf #nf-journal .jr-links{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px}
#nf #nf-journal .jr-links button{border:1px solid var(--jr-line);padding:10px 15px;font-size:13px;font-weight:650;min-height:38px;line-height:1.2}
#nf #nf-journal .jr-links span{color:var(--jr-blue)}
#nf #nf-journal [data-voice],#nf #nf-journal [data-map]{color:var(--jr-gold)}
#nf #nf-journal [data-voice] i{font-style:normal;font-size:11px}
#nf #nf-journal .jr-empty{margin-top:10%}
#nf #nf-journal .jr-empty p{margin-top:20px}
#nf #nf-journal .jr-warning{font:12px var(--mono);margin-top:18px;color:#ffd9ac}
@media(max-height:780px),(max-width:970px){
 #nf #nf-journal{--jr-space:20px;height:94dvh}
 #nf #nf-journal .jr-head{padding:10px 20px 4px}
 #nf #nf-journal h2{font-size:27px}
 #nf #nf-journal .jr-tabs{gap:4px;padding:0 12px}
 #nf #nf-journal .jr-tabs button{min-height:43px;padding:0 8px;font-size:13px}
 #nf #nf-journal .jr-tabs sup{width:5px;height:5px;min-width:5px;right:1px;top:7px}
 #nf #nf-journal .jr-list button{padding:11px 13px;gap:10px}
 #nf #nf-journal .jr-list button b{font-size:14px}
 #nf #nf-journal .jr-list .jr-visual{width:45px}
 #nf #nf-journal h3{font-size:clamp(23px,3vw,34px);margin-top:5px}
 #nf #nf-journal .jr-tally{padding:11px 14px}
 #nf #nf-journal dl{margin-top:12px}
 #nf #nf-journal dl>div{padding:7px 0}
 #nf #nf-journal dd{font-size:13px}
 #nf #nf-journal p{font-size:15px}
 #nf #nf-journal .jr-note{margin-top:12px;padding:12px;font-size:14px}
 #nf #nf-journal .jr-links{margin-top:12px}
 #nf #nf-journal .jr-entry{margin-bottom:16px;grid-template-columns:min(38%,235px) 1fr}
 #nf #nf-modal .nf-analysis button.jr-find{padding:7px 9px;margin:6px 0 0;gap:10px}
 #nf .jr-find .jr-visual{width:45px}
 #nf .jr-find small{font-size:10px}
 #nf .jr-find>span b{font-size:15px}
 #nf .jr-find>span span{font-size:12px}
}
@media(max-width:850px){
 #nf .nf-foot .nf-row{gap:12px}
 #nf .nf-foot .nf-record{display:none}
}
@media(max-width:740px),(max-height:490px){
 #nf #nf-journal{--jr-space:12px;--jr-max:calc(100vw - var(--safe-r) - var(--safe-l) - 12px);max-height:calc(100dvh - var(--safe-t) - var(--safe-b) - 8px);height:99dvh}
 #nf #nf-journal .jr-head{padding:3px 12px 0}
 #nf #nf-journal h2{font-size:22px;margin-top:0}
 #nf #nf-journal .jr-tools{gap:8px}
 #nf #nf-journal .jr-tools button{min-height:31px;height:31px;padding:6px 10px;font-size:12px}
 #nf #nf-journal .jr-tools .jr-close{width:32px;height:32px;font-size:25px;padding:0}
 #nf #nf-journal .jr-head .jr-kicker{display:none}
 #nf #nf-journal .jr-tabs{gap:0;padding:0 6px}
 #nf #nf-journal .jr-tabs button{font-size:clamp(10px,1.95vw,13px);padding:0 5px;min-height:34px;border-bottom-width:2px}
 #nf #nf-journal .jr-tabs sup{top:3px;right:1px;width:4px;height:4px;min-width:4px}
 #nf #nf-journal .jr-body{grid-template-columns:clamp(142px,26vw,228px) minmax(0,1fr)}
 #nf #nf-journal .jr-list button{gap:8px;padding:7px 9px;min-height:49px}
 #nf #nf-journal .jr-list button small{font-size:10px;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}
 #nf #nf-journal .jr-list button b{font-size:12px}
 #nf #nf-journal .jr-list .jr-visual{width:34px}
 #nf #nf-journal .jr-tally{padding:7px 10px;font-size:9px}
 #nf #nf-journal .jr-kicker,#nf #nf-journal .jr-photo small,#nf #nf-journal dt,#nf #nf-journal .jr-note small{font-size:9px;letter-spacing:.04em}
 #nf #nf-journal .jr-entry{margin-bottom:8px;gap:13px;grid-template-columns:min(33%,160px) 1fr}
 #nf #nf-journal .jr-photo{gap:6px}
 #nf #nf-journal .jr-photo .jr-faces{border-width:3px;border-bottom-width:7px}
 #nf #nf-journal h3{font-size:22px}
 #nf #nf-journal dl{margin-top:7px;column-gap:8px}
 #nf #nf-journal dl>div{padding:4px 0}
 #nf #nf-journal dd{font-size:12px;line-height:1.13;margin-top:2px}
 #nf #nf-journal p{font-size:13px;line-height:1.34}
 #nf #nf-journal .jr-note,#nf #nf-journal .jr-note.voice{font-size:13px;line-height:1.3;gap:9px;margin-top:9px;padding:8px 10px}
 #nf #nf-journal .jr-note small{padding-top:2px}
 #nf #nf-journal .jr-links{margin-top:9px}
 #nf #nf-journal .jr-links button{min-height:34px;padding:7px 12px;font-size:12px}
 #nf .jr-find .jr-visual{width:40px}
}
@media(max-width:640px){
 #nf #nf-intro .nf-foot>.nf-row:first-child{gap:7px;justify-content:space-between}
 #nf #nf-intro .nf-foot button{font-size:11px}
 #nf #nf-intro .nf-foot .nf-reference{gap:4px;padding:0 6px}
 #nf #nf-intro .nf-foot button svg{width:16px}
}
@media(max-width:530px){
 #nf #nf-intro .nf-foot button svg{display:none}
 #nf #nf-intro .nf-foot .nf-row{flex-wrap:wrap}
 #nf #nf-journal .jr-body{grid-template-columns:1fr;grid-template-rows:auto minmax(0,1fr)}
 #nf #nf-journal .jr-tally{display:none}
 #nf #nf-journal .jr-list{display:flex;flex-direction:row;overflow-x:auto;touch-action:pan-x}
 #nf #nf-journal .jr-list button{flex:none;width:163px}
 #nf #nf-journal .jr-tabs button{font-size:12px;padding:0 7px}
}
`
G.journal={create:journal,open,findings,css}
})(window.Nightfall ||= {})
