const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const code=fs.readFileSync(__dirname+'/../daily.js','utf8').split('/* CrossReveal: keep')[0];
class El {
 constructor(tag='div'){this.tag=tag;this.children=[];this.style={};this.textContent='';this.hidden=false;this.classList={contains:x=>this.className===x};}
 append(...els){for(const e of els){e.parent=this;this.children.push(e)}}
 before(e){const p=this.parent;e.parent=p;p.children.splice(p.children.indexOf(this),0,e)}
 after(e){const p=this.parent;e.parent=p;p.children.splice(p.children.indexOf(this)+1,0,e)}
 remove(){this.parent.children.splice(this.parent.children.indexOf(this),1)}
 querySelector(tag){return this.children.find(e=>e.tag===tag)}
 get previousElementSibling(){return this.parent.children[this.parent.children.indexOf(this)-1]}
}
function scenario(path,today){
 const body=new El(),events={},localStorage={getItem:()=>null,setItem:()=>{throw Error('Unexpected write')}};
 const find=(e,id)=>e.id===id?e:e.children.map(x=>find(x,id)).find(Boolean);
 const create=(parent,id,tag='div')=>{const e=new El(tag);e.id=id;parent.append(e);return e};
 const home=create(body,'home'), heading=create(home,'intro','h2');
 let grid,top;
 if(path.endsWith('index.html')){
  const card=create(home,'dailyCard');create(card,'dailyDate');create(card,'dailyHeading','h2');create(card,'dailyPlay','a');create(card,'dailyStats');create(card,'dailyNotice');
 }else{
  const game=create(body,'game');top=create(game,'top');top.className='top';grid=create(game,'grid');
  heading.textContent='Daily Challenge · 2026-12-15: At the Beach';
 }
 const document={getElementById:id=>find(body,id),querySelector:q=>q==='#home > h2'?heading:null,createElement:tag=>new El(tag),addEventListener:(name,fn)=>events[name]=fn};
 const window={addEventListener:(name,fn)=>events[name]=fn};
 class FixedDate extends Date{constructor(...a){super(...(a.length?a:[today]))}}
 const ctx={document,window,location:{pathname:path},Date:FixedDate,Intl,localStorage};
 vm.runInNewContext(code,ctx);events.DOMContentLoaded();
 const get=id=>document.getElementById(id);
 if(grid)assert.equal(grid.previousElementSibling,top);
 return {get,events,heading,top,grid};
}
const home=scenario('/index.html','2026-12-27T18:00:00Z');
const theme=home.get('dailyTheme').textContent;
assert.match(theme,/^Theme: .+/);
home.events.pageshow();
assert.equal(home.get('dailyTheme').parent.children.filter(e=>e.id==='dailyTheme').length,1);
const puzzle=scenario('/daily-2026-12-27.html','2026-12-27T18:00:00Z');
assert.equal(puzzle.get('dailyIntroTheme').textContent,theme);
assert.equal(puzzle.get('dailyGameTheme').textContent,theme);
puzzle.events.pageshow();
assert.equal(puzzle.get('dailyGameTheme').parent.children.filter(e=>e.id==='dailyGameTheme').length,1);
assert.equal(puzzle.grid.previousElementSibling,puzzle.top);
const past=scenario('/daily-2026-12-15.html','2026-12-27T18:00:00Z');
assert.equal(past.get('dailyGameTheme').textContent,'Theme: At the Beach');
assert.equal(past.heading.textContent,'Daily Challenge · 2026-12-15');
assert.equal(scenario('/index.html','2028-01-01T18:00:00Z').get('dailyTheme'),undefined);
console.log('Theme rendering passed: home, intro, puzzle, archive date, repeat render, date with no puzzle, and keyboard heading placement.');
