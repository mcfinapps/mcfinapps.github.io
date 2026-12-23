// The glass stays sharp when the scene pass is dynamically scaled.
;(function(G){
'use strict'
G.build=120
const icons={
 chart:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3z M9 2v17M15 5v17',
 settings:'M3 5h4m4 0h10M3 12h10m4 0h4M3 19h4m4 0h10M11 5a2 2 0 11-4 0 2 2 0 114 0m6 7a2 2 0 11-4 0 2 2 0 114 0m-6 7a2 2 0 11-4 0 2 2 0 114 0',
 journal:'M5 3h15v18H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm2 0v18m4-13h5m-5 4h3M3 8h2m-2 8h2',
 guide:'M12 6v15m0-15C10 4 5 3 2 4v15c3-1 8 0 10 2 2-2 7-3 10-2V4c-3-1-8 0-10 2Z',
 shuffle:'M3 6h3c6 0 6 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 3-1.6 4-3m4-6q1.5-3 4-3h3m-3-3 3 3-3 3',
 snow:'M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10.5 8 9l-1-4M17 19l-1-4 4-1.5M7 19l1-4-4-1.5M17 5l-1 4 4 1.5',
 sound:'M3 9h4l5-4v14l-5-4H3z M16 8a6 6 0 010 8 M19 5a10 10 0 010 14',
 mute:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m-6 0 6-6',
 expand:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
 exit:'M10 5H4v14h6m-1-7h13m-5-5 5 5-5 5',
 back:'M20 12H4m6-6-6 6 6 6',
 launch:'m4 12 16-8-6 16-3-7-7-1zM11 13l9-9',
 target:'M12 2v5m0 10v5M2 12h5m10 0h5M4 12a8 8 0 1016 0 8 8 0 10-16 0M11 12h2',
 keyboard:'M2 5h20v14H2zM5 9h1m3 0h1m3 0h1m3 0h1M5 12h1m3 0h1m3 0h1m3 0h1M8 15h8',
 right:'m9 5 7 7-7 7',left:'m15 5-7 7 7 7',
 pause:'M8 5v14m8-14v14',play:'M6 4v16l13-8z', close:'M5 5l14 14m0-14L5 19',
 eye:'M2 12Q12 -3 22 12 12 27 2 12M9 12a3 3 0 106 0 3 3 0 10-6 0',
 repair:'M4 11a8 8 0 111 5m-2-10v6h6',north:'m2 19 10-16 10 16-10-4z',
 gear:'M2 21V9l10-6 10 6v12H2zm4 0v-9h12v9M6 16h12',
 city:'M2 21h20M4 20V9h6V3h8v8h2v9M7 12v1m0 3v1m6-10h2m-2 4h2m-2 4h2',
 star:'M12 2l3 6.4 7 1-5 5 .9 7-5.9-3.3-5.9 3.3.9-7-5-5 7-1z',
 home:'M2 11l10-8 10 8M5 10v10h14V10M10 20v-6h4v6'
}
function icon(name,w=20){
 return '<svg aria-hidden="true" width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(name==='pause'?4:1.75)+'" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[name]+'"/></svg>'
}
const insignia=`<svg width="61" height="38" viewBox="0 0 80 46" fill="currentColor" aria-hidden="true"><path d="M40 1l5.7 16L61 23l-15.3 5.2L40 45l-5.7-16.8L19 23l15.3-6z"/><path id="nf-wing" d="M0 10h32l-2 5-21 4zm10 12 7-1 12 7 3 7-15-6z"/><use href="#nf-wing" transform="translate(80 0) scale(-1 1)"/></svg>`
// Hand-lettered condensed stencil. Consistent metrics in all browsers.
const title=`<svg role="img" aria-label="Nightfall" class="nf-word" viewBox="0 0 575 106" fill="currentColor">
<path d="M0 105V1h21l18 55V1h21v104H39L21 50v55zM70 1h23v104H70zM128 1h25l12 12v23h-23V21h-14zm-5 0v20h-3v64h22V66h-10V47h33v46l-12 12h-40l-13-13V14l13-13zM174 1h23v41h17V1h23v104h-23V63h-17v42h-23zM244 1h64v21h-20v83h-24V22h-20zM315 1h56v21h-33v20h26v21h-26v42h-23zM389 1h32l21 104h-24l-3.5-21H394l-4 21h-23zm8 64h14l-7-43zM448 1h24v83h33v21h-57zM515 1h24v83h36v21h-60z" fill-rule="evenodd"/>
</svg>`
const styles=`
#nf{-webkit-text-size-adjust:100%;text-size-adjust:100%;--safe-t:env(safe-area-inset-top,0px);--safe-r:env(safe-area-inset-right,0px);--safe-b:env(safe-area-inset-bottom,0px);--safe-l:env(safe-area-inset-left,0px);--amber:#e2c795;--ice:#bddcd5;--dim:#b3c1c6;--ink:#071015;--mono:'SFMono-Regular',Menlo,'Consolas','Courier New',monospace;--edge:clamp(22px,4.6vw,92px);position:fixed;inset:0;isolation:isolate;z-index:5;color:#f5f6ef;font:15px/1.45 'Helvetica Neue',Helvetica,Arial,sans-serif;user-select:none;-webkit-user-select:none;touch-action:none;overflow:hidden;font-variant-numeric:tabular-nums}
#nf [hidden]{display:none!important}
#nf .nf-positions{display:flex;flex-wrap:wrap;gap:8px 18px;font:600 12px/1.5 var(--mono);letter-spacing:.015em}
#nf .nf-positions span{color:#87d8c6;display:inline-flex;align-items:center;gap:8px}
#nf .nf-positions span:before{content:'';height:7px;width:7px;background:currentColor;display:inline-block}
#nf .nf-positions strong{color:#eaf1ee}
#nf .nf-positions span.down{color:#ffad94}
#nf .nf-positions span.down:before{background:none;border:1px solid currentColor;transform:rotate(45deg);width:6px;height:6px}
#nf .nf-panel .nf-log-link{font:650 13px/1.2 Helvetica,Arial,sans-serif;gap:6px;color:#ffdd9c;padding:8px 0;margin-left:auto;white-space:nowrap}
#nf .nf-panel .nf-log-link:hover{color:white}
@media(max-height:500px){
 #nf .nf-positions{font-size:11px;gap:5px 12px}
 #nf .nf-positions span{gap:5px}
}
#nf #nf-location-row .nf-chart-toggle,#nf #nf-flight .nf-chart-toggle{height:33px;width:auto;gap:6px;border-color:#e7c8897d;background:#091921ad;color:#ffe0a4;font:650 12px var(--mono);letter-spacing:.03em;text-transform:uppercase;padding:0 10px}
#nf #nf-location-row .nf-chart-toggle:hover,#nf #nf-flight .nf-chart-toggle:hover{border-color:var(--amber);background:#1b2b32}
#nf #nf-flight .nf-chart-toggle{height:31px}
@media(max-width:700px),(max-height:490px){
 #nf #nf-flight .nf-chart-toggle,#nf #nf-location-row .nf-chart-toggle{height:30px;padding:0 6px;font-size:10px;gap:4px}
 #nf #nf-location-row [data-act="previous"],#nf #nf-location-row [data-act="next"]{display:none}
}
@media(max-width:530px){
 #nf #nf-flight .nf-chart-toggle{width:32px}
 #nf #nf-flight .nf-chart-toggle span{display:none}
}
#nf button,#nf a{font:inherit;background:none;color:inherit;display:inline-flex;align-items:center;justify-content:center;gap:10px;cursor:pointer;line-height:1.1;letter-spacing:inherit;text-decoration:none;padding:0;border:0;border-radius:0;transition:background .15s,color .15s,filter .15s;box-shadow:none;-webkit-appearance:none;appearance:none}
#nf button:hover,#nf a:hover{color:var(--amber)}
#nf :focus-visible{outline:2px solid #fff;outline-offset:3px}
#nf button:active{filter:brightness(.85)}
#nf svg{color:inherit}#nf button svg{flex:none}
#nf .nf-mono,#nf kbd{font:600 11px/1.3 var(--mono);letter-spacing:.105em;text-transform:uppercase}
#nf .nf-btn{display:inline-flex;justify-content:center;align-items:center;font-size:14px;font-weight:700;letter-spacing:.04em;height:51px;min-width:145px;padding:0 24px;border:1px solid #bbcbd977;background:#0a1a2296;backdrop-filter:blur(8px)}
#nf .nf-primary{background:var(--amber);color:#171b1b;border:0;min-width:176px;clip-path:polygon(0 0,100% 0,100% calc(100% - 11px),calc(100% - 11px) 100%,0 100%)}
#nf .nf-primary:hover,#nf .nf-primary:focus-visible{background:#ffcb83;color:var(--ink)}
#nf .nf-btn:not(.nf-primary):hover{background:#243643cc;color:white;border-color:white}
#nf .nf-row{display:flex;align-items:center;gap:13px}
#nf #nf-intro{position:absolute;inset:0;background:linear-gradient(90deg,rgba(3,10,15,.9) 0%,rgba(5,14,21,.74) 19%,rgba(5,14,20,.32) 36%,transparent 60%),linear-gradient(0deg,#020a10e8,transparent 29%,transparent 76%,#060f183b);display:flex;flex-direction:column;justify-content:space-between;--vpad:clamp(22px,5vh,55px);padding:max(var(--vpad),var(--safe-t)) max(var(--edge),var(--safe-r)) max(var(--vpad),var(--safe-b)) max(var(--edge),var(--safe-l));text-shadow:0 1px 14px #0006}
#nf .nf-titlebar,#nf .nf-foot{justify-content:space-between}
#nf .nf-brand{color:var(--amber);gap:14px}
#nf .nf-brand strong{letter-spacing:.14em;font-size:14px;color:#fff;line-height:1.2}
#nf .nf-brand span{display:block;color:#cad2d5;font:500 10px/1.4 var(--mono);letter-spacing:.13em}
#nf .nf-icons{gap:9px}
#nf .nf-icons button,#nf .nf-icons a,#nf .nf-icon{width:39px;height:39px;background:#08151c65;border:1px solid #ffffff3d;backdrop-filter:blur(6px)}
#nf .nf-icons a{width:auto;padding:0 14px;letter-spacing:0;font:600 13px Helvetica,Arial}
#nf .nf-icons button:hover,#nf .nf-icons a:hover,#nf .nf-icon:hover{background:#14232aee;border-color:#ffc06d}
#nf .nf-title{display:flex;flex-direction:column;align-items:flex-start;width:min(42vw,66vh,760px)}
#nf .nf-tag{font-size:clamp(11px,1vw,15px);letter-spacing:.21em;color:var(--amber);display:flex;align-items:center;gap:14px;white-space:nowrap}
#nf .nf-tag:before{content:'';display:block;width:40px;height:3px;background:var(--amber)}
#nf .nf-word{display:block;width:100%;margin:16px 0 0;overflow:visible;filter:drop-shadow(0 2px 6px #0002)}
#nf .nf-brief{color:#d5dde0;max-width:380px;margin:clamp(17px,2.4vh,30px) 0 clamp(22px,4vh,44px);font-size:clamp(15px,1.15vw,19px);font-weight:450;line-height:1.52}
#nf .nf-sector{gap:16px;border-top:1px solid #d5f4ff3d;padding-top:17px;width:345px;max-width:100%}
#nf .nf-sector .nf-icon{width:33px;height:33px}
#nf .nf-sector .nf-mono{font-size:10px;letter-spacing:.135em;color:var(--amber);margin-bottom:4px}
#nf .nf-sector strong{font-size:17px;line-height:1.2}#nf .nf-place{flex:1}
#nf .nf-action{margin-top:24px;gap:10px}
#nf .nf-foot{font-size:13px;font-weight:500;letter-spacing:.01em;color:#e0e8eb}
#nf .nf-foot .nf-row{gap:26px}
#nf .nf-brand .nf-author{border-left:1px solid #ffffff47;padding-left:14px;letter-spacing:.025em;font:500 13px var(--mono);color:#e4e9eb}
@media(max-width:600px){#nf .nf-brand .nf-author{border:0;padding:0;position:absolute;bottom:calc(var(--edge) + 32px);right:var(--edge);font-size:11px}}
#nf .nf-record{gap:12px!important;font:500 11px var(--mono);color:#a1b5bf;letter-spacing:.14em}
#nf .nf-record b{color:#fff;font-size:15px}
#nf .nf-topaz{color:var(--amber)}
#nf .nf-foot a{color:inherit}
#nf #nf-intro .nf-replay{display:inline-flex;align-items:center;gap:11px;white-space:nowrap;min-height:40px;padding:0 14px 0 0;border:1px solid #e8c18080;background:#091621bb;color:#ffdea6;font-size:14px;font-weight:650}
#nf #nf-intro .nf-replay i{width:63px;height:38px;display:grid;place-items:center;background:linear-gradient(90deg,#03050733,#03050766),url('nightfall-orbit.jpg') center / cover}
#nf #nf-intro .nf-replay svg{color:#fff4db;fill:currentColor;filter:drop-shadow(0 1px 3px #010309)}
#nf #nf-intro .nf-replay:is(:hover,:focus-visible){border-color:var(--amber);background:#253134;color:white}
#nf #nf-intro .nf-fresh{display:inline-flex;align-items:center;gap:7px;min-height:40px;color:#d5e0e2;font-weight:600;white-space:nowrap}
#nf #nf-intro .nf-fresh:is(:hover,:focus-visible){color:var(--amber)}
#nf #nf-modal [data-act="erase-save"]{background:#ffbf91}
#nf #nf-modal [data-act="erase-save"]:is(:hover,:focus-visible){background:#ffd8ad}
#nf .nf-panel .nf-erasure{font-size:14px;line-height:1.55;color:#bcd3d7}
#nf .nf-panel .nf-erasure strong{color:#ffcca0}
#nf #nf-modal #nf-reset-status:not(:empty){font-size:14px;margin:12px 0 0;color:#ffca98}
@media(max-width:1280px){#nf #nf-intro .nf-film .nf-record{display:none}}
@media(max-width:960px),(max-height:510px){#nf #nf-intro .nf-fresh{font-size:12px;min-height:34px}}
@media(max-width:860px){#nf #nf-intro .nf-foot .nf-row{gap:12px}}
@media(max-width:900px),(max-height:530px){
 #nf #nf-intro .nf-replay{min-height:34px;gap:7px;padding-right:10px;font-size:12px}
 #nf #nf-intro .nf-replay i{width:45px;height:32px}
}
@media(max-width:760px),(max-height:366px){
 #nf #nf-intro .nf-film{position:absolute;right:max(var(--edge),var(--safe-r));bottom:calc(max(var(--vpad),var(--safe-b)) + 45px)}
 #nf #nf-intro #nf-audio-gate{bottom:calc(max(var(--vpad),var(--safe-b)) + 89px)}
}
@media(orientation:landscape) and (min-width:620px) and (max-height:366px){
 #nf #nf-intro .nf-foot .nf-film{right:0;bottom:44px}
}
#nf .nf-foot .nf-reference{gap:9px;height:40px;padding:0 12px;color:#ffe1a6;background:#c08a2821;border:1px solid #e2c79599;border-left:3px solid var(--amber);font-weight:700}
#nf .nf-foot .nf-reference:is(:hover,:focus-visible){color:#fff3d4;background:#ad80274a;border-color:var(--amber)}
#nf .nf-foot .nf-reference kbd{color:#ffe1a6;border-color:#e2c79580;margin-left:4px;padding:2px 5px}
#nf #nf-flight [data-act="help"]{color:#ffdc9e;border-color:#e2c79588}
#nf .nf-credits{padding:10px 0;border-block:1px solid #b6d0dc33}
#nf .nf-credits div{display:grid;grid-template-columns:42% 1fr;align-items:baseline;padding:8px 0;gap:6px}
#nf .nf-credits b{font-size:16px;color:#f3f5ef}
#nf .nf-credits span{color:var(--amber)}
#nf .nf-panel .nf-sources a{line-height:1.55}
@media (max-width:680px),(max-height:465px),(pointer:coarse){#nf .nf-foot .nf-reference kbd{display:none}#nf .nf-foot .nf-reference{padding:0 9px;height:34px;gap:6px}}
@media(max-width:680px){#nf .nf-foot .nf-record{display:none}#nf .nf-foot>.nf-row:first-child{width:100%;justify-content:space-between}#nf .nf-brand .nf-author{bottom:calc(max(var(--edge),var(--safe-b)) + 52px)}}
#nf #nf-transition{position:absolute;inset:0;pointer-events:none;background:#050d12;opacity:0;z-index:6}
#nf .nf-modal{position:absolute;inset:0;--px:18px;--py:18px;z-index:5;display:flex;align-items:center;justify-content:center;background:#030d15a8;backdrop-filter:blur(6px);cursor:auto;padding:max(var(--py),var(--safe-t)) max(var(--px),var(--safe-r)) max(var(--py),var(--safe-b)) max(var(--px),var(--safe-l))}
#nf .nf-panel{position:relative;max-height:100%;overflow:auto;width:min(100%,520px);border:1px solid #c0e0e23d;border-top:3px solid var(--amber);background:linear-gradient(150deg,#192c34fc,#081219fc 70%);padding:clamp(22px,3vw,40px);box-shadow:0 20px 70px #0005}
#nf .nf-panel h2{color:#f5f6ef;font:800 clamp(28px,4vw,48px)/1 Helvetica,Arial;letter-spacing:-.04em;margin:10px 0 20px}
#nf .nf-panel p{color:#c5d2d7;line-height:1.5;margin:12px 0 16px}
#nf .nf-panel .nf-btn{flex:1;min-width:unset;padding:0 13px;height:46px}
#nf .nf-guide{border:1px solid #a9c1c552;border-top:3px solid var(--amber);width:min(1080px,100%);height:800px;max-height:100%;background:#0e1b22;box-shadow:0 20px 70px #0008;touch-action:auto}
#nf .nf-modal.guide-open{padding:max(9px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(9px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));touch-action:auto}
#nf kbd{font-size:11px;letter-spacing:0;color:white;border:1px solid #cfecff40;box-shadow:0 2px 0 #0005;border-radius:3px;display:inline-block;background:#def6ff0b;padding:3px 6px}
#nf .nf-panel a{text-decoration:underline;display:inline;color:var(--ice)}
#nf .nf-panel .nf-notes{color:#aebfc6;font-size:13px}
#nf .nf-panel .nf-close{position:absolute;top:17px;right:17px}
#nf .nf-link{font:600 13px Helvetica,Arial;color:#c0d0d5;margin-top:16px}
#nf .nf-setting-mode{display:flex;gap:12px;border-bottom:1px solid #61798572;margin:5px 0 15px}
#nf .nf-setting-mode button{height:40px;padding:0 12px;gap:8px;color:#b8cacf;background:none;border:0;border-bottom:3px solid transparent;font:650 15px Helvetica,Arial}
#nf .nf-setting-mode button[aria-pressed=true]{color:var(--amber);border-bottom-color:currentColor}
#nf .nf-setting-mode button:hover{color:white}
#nf .nf-settings .nf-channel{display:grid;align-items:center;grid-template-columns:37% minmax(0,1fr) 4ch;gap:14px;min-height:62px;border-bottom:1px solid #91b3c523}
#nf .nf-channel strong{font:650 16px Helvetica,Arial;color:#fff9ed}
#nf .nf-channel small{display:block;color:#abc0c8;font-size:12px;margin-top:3px}
#nf .nf-channel output{font:700 14px var(--mono);letter-spacing:-.03em;color:var(--amber);text-align:right}
#nf .nf-channel input{cursor:pointer;appearance:none;width:100%;min-width:0;height:40px;margin:0;border:0;background:linear-gradient(to right,#efc789 var(--level),#354d58 var(--level)) center/100% 4px no-repeat;accent-color:var(--amber)}
#nf .nf-channel input::-webkit-slider-thumb{appearance:none;width:16px;height:20px;background:#ffe0a6;border:2px solid #142129;box-shadow:0 0 0 1px #ffcf80;border-radius:3px}
#nf .nf-channel input::-moz-range-thumb{width:14px;height:18px;background:#ffe0a6;border:2px solid #142129;box-shadow:0 0 0 1px #ffcf80;border-radius:3px}
#nf .nf-channel input:focus-visible{outline:2px solid var(--amber);outline-offset:1px}
#nf .nf-panel.nf-pause .nf-pause-head{padding-right:36px}
#nf .nf-panel.nf-pause .nf-close{position:absolute;top:15px;right:15px}
#nf .nf-panel .nf-close .nf-icon,#nf .bay-top button.bay-back,#nf .pc-tools [data-act="back"]{display:grid;place-items:center;flex:none;width:40px;height:40px;min-height:0;padding:0;color:#e4eeea;background:#08151c65;border:1px solid #ffffff3d;border-radius:2px}
#nf .nf-panel .nf-close .nf-icon:hover,#nf .bay-top button.bay-back:hover,#nf .pc-tools [data-act="back"]:hover{color:var(--amber);border-color:var(--amber)}
@media(max-width:520px){#nf .nf-settings .nf-channel{gap:9px;grid-template-columns:32% minmax(0,1fr) 4ch}#nf .nf-channel small{font-size:11px}}
@media(max-height:545px){
 #nf .nf-settings .nf-channel{min-height:40px}
 #nf .nf-channel small{display:none}
 #nf .nf-setting-mode{margin:0 0 6px}
 #nf .nf-setting-mode button{height:34px}
 #nf .nf-panel.nf-settings h2{margin-bottom:3px}
 #nf .nf-panel.nf-settings>.nf-topaz{display:none}
 #nf .nf-panel.nf-pause .nf-close{top:9px;right:9px}
 #nf .nf-panel .nf-close .nf-icon,#nf .bay-top button.bay-back,#nf .pc-tools [data-act="back"]{width:34px;height:34px}
}
@media(min-width:560px) and (max-height:545px){#nf #nf-modal .nf-pause.nf-panel{padding-right:53px}#nf .nf-panel.nf-pause .nf-pause-head{padding-right:0}}
#nf .nf-panel.nf-settings{width:min(100%,555px);padding:clamp(20px,3vw,34px)}
#nf .nf-settings h2{margin-bottom:10px;font-size:clamp(29px,4vw,39px)}
#nf .nf-settings form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px 21px}
#nf .nf-settings label{display:grid;gap:6px;color:#c7d7da;min-width:0}
#nf .nf-settings select{width:100%;height:39px;background:#0a1a22;color:#f6f7f5;font:600 15px Helvetica,Arial;padding:0 6px;border:1px solid #90adb255;border-radius:2px;cursor:pointer}
#nf .nf-settings select:focus-visible{outline:2px solid var(--amber);outline-offset:1px}
#nf .nf-settings .nf-notes{font-size:13px;margin:12px 0}
#nf .nf-device{display:flex;align-items:center;justify-content:space-between;margin:0 0 18px;padding:8px 0;color:#d0dddd;border-block:1px solid #aacdd42e}
#nf .nf-device button{color:var(--amber);min-height:25px;height:auto}
#nf button.nf-reset{color:#ffcbab}
#nf .nf-settings .nf-controls{flex-wrap:nowrap}
#nf .nf-settings .nf-controls button{padding:0 7px;letter-spacing:0}
#nf .nf-controls .nf-no{background:#203742}
#nf .nf-result-message{font-size:14px;max-width:90vw;width:max-content;position:absolute;bottom:15%;padding:13px 20px;left:50%;transform:translateX(-50%);background:#0e202bf5;border:1px solid #d5cca76e;color:#ffe1ae;z-index:7;pointer-events:none}
@media(max-width:600px){#nf #nf-intro .nf-icons{gap:4px}#nf #nf-intro .nf-icons .nf-icon,#nf #nf-intro .nf-icons a{width:32px;padding:0}#nf .nf-settings form{gap:13px 10px}#nf .nf-settings select{font-size:16px}#nf .nf-settings .nf-mono{font-size:10px}#nf .nf-settings .nf-controls button{font-size:13px;gap:6px}#nf .nf-settings svg{width:16px}}
@media(max-width:374px){#nf #nf-intro .nf-icons .nf-icon,#nf #nf-intro .nf-icons a{width:27px}#nf #nf-intro .nf-icons{gap:2px}#nf .nf-settings .nf-controls svg{display:none}#nf .nf-settings .nf-device{flex-wrap:wrap}}
@media(max-height:500px) and (min-width:610px){#nf .nf-modal{--py:7px;--px:12px}#nf .nf-panel.nf-settings{padding:15px 25px;width:min(100%,690px)}#nf .nf-settings form{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px 18px}#nf .nf-settings h2{font-size:24px;margin:3px 0}#nf .nf-settings .nf-device{margin-bottom:10px;padding:3px 0}#nf .nf-settings .nf-notes{margin:8px 0}#nf .nf-settings .nf-controls{margin-top:7px}#nf .nf-settings label{gap:4px}#nf .nf-settings select{height:32px}#nf .nf-settings .nf-btn{height:36px}}
#nf .nf-results{display:grid;grid-template-columns:repeat(3,1fr);margin:24px 0;gap:12px;color:#b1c8cc}
#nf .nf-results strong{font:700 22px/1.4 var(--mono);display:block;color:white}
#nf .nf-panel .nf-controls{flex-wrap:wrap;margin-top:17px}
#nf .nf-next-routes{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,165px),1fr));gap:10px;margin-top:12px}
#nf .nf-panel .nf-next-routes .nf-btn{gap:9px;min-width:0;height:auto;min-height:57px;padding:8px 11px;text-align:left;justify-content:flex-start;letter-spacing:0}
#nf .nf-next-routes svg{flex:none}
#nf .nf-next-routes span{min-width:0}
#nf .nf-next-routes em{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:600 12px/1.45 var(--mono);letter-spacing:0;text-transform:none;color:inherit;margin-top:2px;opacity:.92}
#nf .nf-next-routes [data-act="resume-story"]{background:#292238;color:#e0ceff;border-color:#ab8ed6;border-left:3px solid #d5b9ff}
#nf .nf-next-routes [data-act="resume-story"] svg{fill:currentColor}
#nf .nf-next-routes [data-act="resume-story"]:is(:hover,:focus-visible){background:#d5b9ff;color:#181329}
#nf .nf-panel .nf-next-routes+.nf-controls{margin-top:10px;gap:10px}
@media(min-width:650px) and (max-height:740px){#nf .nf-next-routes{margin-top:6px}#nf .nf-panel .nf-next-routes .nf-btn{min-height:47px;padding-block:5px}}
@media (max-aspect-ratio:112/100) and (min-height:541px){
 #nf #nf-intro{background:linear-gradient(0deg,#040a10f7 0%,rgba(4,12,17,.84) 30%,transparent 64%,#03141e66 100%)}
 #nf .nf-title{margin-top:auto;margin-bottom:5vh;width:min(90vw,525px)}
 #nf .nf-sector{padding-top:10px}
 #nf .nf-brief{margin:13px 0 18px;font-size:15px}
 #nf .nf-action{margin-top:17px}
}
@media(max-height:620px){
 #nf #nf-intro{--vpad:18px}
 #nf .nf-title{width:min(47vw,67vh)}
 #nf .nf-brief{font-size:14px;margin:12px 0}
 #nf .nf-word{margin-top:9px}
 #nf .nf-sector{width:305px;padding-top:10px}
 #nf .nf-action{margin-top:13px}
 #nf .nf-btn{height:42px;padding:0 14px;min-width:130px}
 #nf .nf-title .nf-tag{font-size:10px}
}
@media(max-width:600px){
 #nf{--edge:20px}
 #nf .nf-titlebar .nf-brand{gap:7px}
 #nf .nf-brand svg{width:43px}
 #nf .nf-brand strong{font-size:12px}
 #nf .nf-icons .nf-leave{display:none}
 #nf .nf-sector{width:100%}
 #nf .nf-btn{min-width:unset;flex:1;padding:0 12px}
 #nf .nf-action{width:100%}
 #nf .nf-foot .nf-row{gap:12px}
 #nf .nf-record{font-size:9px;display:grid;gap:2px!important}
 #nf .nf-record b{font-size:12px}
}
@media(max-height:465px){
 #nf .nf-brief{display:none}
 #nf .nf-sector{margin-top:14px;padding-top:7px}
 #nf .nf-title{width:47vw}
 #nf .nf-btn{height:35px;font-size:12px}
 #nf .nf-word{max-width:51vh}
 #nf .nf-titlebar .nf-icons button,#nf .nf-titlebar .nf-icons a{height:32px}
 #nf .nf-titlebar .nf-brand svg{width:45px}
}
#nf .nf-place{min-width:0}
#nf .nf-sector{width:min(418px,100%);gap:10px;justify-content:space-between}
#nf .nf-sector .nf-row{gap:5px}
#nf #nf-sector-name,#nf #nf-orders{background:transparent;color:#fff;cursor:pointer;font:600 19px/1.3 Helvetica,Arial;padding:0 12px 0 0;margin:0 0 0 -3px;border:0;max-width:100%;height:auto;min-width:0;border-radius:0;text-overflow:ellipsis}
#nf .nf-place select option{background:#0b141a;color:white;font:14px Helvetica,Arial}
#nf #nf-weather-row{padding-top:12px}
#nf #nf-weather-row .nf-mono{margin:0 0 3px}
#nf #nf-briefing{font:500 14px/1.45 var(--mono);letter-spacing:.015em}
#nf #nf-ice[aria-pressed=true]{color:#ceefff;background:#abd5f01b;border-color:#cfeafaac}
#nf .nf-brief{max-width:397px;margin:17px 0 22px}
#nf .nf-report{margin:14px 0}
#nf .nf-report .nf-keys{display:flex;align-items:baseline;gap:12px;justify-content:space-between}
#nf .nf-report strong{color:var(--amber);font:700 14px/1.5 var(--mono)}
#nf .nf-results strong{font-variant-numeric:tabular-nums}
@media(min-height:466px) and (max-height:680px){
 #nf .nf-title{width:min(50vw,69vh);min-width:min(326px,90vw)}
 #nf .nf-word{width:min(100%,54vh)}
 #nf .nf-brief{margin:10px 0;font-size:13px;line-height:1.35}
 #nf .nf-action{margin-top:12px}
 #nf .nf-sector{padding-top:8px}
}
@media(max-height:465px),(max-width:600px){
 #nf #nf-sector-name,#nf #nf-orders{font-size:15px}
 #nf #nf-weather-row{margin-top:4px;padding-top:6px}
 #nf #nf-briefing{font-size:12px}
 #nf .nf-sector .nf-mono{font-size:9px;letter-spacing:.06em}
 #nf .nf-sector .nf-icon{width:30px;height:31px}
 #nf .nf-brief{margin:11px 0 15px}
}
@media(max-height:465px){
 #nf #nf-intro{--vpad:10px;overflow-y:auto}
 #nf .nf-sector{margin-top:6px}
 #nf .nf-title{min-width:min(305px,96%)}
 #nf .nf-word{width:min(45vh,100%)}
 #nf .nf-foot{margin:6px 0 0}
}
#nf .nf-tiers{display:flex;gap:4px;width:min(418px,100%);margin:0 0 12px}
#nf .nf-tiers button{flex:1;min-height:32px;gap:8px;letter-spacing:.13em;background:#0a181e7a;border:1px solid #d5f4ff40;color:#bac9cf}
#nf .nf-tiers button[aria-pressed=true]{color:#ffdc9e;background:#b4884330;border-color:var(--amber)}
#nf .nf-tiers button:hover{border-color:#ffdc9e;color:#ffe5bd}
#nf .nf-bars{display:inline-flex;gap:2px;align-items:end}
#nf .nf-bars i{display:block;width:3px;height:6px;background:currentColor}
#nf .nf-bars i:nth-child(2){height:9px}
#nf .nf-bars i:nth-child(3){height:12px}
@media(max-height:700px){#nf .nf-tiers{margin:0 0 6px}#nf .nf-tiers button{min-height:27px;font-size:10px}}
#nf #nf-audio-gate{position:absolute;right:max(var(--edge),var(--safe-r));bottom:calc(max(var(--vpad),var(--safe-b)) + 54px);color:#eaf1f2;display:flex;align-items:center;gap:8px;line-height:1.35;font-size:13px;font-weight:550;padding:7px 11px;background:rgba(5,14,22,.8);border-left:2px solid #ffc981;pointer-events:none}
#nf #nf-audio-gate[hidden],#nf #nf-audio-gate .nf-tap{display:none}
#nf #nf-audio-gate svg{color:#ffd18b}
@media (pointer:coarse),(max-width:740px),(max-height:465px){
 #nf #nf-audio-gate .nf-tap{display:inline}
 #nf #nf-audio-gate .nf-click{display:none}
 #nf #nf-audio-gate{padding:5px 9px;font-size:12px;bottom:calc(max(var(--vpad),var(--safe-b)) + 48px)}
}
@media(max-width:600px) and (orientation:portrait){#nf #nf-audio-gate{bottom:calc(max(var(--vpad),var(--safe-b)) + 70px)}}
#nf .nf-brand #nf-build{display:block;color:#ffdda0;font:650 11px/1.35 var(--mono);letter-spacing:.11em;text-transform:uppercase;margin-top:3px}
@media(orientation:landscape) and (max-width:600px){
 #nf #nf-intro .nf-titlebar .nf-brand .nf-author{position:static;font-size:0;line-height:1}
 #nf #nf-intro .nf-titlebar .nf-brand #nf-build{margin:0;display:block;font-size:10px;max-width:62px}
 #nf #nf-intro .nf-titlebar .nf-brand span:not(.nf-author){font-size:8px;white-space:nowrap}
}
@media(max-width:600px){#nf .nf-brand #nf-build{display:inline;margin-left:10px;font-size:10px}}
#nf #nf-task-row{padding-top:12px}
#nf .nf-task-label{justify-content:space-between}
#nf .nf-place #nf-orders{font-size:16px;width:auto;min-width:0;flex:0 1 auto;padding:0 6px 0 0}
#nf .nf-task-label #nf-call{white-space:nowrap;flex-shrink:0}
#nf .nf-title #nf-brief{margin-bottom:10px}
#nf .nf-title #nf-sector-name{margin-bottom:5px}
#nf #nf-call{color:var(--amber);font-size:10px;text-align:right;margin:0}
#nf #nf-brief{font:400 14px/1.35 Helvetica,Arial;letter-spacing:.01em;color:#d9e3e7;margin:4px 0 2px}
#nf #nf-intro{overflow:auto}
@media(min-height:681px){#nf .nf-title .nf-tiers{margin-top:clamp(16px,3.8vh,38px)}}
@media(max-height:680px){
 #nf #nf-task-row{padding-top:6px}
 #nf .nf-title .nf-tiers{margin-top:10px}
 #nf .nf-place #nf-orders{font-size:14px}
 #nf #nf-brief{font-size:12px}
}
@media(max-height:465px){
 #nf #nf-intro{--vpad:9px}
 #nf #nf-task-row{padding-top:5px}
 #nf .nf-title #nf-brief{font-size:11.5px;margin:2px 0 0}
 #nf .nf-title #nf-sector-name{margin-bottom:0}
 #nf .nf-title .nf-tiers{margin:5px 0 0}
 #nf #nf-call{font-size:9px}
 #nf .nf-title .nf-sector{margin-top:4px;padding-top:5px}
 #nf .nf-title .nf-action{margin-top:8px}
}
@media(max-height:390px){#nf .nf-foot{font-size:11px}#nf .nf-title .nf-word{margin-top:4px}}
@media(max-height:420px){#nf .nf-tiers{margin:4px 0 0}#nf .nf-tiers button{min-height:25px}#nf .nf-title .nf-tag{display:none}}
/* Pause is the only utility on the live flight display. */
#nf #nf-flight .nf-icons .nf-pause-key{width:auto;height:36px;padding:0 12px;border:1px solid #d6e5ec6b;background:#08151cc7;gap:6px;border-radius:4px;box-shadow:0 2px 6px #0001}
#nf #nf-flight .nf-icons .nf-pause-key:hover{color:var(--amber);border-color:currentColor}
#nf .nf-pause.nf-panel{--g:10px;--pad:clamp(23px,3vw,36px);width:min(100%,570px);padding:var(--pad) var(--pad) 14px;background:linear-gradient(130deg,#162d39fc,#07151efd 78%);border:1px solid #b5dce24d;border-top:2px solid var(--amber);display:grid;grid-template-columns:100%;gap:21px}
#nf .nf-pause .nf-mono{font:700 12px/1.35 var(--mono);letter-spacing:.13em;text-transform:uppercase}
#nf .nf-pause h2{font-size:clamp(31px,3.8vw,42px);line-height:1.04;margin:7px 0 11px;letter-spacing:-.043em}
#nf .nf-pause-place{font-size:16px;line-height:1.35;color:#eef3f4;font-weight:600}
#nf .nf-pause-meta{font-size:14px;line-height:1.35;margin-top:3px;color:#a8c0cb}
#nf .nf-pause-lead,#nf .nf-pause-foot{display:flex;gap:var(--g)}
#nf .nf-pause-lead .nf-btn{height:48px;font-size:16px;letter-spacing:0;border-radius:3px}
#nf .nf-pause-lead [data-act=chart]{max-width:38%}
#nf .nf-pause-tools{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--g)}
#nf .nf-pause .nf-gear{width:100%;height:54px;padding:0 15px;display:flex;align-items:center;justify-content:flex-start;background:#a2d9ed08;border:1px solid #abd4e43d;border-radius:4px;gap:10px;color:#e5eff0;font-size:15px;font-weight:600;letter-spacing:0;white-space:nowrap;line-height:1.1}
#nf .nf-pause .nf-gear svg{flex:none;color:#b1c6ce}
#nf .nf-pause .nf-gear svg:last-child{opacity:.7}
#nf .nf-pause .nf-gear span{margin-right:auto}
#nf .nf-pause .nf-gear b{font:700 12px var(--mono);color:var(--amber)}
#nf .nf-pause .nf-gear i{display:block;width:30px;height:17px;border-radius:12px;background:#48606c;position:relative;flex:none}
#nf .nf-pause .nf-gear i:after{content:'';position:absolute;border-radius:50%;width:11px;height:11px;top:3px;left:3px;background:#e8f5fb;transition:transform .15s}
#nf .nf-pause [aria-pressed=true] i{background:#83d6cb}
#nf .nf-pause [aria-pressed=true] i:after{background:#0d222b;transform:translateX(13px)}
#nf .nf-pause-foot{border-top:1px solid #b0c7d638;padding-top:9px}
#nf .nf-pause-foot button.nf-btn{background:none;border:none;height:43px;letter-spacing:0;font-size:14px;color:#b5c9d1;border-radius:4px;gap:8px}
#nf .nf-pause :is(.nf-gear,.nf-pause-foot .nf-btn):is(:hover,:focus-visible):enabled{background:#1c3948;color:white;border-color:#94b6bf}
#nf .nf-pause button:disabled{opacity:.5;cursor:default}
@media(max-width:600px),(max-height:590px){
 #nf #nf-flight .nf-icons .nf-pause-key{width:38px;height:36px;padding:0}
 #nf .nf-pause-key span{display:none}
 #nf .nf-pause.nf-panel{gap:15px;--pad:18px;--g:7px;padding-bottom:9px}
 #nf .nf-pause .nf-gear{font-size:14px;height:48px;padding:0 11px;gap:7px}
 #nf .nf-pause-lead .nf-btn{height:44px;font-size:14px}
 #nf .nf-pause-foot button.nf-btn{padding:0 4px;gap:6px;font-size:13px}
}
@media(max-width:460px){
 #nf .nf-pause .nf-gear{padding:0 8px;gap:6px;font-size:13px}
 #nf .nf-pause .nf-gear b{font-size:10px;letter-spacing:-.035em}
 #nf .nf-pause .nf-gear svg{width:16px}
 #nf .nf-pause .nf-gear svg:last-child{width:11px}
 #nf .nf-pause [data-act=hangar] svg{display:none}
 #nf .nf-pause [data-act=hangar]{gap:3px}
 #nf .nf-pause-meta{font-size:12px}
 #nf .nf-pause-place{font-size:14px}
}
@media(max-width:374px){
 #nf .nf-pause.nf-panel{--pad:12px;--g:5px}
 #nf .nf-pause .nf-gear{font-size:12px;gap:5px;padding:0 6px}
 #nf .nf-pause .nf-gear svg:last-child,#nf .nf-pause .nf-gear i+svg,#nf .nf-pause-foot svg{display:none}
 #nf .nf-pause .nf-gear:has(i)>svg{display:none}
}
@media(min-width:560px) and (max-height:545px){
 #nf .nf-pause.nf-panel{width:min(720px,100%);grid-template-columns:minmax(0,1fr) minmax(0,1.62fr);grid-template-rows:auto auto 1fr;gap:9px 18px;--pad:16px;align-items:center;padding-bottom:12px}
 #nf .nf-pause-head{grid-area:1/1}
 #nf .nf-pause h2{font-size:27px;margin:6px 0 8px}
 #nf .nf-pause .nf-mono{font-size:10px}
 #nf .nf-pause-place{font-size:14px}
 #nf .nf-pause-meta{font-size:12px}
 #nf .nf-pause-tools{grid-area:1/2 / span 2;align-self:stretch}
 #nf .nf-pause-lead{grid-area:2/1}
 #nf .nf-pause .nf-gear{height:100%;min-height:43px;font-size:13px;gap:6px;padding:0 9px}
 #nf .nf-pause .nf-gear b{font-size:11px}
 #nf .nf-pause-lead .nf-btn{font-size:13px;gap:4px;padding:0 5px}
 #nf .nf-pause-foot{grid-area:3/1 / auto /span 2;padding-top:4px}
 #nf .nf-pause-foot button.nf-btn{height:36px}
}
@media(min-width:560px) and (max-width:680px) and (max-height:545px){
 #nf .nf-pause-lead svg,#nf .nf-pause .nf-gear svg:last-child,#nf .nf-pause [data-act=hangar] svg{display:none}
 #nf .nf-pause .nf-gear{font-size:12px;padding:0 7px}
}
#nf #nf-world{width:min(418px,100%);margin-top:19px}
#nf #nf-world .nf-world-spot{display:grid;grid-template-columns:1fr auto;align-items:center;gap:12px;padding:14px 15px;border:1px solid #a6d7cd43;border-left:3px solid #93d6c6;background:linear-gradient(104deg,#162d33ee,#10222a8a)}
#nf #nf-world .nf-mono{font:600 10px/1.35 var(--mono);letter-spacing:.11em;text-transform:uppercase;color:#b8d5d3}
#nf #nf-world h2{color:#fff7e6;font:650 clamp(20px,1.58vw,26px)/1.17 -apple-system,Helvetica,Arial;letter-spacing:-.02em;margin:4px 0 0}
#nf #nf-world-sky{font:500 12px/1.6 var(--mono);color:#eaf1f0;text-align:right}
#nf #nf-world-sky b{display:block;color:#a8e1d7;font-weight:600}
#nf #nf-world-next{margin:19px 0 16px}
#nf #nf-world-next .nf-mono{display:flex;align-items:center;gap:8px;color:#dcbeff;letter-spacing:.13em}
#nf #nf-world-next .nf-mono svg{width:14px;height:14px}
#nf #nf-world-next b{display:block;font:670 clamp(19px,1.51vw,25px)/1.2 -apple-system,Helvetica,Arial;letter-spacing:-.02em;color:#fcf8ff;margin-top:3px}
#nf #nf-world-next .nf-mono span{color:#d2ced6;letter-spacing:.065em}
#nf #nf-world-next p{margin:5px 0 0;max-width:45ch;font:480 clamp(14px,1.04vw,17px)/1.4 -apple-system,Helvetica,Arial;color:#c1d2d7;text-wrap:pretty}
@media(max-height:700px){#nf #nf-world-next{margin:11px 0}#nf #nf-world-next b{font-size:17px}#nf #nf-world-next p{font-size:13px}}
@media(max-height:510px){#nf #nf-world-next{margin:9px 0 6px}#nf #nf-world-next .nf-mono{font-size:9px}#nf #nf-world-next p{display:none}#nf #nf-world-next b{font-size:15px}}
@media(max-height:345px){#nf #nf-world-next{margin-block:4px}#nf #nf-world-next b{display:none}}
#nf #nf-world .nf-world-note{font:450 clamp(15px,1.05vw,19px)/1.46 -apple-system,Helvetica,Arial;color:#ebf4f3;margin:18px 0 13px;text-shadow:0 2px 6px #000}
#nf #nf-world .nf-world-pay{display:flex;gap:16px;flex-wrap:wrap;row-gap:6px;letter-spacing:.026em;font-size:11px;margin:0;color:#d0dedb}
#nf #nf-world strong{color:#ffdc9e}
#nf #nf-world .nf-action{margin-top:23px;width:100%;gap:13px}
#nf #nf-world .nf-action button{font-size:15px;min-height:50px;flex:1;gap:10px;padding:0 12px}
#nf #nf-world .nf-action button:first-child{flex:1.55}
#nf #nf-world kbd{font:600 11px/1 var(--mono);padding:3px 4px;color:#d9e8e7;border:1px solid #b0cec674}
@media(min-width:1500px){#nf #nf-world{width:min(530px,100%)}}
@media(max-height:700px),(max-width:530px){
 #nf #nf-world{margin-top:11px}
 #nf #nf-world .nf-world-spot{padding:9px 10px}
 #nf #nf-world h2{font-size:18px}
 #nf #nf-world .nf-world-note{font-size:14px;margin:12px 0 9px}
 #nf #nf-world .nf-world-pay{font-size:10px;gap:10px}
 #nf #nf-world .nf-action{margin-top:14px}
 #nf #nf-world .nf-action button{font-size:14px;min-height:44px}
}
@media(max-height:505px){
 #nf #nf-world .nf-world-note{margin-top:6px;font-size:13px}
 #nf #nf-world .nf-world-pay{display:none}
 #nf #nf-world .nf-world-spot{padding:5px 9px}
 #nf #nf-world .nf-action{margin-top:6px}
}
@media(orientation:landscape) and (min-width:620px) and (max-height:366px){
 /* Leave the large launch and reward controls on the left. A single
    row below the aircraft stays in view even with Safari chrome open. */
 #nf #nf-intro .nf-foot{position:absolute;right:max(var(--edge),var(--safe-r));bottom:max(var(--vpad),var(--safe-b));font-size:11px}
 #nf #nf-intro .nf-foot .nf-row{gap:10px}
 #nf #nf-intro .nf-foot .nf-record{display:none}
 #nf #nf-intro .nf-foot button{padding-inline:6px}
 #nf #nf-intro .nf-title{margin:auto 0;width:min(48vw,404px)}
 #nf #nf-intro .nf-title .nf-word{margin-top:0}
 #nf #nf-intro .nf-title .nf-modes{margin-top:5px}
 #nf #nf-intro #nf-story-log>b{margin-top:2px}
 #nf #nf-intro #nf-story-log>span{margin:2px 0 6px}
 #nf #nf-intro .nf-story-track{margin:5px 0 4px}
 #nf #nf-intro .nf-titlebar .nf-icons{gap:5px}
 #nf #nf-intro .nf-titlebar .nf-icons a{padding:0 7px}
}
@media(pointer:coarse){#nf #nf-world kbd{display:none}}
`
const tool=(action,name,label)=>`<button type="button" class="nf-icon" data-act="${action}" title="${label}" aria-label="${label}">${icon(name)}</button>`
const chartButton=()=>`<button type="button" class="nf-icon nf-chart-toggle" data-act="chart" title="Open map (M)" aria-label="Open map" aria-keyshortcuts="M">${icon('chart',16)}<span>Map</span></button>`
const utilities=()=>tool('fullscreen','expand','Full screen')
const button=(action,name,label,primary=false)=>`<button type="button" class="nf-btn ${primary?'nf-primary':''}" data-act="${action}">${icon(name)} ${label}</button>`
const num=x=>String(x).padStart(2,'0')
// Show both destinations even after a first-ever side call, including
// search routes and operations that end without a single round fired.
function debriefRoutes(game,won){
 const {book}=game.campaign
 const story=!book.stale&&book.next,next=won&&game.patrol.following()
 if(!story&&!next)return ''
 const option=(act,symbol,label,detail)=>button(act,symbol,
  '<span><b>'+label+'</b><em>'+detail+'</em></span>')
 const chapter=story?option('resume-story','star',book.completed()?'Continue story':'Start story',
  book.choose?'Assign generator':story.number+' · '+story.title):''
 const local=next?option('next-mission','right',next.order.black?'Next Black mission':'Next side mission',
  next.site.location.split(' · ')[0]):''
 return '<div class="nf-next-routes">'+chapter+local+'</div>'
}
const chapterName=d=>(d.leadNo?'The Passenger ':d.side?'Crew call ':'Flight ')+d.number
function weatherText(s){return s.time+' LT   /   '+s.weather}
function soundPane(game){
 const fader=(name,label,caption)=>{
  const v=game.sound.levels[name]
  return `<label class="nf-channel"><span><strong>${label}</strong><small>${caption}</small></span>
   <input type="range" min="0" max="100" step="1" value="${v}" data-channel="${name}" id="nf-vol-${name}" aria-label="${label} volume">
   <output for="nf-vol-${name}">${v?v+'%':'Off'}</output></label>`
 }
 return `<div class="nf-setting-mode" role="group" aria-label="Settings category">
  <button type="button" aria-controls="nf-display" aria-pressed="true">${icon('settings',16)} Display</button>
  <button type="button" aria-controls="nf-audio" aria-pressed="false">${icon('sound',16)} Sound</button>
 </div>
 <div id="nf-audio" hidden>
  <div class="nf-device nf-mono"><span>Audio mix</span><button type="button" id="nf-mix-default">Reset mix</button></div>
  ${fader('music','Music','Flight score')}
  ${fader('dialogue','Dialogue','Radio and crew')}
  ${fader('effects','Effects','Engines, guns and impacts')}
  <p class="nf-notes" id="nf-save-audio" role="status"></p>
  <div class="nf-row nf-controls"><button type="button" class="nf-btn" id="nf-master"></button>${button('back','back','Done',true)}</div>
 </div>`
}
function mixer(game,modal,$){
 const {sound}=game,master=$('master'),channels=modal.querySelectorAll('[data-channel]')
 const modes=modal.querySelectorAll('.nf-setting-mode button')
 const display=$('display'),audio=$('audio')
 function sync(){
  for(const slider of channels){
   const volume=sound.levels[slider.dataset.channel],s=volume?volume+'%':'Off'
   slider.value=volume
   slider.style.setProperty('--level',volume+'%')
   slider.setAttribute('aria-valuetext',s)
   slider.nextElementSibling.textContent=s
  }
  master.innerHTML=icon(sound.enabled?'sound':'mute',16)+(sound.enabled?'Mute all':'Enable sound')
  $('save-audio').textContent=sound.enabled?'Changes save automatically. Set a level to zero to switch it off.':'Sound is muted. Enable sound to hear your mix.'
 }
 for(const [i,b] of modes.entries())b.onclick=()=>{
  display.hidden=!!i;audio.hidden=!i
  for(const choice of modes)choice.setAttribute('aria-pressed',String(choice===b))
  modal.querySelector('.nf-panel').scrollTop=0
  sync()
 }
 for(const slider of channels)slider.oninput=()=>{
  sound.volume(slider.dataset.channel,slider.valueAsNumber);sync()
  if(slider.dataset.channel==='music'&&slider.valueAsNumber>0&&sound.enabled)sound.unlock()
 }
 master.onclick=()=>{game.action('sound');sync()}
 $('mix-default').onclick=()=>{sound.volume('reset');sync()}
 sync()
}
function graphics(game){
 const {display,canvas}=game.env
 const {settings:s,tier}=display
 const level={low:'Low',medium:'Medium',high:'High'}
 const detail={auto:'Auto · '+level[tier],...level}
 const select=(key,label,values)=>'<label><span class="nf-mono">'+label+'</span><select name="'+key+'">'+
  Object.entries(values).map(([v,name])=>'<option value="'+v+'"'+(s[key]===v?' selected':'')+'>'+name+'</option>').join('')+'</select></label>'
 return `<div class="nf-device nf-mono"><span>${canvas.width} × ${canvas.height} &nbsp; / &nbsp; ${display.fps} FPS target</span>${game.recorder?.history.read().length?'<button type="button" data-act="flight-log">Flight log</button>':''}<button type="button" data-act="defaults">Use auto</button></div>
  <form id="nf-graphics">
  ${select('resolution','Resolution limit',{auto:'Automatic',720:'720p',1080:'1080p',1440:'1440p',2160:'4K UHD'})}
  ${select('fps','Frame rate',{60:'60 FPS',30:'30 FPS'})}
  ${select('adaptive','Adaptive resolution',{on:'On',off:'Off'})}
  ${select('textures','Map textures',detail)}
  ${select('shadows','Shadows',detail)}
  ${select('effects','Effects',detail)}
  </form>
  <p class="nf-notes" id="nf-apply-note" role="status"></p>
  <div class="nf-row nf-controls"><button class="nf-btn nf-reset" type="button" data-act="reset-map">${icon('repair',17)} Reset map</button>${button('apply','settings','Apply',true)}</div>`
}
function intro(game){
 return `<section id="nf-intro">
 <div class="nf-row nf-titlebar">
  <div class="nf-brand nf-row">${insignia}<div><strong>RAUMA</strong><span>FROM ABOVE</span></div><span class="nf-author">@mcfinapps <small id="nf-build">Build ${G.build}${game.hangar.testing?' • TEST':''}</small></span></div>
  ${G.rauma.status}
  <div class="nf-row nf-icons">${G.hangarButton()}<button type="button" class="nf-icon" data-act="settings" title="Settings" aria-label="Settings">${icon("settings")}</button>${utilities()}</div>
 </div>
 <div class="nf-title">
  <div class="nf-mono nf-tag">RAUMA</div>${title}
  <div id="nf-world">
   <div class="nf-world-spot">
    <div><div class="nf-mono" id="nf-world-start">First orbit</div><h2 id="nf-world-name"></h2></div>
    <div id="nf-world-sky"></div>
   </div>
   <div id="nf-world-next"></div>
   <p class="nf-world-pay nf-mono"><span>4 patrol kills <strong>+1 CR</strong></span><span id="nf-world-bonus"></span></p>
   <div class="nf-row nf-action">${button('practice','launch','Play',true)}${button('chart','chart','Map <kbd>M</kbd>')}</div>
  </div>
 </div>
 <div id="nf-audio-gate" role="status" hidden>${icon('sound',16)}<span class="nf-click">Click or press a key for audio</span><span class="nf-tap">Tap for audio</span></div>
 <div class="nf-row nf-foot">
  <div class="nf-row"><button type="button" class="nf-reference" data-act="journal" title="Journal (J)" aria-keyshortcuts="J">${icon('journal',21)}Journal<kbd aria-hidden="true">J</kbd><sup hidden></sup></button><button type="button" class="nf-reference" data-act="help" title="Field guide (H)" aria-label="Field guide" aria-keyshortcuts="H">${icon('guide',21)}Field guide<kbd aria-hidden="true">H</kbd></button><button type="button" data-act="credits">Credits</button></div>
  <div class="nf-row nf-film"><div class="nf-row nf-record"><span id="nf-record"></span></div>
   <button type="button" class="nf-fresh" data-act="new-game" title="Reset all progress and start a new game" aria-haspopup="dialog">${icon('repair',16)}New game</button>
   <button type="button" class="nf-replay" data-act="replay" aria-label="Replay intro"><i>${icon('play',17)}</i>Replay intro</button></div>
 </div>
</section>`
}
G.interface=function(game){
 const root=document.createElement('main')
 root.id='nf';root.innerHTML=intro(game)+'<section id="nf-flight" hidden></section><div class="nf-modal" id="nf-modal" role="dialog" aria-modal="true" hidden></div><div id="nf-transition"></div>'
 const css=document.createElement('style');css.textContent=styles+G.merit.css+G.rauma.css+G.journal.css
 document.head.append(css);document.body.append(root)
 const $=key=>root.querySelector('#nf-'+key)
 const flight=$('flight'),modal=$('modal'),block=$('intro')
 const board=game.campaign.board=G.board(game,root,modal,{icon,insignia})
 const workshop=G.workshop(game,root,modal,{icon,insignia})
 let open='',previousFocus=null,guide=null
 const gate=$('audio-gate'),checkAudioAt=performance.now()+1050
 function audioHint(){
  const s=game.sound
  const prompt=!block.hidden&&!open&&!document.hidden&&s.enabled&&
   (s.levels.music||s.levels.effects||s.levels.dialogue)&&
   (s.state==='suspended'||s.state==='interrupted'||s.needsGesture)&&performance.now()>checkAudioAt
  if(gate.hidden===!!prompt)gate.hidden=!prompt
 }
 const badge=root.querySelector('.rc-status')
 const census=()=>G.rauma.badge(badge,game.city.snapshot(),icon)
 census()
 window.addEventListener('storage',e=>{if(game.isTitle&&e.key?.startsWith(G.rauma.KEY))census()})
 window.addEventListener('message',e=>{
  if(!guide||e.source!==guide.contentWindow)return
  if(e.data?.guide==='close')game.action('back')
  if(e.data?.guide==='resize'&&Number.isFinite(e.data.height))guide.style.height=(e.data.height+4)+'px'
 })
 function operationInfo(showResult){
  const {site:{order},stats:{assignment:state}}=game
  if(!order.legs){
   if(showResult)return state?'<p class="nf-notes">'+order.name+' · '+state.done+' of '+state.needed+' required '+(order.move?'evacuated':'inside')+'</p>':''
   return '<p class="nf-notes"><b>'+order.name+(order.plan?' · '+order.where+' · Wave '+order.wave:'')+'</b><br>'+order.text+'</p>'
  }
  return '<p class="nf-notes"><b>'+order.name+'</b> · '+order.text+'</p>'+order.legs.map((leg,i)=>{
   const count=state?.log[i]
   const badge=count!=null?count>=leg.need?'Clear':'Failed':i===state?.step?(state.state==='active'?'In progress':'Next'):'Pending'
   return '<div class="nf-keys"><span>W'+num(leg.wave)+' · '+leg.name+' / '+leg.where+'</span><strong>'+(count!=null?count+' · ':'')+badge+'</strong></div>'
  }).join('')
 }
 function updateSector(){
  const s=game.site,n=s.goals.length
  workshop.refresh()
  board.refresh()
  game.journal.updateBadge(root)
  $('record').textContent=game.sites.length+' LOCATIONS    /    '+game.campaign.book.completed()+' OF '+G.manifest.main.length+' STORY FLIGHTS'
  const h=game.patrol.home
  $('world-start').textContent=h.custom&&h.label!=='Rauma'?'Last orbit near':h.saved?'Last orbit':'First orbit'
  $('world-name').textContent=h.label
  $('world-sky').innerHTML='<b>'+s.season+' · '+s.time+'</b>'+s.weather
 }
 // A single flight menu across story, dispatches and open patrol. Only
 // the active mission and its exit destination change between modes.
 function pausePanel(){
  const {site,route,stats,practice,campaign,patrol}=game
  const story=site.story,mission=!practice&&!route
  const track=patrol.leg,scope=practice?'Open World':story?chapterName(story):route?'In transit':'Open World   /   '+G.mission(site).name
  const position=practice?(track?.mission?.site.location||track&&'New orbit'||'Rauma'):route?route.target.location:site.location
  const context=game.swarm.hunt?game.swarm.hunt.main():mission?stats.people+' holding · '+stats.rescued+' rescued':practice?game.tour.enRoute+' in transit':game.tour.saved+' safe'
  const detail=mission?stats.assignment?.name||site.order?.name:''
  const meta=mission?(story?.title||detail):practice?(track?'On course':'Free flight'):'Inbound'
  const info=(action,glyph,text,note='')=>`<button class="nf-gear" data-act="${action}">${icon(glyph,19)}<span>${text}</span>${note?'':icon('right',14)}${note}</button>`
  const balance=game.hangar.bank.data.credits.toLocaleString('en-US')+' CR'
  modal.setAttribute('aria-label','Flight paused')
  modal.innerHTML=`<section class="nf-panel nf-pause">
   <div class="nf-close">${tool('back','close','Resume flight')}</div>
   <div class="nf-pause-head">
    <div class="nf-mono nf-topaz">${scope}</div>
    <h2>Flight paused</h2>
    <div class="nf-pause-place">${meta?meta+' · ':''}${position}</div>
    <div class="nf-pause-meta">${practice?site.season:context} · ${weatherText(site)}</div>
   </div>
   <div class="nf-pause-lead">${button('resume','play','Resume flight',true)}${practice?button('chart','chart','Map'):mission?button('leave-task','exit','Quit mission'):''}</div>
   <div class="nf-pause-tools">
    ${info('hangar','gear','Hangar','<b>'+balance+'</b>')}
    ${info('help','guide','Field guide')}
    ${info('sound','sound','Sound','<i></i>')}
    ${info('fullscreen','expand','Full screen','<i></i>')}
    ${info('settings','settings','Settings')}
    ${info('reset-map','city','Repair city')}
   </div>
   <div class="nf-pause-foot">
    ${button('retry','repair',practice?'Restart flight':'Restart mission')}
    ${campaign.run&&!campaign.home?.world?button('ops-room','home','Operations'):button('quit','home','Main menu')}
   </div>
  </section>`
  sound(game.sound.enabled);syncFullScreen()
  modal.querySelector('[data-act="resume"]').focus({preventScroll:true})
 }
 function syncFullScreen(){
  const el=modal.querySelector('.nf-pause [data-act="fullscreen"]')
  if(!el)return
  const doc=document,root=doc.documentElement
  const enabled=!!(doc.fullscreenElement||doc.webkitFullscreenElement)
  el.disabled=!enabled&&!matchMedia("(pointer:coarse)").matches&&(!(root.requestFullscreen||root.webkitRequestFullscreen)||(doc.fullscreenEnabled??doc.webkitFullscreenEnabled)===false)
  el.setAttribute('aria-pressed',String(enabled))
  if(el.disabled)el.title='This browser cannot enter full screen'
 }
 for(const evt of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(evt,syncFullScreen)
 let chart=null
 function show(which,draft=null){
  if(chart){chart.close();chart=null}
  if(open==='hangar')workshop.dismiss()
  modal.removeAttribute('aria-labelledby')
  modal.removeAttribute('aria-describedby')
  modal.classList.toggle('nf-award-open',which==='reward')
  modal.classList.toggle('nf-chart-open',which==='chart')
  const from=open
  if(!open&&which)previousFocus=document.activeElement
  open=which
  modal.hidden=!which;block.inert=!!which;flight.inert=!!which
  guide=null
  modal.classList.toggle('guide-open',which==='help')
  modal.classList.toggle('mf-open',which==='manifest')
  modal.classList.toggle('bay-open',which==='hangar')
  root.classList.toggle('rc-silent',which==='city-victory')
  modal.classList.toggle('rc-dawn',which==='city-victory')
  if(!which&&game.isTitle){census();board.refresh();game.journal.updateBadge(root)}
  if(which!=='manifest')board.dismiss()
  if(which==='city'||which==='city-victory'){
   G.rauma.panel(modal,icon,game.city.snapshot(),which==='city-victory',game.hangar.testing)
   return
  }
  if(which==='chart'){chart=G.flightMap(game,modal,icon,draft==='easy',draft?.area);return}
  if(which==='reward'){
   const report=game.campaign.report
   G.awards.reward(game,modal,draft||report?.d,draft?null:report?.credit||game.hangar.receipt);return
  }
  if(which==='manifest'){board.render();return}
  if(which==='hangar'){workshop.enter(from);return}
  modal.removeAttribute('aria-label')
  if(which==='pause'){pausePanel();return}
  if(which==='help'){
   modal.setAttribute('aria-label','Nightfall field guide')
   guide=document.createElement('iframe')
   guide.className='nf-guide';guide.title='Gunner’s field guide'
   guide.src='nightfall-guide.html?v='+encodeURIComponent(typeof buildVersion==='string'?buildVersion:'1')
   modal.replaceChildren(guide)
   return
  }
  if(!which){modal.innerHTML='';previousFocus?.focus?.({preventScroll:true});return}
  const submit=button('back','back','Back',true)
  const {stats}=game
  let tag='',name='',body='',closable=true
  if(which==='settings'){
   tag='Nightfall   /   Preferences';name='Settings';body=soundPane(game)+'<div id="nf-display">'+graphics(game)+'</div>'
  }else if(which==='leave-task'){
   const search=game.site.order?.op?.step>0
   tag=game.campaign.run?chapterName(game.campaign.run.d):'Local tasking'
   name='Return to Open World?'
   body='<p>End this attempt and resume free flight here. '+(game.campaign.run?'This story flight stays available.':search?'You keep the credits from cleared sectors.':'You can take this mission again from the map.')+'</p>'+
    '<p class="nf-notes">You keep earned credits and equipment. This attempt earns no mission reward.</p>'+
    '<div class="nf-row nf-controls">'+button('back','back','Cancel')+button('leave-confirm','launch','Quit mission',true)+'</div>'
  }else if(which==='new-game'){
   tag='Nightfall   /   This browser';name='Start a new game?'
   body='<p>Return to Day 1 with an undamaged city and the original aircraft. The opening will play again.</p>'+
    '<p class="nf-erasure" id="nf-erase-note">This permanently erases the campaign, map damage, upgrades, credits, medals, journal and flight history. It also clears test equipment and restores default settings. <strong>This cannot be undone.</strong></p>'+
    '<div class="nf-row nf-controls">'+button('back','back','Cancel')+button('erase-save','repair','Erase &amp; restart',true)+'</div><p role="status" id="nf-reset-status"></p>'
   modal.setAttribute('aria-label',name)
   modal.setAttribute('aria-describedby','nf-erase-note')
  }else if(which==='reset-map'){
   tag='All sectors   /   This device';name='Repair the city?'
   body='<p>Restore the terrain, buildings, bridges, cars, boats and containers in every sector. This permanently clears saved damage on this device.</p>'+
    (!game.isTitle&&!game.practice?'<p class="nf-notes">This will also end the current mission and return you to the main menu.</p>':'')+
    '<div class="nf-row nf-controls">'+button('back','back','Cancel')+button('reset-confirm','repair','Repair city',true)+'</div>'
   }else if(which==='credits'){
   tag='Nightfall';name='Credits'
   body='<div class="nf-credits"><div><span class="nf-mono">Game by</span><b>@mcfinapps</b></div></div>'+
    '<p class="nf-notes nf-sources"><a target="_blank" rel="noopener" href="https://www.maanmittauslaitos.fi/en/maps-and-spatial-data/datasets-and-interfaces/product-descriptions/elevation-model-2-m">NLS Finland · Elevation Model 2 m, Topographic Database, Orthophoto and Laser Scanning 0.5 p, adapted 12/2026</a> · <a target="_blank" rel="noopener" href="https://ryhti.syke.fi/en/front-page/services/instructions-for-using-open-interfaces-in-the-ryhti-system/">Syke Ryhti · addresses and buildings, adapted 2026</a> · Modified Copernicus Sentinel data 2025</p>'+
    '<p class="nf-notes nf-sources">Species estimates from <a href="https://kartta.luke.fi/README-2023.txt" target="_blank" rel="noopener">The Multi-source National Forest Inventory Raster Maps of 2023</a>, ©Natural Resources Institute Finland, 2023, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Reprojected and reduced to a local species mix.</p>'+
    '<div class="nf-credits"><div><span class="nf-mono">Aerial cinematography</span><b>Mike Malone</b></div></div>'+submit
  }else if(which==='won'&&game.swarm.hunt){
   const h=game.swarm.hunt
   closable=false
   const {profile,op}=game.site.order
   const award=profile&&!op?4:10
   const {paid,kills,total,targetPay,patrolPay,patrolKills}=G.hunts.receipt(game)
   tag=op?'Search & destroy   /   '+op.stops.length+' sectors':h.name+'   /   '+game.site.location
   name=op?'Route clear':h.grade()
   const result=h.mode==='sweep'?['Coverage',Math.round(h.cleared/h.total*100)+'%']:[h.mode==='cut'?'Spans':'Nests',h.closed+' / '+h.targets.length]
   const extra=op?targetPay-G.hunts.amount(op):h.clean?award:0
   const detail=extra?'Includes '+extra+' CR for '+(h.mode==='cut'?'cutting the route early.':'full clearance.'):
     op?'Paid at each stop.':h.mode==='cut'?h.across+' crossed before the route was closed.':h.mode==='nest'?'No new infected are emerging.':'The ground crew can move back in.'
   const bonus=patrolKills?'+'+targetPay+' CR for the task · +'+patrolPay+' CR from '+patrolKills+' patrol kill'+(patrolKills===1?'':'s')+'.'+(extra?' '+detail:''):detail
   if(op)result.splice(0,2,'Sectors',op.stops.length+' / '+op.stops.length)
   body=`<div class="nf-results nf-mono"><span>Targets cleared<strong>${kills} / ${total}</strong></span><span>${result[0]}<strong>${result[1]}</strong></span><span>Earned<strong class="nf-topaz">+${paid} CR</strong></span></div>
    <p>${bonus}</p>
    <div class="nf-row" style="gap:15px;margin-top:12px">${button('hangar','settings','Hangar')}<span class="nf-mono nf-topaz">${game.hangar.bank.data.credits} CR available</span></div>
    <p class="nf-notes">${op?op.stops.map(i=>game.sites[i].location.split(' · ')[0]).join(' → '):G.mission(game.site).name+' · '+stats.shots+' rounds fired'}</p>
    ${game.patrol.active?debriefRoutes(game,true):''}
    <div class="nf-row nf-controls">${button('advance','target','Open World',true)}${button('quit','home','Main menu')}</div>`
  }else if(which==='failed'){
   tag='Mission data';name='Unable to load area';body='<p>Reload the page and try again.</p>'+submit
  }else{
   const won=which==='won';closable=false
   tag=(game.site.order?.black?G.mission(game.site).name:'Debrief')+'   /   '+game.site.location
   name=won&&game.patrol.active?'Call complete':won?(['','Easy','Medium','Hard'][game.tour.tier]+' sectors secure'):stats.assignment?.state==='failed'?'Objective failed':stats.friendly&&!stats.rescued&&!stats.inTransfer?'No survivors':'Shelters overrun'
   body=`<div class="nf-results nf-mono"><span>In shelter<strong>${stats.people}/${stats.start}</strong></span><span>Lost to infected<strong>${stats.lost-stats.friendly}</strong></span><span>Neutralized<strong>${stats.kills}</strong></span></div>
   <div class="nf-report">${game.swarm.shelters.map(s=>`<div class="nf-keys"><span>${s.name} · ${s.loss>=1?'Destroyed':s.left?s.loss>.06?'Damaged':'Holding':'Lost'}</span><strong>${s.left} / ${s.start}</strong></div>`).join('')}</div>
   ${stats.assignment?operationInfo(true):''}
   <div class="nf-row" style="gap:15px;margin-top:12px">${button('hangar','settings','Hangar')}<span class="nf-mono nf-topaz">${game.hangar.receipt?'+'+game.hangar.receipt.pay+' CR  ·  ':''}${game.hangar.bank.data.credits} CR available</span></div>
   <p class="nf-notes">${G.mission(game.site).name} · ${stats.rescued} rescued · ${stats.reinforced} reinforcements inside${stats.teamLost?' · '+stats.teamLost+' relief team lost':''}${stats.inTransfer?' · '+stats.inTransfer+' unconfirmed':''}${game.patrol.active?'':`<br>${game.tour.secured} sectors secured · ${game.tour.saved} evacuated · ${game.tour.enRoute} kills in transit<br>${stats.friendly+stats.teamFriendly} friendly fire deaths · ${stats.bestShot} clean kills on best 120 mm hit<br>${stats.shots} rounds fired · ${stats.assisted} stopped by defenders${stats.drowned?' · '+stats.drowned+' lost through ice':''}<br>${stats.structures} structures lost · ${stats.bridges} bridges down · ${stats.vehicles} vehicles damaged`}</p>
   ${game.patrol.active?debriefRoutes(game,won):''}
   <div class="nf-row nf-controls">${won?button('advance',game.patrol.active?'target':'right',game.patrol.active?'Open World':'New sortie',true):button('retry','repair','Retry',true)}${game.patrol.active&&!won?button('return-patrol','target','Open World'):''}${button('quit','home','Main menu')}</div>`
  }
  const resultFlight=(which==='lost'||which==='won')&&G.hunts.debrief(game)
  if(resultFlight){
   const {summary,wave,stages}=game.recorder.last
   if(which==='lost'){
    name=summary.title
    body='<p class="nf-notes">'+summary.text+'</p>'+body
   }
   if(which==='won'&&resultFlight.shooting&&!game.swarm.hunt)body='<p class="nf-notes">'+summary.text+'</p>'+body
   if(stages)tag+=' · Wave '+wave+' / '+stages
   body=body.replace('<div class="nf-report">','<button type="button" class="nf-log-link" data-act="flight-log">'+icon('guide',15)+' Flight log</button><div class="nf-report">')
  }
  modal.innerHTML=`<div class="nf-panel">${closable?'<div class="nf-close">'+tool('back','close','Close')+'</div>':''}<div class="nf-mono nf-topaz">${tag}</div><h2>${name}</h2>${body}</div>`
  if(resultFlight?.shooting){
   const panel=modal.querySelector('.nf-panel'),left=document.createElement('div')
   panel.classList.add('nf-postflight')
   left.append(...panel.childNodes)
   if(!left.querySelector('[data-act="flight-log"]')){
    const link='<button type="button" class="nf-log-link" data-act="flight-log">'+icon('guide',15)+' Flight log</button>'
    left.querySelector('.nf-row')?.insertAdjacentHTML('beforebegin',link)
   }

   panel.append(left)
   panel.insertAdjacentHTML('beforeend',G.merit.numbers(resultFlight,false,G.journal.findings(game,resultFlight)))
  }
  modal.setAttribute('aria-label',name)
  if(which==='settings'){
   modal.firstElementChild.classList.add('nf-settings')
   mixer(game,modal,$)
   const form=$('graphics'),note=$('apply-note'),apply=modal.querySelector('[data-act="apply"]')
   const update=()=>{
    const values=Object.fromEntries(new FormData(form)),restart=game.env.display.reload(values)
    apply.lastChild.textContent=restart&&game.isTitle?' Apply & reload':' Apply'
    note.textContent=restart?(game.isTitle?'Reloads the game to change graphics resources. Your selected sector stays the same.':'Resolution and frame rate apply now. Other changes take effect when you reload the game.'):'Adaptive resolution adjusts the 3D view to keep motion smooth. The sights and controls stay sharp.'
   }
   if(draft)for(const [k,v] of Object.entries(draft))form.elements[k].value=v
   form.onchange=update
   modal.querySelector('[data-act="defaults"]').onclick=()=>{
    for(const [k,v] of Object.entries(game.env.display.defaults))form.elements[k].value=v
    update()
   }
   update()
  }
  modal.querySelector(which==='new-game'||which==='reset-map'||which==='leave-task'?'[data-act="back"].nf-btn':which==='settings'?'#nf-display .nf-primary':'.nf-primary')?.focus({preventScroll:true})
 }
 // Stations with alternate rounds use a tap to cycle and a hold to reload. Resolve
 // the hold on release so cancelling or dragging away never starts a reload.
 let press=null,heldReload=false
 root.addEventListener('pointerdown',e=>{
  heldReload=false
  const key=e.target.closest('[data-act="weapon'+game.weapon+'"]')
  press=key&&e.isPrimary&&e.button===0&&game.hangar.canCycle(game.weapon)
   ?{id:e.pointerId,node:key,weapon:game.weapon,time:e.timeStamp}:null
 })
 root.addEventListener('pointercancel',()=>{press=null})
 root.addEventListener('pointerup',e=>{
  const start=press
  press=null
  if(!start||start.id!==e.pointerId||e.timeStamp-start.time<460)return
  heldReload=true
  if(game.weapon===start.weapon&&start.node.contains(document.elementFromPoint(e.clientX,e.clientY)))game.action('reload')
 })
 root.addEventListener('click',e=>{
  const cmd=e.target.closest('[data-act]')?.dataset.act
  if(cmd==='findings'){G.journal.open(game,root,G.hunts.debrief(game)?.learned,null,e.target.closest('[data-act]').dataset.contact);return}
  if(cmd==='ops-log'||cmd==='flight-log'||cmd==='medals'){G.debrief.open(game,root,cmd==='medals'?'medals':'report');return}
  const cycles=cmd==='weapon'+game.weapon&&game.hangar.canCycle(game.weapon)
  if(cycles&&heldReload&&e.detail){heldReload=false;return}
  if(cmd)game.action(!cycles&&cmd==='weapon'+game.weapon?'reload':cmd)
 })
 function sound(enabled){
  for(const b of root.querySelectorAll('[data-act="sound"]')){
   if(b.classList.contains('nf-gear'))b.querySelector('svg').outerHTML=icon(enabled?'sound':'mute',19)
   else b.innerHTML=icon(enabled?'sound':'mute')
   b.setAttribute('aria-pressed',String(enabled))
  }
 }
 updateSector()
 let noteTimer
 function notify(message){
  let toast=$('result')
  if(!toast){
   toast=document.createElement('div');toast.className='nf-result-message';toast.id='nf-result'
   toast.setAttribute('role','status');root.append(toast)
  }
  toast.hidden=false;toast.textContent=message
  clearTimeout(noteTimer);noteTimer=setTimeout(()=>toast.hidden=true,3400)
 }
 return {root,flight,board,workshop,chartKey:(k,r)=>chart?.key(k,r),show,sound,updateSector,notify,settings:()=>Object.fromEntries(new FormData($('graphics'))),get open(){return open},screen(title){block.hidden=!title;flight.hidden=title;if(title)census()},
  tick(){$('transition').style.opacity=game.fade;if(game.isTitle)audioHint()}
 }
}

// The aircraft's sight is a native-resolution overlay. Nothing here changes
// the size or depth of a figure or its thermal signature in the scene.
// Line symbols stay legible over snow, a dark harbour or a bright sky.
const weatherPaths={
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5M18.5 18.5 20 20M4 20l1.5-1.5M18.5 5.5 20 4',
 moon:'M19 18a9 9 0 0 1-9-15A9 9 0 1 0 21 16Z M18 3v5m-2.5-2.5h5',
 cloud:'M6 15a4.5 4.5 0 1 1 .3-9A6.2 6.2 0 0 1 18 7a4 4 0 1 1 .3 8Z',
 broken:'M4 12A5 5 0 1 1 13 6M5 2l1 2M1 7l2 1m12-6-2 2M8 20a4 4 0 1 1 1-8 5 5 0 0 1 9.7.6A3.8 3.8 0 0 1 19 20Z',
 rain:'M7 18l-1.2 3M13 18l-1.6 4m7.6-4-1.2 3',
 mist:'M3 18h13m3 0h2M5 21h2m3 0h10',
 fog:'M6 5h14M3 9h8m3 0h8M2 13h18M5 17h3m3 0h11M3 21h14',
 snow:'M5 18v4m-2-2h4m5-2v4m-2-2h4m5-2v4m-2-2h4'
}
function weatherMark(name,night){
 const p=weatherPaths
 const path=name==='Clear'?(night?p.moon:p.sun):name==='Broken cloud'?p.broken:/^Fog|Dense fog/.test(name)?p.fog:p.cloud+(/snow|flurries/i.test(name)?p.snow:/Rain/.test(name)?p.rain:/Low/.test(name)?p.mist:'')
 return '<svg aria-hidden="true" width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>'
}
const tactical=`
#nf-flight{--in:clamp(15px,2.4vw,47px);--top:max(var(--safe-t),var(--in));--left:max(var(--safe-l),var(--in));--right:max(var(--safe-r),var(--in));--bottom:max(var(--safe-b),var(--in));--ghost:#f2f4e9;position:absolute;inset:0;cursor:none;touch-action:none;overflow:hidden;font:600 12px/1.45 var(--mono);letter-spacing:.065em;text-transform:uppercase;color:var(--ghost);text-shadow:0 1px 3px #000b,0 0 7px #000a}
#nf #nf-flight :is(#nf-respond,#nf-worldmap){pointer-events:auto;border:1px solid #dcb06a6e;border-left:3px solid #ffcc78;background:#06131ceb;display:flex;flex-direction:column;align-items:flex-start;gap:4px;padding:10px 12px;max-width:min(40vw,260px);font:600 10px/1.26 var(--mono);letter-spacing:.04em;text-align:left;color:#c2d5da;margin:10px 0 0;text-transform:uppercase;white-space:normal}
#nf #nf-flight :is(#nf-respond,#nf-worldmap) b{font:670 15px/1.18 -apple-system,Helvetica,Arial;text-transform:none;color:#f6faf8}
#nf #nf-flight #nf-respond:hover{border-color:#ffcc78}
#nf #nf-respond #nf-answer{color:#ffdc9e}
@media(max-width:680px),(max-height:490px){#nf #nf-flight :is(#nf-respond,#nf-worldmap){padding:6px;max-width:42vw;font-size:9px;gap:3px}#nf #nf-flight :is(#nf-respond,#nf-worldmap) b{font-size:12px}}
#nf-flight #nf-range{margin-top:4px;font-size:11px}
#nf-flight .nf-station{margin:8px 0 0;display:flex;flex-direction:column;align-items:flex-end;gap:5px}
#nf #nf-flight .nf-station button{border:1px solid #bee8e651;color:#d4fcfa;background:#06151fa3;min-height:30px;font:650 11px var(--mono);letter-spacing:.03em;padding:0 10px}
#nf #nf-flight .nf-station #nf-pulse{border-color:#82f9e9a1;color:#92fff1}
#nf #nf-flight .nf-station #nf-pulse[disabled]{opacity:.81;cursor:default;color:#acbdc1;border-color:#95b9c15e}
#nf #nf-flight .nf-alt button:disabled,#nf #nf-flight .nf-zoom button:disabled{opacity:.42;cursor:default}
@media(max-height:520px),(max-width:680px){#nf #nf-flight .nf-station button{min-height:26px;font-size:9px;padding:0 6px}#nf-flight .nf-station{margin-top:5px;gap:4px}}
#nf-flight #nf-wx{max-width:175px;margin-left:auto}
#nf-flight .nf-alt{display:flex;align-items:center;justify-content:flex-end;gap:6px;margin-top:8px;font-size:11px;font-variant-numeric:tabular-nums}
#nf #nf-flight .nf-alt button{min-height:26px;width:28px;padding:3px;display:grid;place-items:center}
#nf-flight #nf-level{display:grid;text-align:center;min-width:85px}
#nf-flight #nf-command{font-size:10px;color:#ffe1a0;letter-spacing:.06em}
#nf-flight #nf-leg{margin-top:7px;letter-spacing:.055em;font-size:10px;color:#e3ddbb;width:fit-content;max-width:100%}
#nf-flight #nf-track{height:2px;background:#a7c3bd55;overflow:hidden;margin:6px 0}
#nf-flight #nf-done{height:100%;background:#fbdfa9;transform-origin:left center}
#nf #nf-flight #nf-advice{display:block;color:#ffdfa9;letter-spacing:.045em;font-size:10px;min-height:24px;padding:4px 7px;margin:9px 0 0;background:#1119179e}
#nf #nf-flight #nf-advice[hidden]{display:none}
#nf #nf-flight #nf-advice:hover{background:#121f1fda}
@keyframes nf-cue{
 0%,100%{outline-color:#ffdb9100;box-shadow:0 0 0 #fbc75800}
 42%,58%{outline-color:#ffe19e;box-shadow:0 0 12px #fbc7586b}
}
#nf #nf-flight .nf-coach{outline:2px solid transparent;outline-offset:3px;animation:nf-cue .86s ease-in-out 3}
@media (prefers-reduced-motion:reduce){
 #nf #nf-flight .nf-coach{animation:none;outline-color:#ffe19e}
}
/* A single distress strip below the compass. Only the small triangle
   pulses. The ground and the centre of the optic stay unobstructed. */
#nf-flight #nf-distress{--signal:#ffce79;position:absolute;top:max(70px,calc(3.8vh + 44px));left:50%;transform:translateX(-50%);z-index:2;display:flex;align-items:center;gap:12px;width:max-content;max-width:49vw;padding:9px 16px 9px 12px;color:#ffefcd;background:linear-gradient(100deg,#372b17f5,#131f28e8);border-left:3px solid var(--signal);box-shadow:0 2px 15px #0003;pointer-events:none;text-shadow:none}
#nf-flight #nf-distress[hidden]{display:none}
#nf-flight #nf-distress svg{width:24px;height:24px;flex-shrink:0;color:var(--signal)}
#nf-flight #nf-distress b,#nf-flight #nf-distress span{display:block}
#nf-flight #nf-distress b{color:var(--signal);font:700 clamp(11px,.88vw,16px)/1.3 var(--mono);letter-spacing:.07em}
#nf-flight #nf-distress span{font:650 clamp(14px,1.08vw,19px)/1.3 Helvetica,Arial,sans-serif;letter-spacing:0;text-transform:none;color:#fff9ed}
#nf-flight #nf-distress.critical{--signal:#ff977c;background:linear-gradient(100deg,#501e18f8,#1c1b22f2)}
#nf-flight.nf-flyover #nf-distress{top:var(--top)}
@media(prefers-reduced-motion:no-preference){#nf-flight #nf-distress.critical svg{animation:nf-distress-pulse 1.15s ease-in-out 3}}
@keyframes nf-distress-pulse{50%{opacity:.62;transform:scale(.88)}}
@media(max-height:489px),(max-width:739px){
 #nf-flight #nf-distress{top:var(--top);gap:7px;max-width:37vw;padding:5px 9px 5px 7px}
 #nf-flight #nf-distress b{font-size:10px;letter-spacing:.035em}
 #nf-flight #nf-distress span{font-size:12px}
 #nf-flight #nf-distress svg{width:18px;height:18px}
}
#nf-flight #nf-sight{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#nf-flight .nf-tl,#nf-flight .nf-bl,#nf-flight .nf-tr,#nf-flight .nf-br,#nf-flight .nf-radio{position:absolute;transition:opacity .24s;pointer-events:none}
#nf-flight .nf-tl{top:var(--top);left:var(--left)}
#nf-flight .nf-tr{top:var(--top);right:var(--right);text-align:right}
#nf-flight .nf-bl{bottom:var(--bottom);left:var(--left)}
#nf-flight .nf-br{bottom:var(--bottom);right:var(--right)}
#nf-flight .nf-place{font-size:clamp(14px,1.3vw,20px);letter-spacing:.07em;margin:4px 0}
#nf-flight .nf-head{display:flex;align-items:center;gap:12px}
#nf-flight .nf-head:before{content:'';height:6px;width:6px;border-radius:50%;background:#df7357;box-shadow:0 0 6px #240b0888}
#nf-flight .nf-row{gap:5px}
#nf-flight .nf-tr .nf-row{justify-content:flex-end;margin-bottom:8px}
#nf #nf-flight button{font:600 11px/1.25 var(--mono);letter-spacing:.03em;text-transform:uppercase;pointer-events:auto;color:inherit;gap:6px;padding:7px 8px;min-height:31px;background:#04121742;border:1px solid #e3ebe63d;text-shadow:inherit;border-radius:0}
#nf #nf-flight .nf-icon{height:31px;width:33px;padding:3px;backdrop-filter:none}
#nf #nf-flight .nf-icon svg{width:16px}
#nf #nf-flight button:hover,#nf #nf-flight button:focus-visible{background:#122120b3;border-color:#fff;color:white}
#nf-flight .nf-guns{display:flex;gap:6px;margin-top:8px}
#nf #nf-flight .nf-gun{width:clamp(92px,7.8vw,114px);position:relative;display:grid;grid-template-columns:1fr auto;justify-items:start;gap:4px 5px;padding:9px 10px 11px;text-align:left;border:none;border-top:1px solid #ecf1e98f;background:linear-gradient(#1a262a7d,#0000)}
#nf-flight .nf-gun b{font-size:14px;letter-spacing:0}
#nf-flight .nf-gun{-webkit-touch-callout:none;touch-action:manipulation;user-select:none;-webkit-user-select:none}
#nf-flight .nf-load-code{position:absolute;bottom:11px;right:9px;line-height:1.15;font-size:10px;font-weight:700;font-style:normal;letter-spacing:.045em;color:var(--round-color,#e1e9e9)}
#nf-flight .nf-load-code[data-cycle]::before{content:'↻';margin-right:3px}
#nf-flight .nf-load-code:is([data-round=HE],[data-round=VHE]){--round-color:#ffdb91}
#nf-flight .nf-load-code[data-round=CON]{--round-color:#9ee7ff}
#nf-flight .nf-load-code[data-round=THM]{--round-color:#ffa880}
#nf-flight .nf-gun span{font-size:10px;opacity:.82}
#nf-flight .nf-gun small{font-size:11px;letter-spacing:.06em;grid-column:span 2;white-space:nowrap;font-variant-numeric:tabular-nums}
#nf-flight .nf-gun.loading small,#nf-flight .nf-gun.loading i{color:#ffd29b}
#nf-flight .nf-gun b{white-space:nowrap}
#nf #nf-flight .nf-gun[aria-pressed=true]{color:#fffde8;background:#0a1a2180;box-shadow:inset 0 0 0 1px #eff4ebcf;border-color:#fffde8}
#nf-flight .nf-gun i{position:absolute;bottom:5px;left:10%;width:80%;background:currentColor;height:2px;transform-origin:left center}
#nf #nf-flight .nf-gun.lock{background:#612d20ed;color:#ffd2bc;text-shadow:none}
#nf-flight #nf-saved{color:#ffd7b1}
#nf-flight #nf-loader{margin-bottom:5px;color:#ffe2a6;text-shadow:0 1px 5px #000;font:600 11px/1.35 var(--mono)}
#nf-flight #nf-radio{position:absolute;bottom:calc(var(--bottom) + 10px);left:50%;transform:translateX(-50%);width:max-content;max-width:min(38vw,505px);text-align:center;line-height:1.55;pointer-events:none;transition:opacity .2s}
#nf-flight #nf-speaker{font:600 10px var(--mono);letter-spacing:.16em;color:#e5e3c9}
#nf-flight #nf-speaker:before{content:"";display:inline-block;width:12px;height:7px;background:repeating-linear-gradient(90deg,currentColor 0px,currentColor 2px,transparent 2px,transparent 4px);margin-right:7px}
#nf-flight #nf-tx{font:500 14px/1.4 Helvetica,Arial;letter-spacing:.01em;text-transform:none;margin-top:6px;background:#07121594;padding:5px 11px}
#nf-flight #nf-radar{display:block;width:clamp(128px,11.8vw,182px);height:auto;opacity:.93;pointer-events:none}
#nf-flight #nf-pan{position:relative;width:fit-content;margin:0 auto 15px;--key:15px;font:650 11px/1 var(--mono);letter-spacing:0}
#nf-flight #nf-pan kbd{position:absolute;box-sizing:border-box;padding:0;letter-spacing:0;line-height:1;width:var(--key);height:var(--key);display:grid;place-items:center;font:inherit;color:#e5efee;text-shadow:0 1px 3px #000,0 0 3px #000;border-radius:3px;background:#0919217d}
#nf-flight #nf-pan [data-pan=w]{bottom:100%;left:50%;transform:translateX(-50%)}
#nf-flight #nf-pan [data-pan=s]{top:100%;left:50%;transform:translateX(-50%)}
#nf-flight #nf-pan [data-pan=a]{right:100%;top:50%;transform:translateY(-50%)}
#nf-flight #nf-pan [data-pan=d]{left:100%;top:50%;transform:translateY(-50%)}
#nf-flight #nf-pan kbd.nf-lit{background:#ffcf80;color:#142532;text-shadow:none}
#nf-flight #nf-panlabel{position:absolute;bottom:calc(100% + var(--key) + 3px);left:50%;transform:translateX(-50%);white-space:nowrap;letter-spacing:.055em;font-size:10px;padding:4px 7px;background:#091921bd;border-radius:2px;opacity:0;transition:opacity .18s}
#nf-flight #nf-pan.nf-on #nf-panlabel{opacity:1}
#nf-flight #nf-pan.nf-warn #nf-panlabel{color:#ffdc9b}
@media(max-width:760px),(max-height:520px){
 #nf-flight #nf-pan{--key:11px;font-size:9px;margin-bottom:11px}
 #nf-flight #nf-panlabel{font-size:9px;padding:3px}
 #nf-flight .nf-br{right:max(var(--right),13px)}
}
@media(pointer:coarse){#nf #nf-flight #nf-pan kbd{display:none}#nf-flight #nf-pan{margin-bottom:0;--key:0px}}
#nf-flight .nf-zoom{justify-content:space-between;margin-top:7px}
#nf-flight .nf-zoom span{letter-spacing:.04em}
#nf-flight .nf-clear{opacity:.15}
#nf-flight .nf-clear:hover,#nf-flight .nf-clear:focus-within{opacity:1}
#nf-flight .nf-hide{opacity:0}
#nf-flight .nf-tr #nf-clock{font-size:14px}
#nf-flight #nf-civilians{color:#e8fdef}
#nf-flight #nf-civilians.alert{color:#ffb49a}
#nf-flight .nf-faint{color:#e0e5e0;font-size:11px}
@media(max-width:1110px){
 #nf-flight #nf-radio{bottom:calc(var(--bottom) + 92px);max-width:49vw}
}
@media(max-width:760px),(max-height:520px){
 #nf-flight{--in:12px;font-size:10px}
 #nf-flight .nf-place{font-size:13px;margin:1px 0;max-width:53vw}
 #nf-flight .nf-tr #nf-clock,#nf-flight .nf-faint{font-size:10px}
 #nf-flight .nf-head{gap:7px}
 #nf #nf-flight .nf-icon{min-height:29px;height:29px;width:30px}
 #nf #nf-flight .nf-gun{width:76px;padding:6px 6px 9px;gap:2px}
 #nf-flight .nf-gun b{font-size:12px}
 #nf-flight .nf-load-code{bottom:9px;right:6px;font-size:9px;letter-spacing:0}
 #nf-flight .nf-load-code[data-cycle]::before{content:none}
 #nf-flight .nf-gun small{font-size:9px}
 #nf #nf-flight button{padding:5px 6px;font-size:10px;gap:4px}
 #nf-flight #nf-radar{width:92px;margin-left:auto}
 #nf-flight .nf-guns{gap:4px;margin-top:5px}
 #nf-flight #nf-radio{bottom:106px;max-width:64vw;left:40%}
 #nf-flight #nf-tx{font-size:12px;margin-top:3px}
 #nf-flight .nf-zoom{margin-top:3px}
 #nf-flight .nf-bl .nf-row{gap:3px}
 #nf-flight .nf-tr .nf-row{margin-bottom:4px}
}
@media(max-width:760px),(max-height:520px){
 #nf-flight .nf-alt{font-size:10px;gap:3px;margin-top:5px}
 #nf-flight #nf-level{min-width:71px}
 #nf-flight #nf-command{font-size:9px}
 #nf-flight #nf-range{font-size:10px}
 #nf #nf-flight #nf-advice{font-size:9px;max-width:43vw;margin-top:6px;white-space:normal;text-align:left}
 #nf-flight #nf-leg{font-size:9px;max-width:44vw}
 #nf-flight #nf-wx{max-width:42vw}
}
@media(max-width:385px){
 #nf-flight{--in:7px}
 #nf #nf-flight .nf-gun{width:65px;padding-left:4px;padding-right:4px}
 #nf-flight .nf-gun span{display:none}
 #nf-flight #nf-radar{width:81px}
 #nf-flight #nf-ratio{font-size:9px}
 #nf-flight .nf-zoom{gap:2px}
 #nf #nf-flight .nf-zoom button{width:26px}
 #nf-flight .nf-place{max-width:48vw}
 #nf-flight #nf-range{font-size:9px}
}
@media(max-height:520px) and (min-width:675px){
 #nf-flight #nf-radio{bottom:var(--bottom);left:58%;max-width:36vw}
}
#nf-flight #nf-assist{margin-top:7px;letter-spacing:.04em;color:#95e3ff;max-width:45vw;line-height:1.55}
#nf-flight #nf-assist.alert{color:#ffb390}
#nf #nf-flight #nf-complete{pointer-events:auto;background:#ffda91;color:#081822;border:1px solid #fff4d499;border-left:3px solid #fff4d4;display:flex;align-items:center;gap:12px;min-height:38px;padding:8px 13px;font-size:13px;font-weight:750;line-height:1.1;letter-spacing:.01em;text-shadow:none;margin-top:9px;box-shadow:0 4px 18px #04122059}
#nf #nf-flight #nf-complete:hover{background:#ffedc5}
#nf #nf-flight #nf-complete kbd{font:800 12px monospace;border:1px solid #1f180971;border-radius:3px;padding:2px 4px}
@media (max-width:760px){#nf #nf-flight #nf-complete kbd{display:none}}
#nf-flight #nf-ledger{color:#cdeaff}
#nf #nf-flight .nf-flight-id{display:flex;align-items:center;gap:12px}
#nf-flight .nf-choices{display:flex;align-items:stretch;gap:10px}
#nf #nf-flight #nf-worldmap{flex:none;color:#a6e6db;border-color:#78d5bf67;border-left-color:#8adfd3;background:linear-gradient(112deg,#12343aee,#071820ef)}
#nf #nf-flight #nf-worldmap:is(:hover,:focus-visible){border-color:#a6e6db;background:#14343a}
#nf #nf-flight #nf-worldmap>span:first-child{display:flex;align-items:center;gap:6px}
#nf #nf-flight #nf-worldmap kbd{font:inherit;letter-spacing:inherit;color:inherit;background:none;border:0;padding:0;box-shadow:none}
#nf #nf-flight #nf-respond{min-width:0;overflow-wrap:anywhere}
@media(max-width:960px),(max-height:490px){
 #nf-flight .nf-choices{gap:7px}
 #nf #nf-flight #nf-worldmap{padding-inline:8px}
 #nf #nf-flight #nf-worldmap>span:first-child{gap:4px}
}
@media(pointer:coarse),(max-width:760px){#nf #nf-flight #nf-worldmap kbd{display:none}}
@media(max-width:760px){
 #nf #nf-flight #nf-worldmap .nf-world-label{display:none}
}
@media(max-width:559px){
 #nf-flight .nf-choices{flex-direction:column;align-items:flex-start;gap:0}
 #nf #nf-flight #nf-worldmap{flex-direction:row;align-items:center;gap:5px;margin-top:6px;min-height:36px;padding:5px 7px}
 #nf #nf-flight #nf-worldmap>span:last-child{display:none}
 #nf #nf-flight #nf-worldmap b{font-size:11px}
}
@media(max-width:374px){#nf #nf-flight #nf-worldmap>span:first-child span{display:none}}
#nf-orbit-mark{position:absolute;top:0;left:0;pointer-events:none;filter:drop-shadow(0 1px 2px #071822);color:#aff4e3;width:40px;height:40px}
#nf-orbit-mark svg{width:100%;height:100%}
#nf-callpins{position:absolute;inset:0;pointer-events:none;overflow:hidden}
#nf #nf-flight .nf-callpin{position:absolute;left:0;top:0;width:38px;height:38px;min-width:0;min-height:0;padding:0;display:grid;place-items:center;pointer-events:auto;touch-action:manipulation;cursor:pointer;background:transparent;overflow:visible;border:none;box-shadow:none;clip-path:none;letter-spacing:0}
#nf #nf-flight .nf-callpin b{color:var(--level,#ffdc95);background:#0a1c29e6;border:1.35px solid var(--level,#f9d490d6);border-radius:50%;box-shadow:0 2px 6px #030e166e;display:grid;place-items:center;width:25px;height:25px;font:700 11px/1 Menlo,monospace;text-shadow:none}
#nf #nf-flight .nf-callpin:after{content:'';position:absolute;top:31px;left:18px;width:2px;height:12px;background:#ffe2a5;box-shadow:0 0 2px #0e161b}
#nf #nf-flight .nf-callpin:is([aria-pressed=true],:hover,:focus-visible) b{background:var(--level,#ffcf80);color:#111c22;box-shadow:0 0 0 1px #13242acc,0 0 0 4px #ffcf803d}

#nf #nf-flight .nf-callpin{opacity:calc(.54 * var(--reveal,0));transition:opacity .15s}
#nf #nf-flight .nf-callpin b{width:31px;height:31px}
#nf #nf-flight .nf-callpin b svg{width:24px;height:24px;pointer-events:none}
#nf #nf-flight .nf-callpin:after{top:34px;height:9px}
#nf #nf-flight .nf-callpin.nf-story b{border-radius:8px;color:#dac4ff;border-color:#dac4ff;background:#211e35ed}
#nf #nf-flight .nf-callpin.nf-story:after{background:#d6baff}
#nf #nf-flight .nf-callpin.nf-story:is([aria-pressed=true],:hover,:focus-visible) b{background:#d5b9ff;color:#181329;box-shadow:0 0 0 1px #201d38cc,0 0 0 4px #d5b9ff32}
#nf #nf-flight .nf-callpin.nf-story{opacity:calc(.78 * var(--reveal,0))}
#nf #nf-flight .nf-callpin[data-calling] b{outline:2px solid #ffd395;outline-offset:3px}
#nf #nf-flight .nf-callpin[data-calling]{opacity:var(--reveal,0)}
#nf #nf-flight .nf-callpin[data-preview]{opacity:1;z-index:3}
#nf #nf-flight .nf-pin-info{pointer-events:auto;position:absolute;display:grid;z-index:4;align-items:start;gap:4px;padding:12px 13px;width:min(236px,calc(100vw - 24px));border-left:2px solid #ffd08a;color:#ecf0ed;background:linear-gradient(112deg,#142935fa,#06121bfa);box-shadow:0 6px 16px #01101c44;text-align:left;text-transform:none;white-space:normal;clip-path:polygon(0 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%)}
#nf #nf-flight .nf-pin-info strong{font:700 17px/1.18 -apple-system,Helvetica,Arial,sans-serif;letter-spacing:-.3px;overflow-wrap:anywhere}
#nf #nf-flight .nf-pin-info small{color:var(--level,#ffd69a);text-transform:uppercase;font:700 10px/1.3 Menlo,monospace;letter-spacing:.06em}
#nf #nf-flight .nf-pin-info span{font:520 13px/1.2 -apple-system,Helvetica,Arial,sans-serif;color:#c1ddde}
#nf #nf-flight .nf-pin-info button{display:flex;text-shadow:none;text-transform:none;-webkit-text-fill-color:currentColor;justify-content:space-between;align-items:center;margin-top:7px;min-height:36px;padding:0 11px;text-align:left;background:var(--level,#ffd18c);color:#0c1a21;font:700 15px/1.15 -apple-system,Helvetica,Arial,sans-serif;letter-spacing:0;border:0;border-radius:1px;cursor:pointer;touch-action:manipulation;clip-path:polygon(0 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%)}
#nf #nf-flight .nf-pin-info button:is(:hover,:focus-visible){background:#ffe5b6;box-shadow:inset 0 0 0 2px white}
#nf #nf-flight #nf-respond.nf-story{border-color:#b08de45c;border-left-color:#d3b6ff;background:linear-gradient(112deg,#231d37ee,#0e1321e8)}
#nf #nf-flight #nf-respond.nf-story:hover{border-color:#d3b6ff}
#nf #nf-flight #nf-respond .nf-story-start{display:none}
#nf #nf-flight #nf-respond.nf-first-order{position:relative;cursor:pointer;background:#19162afa;border-color:#ffd186;box-shadow:0 3px 14px #0006}
#nf #nf-flight #nf-respond.nf-first-order #nf-answer{display:none}
#nf #nf-flight #nf-respond.nf-first-order .nf-story-start{display:flex;align-items:center;justify-content:center;gap:6px;align-self:stretch;background:#ffd186;color:#111a23;text-transform:none;text-shadow:none;letter-spacing:0;font:750 15px/1.2 system-ui,sans-serif;padding:6px 9px;margin-top:3px;pointer-events:none}
#nf #nf-flight .nf-story-start kbd{color:inherit;box-shadow:none;background:none;border:none;font:700 11px var(--mono);margin-left:auto;padding-left:4px}
#nf #nf-flight #nf-respond.nf-first-order:is(:hover,:focus-visible) .nf-story-start{background:#fff0c6}
@media(pointer:coarse),(max-width:760px){#nf #nf-flight .nf-story-start kbd{display:none}}
@media(max-width:680px),(max-height:490px){#nf #nf-flight #nf-respond.nf-first-order .nf-story-start{font-size:12px;padding:4px;gap:3px}}
#nf #nf-flight #nf-respond.nf-remind{outline:2px solid #ffdc96;outline-offset:3px}
@keyframes nf-invite{0%,100%{outline-color:transparent;box-shadow:0 0 0 transparent}45%{outline-color:#ffdc96;box-shadow:0 0 14px #ffd18699}}
@media(prefers-reduced-motion:no-preference){#nf #nf-flight #nf-respond.nf-remind{animation:nf-invite 1s ease-in-out 3}}
#nf #nf-flight #nf-respond.nf-watch{border-color:#83d9cd55;border-left-color:#8adfd3;background:linear-gradient(112deg,#12343aee,#071820ef)}
#nf #nf-flight #nf-respond.nf-watch:hover{border-color:#8adfd3}
#nf #nf-flight #nf-respond.nf-watch :is(#nf-dispatch,#nf-answer){color:#a6e6db}
#nf #nf-listening{margin-top:8px;max-width:min(100%,36ch);padding:8px 11px;background:#06151fee;color:#e3f6f1;border-left:2px solid #90dfd3;font:500 clamp(13px,1vw,17px)/1.35 -apple-system,Helvetica,Arial,sans-serif;letter-spacing:0;text-transform:none;text-shadow:none}
#nf #nf-listening b{display:block;color:#9be0d8;font:700 .77em/1.5 var(--mono);letter-spacing:.11em;text-transform:uppercase}
@media(max-height:490px){#nf #nf-listening{margin-top:5px;font-size:12px;padding:5px 8px}}
#nf #nf-flight #nf-respond.nf-story :is(#nf-dispatch,#nf-answer),#nf #nf-flight .nf-pin-info.nf-story small{color:#dfcbff}
#nf #nf-flight #nf-respond.nf-story #nf-dispatch{display:flex;align-items:center;gap:6px}
#nf #nf-flight #nf-respond.nf-story #nf-dispatch:before{content:'';background:currentColor;width:12px;height:12px;clip-path:polygon(50% 0,65% 32%,100% 37%,75% 62%,81% 100%,50% 83%,19% 100%,25% 62%,0 37%,35% 32%)}
#nf #nf-flight .nf-pin-info.nf-story{border-color:#d5b9ff}
#nf #nf-flight .nf-pin-info.nf-story button{background:#d5b9ff}
#nf #nf-flight .nf-pin-info.nf-story button:hover{background:#e8d9ff}
#nf #nf-flight .nf-pin-info kbd{color:#13212a;text-shadow:none;font:bold 11px/1 Menlo,monospace;border:1px solid #24313a77;border-radius:3px;padding:3px 4px}
@media(pointer:coarse){#nf #nf-flight .nf-pin-info kbd{display:none}#nf #nf-flight .nf-pin-info button{min-height:43px;justify-content:center}}
#nf #nf-flight #nf-respond.nf-sos{border-color:#ffd17a;background:#202728f7}
@media(prefers-reduced-motion:no-preference){#nf #nf-flight #nf-respond.nf-sos{animation:nf-offer .65s ease-out}}
@media(max-width:680px),(max-height:490px){#nf #nf-flight .nf-flight-id{gap:7px}}
/* Shared stations keep the same reference points as the camera crosses the hull. */
#nf-flight.nf-flyover{cursor:grab;background:linear-gradient(180deg,#07101489,transparent 23%,transparent 78%,#030b0eb3)}
#nf-flight.nf-flyover:active{cursor:grabbing}
#nf-flight .nf-tl{max-width:min(43vw,460px)}
#nf-flight .nf-place{line-height:1.24;overflow-wrap:anywhere;letter-spacing:.035em;text-wrap:balance}
#nf-flight .nf-place,#nf-flight .nf-head,#nf-flight #nf-civilians{white-space:normal}
#nf-flight .nf-tr{display:flex;flex-direction:column;align-items:flex-end}
#nf-flight .nf-condition{display:flex;align-items:center;gap:8px;line-height:1.28;padding:5px 8px 6px;background:#05151f8c;border-right:2px solid #bddcd985}
#nf-flight .nf-condition svg{color:#ffdc95;display:block;width:21px;height:21px}
#nf-flight .nf-condition #nf-clock{color:white;letter-spacing:.055em}
#nf-flight .nf-condition #nf-wx{font:550 11px/1.35 var(--mono);letter-spacing:.02em}
#nf-flight #nf-met{display:none}
#nf-flight.nf-flyover #nf-met{display:grid;max-width:min(230px,36vw);padding:7px 10px 8px;gap:5px;margin-top:8px;background:#061721b0;border-right:2px solid #88babb99;text-align:right;font-size:10px}
#nf-flight #nf-met div{display:flex;gap:8px;align-items:center;justify-content:flex-end}
#nf-flight #nf-met svg{width:20px;height:20px;color:#b1d6e5}
#nf-flight #nf-met small{color:#c6dce4;font-size:10px;display:block;letter-spacing:.05em}
#nf-flight #nf-met b{font:610 13px/1.2 -apple-system,Helvetica,Arial,sans-serif;letter-spacing:0;text-transform:none}
#nf-flight #nf-met p{color:#abeeda;margin:0;font:600 10px/1.32 var(--mono);letter-spacing:.025em}
#nf-flight #nf-met div+p{padding-top:5px;border-top:1px solid #cce4ee42}
#nf-flight #nf-met p.limited{color:#ffdc9a}
#nf-flight:not(.nf-flyover) #nf-orbit-help{display:none}
#nf #nf-flight #nf-orbit-help{position:absolute;bottom:var(--bottom);right:var(--right);font:600 10px/1.6 var(--mono);text-align:right;letter-spacing:.065em;pointer-events:none;color:#eef6fa}
#nf-flight #nf-compass{display:block;color:#ffdc9e;font:650 13px/1.5 var(--mono);letter-spacing:.105em;margin-bottom:4px}
#nf-flight.nf-flyover .nf-br,#nf-flight.nf-flyover #nf-advice,#nf-flight.nf-flyover #nf-range,#nf-flight.nf-flyover .nf-station{display:none!important}
#nf #nf-flight.nf-flyover .nf-bl :is(.nf-guns,.nf-guns *,button:not(#nf-return)){visibility:hidden;pointer-events:none}
#nf-flight.nf-flyover .nf-tl{opacity:1}
#nf-flight.nf-flyover .nf-alt{background:#0717207a;border-radius:2px}
#nf-flight.nf-flyover .nf-bl{width:fit-content}
#nf-flight.nf-flyover .nf-bl .nf-row{pointer-events:none}
#nf-flight.nf-flyover #nf-recap{font:500 clamp(10px,.87vw,13px)/1.45 var(--mono);letter-spacing:.05em;color:#d9ebe3;padding:6px 0;margin-top:8px;border-top:1px solid #dffceb66}
#nf #nf-flight #nf-return{position:absolute;left:var(--camera-left);height:32px;padding:7px 10px;gap:8px;letter-spacing:.055em;border-color:#ebe9ce9d;background:#061924a3}
#nf #nf-flight #nf-gunnertip{position:absolute;left:50%;bottom:max(19%,calc(var(--bottom) + 52px));transform:translateX(-50%);z-index:3;display:flex;align-items:center;justify-content:center;white-space:nowrap;gap:.55em;padding:.6em 1em;color:#fbf9ed;background:linear-gradient(115deg,#102531ed,#06131ee6);border:1px solid #cde2e45c;border-left:3px solid var(--amber);box-shadow:0 3px 20px #0002;font:600 clamp(15px,1.14vw,22px)/1.2 Helvetica,Arial,sans-serif;letter-spacing:0;text-shadow:none;text-transform:none;cursor:pointer}
#nf #nf-flight #nf-gunnertip kbd{font:bold .94em/1 var(--mono);color:#152128;background:var(--amber);border:1px solid #ffe2af;border-radius:4px;padding:.28em .45em;margin:0 .13em;box-shadow:0 2px #936e38;text-shadow:none}
#nf #nf-flight #nf-gunnertip svg{color:var(--amber)}
#nf #nf-flight #nf-gunnertip:is(:focus-visible,:hover){border-color:var(--amber)}
#nf #nf-flight #nf-gunnertip[hidden],#nf-gunnertip .nf-tap{display:none}
@media (pointer:coarse){#nf #nf-flight #nf-gunnertip{min-height:44px}#nf-gunnertip .nf-tap{display:inline}#nf-gunnertip .nf-press{display:none}}
@media(max-height:500px){#nf #nf-flight #nf-gunnertip{bottom:11%;font-size:14px;padding:.48em .74em}}
@media(max-width:420px) and (orientation:portrait){#nf #nf-flight #nf-gunnertip{bottom:24%}}
@media(max-width:740px) and (max-height:540px){
 #nf #nf-flight #nf-gunnertip{bottom:var(--bottom);left:var(--left);transform:none}
 #nf #nf-flight #nf-gunnertip:not([hidden])~.nf-bl #nf-return{visibility:hidden}
}
@media(max-width:455px) and (max-height:540px){
 #nf #nf-flight #nf-gunnertip:not([hidden])~#nf-orbit-help{visibility:hidden}
}
#nf #nf-flight #nf-return:hover{border-color:var(--amber);background:#10232df5}
#nf #nf-flight .nf-bl .nf-row{--camera-left:87px;position:relative}
#nf #nf-flight .nf-bl .nf-row button[data-act=sensor]{width:calc(var(--camera-left) - 5px)}
#nf-flight .nf-bl kbd{font:650 11px/1.1 var(--mono);color:#ffe2ae;letter-spacing:0;min-width:15px}
#nf #nf-flight #nf-return kbd{background:transparent}
@media(max-width:850px),(max-height:520px){
 #nf #nf-flight .nf-bl .nf-row{--camera-left:75px}
 #nf #nf-flight .nf-bl .nf-row button[data-act=sensor]{width:calc(var(--camera-left) - 3px)}
 #nf-flight .nf-bl kbd{font-size:10px;min-width:12px}
 #nf-flight .nf-condition{padding:4px 5px;gap:5px}
 #nf-flight .nf-condition #nf-wx{font-size:9px;max-width:34vw}
 #nf-flight .nf-condition svg,#nf-flight #nf-met svg{width:17px;height:17px}
 #nf-flight.nf-flyover #nf-met{padding:5px 6px;max-width:min(190px,42vw);margin-top:5px}
 #nf-flight #nf-met b{font-size:11px}
 #nf-flight #nf-met small,#nf-flight #nf-met p{font-size:9px}
 #nf #nf-flight #nf-guidance{max-width:158px;display:inline-block}
}
@media(max-width:580px){
 #nf #nf-flight #nf-guidance{max-width:110px}
 #nf-flight .nf-tl{max-width:46vw}
 #nf #nf-flight #nf-return{left:var(--camera-left);font-size:10px;padding:4px 6px;height:29px;gap:4px}
 #nf-flight #nf-assist{font-size:9px}
}
@media(max-height:520px) and (min-width:675px){
 #nf #nf-flight #nf-orbit-help{font-size:9px}
 #nf-flight #nf-compass{font-size:11px}
 #nf-flight #nf-radio{left:53%;max-width:30vw}
}
#nf #nf-flight #nf-radarFire{display:none}
@media(pointer:coarse){
 #nf-flight #nf-panlabel{left:auto;right:0;transform:none}
 #nf #nf-flight #nf-radarFire{display:flex;position:absolute;inset:0;align-items:flex-end;justify-content:center;box-sizing:border-box;width:100%;height:100%;min-width:0;min-height:0;padding:0 0 5%;border:2px solid #ffd08cbb;border-radius:50%;background:transparent;pointer-events:auto;touch-action:none;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
 #nf-radarFire span{pointer-events:none;color:#ffda99;background:#071116eb;font:800 10px/1.4 var(--mono);letter-spacing:.08em;padding:0 5px;border-radius:4px}
 #nf #nf-flight #nf-radarFire[aria-pressed=true]{border-color:#ff9969;box-shadow:inset 0 0 14px #ff7036aa}
 #nf-radarFire[aria-pressed=true] span{background:#ff9969;color:#11191d}
}
/* Keep the corners readable when a contact passes under touch controls.
   A finger cannot hover to bring back a nearly invisible button. */
@media(orientation:landscape) and (pointer:coarse){
 #nf-flight .nf-clear:not(:hover):not(:focus-within){opacity:.66}
 #nf #nf-flight .nf-bl .nf-row button,#nf #nf-flight #nf-return,
 #nf #nf-flight .nf-zoom button,#nf #nf-flight .nf-alt button,
 #nf #nf-flight .nf-pause-key{min-height:40px;min-width:40px}
 #nf #nf-flight .nf-bl .nf-row button,#nf #nf-flight .nf-zoom button,#nf #nf-flight #nf-return{background-color:#06131cb5}
 #nf-flight .nf-zoom{min-width:124px;gap:4px}
 #nf-flight #nf-radar{margin-inline:auto}
 #nf #nf-flight .nf-bl .nf-row button[data-act=view]{min-width:58px}
 #nf-flight #nf-orbit-help{max-width:34vw}
}
@media(orientation:landscape) and (pointer:coarse) and (max-height:520px){
 #nf #nf-flight .nf-zoom{font-size:11px}
 #nf #nf-flight #nf-level{min-width:65px}
 #nf #nf-flight .nf-alt button{min-height:35px}
 #nf #nf-flight #nf-radio{left:calc((var(--left) - var(--right) + 100% + 112px) / 2);max-width:calc(100% - var(--left) - var(--right) - 388px)}
}

`
const text=(el,v)=>{if(el.textContent!==v)el.textContent=v}
const T=THREE,tau=2*Math.PI
const amber='#ead5a9',ice='#d7fff1',red='#ffb495',white='#f6f7ed'
G.hud=function(game,el){
 const css=document.createElement('style');css.textContent=tactical;document.head.append(css)
 el.innerHTML=`<canvas id="nf-sight" aria-label="Gun sight"></canvas>
  <button type="button" id="nf-gunnertip" data-act="sight" hidden>${icon('target',19)} <span class="nf-press">Press <kbd>C</kbd> to enter gunner view</span><span class="nf-tap">Tap to enter gunner view</span></button>
  <div id="nf-distress" hidden role="status" aria-live="polite" aria-atomic="true">
   <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5 23 21H1Z"/><path d="M12 9v5m0 3v.12"/></svg>
   <div><b id="nf-priority"></b><span id="nf-protect"></span></div>
  </div>
  <div id="nf-callpins" role="group" aria-label="Nearby missions"></div>
  <div class="nf-tl">
   <div class="nf-flight-id"><div class="nf-head" id="nf-unit"></div></div>
   <div class="nf-place" id="nf-location"></div>
   <div id="nf-civilians"></div><div class="nf-faint" id="nf-phase"></div>
   <div class="nf-choices">
    <button id="nf-respond" data-act="respond" hidden aria-keyshortcuts="N"><span id="nf-dispatch"></span><b id="nf-placecall"></b><span id="nf-answer"></span><span class="nf-story-start" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M7 12V4a1.6 1.6 0 0 1 3.2 0v7h1V8.6a1.5 1.5 0 0 1 3 0V11h1V9.8a1.5 1.5 0 0 1 3 0v2.1h1a1.5 1.5 0 0 1 3 0v3.8c0 3-1.6 5-3 6.3H9l-7-8a1.8 1.8 0 0 1 2.5-2.5L7 14Z"/></svg>Start story <kbd>[N]</kbd></span></button>
    <button id="nf-worldmap" type="button" data-act="chart" hidden aria-keyshortcuts="M" aria-label="World map · Side missions and free flight" title="Explore Rauma and find side missions (M)"><span>${icon('chart',13)}<span><span class="nf-world-label">World </span>map</span><kbd>[M]</kbd></span><b>Side missions</b><span>Explore Rauma</span></button>
   </div>
   <div id="nf-listening" role="status" hidden><b>Shore watch · Field log</b><span id="nf-stationmsg"></span></div>
   <div id="nf-recap" hidden></div><div id="nf-ledger" hidden></div><div id="nf-assist" role="status" hidden></div>
   <button id="nf-complete" hidden data-act="complete" aria-keyshortcuts="Enter">Finish task <kbd>↵</kbd></button>
   <div id="nf-leg" hidden><div id="nf-track"><div id="nf-done"></div></div><span id="nf-distance"></span></div>
   <button id="nf-advice" hidden data-act="sensor" title="Cycle optics (V)"></button>
  </div>
  <div class="nf-tr">
   <div class="nf-icons nf-row"><button type="button" class="nf-icon nf-pause-key" data-act="pause" title="Pause (Esc)" aria-label="Pause flight" aria-keyshortcuts="Escape P">${icon('pause',18)}<span>Pause</span></button></div>
   <div class="nf-condition" role="group" aria-label="Local flying conditions"><span id="nf-weathericon"></span><div><div id="nf-clock"></div><div class="nf-faint" id="nf-wx"></div></div></div>
   <div class="nf-alt">
    <button data-act="descend" title="Descend 500 m (↓)" aria-label="Descend 500 metres">↓</button>
    <div id="nf-level"><span id="nf-altitude"></span><span id="nf-command" hidden></span></div>
    <button data-act="climb" title="Climb 500 m (↑)" aria-label="Climb 500 metres">↑</button>
   </div>
   <div id="nf-range"></div><div id="nf-met" aria-label="Outlook and visibility"></div>
   <div class="nf-station">
    <button id="nf-pulse" hidden data-act="pulse" title="Sonic charge (Z)"></button>
   </div>
   <div id="nf-saved" hidden>Session only</div>
  </div>
  <div class="nf-bl">
   <div class="nf-row">
    <button data-act="sensor" aria-keyshortcuts="V" title="Cycle optics (V)">${icon('eye',15)}<span id="nf-vision"></span><kbd>V</kbd></button>
    <button data-act="view" aria-keyshortcuts="C" aria-label="Switch to external view" title="External view (C)">${icon('north',15)}<kbd id="nf-view">C</kbd></button>
    <button id="nf-return" aria-keyshortcuts="C" hidden data-act="sight">${icon('target',16)} Gun sight <kbd>C</kbd></button>
    ${tool('center','target','Recenter (R)')}
   </div>
   <div class="nf-guns">${game.guns.map((w,i)=>`<button class="nf-gun" data-act="weapon${i}" title="${w.title} (${i+1}) · Tap again to reload (E)" aria-label="${w.name} ${w.title}"><b>${w.name}</b><span>${i+1}</span><small>${w.capacity} / ${w.capacity}</small><em class="nf-load-code"${i===2?' id="nf-payload"':''} hidden></em><i></i></button>`).join('')}</div>
  </div>
  <div id="nf-orbit-help"><b id="nf-compass"></b><span id="nf-guidance"></span></div>
  <div id="nf-radio" class="nf-radio" hidden><div id="nf-loader" hidden></div><div id="nf-speaker"></div><div id="nf-tx" role="status" aria-live="polite"></div></div>
  <div class="nf-br"><div id="nf-pan">${[...'wasd'].map(k=>'<kbd data-pan="'+k+'">'+k.toUpperCase()+'</kbd>').join('')}<span id="nf-panlabel">Pan</span><canvas id="nf-radar" width="320" height="320" aria-label="Local radar. The bright outline is your current view. Pan with WASD, move the mouse to an edge, right drag or use two fingers."></canvas><button type="button" id="nf-radarFire" aria-label="Hold to fire selected gun" aria-pressed="false"><span>FIRE</span></button></div><div class="nf-row nf-zoom">
   <button id="nf-zoomout" class="nf-icon" data-act="zoom-out" aria-label="Zoom out">−</button><span id="nf-ratio"></span><button id="nf-zoomin" class="nf-icon" data-act="zoom-in" aria-label="Zoom in">+</button>
  </div></div>`
 const ui=Object.fromEntries([...el.querySelectorAll('[id]')].map(e=>[e.id.slice(3),e]))
 const weapons=[...el.querySelectorAll('.nf-gun')].map(node=>({node,label:node.querySelector('small'),code:node.querySelector('em'),bar:node.querySelector('i')}))
 const controls={range:ui.range,sensor:ui.vision.parentNode}
 for(const button of el.querySelectorAll('button[data-act]'))controls[button.dataset.act]=button
 let cue,observer,caption,readUntil=0,priority=null,watch=false,trackOrigin
 function instruct(msg){
  // Pulse the relevant control three times. Stop as soon as the operator
  // acts. Keep changes to the DOM out of the steady-state frame loop.
  const key=msg?.hint
  const handled=key==='sensor'&&!game.air.advice()&&(msg?.key!=='trees'||game.air.thermal())||key==='climb'&&game.altitude.rate>3||
   key==='zoom-out'&&game.desiredZoom<=1.36||key?.startsWith('weapon')&&key==='weapon'+game.weapon&&msg.key!=='heat'
  const next=key&&!handled?controls[key]:null
  if(cue!==next){
   cue?.classList.remove('nf-coach');cue=next;cue?.classList.add('nf-coach')
  }
  observer=msg?.contact
 }
 const ctx=ui.sight.getContext('2d'),radar=ui.radar.getContext('2d')
 const camera=game.env.camera,point=new T.Vector3(),roof=new T.Vector3()
 // Use the physical pin positions from the map, projected by the active
 // lens. Keep the same button bound to each location while orbiting so
 // a moving pin cannot switch the mission under a finger.
 const tiers=['','Easy','Medium','Hard','Black'],pins=[],candidates=[]
 const info=document.createElement('section')
 info.hidden=true;info.className='nf-pin-info';info.id='nf-tasking'
 info.innerHTML='<small></small><strong></strong><span></span><button type="button">Accept tasking <kbd>N</kbd></button>'
 const accept=info.lastElementChild
 ui.callpins.append(info)
 const orbitMark=document.createElement('span')
 orbitMark.id='nf-orbit-mark';orbitMark.hidden=true
 orbitMark.setAttribute('aria-hidden','true')
 orbitMark.innerHTML='<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="20" cy="20" r="13"/><path d="M20 2v9m0 18v9M2 20h9m18 0h9"/><circle cx="20" cy="20" r="2" fill="currentColor"/></svg>'
 ui.callpins.append(orbitMark)
 let skyKey=''
 function showWeather(now){
  const next=game.outlook?.(),dark=game.air.dark
  const obscured=game.air.poor()||/fog|Low cloud|Heavy snow/i.test(now.weather)
  const low=dark||game.env.solar.value.z<-.018
  const ahead=next&&/fog|Low cloud|Heavy snow/i.test(next.name)
  const thermal=game.hangar.thermal,nv=game.hangar.nv
  const sight=obscured?(thermal?'Poor visibility · Use thermal':'Poor visibility · Thermal offline'):
   low?(nv?'Low light · Use NV':thermal?'Low light · Use thermal':'Low light · NV offline'):
   ahead&&thermal?'Visibility falling · Thermal advised':
   /Rain|Snow/.test(now.weather)?'Reduced visibility':'Good visibility'
  const key=now.time+'|'+now.weather+'|'+dark+'|'+next?.name+'|'+next?.time+'|'+sight
  if(skyKey!==key){
   skyKey=key
   const icon=weatherMark(now.weather,dark),night=next&&game.env.sunAhead?.(next.minutes)<-.04
   ui.weathericon.innerHTML=icon
   ui.met.innerHTML=(next?'<div>'+weatherMark(next.name,night)+'<span><small>Next · ~'+next.time+'</small><b>'+next.name+'</b></span></div>':'')+
    '<p'+(low||obscured?' class="limited"':'')+'>'+sight+'</p>'
  }
 }
 let trackingPins=false,preview=null,releaseAt=0
 function dismiss(){
  if(!preview)return
  preview.node.removeAttribute('data-preview')
  preview.node.setAttribute('aria-expanded','false')
  preview=null;info.hidden=true;releaseAt=0
 }
 function linger(){
  if(preview)releaseAt=game.t+.42
 }
 function place(pin){
  // Leave the button still while a pointer crosses to it. Panning or
  // orbiting the plane must not move the click target under the cursor.
  const w=info.offsetWidth,h=info.offsetHeight
  const x=Math.max(9,Math.min(W-w-9,pin.x-w*.5))
  const y=pin.y>h+32?pin.y-h-22:pin.y+29
  info.style.left=Math.round(x)+'px'
  info.style.top=Math.round(Math.max(8,Math.min(H-h-8,y)))+'px'
 }
 function show(pin){
  if(pin.node.hidden||!pin.visible||!game.practice||game.patrol.leg||game.paused)return
  releaseAt=0
  if(preview===pin)return
  dismiss();preview=pin
  const {site,order,pay,chapter,number,distance}=game.patrol.pin(pin.i)
  info.classList.toggle('nf-story',!!chapter)
  const rating=G.orders.difficulty(order,site.goals.length)
  info.style.setProperty('--level',G.orders.colors[rating])
  info.children[0].textContent=(chapter?'Story '+number+' / '+G.manifest.main.length:tiers[rating])+'   /   +'+pay+' CR'
  info.children[1].textContent=chapter?.title||site.location
  info.children[2].textContent=chapter?site.location:order.name+(site.post?' · '+site.post.info:'')
  const go=chapter?(distance<10?'Open briefing':'Fly to briefing'):'Accept tasking'
  accept.firstChild.nodeValue=go+' '
  const offer=game.patrol.proposal
  accept.lastElementChild.hidden=offer?.watch||offer?.index!==pin.i
  accept.dataset.act='accept-'+(chapter?'story':pin.i)
  accept.setAttribute('aria-label',go+' · '+site.location+' · '+(chapter?.title||order.name))
  pin.node.setAttribute('data-preview','')
  pin.node.setAttribute('aria-expanded','true')
  // Put the action next in the tab order without nesting two buttons.
  pin.node.after(info)
  info.hidden=false;place(pin)
 }
 info.addEventListener('pointerenter',()=>{releaseAt=0})
 info.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch'&&document.activeElement!==accept)linger()})
 info.addEventListener('focusin',()=>{releaseAt=0})
 info.addEventListener('focusout',linger)
 info.addEventListener('pointerdown',e=>e.stopPropagation())
 el.addEventListener('pointerdown',e=>{
  if(preview&&!ui.callpins.contains(e.target))dismiss()
 },true)
 function marker(i){
  if(pins[i])return pins[i]
  const site=game.patrol.pin(i).site,goal=site.goals[0],node=document.createElement('button')
  node.type='button';node.className='nf-callpin';node.hidden=true
  node.dataset.act='near-'+i
  node.setAttribute('aria-controls',info.id)
  node.setAttribute('aria-expanded','false')
  const pin={node,i,site,anchor:new T.Vector3(goal[1],goal[2],game.env.ground(goal[1],goal[2])+(site.post?.empty?1:goal[3])+1.5)}
  node.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')show(pin)})
  node.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch'&&preview===pin)linger()})
  node.addEventListener('click',()=>show(pin))
  node.addEventListener('focus',()=>{if(node.matches(':focus-visible'))show(pin)})
  node.addEventListener('blur',()=>{if(preview===pin)linger()})
  ui.callpins.append(node)
  return pins[i]=pin
 }
 function clearPins(){
  dismiss();trackingPins=false
  for(const pin of pins)if(pin){
   pin.node.hidden=true;pin.node.style.removeProperty('--reveal')
   pin.node.removeAttribute('data-preview')
   pin.node.style.pointerEvents=''
   pin.readyAt=pin.retry=pin.fade=pin.since=0;pin.opacity=null
   pin.visible=false
  }
 }
 function drawPins(practice,outside){
  const net=game.patrol,t=game.t
  const picked=outside&&practice&&net.leg?.picked
  orbitMark.hidden=true
  if(picked&&net.leg.elapsed<3.6){
   point.set(picked.x,picked.y,picked.z+1).project(camera)
   if(Math.abs(point.z)<1&&Math.abs(point.x)<1&&Math.abs(point.y)<1){
    const t=net.leg.elapsed
    orbitMark.style.transform='translate('+((1+point.x)*W*.5-20)+'px,'+((1-point.y)*H*.5-20)+'px) scale('+(1+.4*Math.exp(-t*10))+')'
    orbitMark.style.opacity=String(.92*(1-T.MathUtils.smoothstep(t,2.4,3.6)))
    orbitMark.hidden=false
   }
  }
  if(!practice||net.leg||outside&&game.airView.progress<.99){
   if(trackingPins)clearPins()
   candidates.length=0
   return
  }
  if(preview&&(releaseAt&&t>=releaseAt||!net.pins.includes(preview.i)))dismiss()
  trackingPins=true
  candidates.length=0
  for(const pin of pins)if(pin){pin.eligible=false;pin.visible=false;pin.projected=false}
  const proposal=net.proposal,next=net.story
  if(preview){
   const hideKey=preview.i!==proposal?.index
   if(accept.lastElementChild.hidden!==hideKey)accept.lastElementChild.hidden=hideKey
  }
  for(const i of net.pins){
   const pin=marker(i),existing=!pin.node.hidden
   const site=next?.index===i?next.site:game.posts.site(i),range=Math.hypot(site.x-game.base.x,site.y-game.base.y)
   if(pin.site!==site){
    pin.site=site;pin.node.hidden=true
    const [,u,v,z]=site.goals[0]
    pin.anchor.set(u,v,game.env.ground(u,v)+(site.post?.empty?1:z)+1.5)
    if(preview===pin)dismiss()
   }
   pin.blend=G.patrolRoute.proximity(range)
   if(pin.blend<.015)continue
   point.copy(pin.anchor).project(camera)
   if(point.z>1||point.z< -1)continue
   const x=(1+point.x)*W*.5,y=(1-point.y)*H*.5-24
   pin.x=x;pin.y=y;pin.projected=true
   // A wider clear margin to acquire than to hold. The older pin
   // survives small turns at the screen, panel and aircraft edges.
   const pad=existing?0:compact?7:13
   if(x<23+pad||x>W-23-pad||y<30+pad||y>H-39-pad)continue
   if(outside&&(Math.abs(y-H*.56)<H*.143+pad&&Math.abs(x-W*.5)<Math.min(W*.23,H*.38)+pad||x>W-208-pad&&y>H-112-pad))continue
   if(!outside&&((y<58+pad||y>H-106-pad)&&Math.abs(x-W*.5)<260+pad))continue
   if(panels.some(p=>{const b=p.box;return b?.width&&x>b.left-23-pad&&x<b.right+23+pad&&y>b.top-26-pad&&y<b.bottom+26+pad}))continue
   pin.eligible=true
   pin.active=proposal?.index===i
   if(!existing){
    if(!pin.readyAt)pin.readyAt=t+(pin.active?.14:.33)
    if(t<pin.readyAt||t<pin.retry)continue
   }
   pin.rank=pin.node.hasAttribute('data-preview')?-2e5:pin.active?-1e5:range-(existing?(t-pin.since<2.6?1100:168):0)
   candidates.push(pin)
  }
  candidates.sort((a,b)=>a.rank-b.rank)
  const limit=compact?2:outside?3:2
  let used=0
  for(const pin of candidates){
   if(used===limit)break
   let overlap=false
   const gap=pin.node.hidden?69:49
   for(let j=0;j<used;j++)if(Math.abs(candidates[j].x-pin.x)<gap&&Math.abs(candidates[j].y-pin.y)<gap+5){overlap=true;break}
   if(overlap)continue
   candidates[used++]=pin;pin.visible=true
  }
  for(const pin of pins)if(pin){
   const b=pin.node
   if(!pin.eligible)pin.readyAt=0
   if(pin.visible){
    if(b.hidden){
     const call=net.pin(pin.i),story=!!call.chapter
     const rating=G.orders.difficulty(call.order,call.site.goals.length)
     b.style.setProperty('--level',G.orders.colors[rating])
     b.classList.toggle('nf-story',story)
     b.dataset.act='near-'+(story?'story':pin.i)
     b.innerHTML='<b>'+G.orders.marker(story?'story':call.order.mode,rating)+'</b>'
     b.setAttribute('aria-label',story?'Story '+call.number+' · '+call.chapter.title:call.site.location+' · '+call.order.name+' · '+tiers[rating])
     pin.since=t;b.hidden=false
    }
    pin.fade=0
    if(b.style.pointerEvents)b.style.pointerEvents=''
    const calling=net.paging&&net.offer?.index===pin.i
    if(b.hasAttribute('data-calling')!==calling)b.toggleAttribute('data-calling',calling)
    if(b.getAttribute('aria-pressed')!==String(pin.active))b.setAttribute('aria-pressed',String(pin.active))
   }else{
    if(b.hidden)continue
    if(!pin.fade){pin.fade=t;b.style.pointerEvents='none'
     if(pin===preview&&(!releaseAt||releaseAt>t+.7))releaseAt=t+.7
    }
    if(!pin.projected||t-pin.fade>.26){
     b.hidden=true;pin.readyAt=0;pin.retry=t+.48;continue
    }
   }
   const alpha=Math.min(1,(t-pin.since)/.25,pin.fade?1-(t-pin.fade)/.26:1)
   const visible=alpha*pin.blend
   const opacity=visible>=1?'1':Math.max(0,visible).toFixed(2)
   if(pin.opacity!==opacity){b.style.setProperty('--reveal',opacity);pin.opacity=opacity}
   b.style.transform='translate3d('+(pin.x-19).toFixed(1)+'px,'+(pin.y-19).toFixed(1)+'px,0)'
  }
 }
 const panels=[...el.querySelectorAll('.nf-bl,.nf-br,.nf-tl,.nf-tr')].map(e=>({e,until:-1}))
 // Cache the captions and warnings separately from the four control
 // panels. Radio text can obscure a distant post on the low orbit.
 const overlays=[...panels,{e:ui.radio},{e:ui.distress}]
 const controlsBelow=panels.filter(p=>p.e.matches('.nf-bl,.nf-br'))
 // Buttons capture presses but the radar, key labels and gaps are
 // transparent. Use the same cached rectangles for pointer hover.
 game.overFlightControls=(x,y)=>controlsBelow.some(p=>{
  const b=p.box
  return b?.width&&x>=b.left-2&&x<=b.right+2&&y>=b.top-2&&y<=b.bottom+2
 })
 const measureControls=()=>{for(const panel of overlays)panel.box=panel.e.getBoundingClientRect()}
 const resize=new ResizeObserver(measureControls)
 // Moving a bottom-anchored panel need not change its dimensions.
 window.addEventListener('resize',measureControls)
 for(const {e} of overlays)resize.observe(e)
 let sightBlank=false,W=0,H=0,dpr=0,compact=false,lastMap=-1,radarThermal=false,revision=-1,background=null
 const bins=new Set(),guide=game.lead=G.leadComputer(game)
 const lessonKey='nightfall.gunnerHint.1'
 let taught=0,teachStart=null
 try{taught=Math.max(0,parseInt(localStorage.getItem(lessonKey),10)||0)}catch{}
 function gunnerTip(){
  if(teachStart===null)return
  const b=ui.gunnertip
  if(!game.practice||!game.airView.open||game.patrol.leg||game.flightTime>teachStart+8&&teachStart>=0){
   b.hidden=true;teachStart=null;return
  }
  if(game.paused||game.fade>.03)return
  if(teachStart<0){
   // Count a visible prompt once, not every camera change, map close
   // or return from a tasking. A private window can use memory alone.
   teachStart=game.flightTime
   taught++
   try{localStorage.setItem(lessonKey,String(taught))}catch{}
   b.hidden=false
  }
  const elapsed=game.flightTime-teachStart
  if(elapsed<.5||elapsed>7.15||Number(b.style.opacity)<1){
   const alpha=Math.max(0,Math.min(1,elapsed/.38,(8-elapsed)/.8))
   b.style.opacity=alpha.toFixed(2)
   b.style.pointerEvents=alpha>.2?'auto':'none'
  }
 }
 function reset(introduce=false){
  ui.gunnertip.hidden=true
  teachStart=introduce&&taught<3?-1:null
  clearPins();guide.clear()
  for(const a of panels)a.until=-1
  lastMap=-1;revision=-1;background=null;wasNarrow=false;teachUntil=0;caption=null;readUntil=0;instruct(null)
  text(ui.location,game.site.location)
  const d=game.site.story
  const search=game.swarm.hunt&&game.site.order.op
  if(game.swarm.hunt)ui.complete.innerHTML=(game.swarm.hunt.next?'Next sector':'Finish task')+' <kbd>↵</kbd>'
  text(ui.unit,d?chapterName(d)+'   /   '+d.title:game.swarm.hunt?(search?(search.step+1)+' / '+search.stops.length+'   ·   ':'')+game.swarm.hunt.name+(search?'':'   /   '+G.mission(game.site).name):game.practice?'Open World':'BRAVO 2   /   '+G.mission(game.site).name)
  ui.civilians.hidden=game.practice
  ui.radio.hidden=true
  ui.saved.hidden=!game.world.records.volatile
 }
 let reminderTimer
 function frame(){
  const {stats:s,weapon,barrels,swarm,practice}=game,site=game.site
  const conditions=game.conditions||site
  const secs=Math.floor(conditions.seconds)%86400
  text(ui.clock,conditions.day?conditions.time+' LT':num(Math.floor(secs/3600))+':'+num(Math.floor(secs/60)%60)+':'+num(secs%60)+' LT')
  text(ui.wx,(conditions.day?conditions.season:conditions.date.slice(8)+'.'+conditions.date.slice(5,7))+'  /  '+conditions.weather)
  const range=game.aim.range||4039
  text(ui.range,Math.round(range)+' M   TOF '+game.handling.delay(weapon,range).toFixed(2)+' S')
  const a=game.altitude,r=game.route,scenic=!!r?.scenic
  const exterior=game.airView.active
  if(el.classList.contains('nf-flyover')!==exterior){
   el.classList.toggle('nf-flyover',exterior)
   if(exterior){
    // Contact avoidance belongs to the gun sight. Do not leave a dim panel
    // behind when the contact pass stops during the view change.
    for(const panel of panels){panel.until=-1;panel.e.classList.remove('nf-clear')}
    const touch=matchMedia('(pointer:coarse)').matches
    const fly=practice&&!game.patrol.leg?.mission
    text(ui.guidance,fly?(touch?'Tap to fly · Drag to orbit':'Click to fly · Drag to orbit · Scroll to zoom'):
     touch?'Drag to orbit · Pinch to zoom':'Drag to orbit · Scroll to zoom')
   }
   else ui.location.parentElement.style.removeProperty('opacity')
  }
  const offer=scenic&&r.scenic.time>=r.scenic.span&&r.scenic.total-r.scenic.time>.8
  ui.return.hidden=!game.airView.open
  gunnerTip()
  showWeather(conditions)
  if(exterior&&game.airView.lens){
   const degrees=((Math.round(90-game.airView.lens.heading*360/tau)%360)+360)%360
   const dir=['N','NE','E','SE','S','SW','W','NW'][Math.round(degrees/45)%8]
   text(ui.compass,'HDG '+String(degrees).padStart(3,'0')+'°  '+dir)
  }
  const op=swarm.support.current
  const task=s.assignment,order=swarm.support.objective
  const alarm=practice||r||swarm.ending?null:game.recorder?.risk
  ui.distress.hidden=!alarm
  if(alarm){
   ui.distress.classList.toggle('critical',alarm.level===2)
   const {post,channel}=alarm
   const team=!['door','giant'].includes(channel)&&site.story?.kind!=='road'
   text(ui.priority,post.name.toUpperCase()+(alarm.level===2&&!team?' AT RISK':'')+' · '+(team?'TEAM AT RISK':post.left+(site.story?.kind==='road'?' ABOARD':' INSIDE')))
   text(ui.protect,alarm.order)
  }
  const field=game.campaign.run?.scene||swarm.hunt,special=field?.label()
  ui.complete.hidden=!swarm.hunt?.met||swarm.ending||!!game.site.order?.lesson
  ui.assist.hidden=!special&&!op&&(!task||practice||r)
  if(op||!ui.assist.hidden){
   const info=op?swarm.support.label():special&&(!task||task.state==='complete')?special:task.state==='complete'?G.orders.holdLine(game):
    task.state==='failed'?'OBJECTIVE FAILED':order.name+' · '+(swarm.shelters[order.goal]?.name||order.where)+' / Wave '+order.wave
   const phase=site.order.legs&&task&&task.state!=='complete'&&task.state!=='handoff'
   const need=task?.state==='inbound'&&order.move?' · Keep '+(task.needed+1)+' inside':''
   text(ui.assist,(phase?'0'+(task.step+1)+' / 02   ·   ':'')+info+need)
   ui.assist.classList.toggle('alert',!!op?.threat||task?.state==='failed'||!!field?.failed)
  }
  ui.ledger.hidden=!!(practice||r||!(s.inTransfer||s.rescued||s.reinforced))
  if(!ui.ledger.hidden)text(ui.ledger,[
   s.inTransfer&&s.inTransfer+' en route',s.rescued&&s.rescued+' rescued',s.reinforced&&'+'+s.reinforced+' relief'
  ].filter(Boolean).join(' · '))
  const climbing=Math.abs(a.target-a.now)>.5
  text(ui.altitude,'ALT '+Math.round(a.now)+' M')
  ui.command.hidden=!climbing
  if(climbing)text(ui.command,'SET '+a.target+' M')
  const h=game.hangar
  controls.descend.disabled=a.target<=a.min
  controls.climb.disabled=a.target>=a.max
  ui.pulse.hidden=!h.armed||!!r||practice||!!swarm.hunt
  if(!ui.pulse.hidden){
   const remaining=h.recharge,target=remaining?null:h.target()
   ui.pulse.disabled=!!remaining
   const when=Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0')
   const location=swarm.shelters.length>1&&target?.name?target.name+' · ':''
   const charge=h.charge
   ui.pulse.title=charge.name+' sonic charge · '+charge.radius+' m · '+charge.seconds+' s recharge (Z)'
   text(ui.pulse,remaining?'SONIC  /  '+when:'SONIC '+location+charge.radius+' m  [Z]')
  }
  ui.worldmap.hidden=!practice
  const proposed=practice&&game.patrol.proposal
  ui.respond.classList.toggle('nf-story',!!proposed?.chapter)
  ui.respond.classList.toggle('nf-watch',!!proposed?.watch)
  const reportText=practice&&!game.patrol.leg&&game.watch?.signal
  ui.listening.hidden=!reportText||!!(game.watch?.tuning&&proposed?.watch)
  if(!ui.listening.hidden)text(ui.stationmsg,reportText)
  ui.respond.classList.toggle('nf-sos',!!(practice&&!proposed?.chapter&&!proposed?.watch&&game.patrol.paging))
  ui.respond.hidden=!practice||(!proposed&&!game.patrol.leg)
  // Tie the invitation to opening the first briefing, never to elapsed flight time.
  const firstStory=proposed?.chapter?.id==='M01'&&!game.patrol.leg&&!game.campaign.book.data.intro
  ui.respond.classList.toggle('nf-first-order',firstStory)
  const mainCard=proposed?.chapter&&!proposed.chapter.side&&!game.patrol.leg
  if(!mainCard)ui.respond.classList.remove('nf-remind')
  if(game.remindStory&&practice&&!game.isTitle&&!game.paused&&!game.fade){
   game.remindStory=false
   if(mainCard){
    clearTimeout(reminderTimer)
    ui.respond.classList.add('nf-remind')
    reminderTimer=setTimeout(()=>ui.respond.classList.remove('nf-remind'),3000)
   }
  }

  const advice=swarm.hunt?.searching?'':game.air.advice()||(h.thermal&&!game.air.thermal()&&game.env.woods?.hint(game.t)?'Tree cover  ·  Try thermal':'')
  ui.advice.hidden=!advice
  if(advice)text(ui.advice,advice+'  [V]')
  const report=r?.debrief,span=r?.scenic?.span||0
  ui.recap.hidden=!scenic||!report
  ui.leg.hidden=!r
  if(r){
   const name=G.mission(r.target).name
   const closeout=scenic&&report&&span>0&&r.scenic.time<span*.53
   text(ui.unit,scenic?(closeout?'Sector secure   /   '+r.saved+' safe':'En route   /   Sector '+num(game.tour.secured+1)):name+'   /   Transit')
   text(ui.location,closeout?report.sector:r.target.location)
   if(scenic&&report){
    const detail=report.rescued?report.rescued+' evacuated':report.help?'+'+report.help+' relief':report.best>3?'Best strike   '+report.best:''
    text(ui.recap,closeout?[h.receipt?'+'+h.receipt.pay+' CR':'',report.kills+' neutralized',detail,report.lost?report.lost+' lost':'No losses'].filter(Boolean).join('   ·   '):
     [r.target.goals.length+(r.target.goals.length===1?' shelter':' shelters'),game.tour.saved+' safe so far'].join('   ·   '))
    // Fade the type at the handoff so the location does not jump.
    ui.location.parentElement.style.opacity=String(Math.min(1,span?Math.abs(r.scenic.time-span*.53)*3.2:1))
   }else if(ui.location.parentElement.style.opacity)ui.location.parentElement.style.removeProperty('opacity')
   text(ui.civilians,num(game.tour.saved)+' safe')
   const n=r.target.goals.length
   text(ui.phase,scenic?(closeout?(report.order?report.order+' complete':'Perimeter held'):offer&&r.scenic.span&&r.scenic.time<r.scenic.span+4?'Targets of opportunity  /  Optional':name+'   /   '+r.target.order.name):r.remaining<230?'Inbound   /   '+num(s.people)+' civilians':'Intercepted   /   '+num(r.kills))
   ui.civilians.classList.remove('alert')
   const left=Math.ceil(scenic?r.scenic.total-r.scenic.time+3.6:r.eta)
   text(ui.distance,(r.remaining>=1000?(r.remaining/1000).toFixed(1)+' km':Math.ceil(r.remaining)+' m')+'   ·   ETA '+Math.floor(left/60)+':'+num(left%60))
   ui.done.style.transform='scaleX('+r.ratio.toFixed(4)+')'
  }else if(practice){
   text(ui.location,game.patrol.near||site.location)
   text(ui.phase,(s.kills+(s.raiders||0))+' neutralized  ·  +'+h.net+' CR'+(compact?'':'  ·  Shots '+s.shots))
   const {leg}=game.patrol,call=proposed
   const target=leg?.mission
   if(leg){
    if(ui.respond.getAttribute('aria-label')!=='Cancel route'){
     ui.respond.setAttribute('aria-label','Cancel route');ui.respond.title='Cancel route (N)'
    }
    const chain=target?.order.op
    text(ui.dispatch,(target?.chapter?(target.chapter.leadNo?'The Passenger ':target.chapter.side?'Crew call ':'Story ')+target.number+'  ·  ':'')+(chain?(chain.step+1)+' / '+chain.stops.length+'  ·  ':'')+G.patrolRoute.range(leg.remaining)+' · '+Math.ceil(leg.path.duration-leg.elapsed)+' s')
    text(ui.placecall,target?.site.location||'Flying to orbit')
    text(ui.answer,leg.autoStart?(game.campaign.book.choose?'Assign generator':'Auto start')+'  ·  Cancel [N]':'Cancel [N]  ·  '+(target?'+'+target.pay+' CR':'Time ×'+game.patrol.clockScale.toFixed(1)))
   }else if(call?.watch){
    const w=game.watch,local=call.distance<=G.watch.range,key=call.id+(local?'-local':'')
    if(ui.respond.dataset.idx!==key||ui.respond.getAttribute('aria-label')==='Cancel route'){
     const verb=local?'Open map':'Fly to listening station'
     ui.respond.dataset.idx=key;ui.respond.title=verb+' (N) · '+call.hint
     ui.respond.setAttribute('aria-label',verb+' · '+call.site.location+' · '+call.hint)
    }
    text(ui.dispatch,'Shore watch · '+w.heard.size+' / '+w.posts.length)
    text(ui.placecall,call.site.location.split(' · ')[0])
    text(ui.answer,local?'Listening · '+(w.tuning||G.watch.hold)+' s   /   Map [N]':(compact?'Radio check [N]':'Optional radio check [N]')+' · '+G.patrolRoute.range(call.distance))
   }else if(call?.chapter){
    const local=call.distance<10,key=call.chapter.id+(firstStory?'-start':'')+(local?'-local':'')
    if(ui.respond.dataset.idx!==key||ui.respond.getAttribute('aria-label')==='Cancel route'){
     const verb=firstStory?'Start story':local?'Open story briefing':'Fly to story briefing'
     ui.respond.dataset.idx=key;ui.respond.title=call.site.location+' · '+verb+' (N)'
     ui.respond.setAttribute('aria-label',verb+' · '+call.chapter.title+' · '+call.site.location)
    }
    text(ui.dispatch,'Story '+call.number+'  ·  '+call.site.location.split(' · ')[0])
    text(ui.placecall,call.chapter.title)
    text(ui.answer,local?'Open briefing [N]':G.patrolRoute.range(call.distance)+(compact?'  ·  Briefing [N]':'  ·  Fly to briefing [N]'))
   }else if(call){
    if(ui.respond.dataset.idx!==String(call.index)||ui.respond.getAttribute('aria-label')==='Cancel route'){
     ui.respond.title='Accept tasking (N)';ui.respond.dataset.idx=call.index;ui.respond.setAttribute('aria-label','Accept tasking · '+call.site.location+' · '+call.order.name)
    }
    text(ui.dispatch,(game.patrol.paging?'Calling · ':'')+tiers[G.orders.difficulty(call.order,call.site.goals.length)]+' · '+G.patrolRoute.range(call.distance)+' · +'+call.pay+' CR')
    text(ui.placecall,call.site.location)
    text(ui.answer,call.order.name+(compact?'':'  ·  [N]'))
   }
  }else if(swarm.hunt){
   text(ui.civilians,field.main())
   text(ui.phase,field.phase())
   ui.civilians.classList.remove('alert')
  }else{
   text(ui.civilians,(field?.convoy?'Convoy  ':site.story?.kind==='ship'?'Crew  ':'In shelter  ')+num(s.people)+' / '+num(s.start)+(site.story?.minAlive?' · MIN '+site.story.minAlive:''))
   text(ui.phase,s.stages?swarm.phase()+'  '+num(s.wave)+' / '+num(s.stages.length):'Approach lost')
   ui.civilians.classList.toggle('alert',s.people<.25*s.start||game.hitFlash>.2)

  }
  // A fast bearing can be under one second. Allow time to read it,
  // independent of actual audio duration, channel priority and ducking.
  // Any new transmission takes over immediately.
  const live=swarm.radio.current
  if(live&&live!==caption){
   caption=live
   const words=live.id>=G.callbook.start?live.text.length:0
   const time=words?Math.min(4.5,Math.max(live.hint?2.75:2,.36+words/18)):0
   readUntil=game.t+time
  }else if(!live&&(game.t>=readUntil||caption?.stopped||caption?.contact?.gone))caption=null
  const msg=caption
  instruct(msg)
  ui.radio.hidden=!msg
  if(msg){
   const intercom=swarm.radio.loader
   ui.loader.hidden=!intercom
   if(intercom)text(ui.loader,'Loader  /  '+intercom.text)
   // Leave the spoken transcript intact. Update the small source line
   // when the moving target crosses into a different clock sector.
   const hour=msg.bearing==null&&msg.key!=='compass'?null:G.crewGuide.liveBearing(game,msg.contact)
   const update=hour===null||hour===msg.bearing?'':hour<0?'  ·  CENTRE':"  ·  NOW "+(hour||12)+" O’CLOCK"
   text(ui.speaker,msg.station+'  /  '+msg.who+update)
   ui.speaker.style.color=msg.urgent?'#ff9576':''
   text(ui.tx,msg.text);ui.radio.style.opacity=Math.min(1,Math.max(msg.left,readUntil-game.t)*8)
  }
  text(ui.vision,['EO','WHT','BLK','NV'][game.chase?0:game.sensor])
  text(ui.ratio,game.zoom.toFixed(1)+'×')
  const near=game.desiredZoom>=G.lens.max,wide=game.desiredZoom<=G.lens.min
  if(ui.zoomin.disabled!==near)ui.zoomin.disabled=near
  if(ui.zoomout.disabled!==wide)ui.zoomout.disabled=wide
  for(const [i,b] of barrels.entries()){
   const n=weapons[i],g=game.guns[i]
   const loading=b.reload>0
   const f=b.lock?1-b.heat:loading?1-b.reload/(b.cycle?g.interval:g.reload):b.ammo/g.capacity
   n.bar.style.transform='scaleX('+f.toFixed(3)+')'
   if(n.node.getAttribute('aria-pressed')!==String(weapon===i))n.node.setAttribute('aria-pressed',String(weapon===i))
   n.node.classList.toggle('lock',b.lock)
   n.node.classList.toggle('loading',loading)
   const status=b.lock?'HOT '+Math.max(.1,(b.heat-.12)/.28).toFixed(1):loading?'LOAD '+Math.max(.1,b.reload).toFixed(1):b.ammo+' / '+g.capacity
   const selectable=h.canCycle(i),round=g.designation||'Standard'
   const code=round==='Standard'?(selectable?'STD':''):round
   const name=round==='CON'?'Concussion':round==='THM'?'Thermal':round
   const action=selectable?'Select again to cycle rounds. Hold or press E to reload.':'Tap again to reload (E)'
   if(n.code.dataset.round!==code||n.code.hasAttribute('data-cycle')!==selectable){
    n.code.dataset.round=code
    n.code.toggleAttribute('data-cycle',selectable)
    n.code.hidden=!code
    text(n.code,code)
    n.node.title=g.title+' ('+(i+1)+') · '+name+' · '+action
   }
   text(n.label,code?(b.lock?status:loading?Math.max(.1,b.reload).toFixed(1)+' s':b.ammo+'/'+g.capacity):status)
   const desc=g.name+' '+g.title+' · '+status+' · '+name+' · '+action
   if(n.node.getAttribute('aria-label')!==desc)n.node.setAttribute('aria-label',desc)
  }
  if(W!==innerWidth||H!==innerHeight||dpr!==Math.min(2,devicePixelRatio)){
   W=innerWidth;H=innerHeight;dpr=Math.min(2,devicePixelRatio)
   ui.sight.width=W*dpr;ui.sight.height=H*dpr
   compact=W<740||H<490;ctx.setTransform(dpr,0,0,dpr,0,0)
  }
  const trafficOnly=exterior&&swarm.encounters?.active&&swarm.encounters.current
  if(!sightBlank)ctx.clearRect(0,0,W,H)
  sightBlank=exterior&&!trafficOnly
  drawPins(practice,exterior)
  if(exterior){
   if(trafficOnly)traffic(trafficOnly,true)
   guide.clear();return
  }
  ctx.lineWidth=1;ctx.lineJoin='round';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='600 '+(compact?10:11)+'px Menlo, monospace'
  if(!game.chase)arcStops()
  if(!compact){heading();rangeTape()}
  plateCount=0
  watch=game.hangar.has('watch')
  trackOrigin=game.handling.orbit()
  priority=watch?G.chart.priority(game,xy,W,H,trackOrigin):null
  bins.clear()
  if(!practice&&field)G.chart.sight(game,field,ctx,xy,edge,label,W,H,compact)
  const tracking=G.canTrack(game)
  for(const m of swarm.mobs){
   if(tracking)contact(m)
   if(m.type!==5||!G.visibleContact(m)||!G.bombPulse(m))continue
   const [x,y]=xy(m.p)
   if(x<0||y<0||x>W||y>H)continue
   ctx.save();ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2)
   ctx.strokeStyle='#300910';ctx.lineWidth=2;ctx.stroke()
   ctx.fillStyle='#ff3930';ctx.fill();ctx.restore()
  }
  if(swarm.encounters?.active)traffic(swarm.encounters.current,false)
  if(!practice){
   if(!r||r.remaining<480)shelters(swarm.shelters)
   if(op)friendlies(op)
  }
  for(const panel of panels)panel.e.classList.toggle('nf-clear',panel.until>game.t)
  map()
  drawLead()
  scope()
  banners()
 }
 // Match the exact two stop planes used by the guns. Draw just the
 // intersecting segments, with a matching keyline on bright terrain.
 const stops=new Float64Array(6)
 function arcStops(){
  if(!game.handling.swivelBounds(camera,W,H,stops))return
  ctx.save();ctx.beginPath()
  for(let k=0;k<6;k+=3){
   const a=stops[k],b=stops[k+1],c=stops[k+2]
   if(Math.abs(b)>Math.abs(a)){
    if(Math.max(c,c+a*W,c+b*H,c+a*W+b*H)>=0&&Math.min(c,c+a*W,c+b*H,c+a*W+b*H)<=0){
     ctx.moveTo(0,-c/b);ctx.lineTo(W,-(c+a*W)/b)
    }
   }else if(a!==0){
    ctx.moveTo(-c/a,0);ctx.lineTo(-(c+b*H)/a,H)
   }
  }
  ctx.setLineDash(compact?[6,5]:[9,7])
  ctx.strokeStyle='rgba(6,13,16,.85)';ctx.lineWidth=3.1;ctx.stroke()
  ctx.strokeStyle=game.aim.limited?'#ffab62':'#ffe6af';ctx.lineWidth=1.5;ctx.stroke()
  ctx.restore()
 }
 function drawLead(){
  const q=guide.update(W,H)
  if(!q)return
  const [x,y]=xy(q.contact.p),[a,b]=xy(q.point)
  if(a<8||b<8||a>W-8||b>H-8)return
  const len=Math.hypot(a-x,b-y),sz=compact?5.8:7.3
  const tint='#78f5ed'
  ctx.save()
  if(len>17){
   const u=(a-x)/len,v=(b-y)/len
   ctx.beginPath();line(x+6*u,y+6*v,a-9*u,b-9*v)
   ctx.setLineDash([3,4]);ink(tint,1.2);ctx.setLineDash([])
   ctx.beginPath();ctx.arc(x,y,4.2,0,tau);ink(tint,1.4)
  }
  // Reserve diamonds for friendly IFF. A broken circle with four
  // index ticks stays distinct from a blue marker even without colour.
  ctx.beginPath()
  for(let i=0;i<4;i++){
   const t=i*tau/4,u=Math.cos(t),v=Math.sin(t)
   line(a+u*(sz-2),b+v*(sz-2),a+u*(sz+2.4),b+v*(sz+2.4))
   ctx.moveTo(a+sz*Math.cos(t+.26),b+sz*Math.sin(t+.26))
   ctx.arc(a,b,sz,t+.26,t+tau/4-.26)
  }
  ink(tint,1.65)
  if(len>36&&!compact&&a>33&&a<W-33&&b>29&&Math.hypot(a-game.aim.x,b-game.aim.y)>23)label('LEAD',a,b-16,tint)
  ctx.restore()
 }
 function xy(p){
  point.copy(p).project(camera)
  return [W*(point.x*.5+.5),H*(.5-point.y*.5)]
 }
 function line(x,y,a,b){ctx.moveTo(x,y);ctx.lineTo(a,b)}
 function ink(color=white,width=1){
  ctx.strokeStyle='#091213a8';ctx.lineWidth=width+1.9;ctx.stroke()
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
 }
 function label(msg,x,y,color=white){
  ctx.strokeStyle='#061315bb';ctx.lineWidth=2.7;ctx.strokeText(msg,x,y)
  ctx.fillStyle=color;ctx.fillText(msg,x,y)
 }
 function heading(){
  const X=W/2,Y=Math.max(26,.038*H),span=Math.min(W*.135,181)
  const axis=game.angle-game.slew
  const angle=(Math.atan2(-Math.cos(axis),-Math.sin(axis))*360/tau+360)%360
  ctx.save();ctx.translate(X,Y)
  ctx.strokeStyle=white;ctx.fillStyle=white
  for(let i=Math.ceil((angle-40)/5);i*5<angle+40;i++){
   const k=i*5,d=(k-angle)*span/40
   ctx.globalAlpha=Math.min(.91,(1-Math.abs(d)/span)*3)
   ctx.beginPath();line(d,0,d,i%3?-5:-9);ctx.stroke()
   if(i%3===0&&Math.abs(d)>32)ctx.fillText(k%45?String((k+360)%360):['N','NE','E','SE','S','SW','W','NW'][((k+360)%360)/45],d,12)
  }
  ctx.globalAlpha=1;ctx.beginPath();line(-4,-6,0,0);line(0,0,4,-6);ink()
  label(String(Math.round(angle)%360).padStart(3,'0')+'°',0,13)
  const training=Math.round(game.slew*360/tau)
  ctx.font='500 10px Menlo, monospace'
  label(game.aim.limited?'ARC LIMIT':('PORT  '+(training>0?'FWD ':training<0?'AFT ':'')+Math.abs(training)+'°'),0,29,game.aim.limited?amber:white)
  ctx.restore()
 }
 function edge(x,y,color){
  const u=x-W*.5,v=y-H*.5
  const factor=Math.min((.5*W-20)/Math.abs(u),(.5*H-(v>0?105:82))/Math.abs(v))
  ctx.save();ctx.translate(W/2+u*factor,H/2+v*factor);ctx.rotate(Math.atan2(v,u))
  ctx.beginPath();line(-3,-5,3,0);line(3,0,-3,5);ink(color,1.3);ctx.restore()
 }
 function contact(m){
  if(!G.visibleContact(m))return
  const strength=observer===m?1:G.trackStrength(trackOrigin,m.p,watch,game)
  if(strength<=0)return
  const [x,y]=xy(m.p)
  if(x<0||y<0||x>W||y>H)return
  for(const a of panels){
   const b=a.box
   if(b&&x>b.left-6&&x<b.right+6&&y>b.top-6&&y<b.bottom+6)a.until=game.t+.35
  }
  // Keep separate marks down to the width of one chevron.
  const key=(x/(watch?8:21)|0)*65536+(y/(watch?7:19)|0)
  const big=m.type===8,selected=observer===m||priority===m
  if(!big&&!selected&&bins.has(key))return
  bins.add(key)
  const near=game.aim.x-x,dy=game.aim.y-y
  const focus=near*near+dy*dy<1600
  ctx.save();ctx.translate(Math.round(x)+.5,Math.round(y)+.5)
  ctx.globalAlpha=strength*(focus||selected||big?.97:.76)
  // Brief side brackets identify the precise contact being called.
  if(observer===m&&!big){
   const gap=7+Math.min(7,game.zoom)+2*Math.cos(game.t*5)
   ctx.beginPath()
   for(const side of [-1,1]){
    line(gap*side,-4,gap*side,4)
    line(gap*side,-4,(gap-2)*side,-4);line(gap*side,4,(gap-2)*side,4)
   }
   ink('#ffdf97',1.45)
  }
  // Keep allied transponders and objective text legible in a dense column.
  // A second amber stroke carries priority without a nameplate or IFF box.
  if(big){
   const col='#ffb595',gap=11+Math.min(11,game.zoom*3)
   ctx.beginPath()
   for(let j=0;j<4;j++){
    line(gap-5,gap,gap,gap);line(gap,gap,gap,gap-5)
    ctx.rotate(tau*.25)
   }
   ink(col,1.5)
   ctx.beginPath()
   for(let i=0;i<3;i++){
    const dx=-gap+(2*gap+2)*i/3
    const f=Math.min(1,3*m.hp/m.max-i)
    if(f>0)line(dx,-gap-5,dx+f*(2*gap-4)/3,-gap-5)
   }
   ink(col,2.1)
   if(watch||focus||selected)label('BIG BOY',0,-gap-16,col)
  }else if(watch||selected){
   ctx.beginPath()
   line(-3.5,6,0,3);line(0,3,3.5,6)
   if(priority===m){line(-3.5,10,0,7);line(0,7,3.5,10)}
   ink('#ffcc77',selected?1.86:1.46)
  }else{
   // Keep a contact dot legible on snow before the processor is fitted.
   ctx.beginPath();line(-.72,4.5,.72,4.5);ink('#ffd597',2.1)
  }
  ctx.restore()
 }
 // Blue diamonds belong to people transmitting a friendly ID. A down
 // triangle marks a confirmed hostile, distinct from an infected chevron.
 // The crew calls a group once. Don't label each person in it.
 const aidBlue='#87e4ff',raidRed='#ff977d'
 function traffic(op,exterior){
  if(op.end||exterior&&!op.threat)return
  ctx.save();ctx.lineJoin='round';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='600 '+(compact?10:11)+'px Menlo, monospace'
  for(const group of [op.crew,op.gang]){
   let tagged=false,lx=-90,ly=-90
   for(const u of group.list){
    if(!u.hp||u.safe||u.inside||exterior&&(tagged||u.red))continue
    const distance=Math.hypot(u.p.x-game.focus.x,u.p.y-game.focus.y)
    if(distance>555)continue
    const [x,y]=xy(u.p)
    if(point.z>1||point.z< -1||x<6||y<8||x>W-6||y>H-6)continue
    if(u.red&&!u.seen)continue
    const tone=u.red?raidRed:aidBlue
    const pixels=H/(2*Math.tan(camera.fov*Math.PI/360)*Math.max(1,camera.position.distanceTo(u.p)))
    const size=u.vehicle?6:4.6
    const cy=y-Math.max(8,Math.min(H*.16,(u.vehicle?4.06:2.43)*pixels))-size
    if(cy<8||Math.hypot(x-lx,cy-ly)<size*2.7)continue
    lx=x;ly=cy
    ctx.globalAlpha=Math.min(1,op.age/.95,(555-distance)/190)*(exterior?.78:.97)
    ctx.beginPath()
    if(u.red){
     ctx.moveTo(x-size,cy-size*.72);ctx.lineTo(x+size,cy-size*.72);ctx.lineTo(x,cy+size)
    }else{
     ctx.moveTo(x,cy-size);ctx.lineTo(x+size,cy);ctx.lineTo(x,cy+size);ctx.lineTo(x-size,cy)
    }
    ctx.closePath()
    if(u.hurt>0){ctx.fillStyle=tone;ctx.fill()}
    ink(tone,u.vehicle?1.82:1.55)
    const carrier=u===op.thief&&(op.stolen||op.take>0)
    if((!tagged||carrier)&&cy>26&&(!exterior||!u.red)&&
     (exterior||Math.abs(x-game.aim.x)>58||Math.abs(cy-13-game.aim.y)>46)){
     const title=exterior?group.label+' UNDER ATTACK':carrier?op.stolen?'CARRIER':'LOOTING':group.label
     const w=ctx.measureText(title).width,px=Math.max(w*.5+7,Math.min(W-w*.5-7,x))
     ctx.fillStyle='#061621c7';ctx.fillRect(px-w*.5-4,cy-23,w+8,15)
     label(title,px,cy-15,tone)
     if(carrier&&!op.stolen){ctx.fillStyle=tone;ctx.fillRect(px-w*.5-4,cy-9,(w+8)*Math.min(1,op.take/5.5),2)}
    }
    tagged=true
   }
  }
  ctx.restore()
 }
 function friendlies(op){
  // Friendly IFF stays available in every band. Keep labels off the gun line.
  const tone=op.threat>0?'#ffc399':'#82e2ff'
  ctx.save()
  function track(u,r,tag){
   const [x,y]=xy(u.p)
   if(point.z>1||point.z< -1)return
   if(x<0||y<0||x>W||y>H){if(tag)edge(x,y,tone);return}
   const vehicle=u.van||u===op.ship
   const pixels=H/(2*Math.tan(camera.fov*Math.PI/360)*Math.max(1,camera.position.distanceTo(u.p)))
   // Lift vehicle identifiers off the actual roof / rotor disc as the
   // sight magnifies it. Never cover the team beneath the ropes.
   const pad=vehicle?Math.min(H*.16,Math.max(12,(u.van?3.6:9.1)*pixels)):0
   const side=y-pad-r-29<0?1:-1
   const cy=vehicle?y+side*(pad+r):y
   ctx.beginPath()
   ctx.moveTo(x,cy-r);ctx.lineTo(x+r,cy);ctx.lineTo(x,cy+r);ctx.lineTo(x-r,cy);ctx.closePath()
   ink(u.hurt>0?red:tone,vehicle?1.55:1.12)
   if(!tag)return
   const aim=game.aim
   const ly=cy+side*(r+10)
   if(Math.abs(x-aim.x)>54||Math.abs(ly-aim.y)>38)label(tag,Math.max(39,Math.min(W-39,x)),ly,tone)
   if(u.van||u.bird&&op.lift){
    const bar=ly+side*9-2
    ctx.fillStyle='#06121de0';ctx.fillRect(x-14,bar,28,5)
    ctx.fillStyle=u.hp>.42?tone:red;ctx.fillRect(x-13,bar+1,26*u.hp,3)
   }
  }
  if(op.ship?.visible)track(op.ship,8,op.lift?'RESCUE':'RELIEF')
  if(op.lead?.hp>0)track(op.lead,6,'ESCORT')
  if(op.van?.hp>0)track(op.van,7,'RESCUE 1')
  let marked=false
  for(const u of op.unit)if(u.phase==='walk'||u.phase==='drop'||u.phase==='winch'){
   track(u,5.5,marked||op.van?.hp>0||op.ship?.visible?'':op.med?'CIV':'FRIENDLY')
   marked=true
  }
  ctx.restore()
 }
 // The reticle stays over the scene. The plates move independently of their
 // roof pins, so nearby shelters can share a sight line at high altitude.
 const plates=[]
 let plateCount=0,plateStamp=0
 function clearPlate(i){
  const a=plates[i],pad=a.w*.5+5
  function blocked(x,y){
   for(const p of overlays){
    const b=p.box
    if(b?.width&&x+pad>b.left&&x-pad<b.right&&y+14>b.top&&y-14<b.bottom)return true
   }
   for(let j=0;j<i;j++){
    const b=plates[j]
    if(Math.abs(x-b.x)<pad+b.w*.5&&Math.abs(y-b.y)<24)return true
   }
   return false
  }
  if(!blocked(a.x,a.y))return
  // Only test alternative anchors on an actual overlap. Keep the line
  // tied to the roof while the orbit or a longer radio caption moves.
  let score=Infinity,bx=a.x,by=a.y
  function test(x,y){
   if(x<pad||x>W-pad||y<13||y>H-13)return
   const d=(x-a.x)**2+(y-a.y)**2
   if(d>=score||blocked(x,y))return
   score=d;bx=x;by=y
  }
  for(const p of overlays){
   const b=p.box
   if(!b?.width)continue
   test(a.x,b.top-15);test(a.x,b.bottom+15)
   test(b.left-pad-1,a.y);test(b.right+pad+1,a.y)
  }
  for(let j=0;j<i;j++){
   const b=plates[j]
   test(a.x,b.y-25);test(a.x,b.y+25)
   test(b.x-b.w*.5-pad-1,a.y);test(b.x+b.w*.5+pad+1,a.y)
  }
  a.x=bx;a.y=by
 }
 function shelters(list){
  const now=performance.now(),carry=Math.exp(-Math.min(.5,(now-plateStamp)*.001)*11)
  plateStamp=now
  for(const s of list)shelter(s,carry)
  // Relax the closest pair first. Carry the separation in screen space
  // until the projections fan apart again, including while orbiting.
  for(let n=0;plateCount>1&&n<6;n++){
   let active=false
   for(let i=0;i<plateCount;i++)for(let j=i+1;j<plateCount;j++){
    const a=plates[i],b=plates[j],dx=b.x-a.x,dy=b.y-a.y
    const px=(a.w+b.w)*.5+5-Math.abs(dx),py=24-Math.abs(dy)
    if(px<=0||py<=0)continue
    active=true
    const side=px<py&&Math.abs(dx)>4
    const u=side?'x':'y',sign=(side?dx:dy)<0?-1:1,dist=side?px:py
    const low=side?a.w*.5+3:13,hi=side?W:H
    const l=side?b.w*.5+3:13
    const delta=Math.min(dist,sign>0?a[u]-low:hi-low-a[u])
    const other=Math.min(dist,sign>0?hi-l-b[u]:b[u]-l)
    const da=Math.min(delta,Math.max(dist*.5,dist-other))
    a[u]-=sign*da;b[u]+=sign*Math.min(other,dist-da)
   }
   if(!active)break
  }
  ctx.save()
  for(let j=0;j<plateCount;j++){
   clearPlate(j)
   const {x,y,u,v,col,w}=plates[j]
   if(Math.abs(y-v)<12&&Math.abs(x-u)<w*.5+2)continue
   ctx.globalAlpha=.76;ctx.beginPath()
   line(u,v,Math.max(x-w*.5,Math.min(x+w*.5,u)),Math.max(y-9,Math.min(y+9,v)))
   ink(col,.86)
   ctx.fillStyle=col;ctx.fillRect(u-1.6,v-1.6,3.2,3.2)
  }
  ctx.restore()
 }
 function captions(){
  ctx.save();ctx.setTransform(dpr,0,0,dpr,0,0)
  for(let j=0;j<plateCount;j++){
   const {x,y,w,caption,col}=plates[j]
   ctx.globalAlpha=Math.abs(game.aim.x-x)<w*.5+2&&Math.abs(game.aim.y-y)<13?.45:.96
   const risk=plates[j].owner.urgency
   ctx.fillStyle=risk===2?'#631e16f5':risk?'#492e0cee':'#061410e4'
   ctx.fillRect(x-w*.5,y-10,w,19)
   if(risk){ctx.fillStyle=col;ctx.fillRect(x-w*.5,y-10,2,19)}
   ctx.fillStyle=col;ctx.fillText(caption,x,y)
  }
  ctx.restore()
 }
 function shelter(s,carry){
  const [x,y]=xy(s.loss>=1?roof.copy(s.pos).setZ(s.z+1):s.pos),col=s.urgency===2?'#ffad94':s.urgency?'#ffdd8e':s.hurt>.19?red:s.left?s.loss>.06||s.alertUntil>game.t?amber:ice:'#b2b7af'
  if(x<0||x>W||y<0||y>H){if(s.left)edge(x,y,col);return}
  ctx.save()
  const top=s.loss>=1?s.z+1:s.pos.z
  ctx.beginPath()
  const outline=s.loss>=1?s.shape:s.roofEdge||s.shape
  for(let i=0;i<outline.length;i++){
   const [u,v,h]=outline[i],[a,b]=xy(roof.set(u,v,h==null?top:s.z+h))
   if(i)ctx.lineTo(a,b);else ctx.moveTo(a,b)
  }
  ctx.closePath()
  if(!s.urgency)ctx.setLineDash([6,5])
  ctx.globalAlpha=s.urgency||s.hurt>.18?.95:.48;ink(s.urgency===2?'#ff674f':col,s.urgency?1.8:.84)
  ctx.restore()
  const a=plates[plateCount]||(plates[plateCount]={})
  plateCount++
  const text=compact&&!game.campaign.run?s.name[0]:s.name.toUpperCase()
  const caption=(s.urgency?'! ':'')+text+'  '+(s.left?num(s.left)+(s.loss>.06?'  DMG':s.shield?'  +'+s.shield:''):s.loss>=1?'DOWN':'LOST')
  if(caption!==a.caption){
   a.caption=caption;a.w=ctx.measureText(caption).width+14
  }
  const pad=a.w*.5+3
  const keep=a.owner===s?carry:0
  const dx=keep?(a.x-a.u)*keep:0,dy=keep?(a.y-a.v)*keep:0
  const haloX=Math.min(1,Math.max(0,(pad+19-Math.abs(game.aim.x-x))/19))
  const haloY=Math.min(1,Math.max(0,(41-Math.abs(game.aim.y-y))/20))
  const rise=haloX*haloY*27
  a.x=Math.min(W-pad,Math.max(pad,x+dx))
  a.y=Math.min(H-13,Math.max(13,y+dy-rise*(1-keep)))
  a.owner=s;a.u=x;a.v=y;a.col=col
 }
 // Range along the sight line. The scale stays fixed while orbit, target
 // height and panning alter the indication. Keep clear of the pointer.
 function rangeTape(){
  if(H<600||W<955||game.chase)return
  const x=Math.floor(W-Math.min(104,W*.077))+.5,y=H*.49,h=Math.round(Math.min(118,H*.126))
  const range=game.aim.range||4039,low=2500,high=9500
  const f=Math.max(0,Math.min(1,(range-low)/(high-low))),p=Math.round(h*(2*f-1))
  ctx.save();ctx.translate(x,Math.round(y)+.5)
  ctx.globalAlpha=Math.abs(game.aim.x-x)<155&&Math.abs(game.aim.y-y)<h+110?.14:.74
  ctx.font='500 10px Menlo, monospace';ctx.beginPath()
  line(0,-h,0,h)
  for(let i=0;i<=28;i++){
   const j=Math.round(h*(i/14-1));line(0,j,i%4?i%2?3:6:10,j)
  }
  ink(white,.86)
  ctx.textAlign='left'
  for(let i=0;i<=7;i++)label(String(low+i*1000),14,h*(2*i/7-1),white)
  ctx.textAlign='center';label('RNG M',12,-h-18)
  ctx.beginPath();line(-10,p-4,-3,p);line(-3,p,-10,p+4);line(-10,p+4,-10,p-4)
  ink(white);ctx.fillStyle=white;ctx.fill()
  ctx.textAlign='right';label(Math.round(range),-16,p)
  ctx.restore()
 }
 function inhibitLabel(aim,L,color){
  // Keep the warning on screen even at maximum traverse. The small
  // chevron points back towards the clear centre of the field of view.
  const text='NO FIRE  /  '+aim.blocked
  ctx.save()
  ctx.font='bold '+(compact?11:12)+'px Menlo, monospace'
  const half=Math.ceil(ctx.measureText(text).width*.5)+19
  // Don't cover the caption with a thumb control or the display cutout.
  // Read only cached panel bounds here. Never force layout on pointer moves.
  const pad=half+7
  let left=pad,right=W-pad
  for(const a of panels){
   const b=a.box
   if(!b?.width)continue
   if(b.left<W*.25)left=Math.max(left,pad+b.left-7)
   if(b.right>W*.75)right=Math.min(right,W-pad-(W-b.right)+7)
  }
  let x=Math.max(left,Math.min(right,aim.x)),y=aim.y+L+20
  for(let i=0;i<4;i++){
   if(i===1)y=aim.y-L-20
   if(i>=2){
    x=Math.max(left,Math.min(right,aim.x+(aim.x<W*.5?1:-1)*(L+pad)))
    y=Math.min(H-20,Math.max(20,aim.y+(i===2?0:(aim.y<H*.5?1:-1)*36)))
   }
   if(y<18||y>H-18)continue
   let clear=true
   for(const a of panels){
    const b=a.box
    if(b?.width&&x+pad>b.left&&x-pad<b.right&&y+18>b.top&&y-18<b.bottom){clear=false;break}
   }
   if(clear)break
  }
  ctx.translate(Math.round(x-aim.x),Math.round(y-aim.y))
  ctx.fillStyle=game.t<aim.deniedUntil?'#841c19':'#230e10ed'
  ctx.fillRect(-half,-12,2*half,24)
  ctx.lineWidth=1.5;ctx.strokeStyle=color
  ctx.strokeRect(-half,-12,2*half,24)
  ctx.fillStyle='#fff1db'
  ctx.fillText(text,8,1)
  ctx.translate(-half+13,0)
  ctx.rotate(Math.atan2(H*.5-aim.y,W*.5-aim.x))
  ctx.beginPath();line(-5,0,5,0);line(1,-4,5,0);line(1,4,5,0);ink(color,2)
  ctx.restore()
 }
 function scope(){
  const {aim,weapon,barrels}=game,b=barrels[weapon],t=game.t
  const scale=Math.min(H,W),L=Math.round(Math.min(167,Math.max(46,scale*[.184,.113,.154][weapon])))
  const r=Math.max(8,Math.round(L*[.226,.236,.34][weapon]))
  const mid=weapon===0?b.heat:0
  let soon=Infinity,count=0
  for(const s of game.rounds)if(s.i===weapon){soon=Math.min(soon,s.start+s.delay-t);count++}
  ctx.save();ctx.translate(Math.round(aim.x)+.5,Math.round(aim.y)+.5)
  // Open centres keep a moving figure visible. The three silhouettes are
  // intentionally distinguishable even with all text outside the display.
  ctx.globalAlpha=.96
  ctx.beginPath()
  for(let j=0;j<4;j++){
   const t=Math.round(L*.66)
   if(weapon===0){
    line(r,0,L,0);line(L,-6,L,6);line(t,-3,t,3)
    const dot=Math.max(6,Math.round(r*(.42+.18*mid)))
    ctx.moveTo(dot+1,0);ctx.arc(dot,0,1,0,tau)
   }else if(weapon===1){
    line(r,0,L,0);line(L,-4,L,4)
    line(3,0,Math.max(6,r*.47),0)
    const k=Math.round(L*.85)
    line(k,k,k-10,k);line(k,k,k,k-10)
   }else{
    line(r+7,0,L-8,0);line(L,-6,L,6)
    line(6,-6,6,-3);line(6,-6,3,-6)
    ctx.moveTo(r*Math.cos(.18),r*Math.sin(.18))
    ctx.arc(0,0,r,.18,tau/4-.18)
    line(t,-3,t,3);line(t+8,-2,t+8,2)
    const k=Math.round(L*.65)
    line(k-10,k,k-5,k);line(k-5,k,k,k-5);line(k,k-5,k,k-10)
   }
   ctx.rotate(tau*.25)
  }
  const caution=aim.risk>1?'#ff9572':amber
  const stopped=!!aim.blocked,warning='#ff594b'
  ink(stopped?warning:b.lock?red:aim.risk?caution:white,stopped?2.22:weapon===1?1.46:1.32)
  if(plateCount)captions()
  if(stopped){
   const q=game.t<aim.deniedUntil?9:6
   ctx.beginPath();line(-q,-q,q,q);line(-q,q,q,-q);ink(warning,2.4)
  }else if(weapon!==1){ctx.beginPath();line(-1.04,0,1.04,0);ink(white,1.85)}
  const gun=game.guns[weapon],loading=b.reload>0
  if(!weapon&&b.heat>.005){
   const ring=r+5
   ctx.beginPath();ctx.arc(0,0,ring,Math.PI*.39,Math.PI*(.39-.78*b.heat),true)
   ink(b.lock||mid>.78?'#ff795b':mid>.63?'#ffbf67':amber,mid>.78?2.45:1.6)
  }
  if(loading&&!b.lock){
   ctx.beginPath();ctx.arc(0,0,r+4,-tau*.25,tau*(.75-b.reload/(b.cycle?gun.interval:gun.reload)))
   ink(amber,1.33)
  }
  // The range cue is for the next shot. The other countdown follows the
  // earliest airborne round even when the station is already reloading.
  const status=b.lock?'HOT':!weapon&&mid>.78&&!loading?num(b.ammo)+'  HEAT':loading?'LOAD '+Math.max(.1,b.reload).toFixed(1):num(b.ammo)+(weapon===1&&b.next>t?'  CYCLE':'  RDY')
  const name=game.guns[weapon].name.toUpperCase().replace(' ','')
  const y=aim.y+L+45>H?-L-15:L+15
  const x=Math.max(65-aim.x,Math.min(0,W-aim.x-65))
  ctx.font='500 '+(compact?10:11)+'px Menlo, monospace'
  if(stopped)inhibitLabel(aim,L,warning)
  else if(!compact||b.lock||loading)label(name+'  '+status,x,y,b.lock?red:loading?amber:white)
  if(aim.risk){
   const msg=aim.risk===3?(game.practice?'FRIENDLY':'ON SHELTER'):aim.risk===2?'DANGER CLOSE':'CHECK FIRE'
   label(msg,x,y+(y>0?1:-1)*(stopped?29:15),caution)
  }
  if(soon<Infinity&&(!compact||weapon)){
   ctx.textAlign=aim.x>W-153?'right':'left'
   const side=ctx.textAlign==='right'?-1:1
   label('TOF '+Math.max(.0,soon).toFixed(1)+(count>1?'  ×'+count:''),side*(r+13),-15,ice)
  }
  ctx.restore()
 }
 function banners(){
  const {t}=game
  const y=compact?(W<610?Math.max(182,H*.28):92):ui.distress.hidden?Math.max(76,H*.09):Math.max(148,H*.12)
  if(game.messageEnd>t)label(game.message.toUpperCase(),W/2,y,amber)
  else if(game.practice&&game.feedbackEnd>t)label(game.feedback.toUpperCase(),W/2,y,white)
 }
 const footprint=Array.from({length:4},()=>new T.Vector3())
 const keys=[...ui.pan.querySelectorAll('kbd')]
 const touchPan=matchMedia('(pointer:coarse)').matches
 let explained=false,wasNarrow=false,teachUntil=0,coached=false
 // A view change is the useful time to teach panning. A threatened
 // shelter or an entirely off-screen group of friendlies takes precedence.
 function panCue(op,r){
  const narrow=game.zoom>1.45||game.altitude.now<3800
  if(narrow&&!wasNarrow&&!coached){teachUntil=game.t+5;coached=true}
  wasNarrow=narrow
  let score=-1,key='',label='',inView=false
  function cue(p,name,priority){
   point.copy(p).project(camera)
   const {x,y}=point
   if(Math.abs(x)<.98&&Math.abs(y)<.96&&point.z<1){inView=true;return}
   const rank=priority-Math.hypot(x,y)*.01
   if(rank<=score)return
   score=rank
   key=Math.abs(x)>Math.abs(y)?(x<0?'a':'d'):(y<0?'s':'w')
   label=name
  }
  if(!r&&!game.practice){
   const alarm=game.recorder?.risk
   if(alarm)cue(alarm.where||alarm.post.pos,alarm.where?'Team':alarm.post.name,9)
   for(const h of game.swarm.shelters)if(h.left>0)cue(h.pos,h.name,h.urgency?5+h.urgency:h.hurt>0?5:1)
   if(op){
    const u=op.lead?.hp>0?op.lead:op.van?.hp>0?op.van:op.ship?.visible?op.ship:null
    if(u)cue(u.p,'Team',op.threat>0?4:1)
   }
   if(inView&&score<3){key=label=''}
  }
  const moving=keys.some(e=>game.held.has(e.dataset.pan))
  if(game.panUsed)explained=true
  const hint=(!explained&&game.flightTime<9)||game.t<teachUntil
  ui.pan.classList.toggle('nf-on',!!key||hint||moving)
  ui.pan.classList.toggle('nf-warn',!!key)
  if(touchPan){
   const arrows={w:'↑',a:'←',s:'↓',d:'→'}
   text(ui.panlabel,key?label+' '+arrows[key]:game.flightTime<5?'Drag to aim · Hold radar to fire':'2 fingers · Pan')
  }else{
   text(ui.panlabel,label||'Pan')
   for(const e of keys){
    const k=e.dataset.pan
    e.classList.toggle('nf-lit',key===k||game.held.has(k))
   }
  }
 }
 // Reuse a local street patch during travel, including open exploration.
 // The patrol map moves often, while the underlying road data never does.
 let patch=null,patchX=0,patchY=0,patchR=0
 function roads(a,base,R,unit){
  if(!patch||Math.abs(base.x-patchX)+R>patchR||Math.abs(base.y-patchY)+R>patchR){
   patch=new Path2D();patchX=base.x;patchY=base.y;patchR=R+360
   for(const [x,y,u,v] of G.streets)if(Math.min(x,u)<=patchX+patchR&&Math.max(x,u)>=patchX-patchR&&Math.min(y,v)<=patchY+patchR&&Math.max(y,v)>=patchY-patchR){
    patch.moveTo(x,y);patch.lineTo(u,v)
   }
  }
  a.strokeStyle='#b9dbcf23';a.lineWidth=unit;a.beginPath()
  const ticks=Math.ceil(R/100)
  for(let j=-ticks;j<=ticks;j++){
   const k=j*100
   a.moveTo(-R,k);a.lineTo(R,k);a.moveTo(k,-R);a.lineTo(k,R)
  }
  a.stroke()
  a.save();a.translate(-base.x,-base.y)
  a.strokeStyle='#93b8b672';a.lineWidth=1.36*unit;a.stroke(patch)
  const r=game.route,leg=game.patrol.leg
  if(r||leg){
   a.strokeStyle='#ffe0a2';a.lineWidth=2.9*unit;a.setLineDash([6*unit,5*unit]);a.beginPath()
   a.moveTo(base.x,base.y)
   if(r){
    const p={}
    for(let i=1;i<=28;i++){
     r.path.at(p,Math.min(1,r.ratio+i*R/25/r.path.span))
     a.lineTo(p.x,p.y)
    }
   }else for(const p of leg.path.points)if(p.s>leg.path.length-leg.remaining)a.lineTo(p.x,p.y)
   a.stroke()
  }
  a.restore()
 }
 function fieldOfView(a,base,focus,u){
  // Dashed line is the gimbal's available travel about the orbit.
  // Free exploration continuously recentres the orbit under the lens.
  a.save()
  if(!game.practice||game.patrol.leg){
   a.save();a.rotate(game.angle);a.beginPath()
   for(const [r,s] of game.handling.traverse)a.lineTo(r,s)
   a.closePath();a.lineWidth=1.9*u;a.setLineDash([6*u,5*u])
   a.strokeStyle='#e3f1e873';a.stroke();a.restore()
  }
  if(G.sightFootprint(camera,focus.z-7,footprint)){
   a.beginPath()
   for(const p of footprint)a.lineTo(p.x-base.x,p.y-base.y)
   a.closePath();a.fillStyle='#73f6ed22';a.fill()
   a.lineWidth=3.25*u;a.strokeStyle='#8fe2dafa';a.stroke()
   a.beginPath()
   for(let j=0;j<4;j++)for(const d of [1,3]){
    const p=footprint[j],q=footprint[(j+d)%4],x=p.x-base.x,y=p.y-base.y
    const f=Math.min(.29,14*u/p.distanceTo(q))
    a.moveTo(x,y);a.lineTo(x+(q.x-p.x)*f,y+(q.y-p.y)*f)
   }
   a.lineWidth=5*u;a.strokeStyle='#ecfff9';a.stroke()
   const x=focus.x-base.x,y=focus.y-base.y
   a.beginPath();a.moveTo(x-6*u,y);a.lineTo(x+6*u,y);a.moveTo(x,y-6*u);a.lineTo(x,y+6*u)
   a.lineWidth=2*u;a.stroke()
  }
  a.restore()
 }
 function map(){
  // Refresh immediately when leaving heat vision, including a change
  // to the exterior view. Only throttle frames in the same sensor mode.
  const thermal=G.canTrack(game)?game.sensor:-1
  if(game.t-lastMap<.084&&lastMap>=0&&thermal===radarThermal)return
  lastMap=game.t;radarThermal=thermal
  const {swarm,base,focus}=game,angle=game.angle-game.slew,a=radar,nav=swarm.nav
  const r=game.route
  if(!nav&&!r&&!game.practice)return
  if(nav&&(!background||nav.revision!==revision)){
   revision=nav.revision
   background=document.createElement('canvas')
   background.width=background.height=nav.n
   const c=background.getContext('2d'),img=c.createImageData(nav.n,nav.n)
   const colors=[[49,59,57],[17,28,28],[35,47,45],[8,19,24],[63,73,71],[8,19,24]]
   for(let j=0,k=0;j<nav.grid.length;j++,k+=4){
    const rgb=colors[nav.grid[j]]
    img.data[k]=rgb[0];img.data[k+1]=rgb[1];img.data[k+2]=rgb[2];img.data[k+3]=221
   }
   c.putImageData(img,0,0)
  }
  a.clearRect(0,0,320,320);a.save();a.translate(160,160)
  a.beginPath();a.arc(0,0,155,0,tau);a.clip()
  a.fillStyle='#061012cc';a.fillRect(-160,-160,320,320)
  const R=Math.max(510,G.lens.span*game.altitude.scale*Math.max(1.95,camera.aspect)*1.48)
  const mapScale=154/R,unit=1/mapScale
  a.save();a.rotate(Math.PI*.5+angle);a.scale(mapScale,-mapScale)
  if(r||game.practice)roads(a,base,R,unit)
  else{
   a.fillStyle='#18292a';a.fillRect(-R,-R,2*R,2*R)
   a.drawImage(background,nav.ox-base.x-.5,nav.oy-base.y-.5)
  }
  fieldOfView(a,base,focus,unit)
  const proposed=game.practice&&!game.patrol.leg&&game.patrol.proposal
  if(game.practice&&!game.patrol.leg)for(const i of game.patrol.pins){
   const next=game.patrol.story,story=next?.index===i
   const [,x,y]=(story?next.site:game.posts.site(i)).goals[0],hot=!proposed?.watch&&i===proposed?.index
   if(story){
    a.beginPath()
    for(let k=0;k<10;k++){
     const r=(k%2?4.7:10)*unit,t=k*tau/10-Math.PI/2
     a.lineTo(x-base.x+Math.cos(t)*r,y-base.y+Math.sin(t)*r)
    }
    a.closePath();a.fillStyle='#ddbdff';a.fill();a.strokeStyle='#251946';a.lineWidth=1.2*unit;a.stroke()
    continue
   }
   a.beginPath();a.arc(x-base.x,y-base.y,(hot?8:6)*unit,0,tau)
   a.strokeStyle=hot?'#ffcd79':'#a6d8d1';a.lineWidth=2*unit;a.stroke()
   if(hot){a.fillStyle='#ffcd7966';a.fill()}
  }
  for(const h of game.ice.holes){
   a.beginPath();a.arc(h.x-base.x,h.y-base.y,h.r,0,tau);a.strokeStyle='#93b8cd';a.lineWidth=2*unit;a.stroke()
  }
  const upX=-Math.cos(angle)*unit,upY=-Math.sin(angle)*unit
  a.save()
  if(G.canTrack(game))for(const m of swarm.mobs)if(G.visibleContact(m)){
   const strength=observer===m?1:G.trackStrength(trackOrigin,m.p,watch,game)
   if(strength<=0)continue
   a.globalAlpha=strength
   const x=m.p.x-base.x,y=m.p.y-base.y
   const big=m.type===8
   a.fillStyle=big?'#ff927a':'#f6d4a3'
   // Counter-rotate the small chevrons so they remain upright in the
   // sight and on the rotating radar. The pale blue route belongs to allies.
   if(big){
    a.strokeStyle='#ff927a';a.lineWidth=2.75*unit
    a.beginPath();a.arc(x,y,10*unit,0,tau);a.stroke()
   }else if(watch||m===observer){
    const urgent=m===priority
    a.beginPath()
    for(let i=0;i<=(urgent?1:0);i++){
     const px=x+upX*(3-7*i),py=y+upY*(3-7*i)
     a.moveTo(px-5*(upX+upY),py-5*(upY-upX));a.lineTo(px,py)
     a.lineTo(px-5*(upX-upY),py-5*(upY+upX))
    }
    a.lineJoin='round';a.lineCap='round';a.strokeStyle=urgent?'#ffb450':'#ffce87'
    a.lineWidth=(urgent?3.5:2.9)*unit;a.stroke()
    continue
   }
   a.fillRect(x-2.85*unit,y-2.85*unit,5.7*unit,5.7*unit)
  }
  a.restore()
  const traffic=swarm.encounters?.active&&swarm.encounters.current
  if(traffic&&!traffic.end){
   // A single scope symbol per group at long range.
   for(const group of [traffic.crew,traffic.gang]){
    const lead=group.list.find(u=>u.hp&&!u.safe&&!u.inside&&(!u.red||u.seen))
    if(!lead)continue
    a.save();a.translate(lead.p.x-base.x,lead.p.y-base.y)
    a.rotate(Math.PI*.5+angle);a.scale(unit,-unit)
    a.beginPath()
    if(lead.red){a.moveTo(-7,-5);a.lineTo(7,-5);a.lineTo(0,7)}
    else{a.moveTo(0,-8);a.lineTo(8,0);a.lineTo(0,8);a.lineTo(-8,0)}
    a.closePath();a.lineWidth=2.7;a.strokeStyle='#06161a';a.stroke()
    a.fillStyle=lead.red?raidRed:aidBlue;a.fill()
    a.restore()
   }
  }
  const op=swarm.support.current
  // Preview only the cleared friendly route on the scope. It must not
  // reveal hidden contacts or the participants before they arrive.
  const leg=swarm.support.objective
  if(!r&&!op&&game.stats.assignment?.state==='inbound'&&leg?.plan&&game.stats.wave>=leg.wave-1){
   const {kind,lane}=leg.plan,road=kind==='convoy',path=road?lane[1]:lane
   a.save();a.translate(-base.x,-base.y)
   a.strokeStyle='#7adaffbb';a.lineWidth=2.2*unit;a.setLineDash([6*unit,5*unit])
   a.lineDashOffset=-11*game.t
   for(const route of road?lane:[path]){
    a.beginPath()
    for(let i=0;i<route.length;i+=2)a.lineTo(route[i],route[i+1])
    a.stroke()
   }
   a.setLineDash([]);a.strokeStyle='#a1edff';a.beginPath()
   a.arc(path[0],path[1],6.8*unit,0,tau);a.stroke();a.restore()
  }
  if(op){
   a.save()
   a.translate(-base.x,-base.y)
   a.strokeStyle='#7adaffad';a.lineWidth=2*unit;a.setLineDash([5*unit,4*unit])
   for(const route of [op.path,op.drive])if(route){
    a.beginPath()
    for(const p of route.pts)a.lineTo(p.x,p.y)
    a.stroke()
   }
   a.fillStyle='#7ddfff'
   const mark=(u,d)=>{a.beginPath();a.arc(u.p.x,u.p.y,.87*d*unit,0,tau);a.fill()}
   if(op.ship?.visible)mark(op.ship,7)
   if(op.lead?.hp>0)mark(op.lead,6)
   if(op.van?.hp>0)mark(op.van,7)
   for(const u of op.unit)if(u.phase==='drop'||u.phase==='walk'||u.phase==='winch')mark(u,4)
   a.restore()
  }
  if(game.campaign.run?.scene||game.swarm.hunt)G.chart.radar(game,game.campaign.run?.scene||game.swarm.hunt,a)
  for(const s of swarm.shelters){
   const x=s.pos.x-base.x,y=s.pos.y-base.y,d=6.9*unit
   const warning=s.left&&(s.urgency||s.alertUntil>game.t)
   const tone=s.urgency===2?'#ff896d':'#ffd074'
   if(warning){
    a.strokeStyle=tone;a.lineWidth=2*unit
    a.beginPath();a.arc(x,y,(s.urgency?15:12+3*Math.sin((s.alertUntil-game.t)*5))*unit,0,tau);a.stroke()
   }
   a.strokeStyle=s.left?warning?tone:ice:red;a.lineWidth=3*unit;a.fillStyle=s.urgency===2?'#cc3520':'#0c2433'
   a.fillRect(x-d,y-d,2*d,2*d);a.strokeRect(x-d,y-d,2*d,2*d)
  }
  panCue(op,r)
  a.restore()
  a.strokeStyle='#eef6e5c4';a.lineWidth=2;a.beginPath();a.arc(0,0,154,0,tau);a.stroke()
  a.save();a.rotate(angle+Math.PI*.5)
  for(let j=0;j<12;j++){
   a.beginPath();a.moveTo(0,-153);a.lineTo(0,j%3===0?-144:-149)
   a.lineWidth=j%3===0?3:2;a.stroke();a.rotate(Math.PI/6)
  }
  a.restore()
  a.translate(133*Math.cos(angle),133*Math.sin(angle))
  a.font='bold 21px Menlo,monospace';a.textAlign='center';a.textBaseline='middle'
  a.strokeStyle='#16232add';a.lineWidth=6;a.strokeText('N',0,0)
  a.fillStyle=white;a.fillText('N',0,0);a.restore()
 }
 return {reset,frame}
}
})(window.Nightfall ||= {})
