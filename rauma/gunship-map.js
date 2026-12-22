// Nightfall · the pilot flies the orbit. A mark moves its centre and a
// separate explicit order transitions from free flight to a defence.
;(function(G){
'use strict'
const {min,max,round,hypot,cos,sin,PI}=Math
const TAU=2*PI,clamp=(n,a,b)=>max(a,min(n,b))
const tiers=['All','Easy','Medium','Hard','Black']
const ink='#07141b',ice='#9de8e9',gold='#ffd08a'
const css=`
#nf .nf-chart-open{--edge:clamp(16px,3vw,60px);--line:#c5e0dc30;--tone:#a9bfbe;--brass:#f1ce95;--mint:#9ae3e6;display:grid;grid-template-rows:auto minmax(0,1fr) auto;grid-template-columns:100%;align-items:stretch;justify-content:stretch;gap:0;box-sizing:border-box;padding:max(15px,var(--safe-t)) max(var(--edge),var(--safe-r)) max(12px,var(--safe-b)) max(var(--edge),var(--safe-l));color:#edf4ef;background:linear-gradient(112deg,#061721ef,#0b171fee 59%,#0a141bf5);font:500 14px/1.45 -apple-system,BlinkMacSystemFont,Arial,sans-serif;cursor:default;letter-spacing:0;text-align:left;text-transform:none;text-shadow:none}
#nf .nf-chart-open *{box-sizing:border-box}
#nf .nf-chart-open button{user-select:none;touch-action:manipulation}
#nf .pc-top,#nf .pc-bottom,#nf .pc-rail,#nf .pc-tools,#nf .pc-stats,#nf .pc-actions,#nf .pc-title,#nf .pc-pick,#nf .pc-mode,#nf .pc-mini{display:flex;align-items:center}
#nf .pc-top,#nf .pc-bottom{justify-content:space-between;gap:16px}
#nf .pc-top{padding:clamp(0px,1.3vh,16px) 0 clamp(14px,3vh,38px)}
#nf .pc-top h2{color:#f4f3ea;font:780 clamp(18px,2.1vw,36px)/1.07 -apple-system,BlinkMacSystemFont,Helvetica,Arial;letter-spacing:-.02em;text-transform:uppercase;margin:0}
#nf .pc-title{gap:14px}
#nf .pc-title svg{color:var(--brass)}
#nf .pc-k,#nf .pc-mode button,#nf .pc-bottom{font:600 11px/1.35 var(--mono);letter-spacing:.085em;text-transform:uppercase;color:var(--tone)}
#nf .pc-title .pc-k{color:var(--brass);margin-bottom:4px}
#nf .pc-mode{gap:3px;background:#0410177a;border:1px solid var(--line);padding:3px}
#nf .pc-mode button{height:36px;padding:0 clamp(12px,1.5vw,25px);gap:10px;letter-spacing:.07em;color:#d5e0dc}
#nf .pc-mode button[aria-pressed=true]{color:var(--brass);background:#d4a8571c;box-shadow:inset 0 -2px var(--brass)}
#nf .pc-mode button:hover,#nf .pc-mini button:hover,#nf .pc-pick button:hover{color:#ffe0a6;background:#cda35322}
#nf .pc-count{opacity:.64;font-size:10px}
#nf .pc-tools{gap:23px}
#nf .pc-tools .pc-k{color:var(--brass)}
#nf .pc-tools button,#nf .pc-pick button,#nf .pc-mini button{width:37px;height:37px;border:1px solid var(--line);color:#e4efec;flex:none}
#nf .pc-tools button:hover{border-color:var(--brass);color:var(--brass)}
#nf .pc-main{display:grid;grid-template-columns:minmax(0,1fr) clamp(295px,25vw,425px);min-height:0;border:1px solid #68828780;background:#07141a}
#nf .pc-sheet{min-width:0;min-height:0;display:grid;grid-template-rows:auto minmax(0,1fr)}
#nf .pc-layers{display:grid;grid-template-columns:1fr 1fr 1.28fr;background:#0b1c25;border-bottom:1px solid var(--line);padding:0 6px}
#nf .pc-layers button{width:100%;min-width:0;min-height:clamp(35px,5.6vh,55px);gap:8px;line-height:1.04;color:var(--tone);font-weight:620;font-size:clamp(12px,1.04vw,17px)}
#nf .pc-layers button:hover{color:#f9f8ed;background:#ffffff09}
#nf .pc-layers button[aria-pressed=true]{color:var(--brass);box-shadow:inset 0 -2px var(--brass);background:linear-gradient(180deg,transparent,#ffc17113)}
#nf .pc-layers svg{flex:none}
#nf .pc-markers button.pc-leg:not([aria-pressed=true]) b{border-color:var(--mint);color:var(--mint);box-shadow:0 0 0 3px #085467b0}
#nf .pc-markers button.pc-leg:is(:hover,:focus-visible) b{color:#09212b;background:var(--mint)}
#nf .pc-markers button.pc-leg{z-index:1}
#nf .pc-markers button.pc-leg::after{content:attr(data-leg);position:absolute;top:-2px;right:-2px;display:grid;place-items:center;min-width:14px;height:14px;border:1px solid #13272d;border-radius:50%;background:var(--mint);color:#082024;font:800 10px/1 var(--mono);pointer-events:none}
@media(max-height:500px),(max-width:895px){
 #nf .pc-layers{padding:0}
 #nf .pc-layers button{gap:4px;padding:2px;font-size:12px;min-height:33px}
 #nf .pc-layers svg{width:15px;height:15px}
}
@media(max-width:735px){
 #nf .pc-layers button{font-size:11px}
 #nf .pc-layers svg{display:none}
}
#nf .pc-area{position:relative;overflow:hidden;isolation:isolate;touch-action:none;user-select:none;background:#0a1f2b;cursor:crosshair;-webkit-touch-callout:none}
#nf .pc-area canvas,#nf .pc-markers{display:block;position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#nf .pc-area:focus-visible{outline-offset:-3px}
#nf .pc-area.moving{cursor:grabbing}
#nf .pc-markers button{position:absolute;pointer-events:auto;transform:translate(-50%,-50%);width:var(--tap);height:var(--tap);outline-offset:0;border-radius:50%;touch-action:none}
#nf .pc-markers b svg{display:block;width:85%;height:85%;pointer-events:none}
#nf .pc-markers b{display:grid;place-items:center;width:var(--dot);height:var(--dot);border:1.3px solid #f9d490cf;border-radius:50%;background:#10242af7;color:#ffe2ae;font:650 11px/1 var(--mono);box-shadow:0 1px 5px #030e14cc}
#nf .pc-markers button:is(:hover,:focus-visible) b,#nf .pc-markers button[aria-pressed=true] b{color:#14222a;background:#ffe0a4;border-color:#ffe6b7;box-shadow:0 0 0 3px #1c272f,0 0 0 4px #f4cb8080,0 0 15px #fbbc5270}
#nf .pc-markers button[aria-pressed=true] b{width:calc(var(--dot) + 1px);height:calc(var(--dot) + 1px);font-size:12px}
#nf .pc-markers button:is(:hover,:focus-visible){z-index:2}
#nf .pc-mini{position:absolute;gap:4px;bottom:15px;right:15px;cursor:default}
#nf .pc-mini button{background:#04121bea;font:500 19px/1 var(--mono);border-color:#b1d0d44a}
#nf .pc-mini button:hover{background:#142c34}
#nf .pc-mini button:disabled{opacity:.55}
#nf .pc-side{display:flex;flex-direction:column;justify-content:safe center;min-height:0;overflow:auto;gap:clamp(14px,2.6vh,32px);padding:clamp(18px,2vw,38px);border-left:1px solid var(--line);background:radial-gradient(ellipse at 98% -45%,#34433b69,transparent 71%),linear-gradient(166deg,#0e242e,#071119)}
#nf .pc-pick{min-width:0;gap:5px}
#nf .pc-locations{min-width:0;flex:1;position:relative}
#nf .pc-locations span{display:flex;align-items:center;justify-content:space-between;padding:0 12px;gap:6px;border:1px solid var(--line);height:37px;background:#08161e;color:#e0e9e7;font-weight:625}
#nf .pc-locations svg{transform:rotate(90deg)}
#nf .pc-locations select{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer;font-size:16px}
#nf .pc-locations select:is(:hover,:focus-visible)+span{color:#ffe0a6;border-color:var(--brass)}
#nf .pc-locations select:focus-visible+span{outline:2px solid currentColor;outline-offset:2px}
#nf .pc-summary .pc-via{display:none;margin:5px 0 0;color:#9ad9da;font:580 12px/1.26 -apple-system,Helvetica,Arial;overflow-wrap:anywhere}
#nf .pc-summary{min-width:0}
#nf .pc-summary .pc-k{color:var(--brass);display:flex;align-items:center;gap:8px}
#nf .pc-summary.free .pc-k{color:var(--mint)}
#nf .pc-summary h3{margin:8px 0 0;font:720 clamp(24px,2.3vw,40px)/1.05 -apple-system,Helvetica,Arial;letter-spacing:-.035em;color:#f4f5ee;overflow-wrap:anywhere}
#nf .pc-summary p{margin:13px 0 0;font-size:clamp(14px,1.04vw,17px);line-height:1.49;color:#becfcf}
#nf .pc-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-block:1px solid var(--line);padding:13px 0;gap:7px}
#nf .pc-stats .pc-k{letter-spacing:.04em;font-size:10px}
#nf .pc-stats strong{display:block;font:660 clamp(14px,1.18vw,21px)/1.3 var(--mono);margin-top:4px;white-space:nowrap;letter-spacing:-.04em}
#nf .pc-stats div:last-child strong{color:var(--brass)}
#nf .pc-actions{flex-wrap:wrap;gap:8px}
#nf .pc-actions .pc-main-btn{width:100%;min-height:46px;color:#0c1a21;gap:12px;clip-path:polygon(0 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%);background:var(--brass);font-weight:730;font-size:15px}
#nf .pc-actions .pc-main-btn.free{background:var(--mint)}
#nf .pc-actions .pc-main-btn:hover{color:#051319;background:#f6f7ed}
#nf .pc-actions .pc-alt{flex:1;min-height:35px;font-size:13px;font-weight:650;border:1px solid var(--line);gap:4px;white-space:nowrap;padding:0 6px}
#nf .pc-alt.flight{color:var(--mint)}
#nf .pc-actions .pc-alt:hover{border-color:var(--brass);color:var(--brass)}
#nf .pc-actions button:disabled{opacity:.47;cursor:default}
#nf .pc-rail{font:600 11px/1.36 var(--mono);gap:10px;letter-spacing:.04em;color:#b9d1d1}
#nf .pc-rail button{font:inherit;letter-spacing:0;color:#ffcc90;text-decoration:underline;text-underline-offset:4px}
#nf .pc-bottom{padding:15px 0 0;letter-spacing:.035em;font-size:10px;min-width:0}
#nf .pc-legend{display:flex;align-items:center;gap:16px;flex:none}
#nf .pc-legend i{display:inline-block;width:10px;height:10px;border:1.6px solid var(--brass);border-radius:50%;margin-right:7px;vertical-align:-1px}
#nf .pc-markers button.pc-story b{border-radius:7px;border-color:#cfb1ff;background:#201b32;color:#e0c9ff;box-shadow:0 0 0 3px #ab87ec30}
#nf .pc-markers button.pc-story:is(:hover,:focus-visible,[aria-pressed=true]) b{border-color:#f5ecff;background:#d8baff;color:#18122b;box-shadow:0 0 0 4px #b58aff42}
#nf .pc-legend span.pc-star{display:flex;align-items:center;color:#e1caff;gap:6px}
#nf .pc-legend .pc-star svg{width:15px;height:15px}
#nf .pc-side.pc-story .pc-summary .pc-k,#nf .pc-side.pc-story .pc-stats div:last-child strong{color:#d9bdff}
#nf .pc-side.pc-story .pc-main-btn{background:#d7baff;color:#16142b}
#nf .pc-side.pc-story .pc-main-btn:hover{background:#e8dbff}
#nf .pc-legend i.cyan{border-color:#95eaeb;border-radius:0;transform:rotate(45deg)}
#nf .pc-tip{text-align:right}
@media(min-width:1750px) and (min-height:990px){
 #nf .pc-k,#nf .pc-mode button,#nf .pc-rail,#nf .pc-bottom{font-size:13px}
 #nf .pc-actions .pc-main-btn{min-height:57px;font-size:18px}
 #nf .pc-actions .pc-alt,#nf .pc-locations span{font-size:16px}
 #nf .pc-markers b{font-size:12px}
}
@media(max-height:680px),(max-width:950px){
 #nf .nf-chart-open{--edge:13px;padding-block:max(8px,var(--safe-t)) max(8px,var(--safe-b))}
 #nf .pc-top{padding:0 0 9px;gap:10px}
 #nf .pc-tools .pc-k,#nf .pc-title .pc-k,#nf .pc-title>svg{display:none}
 #nf .pc-side{padding:12px 15px;gap:12px}
 #nf .pc-main{grid-template-columns:minmax(0,1fr) 286px}
 #nf .pc-mode button{height:31px;font-size:10px}
 #nf .pc-bottom{font-size:9px;padding-top:8px}
 #nf .pc-actions .pc-main-btn{min-height:39px;font-size:14px}
 #nf .pc-summary h3{font-size:23px}
 #nf .pc-summary p{font-size:13px;margin-top:8px}
 #nf .pc-stats{padding:7px 0}
 #nf .pc-mini{right:7px;bottom:7px}
 #nf .pc-mini button,#nf .pc-pick button,#nf .pc-tools button{width:32px;height:32px}
 #nf .pc-locations span{height:32px;font-size:13px}
 #nf .pc-legend{gap:9px}
}
@media(max-height:510px) and (min-width:671px),(max-height:405px) and (min-width:540px){
 #nf .pc-main{grid-template-columns:minmax(0,1fr) 249px}
 #nf .pc-bottom,#nf .pc-summary p{display:none}
 #nf .pc-summary .pc-via:not(:empty){display:block}
 #nf .pc-summary h3{font-size:20px;margin-top:4px}
 #nf .pc-summary .pc-k,#nf .pc-rail{font-size:10px}
 #nf .pc-side{padding:10px;gap:8px}
 #nf .pc-actions{gap:5px}
 #nf .pc-actions .pc-alt{font-size:12px;min-height:29px}
 #nf .pc-stats{padding:5px 0}
 #nf .pc-actions .pc-main-btn{min-height:34px}
}
@media(max-width:670px) and (min-height:406px),(max-width:539px){
 #nf .nf-chart-open{--edge:9px}
 #nf .pc-top{display:grid;grid-template-columns:1fr auto;column-gap:5px;row-gap:7px}
 #nf .pc-tools{grid-area:1/2}
 #nf .pc-mode{grid-column:1/-1}
 #nf .pc-mode button{flex:1;gap:6px;padding:0 7px}
 #nf .pc-main{grid-template-columns:100%;grid-template-rows:minmax(128px,1fr) auto}
 #nf .pc-side{max-height:48vh;justify-content:start;padding:12px;gap:10px;border-left:0;border-top:1px solid var(--line)}
 #nf .pc-tip{display:none}
 #nf .pc-summary h3{font-size:22px;margin-top:4px}
 #nf .pc-summary p{font-size:13px;line-height:1.33;margin-top:6px}
 #nf .pc-bottom{justify-content:center}
 #nf .pc-stats strong{font-size:14px}
 #nf .pc-actions{gap:5px}
 #nf .pc-actions .pc-alt{font-size:12px;min-height:32px}
 #nf .pc-rail{font-size:10px}
}
@media(max-width:670px) and (max-height:740px){
 #nf .pc-side{gap:7px;padding:9px}
 #nf .pc-summary p,#nf .pc-bottom{display:none}
 #nf .pc-summary.free .pc-via:not(:empty){display:block;font-size:11px;margin-top:3px}
 #nf .pc-main{min-height:0}
 #nf .pc-stats{padding:5px 0}
 #nf .pc-summary h3{font-size:19px}
 #nf .pc-top{padding-bottom:6px}
}
@media(min-width:540px) and (max-height:374px){
 #nf .pc-side{padding-block:4px;gap:4px}
 #nf .pc-summary .pc-via{font-size:11px;margin-top:3px}
 #nf .pc-summary h3{font-size:18px;margin-top:2px}
 #nf .pc-stats{padding:3px 0}
 #nf .pc-stats strong{margin-top:0}
}
@media(min-width:540px) and (max-height:350px){
 #nf .pc-actions{flex-wrap:nowrap}
 #nf .pc-actions .pc-main-btn{flex:1.23;min-width:0;font-size:12px;min-height:36px;gap:3px;padding:0 4px;white-space:nowrap}
 #nf .pc-actions .pc-main-btn svg{display:none}
 #nf .pc-actions .pc-alt{min-width:0;padding:0 3px;min-height:36px}
 #nf .pc-summary .pc-via{line-height:1.12}
}
@media(min-width:540px) and (max-height:310px){
 #nf .nf-chart-open{padding-top:max(4px,var(--safe-t))}
 #nf .pc-top{padding-bottom:4px}
 #nf .pc-side{gap:3px}
 #nf .pc-summary h3{margin-top:0;font-size:17px}
 #nf .pc-stats{padding-block:1px}
}
#nf .pc-mode [data-tier]{color:var(--level);gap:7px;letter-spacing:.05em}
#nf .pc-mode [data-tier][aria-pressed=true]{color:var(--level);background:color-mix(in srgb,var(--level) 11%,transparent);box-shadow:inset 0 -2px var(--level)}
#nf .pc-mode [data-tier]:disabled{opacity:.42;cursor:default}
#nf .pc-markers button[data-rating]:not(.pc-leg) b{color:var(--level);border-color:var(--level)}
#nf .pc-markers button.pc-request b{border-radius:6px}
#nf .pc-markers button.pc-case b{border-color:#7ee9ff;color:#a6f1ff;background:#0a2b3c;box-shadow:0 0 0 2px #0e233144,0 0 15px #41c8ec5a}
#nf .pc-markers button.pc-case[aria-pressed=true] b{color:#082533;background:#9be9ff}
#nf .pc-side.pc-case .pc-summary .pc-k{color:#98ebff}
#nf .pc-side.pc-case .pc-main-btn{background:#9de8fa;color:#061a25}
#nf .pc-markers button.pc-watch b{outline:2px solid #8ceadc;outline-offset:3px}
#nf .pc-legend .pc-radio{color:#8ceadc;display:flex;align-items:center;gap:6px}
#nf .pc-legend .pc-radio:before{content:'';border-radius:50%;border:2px solid currentColor;width:9px;height:9px;display:inline-block}
#nf .pc-side.pc-watch .pc-summary .pc-via{color:#a7e7e0}
#nf .pc-side.pc-watch .pc-summary .pc-k{color:var(--mint)}
#nf .pc-side.pc-watch .pc-stats strong{color:#c4f6e8}
#nf .pc-markers button[data-rating]:is(:hover,:focus-visible,[aria-pressed=true]) b{color:#10202a;background:var(--level);border-color:#e4f2f4;box-shadow:0 0 0 3px #0f1822,0 0 0 4px var(--level)}
#nf .pc-side:not(.pc-story) .pc-summary:not(.free) .pc-k{color:var(--level)}
#nf .pc-legend i.levels{width:24px;border:0;border-radius:0;background:radial-gradient(circle at 4px,#8be1bf 2.7px,transparent 3px),radial-gradient(circle at 12px,#ffd28b 2.7px,transparent 3px),radial-gradient(circle at 20px,#ff9487 2.7px,transparent 3px)}
@media(max-width:1110px){#nf .pc-mode [data-tier]{padding:0 10px}#nf .pc-mode [data-tier] .pc-count{font-size:9px}}
@media(min-width:700px) and (max-width:1024px){#nf .pc-mode [data-tier]{padding:0 8px}#nf .pc-mode [data-tier] .pc-count{display:none}}
#nf .pc-mode [data-tier="4"]{background:#05080c;box-shadow:inset 0 0 0 1px #e8ebe34d}
#nf .pc-mode [data-tier="4"][aria-pressed=true]{color:#fff;background:#010307;box-shadow:inset 0 -2px #fff,inset 0 0 0 1px #e8ebe39c}
#nf .pc-markers button.pc-black b{background:#060809;border-radius:4px;color:#fff;border-color:#f5f6ea;box-shadow:0 0 0 2px #000b}
#nf .pc-markers button.pc-black:is(:hover,:focus-visible,[aria-pressed=true]) b{background:#fff;color:#050709;border-color:#111a1b;box-shadow:0 0 0 2px #fff}
#nf .pc-side.pc-black .pc-summary .pc-via{display:flex;align-items:center;gap:12px;margin:12px 0 0;color:#e3e7e4;font:600 13px/1.35 var(--mono)}
#nf .pc-side.pc-black .pc-summary .pc-via .bay-art{width:56px}
#nf .pc-side.pc-black .pc-summary .pc-via:empty{display:none}
#nf .pc-rail .pc-compact{display:none}
@media(max-height:650px),(max-width:699px){#nf .pc-side.pc-black .pc-rail .pc-compact{display:inline}#nf .pc-side.pc-black .pc-rail .pc-full{display:none}}
@media(max-height:650px),(max-width:699px){
 #nf .pc-side.pc-black .pc-summary .pc-via{font-size:11px;gap:6px;margin:3px 0 0}
 #nf .pc-side.pc-black .pc-summary .pc-via .bay-art{width:32px}
}
@media(max-width:699px){#nf .pc-mode [data-tier]{padding:0 5px;gap:4px}}
@media(max-width:430px){#nf .pc-mode [data-tier]{letter-spacing:0;font-size:10px;padding:0 3px}}
`

// The map and flight HUD share mission symbols. At city scale the
// theatre and library can project within four pixels of each other.
// Offset only the hit targets. Keep the route and stem at surveyed XY.
// Separate nearby addresses along their geographic bearing. Solve the
// whole filtered set before clipping so panning never rearranges a group.
function markers(points,width,height,reserved){
 const pitch=clamp(min(width/21,height/12,Math.sqrt(width*height/max(1,points.length))*.53),19,35)
 const tap=min(32,pitch-1),pad=tap*.5
 const groups=new Map(),placed=points.map(p=>({...p,x:p.u,y:p.v}))
 for(const p of placed){
  const key=p.u+','+p.v
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(p)
 }
 // Co-located missions always fan out in the same order.
 for(const group of groups.values())if(group.length>1){
  const r=pitch/(2*sin(PI/group.length))
  group.forEach((p,i)=>{
   p.x+=r*cos(TAU*i/group.length);p.y+=r*sin(TAU*i/group.length)
  })
 }
 const pairs=[]
 for(let i=0;i<placed.length;i++)for(let j=0;j<i;j++){
  const a=placed[j],b=placed[i],same=b.u===a.u&&b.v===a.v
  const dx=same?b.x-a.x:b.u-a.u,dy=same?b.y-a.y:b.v-a.v
  if(Math.abs(dx)>7*pitch||Math.abs(dy)>7*pitch)continue
  const d=hypot(dx,dy)
  pairs.push({a,b,x:d?dx/d:0,y:d?dy/d:1})
 }
 for(let pass=0;pass<140;pass++){
  let worst=0
  for(const {a,b,x,y} of pairs){
   const gap=pitch-(b.x-a.x)*x-(b.y-a.y)*y
   if(gap<=0)continue
   worst=max(worst,gap)
   const dx=gap*x*.5,dy=gap*y*.5
   a.x-=dx;a.y-=dy;b.x+=dx;b.y+=dy
  }
  if(worst<.1)break
 }
 const done=placed.filter(({x,y})=>x>=pad&&x<=width-pad&&y>=pad&&y<=height-pad&&!reserved(x,y,pad,pad))
 return {done,tap,dot:min(26,tap-2)}
}
function coords(p){
 return (61.1284+p.y/111320).toFixed(4)+'° N  '+(21.5115+p.x/53750).toFixed(4)+'° E'
}
const names=[[-4030,1340,'RAUMANMERI'],[-3200,-500,'RAUMAN SATAMA'],[-1860,1470,'SYVÄRAUMA'],[-520,-1010,'ÄIJÄNSUO'],[180,305,'VANHA RAUMA'],[2660,644,'UOTILA'],[670,-1925,'LÄHDEPELTO'],[-1420,845,'OTANLAHTI'],[-2095,-1715,'MAANPÄÄ'],[1300,1360,'ÄYHÖ'],[-1120,2060,'MERIRAUMA']]
function flightMap(game,modal,icon,startEasy=false,startArea=null){
 const {patrol}=game,{bounds,course,inside,range}=G.patrolRoute
 const sites=game.sites.map((_,i)=>game.posts.site(i))
 const title=game.isTitle,inAir=!title
 const start=inAir?game.base:patrol.home,active=inAir?patrol.leg:null
 const live=active?active.mission:inAir?patrol.proposal:null
 // Chapter and crew requests have their own chart keys. A side call at
 // the same address stays available, even when both share one building.
 const physical=sites.length,episodes=new Map(),story=patrol.story,star=story?physical:-1
 const watch=game.watch,posts=watch?.posts.filter(watch.active)||[]
 const requests=G.manifest.side.filter(game.campaign.book.open)
 for(const d of story?[story.chapter,...requests]:requests){
  const entry=patrol.episode(d)
  if(entry){episodes.set(sites.length,entry);sites.push(entry.site)}
 }
 const black=new Map(),cleared=game.hangar.bank.data.black||[]
 for(const row of G.black.calls(game,live?.order)){
  black.set(sites.length,row);sites.push(row.site)
 }
 const current=live?.order?.black?[...black].find(([,e])=>e.order===live.order):live?.chapter&&[...episodes].find(([,e])=>e.chapter===live.chapter)
 const openingSelection=startEasy?game.siteIndex:story?star:start.custom?null:start.index
 // A listening post is a free-flight point, never a request to engage.
 const listen=!active&&!startEasy&&startArea==null&&(title&&!story?watch?.lead():live?.watch?live:null)
 // In free flight, leave the suggested story on the chart as a star.
 // A chosen assignment or a route in progress keeps its own selection.
 let exploring=inAir&&!active&&story!=null&&live?.chapter===story.chapter
 let selected=listen||exploring?null:title?startArea??openingSelection:current?.[0]??live?.index??null
 let filter=startEasy?1:black.has(selected)?4:0
 const byTier=tiers.map(()=>[]),ratings=new Map()
 const origin=active?.path.stops.at(-1)||start
 let mark=listen?.site||(selected==null?{x:origin.x,y:origin.y}:sites[selected])
 const available=()=>category==='local'&&!filter
 const station=()=>!exploring&&available()&&selected==null?posts.find(p=>p.site.x===mark.x&&p.site.y===mark.y):null
 let path=null
 const shown=()=>byTier[filter]
 const pool=new Map(),alternate={quick:new Map(),search:new Map()}
 const layers=[['local','city','Local calls'],['quick','target','Quick strike'],['search','chart','Search & destroy']]
 let category=live?.chapter?'local':live?.order?.op?'search':live?.order?.profile?'quick':'local'
 if(category!=='local')alternate[category].set(live.index,live.order)
 // The random title panorama may carry a legacy defence order. A marked
 // assignment comes from the same resolver as the pin in free flight.
 if(!inAir&&!game.site.order?.black&&!game.site.order?.profile&&!G.hunts.sites[game.siteIndex])pool.set(game.siteIndex,game.posts.muster(game.siteIndex,game.site.order))
 const label=title?'Flight map':'World map'
 const mini=(act,glyph,name)=>`<button type="button" data-pc="${act}" aria-label="${name}" title="${name}">${glyph}</button>`
 modal.setAttribute('aria-label',label)
 modal.innerHTML=`<style>${css}</style><div class="pc-top">
  <div class="pc-title">${icon('chart',33)}<div><div class="pc-k">Rauma &nbsp;/&nbsp; ${inAir?'OH-CAD':'Open World'}</div><h2>${label}</h2></div></div>
  <div class="pc-mode" role="group" aria-label="Difficulty">${tiers.map((name,i)=>`<button type="button" data-tier="${i}" style="--level:${G.orders.colors[i]}">${name}<span class="pc-count"></span></button>`).join('')}</div>
  <div class="pc-tools"><span class="pc-k">${game.hangar.bank.data.credits.toLocaleString('en-US')} CR</span><button type="button" data-act="back" title="Close map (M or Esc)" aria-label="Close map">${icon('close',17)}</button></div>
 </div>
 <div class="pc-main">
  <div class="pc-sheet">
   <div class="pc-layers" role="group" aria-label="Task type">${layers.map(([id,glyph,label])=>`<button type="button" data-layer="${id}">${icon(glyph,18)}${label}</button>`).join('')}</div>
  <div class="pc-area" tabindex="0" role="group" aria-label="Map of Rauma. Use arrow keys to pan and plus or minus to zoom. Press Space to mark the centre.">
   <canvas aria-hidden="true"></canvas><div class="pc-markers"></div>
   <div class="pc-mini">${mini('centre',icon('target',17),'Centre on '+(inAir?'current orbit':'start'))}${mini('fit',icon('expand',16),'Show all locations')}${mini('out','−','Zoom out')}${mini('in','+','Zoom in')}</div>
  </div></div>
  <div class="pc-side">
   <div class="pc-pick">
    <div class="pc-locations"><select id="pc-place" aria-label="Choose a location"></select><span aria-hidden="true">Locations ${icon('right',15)}</span></div>
    ${mini('prev',icon('left',16),'Previous location')}${mini('next',icon('right',16),'Next location')}
   </div>
   <div class="pc-summary" aria-live="polite" aria-atomic="true"><div class="pc-k"></div><h3></h3><p></p><div class="pc-via"></div></div>
   <div class="pc-stats"></div>
   <div class="pc-actions">
    <button class="pc-main-btn" type="button" data-pc="go"></button>
    <button class="pc-alt flight" type="button" data-pc="listen" hidden>Radio check</button>
   </div>
   <div class="pc-rail"><span></span><button type="button" data-act="chart-stop" ${active?'':'hidden'}>Hold here</button></div>
  </div>
 </div>
 <div class="pc-bottom"><div class="pc-legend">${posts.length?'<span class="pc-radio">Radio check</span>':''}${story?'<span class="pc-star">'+G.orders.marker('story',0)+' Story</span>':''}<span><i class="levels"></i>Calls</span><span><i class="cyan"></i>Free flight</span>${inAir?'<span>✈ &nbsp;OH-CAD</span>':''}</div>
  <span class="pc-tip">Select a mission or a destination &nbsp; / &nbsp; Drag to pan · Scroll to zoom</span></div>`
 const $=s=>modal.querySelector(s),btn=id=>$('[data-pc='+id+']')
 const area=$('.pc-area'),canvas=$('canvas'),layer=$('.pc-markers'),picker=$('#pc-place')
 const cx0=(bounds.west+bounds.east)/2,cy0=(bounds.south+bounds.north)/2
 const plane=inAir?game.handling.orbit().clone():null
 const c=canvas.getContext('2d',{alpha:false})
 const layerMap=document.createElement('canvas'),pins=new Map()
 layerMap.width=0
 let W=0,H=0,ratio=1,cx=cx0,cy=cy0,zoom=1,scale=1,fitScale=1
 let token=0,closed=false,hover=null,first=true
 const fit=(x,y)=>[W*.5+(x-cx)*scale,H*.5-(y-cy)*scale]
 const project=p=>fit(p.x,p.y)
 const unproject=(x,y)=>({x:cx+(x-W*.5)/scale,y:cy-(y-H*.5)/scale})
 function order(index){
  if(black.has(index))return black.get(index).order
  if(episodes.has(index))return episodes.get(index).order
  if(category!=='local'){
   const choices=alternate[category]
   if(!choices.has(index))choices.set(index,G.hunts.plan(game,index,category))
   return choices.get(index)
  }
  if(inAir)return patrol.call(index).order
  if(!pool.has(index))pool.set(index,game.posts.muster(index))
  return pool.get(index)
 }
 const nearest=(p,choices=shown())=>choices.reduce((i,j)=>{
  const d=k=>hypot(sites[k].x-p.x,sites[k].y-p.y)
  return i==null||d(i)>d(j)?j:i
 },null)
 function list(){
  // A location can offer a difficult defence and an easy strike. Rate the
  // resolved assignment, not the number of shelters at that address.
  ratings.clear()
  for(const bucket of byTier)bucket.length=0
  for(let i=0;i<physical;i++)ratings.set(i,G.orders.difficulty(order(i),sites[i].goals.length))
  if(category==='local'){
   for(const i of black.keys())ratings.set(i,4)
   for(const [key,e] of episodes)ratings.set(key,Math.min(3,G.campaign.tier(e.chapter)))
  }
  for(const [i,n] of ratings){
   byTier[0].push(i)
   byTier[n].push(i)
  }
  if(!shown().length)filter=0
  for(const node of modal.querySelectorAll('[data-layer]'))node.setAttribute('aria-pressed',String(node.dataset.layer===category))
  for(const node of modal.querySelectorAll('[data-tier]')){
   const n=Number(node.dataset.tier)
   node.setAttribute('aria-pressed',String(n===filter))
   const count=n===4?black.size:byTier[n].length
   node.querySelector('.pc-count').textContent=count
   node.disabled=!count
  }
  const options=shown().map(i=>{
   const episode=episodes.get(i)
   const raid=black.get(i)?.spec
   if(raid)return new Option('Black '+raid.id.slice(1)+' · '+raid.name+' · '+sites[i].location+(cleared.includes(raid.id)?'  ✓':''),i)
   const name=episode?(episode.chapter.leadNo?'⌕ The Passenger ':episode.chapter.side?'Crew call ':'★ Story ')+episode.number+' · '+episode.chapter.title:sites[i].location+(category==='search'?'':'  ·  '+order(i).name)
   return new Option(name+'  ·  '+tiers[ratings.get(i)],i)
  })
  const none=new Option(title?'Custom start':'Free flight','')
  none.disabled=true;picker.replaceChildren(none)
  if(available()&&posts.length){
   const log=document.createElement('optgroup')
   log.label='Shore watch · Optional radio checks'
   for(const p of posts)log.append(new Option(p.site.location.split(' · ')[0]+' · '+p.title,p.id))
   picker.append(log)
  }
  picker.append(...options)
  const legend=$('.pc-radio')
  if(legend)legend.hidden=!available()
  if(watch?.stage===12)$('.pc-tip').textContent='Shore watch · '+watch.heard.size+' / '+watch.posts.length+' on the air'
  layer.replaceChildren();pins.clear();hover=null
  for(const i of shown()){
   const pin=document.createElement('button')
   pin.type='button'
   if(i===star){pin.className='pc-story';pin.dataset.story=story.chapter.id}
   else{
    const e=episodes.get(i)
    if(e){pin.className=e.chapter.leadNo?'pc-request pc-case':'pc-request';pin.dataset.request=e.chapter.id}
    else if(black.has(i)){pin.className='pc-black';pin.dataset.black=black.get(i).spec.id}
    else pin.dataset.sector=i
    pin.dataset.rating=ratings.get(i)
    pin.style.setProperty('--level',G.orders.colors[ratings.get(i)])
   }
   if(available()&&posts.some(p=>p.index===i))pin.classList.add('pc-watch')
   pin.innerHTML='<b></b>'
   pin.onpointerenter=e=>{if(e.pointerType==='mouse'&&!drag){hover=i;queue()}}
   pin.onpointerleave=()=>{if(hover===i){hover=null;queue()}}
   pin.onfocus=()=>{hover=i;queue()}
   pin.onblur=()=>{if(hover===i){hover=null;queue()}}
   pin.onclick=e=>{if(!e.detail||!dragged)pick(i)}
   pins.set(i,pin);layer.append(pin)
  }
 }
 function continuing(){
  if(!active)return false
  if(live?.order?.black)return black.get(selected)?.order===live.order
  if(active.mission)return live.chapter?episodes.get(selected)?.chapter===live.chapter:selected===live.index&&order(selected)===live.order
  return selected==null&&hypot(mark.x-origin.x,mark.y-origin.y)<1
 }
 function update(){
  const episode=episodes.get(selected),chapter=episode?.chapter
  const side=$('.pc-side')
  const contract=black.get(selected)?.spec,done=cleared.includes(contract?.id)
  side.classList.toggle('pc-black',!!contract)
  side.classList.toggle('pc-story',selected===star)
  side.classList.toggle('pc-case',!!chapter?.leadNo)
  const target=selected!=null,site=target?sites[selected]:null,o=target?order(selected):null
  const tier=site?.goals.length||1,rating=ratings.get(selected)
  side.style.setProperty('--level',G.orders.colors[rating||0])
  path=inAir?course(start,[mark]):null
  const radio=station(),alternateRadio=available()&&posts.find(p=>p.index===selected)
  side.classList.toggle('pc-watch',!!radio)
  picker.value=radio?radio.id:target?selected:''
  const op=o?.op,steps=op?.stops.slice(op.step)||[]
  for(const [i,pin] of pins){
   pin.setAttribute('aria-pressed',String(i===selected))
   if(i===star){
    if(!pin.dataset.icon){
     pin.firstElementChild.innerHTML=G.orders.marker('story',0)
     pin.dataset.icon='story'
     pin.dataset.task='Story '+story.number+' · '+story.chapter.title
     pin.setAttribute('aria-label',pin.dataset.task+' · '+story.site.location)
    }
    continue
   }
   const step=steps.indexOf(i)
   const follow=step>0,seq=follow?op.step+step:0
   const task=order(i),request=episodes.get(i),role=request?.chapter.leadNo?'passenger':request?'crewCall':follow?op.roles[seq]:task.profile||task.mode
   const label=request?(request.chapter.leadNo?'The Passenger · ':'Crew call · ')+request.chapter.title:follow?G.hunts.legName(op,seq):task.name
   pin.classList.toggle('pc-leg',follow)
   if(follow)pin.dataset.leg=seq+1
   else delete pin.dataset.leg
   if(pin.dataset.icon!==role){
    pin.firstElementChild.innerHTML=G.orders.marker(role,ratings.get(i))
    pin.dataset.icon=role
   }
   pin.dataset.task=(follow?'Stop '+(seq+1)+' · ':'')+label
   pin.setAttribute('aria-label',sites[i].location+' · '+tiers[ratings.get(i)]+' · '+pin.dataset.task)
  }
  const stats=(...fields)=>$('.pc-stats').innerHTML=fields.map(([k,t])=>`<div><div class="pc-k">${k}</div><strong>${t}</strong></div>`).join('')
  if(exploring){
   const count=group=>group.filter(i=>i!==star).length
   $('.pc-summary').classList.add('free')
   $('.pc-summary .pc-k').textContent='Side missions · Free flight'
   $('.pc-summary h3').textContent='Explore Rauma'
   $('.pc-summary p').textContent='Pick a coloured marker to see the mission and its pay. Earn credits for upgrades, or choose open ground to fly there freely.'
   $('.pc-via').textContent='Pick a marker for a mission or open ground to fly.'
   stats(['Side calls',count(shown())],['Easy',count(byTier[1])],['4 kills','+1 CR'])
   const go=btn('go')
   go.innerHTML=icon('target',18)+'Preview nearby mission'
   go.classList.add('free')
   btn('listen').hidden=true
   $('.pc-rail span').textContent='★ Story '+story.number+' · '+story.chapter.title
   queue();return
  }
  const pay=chapter?episode.pay:op?G.hunts.amount(op,op.step):o?G.hangar.quote(null,null,tier,o):0
  const count=site?.goals.reduce((n,g)=>n+g[4],0)
  const heading=radio?.site.location.split(' · ')[0]||chapter?.title||site?.location||(title?'Starting point':path.length<1?'Current orbit':'Destination')
  const itinerary=steps.slice(1).map(i=>sites[i].location.split(' · ')[0])
  const intro=category==='search'?'Choose a start point. Follow the sightings across two to four sectors. Each sector pays on completion.':
   category==='quick'?'Choose a short attack. Seal a vent, scatter a pack or take down a Big Boy. No shelter to defend.':''
  const note=radio?radio.hint+' Circle here for '+G.watch.hold+' seconds to log the reply.':chapter?site.location+' · '+site.order.text:op?o.name+'. '+(itinerary.length?'Then fly to '+itinerary.join(' → ')+'. ':'')+'Each sector pays separately.':
   (site?.post&&o&&!o.profile?site.post.note+(site.post.empty?'':' '+o.text):o?.text)||
   intro||(title?'Start here and fly freely. Nearby crews will call for help.':(path.length<1?'Select a destination on the map.':'The pilot will circle this point on arrival.'))
  $('.pc-summary').classList.toggle('free',!target)
  $('.pc-summary .pc-k').textContent=contract?'Black '+contract.id.slice(1)+'   /   '+contract.name:radio?'Shore watch · Optional':chapter?(chapter.leadNo?'The Passenger '+episode.number+' / 06':chapter.side?'Crew call '+episode.number+' · '+tiers[rating]:'Story '+episode.number+' / '+G.manifest.main.length)+'  ·  '+site.order.name:target?tiers[rating]+'   /   '+(op?'Search & destroy':o.name):'Free flight'
  $('.pc-summary h3').textContent=heading
  $('.pc-summary p').textContent=note
  $('.pc-via').textContent=radio?'Orbit for '+G.watch.hold+' s to log the reply':chapter?site.location:itinerary.length?'→ '+itinerary.join(' → '):''
  if(contract){
   const c=G.hangar.charges[contract.kit]
   if(done)$('.pc-via').textContent='✓ Cleared · Repeat for flight pay'
   else if(c){
    const owned=game.hangar.bank.owned(contract.kit)
    $('.pc-via').innerHTML=G.awards.art(c.tile)+'<span>First win · '+c.name+' sonic charge'+(owned?' owned · +'+contract.salvage+' CR in parts':'')+'</span>'
   }
   stats(['Waves',contract.profile.ranks.length],['Infected',contract.profile.strength],['Win','+'+pay+' CR'])
  }
  else if(radio)stats(inAir?['Distance',range(path.length)]:['Local time',game.site.time],['Listen',G.watch.hold+' s'],['Logged',watch.heard.size+' / '+watch.posts.length])
  else if(chapter)stats(inAir?['Distance',range(path.length)]:[chapter.side?'Call':'Story',site.time],o.lesson?[o.metric,o.goal]:['Waves',site.profile.ranks.length],['Win','+'+pay+' CR'])
  else if(op)stats([op.step?'Sector':'Sectors',op.step?(op.step+1)+' / '+op.stops.length:op.stops.length],[op.step?'Next stop':'First stop','+'+G.hangar.quote(null,null,tier,o)+' CR'],[op.step?'Remaining':'Route','+'+pay+' CR'])
  else if(title&&o?.offense)stats([o.metric,o.n],['Pace','Open'],['Win','+'+pay+' CR'])
  else if(title&&target)stats(['Shelters',tier],['People',count],['Win','+'+pay+' CR'])
  else if(title)stats(['Season',game.site.season],['Local time',game.site.time],['4 kills','+1 CR'])
  else stats(['Distance',range(path.length)],['Flight',(path.length<1?'0':Math.ceil(path.duration))+' s'],target?['Win','+'+pay+' CR']:['4 kills','+1 CR'])
  const go=btn('go')
  const resume=continuing(),here=radio&&inAir&&!active&&path.length<=G.watch.range
  go.innerHTML=icon('launch',18)+(resume?'Resume flight':radio?(here?'Resume patrol':title?'Start at station':'Fly to station'):chapter?(inAir&&path?.length>=10?'Fly to briefing':'Open briefing'):target?'Accept tasking':title?'Start here':'Fly here')
  go.disabled=!!(!resume&&!radio&&inAir&&!target&&path.length<1)
  go.classList.toggle('free',!target)
  btn('listen').hidden=!alternateRadio||resume||!target
  $('.pc-rail span').textContent=radio?'Free flight · No combat required':chapter?G.campaign.dateline(site.date)+' · '+site.time+' · '+site.weather:o?.offense?o.brief:target?(title?'Hold through '+(tier+2)+' waves':tier+' shelter'+(tier>1?'s':'')+'  ·  '+count+' people'):title?'Choose a point to start flying.':coords(mark)
  if(contract){
   const rail=$('.pc-rail span'),task=o.mode==='hold'?'Keep one shelter standing':o.text.split('.')[0]
   rail.innerHTML=`<span class="pc-full">${tier} shelters · ${count} people · +25 CR for no losses</span><span class="pc-compact">${task} · ${count} people</span>`
  }
  queue()
 }
 function apply(listenOnly=false){
  if(exploring){
   // Preview a regular local call, preferring an easy one. Only the next
   // explicit acceptance can dispatch the aircraft.
   const local=i=>i<physical
   return pick(nearest(start,byTier[1].filter(local))??nearest(start,shown().filter(local)))
  }
  if(listenOnly){
   const post=available()&&posts.find(p=>p.index===selected)
   if(!post||continuing())return
   return game.action('chart-apply',{mark:post.site,index:selected,order:title?game.posts.muster(selected):patrol.call(selected).order,call:null})
  }
  if(station()&&inAir&&!active&&path.length<=G.watch.range)return game.action('chart')
  if(continuing())return game.action('chart-resume')
  if(black.has(selected)){
   const {index,order}=black.get(selected)
   return game.action('chart-apply',{mark,index,order,call:index})
  }
  if(episodes.has(selected))return game.action('chart-apply',{chapter:episodes.get(selected).chapter})
  if(selected==null){
   // A free destination needs a physical sector even if the nearest pin is a story.
   const i=game.sites.reduce((best,p,j)=>p.x===mark.x&&p.y===mark.y||hypot(p.x-mark.x,p.y-mark.y)<hypot(sites[best].x-mark.x,sites[best].y-mark.y)?j:best,0)
   if(!btn('go').disabled)game.action('chart-apply',{mark,index:i,order:title?game.posts.muster(i):patrol.call(i).order,call:null})
   return
  }
  game.action('chart-apply',{mark,index:selected,order:order(selected),call:selected})
 }
 function pick(i){
  if(!shown().includes(i))return
  exploring=false;selected=i;mark=sites[i];hover=null
  const [u,v]=project(mark)
  if(u<44||u>W-44||v<42||v>H-42){cx=mark.x;cy=mark.y}
  update()
 }
 function point(p){
  if(!inside(p)){
   $('.pc-rail span').textContent='Choose a spot inside the survey.'
   return
  }
  exploring=false;selected=null;mark=p;hover=null;update()
 }
 function step(n){
  const avail=shown()
  const j=selected==null?(n>0?-1:0):avail.indexOf(selected)
  pick(avail[(j+avail.length+n)%avail.length])
 }

 // Rasterize the survey once per visit. Pointer motion can then pan
 // without reading back all map pixels and tracing streets again.
 function bake(){
  const q=W>1650?.32:W>640?.24:.17
  layerMap.width=round(9000*q);layerMap.height=round(5200*q)
  const base=layerMap.getContext('2d',{alpha:false,willReadFrequently:true})
  const xy=(x,y)=>[(x+4900)*q,(2800-y)*q]
  G.chart.basemap(game,base,layerMap.width,layerMap.height,xy,cx0,cy0,q,2)
 }
 function line(x1,y1,x2,y2){
  c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()
 }
 function circle(x,y,r,fill=false){
  c.beginPath();c.arc(x,y,r,0,TAU);fill?c.fill():c.stroke()
 }
 function resize(){
  W=area.clientWidth;H=area.clientHeight
  if(!W||!H)return
  ratio=min(2,window.devicePixelRatio||1,Math.sqrt(6000000/(W*H)))
  canvas.width=round(W*ratio);canvas.height=round(H*ratio)
  fitScale=min(max(100,W-52)/9000,max(95,H-44)/5200)
  if(first){
   first=false
   if(H>W*.95){
    // Use the available height on portrait displays. A single tap on
    // the fit control still shows the whole coast.
    zoom=min(2.7,H/(fitScale*5700))
    cx=mark.x;cy=mark.y
   }
  }
  queue()
 }
 function boundsCheck(){
  scale=fitScale*zoom
  const mx=max(0,(8936-W/scale)*.5+43/scale),my=max(0,(5136-H/scale)*.5+43/scale)
  cx=clamp(cx,cx0-mx,cx0+mx);cy=clamp(cy,cy0-my,cy0+my)
 }
 function draw(){
  token=0
  if(closed||!W||!H)return
  boundsCheck()
  if(!layerMap.width)bake()
  c.setTransform(ratio,0,0,ratio,0,0)
  c.fillStyle='#061621';c.fillRect(0,0,W,H)
  const [x0,y0]=fit(-4900,2800)
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='medium'
  c.drawImage(layerMap,x0,y0,9000*scale,5200*scale)
  const tone=c.createRadialGradient(W/2,H/2,1,W/2,H/2,max(W,H)*.71)
  tone.addColorStop(0,'#5d9b8913');tone.addColorStop(.7,'#06101912');tone.addColorStop(1,'#020a1499')
  c.fillStyle=tone;c.fillRect(0,0,W,H)
  const unit=scale<.066?2000:scale<.19?1000:scale<.39?500:250
  c.lineWidth=.6;c.strokeStyle='#a5d8d929';c.fillStyle='#9ec4d19e'
  for(let x=fit(0,0)[0]%(unit*scale);x<W;x+=unit*scale){
   line(x,0,x,H)
   for(let y=fit(0,0)[1]%(unit*scale);y<H;y+=unit*scale){
    c.fillRect(x-2,y-.5,4,1);c.fillRect(x-.5,y-2,1,4)
   }
  }
  for(let y=fit(0,0)[1]%(unit*scale);y<H;y+=unit*scale)line(0,y,W,y)
  const poses=shown().map(i=>{const [u,v]=project(sites[i]);return {i,u,v}})
  // Use the rendered controls, compass and scale as exclusion zones for
  // both tap targets and the label, especially in short landscape views.
  let bar=unit
  while(bar*scale>min(.26*W,146))bar/=2
  const mini=$('.pc-mini'),left=mini.offsetLeft-3,top=mini.offsetTop-3
  const reserved=(x,y,w,h)=>x-w<48&&y-h<53||x-w<24+max(54,bar*scale)&&y+h>H-37||x+w>left&&y+h>top
  poses.sort((p,q)=>Number(q.i===star)-Number(p.i===star))
  const {done:projected,tap,dot}=markers(poses,W,H,reserved)
  layer.style.setProperty('--tap',tap+'px')
  layer.style.setProperty('--dot',dot+'px')
  const hot=hover??selected
  c.fillStyle='#c1e0d9b0';c.font='600 10px Menlo,monospace';c.textAlign='center'
  const occupied=[]
  for(const [x,y,name] of names){
   const [u,v]=fit(x,y)
   if(u<44||u>W-45||v<42||v>H-42||reserved(u,v,48,8))continue
   if(projected.some(p=>Math.abs(p.x-u)<63&&Math.abs(p.y-v)<24)||occupied.some(([a,b])=>Math.abs(a-u)<103&&Math.abs(b-v)<18))continue
   c.fillText(name,u,v);occupied.push([u,v])
  }
  const [x,y]=project(start)
  if(inAir){
   const [a,b]=project(plane)
   c.strokeStyle='#95e7e89a';c.lineWidth=1;c.setLineDash([4,4]);circle(x,y,hypot(x-a,y-b));line(x,y,a,b);c.setLineDash([])
   c.save();c.translate(a,b);c.rotate(Math.PI*.5-patrol.heading)
   c.fillStyle=ice;c.lineWidth=2;c.strokeStyle=ink
   c.beginPath()
   // Same nose direction as the outside camera, in north-up map space.
   for(const [u,v] of [[0,-14],[2,-10],[2,-3],[13,1],[13,4],[2,2],[1,8],[5,10],[5,12],[0,11],[-5,12],[-5,10],[-1,8],[-2,2],[-13,4],[-13,1],[-2,-3],[-2,-10]])c.lineTo(u,v)
   c.closePath();c.stroke();c.fill();c.restore()
   c.lineWidth=2;c.strokeStyle=ice;c.fillStyle=ink;circle(x,y,5,true);circle(x,y,5)
  }
  if(path){
   c.lineJoin='round';c.lineCap='round'
   c.beginPath();for(const p of path.points)c.lineTo(...project(p))
   c.strokeStyle='#06131eb5';c.lineWidth=4;c.stroke()
   c.lineWidth=2;c.strokeStyle=selected===star?'#d3b4ff':selected==null?ice:gold;c.setLineDash([7,5]);c.stroke();c.setLineDash([])
   c.lineCap='butt'
  }
  if(category==='search'&&selected!=null&&selected!==star){
   const op=order(selected).op
   c.save();c.lineJoin='round'
   c.beginPath()
   for(const i of op.stops.slice(op.step)){
    const pos=projected.find(q=>q.i===i)
    if(pos)c.lineTo(pos.x,pos.y)
    else c.lineTo(...project(sites[i]))
   }
   c.strokeStyle=ink;c.lineWidth=4;c.stroke()
   c.strokeStyle=ice;c.lineWidth=2;c.setLineDash([6,4]);c.stroke()
   c.restore()
  }
  if(selected==null){
   const [u,v]=project(mark)
   c.save();c.translate(u,v);c.rotate(PI/4)
   c.fillStyle='#102c32';c.strokeStyle=ice;c.lineWidth=2
   c.fillRect(-8,-8,16,16);c.strokeRect(-8,-8,16,16);c.fillStyle=ice;circle(0,0,2,true);c.restore()
  }
  for(const p of poses){
   const pin=pins.get(p.i),pos=projected.find(q=>q.i===p.i)
   pin.hidden=!pos
   if(!pos)continue
   const {x,y,u,v}=pos
   if(hypot(x-u,y-v)>8){
    const tint=p.i===star?'#d3b4ff':G.orders.colors[ratings.get(p.i)]
    c.strokeStyle=tint+(p.i===hot?'eb':'61');c.lineWidth=1
    line(x,y,u,v);c.fillStyle=tint;circle(u,v,1.8,true)
   }
   pin.style.left=x+'px';pin.style.top=y+'px'
  }
  const target=projected.find(p=>p.i===hot)
  let label=target?sites[target.i].location+(target.i===hover?'  ·  '+pins.get(target.i).dataset.task:''):selected==null?station()?.site.location.split(' · ')[0]||(inAir?(path.length<1?'Current orbit':'Destination'):'Start here'):null
  if(label){
   const [u,v]=target?[target.x,target.y]:project(mark)
   c.font='600 13px -apple-system, Helvetica, Arial'
   if(u>0&&u<W&&v>0&&v<H){
    const w=min(W-14,c.measureText(label).width+18),a=clamp(u,w/2+6,W-w/2-6)
    const free=h=>h>=15&&h<H-15&&!reserved(a,h,w/2,14)&&projected.every(p=>Math.abs(p.x-a)>w/2+14||Math.abs(p.y-h)>28)
    const h=[v-38,v+38,v-65,v+65].find(free)
    if(h!=null){
     c.fillStyle='#05121bee';c.fillRect(a-w/2,h-13,w,25);c.fillStyle=target?.i===star?'#e1ccff':target?'#ffdeac':ice
     c.fillText(label,a,h+4,w-10)
    }
   }
  }
  c.save();c.translate(28,33);c.fillStyle='#f2f0db'
  c.font='bold 11px Menlo,monospace';c.fillText('N',0,-10)
  c.beginPath();c.moveTo(0,-5);c.lineTo(6,14);c.lineTo(0,10);c.lineTo(-6,14);c.closePath();c.fill();c.restore()
  c.fillStyle='#daebe4';c.font='600 10px Menlo,monospace';c.textAlign='left'
  c.fillText(range(bar),16,H-24)
  c.strokeStyle='#daebe4';c.lineWidth=1.4
  line(16,H-15,16+bar*scale,H-15);line(16,H-20,16,H-15);line(16+bar*scale,H-20,16+bar*scale,H-15)
  if(area.matches(':focus-visible')){
   c.lineWidth=1;c.strokeStyle='#fff9';line(W/2-7,H/2,W/2+7,H/2);line(W/2,H/2-7,W/2,H/2+7)
  }
  btn('out').disabled=zoom<=1;btn('in').disabled=zoom>=8
 }
 function queue(){if(!token&&!closed)token=requestAnimationFrame(draw)}

 function magnify(f,x=W*.5,y=H*.5){
  const p=unproject(x,y)
  zoom=clamp(zoom*f,1,8)
  const q=fitScale*zoom
  cx=p.x-(x-W*.5)/q;cy=p.y+(y-H*.5)/q
  boundsCheck();queue()
 }
 function command(id){
  if(id==='go'||id==='listen')return apply(id==='listen')
  if(id==='prev'||id==='next')return step(id==='next'?1:-1)
  if(id==='in'||id==='out')return magnify(id==='in'?1.5:1/1.5)
  if(id==='fit'){zoom=1;cx=cx0;cy=cy0}
  if(id==='centre'){zoom=max(zoom,2.4);cx=start.x;cy=start.y}
  boundsCheck();queue()
 }
 function key(k,repeat){
  if(k==='+'||k==='-')magnify(k==='+'?1.32:1/1.32)
  else if(k===' '&&!repeat)point({x:cx,y:cy})
  else if(k==='enter'&&!repeat)apply(false)
  else if(k==='r'&&!repeat)command('centre')
  else if(k.startsWith('arrow')){
   cx+=((k==='arrowright')-(k==='arrowleft'))*54/scale
   cy+=((k==='arrowup')-(k==='arrowdown'))*54/scale
   boundsCheck();queue()
  }
 }
 const fingers=new Map()
 let drag=null,dragged=false
 const pos=e=>{
  const r=area.getBoundingClientRect()
  return {x:e.clientX-r.left,y:e.clientY-r.top}
 }
 function grip(){
  const [a,b]=[...fingers.values()]
  return !b?{...a,d:0}:{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:max(7,hypot(a.x-b.x,a.y-b.y))}
 }
 area.onwheel=e=>{
  e.preventDefault();e.stopPropagation()
  const {x,y}=pos(e)
  magnify(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?.06:.0022),-.55,.55)),x,y)
 }
 area.onpointerdown=e=>{
  if(e.button!==0||e.target.closest('.pc-mini'))return
  const pin=e.target.closest('button')
  ;(pin||area).setPointerCapture(e.pointerId)
  fingers.set(e.pointerId,pos(e))
  dragged=fingers.size>1
  drag={...grip(),cx,cy,scale,zoom,pin}
 }
 area.onpointermove=e=>{
  if(!fingers.has(e.pointerId)||!drag)return
  fingers.set(e.pointerId,pos(e))
  const p=grip()
  if(!dragged&&hypot(p.x-drag.x,p.y-drag.y)<6)return
  dragged=true;hover=null;area.classList.add('moving')
  if(drag.d&&p.d)zoom=clamp(drag.zoom*p.d/drag.d,1,8)
  cx=drag.cx+(drag.x-W*.5)/drag.scale-(p.x-W*.5)/(fitScale*zoom)
  cy=drag.cy-(drag.y-H*.5)/drag.scale+(p.y-H*.5)/(fitScale*zoom)
  boundsCheck();queue()
 }
 const release=e=>{
  if(!fingers.delete(e.pointerId))return
  if(!dragged&&!drag?.pin&&e.type==='pointerup'){
   const {x,y}=pos(e)
   if(x>=0&&y>=0&&x<=W&&y<=H)point(unproject(x,y))
  }
  drag=fingers.size?{...grip(),cx,cy,scale,zoom}:null
  if(!drag)area.classList.remove('moving')
 }
 area.onpointerup=area.onpointercancel=area.onlostpointercapture=release
 area.onfocus=area.onblur=queue
 picker.onchange=()=>{
  const p=posts.find(p=>p.id===picker.value)
  if(p){
   cx=p.site.x;cy=p.site.y;point(p.site)
  }else pick(Number(picker.value))
 }
 function filterCalls(layer,n){
  category=layer;filter=n===4&&layer!=='local'?0:n;list()
  if(filter===4&&!shown().includes(selected)){
   pick(shown().find(i=>!cleared.includes(black.get(i).spec.id))??shown()[0])
   return
  }
  if(selected==null&&category==='local'&&!filter)update()
  else if(selected!=null&&shown().includes(selected))update()
  else pick(exploring?nearest(mark,shown().filter(i=>i!==star))??nearest(mark):nearest(mark))
  queue()
 }
 for(const b of modal.querySelectorAll('[data-layer]'))b.onclick=()=>filterCalls(b.dataset.layer,filter)
 for(const b of modal.querySelectorAll('[data-tier]'))b.onclick=()=>filterCalls(b.dataset.tier==='4'?'local':category,Number(b.dataset.tier))
 for(const b of modal.querySelectorAll('[data-pc]'))b.onclick=()=>command(b.dataset.pc)
 list();if(selected!=null&&!shown().includes(selected)){selected=nearest(mark);mark=sites[selected]}
 update();resize()
 const resizeWatch=new ResizeObserver(resize);resizeWatch.observe(area)
 area.focus({preventScroll:true})
 return {key,close(){
  closed=true;resizeWatch.disconnect()
  cancelAnimationFrame(token);token=0;fingers.clear()
  canvas.width=canvas.height=layerMap.width=layerMap.height=1
 }}
}
G.flightMap=flightMap
})(window.Nightfall ||= {})
