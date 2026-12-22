// Pilot equipment and the aircraft log share the same visual language as
// the operations board. No 3D scenes, extra renderer or requests in flight.
;(function(G){
'use strict'
const seal=`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M2 21V8l10-6 10 6v13H2Z M6 21V10h12v11M6 14h12M6 17.5h12"/></svg>`
const tick='<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m2 8 4 4 8-8"/></svg>'
const storeIcon=`<svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M10 1.4 18 6v8l-8 4.6L2 14V6Z M13 7H8v6h5"/></svg>`
const money=n=>n.toLocaleString('en-US')+' CR'
// Standalone symbols use the same path for tiles, details and story awards.
const art=i=>i>=28&&i<=30?`<i aria-hidden="true" class="bay-art bay-sonic" style="background-position:${(i-28)*50}% 50%"></i>`:i===27?'<i aria-hidden="true" class="bay-art bay-beacon"></i>':i===5||i===6?`<i aria-hidden="true" class="bay-art bay-impact" style="background-position:${i===5?0:100}% 50%"></i>`:i===15||i===9?`<i aria-hidden="true" class="bay-art bay-${i===15?'velocity':'capacity'}" style="background-position:50% 50%"></i>`:`<i aria-hidden="true" class="bay-art bay-${['flight','service','crew'][Math.floor(i/9)]}" style="background-position:${i%3*50}% ${Math.floor(i%9/3)*50}%"></i>`
const ctrl=(key,label,cls,attrs='')=>`<button type="button" class="${cls}" data-act="bay-${key}" ${attrs}>${label}</button>`
// Brief, receipt and Hangar use the same atlas cell. The account,
// never a click in this dialog, determines the actual award.
// The same symbol represents a stat on several guns. Keep the calibre
// attached to the item from the first hint through the debrief.
const stationGun=k=>k.group>=1&&k.group<=3?G.handling.guns[k.group-1]:null
const rewardName=k=>[stationGun(k)?.name,k.title].filter(Boolean).join(' ')
function preview(game,d){
 const k=G.hangar.byId[G.hangar.rewardFor(game.hangar.bank.data,d)],bank=game.hangar.bank
 if(!k||bank.data.recovered.includes(k.id)||bank.data.paid.includes(d.id))return ''
 const gun=stationGun(k)
 const name=rewardName(k)+(bank.owned(k.id)?' · '+k.cost+' CR refund':' · Flight reward')
 return `<button type="button" class="nf-reward-icon" data-act="reward-${d.id}" aria-label="Preview ${name}" title="${name}">${art(k.tile)}${gun?`<span class="rw-calibre">${gun.name}</span>`:''}</button>`
}
const gains={
 nv:'Use V or tap the optics control to bring out unlit streets and rooftops after dark.',
 thermal:'Use V or tap the optics control for white-hot and black-hot views. Heat signatures show through fog, cloud and tree cover.',
 load25:'The 25 mm rotary reloads faster. Change belts between bursts while the barrels cool.',
 load40:'The 40 mm cannon reloads faster between magazines. The crew fits the new feed automatically.',
 rate120:'The 120 mm breech resets faster after each shot. This also shortens a full reload.',
 box40:'The 40 mm cannon holds two more rounds per magazine. Cover a crossing for longer before you reload.',
 load120:'The 120 mm howitzer loads the next shell faster. The return drive still controls how quickly the gun resets.'
}
function reward(game,modal,d,receipt){
 const H=G.hangar,k=H.byId[receipt?.bonus||H.rewardFor(game.hangar.bank.data,d)],credit=receipt?.refund||0
 const bank=game.hangar.bank,data=bank.data
 const refund=receipt?credit:bank.owned(k.id)?k.cost:0
 const pulse=H.charges[k.id],spares=receipt?.salvage||0,extra=H.byId[receipt?.extra]
 const gun=stationGun(k),help=gains[k.id]||k.desc
 const station=(k.group===4?'Ground crew':gun?gun.title:'Aircraft')+'  /  '+(k.path?k.stat:H.readings(data,k).what)
 const signed=!!receipt
 const tag=pulse?(spares?'Parts recovered':'Charge unlocked'):signed?refund?'Credit returned':'Equipment fitted':'Flight reward'
 const title=gun?`<span class="rw-weapon">${gun.name}</span> ${k.title}`:k.title
 let progress=''
 if(pulse){
  progress=`<div class="rw-gain"><strong>${pulse.radius} m</strong><b>·</b><span>${pulse.seconds} s recharge</span></div>`
 }else if(!refund){
  const stats=H.readings(data,k)
  progress=`<div class="rw-gain"><span>${stats.stages[0]}</span><b>→</b><strong>${stats.stages[1]}</strong></div>`
 }
 const body=pulse?(spares?'Your sonic charge is already at this tier or higher. Ground crew recovered spare parts.':data.charge===k.id?'Fitted. Press Z to throw infected back from a defended post. Survivors are safe.':'Sonic tier unlocked in Ground crew.')+(extra?' You also earned '+extra.title+'.':''):refund?`Your ${k.title} is already fitted${gun?` to the ${gun.name} ${gun.title.toLowerCase()}`:''}. ${signed?'We returned':'Finish this flight to recover'} its ${refund} CR purchase price. You keep all upgrades.`:help
 const pay=receipt?receipt.pay-refund-spares:H.quote(d)
 const copy=signed?'Flight pay':'On success'
 modal.setAttribute('aria-labelledby','rw-name')
 modal.setAttribute('aria-describedby','rw-info')
 modal.innerHTML=`<section class="rw-panel">
   <div class="rw-top"><span>${receipt?.black?'Black '+receipt.black.slice(1):d?(d.side?'Call ':'Flight ')+d.number:'Open World'} <span aria-hidden="true"> / </span> ${tag}</span><button type="button" data-act="back" aria-label="Close reward" title="Close (Esc)">×</button></div>
   <div class="rw-body">
    <div class="rw-picture"><i class="rw-corners"></i>${art(k.tile)}<b>${k.code}</b></div>
    <div class="rw-copy">
     <div class="rw-stat">${station}</div>
     <h2 id="rw-name">${title}</h2>
     ${progress}
     <p id="rw-info">${body}</p>
    </div>
   </div>
   ${signed&&game.journal?G.journal.findings(game,G.hunts.debrief(game),true):''}
   <div class="rw-bottom">
    <div class="rw-pay"><span>${copy} <b>+${pay} CR</b></span>${spares?`<span>Parts <b>+${spares} CR</b></span>`:''}${refund?`<span>Refund <b>+${refund} CR</b></span>`:''}</div>
    <button type="button" class="nf-btn nf-primary" data-act="reward-close">${signed?'View debrief':'Back'} <span aria-hidden="true">${signed?'→':'↵'}</span></button>
   </div>
  </section>`
 modal.querySelector('[data-act=reward-close]').focus({preventScroll:true})
}
G.awards={preview,reward,rewardName,art}

const css=`
#nf .nf-modes{width:min(418px,100%);display:flex;border-bottom:1px solid #d5f4ff4a;margin-top:clamp(16px,3.8vh,38px);gap:20px}
#nf .nf-modes button{font:650 clamp(14px,1vw,17px)/1.25 -apple-system,Helvetica,Arial;letter-spacing:.005em;padding:11px 0 13px;color:#c9d4db;position:relative;white-space:nowrap;flex:auto}
#nf .nf-modes button:hover,#nf .nf-modes button[aria-pressed=true]{color:#ffdc9e}
#nf .nf-modes button[aria-pressed=true]::after{content:'';position:absolute;inset:auto 0 -1px;border-bottom:3px solid currentColor}
#nf #nf-story,#nf #nf-patrol-note,#nf #nf-intro .nf-action{width:min(418px,100%)}
#nf #nf-story .mf-entry{margin-top:16px}
#nf .nf-story-track{display:flex;gap:3px;margin:12px 0 21px}
#nf .nf-story-track i{height:3px;flex:auto;background:#bbcad54a}
#nf .nf-story-track .done{background:#96d6ca}
#nf .nf-story-track .current{background:var(--amber)}
#nf #nf-story-log .nf-mono{color:var(--amber)}
#nf #nf-story-log>b{display:block;font:690 clamp(22px,1.9vw,36px)/1.16 -apple-system,Helvetica,Arial;letter-spacing:-.02em;color:white;margin-top:6px}
#nf #nf-story-log>span{display:block;color:#cad5db;margin:7px 0 23px;font:500 14px/1.35 -apple-system,Helvetica,Arial}
#nf .nf-story-pay{font:650 13px/1 var(--mono);letter-spacing:.03em;color:#ffdc9e}

#nf #nf-story .nf-row{gap:20px}
#nf #nf-tour-note{font:500 13px/1.4 -apple-system,Helvetica,Arial;letter-spacing:.005em;color:#c4d2d7;max-width:23ch}
#nf #nf-patrol-note{border-top:1px solid #d5f4ff33;font:440 14px/1.38 -apple-system,Helvetica,Arial;padding:13px 0 0;margin-top:12px;color:#cfdee2}
#nf #nf-patrol-note b{color:#ffd691}
#nf #nf-intro .nf-action .nf-primary{padding-inline:19px}
#nf #nf-story-log .nf-btn{min-width:min(175px,55%)}
@media(min-width:1500px){#nf #nf-intro .nf-title :is(.nf-modes,.nf-tiers,.nf-sector,#nf-story,.mf-entry,#nf-patrol-note,.nf-action){width:min(32vw,100%,530px)}}
@media(max-height:700px),(max-width:600px){
 #nf .nf-modes{gap:7px;margin-top:13px}
 #nf .nf-modes button{font-size:13px;padding:8px 0 10px}
 #nf #nf-story .mf-entry{margin-top:12px}
 #nf .nf-story-track{margin:8px 0 13px}
 #nf #nf-story-log>span{font-size:13px;margin:5px 0 16px}
 #nf #nf-intro .nf-title .nf-tiers{margin-top:9px}
 #nf #nf-tour-note{font-size:12px}
 #nf #nf-intro .nf-action button{flex:none}
 #nf #nf-patrol-note{font-size:13px;padding-top:9px;margin-top:7px}
}
@media(max-height:530px){
 #nf .nf-modes{margin-top:9px}
 #nf .nf-modes button{font-size:12px;padding:5px 0 7px}
 #nf #nf-intro .nf-title .nf-tiers{margin-top:5px}
 #nf #nf-story .mf-entry{margin-top:7px}
 #nf .nf-story-track{margin:6px 0 9px}
 #nf #nf-story-log>span{font-size:12px;margin:3px 0 10px}
 #nf #nf-story-log>b{font-size:19px}
 #nf #nf-tour-note{font-size:11px}
 #nf #nf-patrol-note{font-size:12px}
}
#nf #nf-hangar{color:#ffdc9c;font:650 13px/1 Helvetica,Arial;padding:0 12px;width:auto;gap:8px;letter-spacing:.015em;border:1px solid #d5b68496;background:#091017aa}
#nf #nf-hangar:hover{border-color:var(--amber);background:#091017ee}
#nf #nf-balance{display:inline-flex;align-items:center;font:700 11px/1 var(--mono);letter-spacing:.01em;color:white;border-left:1px solid #c8dce44a;margin-left:4px;padding-left:12px}
#nf #nf-intro .nf-action button{flex-wrap:nowrap;gap:11px}
#nf #nf-intro .nf-action button span{display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:5px}
#nf #nf-intro .nf-action small{display:block;font:600 10px/1.1 var(--mono);text-transform:uppercase;letter-spacing:.035em;opacity:.82}
#nf #nf-intro .nf-action button+button small{color:#f6d596;opacity:1}
#nf #nf-modal.bay-open{--gold:#ffcf88;--teal:#8cdad1;--rule:#bfd8e02e;--fine:#97acb4;--ink:#071118;--pad:clamp(21px,4.4vw,108px);background:linear-gradient(133deg,#05121aeb,#09131af2 63%,#12191dee);color:#eaf1f3;padding:0;display:block;touch-action:pan-y;overflow:auto;overscroll-behavior:contain;backdrop-filter:blur(11px);font:500 15px/1.4 -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif}
#nf .bay-open *{box-sizing:border-box}
/* Preserve the cards' proportions on large, unscaled displays. */
@media(min-width:2200px) and (min-height:1200px){#nf .bay-shell{zoom:1.17}}
@media(min-width:2750px) and (min-height:1500px){#nf .bay-shell{zoom:1.4}}
@media(min-width:3500px) and (min-height:1880px){#nf .bay-shell{zoom:1.75}}
#nf .bay-shell{max-width:1730px;margin:auto;padding:max(env(safe-area-inset-top),18px) max(env(safe-area-inset-left),env(safe-area-inset-right),var(--pad)) max(env(safe-area-inset-bottom),17px);display:flex;flex-direction:column;min-height:100%}
#nf .bay-top,#nf .bay-line,#nf .bay-bottom,#nf .bay-buttons,#nf .bay-tabs{display:flex;align-items:center;gap:15px}
#nf .bay-top{padding:0 0 16px;border-bottom:1px solid var(--rule)}
#nf .bay-top>svg{color:var(--gold);width:50px}
#nf .bay-brand{font-weight:750;letter-spacing:.15em;font-size:16px;text-transform:uppercase;line-height:1.04}
#nf .bay-meta{font:600 11px/1.28 var(--mono);letter-spacing:.1em;text-transform:uppercase;color:var(--fine)}
#nf .bay-brand .bay-meta{display:block;font-size:9px;letter-spacing:.16em;margin-bottom:4px;color:var(--gold)}
#nf .bay-top .bay-credit{margin-left:auto;display:flex;align-items:center;gap:9px;color:var(--gold);font:700 15px var(--mono);white-space:nowrap}
#nf .bay-credit>svg{width:20px;height:20px}
#nf .bay-back{border:1px solid var(--rule);padding:11px 15px;font-weight:600;font-size:13px;border-radius:4px}
#nf .bay-back kbd{font-size:10px;color:var(--fine)}
#nf .bay-main{display:grid;grid-template-columns:minmax(0,1.58fr) minmax(350px,1fr);align-content:center;gap:clamp(26px,4.6vw,92px);flex:1;padding:clamp(22px,4vh,74px) 0}
#nf .bay-left{display:flex;min-width:0;flex-direction:column}
#nf .bay-line{justify-content:space-between}
#nf .bay-line h2,#nf .bay-copy h3{color:#f3f5ef;font-size:clamp(23px,2.2vw,39px);line-height:1.12;letter-spacing:-.03em;font-weight:720;margin:0}
#nf .bay-line .bay-meta{font-size:10px;display:inline-flex;gap:7px;align-items:center}
#nf .bay-line .bay-meta i{width:6px;height:6px;border-radius:50%;background:var(--teal);display:inline-block}
#nf .bay-tabs{margin-top:clamp(15px,3.2vh,33px);gap:0;border-bottom:1px solid var(--rule)}
#nf .bay-tabs button{font:650 clamp(12px,1.15vw,17px)/1 -apple-system,Helvetica,Arial;flex:1;padding:12px 0 15px;color:#a8bec6;position:relative;gap:8px}
#nf .bay-tabs .bay-meta{font-size:10px;letter-spacing:.02em}
#nf .bay-tabs [aria-pressed=true],#nf .bay-tabs button:hover{color:var(--gold)}
#nf .bay-tabs [aria-pressed=true]::after{content:'';position:absolute;inset:auto 0 -1px;height:3px;background:var(--gold)}
#nf .bay-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(8px,1vw,17px);margin-top:clamp(13px,2.3vh,33px);flex:1;grid-template-rows:repeat(2,minmax(0,1fr))}
#nf .bay-grid.bay-heavy{grid-template-columns:repeat(4,minmax(0,1fr))}
/* Keep all five standard functions together. Reserve the right rail for special rounds. */
@media(min-width:368px){
 #nf .bay-heavy [data-act=bay-item-wave]{grid-area:1/4}
 #nf .bay-heavy [data-act=bay-item-ember]{grid-area:2/4}
}
#nf .bay-art{display:block;aspect-ratio:1/1;flex:none;background-size:300% 300%;background-repeat:no-repeat;mix-blend-mode:screen;mask-image:radial-gradient(closest-side,#000 86%,#000e 99%,#0000 128%);-webkit-mask-image:radial-gradient(closest-side,#000 86%,#000e 99%,#0000 128%)}
#nf .bay-flight{background-image:url("nightfall-flight.jpg")}
#nf .bay-service{background-image:url("nightfall-service.jpg")}
#nf .bay-art.bay-velocity{background-image:url("nightfall-velocity.jpg");background-size:100% 100%;transform:translateY(-3%) rotate(124deg) scale(.85)}
#nf .bay-art.bay-sonic{background-image:url("nightfall-sonic.jpg");background-size:300% 100%}
#nf .bay-art.bay-beacon{background-image:url("nightfall-beacon.jpg");background-size:100% 100%}
#nf .bay-art.bay-impact{background-image:url("nightfall-payloads.jpg");background-size:200% 100%}
#nf .bay-art.bay-capacity{background-image:url("nightfall-capacity.jpg");background-size:100% 100%}
#nf .bay-art.bay-crew{background-image:url("nightfall-crew.jpg")}
#nf .bay-grid>button,#nf .bay-spec{border:1px solid #b2e3eb31;border-radius:6px;overflow:hidden;padding:0;background:linear-gradient(145deg,#172b347a,#091117b0);position:relative;display:flex;flex-direction:column;justify-content:center;align-items:stretch;gap:0;isolation:isolate;text-align:left}
#nf .bay-grid>button:hover{border-color:#cfe9ec91;background-color:#1c313d}
#nf .bay-grid>button[aria-pressed=true]{border-color:#ffcf88;box-shadow:0 0 0 1px #ffcf8877,0 6px 21px #0001;background:radial-gradient(ellipse at 50% 35%,#46352561,#101c23 75%)}
#nf .bay-grid>button[aria-pressed=true]::before{content:'';position:absolute;top:0;left:0;border-left:11px solid var(--gold);border-bottom:11px solid transparent}
#nf .bay-grid .bay-pic{display:flex;overflow:clip;justify-content:center;align-items:center;position:relative;flex:1;padding:8px 0 3px}
#nf .bay-grid .bay-pic .bay-art{width:min(82%,clamp(83px,15.2vh,226px));align-self:center}
#nf .bay-prime.sr150{color:#a7cdff;background:#041633da}
#nf .bay-prime.sr300{color:#8dfbff;background:#021e2bda}
#nf .bay-prime.sr450{color:#e0bbff;background:#1f0c39da}
#nf .bay-prime{position:absolute;top:9px;right:9px;color:#ffd89a;padding:3px 4px;background:#1f180ec9;font:700 9px/1 var(--mono);letter-spacing:.065em;border:1px solid #ffce7944;border-radius:2px}
#nf .bay-under{display:flex;flex-direction:column;gap:6px;padding:8px clamp(8px,1vw,17px) 12px}
#nf .bay-under b{white-space:normal;text-wrap:balance;font-size:clamp(13px,1.11vw,19px);font-weight:650;letter-spacing:-.015em;line-height:1.1}
#nf .bay-grid.bay-heavy b{font-size:clamp(12px,1vw,17px)}
#nf .bay-under .bay-meta{display:flex;font-size:11px;letter-spacing:.03em;align-items:center;justify-content:space-between;gap:4px;line-height:1;color:var(--gold);min-height:14px}
#nf .bay-under .bay-have{color:var(--teal)}
#nf .bay-dots{display:flex;gap:2px}
#nf .bay-dots i{width:10px;height:5px;transform:skewX(-19deg);background:#cadbe32b}
#nf .bay-dots i.mounted{background:var(--teal)}
#nf .bay-dots i.service{background:#a5bac4}
#nf .bay-have .bay-dots i.service{background:var(--teal)}
#nf .bay-spec{text-align:center;justify-content:center;gap:13px;padding:15px;align-items:center;background:transparent;border:1px dashed #b6dadd3d}
#nf .bay-spec.bay-rack{gap:clamp(3px,.6vh,8px);padding:5px;overflow:auto;justify-content:safe center}
#nf .bay-rack button{width:93%;display:flex;justify-content:space-between;padding:clamp(3px,.6vh,8px) 7px;border-radius:4px;font:650 clamp(10px,.87vw,15px)/1.2 var(--mono);color:#bacbd1;border:1px solid #718a924f}
#nf .bay-rack button[aria-pressed=true]{color:var(--teal);background:#83dad115;border-color:#76d6c77a}
#nf .bay-rack button:hover{border-color:var(--gold)}
#nf .bay-spec>strong{font:650 clamp(14px,1.5vw,26px)/1 var(--mono);letter-spacing:-.04em}
#nf .bay-spec small{color:#a7bac3;font:500 clamp(12px,.95vw,16px)/1.32 -apple-system,Helvetica,Arial;letter-spacing:.01em;text-transform:none;text-align:center;max-width:18ch;text-wrap:balance}
#nf .bay-read{display:flex;flex-direction:column;padding:0 0 2px;min-width:0}
#nf .bay-blueprint{position:relative;isolation:isolate;min-height:clamp(175px,29vh,390px);flex:1;display:grid;place-items:center;overflow:hidden;background:radial-gradient(ellipse at center,#1c343f9e,transparent 71%),linear-gradient(90deg,transparent 49.86%,#7a929f36 49.9% 50.1%,transparent 50.16%),linear-gradient(transparent 49.85%,#7a929f36 49.9% 50.1%,transparent 50.15%),repeating-linear-gradient(#9fbcca0d 0 1px,transparent 1px 32px),repeating-linear-gradient(90deg,#9fbcca0d 0 1px,transparent 1px 32px);border:1px solid #c5e0e222;border-radius:5px}
#nf .bay-blueprint::after{content:'';position:absolute;border:1px dashed #bedce437;border-radius:100%;height:88%;aspect-ratio:1;z-index:-1}
#nf .bay-blueprint .bay-art{width:min(86%,clamp(153px,27vh,360px))}
#nf .bay-blueprint .bay-meta{position:absolute;inset:12px auto auto 12px;background:#071219cf;padding:3px 6px;color:#bacfd8;border-radius:2px;font-size:10px}
#nf .bay-blueprint .bay-meta+span{inset:auto 12px 12px auto;color:var(--teal)}
#nf .bay-copy{display:flex;flex-direction:column;flex:1.2;justify-content:flex-end;gap:clamp(8px,1.5vh,19px);padding-top:clamp(14px,2.4vh,31px)}
#nf .bay-copy h3{font-size:clamp(24px,2.1vw,40px)}
#nf .bay-copy p{font-size:clamp(14px,1.1vw,18px);line-height:1.4;margin:0;color:#d9e3e5;text-wrap:pretty}
#nf .bay-copy .bay-engineering{font-size:clamp(12px,.98vw,16px);color:#9baeb7}
#nf .bay-copy .bay-meta{color:var(--gold)}
#nf .bay-step{display:flex;align-items:center;gap:8px;border-block:1px solid var(--rule);padding:11px 0}
#nf .bay-step span{font-size:13px;color:var(--fine);flex:1;text-align:center}
#nf .bay-step span em{font:600 10px/1 var(--mono);display:block;text-transform:uppercase;letter-spacing:.04em;margin-bottom:6px;font-style:normal}
#nf .bay-step span b{display:block;color:#aac0ca;line-height:1.2}
#nf .bay-step span.current b,#nf .bay-step span.current em{color:var(--teal)}
#nf .bay-step span.next b{color:var(--gold)}
#nf .bay-step svg{color:#859ba7}
#nf .bay-footnote{font-size:12px;line-height:1.25;color:#b9c9d0}
#nf .bay-footnote b{color:var(--teal)}
#nf .bay-buttons{display:flex;gap:9px}
#nf .bay-buttons button{font:650 clamp(13px,1.04vw,17px)/1.2 -apple-system,Helvetica,Arial;letter-spacing:.012em;flex:1;padding:12px 8px;min-height:46px;color:var(--ink);background:var(--gold);border-radius:4px}
#nf .bay-buttons button:not([disabled]):hover{background:#ffe5b6}
#nf .bay-buttons button[disabled]{background:#f9ca8521;box-shadow:inset 0 0 0 1px #f9ca8555;color:#f8cf95;cursor:default}
#nf .bay-buttons button.bay-equipped{background:#9cd8c927;color:var(--teal);box-shadow:inset 0 0 0 1px #9cd8c966}
#nf .bay-buttons button.bay-alt{background:transparent;color:var(--gold);box-shadow:inset 0 0 0 1px var(--rule)}
#nf .bay-buttons button.bay-alt:hover{background:#1b303a}
#nf .bay-buttons .bay-auto{gap:7px;flex:1.55;border:1px solid var(--rule);background:#10232b;color:#e3edef;white-space:nowrap;letter-spacing:0}
#nf .bay-buttons button.bay-auto:not([disabled]):hover{background:#203a41}
#nf .bay-buttons .bay-auto[aria-checked=true]{border-color:#86d3cb;background:#183338;color:var(--teal)}
#nf .bay-auto i{width:26px;height:15px;display:inline-flex;align-items:center;padding:2px;background:#a5bec164;border-radius:20px}
#nf .bay-auto i::before{content:'';background:#d7e3e3;border-radius:50%;width:11px;height:11px}
#nf .bay-auto[aria-checked=true] i{background:var(--teal);justify-content:flex-end}
#nf .bay-auto[aria-checked=true] i::before{background:#0d252c}
@media(max-width:860px){#nf .bay-buttons button.bay-auto{gap:4px;padding-inline:4px}}
#nf .bay-bottom{border-top:1px solid var(--rule);padding:15px 0 0;gap:20px}
#nf .bay-income{flex:1;line-height:1.35;font-size:13px;color:#b3c5cd}
#nf .bay-income b{color:#e9eeee;display:block;font-size:14px;margin-bottom:2px}
#nf .bay-bottom button{font:640 13px/1.15 -apple-system,Helvetica,Arial;letter-spacing:.005em;border:1px solid #b7d6df4a;min-height:42px;padding:0 14px;border-radius:4px}
#nf .bay-bottom button span{font:650 11px/1 var(--mono);color:var(--gold);text-transform:uppercase}
#nf .bay-bottom button:hover{border-color:var(--gold)}


@media(max-height:790px) and (min-width:761px){
 #nf .bay-shell{padding-top:12px;padding-bottom:12px}
 #nf .bay-top{padding-bottom:10px}
 #nf .bay-main{padding:18px 0;gap:3vw}
 #nf .bay-tabs,#nf .bay-grid{margin-top:12px}
 #nf .bay-copy{gap:9px;padding-top:12px}
 #nf .bay-grid .bay-pic .bay-art{width:min(79%,14vh)}
 #nf .bay-blueprint{min-height:24vh}
 #nf .bay-blueprint .bay-art{width:min(76%,23vh)}
 #nf .bay-bottom{padding-top:10px}
 #nf .bay-step{padding:7px 0}
}
@media(max-width:1090px){
 #nf #nf-modal.bay-open{--pad:2.6vw}
 #nf .bay-main{gap:2.5vw;grid-template-columns: minmax(0,1.34fr) minmax(305px,1fr)}
 #nf .bay-spec{padding:10px}
 #nf .bay-grid.bay-heavy .bay-under{padding-inline:5px}
 #nf .bay-tabs button{font-size:13px}
 #nf .bay-tabs .bay-meta{display:none}
 #nf .bay-under b{font-size:13px}
 #nf .bay-under{padding:8px 8px 12px}
 #nf .bay-grid{gap:9px}
 #nf .bay-grid.bay-heavy .bay-under .bay-meta{font-size:10px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:7px}
 #nf .bay-copy .bay-engineering{font-size:12px}
 #nf .bay-bottom{gap:10px}
 #nf .bay-bottom button{padding:0 10px}
}
@media(max-width:760px),(max-height:530px){
 #nf #nf-hangar{height:32px;gap:6px;padding:0 9px;font-size:12px}
 #nf #nf-hangar>svg{width:16px}
 #nf #nf-balance{padding-left:6px;margin-left:1px;font-size:10px}
 #nf #nf-intro .nf-action button{padding:0 14px;min-width:unset;font-size:13px;letter-spacing:0;gap:7px}
 #nf #nf-intro .nf-action button span{gap:3px}
 #nf #nf-intro .nf-action small{font-size:9px}
 #nf .bay-shell{padding:max(9px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-left),env(safe-area-inset-right)) max(9px,env(safe-area-inset-bottom))}
 #nf .bay-top{gap:10px;padding-bottom:8px}
 #nf .bay-brand{font-size:13px}
 #nf .bay-brand .bay-meta{font-size:8px;white-space:nowrap}
 #nf .bay-top>svg{width:35px;height:29px}
 #nf .bay-top .bay-credit{font-size:13px;gap:6px;white-space:nowrap}
 #nf .bay-credit svg{width:16px}
 #nf .bay-back{font-size:12px;padding:7px 9px}
 #nf .bay-back kbd{display:none}
 #nf .bay-tabs{margin-top:0}
 #nf .bay-tabs button{font-size:13px;padding:9px 0 11px}
 #nf .bay-main{padding:9px 0;gap:16px}
 #nf .bay-line,#nf .bay-copy .bay-engineering{display:none}
 #nf .bay-grid{margin-top:11px;gap:6px}
 #nf .bay-grid>button,#nf .bay-spec{border-radius:4px}
 #nf .bay-grid .bay-pic{padding:4px 0 1px}
 #nf .bay-grid .bay-pic .bay-art{width:min(80%,74px)}
 #nf .bay-under{padding:5px 7px 7px;gap:4px}
 #nf .bay-under b,#nf .bay-grid.bay-heavy b{font-size:12px}
 #nf .bay-under .bay-meta{font-size:10px;letter-spacing:0}
 #nf .bay-prime{font-size:7px;top:3px;right:4px}
 #nf .bay-grid.bay-heavy .bay-under .bay-meta{gap:4px}
 #nf .bay-dots i{width:6px;height:4px}
 #nf .bay-spec{gap:5px;padding:5px}
 #nf .bay-spec small{font-size:10px}
 #nf .bay-step{padding:6px 0}
 #nf .bay-step span b{font-size:12px}
 #nf .bay-step span em{font-size:9px;margin-bottom:4px}
 #nf .bay-copy h3{font-size:21px}
 #nf .bay-copy .bay-meta{font-size:10px}
 #nf .bay-copy p,#nf .bay-income{font-size:12px}
 #nf .bay-footnote{font-size:11px}
 #nf .bay-copy{padding-top:8px;gap:6px}
 #nf .bay-buttons button{font-size:13px;padding:9px;min-height:36px}
 #nf .bay-bottom{padding-top:10px}
 #nf .bay-bottom button{font-size:12px;min-height:36px;padding:0 8px}
 #nf .bay-bottom button span{font-size:10px}
 #nf .bay-income b{font-size:12px}
}
@media(max-width:760px) and (min-height:531px),(max-width:559px){
 #nf .bay-shell{max-width:550px}
 #nf .bay-main{display:flex;flex-direction:column;justify-content:center}
 #nf .bay-blueprint{display:none}
 #nf .bay-copy{padding:0;gap:9px}
 #nf .bay-copy h3{font-size:22px}
 #nf .bay-copy p{font-size:14px}
 #nf .bay-bottom{flex-wrap:wrap}
 #nf .bay-income{flex:1 0 100%}
 #nf .bay-buttons button,#nf .bay-bottom button{flex:1;min-height:41px}
 #nf .bay-grid.bay-heavy button{min-height:113px}
 #nf .bay-grid.bay-heavy .bay-under{padding:3px 4px 7px}
 #nf .bay-grid.bay-heavy .bay-under b{font-size:11px}
 #nf .bay-grid.bay-heavy .bay-under .bay-meta{flex-direction:row;align-items:center;justify-content:space-between}
 #nf .bay-grid .bay-pic .bay-art{width:min(80%,10vh)}
 #nf .bay-read{min-height:202px}
 #nf .bay-copy .bay-meta{display:flex;justify-content:space-between}
 #nf .bay-copy .bay-meta span{color:var(--fine)}
}
@media(min-width:560px) and (max-height:530px){
 #nf .bay-main{grid-template-columns:minmax(0,1.3fr) minmax(255px,1fr);align-content:start}
 #nf .bay-blueprint{display:none}
 #nf .bay-copy{justify-content:center;padding-top:0}
 #nf .bay-grid .bay-pic .bay-art{width:min(74%,15vh)}
 #nf .bay-under{padding:3px 6px 7px}
 #nf .bay-under b,#nf .bay-grid.bay-heavy b{font-size:11px}
 #nf .bay-grid.bay-heavy .bay-under .bay-meta{flex-direction:row;align-items:center;justify-content:space-between}
 #nf .bay-bottom{flex-wrap:wrap;padding-top:7px}
 #nf .bay-income,#nf .bay-footnote{font-size:11px}
 #nf .bay-income b{font-size:11px}
 #nf .bay-prime{font-size:7px}
}
@media(min-width:560px) and (max-height:430px){
 #nf .bay-main{padding:5px 0}
 #nf .bay-grid.bay-heavy .bay-under{padding-inline:3px}
 #nf .bay-top{padding-bottom:5px}
 #nf .bay-grid{margin-top:7px}
 #nf .bay-tabs button{padding:7px 0 8px}
 #nf .bay-income b{margin-bottom:1px}
 #nf .bay-bottom{gap:7px;padding-top:5px}
}
@media(max-width:600px){
 #nf #nf-hangar{padding:0 7px}
 #nf #nf-hangar>svg{display:none}
 #nf #nf-listen{top:calc(max(var(--edge),var(--safe-t)) + 35px);font-size:11px}
 #nf #nf-intro .nf-titlebar .nf-icons{gap:6px}
 #nf #nf-intro .nf-action button{padding:0 12px;min-height:43px;flex:none}
}
@media(max-width:393px){
 #nf #nf-hangar{font-size:11px;padding:0 5px}
 #nf #nf-balance{font-size:9px}
 #nf #nf-intro .nf-titlebar .nf-icons{gap:4px}
 #nf #nf-intro .nf-titlebar .nf-icons .nf-icon,#nf #nf-intro .nf-titlebar .nf-icons a{width:29px}
 #nf .bay-prime{display:none}
 #nf .bay-grid.bay-roster .bay-under{padding-inline:4px}
 #nf .bay-grid.bay-roster b{font-size:11px}
}
@media(max-width:367px){
 #nf #nf-balance{display:none}
 #nf .bay-grid.bay-heavy{grid-template-columns:repeat(3,minmax(0,1fr))}
 #nf .bay-grid .bay-under{padding:3px 4px 7px}
 #nf .bay-grid .bay-under b{font-size:11px}
}
@media(max-width:374px){
 #nf .bay-top>svg{display:none}
 #nf .bay-top{gap:7px}
}
#nf .bay-tabs .bay-category:last-child{flex:1.42;white-space:nowrap}
@media(max-width:500px){
 #nf .bay-tabs .bay-category:last-child{flex:1.65}
 #nf .bay-tabs .bay-category{font-size:clamp(10px,3vw,13px)}
}
/* Selecting a part changes only the contents of these slots. The Hangar
   stays in normal flow so zoom and short screens can still scroll it. */
#nf .bay-read{container:bay / inline-size}
#nf .bay-copy p{min-height:calc(3lh + .25px)}
#nf .bay-copy .bay-engineering{min-height:calc(2lh + .25px)}
#nf .bay-footnote{min-height:1lh}
#nf .bay-step span b{min-height:1lh}
#nf .bay-open .bay-buttons button{letter-spacing:0}
#nf .bay-grid .bay-under b{overflow-wrap:normal}
@container bay (width < 373px){
 #nf .bay-copy p{min-height:4lh}
 #nf .bay-copy .bay-engineering{min-height:3lh}
 #nf .bay-footnote{min-height:2lh}
 #nf .bay-buttons button{padding-inline:6px}
}
@container bay (width < 333px){
 #nf .bay-copy>.bay-meta span{display:none}
 #nf .bay-step span b{min-height:2lh}
 #nf .bay-buttons button{font-size:12px}
}
@media(min-width:2000px) and (max-height:1280px){
 #nf .bay-main{padding:24px 0}
}
@media(min-width:761px) and (min-height:531px) and (max-height:879px){
 #nf .bay-main{padding:14px 0}
 #nf .bay-blueprint{min-height:clamp(135px,23vh,211px)}
 #nf .bay-blueprint .bay-art{width:min(77%,22vh)}
 #nf .bay-copy{gap:7px;padding-top:12px}
}
@media(min-width:761px) and (min-height:531px) and (max-height:660px){
 #nf .bay-blueprint{min-height:104px}
 #nf .bay-blueprint .bay-art{width:min(70%,17vh)}
 #nf .bay-copy{gap:6px;padding-top:10px}
 #nf .bay-copy p{font-size:13px}
 #nf .bay-copy .bay-engineering{font-size:12px}
 #nf .bay-step{padding:6px 0}
}
@media(max-height:530px) and (min-width:560px){
 #nf .bay-copy{justify-content:flex-start}
}
@media(max-width:760px) and (min-height:531px),(max-width:559px){
 #nf .bay-copy{justify-content:flex-start}
 #nf .bay-grid.bay-heavy .bay-under b{font-size:11px}
}
@media(max-width:760px),(max-height:530px){
 #nf .bay-grid .bay-pic .bay-art{max-height:100%}
}
@media(max-width:760px),(max-height:530px){
 @container bay (width >= 341px){
  #nf .bay-copy p{min-height:3lh}
  #nf .bay-footnote{min-height:1lh}
 }
}
/* Keep the title, reading and credit price in the same three rows. */
#nf .bay-grid .bay-card{container-type:inline-size}
#nf .bay-grid .bay-under{width:100%}
#nf .bay-grid .bay-metric{display:flex;align-items:baseline;gap:.45em;font:600 clamp(11px,.88vw,15px)/1.16 var(--mono);letter-spacing:-.02em;color:#d4e4e9;white-space:nowrap;font-variant-numeric:tabular-nums}
#nf .bay-metric .bay-to{color:#8ba5b2;font:600 1em/1 Arial}
#nf .bay-metric strong{color:var(--teal);font-weight:680}
#nf .bay-metric small{color:#bfd2d9;font-size:.94em;margin-left:-.14em}
#nf .bay-metric small.percent{margin-left:-.37em}
#nf .bay-step span b{white-space:nowrap;min-height:1lh;font-variant-numeric:tabular-nums}
#nf .bay-step span{min-width:0}
#nf .bay-copy .bay-engineering{font-variant-numeric:tabular-nums}
@media(min-width:761px) and (max-width:1090px){
 #nf .bay-grid.bay-heavy .bay-under .bay-meta{flex-direction:row;align-items:center;gap:3px}
 #nf .bay-grid.bay-heavy .bay-dots i{width:6px}
}
@media(max-height:530px){
 #nf .bay-grid .bay-under{gap:3px;padding-bottom:5px}
 #nf .bay-grid .bay-pic{min-height:25px;padding-block:2px 0}
 #nf .bay-step{gap:3px}
}
@container (width < 146px){
 #nf .bay-grid .bay-metric{gap:.29em;font-size:11px;letter-spacing:-.04em}
 #nf .bay-metric small{margin-left:0}
 #nf .bay-metric small.percent{margin-left:-.25em}
 #nf .bay-dots i{width:6px;height:4px}
}
@container (width < 113px){
 #nf .bay-grid .bay-metric{font-size:10px;gap:.2em}
 #nf .bay-grid .bay-under{padding-inline:4px}
}
@container (width < 90px){
 #nf .bay-grid .bay-metric{font:650 10px/1.1 Arial,sans-serif;gap:.15em}
 #nf .bay-metric small{font-size:9px}
 #nf .bay-grid .bay-under{padding-inline:3px}
 #nf .bay-grid .bay-dots{display:none}
}
@container bay (width < 334px){
 #nf .bay-step span b{font-size:12px}
 #nf .bay-step{gap:3px}
 #nf .bay-step svg{width:11px}
}
#nf .bay-grid .bay-metric small{letter-spacing:inherit;text-transform:none;font-family:inherit;line-height:inherit}
#nf .bay-grid .bay-metric{gap:.3em}
#nf .bay-grid .bay-metric small.percent{margin-left:-.29em}
#nf .bay-grid .bay-metric strong{letter-spacing:inherit}
@media(min-width:560px) and (max-height:403px){
 #nf .bay-shell{padding-block:max(4px,env(safe-area-inset-top)) max(4px,env(safe-area-inset-bottom))}
 #nf .bay-top{padding-bottom:3px}
 #nf .bay-main{padding:4px 0}
 #nf .bay-tabs button{font-size:12px;padding:4px 0}
 #nf .bay-grid{margin-top:5px;gap:4px}
 #nf .bay-grid .bay-under{gap:2px;padding-block:2px}
 #nf .bay-grid .bay-under .bay-meta{min-height:12px}
 #nf .bay-bottom{padding-top:2px}
 #nf .bay-bottom button{padding-inline:6px;min-height:32px}
 #nf .bay-grid .bay-pic .bay-art{width:min(72%,13vh)}
 #nf .bay-copy{gap:5px}
 #nf .bay-step{padding:5px 0}
 #nf .bay-copy h3{font-size:19px}
 #nf .bay-copy .bay-footnote{font-size:10px}
 #nf .bay-income{font-size:10px}
}
@media(min-width:560px) and (max-height:530px) and (min-height:385px){
 #nf .bay-copy .bay-engineering{display:block;min-height:3lh;font-size:12px;line-height:1.32}
}
@media(min-width:560px) and (max-height:336px){
 #nf .bay-open .bay-income b{display:none}
 #nf .bay-shell .bay-bottom{padding-top:2px}
 #nf .bay-shell .bay-bottom button{min-height:30px}
 #nf .bay-shell .bay-top{padding-bottom:1px}
 #nf .bay-shell .bay-bottom{flex-wrap:nowrap}
 #nf .bay-bottom .bay-income{flex:1}
 #nf .bay-top .bay-brand .bay-meta{display:none}
 #nf .bay-top>svg{height:24px}
 #nf .bay-tabs button{font-size:11px}
 #nf .bay-bottom button{font-size:11px}
 #nf .bay-copy p{font-size:11px;line-height:1.22}
 #nf .bay-copy{gap:4px}
 #nf .bay-step{padding:4px 0}
}
`
G.planeArt=art
G.hangarButton=()=>`<button type="button" id="nf-hangar" data-act="hangar" title="Aircraft and upgrades (G)" aria-keyshortcuts="G">${seal}Hangar<span id="nf-balance"></span></button>`
const awardsCss=`
#nf .nf-story-pay{display:flex;align-items:center;gap:12px;white-space:nowrap}
#nf .nf-reward-icon{display:inline-grid;place-items:center;position:relative;flex:none;width:52px;height:52px;isolation:isolate;border:1px solid #e8c99270;border-radius:4px;background:radial-gradient(closest-side,#43535b,#14202a);box-shadow:0 2px 9px #02080a65}
#nf .nf-reward-icon .bay-art{position:absolute;inset:0;margin:auto;width:100%;height:100%}
#nf .nf-reward-icon .rw-calibre{position:absolute;bottom:-1px;left:-1px;right:-1px;line-height:1;text-align:center;white-space:nowrap;letter-spacing:0;font:700 11px/1.26 var(--mono);color:#ffe1ad;background:#09131ef5;border-radius:0 0 4px 4px;box-shadow:0 -1px 0 #e8c99250;pointer-events:none}
#nf .nf-reward-icon:has(.rw-calibre) .bay-art{width:81%;height:81%;transform:translateY(-13%)}
#nf .nf-reward-icon:hover,#nf .nf-reward-icon:focus-visible{border-color:#ffdc9e;background:radial-gradient(closest-side,#4e616b,#253446)}
#nf #nf-modal.nf-award-open{background:radial-gradient(ellipse at 50% 30%,#152d39bb,#020b12e8);padding:max(15px,var(--safe-t)) max(15px,var(--safe-r)) max(15px,var(--safe-b)) max(15px,var(--safe-l))}
#nf .rw-panel{width:min(720px,100%);box-sizing:border-box;max-height:100%;overflow:auto;background:linear-gradient(143deg,#152b36f7,#081721 60%,#0d1d25);color:#eaf1ed;border:1px solid #8eacb157;box-shadow:0 18px 95px #000b;padding:0 clamp(20px,3vw,34px);position:relative;text-shadow:none;text-align:left;letter-spacing:0;text-transform:none;animation:rw-unfold .3s ease-out}
#nf .rw-panel:before{content:'';position:absolute;top:0;left:0;height:3px;width:86px;background:#ffe0a6}
#nf .rw-top,#nf .rw-body,#nf .rw-bottom,#nf .rw-pay,#nf .rw-pay span,#nf .rw-gain{display:flex;align-items:center;justify-content:space-between}
#nf .rw-top,#nf .rw-stat,#nf .rw-picture b,#nf .rw-pay{font:650 12px/1.35 var(--mono);letter-spacing:.11em;text-transform:uppercase;color:#f4d299}
#nf .rw-top{padding:10px 0;border-bottom:1px solid #9ac6cb36}
#nf .rw-top span span{margin-inline:clamp(0px,1vw,12px)}
#nf .rw-top button{width:36px;height:36px;font:400 27px/1 Helvetica,Arial;color:#c2d7d8}
#nf .rw-top button:hover{color:white}
#nf .rw-body{gap:clamp(20px,3vw,38px);padding:clamp(20px,4vh,35px) 0}
#nf .rw-picture{width:37%;flex:none;aspect-ratio:1/1;position:relative;display:grid;place-items:center;background:radial-gradient(closest-side,#39546575,#0a1823),linear-gradient(#bfd8dd22 1px,transparent 1px) 50% 50%/25% 25%,linear-gradient(90deg,#bfd8dd22 1px,transparent 1px) 50% 50%/25% 25%;isolation:isolate}
#nf .rw-corners{position:absolute;inset:0;border:1px solid #b2d8deab;mask:conic-gradient(#000 0 0) 0 0/14px 14px no-repeat,conic-gradient(#000 0 0) 0 100%/14px 14px no-repeat,conic-gradient(#000 0 0) 100% 0/14px 14px no-repeat,conic-gradient(#000 0 0) 100% 100%/14px 14px no-repeat}
#nf .rw-picture .bay-art{width:92%;transform:translateY(-2%)}
#nf .rw-picture b{position:absolute;bottom:8px;left:11px;color:#afd0d2;font-size:10px}
#nf .rw-copy{flex:1}
#nf .rw-copy h2{color:#fff7e7;font:730 clamp(29px,3.8vw,46px)/1.07 -apple-system,Helvetica,Arial;text-transform:none;letter-spacing:-.04em;margin:8px 0 12px}
#nf .rw-copy h2:has(.rw-weapon){font-size:clamp(28px,3.55vw,39px);text-wrap:balance}
#nf .rw-weapon{display:inline-block;vertical-align:.1em;white-space:nowrap;font:700 .61em/1.19 var(--mono);letter-spacing:-.04em;color:#ffda99;border:1px solid #e8c99288;border-radius:4px;padding:.11em .31em;background:#d3a05514;margin-right:.05em}
#nf .rw-copy p{font:460 16px/1.5 -apple-system,Helvetica,Arial;color:#d0dddd;margin:10px 0 0}
#nf .rw-gain{justify-content:flex-start;gap:13px;font:650 17px/1.4 var(--mono);color:#a7bec3}
#nf .rw-gain strong{color:#a1e2d9}
#nf .rw-gain b{color:#e6c691}
#nf .rw-bottom{padding:21px 0;border-top:1px solid #9ac6cb36;gap:14px}
#nf .rw-pay{display:grid;gap:6px;letter-spacing:.035em;font-weight:550;color:#adc4c9}
#nf .rw-pay span{gap:15px}
#nf .rw-pay b{font-size:15px;color:#ffe1a0}
@keyframes rw-unfold{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){#nf .rw-panel{animation:none}}
@media(max-width:600px),(max-height:620px){
 #nf .nf-reward-icon{width:43px;height:43px}
 #nf .nf-story-pay{gap:7px;font-size:12px}
 #nf #nf-story .nf-row{gap:12px}
 #nf .rw-panel{padding:0 17px}
 #nf .rw-top{padding:3px 0}
 #nf .rw-body{gap:14px;padding:14px 0}
 #nf .rw-bottom{padding:13px 0;gap:8px}
 #nf .rw-pay span{gap:7px}
 #nf .rw-pay,#nf .rw-stat,#nf .rw-top{font-size:11px}
 #nf .rw-pay b{font-size:13px}
 #nf .nf-reward-icon .rw-calibre{font-size:10px}
 #nf .rw-copy h2,#nf .rw-copy h2:has(.rw-weapon){font-size:28px;margin:6px 0}
 #nf .rw-copy p{font-size:14px;margin-top:8px}
 #nf .rw-gain{font-size:15px}
 #nf .rw-bottom .nf-btn{font-size:13px;letter-spacing:0;padding:0 13px;height:42px}
}
@media(max-width:540px){
 #nf .rw-body{flex-direction:column;align-items:stretch}
 #nf .rw-picture{width:min(62%,25vh);align-self:center}
}
@media(max-height:445px) and (min-width:541px){
 #nf .rw-body{padding:9px 0}
 #nf .rw-bottom{padding:10px 0}
 #nf .rw-picture{width:min(30%,46vh)}
 #nf .rw-copy p{font-size:14px;line-height:1.32}
 #nf .rw-copy h2,#nf .rw-copy h2:has(.rw-weapon){font-size:25px}
}
@media(max-width:360px){
 #nf .nf-reward-icon{width:39px;height:39px}
 #nf .nf-reward-icon .rw-calibre{font-size:9.5px}
 #nf .rw-copy h2:has(.rw-weapon){font-size:24px}
 #nf #nf-story .nf-row{gap:8px}
 #nf .rw-top{font-size:10px;letter-spacing:.04em}
 #nf .rw-pay{font-size:10px}
 #nf .rw-bottom .nf-btn{padding:0 9px;gap:4px}
}
`
// Station labels over one transparent render of OH-CAD. Projected
// hardpoints travel with the image as the available space changes.
const overviewCss=`
#nf .bay-tabs{container:baytabs / inline-size}
#nf .bay-tabs .bay-summary{flex:1.13}
#nf .bay-main.bay-overview{display:flex;padding:clamp(10px,2.1vh,28px) 0}
#nf .bay-overview .bay-left{flex:1}
#nf .bay-overview .bay-read{display:none}
#nf .bay-overview .bay-tabs{margin-top:clamp(6px,1.1vh,14px)}
#nf .bay-overview .bay-grid{margin-top:clamp(10px,1.6vh,20px);position:relative;display:block;flex:1;min-height:290px;container:deck/size}
#nf .ac-deck{
 --chip:clamp(26px,min(3.42cqw,8.35cqh),56px);--edge:clamp(8px,min(1.7cqw,3.8cqh),24px);
 --sp:clamp(5px,min(1.1cqw,2.1cqh),15px);--accent:#92ded4;
 position:absolute;inset:0;isolation:isolate;overflow:hidden;
 background:radial-gradient(ellipse 42% 52% at 49% 44%,#4c78888f,transparent),
 linear-gradient(90deg,#77afc510 1px,transparent 1px) center/34px 34px,
 linear-gradient(#77afc510 1px,transparent 1px) center/34px 34px,
 radial-gradient(ellipse 66% 80% at 50% 45%,#152e3b 2%,#091925 77%,#07151e);
 box-shadow:inset 0 0 0 1px #90b4c52e;border-radius:4px;
}
#nf .ac-art{position:absolute;left:48.5%;top:44%;transform:translate(-50%,-50%);width:min(80cqw,191cqh);aspect-ratio:12/5;pointer-events:none}
#nf .ac-art img{width:100%;height:100%;display:block;filter:drop-shadow(0 13px 10px #020b1178)}
#nf .ac-art::before,#nf .ac-art::after{content:'';position:absolute;inset:50% auto auto 50%;transform:translate(-50%,-50%);width:54%;aspect-ratio:1;border:1px dashed #91c6ce3b;border-radius:50%;z-index:-1}
#nf .ac-art::after{width:42%;border:1px solid #91c6ce24}
#nf .ac-wiring{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
#nf .ac-wiring g{color:var(--accent);opacity:.74;fill:none;stroke:currentColor;stroke-width:1.2}
#nf .ac-wiring circle{fill:#0a1e2d}
#nf .ac-wiring .tip{fill:currentColor;stroke:none}
#nf .ac-wiring .lit{color:var(--gold);opacity:1;stroke-width:2}
#nf .ac-pod{
 padding:var(--sp);position:absolute;border:1px solid #9dc5cf45;
 background:linear-gradient(115deg,#18323fcc,#091a25fa 90%);border-radius:4px;
 width:28%;--group:var(--accent);
}
#nf .ac-pod:is(:hover,:focus-within){--group:var(--gold);border-color:#f8cf86ab}
#nf .ac-g0{top:var(--edge);left:var(--edge);width:25.5%}
#nf .ac-g4{top:var(--edge);right:var(--edge);width:25.5%}
#nf .ac-g1{bottom:var(--edge);left:var(--edge);width:25.5%}
#nf .ac-g3{bottom:var(--edge);left:48.5%;transform:translateX(-50%)}
#nf .ac-g2{bottom:var(--edge);right:var(--edge)}
#nf .ac-slot:focus-visible,#nf .ac-head:focus-visible{outline-offset:2px}
#nf .ac-pod::before{content:'';border-left:3px solid var(--group);height:19px;position:absolute;top:-1px;left:-1px;border-radius:4px 0 0 0}
#nf .ac-head{display:flex;align-items:center;text-align:left;width:100%;justify-content:space-between;gap:4px;line-height:1.2;padding:0}
#nf .ac-head span{min-width:0}
#nf .ac-head b{font-size:clamp(13px,min(1.48cqw,3.8cqh),21px);letter-spacing:-.02em;color:#fff7e6;font-weight:720}
#nf .ac-head em{font-size:.84em;font-weight:520;letter-spacing:0;color:#c5d3d9;font-style:normal;margin-left:.52em}
#nf .ac-head small{display:block;color:#a6c2c9;font:520 clamp(10px,1cqw,13px)/1.2 var(--mono);letter-spacing:.01em;margin-top:3px}
#nf .ac-head svg{color:var(--group)}
#nf .ac-slots{display:flex;gap:clamp(2px,.4cqw,6px);align-items:center;margin-top:calc(var(--sp)*.76);height:var(--chip)}
#nf .ac-slot{border:1px solid #69b4bd55;display:flex;justify-content:center;align-items:center;overflow:hidden;position:relative;border-radius:3px;background:#1a3b4ba8;padding:0;width:var(--chip);max-width:var(--chip);height:100%;min-width:0}
#nf .ac-slot .bay-art{width:100%;height:auto;max-height:100%}
#nf .ac-slot.is-stored{border-style:dashed;border-color:#94a9b871;background:#0a1720}
#nf .ac-slot.is-stored .bay-art{opacity:.63}
#nf .ac-slot.is-loaded{border-color:var(--accent);background:#1650558a}
#nf .ac-slot:is(:hover,:focus-visible){border-color:var(--gold);outline:1px solid var(--gold);outline-offset:1px;background:#524e3d}
#nf .ac-slot.is-stored:is(:hover,:focus-visible) .bay-art{opacity:1}
#nf .ac-level{position:absolute;inset:auto 0 1px;display:flex;justify-content:center;gap:2px;height:2px}
#nf .ac-level i{width:28%;background:#a2bcc35c}
#nf .ac-level .installed{background:var(--accent)}
#nf .ac-first{display:flex;color:#d0dfdf;width:100%;height:100%;border:1px dashed #a3c4cb55;background:#11273270;border-radius:3px;letter-spacing:.005em;font-size:clamp(11px,1.07cqw,14px);gap:7px;justify-content:center}
#nf .ac-first b{font-size:1.25em;line-height:1;font-weight:500;color:var(--accent)}
#nf .ac-first:is(:hover,:focus-visible){color:var(--gold);border-color:currentColor}
#nf .ac-caption{pointer-events:none;position:absolute;left:48.5%;top:calc(var(--edge) + 1px);transform:translateX(-50%);text-align:center;font:550 clamp(10px,1.02cqw,13px)/1.3 var(--mono);color:#aac2cd;letter-spacing:.04em}
#nf .ac-caption b{color:#ffdc95;font-weight:700}
#nf .ac-caption span{display:block;letter-spacing:.13em;text-transform:uppercase;font-size:.86em;margin-top:3px}
#nf .ac-caption.popping{color:var(--gold);padding:6px 12px;border:1px solid #ceab7299;background:#071821ed;border-radius:4px;max-width:42cqw}
#nf .ac-caption.popping span{color:#eaf4f5;letter-spacing:0;text-transform:none;font-size:1em}
#nf dialog.ac-view{padding:0;background:#091921;color:white;border:1px solid #a6c1cb5e;border-top:3px solid var(--gold);border-radius:2px;box-shadow:0 12px 45px #010309a6;width:min(620px,93vw);max-height:94dvh;overflow:auto;overscroll-behavior:contain}
#nf dialog.ac-view::backdrop{background:#020811b8}
#nf .ac-content{background:radial-gradient(ellipse at 2% 20%,#193543,transparent 76%);padding:clamp(17px,3vw,34px)}
#nf .ac-close{position:absolute;right:11px;top:11px;border:1px solid var(--rule);width:35px;height:35px;border-radius:3px}
#nf .ac-id{display:grid;grid-template-columns:128px auto;align-items:center;gap:18px;padding-right:24px}
#nf .ac-id .bay-art{width:100%}
#nf .ac-view .bay-meta{color:var(--gold)}
#nf .ac-id h3{margin:7px 0;color:#fff8e9;font-weight:720;letter-spacing:-.034em;font-size:clamp(24px,3.1vw,37px);line-height:1.08}
#nf .ac-view p{margin:12px 0 19px;font-size:16px;line-height:1.5;color:#d4e4e6}
#nf .ac-view .ac-usage{margin:9px 0;color:#acd0d5;font-size:14px}
#nf .ac-view .ac-state{color:var(--teal);font:560 13px/1.26 var(--mono)}
#nf .ac-open{margin-top:22px;padding:12px 20px;gap:12px;min-height:43px;background:var(--gold);color:var(--ink);font-weight:680;clip-path:polygon(0 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%)}
#nf .ac-open:is(:hover,:focus-visible){background:#ffe5b6}
@media(min-width:1040px) and (max-width:1360px){#nf .bay-main:not(.bay-overview) .bay-tabs button{font-size:clamp(11px,1.06vw,14px);gap:4px}}
@media(max-width:1180px){#nf .bay-main:not(.bay-overview) .bay-tabs .bay-meta{display:none}}
@media(max-height:680px){
 #nf .bay-main.bay-overview{padding:8px 0}
 #nf .bay-overview .bay-grid{min-height:216px;margin-top:7px}
 #nf .bay-overview .bay-tabs{margin-top:5px}
}
@media(max-height:530px) and (orientation:landscape){
 #nf .bay-main.bay-overview{padding:4px 0}
 #nf .bay-overview .bay-grid{min-height:156px;margin-top:5px}
 #nf .bay-overview .bay-tabs{margin:0}
 #nf .bay-overview .bay-line{display:none}
 #nf .ac-deck{--sp:clamp(3px,1.9cqh,8px);--edge:clamp(4px,2.75cqh,9px);--chip:clamp(22px,min(3.85cqw,11cqh),36px)}
 #nf .ac-head b{font-size:12px}
 #nf .ac-head small{font-size:9px;margin-top:1px}
 #nf .ac-head svg{width:11px;height:11px}
 #nf .ac-first{font-size:11px}
 #nf .ac-caption{font-size:9px}
 #nf .ac-caption.popping{padding:3px 8px}
 #nf .ac-content{padding:14px 20px}
 #nf .ac-id{grid-template-columns:74px auto;gap:12px}
 #nf .ac-id h3{font-size:22px;margin:4px 0}
 #nf .ac-view p{font-size:14px;margin:10px 0;line-height:1.35}
 #nf .ac-view .ac-usage{font-size:12px;line-height:1.35}
 #nf .ac-open{margin-top:9px;padding:7px 15px;min-height:32px;font-size:13px}
}
@media(max-width:870px){
 #nf .bay-main:not(.bay-overview) .bay-tabs .bay-category{font-size:clamp(10px,1.44vw,12px);padding-inline:0;gap:0}
 #nf .bay-tabs .bay-summary svg{display:none}
 #nf .ac-head em{display:none}
 #nf .ac-slot{min-height:22px}
 #nf .bay-tabs .bay-category{white-space:nowrap}
}
@container baytabs (width < 430px){
 #nf .bay-tabs .bay-category,#nf .bay-tabs .bay-category:last-child{flex:1 1 auto}
}
@container baytabs (width < 336px){
 #nf .bay-tabs .bay-summary svg{display:block}
 #nf .bay-tabs .bay-summary span{display:none}
}
@media(max-width:559px){
 #nf .bay-overview .bay-grid{min-height:274px}
 #nf .ac-deck{--sp:5px;--edge:4px}
 #nf .ac-pod{width:31%}
 #nf .ac-g0,#nf .ac-g4{width:29%}
 #nf .ac-g3{left:50%}
 #nf .ac-head small{font-size:9px}
 #nf .ac-head b{font-size:12px}
 #nf .ac-id{grid-template-columns:70px auto}
}
`
G.workshop=function(game,root,modal,{icon,insignia}){
 const style=document.createElement('style');style.textContent=css+awardsCss+overviewCss;document.head.append(style)
const units=[
 ['high','low','nv','thermal','watch','computer'],
 ...[1,2,3,4].map(group=>G.hangar.catalog.filter(k=>k.group===group).map(k=>k.id))
]
const names=['Airframe','25 mm','40 mm','120 mm','Ground crew']
const subtitles=['Aircraft systems','Rotary','Cannon','Howitzer','Ground equipment']
 const {byId,rank,price,steps,names:rounds,charges}=G.hangar,{bank}=game.hangar
 let group=0,which='high',status=''
 const key=(name)=>modal.querySelector('.bay-'+name)
 const count=k=>units[k].reduce((n,id)=>n+rank(bank.data,id),0)
 const total=k=>units[k].reduce((n,id)=>n+byId[id].stages,0)
 const tabs=()=>ctrl('overview',icon('launch',15)+'<span>Overview</span>','bay-category bay-summary','aria-label="Overview" title="Overview" aria-pressed="'+overview+'"')+names.map((name,i)=>ctrl('tab-'+i,`${name} <span class="bay-meta">${count(i)}/${total(i)}</span>`,'bay-category','aria-pressed="'+(!overview&&i===group)+'"')).join('')
 function title(k){
  if(charges[k.id])return 'Sonic charge'
  if(k.path)return k.stat
  return ({computer:'Targeting',wave:'Concussion',ember:'Thermal'})[k.id]||k.title
 }
 // A round can be owned without being in the breech. The same applies
 // to the ground crew’s single sonic rig. Use the actual selection here.
 const available=id=>rank(bank.data,id)>0
 function statusOf(id){
  const k=byId[id],d=bank.data
  if(charges[id])return 'Fitted'
  if(Object.hasOwn(rounds,id))return id===d.round?'Loaded':'In reserve'
  return 'Fitted'
 }
 function fittedTitle(k){
  if(charges[k.id])return k.title
  if(k.path==='he')return G.hangar.powerNames[rank(bank.data,k.id)]+' rounds'
  return title(k)
 }
 function mounted(){
  const data=bank.data,fit=G.hangar.fit(data),guns=fit.guns
  const label=i=>names[i]+(i&&i<4?'<em>'+subtitles[i]+'</em>':'')
  function note(i){
   if(i===0)return (fit.min===fit.max?fit.min/1000:fit.min/1000+'–'+fit.max/1000)+' km · '+['EO',available('nv')?'NV':'',available('thermal')?'IR':''].filter(Boolean).join('/')
   if(i===4)return fit.charge?'Sonic · '+charges[fit.charge].radius+' m':(available('guard')?'Rifles':'Handguns')+(available('sentry')?' · Alarm':'')
   const g=guns[i-1],kind=i===3&&fit.round!=='plain'?rounds[fit.round]:g.designation+' '+Math.round(g.mult*100)+'%'
   return kind+' · '+g.capacity+(g.capacity===1?' round':' rounds')
  }
  function slot(id){
   const k=byId[id],level=rank(data,id),state=statusOf(id)
   const levelBar=k.stages>1?'<span class="ac-level" aria-hidden="true">'+Array.from({length:k.stages},(_,j)=>'<i class="'+(j<level?'installed':'')+'"></i>').join('')+'</span>':''
   const css=state==='In reserve'?' is-stored':state==='Loaded'||charges[id]?' is-loaded':''
   return ctrl('inspect-'+id,art(charges[id]?charges[data.charge].tile:k.tile)+levelBar,'ac-slot'+css,'aria-label="'+names[k.group]+' · '+fittedTitle(k)+' · '+state+'" aria-haspopup="dialog"')
  }
  function stationCard(i){
   const parts=units[i].filter(available)
   const rows=parts.length?parts.map(slot).join(''):ctrl('tab-'+i,'<b>+</b> View upgrades','ac-first','aria-label="View '+names[i]+' upgrades"')
   return `<section class="ac-pod ac-g${i}" data-part="${i}" aria-label="${names[i]}">
    ${ctrl('tab-'+i,'<span><b>'+label(i)+'</b><small>'+note(i)+'</small></span>'+icon('right',16),'ac-head','aria-label="Upgrade '+names[i]+'"')}
    <div class="ac-slots">${rows}</div>
   </section>`
  }
  return `<div class="ac-deck">
   <div class="ac-art"><img alt="Port side of Bravo Two with its three guns" width="1920" height="800" draggable="false" src="nightfall-fitted.png"></div>
   <svg class="ac-wiring" aria-hidden="true" focusable="false"></svg>
   ${[0,4,1,3,2].map(stationCard).join('')}
   <div class="ac-caption"></div>
  </div>`
 }
 let overview=true,layout=null
 function wire(){
  const chart=modal.querySelector('.ac-deck'),artwork=chart.querySelector('.ac-art'),overlay=chart.querySelector('.ac-wiring')
  const hint=chart.querySelector('.ac-caption')
  // Project once on layout changes, including CSS zoom and iPad resize.
  // The ground equipment is a separate station, with no aircraft pin.
  function draw(){
   const a=chart.getBoundingClientRect(),b=artwork.getBoundingClientRect()
   if(!a.width||!a.height)return
   overlay.setAttribute('viewBox','0 0 '+a.width+' '+a.height)
   const points=[[384,571],[661,547],[1232,554],[1098,584]]
   overlay.innerHTML=points.map(([u,v],i)=>{
    const part=chart.querySelector('.ac-g'+i).getBoundingClientRect()
    const x=(b.left-a.left)+b.width*u/1920,y=(b.top-a.top)+b.height*v/800
    const px=part.left-a.left+part.width*(i?.5:.23),py=(i?part.top:part.bottom)-a.top
    const mid=i?py-(py-y)*.34:y
    const path=i?'M'+px+' '+py+' V'+mid+' L'+x+' '+(y+6):'M'+px+' '+py+' V'+mid+' H'+(x-5)
    const size=a.width<840?3.6:5.8
    return `<g data-point="${i}"><path d="${path}"/><circle cx="${x}" cy="${y}" r="${size}"/><circle class="tip" cx="${x}" cy="${y}" r="${size*.38}"/></g>`
   }).join('')
  }
  function announce(node){
   const id=node?.closest('.ac-slot')?.dataset.act?.slice('bay-inspect-'.length),k=byId[id]
   const section=node?.closest('.ac-pod')?.dataset.part
   for(const g of overlay.children)g.classList.toggle('lit',g.dataset.point===section)
   hint.classList.toggle('popping',!!k)
   if(!k){
    const spare=units.some(group=>group.some(id=>available(id)&&statusOf(id)==='In reserve'))
    hint.innerHTML=bank.data.owned.length?'<b>Inspect equipment</b><span>'+(spare?'Dashed · In reserve':'Select a symbol')+'</span>':'<b>Standard aircraft</b><span>Select a station</span>'
    return
   }
   const reading=G.hangar.readings(bank.data,k)
   hint.innerHTML='<b>'+fittedTitle(k)+'</b><span>'+statusOf(id)+' · '+reading.stages[rank(bank.data,id)]+'</span>'
  }
  layout=new ResizeObserver(draw);layout.observe(chart)
  chart.onpointerover=chart.onfocusin=e=>announce(e.target)
  chart.onpointerleave=()=>announce(chart.contains(document.activeElement)?document.activeElement:null)
  chart.onfocusout=e=>announce(e.relatedTarget)
  draw();announce()
 }
 function dismiss(){
  layout?.disconnect();layout=null
  hideDetails()
 }
 function hideDetails(){
  const dialog=modal.querySelector('dialog.ac-view')
  if(!dialog)return false
  dialog.close();dialog.remove();return true
 }
 function inspect(id){
  if(!overview||!byId[id]||!available(id))return
  const k=byId[id],d=bank.data,n=rank(d,id),state=statusOf(id)
  const {stages,what,more}=G.hangar.readings(d,k)
  const dialog=document.createElement('dialog')
  dialog.className='ac-view'
  dialog.setAttribute('aria-labelledby','ac-name')
  const row=stages.map((s,i)=>'<span class="'+(n===i?'current':n+1===i?'next':'')+'"><em>'+(n===i?state:n+1===i?'Next':i?'Previous':'Base')+'</em><b>'+s+'</b></span>').join(icon('right',13))
  const status=state+(k.stages>1?' · Level '+n+' / '+k.stages:'')
  const show=state!=='In reserve'&&price(d,id)?'Upgrade in ':'View in '
  dialog.innerHTML=`<div class="ac-content">
   ${ctrl('dismiss',icon('close',17),'ac-close','aria-label="Close details" autofocus')}
   <div class="ac-id">${art(charges[id]?charges[d.charge].tile:k.tile)}<div>
    <div class="bay-meta">${names[k.group]} / ${k.code}</div>
    <h3 id="ac-name">${k.title}</h3>
    <div class="ac-state">${status}</div></div></div>
   <p>${k.desc}</p>
   <div class="bay-meta">${what}</div>
   <div class="bay-step">${row}</div>
   <p class="ac-usage">${charges[id]?charges[d.charge].name+' · '+charges[d.charge].seconds+' s recharge. '+k.detail:more||k.detail}</p>
   ${ctrl('visit-'+id,show+names[k.group]+' '+icon('right',15),'ac-open')}
   </div>`
  dialog.addEventListener('cancel',e=>{e.preventDefault();hideDetails()})
  dialog.addEventListener('click',e=>{if(e.target===dialog)hideDetails()})
  modal.append(dialog);dialog.showModal()
 }
 function card(id){
  const k=byId[id],n=rank(bank.data,id),max=k.stages,cost=price(bank.data,id),sonic=charges[id]&&charges[bank.data.charge||id],ultimate=id==='computer'||!!sonic
  const state=cost?money(cost):statusOf(id)==='In reserve'?'Owned':statusOf(id)
  const dots=Array.from({length:max+1},(_,i)=>'<i class="'+(i&&i<=n?'mounted':i===0?'service':'')+'"></i>').join('')
  const {what,summary,band,symbol}=G.hangar.readings(bank.data,k)
  const reading=k.path==='he'?'<strong>'+G.hangar.powerNames[n]+' '+band[0]+'%</strong>':sonic?`<strong>${sonic.radius} m</strong><span>·</span><span>${sonic.seconds} s</span>`:band.length===2?`<span>${band[0]}${symbol==='%'?'%':''}</span><span class="bay-to">→</span><strong>${band[1]}</strong>`:`<strong>${band[0]}</strong>`
  return ctrl('item-'+id,`<div class="bay-pic">${art(sonic?.tile??k.tile)}${ultimate?'<span class="bay-prime'+(sonic?' sr'+sonic.radius:'')+'">'+(sonic?'SONIC':'ULT')+'</span>':''}</div>
    <div class="bay-under"><b>${title(k)}</b>
    <span class="bay-metric">${reading}<small class="${symbol==='%'?'percent':''}">${sonic||k.path==='he'?'':symbol}</small></span>
    <span class="bay-meta ${cost?'':'bay-have'}">${state}<span class="bay-dots" aria-hidden="true">${dots}</span></span></div>`,
    'bay-card','aria-pressed="'+(id===which)+'" title="'+k.title+' · '+what+' · '+summary+'" aria-label="'+title(k)+' · '+what+' · '+summary+' · '+state+'"')
 }
 function grid(){
  const n=units[group],choice=group===3
  const cells=n.map(card).join('')
  if(!group||group===4)return cells
  const id=bank.data.round
  if(choice&&n.some(k=>Object.hasOwn(rounds,k)&&rank(bank.data,k))){
   const d=bank.data,enabled=G.hangar.cycleList(d)
   const buttons=Object.keys(rounds).filter(k=>k==='plain'||rank(d,k)).map(k=>{
    const code=k==='plain'?G.hangar.powerNames[rank(d,'he120')]:G.hangar.letter[k]
    const on=enabled.includes(k),only=on&&enabled.length===1
    return ctrl('rack-'+k,'<b>'+code+'</b><span>'+(only?'Only':on?'Unload':'Add')+'</span>','bay-toggle',
     'aria-pressed="'+on+'" title="'+(only?'Keep one round loaded':on?'Unload ':'Add ')+(!only?code:'')+'"'+(only?' disabled':''))
   }).join('')
   return cells+'<div class="bay-spec bay-rack"><span class="bay-meta">Ammo cycle</span>'+buttons+'</div>'
  }
  const head=choice?(id==='plain'?G.hangar.powerNames[rank(bank.data,'he120')]:G.hangar.letter[id]):subtitles[group]
  const desc=choice?(n.some(k=>Object.hasOwn(rounds,k)&&rank(bank.data,k))?'Press '+group+' again to change and reload':'Standard power upgrades apply automatically'):'Fitted across all missions.'
  return cells+`<div class="bay-spec"><span class="bay-meta">${choice?'Loaded':names[group]}</span><strong>${head}</strong><small>${desc}</small></div>`
 }
 function detail(){
  const k=byId[which],d=bank.data,n=rank(d,which),cost=price(d,which),short=cost-d.credits
  const sonic=charges[which]&&charges[G.hangar.tiers[n]||d.charge],selected=sonic&&n?which:d.round
  const active=which===selected,canSelect=Object.hasOwn(rounds,which)&&n>0
  const {stages,what,more}=G.hangar.readings(d,k)
  const book=game.campaign.book
  const trade=group===4&&!n?G.campaign.equipment.find(q=>q.id===k.id):null
  const issue=trade&&book.completed()>=trade.any&&book.money()>=trade.cost&&!book.stale
  const slot=(k.group?names[group]:'Airframe')+' / '+what
  const automatic=sonic&&n&&active
  const hint=automatic?'If charged, fire before a breach kills the last person at a required post.':sonic?'Ready on arrival. Press Z to fire.':trade?(book.completed()>=trade.any?'Story supply · '+book.money()+' available. '+(issue?'Choose either payment.':'This kit needs '+trade.cost+'.'):'Or spend '+trade.cost+' supply after Flight '+String(trade.any).padStart(2,'0')+'.'):k.recover&&!d.recovered.includes(k.id)?(n?'Credited back after Flight ':'Free after Flight ')+book.find(k.recover).number+(n?'.':'. Early purchase refunded.'):''
  const label=cost?(short>0?'Need '+money(short)+' more':(n?'Upgrade':'Fit')+'   ·   '+money(cost)):tick+' '+(statusOf(which)==='In reserve'?'Owned':statusOf(which))
  const buy=ctrl('fit-'+k.id+'-'+n,label,cost?'bay-fit':'bay-equipped',!cost||short>0?'disabled':'')
  const select=automatic?ctrl('failsafe-'+which,'<i aria-hidden="true"></i>Failsafe '+(d.failsafe?'on':'off'),'bay-auto','role="switch" aria-label="Sonic failsafe" aria-checked="'+d.failsafe+'" title="'+hint+'"'):issue?ctrl('issue-'+k.id,'Use '+trade.cost+' supply','bay-alt'):canSelect?ctrl('load-'+(active?'plain':k.id),active?'Use '+G.hangar.powerNames[rank(d,'he120')]:'Load '+G.hangar.letter[k.id],'bay-alt'):''
  return `<div class="bay-blueprint">${art(sonic?.tile??k.tile)}<span class="bay-meta">${k.code}</span><span class="bay-meta">${subtitles[group]}</span></div>
   <div class="bay-copy">
   <div class="bay-meta">${slot} <span> / ${k.code}</span></div>
   <h3>${k.title}</h3>
   <p>${k.desc}</p>
   <p class="bay-engineering">${sonic?(n?'Fitted · '+charges[d.charge].name+' · '+charges[d.charge].radius+' m · '+charges[d.charge].seconds+' s':'One slot · Three tiers'):more||k.detail}</p>
   <div class="bay-step">${sonic?G.hangar.tiers.map((id,i)=>`<span class="${n===i+1?'current':n===i?'next':''}"><em>${charges[id].name}</em><b>${charges[id].radius} m · ${charges[id].seconds} s</b></span>`).join(''):stages.map((s,i)=>`<span class="${n===i?'current':n+1===i?'next':''}"><em>${n===i?'Current':n+1===i?'Next':n>i?'Previous':'Final'}</em><b>${s}</b></span>`).join(icon('right',13))}</div>
   <div class="bay-footnote" role="status">${bank.volatile?'Session only. Storage is unavailable.':status?'<b>'+status+'</b>':hint||(canSelect?'Loaded · '+(selected==='plain'?G.hangar.powerNames[rank(d,'he120')]:rounds[selected]):(group?'Shared by Story and Open World.':'Fitted for every flight.'))}</div>
   <div class="bay-buttons">${buy}${select}</div></div>`
 }
 function refresh(){
  bank.refresh()
  root.querySelector('#nf-balance').textContent=money(bank.data.credits)
 }
 function render(){
  const current=modal.contains(document.activeElement)?document.activeElement?.dataset.act:null
  key('credit').innerHTML=storeIcon+money(bank.data.credits)
  dismiss()
  key('tabs').innerHTML=tabs()
  key('main').classList.toggle('bay-overview',overview)
  key('line').querySelector('h2').textContent=overview?'Aircraft loadout':'Equipment'
  key('grid').classList.toggle('bay-heavy',!overview&&group===3)
  key('grid').classList.toggle('bay-roster',!overview&&group===4)
  key('grid').innerHTML=overview?mounted():grid()
  key('read').innerHTML=overview?'':detail()
  const active=units.flat().filter(id=>available(id)&&statusOf(id)!=='In reserve').length
  key('status').innerHTML='<i></i>'+(overview?active+' fitted · '+game.campaign.book.money()+' supply':count(group)+' / '+total(group)+(group===4?' owned':' fitted'))
  if(overview)wire()
  if(current)(modal.querySelector('[data-act="'+current+'"]')||modal.querySelector('[data-act="bay-item-'+which+'"]'))?.focus({preventScroll:true})
 }
 function station(i){
  if(!units[i])return
  overview=false
  // Compare the same attribute across guns without hunting for it again.
  const path=byId[which].path
  const match=path?units[i].find(id=>byId[id].path===path):units[i].find(id=>byId[which].boost===byId[id].boost&&Object.hasOwn(rounds,id))
  group=i;which=match||units[i][0]
 }
 function enter(from){
  refresh();status=''
  modal.setAttribute('aria-label','Aircraft hangar')
  const quick=game.isTitle,active=!quick&&(!from||from==='pause')
  modal.innerHTML=`<div class="bay-shell">
    <div class="bay-top">${insignia}<div class="bay-brand"><span class="bay-meta">OH-CAD / AC-130C</span>Hangar</div>
     <div class="bay-credit"></div>${ctrl('close',icon('close',20),'bay-back','aria-label="Close hangar" title="Close hangar (Esc)"')}</div>
    <div class="bay-main"><div class="bay-left">
     <div class="bay-line"><h2>Equipment</h2><span class="bay-meta bay-status"></span></div>
     <div class="bay-tabs" role="group" aria-label="Aircraft station"></div>
     <div class="bay-grid" role="group" aria-label="Upgrades"></div>
    </div><div class="bay-read" role="region" aria-label="Selected equipment"></div></div>
    <div class="bay-bottom">
     <div class="bay-income">${active?'<b>Available on resume</b>Magazine capacity changes on your next reload. Rounds already in flight stay the same.':'<b>Need more equipment?</b>Fly Open World missions for credits. Story flights also earn supply for your ground crew.'}</div>
     ${quick?ctrl('easy','Easy calls <span>Map</span>','bay-earn')+ctrl('patrol','Open World '+icon('right',15),'bay-earn'):ctrl('close',active?from==='pause'?'Back to pause':'Back to flight':'Back to debrief','bay-earn')}
    </div>
   </div>`
  render();modal.scrollTop=0;key('back').focus({preventScroll:true})
 }
 function action(cmd){
  status=''
  const [type,id,level]=cmd.split('-')
  if(type==='dismiss'){hideDetails();return}
  if(type==='inspect'){inspect(id);return}
  if(type==='visit'&&byId[id]&&available(id)){
   hideDetails();station(byId[id].group);which=id
   refresh();render()
   modal.querySelector('[data-act="bay-item-'+id+'"]')?.focus({preventScroll:true})
   return
  }
  if(type==='overview')overview=true
  else if(type==='tab'&&units[id])station(Number(id))
  else if(overview)return
  else if(type==='item'&&units[group].includes(id))which=id
  else if(type==='fit'&&which===id){
   // A stale double click cannot purchase the following stage.
   bank.refresh()
   if(rank(bank.data,id)===Number(level)&&bank.buy(id)){
    const k=byId[id]
    if(k.path==='he'){
     status=names[group]+' · '+G.hangar.readings(bank.data,k).stages[rank(bank.data,id)]+' power'
    }else status=Object.hasOwn(rounds,id)?names[group]+' · '+rounds[id]+(game.isTitle?' selected':' · Reload on resume'):k.title+' fitted'+(k.stages===2?' · '+steps[rank(bank.data,id)]:'')
   }else status='Account refreshed. Check the current fit.'
  }else if(type==='issue'&&group===4&&which===id){
   bank.refresh()
   const book=game.campaign.book
   if(!bank.owned(id)&&!book.stale&&book.issue(id)){
    bank.sync(book)
    status=byId[id].title+' fitted · '+book.money()+' supply left'
   }else status='Account refreshed. Check the current fit.'
  }else if(type==='failsafe'&&id===which&&group===4&&charges[id]){
   if(!bank.setFailsafe(id,!bank.data.failsafe))status='Check the fitted charge.'
  }else if(type==='rack'&&group===3){
   if(bank.toggleRound(id))status=G.hangar.cycleList(bank.data).length===1?'One type loaded. Cycling off.':'Ammo cycle updated.'
   else status='Keep one type loaded.'
  }else if(type==='load'&&bank.select(id,group-1))status=(id==='plain'?G.hangar.powerNames[rank(bank.data,'he120')]:rounds[id])+(game.isTitle?' selected.':' · Reload on resume')
  refresh();render()
 }
 return {enter,refresh,action,station,dismiss,hideDetails}
}
})(window.Nightfall ||= {})

