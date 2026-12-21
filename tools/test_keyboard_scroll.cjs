const vm=require('vm'),fs=require('fs'),assert=require('assert/strict');
const code=fs.readFileSync(__dirname+'/../keyboard-clue.js','utf8');
function scenario({reduced=false,blocked=false,manual=false,retarget=false,initialTop=310,stationary=false}={}){
 let time=0,seq=0,scroll=0,bar,active,step=0,refused=blocked,scrolls=[],frames=new Map(),timers=new Map(),listeners={},clue={textContent:'1 Down: Example'};
 const on=(n,fn)=>{(listeners[n]??=[]).push(fn)},emit=n=>(listeners[n]||[]).forEach(fn=>fn());
 const input=top=>({matches:()=>true,focus(){},getBoundingClientRect:()=>({top:top-scroll,bottom:top-scroll+30}),scrollIntoView(){scroll=top-160;}});
 active=input(initialTop);let other=input(470);
 const grid={contains:e=>e===active||e===other,querySelectorAll:()=>[active,other],addEventListener:(n,f)=>on('grid'+n,f)};
 const vv={height:844,width:390,scale:1,get pageTop(){return scroll},pageLeft:0,addEventListener:(n,f)=>on('v'+n,f)};
 const el=()=>({style:{},append(){},setAttribute(){},offsetHeight:42,offsetWidth:374,getBoundingClientRect(){let top=(parseFloat(this.style.top)||0)-scroll;return {top,bottom:top+42}}});
 const document={readyState:'complete',activeElement:active,getElementById:id=>id==='activeClue'?clue:id==='grid'?grid:null,head:{append(){}},body:{append(e){if(e.id==='crKeyboardClue')bar=e}},createElement:el,addEventListener:on,documentElement:{clientHeight:844},scrollingElement:{get scrollTop(){return scroll},set scrollTop(x){if(!refused)scroll=x}}};
 const window={visualViewport:vv,innerHeight:844,addEventListener:on,matchMedia:()=>({matches:reduced}),scrollBy:(x,y)=>{scrolls.push(y);if(!refused)scroll+=y;}};
 const context={document,window,performance:{now:()=>time},requestAnimationFrame:f=>{frames.set(++seq,f);return seq},cancelAnimationFrame:id=>frames.delete(id),setTimeout:(f,ms)=>{timers.set(++seq,{f,t:time+ms});return seq},clearTimeout:id=>timers.delete(id),MutationObserver:class{observe(){}}};
 vm.runInNewContext(code,context);
 function tick(t){time=t;for(const [id,v] of [...timers])if(v.t<=time){timers.delete(id);v.f()}let pending=[...frames];frames.clear();for(const [id,f] of pending)f(time)}
 tick(0);assert.equal(bar.style.display,'none');vv.height=400;emit('vresize');tick(16);assert.equal(bar.style.display,'flex');
 if(manual){tick(32);const n=scrolls.length;emit('touchmove');for(let t=48;t<800;t+=16)tick(t);assert.equal(scrolls.length,n);return}
 if(retarget){tick(32);document.activeElement=other;emit('focusin');}
 if(blocked){for(let t=32;t<800;t+=16){if(t>280)refused=false;tick(t)}}
 else for(let t=32;t<800;t+=16)tick(t);
 const cell=document.activeElement.getBoundingClientRect(),barRect=bar.getBoundingClientRect();
 assert(cell.top>=0 && cell.bottom<=barRect.top-4,JSON.stringify({cell,barRect,scrolls}));
 if(stationary){assert.equal(scrolls.length,0,'visible square must not scroll');assert.equal(scroll,0);return}
 if(!reduced&&!retarget&&!blocked){assert(scrolls.length>1,'expected eased steps');assert(Math.max(...scrolls.map(Math.abs))<Math.abs(scroll),'not a single jump')}
 if(reduced)assert.equal(scrolls.length,1);
}
for(const opts of [{},{reduced:true},{blocked:true},{manual:true},{retarget:true},{initialTop:290,stationary:true}])scenario(opts);
console.log('Viewport mock passed: eased scroll, reduced motion, blocked-scroll recovery, manual swipe cancellation, active-square changes, and visible-square stability.');
