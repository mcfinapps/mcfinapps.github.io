// Operations desk. The game remains mounted behind this view. The city
// chart allocates a canvas only while the map is open.
;(function(G){
'use strict'
const iconPaths={
 book:'M4 3h16v18H4zM8 3v18m3-13h6m-6 4h6m-6 4h4',
 map:'M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3zM9 2v17m6-14v17',
 box:'M3 6l9-4 9 4v12l-9 4-9-4zM3 6l9 4 9-4m-9 4v12M8 4l9 4v5',
 signal:'M12 9a3 3 0 1 1 0 6 3 3 0 1 1 0-6m0 6v7M7 6a8 8 0 0 0 0 12M17 6a8 8 0 0 1 0 12M4 3a12 12 0 0 0 0 18M20 3a12 12 0 0 1 0 18',
 ship:'M3 11l9-3 9 3-3 7H6zM7 9V5h10v4m-5-7v3m0 4v9M2 21h20',
 crew:'M7 13a5 5 0 1 1 10 0M12 8a3 3 0 1 1 0-6 3 3 0 1 1 0 6M3 15v6h18v-6m-15 3h12',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 4v3',
 mark:'M3 12l6 6L21 5',
 home:'M20 12H3m8-8-8 8 8 8',
 time:'M12 22A10 10 0 1 1 12 2a10 10 0 1 1 0 20M12 6v6l5 3',
 sight:'M12 3a9 9 0 1 0 .1 0M12 1v6m0 10v6M1 12h6m10 0h6M11 12h2',
 feed:'M2 5h20v14H2zM5 5v14m4-14v14m4-14v14m4-14v14',
 tool:'M9 8V3h6v5m-6 1-5 4v7h16v-7l-5-4zM4 15h16m-8 0v3',
 exit:'M4 4l16 16M20 4 4 20',go:'M3 12h17M13 5l7 7-7 7',
 air:'M12 1l2 9 8 5-1 2-7-2v5l2 2-4-1-4 1 2-2v-5l-7 2-1-2 8-5z'
}
const svg=(id,w=20)=>'<svg aria-hidden="true" width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="'+iconPaths[id]+'"/></svg>'
const logo=`<svg class="mf-anchor" aria-hidden="true" width="36" height="42" viewBox="0 0 36 42" stroke="currentColor" stroke-width="1.6" fill="none"><path d="M1 1h34v27L18 40 1 28zM5 27l13 9 13-9M5 22l13 8 13-8M10 14h16m-8-8v21M7 18l11-6 11 6M5 5v11m26-11v11"/><circle cx="18" cy="8" r="2.4"/></svg>`
const fmt=n=>String(n).padStart(2,'0')
const bars=()=>'<span aria-hidden="true" class="mf-wave">'+Array.from({length:34},(_,i)=>'<i style="height:'+(3+Math.round(16*(Math.sin(i*.22)**2)*(.26+.74*Math.abs(Math.sin(i*42)))))+'px"></i>').join('')+'</span>'
const cmd=(id,txt,cls='',attrs='')=>'<button type="button" class="'+cls+'" data-act="ops-'+id+'" '+attrs+'>'+txt+'</button>'
const cost=n=>svg('box',16)+' '+n+' supply'
function radio(who,text,stamp=''){
 const [name,channel]=G.manifest.people[who]
 return `<section class="mf-comms"><div class="mf-label">${svg('signal',16)} Radio · ${name} <span> / ${channel}</span>${bars()}</div><blockquote>“${text}”</blockquote>${stamp}</section>`
}
const style=`
#nf .mf-entry{position:relative;display:flex;align-items:center;width:min(418px,100%);min-height:62px;padding:10px 15px;gap:15px;margin-top:clamp(16px,3.8vh,38px);text-align:left;color:#ffdfaa;background:linear-gradient(95deg,#223036de,#162934aa);border:1px solid #e6c08783;border-left:3px solid #ecc389;justify-content:flex-start;clip-path:polygon(0 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%)}
#nf .mf-entry:hover{background:#324143eb}
#nf .mf-entry .mf-anchor{width:26px;height:31px}
#nf .mf-entry b{font-size:18px;letter-spacing:.015em;color:#fff4db}
#nf .mf-entry small{display:block;letter-spacing:.16em;font:600 10px/1.35 var(--mono);text-transform:uppercase;margin-bottom:2px}
#nf .mf-entry>svg:last-child{margin-left:auto}
#nf #nf-intro .nf-title .nf-tiers{margin-top:16px}
#nf #nf-modal.mf-open{display:block;padding:0;overflow:auto;backdrop-filter:none;background:#071219e8;color:#edf2ed;--gold:#ffcf8b;--steel:#879ca5;--blue:#8fd7e5;--line:#b7d5da31;--bg:#0e2028;--edge:clamp(21px,4vw,86px);font:400 15px/1.48 'Helvetica Neue',Arial,sans-serif}
#nf #nf-modal.mf-open.mf-cinema{background:linear-gradient(94deg,#041017f7 0%,#08151bed 25%,#07161ccc 45%,#020a1424 83%),linear-gradient(0deg,#08121eb8,transparent 58%)}
#nf #nf-modal.mf-open *{box-sizing:border-box}
#nf .mf-open h1,#nf .mf-open h2,#nf .mf-open h3,#nf .mf-open p,#nf .mf-open blockquote{margin:0;text-wrap:pretty}
#nf .mf-open h1,#nf .mf-open h2,#nf .mf-open h3{line-height:1.04;letter-spacing:-.032em;font-weight:650}
#nf .mf-open h2{font-size:clamp(29px,3vw,54px);font-weight:620}
#nf .mf-open h3{font-size:22px}
#nf .mf-open p{color:#c3d1d4}
#nf .mf-open button:disabled{opacity:.52;cursor:default}
#nf .mf-open button:disabled:hover{color:inherit}
#nf .mf-open button{font:600 14px/1.25 'Helvetica Neue',Arial,sans-serif}
#nf .mf-open .mf-label,#nf .mf-open .mf-stamp{color:var(--gold);font:600 11px/1.35 var(--mono);text-transform:uppercase;display:flex;align-items:center;gap:8px;letter-spacing:.1em}
#nf .mf-open .mf-label span{color:#a7bcc3}
#nf .mf-open .mf-stamp{color:#95afb9}
#nf .mf-open .mf-wrap{display:flex;flex-direction:column;min-height:100%;margin:auto;width:min(100%,2100px);padding:0 var(--edge)}
#nf .mf-open .mf-top{min-height:84px;display:flex;align-items:center;justify-content:space-between;gap:22px;border-bottom:1px solid var(--line)}
#nf .mf-open .mf-logotype{display:flex;align-items:center;gap:14px;color:var(--gold)}
#nf .mf-open .mf-logotype b{color:#f9f4e9;font-size:17px;display:block;letter-spacing:.035em;text-transform:uppercase;white-space:nowrap}
#nf .mf-open .mf-logotype small{display:block;font:600 10px/1.3 var(--mono);letter-spacing:.18em;text-transform:uppercase}
#nf .mf-open .mf-nav{display:flex;align-self:stretch}
#nf .mf-open .mf-nav button{color:#b0c1c6;min-height:45px;padding:1px clamp(12px,1.3vw,32px);border-bottom:2px solid transparent;letter-spacing:.02em;white-space:nowrap;gap:9px}
#nf .mf-open .mf-nav button[aria-current=page]{color:#ffe0ac;border-color:var(--gold);background:linear-gradient(0deg,#ecc5830d,transparent 50%)}
#nf .mf-open .mf-nav button:hover{color:white;background:#d7e5db0f}
#nf .mf-open .mf-aircraft{display:inline-flex;font:650 11px/1.1 var(--mono);white-space:nowrap;letter-spacing:0;border:1px solid #ffcf8b52;padding:10px;gap:7px;color:var(--gold);border-radius:4px}
#nf .mf-open .mf-aircraft:hover{border-color:var(--gold);background:#ffcf8b16}
#nf .mf-open .mf-credit{font:650 12px/1.4 var(--mono);color:var(--gold);letter-spacing:.015em}
@media(max-width:1130px){#nf .mf-open .mf-aircraft b{display:none}}
@media(max-width:645px),(max-height:500px){#nf .mf-open .mf-aircraft{padding:7px 5px;font-size:10px;gap:4px}}
@media(max-width:414px){#nf .mf-open .mf-budget .mf-aircraft{width:32px;font-size:0;gap:0}}
#nf .mf-open .mf-budget{display:flex;align-items:center;gap:clamp(10px,1.4vw,28px)}
#nf .mf-open .mf-close{width:40px;height:40px;border:1px solid var(--line)}
#nf .mf-open .mf-close:hover{border-color:var(--gold)}
#nf .mf-open .mf-fill{flex:1;display:grid;grid-template-columns:minmax(0,1fr);align-content:center;padding:clamp(24px,4.4vh,62px) 0}
#nf .mf-open .mf-task{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(350px,1fr);gap:clamp(28px,4vw,88px)}
#nf .mf-open .mf-stack{display:flex;flex-direction:column;align-items:flex-start;gap:20px;justify-content:center}
#nf .mf-open .mf-scenario{max-width:560px;font-size:clamp(15px,1.04vw,21px)}
#nf .mf-open .mf-comms{align-self:stretch;padding:2px 0 2px 17px;border-left:2px solid var(--blue);max-width:580px}
#nf .mf-open .mf-comms .mf-label{color:var(--blue)}
#nf .mf-open .mf-comms blockquote{margin:6px 0 0;font:500 18px/1.36 system-ui,sans-serif;color:#f1f0e2}
#nf .mf-open .mf-wave{display:inline-flex;align-items:center;gap:2px;margin-left:auto;max-width:36%;overflow:hidden}
#nf .mf-open .mf-wave i{display:block;width:2px;background:#a0e2e899;min-width:1px}
#nf .mf-open .mf-data{display:flex;gap:17px;align-items:center;flex-wrap:wrap;font:500 12px/1.42 var(--mono);color:#c3d3d9}
#nf .mf-open .mf-data>span{display:flex;align-items:center;gap:7px}
#nf .mf-open .mf-data>span:last-child{color:#dfc899}
#nf .mf-open .mf-contract{border-top:1px solid var(--line);padding-top:15px;max-width:600px;align-self:stretch}
#nf .mf-open .mf-contract strong{color:#e9f1f1;font-weight:500;display:block;margin:6px 0;max-width:565px}
#nf .mf-open .mf-contract p{font-size:13px;color:#a6bbc1}
#nf .mf-open .mf-contract em{color:var(--blue);font-style:normal}
#nf .mf-open .mf-row{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
#nf .mf-open .mf-stack>.mf-row{width:100%}
#nf .mf-open .mf-cta,#nf .mf-open .mf-alt{padding:14px 22px;gap:17px;min-height:50px;justify-content:center;letter-spacing:.012em}
#nf .mf-open .mf-cta{color:#07141a;background:var(--gold);min-width:184px;clip-path:polygon(0 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%)}
#nf .mf-open .mf-cta:hover{background:#ffe5b6}
#nf .mf-open .mf-alt{color:#edf4ef;border:1px solid #a1c9d258;background:#101d2761}
#nf .mf-open .mf-alt:hover{color:white;border-color:white}
#nf .mf-open .mf-bare{color:#bbced6;font-size:13px;padding:8px 0;gap:7px}
#nf .mf-open .mf-bare:hover{color:var(--gold)}
#nf .mf-open .mf-note{color:#afc1c8;font-size:13px}
#nf .mf-open .mf-source{justify-content:space-between;min-height:62px;border-top:1px solid var(--line);gap:14px}
#nf .mf-open .mf-source .mf-stamp{font-size:10px;letter-spacing:.075em}
#nf .mf-open .mf-warning{color:#f5ae86;max-width:540px}
#nf .mf-open .mf-intro{max-width:555px;gap:24px;padding-top:1.5vh}
#nf .mf-open .mf-player{width:100%;max-width:570px}
#nf .mf-open .mf-player .mf-comms{min-height:77px}
#nf .mf-open .mf-intro h1{font-family:inherit;font-size:clamp(58px,6.65vw,118px);font-weight:750;line-height:.93;letter-spacing:-.052em;text-transform:uppercase}
#nf .mf-open .mf-intro h1 i{font-weight:300;font-style:normal;color:var(--gold)}
#nf .mf-open .mf-intro p{font-size:clamp(15px,1.04vw,20px)}
#nf .mf-open .mf-intro .mf-rule{height:3px;width:63px;background:var(--gold)}
#nf .mf-open .mf-map{display:flex;flex-direction:column;border:1px solid #789fa44a;min-width:0;background:#0d2028;overflow:hidden}
#nf .mf-open .mf-chart{position:relative;overflow:hidden;flex:1;min-height:292px}
#nf .mf-open .mf-chart canvas{position:absolute;width:100%;height:100%;inset:0;cursor:grab;touch-action:none}
#nf .mf-open .mf-chart canvas:active{cursor:grabbing}
#nf .mf-open .mf-legend{display:flex;align-items:center;justify-content:space-between;min-height:49px;gap:10px;padding:12px 19px;border-top:1px solid #9abaa82e}
#nf .mf-open .mf-legend button{color:#abdfed;gap:7px;font-size:12px}
#nf .mf-open .mf-legend button:hover{color:#fff}
#nf .mf-open .mf-chart .mf-stamp{position:absolute;left:18px;top:18px;font-size:10px;background:#08151bde;padding:7px 10px;pointer-events:none;color:#bfd6d8}
#nf .mf-open .mf-north{position:absolute;top:18px;right:18px;color:#ccdeda;text-align:center;font:700 10px var(--mono);pointer-events:none}
#nf .mf-open .mf-north svg{display:block;margin-top:3px}
#nf .mf-open .mf-scale{position:absolute;bottom:15px;left:18px;font:10px var(--mono);color:#dcf4f3;pointer-events:none}
#nf .mf-open .mf-scale i{display:block;height:5px;border:1px solid currentColor;border-top:0;margin-bottom:4px}
#nf .mf-open .mf-magnify{position:absolute;bottom:18px;right:18px;background:#071519dc;color:#e5efee;border:1px solid #bbd5d78c;width:36px;height:36px;font-size:22px}
#nf .mf-open .mf-pin{position:absolute;width:32px;height:32px;transform:translate(-50%,-50%);border-radius:100%;background:#102029f7;color:#ffd9a1;border:1px solid currentColor;box-shadow:0 2px 12px #02070888}
#nf .mf-open .mf-pin.side{color:#9fe2ff}
#nf .mf-open .mf-pin i{font:600 12px var(--mono)}
#nf .mf-open .mf-pin.focus{background:var(--gold);color:#0a1a1e;border:2px solid #feebc1;width:36px;height:36px;z-index:2;box-shadow:0 0 17px #ffe2aa5e}
#nf .mf-open .mf-pin.focus.side{background:var(--blue);border-color:#e1faff}
#nf .mf-open .mf-pin:hover{border-color:white;color:#fff}
#nf .mf-open .mf-pin span{left:50%;width:max-content;overflow:hidden;text-overflow:ellipsis;pointer-events:none;box-sizing:border-box;font:650 13px/1.2 'Helvetica Neue',Arial,sans-serif;position:absolute;bottom:calc(100% + 13px);padding:7px 11px;background:#071419eb;white-space:nowrap;color:#f5e8ca;border-top:1px solid #efd59999}
#nf .mf-open .mf-pin span.below{top:calc(100% + 13px);bottom:auto}
#nf .mf-open .mf-rail{display:flex;gap:4px;padding-top:11px;width:100%;margin-bottom:3px}
#nf .mf-open .mf-rail i{flex:1;height:4px;background:#334049;display:block}
#nf .mf-open .mf-rail i:is(:nth-child(10),:nth-child(22)){margin-left:10px}
#nf .mf-open .mf-rail i:first-child{margin-left:0}
#nf .mf-open .mf-rail .done{background:#86c0c5}
#nf .mf-open .mf-rail .now{background:var(--gold)}

#nf #nf-intro[inert],#nf #nf-flight[inert]{pointer-events:none}
#nf:has(#nf-modal.mf-open) #nf-intro,#nf:has(#nf-modal.mf-open) #nf-flight{visibility:hidden}
#nf .mf-open .mf-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:4.5%;align-items:stretch}
#nf .mf-open .mf-heading{margin-bottom:26px;display:grid;gap:12px}
#nf .mf-open .mf-heading p{max-width:760px}
#nf .mf-open .mf-line{display:flex;align-items:center;text-align:left;gap:clamp(10px,1.2vw,18px);min-width:0;white-space:normal;border-top:1px solid var(--line);min-height:84px;justify-content:flex-start;padding:15px 0;width:100%;font-weight:500;line-height:1.35}
#nf .mf-open .mf-line:not(:disabled):hover{background:#9cd8df0a;color:var(--gold)}
#nf .mf-open .mf-line>span:nth-child(2){flex:1 1 0;min-width:0;white-space:normal;overflow-wrap:anywhere}
#nf .mf-open .mf-line strong{font-size:17px;font-weight:600;display:block;margin-bottom:4px}
#nf .mf-open .mf-line .mf-note{display:block;color:#bdd1d5;white-space:normal;text-wrap:pretty}
#nf .mf-open .mf-line:disabled{opacity:.72}
#nf .mf-open .mf-line>span:last-child{flex-shrink:0}
#nf .mf-open .mf-code{color:var(--blue);font:500 14px/1.1 var(--mono);letter-spacing:.03em;display:flex;justify-content:center;min-width:32px}
#nf .mf-open .mf-main .mf-code{color:var(--gold)}
#nf .mf-open .mf-pill{display:inline-flex;align-items:center;gap:7px;letter-spacing:.025em;font:600 12px var(--mono);color:var(--gold)}
#nf .mf-open .mf-issued{color:var(--blue)}
#nf .mf-open .mf-metrics{display:flex;align-items:center;flex-wrap:wrap;gap:28px;max-width:780px}
#nf .mf-open .mf-metrics b{display:block;font:480 36px/1.15 var(--mono);letter-spacing:-.05em}
#nf .mf-open .mf-metrics span:first-child b{color:var(--gold)}
#nf .mf-open .mf-metrics small{font-size:12px;color:#b1c2c6}
#nf .mf-open .mf-outcome{max-width:590px}
#nf .mf-open .mf-outcome.mf-loss{max-width:680px;gap:clamp(10px,2.1vh,20px)}
#nf .mf-open .mf-loss h2{font-size:clamp(32px,4.2vw,72px);line-height:1.04}
#nf .mf-open .mf-logline{display:flex;align-items:center;gap:10px 24px;flex-wrap:wrap}
#nf .mf-open .mf-logline .mf-bare{color:#ffdc9b;font-size:13px;font-weight:650;padding:5px 0}
#nf .mf-open .mf-logline .mf-bare:hover{color:#fff}
@media(max-height:540px){
 #nf .mf-open .mf-outcome.mf-loss{gap:8px}
 #nf .mf-open .mf-logline{gap:4px 14px}
 #nf .mf-open .mf-loss .mf-note{line-height:1.35}
}
#nf .mf-open .mf-outcome .mf-player[hidden]{display:none}
#nf .mf-open .mf-outcome .mf-note{line-height:1.55}
#nf .mf-open .mf-outcome .mf-row{gap:12px}
#nf .mf-open .mf-watch{border-left:2px solid #82dbd5;background:linear-gradient(90deg,#103039af,transparent);padding:10px 12px;color:#d4e4e6;max-width:70ch;font-size:clamp(13px,1vw,16px);line-height:1.4}
#nf .mf-open .mf-watch strong{display:flex;align-items:center;gap:8px;color:#b1eee5;font:700 .88em/1.26 var(--mono);letter-spacing:.06em;text-transform:uppercase;margin-bottom:5px}
#nf .mf-open .mf-watch>span{color:#f3d9aa;display:block;margin-top:3px}
#nf .mf-open.mf-reel .mf-watch{display:none}
@media(max-height:540px){
 #nf .mf-open .mf-watch{padding:5px 10px;font-size:12px;line-height:1.28}
 #nf .mf-open .mf-watch strong{margin-bottom:2px}
 #nf .mf-open .mf-watch>span{margin-top:2px}
 #nf .mf-open .mf-outcome .mf-contract{padding-top:2px;font-size:12px;line-height:1.24}
 #nf .mf-open .mf-outcome .mf-contract .mf-label,#nf .mf-open .mf-watch .mf-extra{display:none}
 #nf .mf-open .mf-outcome .mf-credit{line-height:1.2}
 #nf #nf-modal.mf-open .nf-after .mf-stack:has(.mf-watch){gap:5px}
 #nf .mf-open .mf-outcome:has(.mf-watch) .mf-metrics{gap:20px}
 #nf .mf-open .mf-outcome:has(.mf-watch) .mf-metrics span{display:inline-flex;align-items:baseline;gap:6px}
 #nf .mf-open .mf-outcome:has(.mf-watch) .mf-metrics b{font-size:21px}
 #nf .mf-open .mf-outcome:has(.mf-watch) .mf-metrics small{font-size:10px}
 #nf .mf-open:not(.mf-reel) .mf-outcome:has(.mf-watch)>.mf-row{position:sticky;bottom:0;padding:5px 0;background:linear-gradient(to top,#081722 85%,transparent)}
}
#nf .mf-open .mf-outcome h2{font-size:clamp(36px,4.6vw,82px);text-wrap:balance}
#nf .mf-open .mf-outcome p{font-size:clamp(15px,1.08vw,21px)}
#nf .mf-open .mf-pair{display:grid;grid-template-columns:1fr 1fr;gap:8%;max-width:1170px}
#nf .mf-open .mf-pair>section{padding:27px 0;border-top:1px solid var(--line)}
#nf .mf-open .mf-pair .mf-stack{justify-content:flex-start}
#nf .mf-open .mf-pair button{margin-top:auto}
#nf .mf-open .mf-benefit{display:grid;gap:6px;max-width:57ch}
#nf .mf-open .mf-benefit b,#nf .mf-open .mf-active-perk{display:flex;align-items:center;gap:7px;color:#a6e3d3;font-weight:650}
#nf .mf-open .mf-benefit b svg{display:none}
#nf .mf-open .mf-outcome .mf-benefit b svg{display:block}
#nf .mf-open .mf-contract .mf-active-perk{font-size:.87em;margin-top:8px;line-height:1.35}
#nf .mf-open .mf-contract .mf-active-perk svg{flex-shrink:0}
#nf .mf-open .mf-power .mf-heading p{max-width:80ch}
@media(orientation:landscape) and (max-height:510px) and (min-width:620px){
 #nf #nf-modal .mf-fill.mf-power{padding:9px 0}
 #nf .mf-open .mf-power .mf-heading{gap:4px;margin-bottom:10px}
 #nf .mf-open .mf-power .mf-heading p,#nf .mf-open .mf-power .mf-benefit p{font-size:13px;line-height:1.3}
 #nf .mf-open .mf-power .mf-pair{grid-template-columns:repeat(2,minmax(0,1fr));gap:5%}
 #nf .mf-open .mf-power .mf-pair .mf-stack{padding:10px 0 3px;gap:6px}
 #nf .mf-open .mf-power .mf-pair h3{font-size:18px}
 #nf .mf-open .mf-power .mf-benefit{gap:3px;font-size:13px}
 #nf .mf-open .mf-power .mf-pair button{min-height:36px;padding:7px 12px}
 #nf .mf-open .mf-contract .mf-active-perk{font-size:11px;margin-top:3px}
}



#nf .mf-open .mf-index{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr);gap:7%}
#nf .mf-open .mf-index .mf-logbook{align-self:start;display:grid;gap:18px;position:sticky;top:24px}
#nf .mf-open .mf-index .mf-logbook article{display:grid;gap:9px}
#nf .mf-open .mf-index article p{font-size:14px}
#nf .mf-open .mf-sum{max-width:590px}
#nf .mf-open details summary{cursor:pointer;padding:9px 0;color:var(--blue);font-weight:600;font-size:14px;list-style-position:inside}
#nf .mf-open details article{padding:10px 0}
#nf .mf-open .mf-index details[open] article{max-width:450px}
#nf .mf-open .mf-shift{margin-left:auto}
#nf .mf-open.mf-cinema .mf-top,#nf .mf-open.mf-cinema .mf-source{border-color:transparent}
#nf .mf-open.mf-cinema .mf-close{color:#fff;background:#0b19288c}
#nf .mf-open .mf-source .mf-warning{color:#ffd191}
@media(max-height:810px),(max-width:1100px){
 #nf #nf-intro .nf-title .nf-tiers{margin-top:11px}
 #nf .mf-entry{min-height:52px;padding:8px 13px;margin-top:14px}
 #nf #nf-modal.mf-open{--edge:clamp(20px,3vw,42px)}
 #nf .mf-open .mf-top{min-height:66px;gap:10px}
 #nf .mf-open .mf-nav button{font-size:13px;padding:2px 11px}
 #nf .mf-open .mf-source{min-height:47px}
 #nf .mf-open .mf-stack{gap:15px}
 #nf .mf-open .mf-fill{padding:23px 0}
 #nf .mf-open .mf-comms blockquote{font-size:18px}
 #nf .mf-open .mf-line{gap:12px;min-height:69px;padding:12px 0}
 #nf .mf-open .mf-intro h1{font-size:clamp(53px,6.6vw,85px)}
}
@media(max-width:1020px){
 #nf .mf-open .mf-logotype{gap:8px}
 #nf .mf-open .mf-nav button svg{display:none}
 #nf .mf-open .mf-logotype b{font-size:14px}
 #nf .mf-open .mf-logotype small{font-size:9px}
 #nf .mf-open .mf-data{gap:10px}
 #nf .mf-open .mf-task{grid-template-columns:minmax(0,1fr) minmax(345px,1fr);gap:23px}
 #nf .mf-open .mf-line .mf-code{min-width:24px}
 #nf .mf-open .mf-legend{gap:5px;padding:8px 12px}
 #nf .mf-open .mf-legend .mf-stamp{font-size:10px}
}
@media(max-height:660px){
 #nf .mf-entry{min-height:40px;padding:5px 12px;margin-top:10px}
 #nf .mf-entry b{font-size:15px}
 #nf .mf-entry small{font-size:9px;margin:0}
 #nf #nf-intro .nf-title .nf-tiers{margin-top:7px}
 #nf .mf-open .mf-top{min-height:54px}
 #nf .mf-open .mf-source{min-height:38px}
 #nf .mf-open .mf-fill{padding:16px 0}
 #nf .mf-open .mf-intro h1{font-size:52px}
 #nf .mf-open .mf-stack{gap:12px}
 #nf .mf-open .mf-contract{padding-top:10px}
 #nf .mf-open .mf-intro p,#nf .mf-open .mf-scenario,#nf .mf-open .mf-outcome p{font-size:14px}
 #nf .mf-open .mf-intro .mf-rule{display:none}
 #nf .mf-open .mf-cta,#nf .mf-open .mf-alt{padding:10px 16px;min-height:42px}
 #nf .mf-open .mf-comms blockquote{font-size:16px}
}
@media(max-height:500px) and (min-width:741px){
 #nf .mf-entry{min-height:33px;padding:2px 9px;margin-top:4px;gap:9px}
 #nf .mf-entry small{display:inline-block;margin:0 12px 0 0;font-size:9px}
 #nf .mf-entry b{font-size:14px}
 #nf .mf-entry .mf-anchor{height:21px;width:18px}
 #nf #nf-intro .nf-title .nf-tiers{margin-top:4px}
 #nf #nf-modal.mf-open{--edge:max(17px,env(safe-area-inset-left),env(safe-area-inset-right));font-size:13px}
 #nf .mf-open .mf-top{min-height:44px}
 #nf .mf-open .mf-anchor{width:26px;height:29px}
 #nf .mf-open .mf-logotype small{display:none}
 #nf .mf-open .mf-close{width:31px;height:31px}
 #nf .mf-open .mf-nav button{min-height:41px;font-size:12px;padding:0 9px}
 #nf .mf-open .mf-stack{gap:8px}
 #nf .mf-open .mf-intro{max-width:630px;padding-top:0}
 #nf .mf-open .mf-player .mf-comms{min-height:44px}
 #nf .mf-open .mf-intro h1{font-size:40px}
 #nf .mf-open .mf-intro br{display:none}
 #nf .mf-open .mf-intro p,#nf .mf-open .mf-scenario,#nf .mf-open .mf-outcome p{font-size:13px;line-height:1.35}
 #nf .mf-open .mf-data{font-size:11px}
 #nf .mf-open .mf-rail{display:none}
 #nf .mf-open h2{font-size:24px}
 #nf .mf-open .mf-label,#nf .mf-open .mf-stamp{font-size:10px}
 #nf .mf-open .mf-contract p{font-size:11px}
 #nf .mf-open .mf-contract{padding-top:6px}
 #nf .mf-open .mf-contract strong{margin:2px 0}
 #nf .mf-open .mf-comms blockquote{font-size:15px;line-height:1.2;margin-top:3px}
 #nf .mf-open .mf-chart{min-height:220px}
 #nf .mf-open .mf-fill{padding:12px 0}
 #nf .mf-open .mf-legend{min-height:35px}
 #nf .mf-open .mf-source{min-height:27px}
 #nf .mf-open .mf-source .mf-stamp{font-size:9px}
 #nf .mf-open .mf-source .mf-bare{padding:5px}
 #nf .mf-open .mf-heading{margin-bottom:15px}
 #nf .mf-open .mf-cta,#nf .mf-open .mf-alt{font-size:13px;min-height:37px;padding:8px 13px}
}
@media(max-width:740px){
 #nf #nf-modal.mf-open{--edge:max(16px,env(safe-area-inset-left),env(safe-area-inset-right));font-size:14px}
 #nf #nf-modal.mf-open.mf-cinema{background:linear-gradient(100deg,#071620f2,#071620d4)}
 #nf .mf-open .mf-line{display:grid;grid-template-columns:26px minmax(0,1fr);column-gap:11px;row-gap:6px;min-height:0;padding:13px 0}
 #nf .mf-open .mf-line .mf-code{min-width:0;align-self:start;padding-top:1px}
 #nf .mf-open .mf-line strong{font-size:15px}
 #nf .mf-open .mf-line .mf-pill{grid-row:2;grid-column:2;justify-self:start;font-size:11px}
 #nf .mf-open .mf-line .mf-note{font-size:13px}
 #nf .mf-open .mf-top{display:grid;grid-template-columns:1fr auto;min-height:55px;gap:0;padding-top:max(7px,env(safe-area-inset-top))}
 #nf .mf-open .mf-top .mf-nav{grid-row:2;grid-column:1/-1;display:grid;grid-template-columns:repeat(4,1fr)}
 #nf .mf-open .mf-top .mf-nav button{font-size:12px;padding:4px;min-height:39px}
 #nf .mf-open .mf-nav button svg{display:none}
 #nf .mf-open .mf-close{width:34px;height:34px}
 #nf .mf-open .mf-anchor{height:32px;width:28px}
 #nf .mf-open .mf-task,#nf .mf-open .mf-index,#nf .mf-open .mf-list,#nf .mf-open .mf-pair{grid-template-columns:minmax(0,1fr);gap:0}
 #nf .mf-open .mf-fill{padding:18px 0;align-content:start}
 #nf .mf-open.mf-cinema .mf-fill{align-content:center}
 #nf .mf-open .mf-intro{gap:18px}
 #nf .mf-open .mf-intro h1{font-size:clamp(44px,14vw,76px)}
 #nf .mf-open .mf-map{margin-bottom:19px}
 #nf .mf-open .mf-chart{min-height:clamp(154px,25vh,245px)}
 #nf .mf-open .mf-legend{min-height:32px}
 #nf .mf-open .mf-rail{margin:0}
 #nf .mf-open .mf-scenario{max-width:none;gap:11px;font-size:14px}
 #nf .mf-open .mf-scenario h2{font-size:28px}
 #nf .mf-open .mf-source{gap:8px;padding:10px 0 max(12px,env(safe-area-inset-bottom))}
 #nf .mf-open .mf-index .mf-logbook{position:static;margin-bottom:20px}
 #nf .mf-open .mf-index .mf-metrics{gap:20px}
 #nf .mf-open .mf-metrics b{font-size:28px}
 #nf .mf-open .mf-cta{flex:1;min-width:135px}
 #nf .mf-open .mf-comms blockquote{font-size:16px}
 #nf .mf-open .mf-data{font-size:11px}
 #nf .mf-open .mf-heading{margin-bottom:17px}
}
#nf .mf-open .mf-slip{
 position:relative;isolation:isolate;width:min(488px,100%);overflow:hidden;
 padding:17px 22px 18px 34px;border-radius:4px 11px 3px 4px;color:#213b48;
 box-shadow:0 6px 20px #0004,0 2px 3px #0004,inset 0 0 0 1px #fff5;
 background:linear-gradient(115deg,#f9f2d9,#eee6cc 62%,#e0d7bd);text-shadow:none
}
#nf .mf-open .mf-slip:before{content:'';position:absolute;inset:0 auto 0 0;width:22px;border-right:1px solid #a950504d;background:radial-gradient(circle at center,#1d282c 0 2.4px,#968b7e 2.6px,transparent 3.5px) center top/20px 19px repeat-y}
#nf .mf-open .mf-ink,#nf .mf-open .mf-slipline,#nf .mf-open .mf-counter{display:flex;align-items:center;gap:8px;justify-content:space-between;font:600 10px/1.26 var(--mono);letter-spacing:.065em;text-transform:uppercase}
#nf .mf-open .mf-ink{border-bottom:2px solid #24465996;padding-bottom:7px;letter-spacing:.11em}
#nf .mf-open .mf-slipline{letter-spacing:.01em;font-size:12px;padding:10px 0 6px}
#nf .mf-open .mf-slipline span{font-size:10px;opacity:.8;font-weight:600;white-space:nowrap}
#nf .mf-open .mf-pencil{font:italic 17px/23px Georgia,'Times New Roman',serif;color:#273e53;padding-bottom:1px;background:repeating-linear-gradient(transparent 0 22px,#2f61802b 22px 23px)}
#nf .mf-open .mf-counter{padding-top:13px;font-size:10px;letter-spacing:.02em;gap:12px;line-height:1.55}
#nf .mf-open .mf-counter b{font-weight:700;letter-spacing:.08em;white-space:nowrap;border:1px solid #a1402e99;padding:2px 5px;color:#943e2d;transform:rotate(-2.2deg)}
#nf .mf-open .mf-counter span{text-align:right}
#nf .mf-open .mf-slips{display:grid;gap:19px}
#nf .mf-open .mf-slipview{width:min(800px,100%);margin-inline:auto}
#nf .mf-open .mf-slipview .mf-slip{width:100%;max-width:620px}
#nf .mf-open .mf-slipview .mf-pencil{font-size:19px}
@media(max-height:770px),(max-width:850px){#nf #nf-modal.mf-open .mf-index .mf-logbook{position:static}}
@media(max-width:600px){
 #nf .mf-open .mf-slip{padding:14px 14px 14px 28px}
 #nf .mf-open .mf-slip:before{width:18px}
 #nf .mf-open .mf-ink{font-size:9px;letter-spacing:.06em}
 #nf .mf-open .mf-slipline{font-size:11px}
 #nf .mf-open .mf-pencil,#nf .mf-open .mf-slipview .mf-pencil{font-size:16px}
}
/* The return slip is readable on a phone. Keep the sky and ship clear
   until the exchange is over, with an immediate way to view the record. */
#nf #nf-modal.mf-open.mf-reel{overflow:hidden;background:linear-gradient(180deg,#061522c4,transparent 19%,transparent 55%,#05131bd9 95%)}
#nf .mf-open.mf-reel .mf-top,#nf .mf-open.mf-reel .mf-source,#nf .mf-open.mf-reel .mf-outcome>:not(.mf-player){display:none}
#nf .mf-open .mf-handover{display:none}
#nf .mf-open.mf-reel .mf-handover{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-top:max(18px,env(safe-area-inset-top));text-shadow:0 2px 6px #000b}
#nf .mf-reel .mf-handover .mf-label{color:white;letter-spacing:.13em}
#nf .mf-reel .mf-handover button{background:#07141a9e;border-color:#def9ff38;backdrop-filter:blur(8px)}
#nf #nf-modal.mf-reel .mf-fill{align-content:end;padding-bottom:max(4vh,24px,env(safe-area-inset-bottom))}
#nf .mf-open.mf-reel .mf-outcome{max-width:min(800px,88vw)}
#nf .mf-open.mf-reel .mf-outcome .mf-player{max-width:100%;text-shadow:0 2px 6px #02131c}
#nf .mf-open.mf-reel .mf-comms{border-left:2px solid #85e1f4}
#nf .mf-open.mf-reel .mf-comms blockquote{font-size:clamp(18px,1.66vw,34px);line-height:1.26}
#nf .mf-open.mf-reel .mf-comms .mf-label{color:#c3edf6}
#nf .mf-open.mf-reel .mf-comms .mf-label span{color:#dfefee}
#nf .mf-open.mf-reel .mf-wrap{animation:mf-watch 1.5s ease}
@keyframes mf-watch{0%{opacity:0}100%{opacity:1}}
@media(max-width:620px){
 #nf .mf-open.mf-reel .mf-handover .mf-label{font-size:10px;display:block;max-width:55%;line-height:1.65}
 #nf .mf-open.mf-reel .mf-handover .mf-label svg{display:none}
 #nf .mf-open.mf-reel .mf-wave{display:none}
}
@media(max-height:520px){
 #nf .mf-open.mf-reel .mf-handover{padding-top:10px}
 #nf .mf-open.mf-reel .mf-comms blockquote{font-size:16px}
 #nf #nf-modal.mf-reel .mf-fill{padding-bottom:14px}
}
@media(prefers-reduced-motion:reduce){#nf .mf-open.mf-reel .mf-wrap{animation:none}}
@media(orientation:landscape) and (max-height:510px) and (min-width:620px){
 #nf .mf-open .mf-scenario.mf-stack{gap:6px}
 #nf .mf-open .mf-fill{padding:8px 0}
 #nf .mf-open .mf-task{grid-template-columns: minmax(0,1.05fr) minmax(310px,1fr);gap:14px}
 #nf .mf-open .mf-task .mf-map{margin-bottom:0}
 #nf .mf-open .mf-source{min-height:23px}
 #nf .mf-open .mf-top .mf-logotype small{display:none}
 #nf .mf-open .mf-top .mf-logotype b{font-size:14px}
 #nf .mf-open .mf-top .mf-logotype{gap:6px}
 #nf .mf-open .mf-top{min-height:40px;padding-top:0;gap:12px;display:flex}
 #nf .mf-open .mf-top .mf-nav{display:flex}
 #nf .mf-open .mf-top .mf-nav button{min-height:34px;padding:3px 6px}
 #nf .mf-open .mf-source{gap:8px;padding:3px 0 max(3px,env(safe-area-inset-bottom))}
 #nf .mf-open .mf-fill.mf-generator .mf-outcome{max-width:760px;gap:6px}
 #nf .mf-open .mf-fill.mf-generator .mf-outcome h2{font-size:25px}
 #nf .mf-open .mf-fill.mf-generator .mf-outcome p{font-size:13px;line-height:1.25}
 #nf .mf-open .mf-fill.mf-generator .mf-player .mf-comms{min-height:35px}
}
@media(orientation:landscape) and (max-height:379px) and (min-width:620px){
 #nf #nf-modal .mf-fill.mf-power{padding:5px 0}
 #nf .mf-open .mf-power .mf-heading{margin-bottom:5px;gap:3px}
 #nf .mf-open .mf-power .mf-heading h2{font-size:22px}
 #nf .mf-open .mf-power .mf-pair .mf-stack{padding:6px 0 0;gap:5px}
 #nf .mf-open .mf-power .mf-heading p,#nf .mf-open .mf-power .mf-benefit p{font-size:12px;line-height:1.25}
 #nf .mf-open .mf-power .mf-benefit{font-size:12px;gap:2px}
 #nf .mf-open .mf-task .mf-scenario{font-size:12px;line-height:1.26;gap:4px}
 #nf .mf-open .mf-task .mf-contract{padding-top:4px}
 #nf .mf-open .mf-task .mf-contract strong{margin:2px 0}
 #nf .mf-open .mf-rail{display:none}
 #nf .mf-open .mf-task .mf-data,#nf .mf-open .mf-label,#nf .mf-open .mf-task .mf-contract p{font-size:10px}
 #nf .mf-open .mf-task .mf-row{gap:6px}
 #nf .mf-open .mf-task .mf-row .mf-cta{flex:auto}
 #nf .mf-open .mf-task .mf-row .mf-pill{font-size:11px}
 #nf .mf-open .mf-cta,#nf .mf-open .mf-alt{padding:7px 11px;font-size:13px;min-height:35px}
 #nf .mf-open .mf-outcome .mf-player .mf-comms{min-height:38px}
 #nf .mf-open .mf-outcome .mf-comms blockquote{font-size:15px;line-height:1.2}
 #nf .mf-open .mf-task .mf-map{display:flex;flex-direction:column}
 #nf .mf-open .mf-task .mf-scenario h2{font-size:22px}
 #nf .mf-open .mf-task .mf-chart{min-height:160px}
 #nf .mf-open .mf-task .mf-comms blockquote{font-size:13px}
}
`
// The flight log uses the same optional, locally packed voice bank while
// world time is stopped. Leave unrecorded lines in captions only.
function logPlayer(game,container,keys,complete){
 const [rate,,folder]=G.transmissions,{catalog}=G.manifest
 const sound=game.sound
 let index=0,ended=false,timer,playing
 function line(){
  if(ended)return
  if(index>=keys.length){complete?.();return}
  const key=keys[index++],clip=catalog[key]
  if(!clip){line();return}
  if(container)container.innerHTML=radio(clip.who,clip.text)
  const take=G.transmissions[5]?.[clip.clip]
  const duration=take?take[0]/rate:Math.max(3,1+clip.text.length/17)
  const later=()=>{timer=setTimeout(line,(duration+.3)*1000)}
  if(!take||!sound.enabled||!sound.context){later();return}
  const entry=sound.warm?.(folder+take[1]+'?v='+take[2])
  let waiting=true
  // A slow or missing take must never hold up the subtitles or report.
  const ready=()=>{
   if(ended||!waiting)return
   waiting=false;clearTimeout(timer)
   if(sound.enabled&&(entry?.buffer||entry?.element)){
    sound.reading?.(true)
    playing=sound.voice(entry,clip.who==='air'?1:0,duration)
   }
   later()
  }
  if(entry?.element||entry?.buffer||!entry?.pending)ready()
  else {timer=setTimeout(ready,1450);entry.pending.then(ready,ready)}
 }
 line()
 return ()=>{ended=true;clearTimeout(timer);playing?.stop?.();sound.reading?.(false)}
}
function board(game,root,modal){
 const css=document.createElement('style');css.textContent=style;document.head.append(css)
 const {book}=game.campaign,{main,side,variants,opening,people,acts}=G.manifest
 const {title,offer,rank,contacts,routeTime,demand,profile}=G.campaign
 let view='map',item='',release=null,voice=null
 const calls=()=>side.filter(book.open)
 const name=d=>d.kind==='ship'?'M/V Aava · Rauman satama':game.sites[d.site].location
 const metric=rows=>'<div class="mf-metrics">'+rows.map(([n,s])=>`<span><b>${n}</b><small>${s}</small></span>`).join('')+'</div>'
 const tag=d=>d.leadNo?'The Passenger · '+d.number+' / 06':d.side?'Open call '+d.number:'Part '+fmt(d.phase+1)+' / '+acts[d.phase]
 function shelterTip(d){
  if(d.side||d.kind!=='hold'||Number(d.number)>8)return ''
  const options=[
   ['gate','Stops the first breach at each shelter, except against a Big Boy.'],
   ['guard','Gives defenders rifles so they can engage sooner and hit harder.'],
   ['sentry','Sounds an alarm and marks the threatened shelter when infected come within 65 m.']
  ].filter(([id])=>!game.hangar.bank.owned(id))
  if(!options.length)return ''
  const [id,tip]=options.find(([id])=>G.hangar.price(game.hangar.bank.data,id)<=game.hangar.bank.data.credits)||options[0]
  return '<div class="mf-watch" role="note"><strong>Recommended upgrade · '+G.hangar.byId[id].title+'</strong>'+tip+'<span>Hangar → Ground crew · Costs '+G.hangar.price(game.hangar.bank.data,id)+' CR</span></div>'
 }
 const label=d=>d.leadNo?'Lead '+d.number+' / 06':d.side?'Call '+d.number:'Flight '+d.number+' / '+main.length
 const primary=(id,label,pic='go')=>cmd(id,label+svg(pic,19),'mf-cta','data-primary')
 const marker=(id,k)=>`<span class="mf-label">${svg(id,17)} ${k}</span>`
 function refresh(){
  const d=book.next,n=book.completed(),kit=G.hangar.byId[G.hangar.rewardFor(game.hangar.bank.data,d)]
  const w=game.watch,p=w?.lead(),at=p?.site.location.split(' · ')[0]
  const label=d?'Story '+d.number+' / '+main.length:'Chapter I complete · '+n+' / '+main.length+' flights'
  const heading=book.choose?'One generator':d?d.title:w?'Shore watch · '+w.heard.size+' / '+w.posts.length+' stations':'Aava is outbound'
  const hint=d?book.lead?'Violet star for the story. Cyan file for The Passenger, an optional investigation.':'Follow the violet star on the map or take any local call.':p?'Aava is outbound. Optional radio check at '+at+'.':'All stations are on air. Keep the streets clear for those who stayed.'
  const next=root.querySelector('#nf-world-next')
  next.innerHTML='<div class="nf-mono">'+(!d?svg('signal',16):G.orders.marker('story',0))+label+(d?' <span>· '+name(d)+'</span>':'')+'</div><b>'+heading+'</b><p>'+hint+'</p>'
  root.querySelector('#nf-world-bonus').innerHTML=kit?'Story '+d.number+' <strong>'+kit.title+'</strong>':'Mission pay <strong>Shown on map</strong>'

 }
 function enter(archive=false){
  view=archive?'list':!book.data.intro?'intro':book.choose?'power':book.next?'map':'list'
  item=''
 }
 function header(mode){
  const world=game.campaign.briefing
  const b=world?'Open World   /   Story':mode==='intro'?'Story campaign':mode==='report'?'Flight record':'Nightfall / Rauma'
  return `<div class="mf-top"><div class="mf-logotype">${logo}<div><small>${b}</small><b>${mode==='intro'?'Nightfall':'New Hope'}</b></div></div>
  <div class="mf-budget">${['intro','power','online'].includes(mode)?'':'<button data-act="hangar" class="mf-aircraft" title="Aircraft hangar (G)" aria-label="Hangar">'+svg('tool',15)+'<b>Hangar</b> '+game.hangar.bank.data.credits+' CR</button>'}${!['intro','power','online'].includes(mode)?cmd('gear',cost(book.money()),'mf-aircraft','aria-label="Crew equipment, '+book.money()+' supply" title="Spend story supply in the Hangar"'):''}${cmd('home',svg('exit',18),'mf-close',world?'aria-label="Back to Open World" title="Back to Open World"':'aria-label="Main menu" title="Main menu"')}</div></div>`
 }
 function prelude(){
  return `<section class="mf-stack mf-intro">
   <div class="mf-label">18 June 2025 &nbsp; / &nbsp; 11:38 <span>Rauma, Finland</span></div>
   <h1><i>New</i> <br>Hope</h1><div class="mf-rule"></div>
   ${opening.map(t=>'<p>'+t+'</p>').join('')}
   <div class="mf-row">${game.campaign.briefing?primary('begin','Mission briefing','map'):primary('list','Passenger list','book')}${cmd('home',game.campaign.briefing?'Back to Open World':'Back to menu','mf-bare')}</div></section>`
 }
 function scene(d){
  const n=book.completed(),{weather,time,date}=routeTime(d),count=profile(d).ranks.length
  const story=main.map((v,i)=>'<i class="'+(i<n?'done':i===n?'now':'')+'"></i>').join('')
  const newType=!d.side&&d.introduces?contacts[rank(d)-1]:null
  const mission=game.campaign.preview(d)
  const intel=newType?'<p><em>'+newType[0]+'</em> &nbsp;'+newType[1]+'</p>':''
  const picker=cmd('home',game.isTitle?'Back to map':'Back to Open World','mf-bare')
  return `<div class="mf-task"><section class="mf-map" aria-label="Mission area"><div class="mf-chart">
    <canvas aria-label="Map of Rauma. Drag to pan."></canvas><div class="mf-pins"></div>
    <div class="mf-stamp">Rauma &nbsp; / &nbsp; FI &nbsp; 61°08′ N</div>
    <div class="mf-north">N<svg width="16" height="24" viewBox="0 0 16 24"><path d="M8 1 1 22l7-6 7 6z" fill="#d2e0d9"/><path d="M8 6v10l5 4z" fill="#425760"/></svg></div>
    <div class="mf-scale"></div><button type="button" class="mf-magnify" aria-label="Toggle map zoom">+</button>
   </div><div class="mf-legend">${marker('crew',book.totals().saved+' accounted for')}${picker}</div></section>
   <section class="mf-scenario mf-stack">
    <div class="mf-label">${tag(d)} <span> / ${d.side?title(d):label(d)}</span></div>
    <div class="mf-rail" aria-hidden="true">${story}</div>
    <h2>${d.title}</h2>
    <div class="mf-data"><span>${svg('mark',15)} ${name(d)}</span><span>${G.campaign.dateline(date,true)} &nbsp; ${time} · ${weather}</span></div>
    <p>${d.brief}</p>
    <div class="mf-contract"><div class="mf-label">${title(d)} <span> / ${demand(d)} · ${count?count+' waves':d.kind==='search'?'2 nests · NV only':'Clear the field'}</span></div>
     <strong>${mission.order.text}</strong>${intel}
     ${book.data.power?`<span class="mf-active-perk" title="${variants[book.data.power].text}">${svg(book.data.power==='ward'?'crew':'sight',15)} ${book.data.power==='ward'?'Mira':'Olli'} · ${variants[book.data.power].benefit} · Automatic</span>`:''}
     ${d.id==='M12'&&calls().length?'<p class="mf-warning">Aava sails after this flight. Passenger pickups close. Shore patrols continue.</p>':''}</div>
    <div class="mf-row">${primary('launch','Start mission','air')}<span class="mf-pill">+ ${cost(offer(d))} · ${G.hangar.quote(d)} CR</span>${G.awards.preview(game,d)}</div>
   </section></div>`
 }
 function heading(icon,stamp,title,desc){
  return `<div class="mf-heading">${marker(icon,stamp)}<h2>${title}</h2>${desc?'<p>'+desc+'</p>':''}</div>`
 }
 function selectRow(d){
  const row=book.data.log[d.id]
  return cmd('record-'+d.id,
   `<span class="mf-code">${d.side?(d.leadNo?'I':'S')+d.number:d.number}</span><span><strong>${d.title}</strong><span class="mf-note">${name(d)} &nbsp; · &nbsp; ${title(d)}</span></span>
   <span class="mf-pill">${row.saved?row.saved+' safe':row.nests?row.nests+' nests':row.kills+' down'} ${svg('go',16)}</span>`,
   'mf-line'+(d.side?'':' mf-main'))
 }
 const perkDuration='Your perk activates automatically on every remaining story flight and optional call.'
 function benefit(v){
  const x=variants[v]
  return `<div class="mf-benefit"><b>${svg(v==='ward'?'crew':'sight',16)} ${x.benefit}</b><p>${x.text}</p></div>`
 }
 function choice(v){
  const x=variants[v]
  if(x)return `<section class="mf-stack mf-outcome">${marker('signal','Karin kampus / campaign perk')}<h2>${x.title}?</h2>
   ${benefit(v)}<p>${perkDuration} Once connected, the generator stays here until Aava sails.</p>
   <div class="mf-row">${cmd('power-'+v,'Connect generator','mf-cta')}${cmd('power','Go back','mf-alt')}</div></section>`
  return heading('signal','Karin kampus / 19 February','One generator','Choose one campaign perk. '+perkDuration+' You can’t switch later.')+
   '<div class="mf-pair">'+Object.entries(variants).map(([id,y])=>`<section class="mf-stack">
    ${marker(id==='ward'?'crew':'sight',people[y.who][0]+' / '+people[y.who][1])}<h3>${y.title}</h3>
    ${benefit(id)}${cmd('decision-'+id,y.title+svg('go',18),'mf-alt')}</section>`).join('')+'</div>'
 }
 // In the flight archive the face of each slip is a receipt, the back
 // holds Sini's small observations. The notes never change the recorded dialogue.
 function receipt(d){
  const id=d.id,log=book.data.log,r=log[id]
  if(!r)return ''
  const order=Object.keys(log)
  const earlier=key=>log[key]&&order.indexOf(key)<order.indexOf(id)
  const note={
   F02:[d.title,'Mira sent the ticket stubs in a glove. I lined them up across the desk. A whole row from the same film.'],
   F03:[d.title,'The driver knocked twice. I thought I’d heard the sound from the snow again, until he asked for coffee.'],
   F06:[d.title,'The butcher had some trouble remembering his name. He knew exactly how many people a tray of soup would feed.'],
   F08:[d.title,'Two slips in two pockets of the same coat. We let him keep both.'],
   F09:[d.title,'Another sheet of names. I’m copying this one with carbon paper. Ink has started to matter.'],
   F11:[d.title,'Olli tried the whistle over the radio. Everyone looked up, even the people who hadn’t been at the match.'],
   F13:[d.title,'If you hold the carbon up against a window, you can just make out the date of the rehearsal.'],
   F14:[d.title,'The same cough, eleven minutes apart. Mira finished the sentence before the voice did.'],
   F16:[d.title,'I recognise the writing on those collars. My mother used to sew my name in like that.'],
   F17:[d.title,'They lifted the ledger onto the table as carefully as a sleeping child.'],
   F19:[d.title,'I won’t write down the name his teacher called him. He asked me twice.'],
   F20:[d.title,'Olli pressed so hard with his pencil the twelve new names show through the next two pages.'],
   F22:[d.title,'For a little while, all I could hear was the wind bothering the loose end of a flag.'],
   F23:[d.title,'A key on a piece of string, like the one I wore around my neck on library days.'],
   F24:[d.title,'They copied the drawing off the back of his hand. I put the glove in an envelope in case it rubbed off.'],
   F25:[d.title,'No address. I’ve written “front seat behind Olli” in the space instead.'],
   F27:[d.title,'The speaker at the grain berth keeps calling us back. I’ve found a corner of the cabin where you can’t hear it.'],
   F28:[d.title,'I have ticket number one. Olli wouldn’t say if there was a number two.'],
   I01:[d.title,'One passenger and one brown case. The watchman has drawn the case in the margin.'],
   I02:[d.title,'His name was Elias Venn. The mate gave him a bunk and tried to sleep in a chair.'],
   I03:[d.title,'The driver couldn’t remember the street. He hummed the first few notes of the bells instead.'],
   I04:[d.title,'The caretaker had folded his coat over a chair. I’ve written the name on the back of the photograph.'],
   I05:[d.title,'Two boarding passes. The ink had run down one of them until it reached the little perforations.'],
   I06:[d.title,'No return address. I numbered the sheets twice, once on either side, in case anyone put them back in the wrong order.'],
   M01:['Returns room','I asked for surnames first. The smallest boy gave me his card number, all fourteen digits. I knew who he was by the fourth.'],
   M02:['Salmi, Mira  ·  Ward 4',earlier('S02')?'Mira asked me to put the blue medicine box on the list. She wants a signature at the other end.':'Mira made me spell a name back twice. With the rotor going I’d turned a mother and daughter into one person.'],
   M03:['Laine, Olli  ·  Driver','I knew it was Dad before he spoke. He always presses the switch twice to see if it works.'],
   M04:['Karin kampus',book.data.power==='ward'?'When the lights came on, Mira found my glasses in a crate of bandages. You can read my writing again.':book.data.power==='radio'?'Dad can see the junction outside the library again. First thing he asked about was my bicycle.':'Two plugs on the table. Both of them fit.'],
   M05:['Van six  ·  Oxygen',earlier('S05')?'The caretaker lent Dad a second bus. He had to promise not to copy the key.':'Dad took the oxygen himself. He left a note on the bus telling everyone to save his seat.'],
   M06:['Kanali  ·  Two stops','The woman in the blanket sang the last three notes before the radio did. I asked how she knew them.'],
   M07:['Ratapiha  ·  West yard','The tape says to take a number and wait. We used to say that at the desk on Saturday mornings.'],
   M08:['Ranta, Eeva  ·  Master',earlier('S09')?'The pilot spread the museum chart on his knees. Someone had pencilled a good fishing spot right where the ship has to turn.':'The pilot drew our way out on the palm of his glove. Eeva asked him not to take it off.'],
   M09:['Syväraumankatu',earlier('S13')?'Seven question marks rubbed out. I held the slip up to the window. You can still see where the pencil pressed through.':'Two sisters, one on each side of the street. I gave them consecutive numbers so nobody could separate them at the quay.'],
   M10:['Western gate',earlier('S11')?'The rink staff put a jersey in the front window. Look for the number, they told the next driver.':'Dad turned the destination board off. Through the windscreen I could still read EXTRA, backwards.'],
   M11:['Aava  ·  Deck B',earlier('S14')?'Eeva asked me to show her my name. I turned the last page over twice. All those months I thought I was just the one keeping count.':'Eeva gave up her chart table. I found a paper clip in the shape of an anchor and put it on the last slip.'],
   M12:['Laine, Sini  ·  Window seat','I wrote my own name in the space marked “date due”. Dad took the pencil and wrote “whenever you like”.'],
   S01:['Bell tower','The bell ringer says the thermos belongs to the football club. I’ve written the return address on the lid.'],
   S02:['Cold store','Mira wants the blue box handed over by name. I put a second slip under the lid in case the first gets wet.'],
   S03:['Water tower','There was a cough in the tap. Then a minute of brown water. It runs clear now.'],
   S04:['Dressing room','Two bags of gloves. I spent ten minutes pairing them and the last two are both left hands.'],
   S05:['School yard','The key ring says DO NOT DUPLICATE. The caretaker says he’s had three of them since 1994.'],
   S06:['Night shift','The sandwich bags have first names on them. I’ve left space below each one for a surname.'],
   S07:['Dressing station','The trainee teacher asked if the crossing counts as a school trip. Mira signed the back of her bus ticket.'],
   S08:['Relief van','I counted five small handprints inside the windscreen. The driver has asked us to leave them there.'],
   S09:['Chart room','We borrowed the chart against my library card. I may have to explain that one.'],
   S10:['Marina  ·  Radio room','Eeva put one radio by the bridge and one by the stairs. Now I can read a name and hear the answer myself.'],
   S11:['Rink staff','The jersey came with a marker pen. The last person to sign it was the man who washed the kit.'],
   S12:['Cabin ward','The carpenter chalked a number above each bunk. Someone drew a little roof over number six.'],
   S13:['Door list','Seven names recovered. My eraser is down to a corner.'],
   S14:['Apartment court','A folding table, with a pack of playing cards taped underneath. I’ve given the cards back to the children.'],
   S15:['Shipyard','The two welders threaded the winch by hand. I had to fill their slips out for them.'],
   S16:['Tug crew','The tug skipper said he was staying with his boat. He gave me his name anyway.']
  }[id]
  if(!note)return ''
  const n=Object.keys(log).indexOf(id)+1
  const days=d.side?'Rauma':G.campaign.dateline(d.date,true).toUpperCase()
  return `<section class="mf-slip" aria-label="Sini’s notes">
   <div class="mf-ink"><span>Rauman kaupunginkirjasto</span><span>№ ${fmt(n)}</span></div>
   <div class="mf-slipline"><strong>${note[0]}</strong><span>${days}</span></div>
   <div class="mf-pencil">${note[1]}</div>
   <div class="mf-counter"><b>${id==='M12'?'AAVA':d.leadNo?'FILE':d.side?'CALL':'FLIGHT'} &nbsp; / &nbsp; ${d.number}</b><span>${r.saved?r.saved+' accounted for':r.nests?r.nests+' nests cleared':r.kills+' infected cleared'}${r.lost?' &nbsp; · &nbsp; '+r.lost+' missing':''}</span></div>
  </section>`
 }
 function archive(){
  const list=Object.keys(book.data.log),t=book.totals()
  const seen=new Set(['sini','air'])
  for(const id of list)seen.add(book.find(id).lead)
  const aside=Array.from(seen).map(k=>`<article>${marker('signal',people[k][0]+' / '+people[k][1])}<p>${people[k][2]}</p></article>`).join('')
  return `<div class="mf-index"><div class="mf-logbook">
    ${marker('ship',book.next?'M/V Aava / passenger office':'Chapter I / Aava outbound')}<h2>Passenger list</h2>
    ${metric([[t.saved,'Accounted for'],[t.lost,'Lost'],[t.evac,'Evacuated early']])}
    <p>${list.filter(k=>!book.find(k).side).length} of ${main.length} flights logged · ${t.optional} optional calls answered.${t.posts?' '+t.posts+' posts held.':''}</p>
    ${book.data.power?'<p>'+powerSummary()+'</p>':''}
    ${list.length?'<div class="mf-slips">'+receipt(book.find(list.at(-1)))+cmd('slips',svg('book',16)+' Read Sini’s notes · '+list.length,'mf-bare')+'</div>':''}
    ${game.recorder?.history.read().length?cmd('log',svg('book',16)+' Flight log','mf-alt'):''}
    <details><summary>Voices on the channel</summary>${aside}</details>
    <div class="mf-row">${cmd('intro','Opening message','mf-bare')}${list.length?cmd('clear','Restart story','mf-bare'):''}</div>
   </div>
   <div>${!list.length?'<p>Sini has a stack of library slips and a pencil. The names come in as you make contact with each group.</p>':''}
    ${book.next?cmd('chart','Flight map '+svg('map',16),'mf-bare'):cmd('record-M12','Replay the crossing '+svg('go',16),'mf-bare')}
    ${list.reverse().map(id=>selectRow(book.find(id))).join('')}</div></div>`
 }
 function powerSummary(){
  const t=book.totals()
  return book.data.power==='ward'?'Ward four treated '+t.treated+' breach casualties.':'Bus six reported '+t.observed+' approaching groups on the camera circuit.'
 }
 function closure(){
  const t=book.totals(),log=book.data.log
  return `<div class="mf-contract"><div class="mf-label">Aava &nbsp; / &nbsp; Outbound</div>
    <strong>${t.saved} accounted for, including ${t.evac} evacuated ahead of the ship. ${t.lost? t.lost+' names on the missing list.':'Every group came through without a loss.'}</strong>
    <p>Venn’s papers confirm a biological weapon. He was infected before he left the lab and carried it through two airports. The address of the lab is still missing.</p>
    <p>${powerSummary()} ${log.S10?'The second radio carries Sini’s voice all the way to shore.':t.optional?t.optional+' extra calls made it into Sini’s book.':''}</p></div>`
 }
 function flightNote({loss,d,row,why}){
  if(loss){
   const {where,kind,need,done,leg}=loss
   const location=(d.post?['Post A','Post B','Post C'][game.site.order.goal]:where)||'Pickup point'
   const q=kind==='lift'?'helicopter':kind==='convoy'?'evacuation van':kind==='foot'?'foot patrol':'relief team'
   const progress=(leg?'First pickup complete. ':'')+location+' · '+q+' · '+done+' of '+need+' safe. '
   if(row.friendly)return progress+'Our fire caught friendlies. Watch the blue route until the last pickup clears.'
   if(kind==='lift')return progress+'Protect the walk from the door to the hoist. The flight out counts once the helicopter clears the roof.'
   if(kind==='convoy')return progress+'Follow the van with the passengers all the way out. The lead vehicle is its escort.'
   return progress+'Watch the approach to the door. Anyone left outside when the post falls cannot get in.'
  }
  if(why==='Too few library survivors'){
   const count=!row.left?'No one made it through.':row.left===1?'One person survived.':row.left+' people survived.'
   return count+' Keep at least eight alive through both waves. Watch for walkers arriving together at the same door.'
  }
  if(d.kind==='nest')return row.nests===3?'All three galleries were silent. The last wave still reached the tower. Watch the road behind it.':row.nests+' of 3 openings sealed. Each open gallery keeps sending infected. The tower still needs cover after the third one closes.'
  if(d.kind==='ship')return 'Both the ship and the quay must hold. Check the boarding ramp, then scan the ice with thermal.'
  if(d.kind==='road'&&d.bandits)return d.task
  if(d.kind==='road')return 'Stay with white Van 6 all the way to the drop. The second vehicle is the escort. Watch for movement in the side streets.'
  if(row.friendly)return 'Our fire caught friendlies. Watch the sight warning over the shelter. The smaller rounds have a narrower blast.'
  if(d.id==='M07')return 'Both rail buildings need people inside until the last wave has passed. Thermal cuts through the morning fog.'
  if(d.id==='M10')return 'Keep two posts open through the last wave. Even a braced door will give way to a giant.'
  return d.task||game.campaign.preview(d).order.text
 }
 function after(r,history=false){
  const {d,won,row,why}=r,end=d.id==='M12'&&won
  const stats=d.kind==='search'?[[row.nests,'Nests sealed'],[row.shots,'Rounds fired']]:
   d.kind==='sweep'?[[row.kills,'Infected cleared'],[row.shots,'Rounds fired']]:
   [[row.saved,'Accounted for'],[row.lost,'Lost']]
  const q=won?[...stats,['+'+row.award,'Supply']]:[[row.lost,'Losses'],[row.shots,'Rounds fired']]
  const record=history?null:r.detail
  const notes=won?'':record?.summary.text||flightNote(r)
  const log=record?cmd('log',svg('book',16)+' Flight log','mf-bare'):''
  const nextLabel=d.side?(book.completed()?'Continue story':'Start story'):
   book.choose?'Assign generator':'Next mission'
  const actions=history?cmd('list','Back to manifest','mf-alt'):won?
    (book.next?primary('next',nextLabel,'air')+cmd('world','Open World','mf-alt'):primary('world','Open World','air'))+
     cmd('room','Passenger list','mf-bare'):
    primary('retry','Retry flight','air')+cmd('cover','Retry with reserves','mf-alt')+cmd('world','Open World','mf-bare')
  const watch=game.watch,lead=watch?.lead()
  const check=won&&!history&&!end&&book.lead&&(d.id==='F06'||d.leadNo)?`<div class="mf-watch" role="note"><strong>${svg('book',15)} The Passenger · Optional lead ${book.lead.number} / 06</strong>${book.lead.title} · ${name(book.lead)}. Look for the cyan file on the map.</div>`:won&&!history&&watch&&end?`<div class="mf-watch" role="note">
    <strong>${svg('signal',15)} Shore watch  ·  The second list</strong>
    Sini kept a second list for those who stayed. Keep their stations on the air.
    ${lead?'<span>Optional · '+lead.site.location.split(' · ')[0]+'<span class="mf-extra"> &nbsp; / &nbsp; '+lead.hint+'</span></span>':''}
   </div>`:''
  const narrative=`<section class="mf-stack mf-outcome${won?'':' mf-loss'}">
    <div class="mf-label">${won?end?'Chapter I   /   Aava outbound':'Flight complete':'Signal lost'} &nbsp; / &nbsp; ${label(d)} <span>${name(d)}${!won&&record?' · Wave '+record.wave+' / '+record.stages:''}</span></div>
    <h2>${won?d.title:record?.summary.title||why}</h2><p>${won?d.after:notes}</p>
    ${won&&d.id==='M11'?'<div class="mf-stamp mf-warning">Boarding on hold · Sini Laine needs clearance on the manifest</div>':''}
    ${end?'<div class="mf-stamp">Passenger confirmed · Sini Laine is aboard</div>':''}
    ${history?'':shelterTip(d)}
    ${record&&!won?'<div class="mf-logline">'+G.debrief.summary(record)+log+'</div>':''}
    ${end?'<div class="mf-player" aria-live="polite"></div>':''}
    ${end?closure():metric(q)}
    ${won&&r.credit?'<div class="mf-credit">+'+r.credit.pay+' CR'+(r.credit.bonus?' &nbsp; / &nbsp; '+G.awards.rewardName(G.hangar.byId[r.credit.bonus])+(r.credit.refund?' · already fitted, '+r.credit.refund+' CR returned':' fitted'):'')+'</div>':''}
    ${check}
    ${won&&!end&&!check?'<span class="mf-note">'+(row.cleared?'Route clear. One extra supply earned.':row.clean?'Everyone accounted for. Includes one extra supply.':row.evac?row.evac+' moved out ahead of the ship.':'Sini has updated the count.')+'</span>':''}
    ${!won?'<p class="mf-note">Progress saved. Reserves divert part of each wave and stop one extra breach per post, free of charge.</p>':''}
    <div class="mf-row">${actions}${won?log:''}</div></section>`
  if(!record?.shooting)return narrative
  return '<div class="nf-after">'+narrative+G.merit.numbers(record,false,G.journal.findings(game,record))+'</div>'
 }
 function reset(){
  return `<section class="mf-stack mf-outcome">${marker('book','Passenger list')}<h2>Start over?</h2>
   <p>This clears your story progress, passenger list, shore stations, city report and unspent supply on this device. You keep your aircraft, equipment and credits. Map damage and graphics settings stay as they are.</p>
   <div class="mf-row">${primary('list','Keep this campaign','book')}${cmd('new','Erase and start again','mf-alt')}</div></section>`
 }
 function dismiss(){
  release?.();release=null;voice?.();voice=null
  modal.classList.remove('mf-cinema','mf-reel')
 }
 function render(){
  dismiss()
  const report=game.campaign.report
  const page=report?'report':view
  const replay=page==='record'&&item==='M12'
  const crossing=replay||!!(report?.won&&report.d.id==='M12')
  const cinema=replay||['intro','report'].includes(page)
  const open=game.campaign.briefing||book.selected
  let body
  if(report)body=after(report)
  else switch(page){
   case 'intro':body=prelude();break
   case 'list':body=archive();break
   case 'slips':body=`<section class="mf-slipview mf-slips">
     <div class="mf-row">${cmd('list','Back to manifest','mf-alt')}<span class="mf-stamp">Rauma &nbsp; / &nbsp; Returns desk</span></div>
     <h2>Sini’s notes</h2>
     <p>Written on the backs of library notices, in the order the calls came in.</p>
     ${Object.keys(book.data.log).map(k=>receipt(book.find(k))).join('')}
     ${cmd('list','Back to manifest','mf-alt')}
    </section>`;break
   case 'record':body=after({d:book.find(item),won:true,row:book.data.log[item]},true);break
   case 'clear':body=reset();break
   case 'power':case 'decision':body=choice(item);break
   case 'online':body=`<section class="mf-stack mf-outcome">${marker('signal','Karin kampus / power restored')}<h2>${book.data.power==='ward'?'Ward four online':'Camera feed online'}</h2>${benefit(book.data.power)}<p>${perkDuration}</p><div class="mf-player" aria-live="polite"></div>${game.patrol?.leg?.autoStart?primary('launch','Start mission','air'):primary('map','Continue','map')}</section>`;break
   default:body=scene(open)
  }
  const msg=book.stale?'Another tab updated this campaign. Reload that save before continuing.':book.volatile?'Device saving unavailable. Progress lasts until you close this tab.':book.recovered?'Recovered the last saved manifest on this device.':game.campaign.briefing?'This flight uses story weather and time. Open World will resume here.':page==='intro'?'Story progress saves on this device.':'Saved on this device'
  const extra=page==='map'?cmd('gear',svg('tool',15)+' Ground crew','mf-bare'):''
  modal.setAttribute('aria-label','New Hope')
  if(replay){
   game.campaign.coda=G.scenery.departure(game)
   release=()=>{game.campaign.coda?.dispose();game.campaign.coda=null}
  }
  modal.classList.toggle('mf-cinema',cinema)
  modal.classList.toggle('mf-reel',crossing)
  const controls=crossing?'<div class="mf-handover">'+marker('ship','21 February  /  08:18   ·   Rauma fairway')+cmd('report','Flight record '+svg('go',16),'mf-alt')+'</div>':''
  modal.innerHTML=`<div class="mf-wrap">${header(page)}${controls}
    <div class="mf-fill${page==='power'?' mf-power':page==='decision'||page==='online'?' mf-generator':''}">${body}</div>
    <div class="mf-source mf-row"><span class="mf-stamp ${book.volatile?'mf-warning':''}">${svg(book.volatile?'signal':'mark',15)} ${msg}</span>${extra}</div></div>`
  if(page==='map')release=G.chart.map(game,modal.querySelector('.mf-chart'),open)
  const player=modal.querySelector('.mf-player')
  if(page==='intro')voice=logPlayer(game,null,['OPEN','FIRST'])
  else if(report||replay){
   const {won,d,row}=report||{won:true,d:book.find(item),row:book.data.log[item]}
   const coda=d.id==='M12'&&won
   const keys=[won?d.id+'D':row.lost>0?'FAIL1':d.kind==='lift'?'BLEED':'FAIL2']
   if(!won&&d.kind==='road')keys[0]='FAIL3'
   if(won&&d.id==='F06')keys.push('FILESTART')
   if(won&&d.id==='I04')keys.push('FILEFOUND')
   if(coda){
    keys.unshift('FINAL','SEAT')
    if(!calls().length&&book.totals().optional===side.length)keys.splice(2,0,'EXTRA')
    else if(book.totals().lost)keys.splice(2,0,'MISSING')
    keys.splice(keys.length-1,0,
      book.findings===6?'FILEFULL':book.findings>=4?'FILEPART':'FILECATCH',
      'FILELAB','FILEAIR','FILEPROOF','FILECOPY','FILEEND')
    keys.push('SILENCE')
   }
   voice=logPlayer(game,player,keys,coda?showRecord:null)
  }else if(page==='record')voice=logPlayer(game,player,[item+'D'])
  else if(page==='online')voice=logPlayer(game,player,['P_'+book.data.power])
  modal.scrollTop=0;modal.tabIndex=-1;modal.focus({preventScroll:true})
  refresh()
 }
 function showRecord(){
  if(!modal.classList.contains('mf-reel'))return
  modal.classList.remove('mf-reel')
  modal.querySelector('.mf-player')?.remove()
  modal.scrollTop=0;modal.focus({preventScroll:true})
 }
 function action(code){
  if(code==='ops-report'||code==='back'&&modal.classList.contains('mf-reel')){showRecord();return}
  if(game.campaign.report){if(code==='back')game.action(game.campaign.home?.world?'ops-world':'ops-room');return}
  if(game.campaign.briefing&&code!=='back'&&!/^ops-(?:begin|map|decision-\w+|power(?:-\w+)?)$/.test(code))return
  if(code==='back'){
   const next=({clear:'list',record:'list',slips:'list',decision:'power',list:'',intro:'list'})[view]
   if(!next){game.action('ops-home');return}
   view=next;item=''
  }else{
   const [,op,arg='']=code.split('-')
   item=arg
   switch(op){
    case 'begin':book.intro();view='map';break
    case 'map':if(book.next)book.select(book.next.id);view='map';break
    case 'decision':view='decision';break
    case 'power':
     view=arg&&book.power(arg)?'online':'map'
     if(view==='online')game.journal?.learn('generator',14)
     break
    case 'record':if(!book.data.log[arg])return;view='record';break
    case 'new':
     if(view!=='clear')return
     book.reset();game.recorder.attempts.reset()
     game.watch?.reset();game.journal?.resetStory();game.hangar.bank.newStory();game.city?.reset();refresh();game.action('ops-home');return
    case 'clear':case 'intro':case 'slips':case 'list':view=op;break
    default:return
   }
  }
  if(game.campaign.briefing&&book.choose&&view!=='decision'){view='power';item=''}
  if(!book.next&&view==='map')view='list'
  render()
 }
 function confirm(){
  if(modal.classList.contains('mf-reel'))showRecord()
  else modal.querySelector('[data-primary]')?.click()
 }
 refresh()
 return {enter,render,dismiss,action,confirm,refresh,quiet(){voice?.();voice=null}}
}
G.board=board
G.board.recording=logPlayer
})(window.Nightfall ||= {})