// The lead cue observes the rendered track, never a future path, shelter
// destination, or nav field. It only returns a suggested point in the world.
;(function(G){
'use strict'
G.leadComputer=function(game){
 const T=window.THREE,hd=new T.Vector3(),v=new T.Vector3(),predicted=new T.Vector3()
 const line=new T.Ray(),camera=game.env.camera
 let track=null,touched=-10,sampled=-10,checkAt=0,velX=0,velY=0
 const result={contact:null,point:predicted,time:0}
 function clear(){track=result.contact=null;sampled=touched=-10;checkAt=0}
 function invalid(m){return !G.visibleContact(m)}
 function visible(m){
  if(game.world?.screened||!game.world?.cover)return true
  line.origin.setFromMatrixPosition(camera.matrixWorld)
  line.direction.copy(m.p).sub(line.origin)
  line.direction.z+=m.type===8?4.7:1.75
  const dist=line.direction.length()
  if(dist<2)return false
  line.direction.multiplyScalar(1/dist)
  return !game.world.cover(line,dist-.3)
 }
 function update(w,h){
  const {t,swarm,aim,handling:sim,air}=game
  if(!game.hangar.computer||!G.canTrack(game)){
   if(track)clear()
   return null
  }
  let near=null,score=Infinity,seen=false
  const gate=Math.max(9,Math.min(14,h*.012))
  for(const m of swarm.mobs){
   if(invalid(m))continue
   v.copy(m.p).project(camera)
   if(Math.abs(v.x)>1||Math.abs(v.y)>1||Math.abs(v.z)>1)continue
   if(m===track)seen=true
   const x=(v.x+1)*w*.5,y=(1-v.y)*h*.5,dx=aim.x-x,dy=aim.y-y
   if(Math.abs(dx)>gate*3||Math.abs(dy)>gate*8)continue
   // The silhouette runs from the feet to just above the head. Pick the
   // nearest point of that segment, including tall targets at full zoom.
   hd.copy(m.p);hd.z+=m.type===8?6.2:2.55;hd.project(camera)
   const sx=(hd.x-v.x)*w*.5,sy=(v.y-hd.y)*h*.5
   const f=Math.max(0,Math.min(1,(dx*sx+dy*sy)/(sx*sx+sy*sy+.0001)))
   const q=(dx-f*sx)**2+(dy-f*sy)**2
   const d=q*(m===track?.67:1)
   if(d<score&&q<gate*gate){near=m;score=d}
  }
  if(track&&(!seen||t<touched||t-touched>G.handling.ranges.lock))clear()
  if(near){
   if(near!==track){
    if(!visible(near)){clear();return null}
    track=near;velX=near.vx||0;velY=near.vy||0
    checkAt=t+.105;sampled=t
   }
   touched=t
  }
  if(!track)return null
  if(t>=checkAt){
   if(!visible(track)){clear();return null}
   checkAt=t+.105
  }
  const f=1-Math.exp(-Math.max(0,t-sampled)*10)
  velX+=((track.vx||0)-velX)*f;velY+=((track.vy||0)-velY)*f;sampled=t
  // Re-evaluate the slant range to the estimated point. This uses exactly
  // the selected gun's delay, including the actual aircraft climb.
  const p=track.p
  predicted.copy(p)
  for(let i=0;i<2;i++){
   const dt=sim.delay(game.weapon,sim.distance(predicted))
   predicted.set(p.x+velX*dt,p.y+velY*dt,p.z)
   result.time=dt
  }
  result.contact=track
  return result
 }
 return {clear,update,get contact(){return track},get prediction(){return track?predicted:null}}
}
})(window.Nightfall ||= {})
