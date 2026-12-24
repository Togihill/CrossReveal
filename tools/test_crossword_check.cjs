const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const dir=path.join(__dirname,'..');
const polish=fs.readFileSync(path.join(dir,'crossreveal-polish.js'),'utf8');
const hintCode=polish.slice(polish.indexOf('/* Distinguish the optional crossword-check hint'),polish.indexOf('/* Spoiler-free share card:'));
assert(hintCode.includes('MutationObserver'));
for(const file of fs.readdirSync(dir).filter(f=>f.endsWith('.html'))){
 const html=fs.readFileSync(path.join(dir,file),'utf8');const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
 for(const script of scripts)new vm.Script(script);
 const script=scripts[0],data=vm.runInNewContext(html.match(/const data=(\[.*?\]);/s)[1]);
 const markMatch=html.match(/const marks=(\[.*?\]),target=['"]([^'"]+)['"]/s),marks=vm.runInNewContext(markMatch[1]),target=markMatch[2],solution={};
 for(const w of data)for(let j=0;j<w.w.length;j++)solution[(w.r+(w.d==='D'?j:0))+','+(w.c+(w.d==='A'?j:0))]=w.w[j];
 const used=new Set(),order=[...target].map(ch=>{const i=marks.findIndex((k,i)=>!used.has(i)&&solution[k]===ch);assert(i>=0);used.add(i);return i;});
 const key=html.match(/function save\(\)\{try\{localStorage.setItem\('([^']+)'/)[1],resultKey=html.match(/function finish\(\).*?localStorage.getItem\('([^']+)'/)[1];
 let doc;
 class E{
  constructor(tag='div'){this.tagName=tag;this.children=[];this.style={};this.dataset={};this.hidden=false;this.innerText='';this.textContent='';this.className='';this.value='';this.listeners={}}
  get classList(){return {contains:x=>this.className.split(' ').includes(x),toggle:(x,on)=>{const a=new Set(this.className.split(' '));if(on===undefined)on=!a.has(x);if(on)a.add(x);else a.delete(x);this.className=[...a].join(' ');return on},add:x=>{if(!this.className.split(' ').includes(x))this.className+=' '+x}}}
  append(...items){for(const e of items){e.parentElement=this;this.children.push(e)}}
  replaceChildren(...items){this.children=[];this.append(...items)}
  addEventListener(n,cb){this.listeners[n]=cb}
  setAttribute(){}
  select(){}
  matches(s){return s==='input'&&this.tagName==='input'}
  contains(e){return e===this||this.children.some(c=>c.contains(e))}
  focus(){doc.activeElement=this;this.listeners.focus?.()}
  blur(){doc.activeElement=doc.body}
  scrollIntoView(){this.scrolled=true}
 }
 const db=new Map(),records=[];const entry=data.find(w=>w.keys===undefined)||data[0];
 const wrongKey=Object.keys(solution).find(k=>!marks.includes(k))||Object.keys(solution)[0];
 const wrong=solution[wrongKey]==='Z'?'X':'Z';
 function boot(seed){
  db.set(key,JSON.stringify(seed));let els={},observers=[];
  doc={body:new E('body'),activeElement:null,hidden:false,getElementById:id=>els[id],createElement:tag=>new E(tag),querySelectorAll:s=>s==='.cell'?els.grid.children:s==='.clue'?[...els.across.children,...els.down.children]:[],addEventListener(){}};
  doc.activeElement=doc.body;
  for(const id of [...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]))els[id]=new E(id==='checkCrossword'?'button':'div');
  els.checkCrossword.hidden=true;
  els.game.style.display='none';els.finish.style.display='none';
  const context={MutationObserver:class{constructor(cb){observers.push(cb)} observe(){}},document:doc,window:{addEventListener(){},matchMedia(){return {matches:false}}},localStorage:{getItem:k=>db.get(k)||null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)},location:{search:'?play=1'},URLSearchParams,setInterval(){},CRDaily:{day:()=>'2027-01-31',record:(date,result)=>records.push(result)}};
  vm.runInNewContext(script,context);
  vm.runInNewContext(hintCode,context);
  els.flushHints=()=>observers.forEach(cb=>cb());
  return els;
 }
 function getCell(els,k){return els.grid.children.find(c=>c.dataset.key===k).children.find(c=>c.tagName==='input')}
 const initial={values:{...solution,[wrongKey]:wrong},order,elapsed:50,done:false,hintCount:2,revealed:{},legacy:false};
 const emptyKey=Object.keys(solution).find(k=>k!==wrongKey);
 let els=boot({...initial,values:{...initial.values,[emptyKey]:''}});
 els.check.onclick();assert(els.checkCrossword.hidden);assert.match(els.message.textContent,/Fill in every/);assert.equal(JSON.parse(db.get(key)).crosswordChecks,undefined);
 els=boot(initial);els.check.onclick();assert(!els.checkCrossword.hidden);assert.match(els.message.textContent,/another look/);
 assert(!els.grid.classList.contains('cr-check-word'));
 els.checkCrossword.onclick();els.flushHints();assert(els.checkCrossword.hidden);
 const saved=JSON.parse(db.get(key));assert.deepEqual(saved.values,initial.values);assert.equal(saved.crosswordChecks,1);assert.equal(saved.hintCount,2);
 const selected=els.grid.children.filter(c=>c.classList.contains('active')).map(c=>c.dataset.key);
 assert(selected.length>1&&selected.includes(wrongKey));assert.match(els.activeClue.textContent,/Check this word/);
 assert.equal(els.finish.style.display,'none');assert.equal(records.length,0);
 assert(els.grid.classList.contains('cr-check-word'));assert(els.activeClue.classList.contains('cr-check-word-clue'));
 assert(els.clueList.classList.contains('cr-check-word-list'));
 els.activeClue.onclick();els.flushHints();
 assert(els.grid.classList.contains('cr-check-word'));assert.match(els.activeClue.textContent,/Check this word$/);
 const other=[...els.across.children,...els.down.children].find(el=>!el.classList.contains('selected'));
 other.onclick();els.flushHints();
 assert(!els.grid.classList.contains('cr-check-word'));assert(!els.activeClue.classList.contains('cr-check-word-clue'));
 assert(!els.clueList.classList.contains('cr-check-word-list'));assert(!els.activeClue.textContent.includes('Check this word'));
 els.check.onclick();els.checkCrossword.onclick();els.flushHints();assert(els.grid.classList.contains('cr-check-word'));
 els.check.onclick();els.flushHints();assert(!els.grid.classList.contains('cr-check-word'));
 els=boot(saved);const cell=getCell(els,wrongKey);cell.value=solution[wrongKey];cell.listeners.input();els.check.onclick();
 assert.equal(els.finish.style.display,'block');const result=JSON.parse(db.get(resultKey));assert.equal(result.crosswordChecks,1);
 assert.equal(result.hints,2);assert.match(els.assistance.textContent,/Crossword checks: 1/);
 assert.equal(JSON.parse(db.get(key)).done,true);
 if(file.startsWith('daily-'))assert.equal(records[0].crosswordChecks,1);
 // Existing completed games can reopen without being assigned a fictional check.
 db.delete(resultKey);els=boot({...initial,values:solution,done:true});assert(!els.assistance.textContent.includes('Crossword checks'));
 assert.equal(JSON.parse(db.get(resultKey)).crosswordChecks,0);
}
console.log('74 puzzles passed: partial board, optional word-level hint, distinct styling and selection reset, no revealed letters, persistence, completion, daily records and old saves.');
