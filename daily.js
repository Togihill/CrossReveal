(()=>{const schedule=[["2026-11-27",17,"Medium","Getting Away"],["2026-11-28",18,"Hard","The Big Screen"],["2026-11-29",null,"Hard","Life at Sea"],["2026-11-30",null,"Easy","Up in the Air"],["2026-12-01",null,"Easy","Cold Weather"],["2026-12-02",14,"Medium","Around the House"],["2026-12-03",11,"Medium","In the Kitchen"],["2026-12-04",9,"Medium","A Change in the Air"],["2026-12-05",12,"Hard","The Written Word"],["2026-12-06",null,"Hard","From Clay"],["2026-12-07",null,"Easy","Morning Table"],["2026-12-08",null,"Easy","Growing Things"],["2026-12-09",null,"Medium","On the Tracks"],["2026-12-10",null,"Medium","Threads and Weaves"],["2026-12-11",null,"Medium","Feathered Friends"],["2026-12-12",null,"Hard","Weather Watch"],["2026-12-13",null,"Hard","Words on the Page"],["2026-12-14",null,"Easy","At the Market"],["2026-12-15",null,"Easy","At the Beach"],["2026-12-16",null,"Medium","In the Orchestra"],["2026-12-17",null,"Medium","At the Bakery"],["2026-12-18",null,"Medium","Tools of Time"],["2026-12-19",null,"Hard","A Case for Science"],["2026-12-20",null,"Hard","Ancient Worlds"],["2026-12-21",null,"Easy","Cozy Indoors"],["2026-12-22",null,"Easy","Kitchen Helpers"],["2026-12-23",null,"Medium","On the Stage"],["2026-12-24",null,"Medium","In the Mail"],["2026-12-25",null,"Medium","Season of Celebration"],["2026-12-26",null,"Hard","The Human Body"],["2026-12-27",null,"Hard","The Naturalist"],["2026-12-28",null,"Easy","At the Zoo"],["2026-12-29",null,"Easy","A Rainy Day"],["2026-12-30",null,"Medium","On Canvas"],["2026-12-31",null,"Medium","Money Matters"],["2027-01-01",null,"Medium","A Fresh Start"],["2027-01-02",null,"Hard","Wings of Flight"],["2027-01-03",null,"Hard","Across Continents"],["2027-01-04",null,"Easy","At the Playground"],["2027-01-05",null,"Easy","At the Library"],["2027-01-06",null,"Medium","Scents and Flowers"],["2027-01-07",null,"Medium","The World of Bees"],["2027-01-08",null,"Medium","Making a Book"],["2027-01-09",null,"Hard","Design and Construction"],["2027-01-10",null,"Hard","On the Stage"],["2027-01-11",null,"Easy","Fresh from the Oven"],["2027-01-12",null,"Easy","Our Feline Friends"],["2027-01-13",null,"Medium","Money Matters"],["2027-01-14",null,"Medium","The Breakfast Table"],["2027-01-15",null,"Medium","Game Day"],["2027-01-16",null,"Hard","Life in the Wild"],["2027-01-17",null,"Hard","Making Music"],["2027-01-18",null,"Easy","Around the House"],["2027-01-19",null,"Easy","Needle and Thread"],["2027-01-20",null,"Medium","Health and Healing"],["2027-01-21",null,"Medium","Hidden Riches"],["2027-01-22",null,"Medium","Life by the Sea"],["2027-01-23",null,"Hard","A Fireside Evening"],["2027-01-24",null,"Hard","Water and Land"],["2027-01-25",null,"Easy","At the Stable"],["2027-01-26",null,"Easy","Lighting the Dark"],["2027-01-27",null,"Medium","Wash Day"],["2027-01-28",null,"Medium","Going Up"],["2027-01-29",null,"Medium","Invisible Forces"],["2027-01-30",null,"Hard","Sweet Treats"],["2027-01-31",null,"Hard","Growing Things"]];
const zone='America/Chicago', dateFormat=new Intl.DateTimeFormat('en-US',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'});
const day=(d=new Date())=>{const parts=Object.fromEntries(dateFormat.formatToParts(d).map(x=>[x.type,x.value]));return parts.year+'-'+parts.month+'-'+parts.day};
const shift=(s,n)=>{const d=new Date(s+'T12:00:00Z');if(!Number.isFinite(d.getTime()))return '';d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const historyKey='crossreveal-daily-history', prefix='crossreveal-daily-';
const scheduled=new Set(schedule.map(p=>p[0]));
const get=k=>{try{const x=JSON.parse(localStorage.getItem(k)||'null');return x&&typeof x==='object'&&!Array.isArray(x)?x:null}catch(e){return null}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
function read(){
 const h=get(historyKey)||{},today=day();let changed=false;
 // Recover only genuinely completed puzzles, not merely started boards. Older result records did not store a completion date.
 // New records carry a separate date stamp, so solving a past puzzle cannot create an on-time streak.
 for(const date of scheduled){
  if(date>today||h[date])continue;
  const stem=prefix+date;
  const stamp=get(stem+'-streak');
  if(stamp){if(stamp.completedOn!==date)continue;h[date]=stamp.result||{};changed=true;continue}
  const suffixes=['','-fresh','-v2'];
  let result=null;
  for(const suffix of suffixes){
   const saved=get(stem+suffix+'-save'), completed=get(stem+suffix+'-completed');
   if(completed){result=completed;break}
   if(saved?.done===true){result={elapsed:saved.elapsed,hints:saved.legacy?null:saved.hintCount??null,reveals:saved.legacy?null:Object.keys(saved.revealed||{}).length,crosswordChecks:saved.crosswordChecks||0};break}
  }
  if(result){h[date]=result;changed=true}
 }
 if(changed)put(historyKey,h);
 return h
}
function stats(h=read()){const today=day(),dates=Object.keys(h).filter(x=>x<=today&&scheduled.has(x)&&h[x]).sort();let current=0,best=0,run=0,prev='';for(const d of dates){run=d===shift(prev,1)?run+1:1;best=Math.max(best,run);prev=d}let d=h[today]?today:shift(today,-1);while(h[d]&&scheduled.has(d)){current++;d=shift(d,-1)}return {current,best,total:dates.length}}
function record(date,result){if(!scheduled.has(date))return;const today=day(),key=prefix+date+'-streak',prev=get(key);if(prev?.completedOn===date)return;const h=get(historyKey)||{};if(h[date])return;put(key,{completedOn:today,result});if(date!==today)return;h[date]=result;put(historyKey,h)}
// The public theme is a broad editorial title, not the mystery answer.
function renderTheme(){
 const card=document.getElementById('dailyCard');
 const match=/^daily-(\d{4}-\d{2}-\d{2})\.html$/.exec(location.pathname.split('/').pop());
 const date=card?day():match?.[1];
 const theme=schedule.find(p=>p[0]===date)?.[3];
 function label(id,anchor,style,before=false){
  let el=document.getElementById(id);
  if(!theme||!anchor){if(el)el.remove();return}
  if(!el){el=document.createElement('div');el.id=id;el.style.cssText=style;if(before)anchor.before(el);else anchor.after(el)}
  el.textContent='Theme: '+theme;
 }
 if(card){
  label('dailyTheme',card.querySelector('h2'),'font-size:15px;font-weight:650;color:#fff;margin:2px 0 12px;line-height:1.35');
 }else if(match){
  const heading=document.querySelector('#home > h2');
  if(theme&&heading)heading.textContent='Daily Challenge · '+date;
  label('dailyIntroTheme',heading,'font-size:16px;font-weight:650;color:#24568e;margin:4px 0 12px;line-height:1.35');
  const grid=document.getElementById('grid');
  const top=grid?.previousElementSibling;
  // Keep the top immediately before the grid for the keyboard and reveal control.
  label('dailyGameTheme',top?.classList.contains('top')?top:null,'font-size:13px;font-weight:650;color:#24568e;margin:0 0 6px;line-height:1.35',true);
 }
}
function render(){renderTheme();const el=document.getElementById('dailyCard');if(!el)return;const today=day(),p=schedule.find(x=>x[0]===today),h=read(),s=stats(h);document.getElementById('dailyDate').textContent=new Date().toLocaleDateString(undefined,{timeZone:zone,weekday:'long',month:'long',day:'numeric'});document.getElementById('dailyStats').textContent='🔥 '+s.current+' day streak · Best: '+s.best+' · Daily solved: '+s.total;const a=document.getElementById('dailyPlay');if(p){a.hidden=false;a.href='daily-'+today+'.html';a.textContent=h[today]?'✓ Today’s puzzle completed':'Play today’s '+p[2].toLowerCase()+' puzzle'}else{a.hidden=true;document.getElementById('dailyNotice').textContent='No daily challenge scheduled today. Enjoy the archive.'}}
window.CRDaily={day,record,stats,archive:()=>schedule.filter(p=>p[0]<day()).slice().reverse().map(p=>({date:p[0],difficulty:p[2],completed:!!(get(prefix+p[0]+'-streak')||Object.keys(localStorage).some(k=>k.startsWith(prefix+p[0])&&k.endsWith('-completed')&&get(k)))}))};window.addEventListener('pageshow',render);document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});document.addEventListener('DOMContentLoaded',render)})();
/* CrossReveal: keep the selected clue immediately above the on-screen keyboard. */
(() => {
  function init() {
    const clue = document.getElementById('activeClue');
    const grid = document.getElementById('grid');
    // Place the existing hint control beside the puzzle heading, without adding a row.
    const reveal = document.getElementById('reveal');
    const top = grid && grid.previousElementSibling;
    if (reveal && top && top.classList.contains('top') && reveal.parentElement !== top) {
      const title = top.querySelector('b');
      const controls = top.lastElementChild;
      if (title && controls) {
        top.style.gap = '6px';
        title.style.minWidth = '0';
        title.style.flex = '1 1 auto';
        controls.style.flexShrink = '0';
        reveal.style.cssText = 'flex:0 0 auto;padding:7px 8px;font-size:12px;line-height:1.15;white-space:nowrap;min-height:34px';
        top.insertBefore(reveal, controls);
        // Keep the selected letter focused when tapping Reveal while typing.
        reveal.addEventListener('pointerdown', event => {
          if (event.button === 0 && grid.contains(document.activeElement)) event.preventDefault();
        });
      }
    }
    const vv = window.visualViewport;
    if (!clue || !grid || !vv || document.getElementById('crKeyboardClue')) return;
    const bar = document.createElement('div');
    bar.id = 'crKeyboardClue';
    bar.style.cssText = 'display:none;position:absolute;z-index:1000;box-sizing:border-box;background:#e0edff;color:#172a45;border:1px solid #b5c6db;border-radius:9px;padding:6px 8px 6px 12px;gap:8px;align-items:center;font:650 14px/1.3 system-ui,-apple-system,sans-serif;box-shadow:0 2px 8px #172a4522;pointer-events:none;overflow-wrap:anywhere';
    const label = document.createElement('span');
    label.setAttribute('aria-hidden', 'true');
    label.style.cssText = 'flex:1 1 auto;min-width:0;overflow-wrap:anywhere';
    bar.append(label);
    if (reveal) {
      const button = document.createElement('button');
      button.id = 'crKeyboardReveal';
      button.type = 'button';
      button.className = 'action';
      button.textContent = 'Reveal letter';
      button.style.cssText = 'flex:0 0 auto;padding:6px 9px;font:650 12px/1.15 system-ui,-apple-system,sans-serif;white-space:nowrap;min-height:44px;pointer-events:auto;touch-action:manipulation';
      // Keep the keyboard open and the exact selected square focused.
      let tappedInput = null;
      const preserveFocus = event => {
        if (event.button === 0 && grid.contains(document.activeElement)) {
          tappedInput = document.activeElement;
          event.preventDefault();
        }
      };
      button.addEventListener('pointerdown', preserveFocus);
      button.addEventListener('mousedown', preserveFocus);
      button.addEventListener('pointercancel', () => { tappedInput = null; });
      button.addEventListener('click', () => {
        const active = document.activeElement;
        const input = grid.contains(active) ? active : tappedInput || lastFocused;
        tappedInput = null;
        if (input && grid.contains(input) && input !== active) input.focus({preventScroll:true});
        if (grid.contains(document.activeElement)) reveal.click();
      });
      bar.append(button);
    }
    document.body.append(bar);
    const spacer = document.createElement('div');
    spacer.style.cssText = 'display:none;height:0;pointer-events:none';
    spacer.setAttribute('aria-hidden', 'true');
    document.body.append(spacer);
    const style = document.createElement('style');
    style.textContent = '@media (pointer:coarse){#grid .cell input{font-size:clamp(16px,4vw,23px)}}';
    document.head.append(style);
    let pending = false;
    let restingHeight = window.innerHeight;
    let lastFocused = null;
    let scrollTimers = [];
    let scrollAnimation = null;
    let visibilityRequested = false;
    let keyboardOpen = false;
    let lastBarHeight = 0;
    let fallbackInput = null;
    // Auto-advancing between letters should not trigger Safari's own focus scrolling.
    for (const input of grid.querySelectorAll('input')) {
      const focus = input.focus.bind(input);
      input.focus = function(options) {
        const previous = document.activeElement;
        if (previous && previous !== input && previous.matches('input') && grid.contains(previous)) {
          focus({...options, preventScroll:true});
        } else focus(options);
      };
    }
    // Use the bar's actual painted position as the reference: Safari may
    // report visual viewport offsets in a different coordinate space from
    // getBoundingClientRect() while the keyboard is panning the page.
    function positionBar(active, allowTop = false) {
      const pageTop = vv.pageTop;
      const height = bar.offsetHeight;
      const bottomDock = pageTop + vv.height - height - 6;
      const currentTop = parseFloat(bar.style.top);
      if (!Number.isFinite(currentTop)) bar.style.top = bottomDock + 'px';
      const rect = bar.getBoundingClientRect();
      const shift = bottomDock - parseFloat(bar.style.top);
      const bottom = rect.top + shift;
      const viewportBottom = rect.bottom + shift + 6;
      const viewportTop = viewportBottom - vv.height;
      const cell = active.getBoundingClientRect();
      const cellHeight = cell.bottom - cell.top;
      // In case iOS temporarily refuses to scroll any farther, the clue
      // must yield to the square, not cover it. Dock at the top if the
      // selected square fits there with its preceding row still visible.
      const topDock = pageTop + 6;
      const topDockBottom = viewportTop + 6 + height;
      const overlapsBottom = cell.bottom > bottom - 6 && cell.top < viewportBottom;
      const canDockTop = cell.top >= topDockBottom + cellHeight + 8 && cell.bottom <= viewportBottom - 4;
      const useTop = (allowTop || fallbackInput === active) && overlapsBottom && canDockTop;
      fallbackInput = useTop ? active : null;
      bar.style.top = (useTop ? topDock : bottomDock) + 'px';
      return useTop ? {top:topDockBottom + 8, bottom:viewportBottom - 8} :
        {top:viewportTop + 8, bottom:bottom - 8};
    }
    // A short, interruptible ease keeps the next few rows in view without
    // the abrupt jump of the correction paths. Re-measure afterward; iOS
    // can ignore scrolling while its software keyboard is still settling.
    function animateScroll(active, delta) {
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce || Math.abs(delta) < 8) {
        window.scrollBy(0, Math.round(delta));
        return;
      }
      const duration = Math.min(200, 120 + Math.abs(delta) * 0.25);
      const start = performance.now();
      let travelled = 0;
      function frame(now) {
        if (!keyboardOpen || document.activeElement !== active) {
          scrollAnimation = null;
          return;
        }
        const t = Math.min(1, Math.max(0, (now - start) / duration));
        const desired = Math.round(delta * (1 - (1 - t) ** 3));
        const step = desired - travelled;
        if (step) {
          window.scrollBy(0, step);
          travelled += step;
        }
        positionBar(active);
        if (t < 1) scrollAnimation = requestAnimationFrame(frame);
        else scrollAnimation = null;
      }
      scrollAnimation = requestAnimationFrame(frame);
    }
    // Keep the next selected square and the preceding row in sight before
    // the player types. Measure again after each attempt, including when
    // Safari ignores a scroll while settling the software keyboard.
    function ensureVisible(expected, attempt = 0) {
      const active = document.activeElement;
      if (!keyboardOpen || active !== expected || !grid.contains(active)) return;
      const {top,bottom} = positionBar(active, attempt >= 3);
      const cell = active.getBoundingClientRect();
      const cellHeight = cell.bottom - cell.top;
      const room = bottom - top;
      if (cellHeight <= 0 || room < cellHeight) return;
      const margin = Math.max(0, Math.min(6, (room - cellHeight) / 2));
      let delta = 0;
      // Recenter rather than placing the next square immediately against
      // the bar, so subsequent letters and existing crossings are visible.
      const center = (top + bottom - cellHeight) / 2;
      if (cell.bottom > bottom - margin || cell.top < top + margin) delta = cell.top - center;
      if (Math.abs(delta) < 2) return;
      if (attempt === 3 && typeof active.scrollIntoView === 'function') {
        active.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
      } else if (attempt === 2 && document.scrollingElement) {
        document.scrollingElement.scrollTop += Math.round(delta);
      } else if (attempt === 0) animateScroll(active, delta);
      else window.scrollBy(0, Math.round(delta));
      if (document.activeElement === active) positionBar(active, attempt >= 3);
    }
    function cancelVisibilityChecks() {
      if (scrollAnimation !== null) cancelAnimationFrame(scrollAnimation);
      scrollAnimation = null;
      scrollTimers.forEach(clearTimeout);
      scrollTimers = [];
    }
    function scheduleVisibilityCheck(active) {
      cancelVisibilityChecks();
      ensureVisible(active);
      scrollTimers = [
        setTimeout(() => ensureVisible(active, 1), 230),
        setTimeout(() => ensureVisible(active, 2), 340),
        setTimeout(() => ensureVisible(active, 3), 480),
        setTimeout(() => ensureVisible(active, 4), 650)
      ];
    }
    function requestVisibilityCheck() {
      visibilityRequested = true;
      queue();
    }
    function refresh() {
      pending = false;
      const active = document.activeElement;
      const editing = active && active.matches('input') && grid.contains(active);
      if (!editing) restingHeight = Math.max(window.innerHeight, vv.height);
      const keyboard = editing && Math.max(window.innerHeight, restingHeight) - vv.height * vv.scale > 100;
      if (!keyboard) {
        bar.style.display = 'none';
        spacer.style.display = 'none';
        lastFocused = null;
        fallbackInput = null;
        keyboardOpen = false;
        cancelVisibilityChecks();
        visibilityRequested = false;
        return;
      }
      if (label.textContent !== clue.textContent) label.textContent = clue.textContent;
      bar.style.display = 'flex';
      bar.style.width = Math.min(604, Math.max(0, vv.width - 16)) + 'px';
      bar.style.left = (vv.pageLeft + (vv.width - bar.offsetWidth) / 2) + 'px';
      const height = bar.offsetHeight;
      spacer.style.display = 'block';
      // Reserve a full screen of extra scroll travel only while editing.
      // This lets even the last row reach the clear area above the bar.
      const spacerHeight = Math.ceil(Math.max(window.innerHeight, restingHeight,
        document.documentElement?.clientHeight || 0) + height + 48) + 'px';
      if (spacer.style.height !== spacerHeight) spacer.style.height = spacerHeight;
      keyboardOpen = true;
      positionBar(active);
      if (visibilityRequested || lastFocused !== active || lastBarHeight !== height) {
        lastFocused = active;
        lastBarHeight = height;
        visibilityRequested = false;
        scheduleVisibilityCheck(active);
      }
    }
    function queue() {
      if (!pending) { pending = true; requestAnimationFrame(refresh); }
    }
    vv.addEventListener('resize', requestVisibilityCheck);
    vv.addEventListener('scroll', queue);
    window.addEventListener('scroll', queue, {passive:true});
    window.addEventListener('resize', queue);
    window.addEventListener('orientationchange', () => { restingHeight = window.innerHeight; queue(); });
    document.addEventListener('focusin', requestVisibilityCheck);
    grid.addEventListener('focus', requestVisibilityCheck, true);
    grid.addEventListener('input', requestVisibilityCheck);
    // A user's deliberate swipe or wheel movement should not be fought by
    // a delayed correction from the last typed letter.
    function cancelForManualScroll() {
      visibilityRequested = false;
      cancelVisibilityChecks();
    }
    document.addEventListener('touchmove', cancelForManualScroll, {passive:true});
    window.addEventListener('wheel', cancelForManualScroll, {passive:true});
    document.addEventListener('focusout', queue);
    new MutationObserver(queue).observe(clue, {childList:true,characterData:true,subtree:true});
    window.addEventListener('pageshow', queue);
    queue();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
