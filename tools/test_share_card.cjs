const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const dir=path.join(__dirname,'..'),js=fs.readFileSync(path.join(dir,'crossreveal-polish.js'),'utf8');
const shareCode=js.slice(js.indexOf('/* Spoiler-free share card:'));
const url='https://togihill.github.io/CrossReveal/';
(async()=>{
 let tested=0;
 for(const file of fs.readdirSync(dir).filter(x=>x.endsWith('.html'))){
  const html=fs.readFileSync(path.join(dir,file),'utf8');
  const data=vm.runInNewContext(html.match(/const data=(\[.*?\]);/s)[1]);
  const markMatch=html.match(/const marks=(\[.*?\]),target=['"]([^'"]+)['"]/s);
  const marks=vm.runInNewContext(markMatch[1]),target=markMatch[2],keys=new Set();
  for(const w of data)for(let j=0;j<w.w.length;j++)keys.add((w.r+(w.d==='D'?j:0))+','+(w.c+(w.d==='A'?j:0)));
  const children=[...keys].map(k=>({dataset:{key:k},querySelector:s=>s==='input'?{get value(){throw Error('Share must not read letters')}}:null,classList:{contains:c=>c==='gold'&&marks.includes(k)}}));
  for(const mode of (file==='daily-2026-12-20.html'?['text','image','copy','cancel','image-failure']:['text'])){
   let payloads=[],copied,rects=[],labels=[],drawnColor;
   const share={},status={},finish={},canvas={getContext:()=>({
    set fillStyle(c){drawnColor=c},fillRect(){},beginPath(){},roundRect(...args){rects.push({args,color:drawnColor})},fill(){},fillText(t){labels.push(t)}
   }),toDataURL:()=>'data:image/png;base64,iVBORw0KGgo='};
   const document={
    getElementById:id=>({grid:{children},share,finish,shareStatus:status})[id],
    querySelector:()=>({textContent:html.match(/<div class="top"><b>(.*?)<\/b>/)?.[1]||''}),
    createElement:t=>{assert.equal(t,'canvas');return canvas}
   };
   const navigator={canShare:()=>['image','image-failure'].includes(mode),clipboard:{writeText:async t=>{copied=t}}};
   if(mode!=='copy')navigator.share=async payload=>{
    if(mode==='cancel')throw Object.assign(Error('Canceled'),{name:'AbortError'});
    if(mode==='image-failure'&&payload.files)throw Error('Unsupported');
    payloads.push(payload);
   };
   vm.runInNewContext(shareCode,{document,navigator,location:{pathname:'/CrossReveal/'+file},getComputedStyle:()=>({display:'block'}),File:class{constructor(parts,name,opts){this.name=name;this.type=opts.type}},atob,Uint8Array});
   await share.onclick();
   if(mode==='cancel'){assert.equal(payloads.length,0);assert.equal(copied,undefined);continue}
   if(mode==='image'){
    assert.equal(payloads[0].text,url);assert.equal(payloads[0].files[0].name,'crossreveal-24.png');assert.equal(payloads[0].files[0].type,'image/png');
    assert.equal(rects.length,keys.size);assert.equal(rects.filter(r=>r.color==='#EBC15F').length,marks.length);
    assert.equal(labels[0],'CrossReveal #24');assert.equal(labels[1],'Hard · Connection revealed!');
    continue;
   }
   const t=mode==='copy'?copied:payloads[0].text;
   assert(t.endsWith(url));assert(t.includes('Connection revealed!'));assert(!t.includes(target));assert(!/Time:|Hints:|Revealed letters:/.test(t));
   assert.equal([...t.matchAll(/🟨/gu)].length,marks.length);
   assert.equal([...t.matchAll(/🟦/gu)].length,keys.size-marks.length);
   const coords=[...keys].map(k=>k.split(',').map(Number)),r0=Math.min(...coords.map(c=>c[0])),c0=Math.min(...coords.map(c=>c[1]));
   const rows=t.split('\n').slice(1,-2).map(s=>[...s]);
   for(let r=0;r<rows.length;r++)for(let c=0;c<rows[r].length;c++){
    const k=(r+r0)+','+(c+c0);assert.equal(rows[r][c],marks.includes(k)?'🟨':keys.has(k)?'🟦':'⬜');
   }
   if(file==='daily-2026-12-20.html')assert(t.startsWith('CrossReveal #24\n'));
   if(file==='daily-2026-12-21.html')assert(t.startsWith('CrossReveal #25\n'));
  }
  tested++;
 }
 console.log(tested+' share patterns passed: coordinates, blue/gold counts, serials, no answer or stats, image drawing, text/clipboard fallback, cancellation.');
})().catch(e=>{console.error(e);process.exit(1)});
