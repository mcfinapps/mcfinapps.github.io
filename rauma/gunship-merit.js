// Nightfall after-action reports. Each live round can score at most one
// contact and one friendly incident, even as the pressure front expands.
// A victim's final heat source gets the kill when two ground fires overlap.
;(function(G){
'use strict'
const count=n=>Number.isFinite(n)&&n>0?Math.floor(n):0
const add=(rows,key)=>rows.reduce((n,r)=>n+count(r[key]),0)
const fmt=n=>n==null?'—':n.toFixed(1)
const accuracy=(touches,shots)=>shots?Math.round(touches/shots*100)+'%':'—'
const key='nightfall.medals.1'
function shot(gun){
 gun.fired++
 return {gun,contact:false,unsafe:false,kills:0}
}
function contact(trace,kill=false,type=-1){
 if(!trace||trace.gun.sealed)return
 const g=trace.gun
 if(!trace.contact){trace.contact=true;g.contacts++}
 if(kill){
  g.kills++
  g.best=Math.max(g.best,++trace.kills)
  if(type===8)g.giants++
 }
}
function friendly(trace,damage=0){
 if(!trace||trace.gun.sealed)return
 const g=trace.gun
 if(!trace.unsafe){trace.unsafe=true;g.unsafe++}
 g.postDamage+=damage
}
function gun(){return {contacts:0,kills:0,giants:0,fired:0,unsafe:0,postDamage:0,best:0}}
function complete(r,game){
 const stats=game.stats,h=game.swarm.hunt
 for(const g of r.guns){
  // Fronts from the previous mission may still be fading out in patrol.
  Object.defineProperty(g,'sealed',{value:true})
  g.postDamage=+g.postDamage.toFixed(5)
 }
 r.shooting=true
 r.contacts=add(r.guns,'contacts')
 r.direct=add(r.guns,'kills')
 r.postDamage=+r.guns.reduce((a,g)=>a+g.postDamage,0).toFixed(4)
 r.unsafe=add(r.guns,'unsafe')
 r.best=Math.max(0,...r.guns.map(g=>g.best))
 r.roundsPerKill=r.direct?+(r.shots/r.direct).toFixed(2):null
 r.accuracy=r.shots?+(100*r.contacts/r.shots).toFixed(2):null
 r.giants=add(r.guns,'giants')
 r.nests=stats.nests||0
 r.structures=stats.structures||0
 r.bridges=stats.bridges||0
 r.vehicles=stats.vehicles||0
 r.drowned=stats.drowned||0
 r.other=Math.max(0,r.kills-r.direct-(r.assisted||0))
 if(h)r.hunt={mode:h.mode,total:h.total,cleared:h.cleared??r.kills,across:h.across,closed:h.closed,
  quota:h.quota,targets:h.targets.length,clean:h.clean,name:h.name,grade:h.grade()}
}
// Names drawn from the Finnish and US orders. These criteria and designs
// belong to this fictional campaign. They never affect a mission's pay.
// Count the force on this flight, including defenders' kills. A loadout,
// headcount after an airlift, or a hunt with no post is not a defence.
const stand=r=>!r.hunt&&r.posts.length>0&&r.kills>=100
const honours=[
 ['air','US','Air Medal','Score 50 kills with your guns in one flight.',r=>r.direct>=50],
 ['light','FI','Medal of Merit, 1st Class','Evacuate three people and lose nobody on the rescue team.',r=>r.rescued>=3&&!r.teamLost],
 ['guard','FI','Medal of Liberty, 2nd Class','Hold a position through a full defence without a breach or loss.',r=>r.posts.length&&!r.breaches&&!r.lost],
 ['bronze','US','Bronze Star Medal','Stop ten infected with a single round.',r=>r.best>=10],
 ['cut','US','Air and Space Commendation Medal','Close every span before a third of the pack crosses.',r=>r.hunt?.mode==='cut'&&r.hunt.clean],
 ['line','FI','Medal of Liberty, 1st Class','Hold all positions in a multi-site defence with ten people still inside.',r=>r.posts.length>=2&&r.posts.every(p=>p.left)&&r.people>=10],
 ['silver','US','Silver Star Medal','Kill Big Boy with your guns and keep every post occupied.',r=>r.giants>0&&r.posts.length&&r.posts.every(p=>p.left)],
 ['aim','US','Aerial Achievement Medal','Hit targets with at least 55% of 40 or more rounds.',r=>r.shots>=40&&r.contacts>=r.shots*.55],
 ['crew','FI','Medal of Merit in Gold','Credit at least five kills to each gun.',r=>r.guns.length===3&&r.guns.every(g=>g.kills>=5)],
 ['flying','US','Distinguished Flying Cross','Score 75 gun kills using at most two rounds per kill.',r=>r.direct>=75&&r.shots<=r.direct*2],
 ['nest','FI','Cross of Liberty, 4th Class','Destroy every nest on a search mission and clear all infected.',r=>r.hunt?.mode==='nest'&&r.hunt.clean],
 ['liberty','FI','Cross of Liberty, 3rd Class','Silence all three galleries and keep the tower standing on Flight 30.',r=>r.id==='M12'&&r.nests===3],
 ['kuhlmey','FI','Kuhlmey Field Medal','Air superiority. Stop at least 60 infected with your guns, account for 90% of kills and allow no breaches.',r=>r.direct>=60&&r.direct*10>=r.kills*9&&!r.breaches],
 ['white','FI','White Death','Hit with at least 85% of 30 or more rounds. No round may hit a friendly.',r=>r.shots>=30&&r.contacts*100>=85*r.shots&&!r.unsafe],
 ['tali','FI','Tali–Ihantala Iron Cross','Hold every post in a defence with 100 or more kills and at least two people still inside.',r=>stand(r)&&r.people>=2&&r.posts.every(p=>p.left>0)],
 ['kollaa','FI','Kollaa kestää Purple Heart','Win a defence with 100 or more kills and just one person left across all posts.',r=>stand(r)&&r.people===1&&add(r.posts,'left')===1]
].map(([id,country,name,detail,test],index)=>({id,country,name,detail,test,index}))
const byId=new Map(honours.map(m=>[m.id,m]))
function medals(open){
 const memory=[{},{}],local=[true,true]
 function read(test){
  const i=+!!test
  if(local[i])try{
   const stored=JSON.parse(open().getItem(key+(i?'.test':''))||'{}')
   for(const m of honours){
    const row=stored?.[m.id]
    if(row&&Number.isFinite(row.at)&&count(row.times))memory[i][m.id]={at:row.at,times:count(row.times)}
   }
  }catch{local[i]=false}
  return memory[i]
 }
 function record(r){
  const i=+!!r.testing
  r.decorations=[];r.issued=[]
  if(r.result!=='won'||r.friendly||!r.shooting||!r.shots)return
  const rows=read(r.testing)
  for(const m of honours)if(m.test(r)){
   r.decorations.push(m.id)
   if(!rows[m.id]){rows[m.id]={at:r.at,times:0};r.issued.push(m.id)}
   rows[m.id].times++
  }
  if(r.decorations.length&&local[i])try{open().setItem(key+(i?'.test':''),JSON.stringify(rows))}catch{local[i]=false}
 }
 return {read,record,saved:test=>local[+!!test]}
}
function victory(r){
 const h=r.hunt,parts=[]
 if(h){
  if(h.mode==='nest'&&!h.total)return {title:h.grade,text:'Both nests sealed. The road is clear for the ambulance.'}
  const aim=h.mode==='sweep'?'':h.closed+' '+(h.mode==='cut'?(h.closed===1?'span closed':'spans closed'):(h.closed===1?'nest sealed':'nests sealed'))+'. '
  return {title:h.grade,text:aim+h.cleared+' of '+h.total+' infected cleared.'+(h.mode==='cut'?' '+h.across+' crossed before the route closed.':'')}
 }
 const held=r.posts.filter(p=>p.left)
 if(r.id==='M01')parts.push(r.people+' people survived at the library. You needed eight.')
 else if(r.id==='M05')parts.push('Van 6 delivered the supplies.')
 else if(r.id==='F17')parts.push('Tern delivered the ledger to the coast station.')
 else if(r.id==='F28')parts.push('Bus six reached the quay with passengers aboard.')
 else if(r.tern)parts.push(r.returned+' of 4 from Tern reached the pickup with the objective.')
 else if(r.id==='M11')parts.push('Aava and the quay held until boarding was complete.')
 else if(r.id==='M12')parts.push('All three galleries fell silent. The tower held and Aava cleared the harbour.')
 else if(held.length)parts.push(held.length===r.posts.length&&held.length>1?held.length===2?(r.id==='M06'?'Both banks held.':'Both positions held.'):'All '+held.length+' positions held.':held.map(p=>p.name).join(' and ')+' held through the last wave.')
 if(r.reinforced)parts.push(r.reinforced===1?'One reinforcement reached shelter.':r.reinforced+' reinforcements made it inside.')
 if(r.rescued)parts.push(r.rescued+' evacuated safely.')
 if(!parts.length)parts.push('The last wave was cleared.')
 return {title:'Mission complete',text:parts.join(' ')}
}
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const pad=v=>String(v).padStart(2,'0')
function ribbon(m){
 if(m.index>=12){
  // The eagle is wider than the crosses. Use the actual suspension
  // centres on the 1983 × 793 sheet so its wings survive at small sizes.
  const x=[275,767,1251,1736][m.index-12]
  return '<i class="nf-ribbon nf-field" style="background-position:'+((x-255)/(1983-510)*100)+'% 50%" aria-hidden="true"></i>'
 }
 // Native sheet 1254 square. Each sprite is framed in a 256 × 392 window.
 const x=[180,478,774,1075][m.index%4],y=[214,614,1018][Math.floor(m.index/4)]
 return '<i class="nf-ribbon" style="background-position:'+((x-128)/998*100)+'% '+((y-196)/862*100)+'%" aria-hidden="true"></i>'
}
function decorated(r,full=false){
 const awards=(Array.isArray(r.decorations)?r.decorations:[]).slice(0,honours.length).map(id=>byId.get(id)).filter(Boolean)
 if(!awards.length)return ''
 const first=awards.find(m=>r.issued?.includes(m.id))||awards[0]
 if(!full)return '<button type="button" class="nf-issued" data-act="medals" aria-label="View medals">'+
  '<span class="nf-medalArt">'+awards.slice(0,3).map(ribbon).join('')+'</span><span class="nf-citation"><small>'+
  (r.issued?.length?'New decoration':'Commended')+(awards.length>1?' · '+awards.length+' medals':'')+'</small><strong>'+first.name+(awards.length>1?' +'+(awards.length-1):'')+
  '</strong><span>'+first.detail+'</span></span><b>›</b></button>'
 return '<div class="nf-cites">'+awards.map(m=>'<div class="nf-issued">'+ribbon(m)+'<span class="nf-citation"><small>'+m.country+' · '+
  (r.issued?.includes(m.id)?'First award':'Repeat award')+'</small><strong>'+m.name+'</strong><span>'+m.detail+'</span></span></div>').join('')+'</div>'
}
function portfolio(r,book){
 const rows=book.read(!!r.testing),n=Object.keys(rows).length
 const entries=honours.map(m=>{
  const record=rows[m.id]
  return '<div class="nf-honour'+(record?'':' pending')+'">'+ribbon(m)+'<div class="nf-citation"><small>'+m.country+' · '+
   (record?'Awarded ×'+record.times:'Not earned')+'</small><strong>'+m.name+'</strong><span>'+m.detail+'</span></div></div>'
 })
 return '<div class="nf-mono">'+(r.testing?'Test hangar':'Aircrew')+' &nbsp; / &nbsp; '+n+' of '+entries.length+'</div>'+
  '<h2>Decorations</h2><p>Complete a mission without a friendly fire casualty to qualify. Each medal has one more requirement.</p>'+
  '<div class="nf-honours">'+entries.join('')+'</div><div class="nf-explain">Nightfall decorations include fictional field awards. Designs and criteria belong to the game.'+
  (book.saved(!!r.testing)?'':' Storage unavailable. Awards are kept for this session.')+'</div>'
}
function numbers(r,full=false,learned=''){
 if(!r?.shooting)return ''
 const contact=learned&&r.learned?.some(id=>id.startsWith('enemy-'))
 const shot=count(r.shots),kills=count(r.direct),touch=Math.min(shot,count(r.contacts)),damage=count(r.unsafe),ff=count(r.friendly)
 const weapons=r.guns.map((g,i)=>{
  const n=count(g.shots),t=Math.min(n,count(g.contacts)),kills=count(g.kills)
  // Misses count in the denominator. The best shot includes delayed kills
  // credited to that shell, but never kills by shelter defenders.
  const value=!n?'—':i===0?accuracy(t,n)+' hits':(kills/n).toFixed(2)+' kills/shot'
  const best=n&&Number.isFinite(g.best)?count(g.best):'—'
  return '<div class="nf-fireline'+(n?'':' idle')+'"><b>'+esc(g.name)+'</b><span>'+n+'</span><span>'+kills+'</span>'+
   '<b>'+value+'</b><span>'+best+'</span></div>'
 }).join('')
 const when=count(r.duration)
 const stat='<div class="nf-score"><span class="nf-stat"><strong>'+kills+'</strong>Gun kills</span>'+
  '<span class="nf-stat"><strong>'+fmt(kills?shot/kills:null)+'</strong>Rounds / kill</span>'+
  '<span class="nf-stat'+(ff||damage?' harm':'')+'"><strong>'+ff+'</strong>Friendly KIA</span></div>'
 const details='<div class="nf-fired"><div class="nf-fireline nf-firekey"><span>Gun</span><span>Fired</span><span>Kills</span><span>Efficiency</span><span title="Most kills from one shot">Best shot</span></div>'+weapons+'</div>'
 const damageText=damage?damage+' round'+(damage===1?'':'s')+' hit friendlies':ff?'Friendly losses':'No friendly hits'
 const report='<div class="nf-mini"><span>'+count(r.assisted)+' defender kills</span><span>'+count(r.other)+' other</span><span'+(damage||ff?' class="harm"':'')+'>'+damageText+'</span></div>'
 return '<section class="nf-analysis'+(full?' detail':'')+'" aria-label="After action"><div class="nf-actionheading"><span>'+(r.testing?'Test flight':'After action')+'</span>'+
  '<span>'+pad(Math.floor(when/60))+':'+pad(when%60)+'</span></div>'+
  (contact?learned:'')+'<div class="nf-statline"><div class="nf-dial" style="--pct:'+(shot?100*touch/shot:0)+'%"><div><strong>'+accuracy(touch,shot)+'</strong><span>Accuracy</span></div></div>'+stat+'</div>'+
  details+report+(contact?'':learned)+(!full&&r.result==='won'&&r.id?'<div class="nf-why">'+esc(r.summary.text)+'</div>':'')+(!full?decorated(r):'')+'</section>'
}
function breakdown(r){
 if(!r.shooting)return ''
 const other=[['Best shot',count(r.best)+(r.best===1?' kill':' kills')],...(r.hunt?
  [['Mission kills',count(r.hunt.cleared)],['Other infected',count(r.kills-r.hunt.cleared)]]:
  [['Losses',count(r.lost)],['Rescued',count(r.rescued)],['Breaches',count(r.breaches)],['Reinforcements',count(r.reinforced)]]),...r.posts.filter(h=>h.friendlyDamage>0).map(h=>[esc(h.name)+' damage from our fire',Math.max(.1,Math.round(h.friendlyDamage*1000)/10)+'%']),
  ['Structures',count(r.structures)],['Vehicles',count(r.vehicles)],['Spans',count(r.bridges)]]
 return '<div class="nf-table">'+other.map(([title,n])=>'<span>'+title+' <b>'+n+'</b></span>').join('')+'</div>'+
  '<div class="nf-explain">A round counts once if it hits infected or damages a mission target. Each gun gets its own kills, including burns. Other kills include chain reactions and drownings. Friendly KIA includes losses from fuel blasts.</div>'+
  decorated(r,true)
}
function timeline(r){
 if(!r.events.length)return '<p>No recorded events for this flight.</p>'
 const waves=r.events.filter(e=>e.key==='wave')
 if(!waves.length)return ''
 const levels=waves.map((start,i)=>{
  const finish=waves[i+1]||r
  const delta=k=>Math.max(0,count(finish[k])-count(start[k]))
  return {wave:count(start.wave),kills:delta('kills'),lost:delta('lost'),shots:delta('shots')}
 })
 const max=Math.max(1,...levels.map(v=>v.kills))
 return '<div class="nf-wavebars"><div><b>Wave</b><span></span><b>Kills</b><b>Lost</b><b>Fired</b></div>'+
  levels.map(x=>'<div><b>'+pad(x.wave)+'</b><i><span style="width:'+x.kills/max*100+'%"></span></i><b>'+x.kills+'</b><b class="'+(x.lost?'harm':'')+'">'+x.lost+'</b><b>'+x.shots+'</b></div>').join('')+'</div>'
}const css=`
#nf .nf-after{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(375px,1fr);align-items:center;gap:clamp(28px,5vw,110px);width:min(100%,1530px);margin:auto}
#nf .nf-after .mf-stack{max-width:100%}
#nf .nf-after .mf-stack h2{font-size:clamp(35px,min(5vw,8vh),75px)}
#nf #nf-modal.mf-reel .nf-after{display:block;width:100%}
#nf #nf-modal.mf-reel .nf-after .nf-analysis{display:none}
#nf .nf-analysis{--c:#95dfd1;--hint:#a5bdc4;--dim:#a7c7cf2a;width:100%;max-width:565px;justify-self:end;padding:clamp(16px,1.65vw,32px);font:500 14px/1.26 Helvetica,Arial,sans-serif;color:#f6f7ef;border:1px solid #a6cacb44;border-top:2px solid #9edcd2;box-shadow:0 12px 42px #04101a4a;background:linear-gradient(130deg,#142c36fa,#081620f5 75%);text-shadow:none;text-align:left}
#nf .nf-analysis.detail{padding:0;max-width:none;background:none;box-shadow:none;border:0;margin:20px 0 0}
#nf .nf-actionheading,#nf .nf-stat,#nf .nf-dial span,#nf .nf-firekey,#nf .nf-citation small{font:650 clamp(10px,.82vw,13px)/1.2 var(--mono);letter-spacing:.085em;text-transform:uppercase;color:var(--hint)}
#nf .nf-actionheading{color:#f3cd93;display:flex;justify-content:space-between}
#nf .nf-statline{display:flex;align-items:center;margin:clamp(14px,2.1vh,28px) 0;gap:clamp(10px,1.3vw,20px)}
#nf .nf-score{flex:1;display:grid;grid-template-columns:.92fr 1.05fr 1fr;gap:3px}
#nf .nf-stat{display:flex;flex-direction:column;align-items:center;text-align:center;letter-spacing:.012em;font-size:clamp(9px,.73vw,12px);white-space:nowrap;gap:6px}
#nf .nf-stat strong,#nf .nf-dial strong{font:700 clamp(23px,2.04vw,34px)/1 Helvetica,Arial,sans-serif;letter-spacing:-.04em;color:#f5f6ef}
#nf .nf-dial{width:clamp(76px,6.8vw,112px);aspect-ratio:1;border-radius:50%;padding:5px;background:conic-gradient(var(--c) var(--pct),#395460 0);flex-shrink:0}
#nf .nf-dial>div{height:100%;border-radius:50%;background:#10232d;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:4px}
#nf .nf-dial span{font-size:clamp(8px,.58vw,10px);letter-spacing:.015em}
#nf .nf-dial strong{color:var(--c);font-size:clamp(20px,1.63vw,29px)}
#nf .nf-fireline{display:grid;grid-template-columns:1.25fr .88fr .89fr 2.45fr 1fr;gap:5px;text-align:right;align-items:center;border-bottom:1px solid var(--dim);padding:10px 0;font:600 clamp(12px,.95vw,15px)/1.2 var(--mono);font-variant-numeric:tabular-nums}
#nf .nf-fireline>:first-child{text-align:left;white-space:nowrap}#nf .nf-fireline>:nth-child(4){color:var(--c)}
#nf .nf-fireline>:nth-child(4){letter-spacing:0}
#nf .nf-fireline.idle{opacity:.55}
#nf .nf-firekey,#nf .nf-firekey>:nth-child(4){color:var(--hint);font-size:clamp(10px,.8vw,12px)}
#nf .nf-mini{display:flex;gap:4px 12px;flex-wrap:wrap;justify-content:space-between;color:#bad0d5;font-size:clamp(12px,.87vw,14px);padding-top:12px}
#nf .nf-mini>span:last-child{color:var(--c)}
#nf .nf-analysis .harm,#nf .nf-analysis .harm strong,#nf-log .nf-wavebars .harm{color:#ff9878}
#nf .nf-ribbon{display:block;flex-shrink:0;aspect-ratio:256/392;align-self:center;width:47px;background-image:url('nightfall-medals.jpg');background-size:489.84375% auto;background-repeat:no-repeat;mix-blend-mode:screen}
#nf .nf-honour,#nf .nf-issued,#nf button.nf-issued{display:flex;align-items:center;justify-content:flex-start;gap:14px;text-align:left;min-width:0;background:#102732;color:#f7f5ea;border:1px solid #36525e;padding:12px 15px}
#nf button.nf-issued{margin-top:16px;border-color:#ffc87750;background:linear-gradient(120deg,#302c24ab,#c9a56d13);width:100%;transition:border-color .15s,background .15s}
#nf button.nf-issued:hover,#nf button.nf-issued:focus-visible{border-color:#ffe5a0;background-color:#362f26}
#nf .nf-issued>b{margin-left:auto;color:#f6d69d;font-size:25px}
#nf .nf-medalArt{display:flex;gap:3px}
#nf .nf-why{font:500 14px/1.35 Helvetica,Arial,sans-serif;color:#dce7e6;border-top:1px solid var(--dim);margin-top:13px;padding-top:12px}
#nf .nf-mini>span.harm:last-child{color:#ff9878}
#nf .nf-ribbon.nf-field{background-image:url('nightfall-decorations.jpg');background-size:388.824% auto}
#nf .nf-medalArt .nf-ribbon:has(~.nf-ribbon),#nf .nf-medalArt .nf-ribbon~.nf-ribbon{width:33px}
#nf .nf-citation{display:flex;flex-direction:column;align-items:flex-start;gap:4px;line-height:1.23}
#nf .nf-citation small{font-size:10px;color:#ffcf88}
#nf .nf-citation strong{color:#fff7e9;font:700 clamp(14px,1.1vw,18px)/1.06 Helvetica,Arial,sans-serif;letter-spacing:-.015em}
#nf .nf-citation>span{font:500 13px/1.26 Helvetica,Arial,sans-serif;color:#c1d3d9}
#nf .nf-honours,#nf .nf-cites{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:12px 0 16px}
#nf .nf-honour.pending{background:#0b1c25;border-color:#adcada25}
#nf .nf-honour.pending small{color:#92adb9}
#nf .nf-honour.pending .nf-ribbon{filter:saturate(.07) brightness(.77)}
#nf #nf-log .nf-logtabs{display:flex;align-items:center;gap:24px;padding:0 24px;border-bottom:1px solid var(--line);flex-shrink:0}
#nf #nf-log .nf-logtabs button{padding:0 1px;min-height:40px;height:auto;color:#b1c5cf;border:0;border-bottom:2px solid transparent;background:none}
#nf #nf-log .nf-logtabs button[aria-pressed=true]{border-bottom-color:#ffd795;color:#ffd795}
#nf #nf-log .nf-logtabs button:hover{color:white}
#nf-log .nf-explain{color:#abc3c9;font:500 13px/1.4 Helvetica,Arial,sans-serif;margin:12px 0}
#nf-log .nf-wavebars{margin:18px 0 22px}
#nf-log .nf-wavebars>div{display:grid;grid-template-columns:46px 1fr repeat(3,55px);align-items:center;font:600 13px/1.35 var(--mono);text-align:right;padding:5px 0;border-bottom:1px solid var(--line)}
#nf-log .nf-wavebars>div:first-child{color:#a7bcc3;text-transform:uppercase;font-size:11px;letter-spacing:.03em}
#nf-log .nf-wavebars b:first-child{text-align:left}
#nf-log .nf-wavebars i{height:6px;background:#223b45}
#nf-log .nf-wavebars i span{display:block;height:100%;background:#8bd5c8}
#nf #nf-modal .nf-panel.nf-postflight{width:min(100%,1100px);display:grid;grid-template-columns:minmax(0,1.1fr) minmax(355px,1fr);align-items:center;gap:clamp(20px,2.7vw,34px)}
#nf .nf-postflight .nf-analysis{padding:16px;background:#07161c80;box-shadow:none}
#nf .nf-postflight .nf-notes{margin:10px 0}
#nf .nf-postflight .nf-log-link{margin:4px 0;display:inline-flex}
#nf .nf-postflight .nf-controls{flex-wrap:wrap}
@media(max-width:1080px),(max-height:670px){
 #nf .nf-after{gap:20px;grid-template-columns:minmax(0,1.25fr) minmax(315px,1fr)}
 #nf .nf-after .mf-stack h2{font-size:clamp(26px,3.8vw,44px)}
 #nf .nf-analysis{padding:14px}
 #nf .nf-fireline{padding:7px 0}
 #nf .nf-mini{padding-top:9px}
 #nf .nf-statline{margin:12px 0;gap:7px}
 #nf .nf-stat,#nf .nf-dial span{font-size:9px}
 #nf .nf-dial{width:72px;padding:4px}
 #nf #nf-modal .nf-panel.nf-postflight{gap:16px;padding:16px;grid-template-columns:minmax(0,1fr) minmax(330px,1fr)}
 #nf .nf-postflight .nf-analysis{padding:11px}
 #nf button.nf-issued{margin-top:10px;padding:7px 11px;gap:8px}
 #nf .nf-medalArt .nf-ribbon{width:35px}
}
@media(max-height:550px){
 #nf #nf-modal.mf-open .mf-wrap:has(.nf-after) .mf-source:not(:has(.mf-warning)){display:none}
 #nf #nf-modal.mf-open .mf-fill:has(.nf-after){padding:4px 0 7px}
 #nf #nf-modal.mf-open .nf-after .mf-stack{gap:6px}
 #nf #nf-modal.mf-open .nf-after .mf-stack h2{font-size:clamp(23px,3vw,34px);line-height:1}
 #nf #nf-modal.mf-open .nf-after .mf-stack p{font-size:13px;line-height:1.26}
 #nf #nf-modal.mf-open .nf-after .mf-stack .mf-note{line-height:1.18}
 #nf #nf-modal.mf-open .nf-after .mf-label{font-size:10px;letter-spacing:.045em}
 #nf #nf-modal.mf-open .nf-after .mf-row{gap:6px}
 #nf #nf-modal.mf-open .nf-after .mf-player .mf-comms{min-height:33px;padding:2px 0 2px 8px}
 #nf .nf-why{font-size:12px;line-height:1.16;padding-top:5px;margin-top:6px}
}
@media(max-height:500px){
 #nf .nf-analysis{padding:10px 12px}
 #nf .nf-actionheading{font-size:10px}
 #nf .nf-dial{width:63px}
 #nf .nf-fireline{padding:5px 0}
 #nf .nf-statline{margin:7px 0}
 #nf .nf-mini{font-size:11px;gap:3px 6px}
 #nf button.nf-issued .nf-citation>span{display:none}
 #nf #nf-log .nf-logtabs button{min-height:32px}
 #nf #nf-modal .nf-medalArt .nf-ribbon{width:26px}
 #nf .nf-why{display:none}
 #nf .nf-postflight .nf-notes{margin:4px 0;font-size:12px}
 #nf #nf-modal .nf-panel.nf-postflight{padding:10px 14px;align-items:start}
 #nf #nf-modal .nf-panel.nf-postflight>div>p{margin:5px 0;font-size:13px;line-height:1.28}
 #nf #nf-modal .nf-panel.nf-postflight h2{margin:4px 0;font-size:26px}
 #nf #nf-modal .nf-panel.nf-postflight .nf-results{margin:8px 0}
 #nf #nf-modal .nf-panel.nf-postflight .nf-controls{margin-top:7px}
 #nf #nf-modal .nf-panel.nf-postflight button:not(.nf-log-link,.nf-issued){min-height:36px;padding:7px 12px}
}
@media(max-width:739px){
 #nf .nf-after,#nf #nf-modal .nf-panel.nf-postflight{grid-template-columns:1fr}
 #nf .nf-analysis{max-width:none}
 #nf .nf-after .mf-stack{width:100%}
}
@media(max-width:670px){#nf .nf-honours,#nf .nf-cites{grid-template-columns:1fr}#nf .nf-ribbon{width:36px}}
@media(max-width:412px){#nf .nf-stat{white-space:normal}#nf .nf-dial{width:60px}#nf .nf-fireline{font-size:10px}#nf #nf-log .nf-logtabs{padding:0 12px;gap:13px}}
`
G.merit={shot,contact,friendly,gun,complete,honours,medals,ribbon,portfolio,breakdown,timeline,numbers,victory,css}
})(window.Nightfall ||= {})
