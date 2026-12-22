// Rauma civil defence returns. A reporting day is a local calendar date
// with flight activity. The fast sky clock is for lighting and weather.
;(function(G){
'use strict'
const KEY='nightfall.rauma.2'
// Each signed main flight reconnects an outlying area to the census.
// The final entry includes the hinterland monitored from the harbour.
// Search flights let a well-equipped crew clear more than a defence
// patrol. Budget about sixteen active hours at 2,600 kills per hour.
// Only newly connected districts add reports. Existing counts stay put.
const survey=[842,1190,1750,2540,3530,4790,6360,8220,10460,13800,18360,24480,32750]
const last=survey.length-1
const localDay=()=>{
 const d=new Date()
 return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000)
}
const tally=opening=>({opening,arrivals:0,cases:0,reports:0,mission:0,patrol:0,seconds:0,contained:0,aids:0,aidCR:0})
const killed=s=>s.mission+s.patrol
const count=s=>s.opening+s.arrivals+s.cases+s.reports-killed(s)-s.contained
const zero=()=>({mission:0,patrol:0,seconds:0})
const total=d=>d.mission+d.patrol+killed(d.today)
function fresh(stage,stamp){
 return {version:1,rev:0,epoch:0,day:1,date:stamp,stage, ...zero(),today:tally(survey[stage]),clear:false,seen:false}
}
const natural=n=>Number.isSafeInteger(n)&&n>=0&&n<1e10
function decode(raw){
 if(!raw)return null
 try{
  const d=JSON.parse(raw)
  if(d?.version>1)return {future:true}
  // Build 60 and earlier have no civil protection entries.
  if(d?.today)for(const k of ['contained','aids','aidCR'])if(!(k in d.today))d.today[k]=0
  if(!d||d.version!==1||!['rev','epoch','day','date','stage','mission','patrol','seconds'].every(k=>natural(d[k]))||
   !d.day||d.stage>last||typeof d.clear!=='boolean'||typeof d.seen!=='boolean'||(d.seen&&!d.clear)||
   !d.today||!Object.keys(tally(0)).every(k=>natural(d.today[k])))return null
  const n=count(d.today)
  if(n<0||n>40000||d.clear!==(n===0)||d.clear&&(d.stage!==last||!total(d)))return null
  return d
 }catch{return null}
}
// Deterministic whole-person counts. Never accumulate a backlog offline.
// The story has a growing reporting perimeter. After departure there are
// no new districts, just arrivals and local cases that slow as streets clear.
// Each restored station can warn one more block. Only new local cases
// change after departure. Arrivals and the passenger list are independent.
const floorFor=stage=>stage===last?1:survey[stage]-Math.min(900,Math.floor(survey[stage]*.30))
const prevention=n=>Math.min(16,Math.max(0,Number(n)|0))/64
function apply(d,batch,stage,stamp,posts=0){
 if(d.clear)return
 if(stamp>d.date){
  const first=count(d.today)
  for(const k of ['mission','patrol','seconds'])d[k]+=d.today[k]
  d.today=tally(first)
  d.date=stamp;d.day++
  const scale=Math.min(1,first/3200)
  const room=Math.max(0,(d.stage===last?34200:survey[d.stage]+1600)-first)
  const arrivals=Math.min(Math.floor(184*scale),room)
  d.today.arrivals+=arrivals
  d.today.cases+=Math.min(Math.floor(42*scale*(d.stage===last?1-prevention(posts):1)),room-arrivals)
 }
 const s=d.today,early=d.stage<last
 const upper=early?survey[d.stage]+1600:34800
 // Advance only whole seconds of unpaused flight, preserving the rate
 // across refits, retries, visits to the menu and the midnight rollover.
 let at=d.seconds+s.seconds
 for(let j=0;j<batch.seconds;j++){
  at++
  if(count(s)>=upper)continue
  if(early){
   if(at%24===0)s.arrivals+=Math.min(9,upper-count(s))
   if(at%5===0&&count(s)<upper)s.cases++
  }else{
   if(at%90===0)s.arrivals+=Math.min(9,Math.ceil(count(s)/120),upper-count(s))
   if(at%15===0&&count(s)<upper){
    const opportunities=Math.min(4,Math.ceil(count(s)/6500)),quarter=(at%60)/15
    const slot=Math.floor(at/60)*opportunities+quarter
    if(quarter<opportunities&&(slot*23)%64>=prevention(posts)*64)s.cases++
   }
  }
 }
 s.seconds+=batch.seconds
 // Record confirmed kills once, when an individual leaves the simulation.
 // Truncate only the last simultaneous blast at the moment of clearance.
 s.mission+=early?batch.mission:Math.min(count(s),batch.mission)
 s.patrol+=early?batch.patrol:Math.min(count(s),batch.patrol)
 if(early){
  // Contacts from beyond the active cordon replace a cleared approach.
  s.reports+=Math.max(0,floorFor(d.stage)-count(s))
  if(stage>d.stage){
   s.reports+=survey[stage]-survey[d.stage];d.stage=stage
  }
 }
 if(d.stage===last&&count(s)===0)d.clear=true
}
function ledger(book,testing=false,open=()=>localStorage,now=localDay,network=()=>0){
 const key=KEY+(testing?'.test':''),copy=key+'.recovery'
 // Count the twelve reporting districts even though pilots fly more
 // than one sortie in some of them. The last report requires departure.
 const stage=()=>book.districts??Math.min(last,Math.max(0,book.completed()))
 let db,offline=false,stale=false,raw='',batch=zero(),fraction=0
 function read(){
  if(offline||stale)return
  try{
   const a=db.getItem(key),b=db.getItem(copy)
   if(data&&a&&a===raw&&a===b)return
   const first=decode(a),second=decode(b)
   if(first?.future||second?.future){stale=true;return}
   const chosen=first&&(!second||first.rev>=second.rev)?first:second
   if(!chosen){if(a||b)offline=true;return}
   if(data&&(chosen.epoch!==data.epoch||chosen.rev<data.rev)){stale=true;return}
   raw=chosen===first?a:b;data=chosen
  }catch{offline=true}
 }
 let data
 try{db=open()}catch{offline=true}
 read()
 const existing=!!data
 if(!existing)data=fresh(stage(),now())
 function write(){
  if(stale||offline)return
  data.rev++
  try{
   raw=JSON.stringify(data)
   db.setItem(key,raw)
   try{db.setItem(copy,raw)}catch{}
  }catch{offline=true}
 }
 function flush(){
  const target=stage()
  if(data.clear||stale||(!batch.seconds&&!batch.mission&&!batch.patrol&&target===data.stage))return
  read()
  if(!stale&&!data.clear){
   apply(data,batch,target,now(),network())
   write()
  }
  batch=zero()
 }
 if(existing)flush()
 return {
  get pending(){return data.clear&&!data.seen},
  get cleared(){return data.clear},
  score(roaming){
   if(stale||data.clear)return
   if(roaming)batch.patrol++;else batch.mission++
  },
  // A protected team lets civil defence isolate existing cases. Never
  // invent a gunner kill, a replacement report or a story flight. Keep
  // the last contact for the player even after the ship leaves.
  assist(cases,cr){
   if(!natural(cases)||!natural(cr)||!cases||!cr)return 0
   flush();read()
   if(stale||data.clear)return 0
   apply(data,zero(),stage(),now(),network())
   const s=data.today
   const n=Math.max(0,Math.min(cases,count(s)-floorFor(data.stage)))
   s.aids++;s.aidCR+=cr;s.contained+=n
   write()
   return n
  },
  tick(dt){
   if(data.clear||stale||!(dt>0))return
   fraction+=dt
   if(fraction>=1-1e-8){
    const sec=Math.floor(fraction+1e-8);batch.seconds+=sec;fraction-=sec
   }
   // Coalesce a whole burst before touching the mirrored save.
   const n=killed(batch)
   if(batch.seconds>=12||n&&(batch.seconds||n>=count(data.today)))flush()
  },
  flush,
  snapshot(){
   flush();read()
   const s=data.today
   return {...s,posts:network(),day:data.day,stage:data.stage,infected:count(s),kills:killed(s),total:total(data),
    time:data.seconds+s.seconds,cleared:data.clear,local:!offline,stale}
  },
  acknowledge(){
   read()
   if(data.clear&&!data.seen){data.seen=true;write()}
  },
  reset(){
   read()
   if(stale)return
   const next=fresh(0,now())
   next.epoch=data.epoch+1;next.rev=data.rev
   data=next;batch=zero();fraction=0;write()
  }
 }
}
// The menu has one compact contact report. Its body explains the changes
// while the dispatch at zero remains out of sight until it has been earned.
const number=n=>n.toLocaleString('en-US')
const day=n=>'Day '+String(n).padStart(2,'0')
const css=`
#nf.rc-silent #nf-intro,#nf.rc-silent #nf-flight{visibility:hidden}
@media(min-width:601px){#nf .nf-titlebar{position:relative}}
@media(max-width:600px){#nf #nf-intro .rc-status{top:calc(max(28px,var(--safe-t)) + 42px);right:max(var(--edge),var(--safe-r))}}
#nf .rc-status{display:flex;align-items:center;gap:14px;min-height:40px;padding:4px 13px;border:1px solid #b9d1da46;background:linear-gradient(112deg,#061522c4,#09152091);color:#eaf1f3;font:650 11px/1.26 var(--mono);letter-spacing:.08em;text-transform:uppercase;white-space:nowrap;backdrop-filter:blur(8px)}
#nf .rc-status:hover,#nf .rc-status:focus-visible{background:#10232dec;border-color:var(--amber)}
#nf .rc-status span{display:inline-flex;align-items:center;gap:9px}
#nf .rc-status .rc-n{padding-left:14px;border-left:1px solid #95acb25c;color:#c3d4d8}
#nf .rc-status b{font-size:15px;color:#ffca91;letter-spacing:.035em}
#nf .rc-status.rc-safe b{color:#a7f1dc}
#nf .rc-status i{width:7px;height:7px;background:#ffb373;box-shadow:0 0 0 3px #ffb37329;border-radius:50%}
#nf .rc-status.rc-safe i{background:#8adcca;box-shadow:0 0 0 3px #8adcca32}
#nf .rc-sheet{position:relative;width:min(94vw,656px);max-height:100%;overflow:auto;background:linear-gradient(136deg,#122631f7,#08161efc 71%);border:1px solid #45636d;border-top:3px solid #e8c994;box-shadow:0 20px 70px #0006;--pad:clamp(22px,4vw,36px);padding:var(--pad);color:#f4f4ec}
#nf .rc-sheet .rc-x{position:absolute;right:13px;top:13px;border:1px solid #97a6a85e;width:40px;height:40px;z-index:2}
#nf .rc-label{font:650 11px/1.4 var(--mono);letter-spacing:.12em;text-transform:uppercase;color:#ffda99}
#nf .rc-sheet h2{font-size:clamp(30px,5vw,47px);letter-spacing:-.04em;font-weight:780;line-height:1.04;margin:10px 0 24px}
#nf .rc-summary{display:flex;gap:24px;align-items:end;justify-content:space-between;border-top:1px solid #45636d;padding:18px 0}
#nf .rc-summary b{display:block;color:#ffce96;font-size:clamp(28px,5vw,42px);line-height:1;font-weight:700;letter-spacing:-.025em;font-variant-numeric:tabular-nums}
#nf .rc-summary small{display:block;color:#b9c9cf;font:600 11px var(--mono);text-transform:uppercase;letter-spacing:.08em;margin-top:8px}
#nf .rc-summary>span:nth-child(2) b{color:#a4ecdc}
#nf .rc-summary>span:last-child b{color:#f1f3ea}
#nf .rc-table{border-block:1px solid #45636d;padding:12px 0;display:grid;grid-template-columns:repeat(2,1fr);column-gap:30px}
#nf .rc-table div{font-size:14px;color:#bfd0d5;display:flex;justify-content:space-between;padding:6px 0;gap:10px}
#nf .rc-table b{color:#fcf7e9;font:650 14px/1.2 var(--mono)}
#nf .rc-table .rc-deduction{color:#92e1d1}
#nf .rc-table .rc-teams{border-top:1px solid #45636d70;margin-top:3px;padding-top:9px}
#nf .rc-teams b{color:#ffda99}
#nf .rc-sheet p{color:#c3d1d6;font-size:15px;line-height:1.45;margin:18px 0 9px}
#nf .rc-sheet .rc-foot{display:flex;justify-content:space-between;align-items:center;gap:16px;margin-top:20px}
#nf .rc-sheet .rc-foot small{color:#9eafb6;font-size:12px;line-height:1.4;text-wrap:pretty;max-width:345px}
#nf .rc-sheet .rc-foot .nf-btn{height:44px}
#nf .nf-modal.rc-dawn{background:linear-gradient(100deg,#030f19fa,#051628cc 42%,#09203224 95%),linear-gradient(0deg,#04101899,transparent 70%);backdrop-filter:none;justify-content:start;padding:max(20px,var(--safe-t)) max(8%,var(--safe-l)) max(20px,var(--safe-b))}
#nf .rc-dawn .rc-sheet{width:min(95%,860px);border:0;box-shadow:none;padding:26px 8px;background:none}
#nf .rc-dawn .rc-x{position:fixed;right:max(4vw,var(--safe-r));top:max(4vh,var(--safe-t));background:#0b1c28a1}
#nf .rc-dawn h2{font-size:clamp(52px,min(7.5vw,11vh),108px);max-width:11ch;margin-block:clamp(22px,4vh,46px);line-height:.96;letter-spacing:-.052em;text-shadow:0 5px 25px #0212206e}
#nf .rc-dawn h2 span{color:#ffd69c}
#nf .rc-dawn .rc-sheet p{color:#f3f5ef;font-size:clamp(17px,1.5vw,22px);max-width:48ch;line-height:1.45;text-wrap:pretty}
#nf .rc-dawn .rc-summary{max-width:560px;margin-top:clamp(20px,4vh,50px);border-bottom:1px solid #b7c8ce4d;border-top-color:#b7c8ce4d}
#nf .rc-dawn .rc-summary b{font-size:clamp(21px,3vw,34px)}
#nf .rc-dawn .rc-summary small{color:#d2e0e6}
#nf .rc-dawn .rc-summary span:first-child b{color:#98efda}
#nf .rc-dawn .rc-summary span:nth-child(2) b{color:#f4eddd}
#nf .rc-dawn .rc-sheet .rc-foot small{color:#becdd2}
#nf .rc-dawn .rc-sheet .rc-foot{max-width:560px}
#nf .rc-dawn .rc-sheet .rc-label{letter-spacing:.14em;color:#ffda9d}
#nf .rc-dawn .rc-sheet .rc-sender{color:#94dbce}
@media(prefers-reduced-motion:no-preference){
 #nf .rc-dawn .rc-sheet>*:not(button){animation:rc-reveal .72s both}
 #nf .rc-dawn .rc-sheet h2{animation-delay:.19s}
 #nf .rc-dawn .rc-sheet p,#nf .rc-dawn .rc-sheet .rc-sender{animation-delay:.48s}
 #nf .rc-dawn .rc-sheet .rc-summary{animation-delay:.79s}
 @keyframes rc-reveal{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
}
@media(max-width:1100px){
 #nf .rc-status{gap:9px;font-size:10px;letter-spacing:.04em}
 #nf .rc-status .rc-n{padding-left:9px}
 #nf .rc-status b{font-size:13px}
}
@media(max-width:960px){
 #nf .rc-status{position:absolute;right:0;top:calc(100% + 10px);min-height:32px;padding:4px 9px;z-index:1}
}
@media(max-width:600px){
 #nf .rc-status{top:calc(100% + 8px);font-size:9px}
 #nf .rc-summary{gap:12px}
 #nf .rc-summary small{font-size:9px}
 #nf .rc-sheet{--pad:20px}
 #nf .rc-table{grid-template-columns:1fr}
 #nf .rc-sheet .rc-foot{align-items:flex-start;flex-direction:column}
 #nf .rc-dawn .rc-sheet{width:100%}
}
@media(max-height:550px){
 #nf .rc-sheet{--pad:17px}
 #nf .rc-sheet h2{font-size:28px;margin-block:4px 10px}
 #nf .rc-label,#nf .rc-summary small{font-size:9px}
 #nf .rc-summary{padding:9px 0}
 #nf .rc-summary b{font-size:23px}
 #nf .rc-summary small{margin-top:4px}
 #nf .rc-table{padding-block:5px}
 #nf .rc-table div,#nf .rc-table b{font-size:12px;padding:3px 0}
 #nf .rc-table b{padding:0}
 #nf .rc-sheet p{font-size:12px;margin:9px 0}
 #nf .rc-sheet .rc-foot{margin-top:6px}
 #nf .rc-sheet .rc-foot small{font-size:10px}
 #nf .rc-sheet .rc-foot .nf-btn{height:34px}
 #nf .nf-modal.rc-dawn{padding-block:9px}
 #nf .rc-dawn .rc-sheet{padding:8px}
 #nf .rc-dawn h2{font-size:clamp(30px,6vw,50px);max-width:none;margin:11px 0 9px}
 #nf .rc-dawn .rc-sheet p{font-size:15px;max-width:64ch}
 #nf .rc-dawn .rc-summary{margin-top:12px}
 #nf .rc-dawn .rc-sheet .rc-foot{margin-top:11px}
}
`
const status=`<button type="button" class="rc-status" data-act="city" title="Rauma city report"></button>`
function badge(button,s,icon){
 button.classList.toggle('rc-safe',s.cleared)
 button.innerHTML=`<span><i></i> Rauma &nbsp;/&nbsp; ${day(s.day)}</span><span class="rc-n">Infected <b>${number(s.infected)}</b></span>${icon('right',13)}`
 button.setAttribute('aria-label','Rauma city report. '+day(s.day)+'. '+number(s.infected)+' infected.')
}
const cell=(value,label)=>`<span><b>${number(value)}</b><small>${label}</small></span>`
const row=(text,n,prefix='')=>`<div>${text}<b class="${prefix==='−'?'rc-deduction':''}">${n?prefix:''}${number(n)}</b></div>`
function panel(modal,icon,s,won,testing){
 const warning=s.stale?'This tab has an older save. Refresh before continuing.':!s.local?'City totals are available only in this session.':testing?'Test gear is active. These city totals stay separate.':''
 const subtitle=s.stage===last?'Aava has sailed. Every confirmed kill reduces the count. Shore watch has '+s.posts+' / 16 stations on air. '+(s.posts?'Local infections are down '+Number((prevention(s.posts)*100).toFixed(1))+'%. New groups still reach the city.':'Check in on patrol to slow local infections.'):'Each story flight brings more districts onto the radio. New reports can outnumber your kills while the evacuation is underway.'
 const report=`<div class="rc-label">Rauma &nbsp;/&nbsp; ${day(s.day)} &nbsp;·&nbsp; Civil defence</div>
  <h2>City report</h2>
  <div class="rc-summary">${cell(s.infected,'Infected')}${cell(s.kills,'Kills today')}${cell(s.total,'Total kills')}</div>
  <div class="rc-table">${row('Start of day',s.opening)}${row('New reports',s.reports,'+') }${row('Arrivals',s.arrivals,'+')}${row('Local infections',s.cases,'+')}${row('Mission kills',s.mission,'−')}${row('Patrol kills',s.patrol,'−')}
   <div class="rc-teams">Patrol assists · ${number(s.aids)}<b>+${number(s.aidCR)} CR</b></div>
   <div class="rc-teams">Isolated by ground teams<b class="rc-deduction">${s.contained?'−':''}${number(s.contained)}</b></div></div>
  <p>${subtitle}</p>`
 const victory=`<div class="rc-label">Rauma &nbsp;/&nbsp; ${day(s.day)} &nbsp;·&nbsp; All stations clear</div>
  <h2>You saved <span>Rauma.</span></h2>
  <p>“Bravo Two, someone just brought a book back. Right through the front door. She asked how much she owed for being late.”</p>
  <div class="rc-label rc-sender">Sini &nbsp;/&nbsp; Pääkirjasto</div>
  <div class="rc-summary">${cell(0,'Infected')}${cell(s.total,'Confirmed kills')}${cell(Math.floor(s.time/3600)+' h '+Math.floor(s.time/60%60)+' m','Flight time')}</div>`
 const note=won?'Your final report is saved. You can fly earlier patrols again.':'Protect blue diamonds to earn credits and help teams isolate infected. Totals follow your local day.'
 modal.setAttribute('aria-label',won?'You saved Rauma':'Rauma city report')
 modal.innerHTML=`<section class="rc-sheet">
  <button type="button" class="rc-x" aria-label="Close" data-act="back">${icon('close',19)}</button>
  ${won?victory:report}
  <div class="rc-foot"><small>${warning||note}</small><button type="button" class="nf-btn nf-primary" data-act="back">${won?'Continue':'Back'} ${icon('right',16)}</button></div></section>`
 modal.querySelector('.nf-primary').focus({preventScroll:true})
}
G.rauma={KEY,ledger,survey,css,status,badge,panel}
})(window.Nightfall ||= {})
