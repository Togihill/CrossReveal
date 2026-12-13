(()=>{const schedule=[["2026-11-27",17,"Medium"],["2026-11-28",18,"Hard"],["2026-11-29",null,"Hard"],["2026-11-30",null,"Easy"],["2026-12-01",null,"Easy"],["2026-12-02",14,"Medium"],["2026-12-03",11,"Medium"],["2026-12-04",9,"Medium"],["2026-12-05",12,"Hard"],["2026-12-06",null,"Hard"],["2026-12-07",null,"Easy"],["2026-12-08",null,"Easy"],["2026-12-09",null,"Medium"],["2026-12-10",null,"Medium"],["2026-12-11",null,"Medium"],["2026-12-12",null,"Hard"],["2026-12-13",null,"Hard"],["2026-12-14",null,"Easy"],["2026-12-15",null,"Easy"],["2026-12-16",null,"Medium"],["2026-12-17",null,"Medium"],["2026-12-18",null,"Medium"],["2026-12-19",null,"Hard"],["2026-12-20",null,"Hard"],["2026-12-21",null,"Easy"],["2026-12-22",null,"Easy"],["2026-12-23",null,"Medium"],["2026-12-24",null,"Medium"],["2026-12-25",null,"Medium"],["2026-12-26",null,"Hard"],["2026-12-27",null,"Hard"],["2026-12-28",null,"Easy"],["2026-12-29",null,"Easy"],["2026-12-30",null,"Medium"],["2026-12-31",null,"Medium"],["2027-01-01",null,"Medium"],["2027-01-02",null,"Hard"],["2027-01-03",null,"Hard"],["2027-01-04",null,"Easy"],["2027-01-05",null,"Easy"],["2027-01-06",null,"Medium"],["2027-01-07",null,"Medium"],["2027-01-08",null,"Medium"],["2027-01-09",null,"Hard"],["2027-01-10",null,"Hard"],["2027-01-11",null,"Easy"]];const day=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');const shift=(s,n)=>{let d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return day(d)};const read=()=>{try{return JSON.parse(localStorage.getItem('crossreveal-daily-history')||'{}')||{}}catch(e){return {}}};function stats(){const h=read(),today=day(),dates=Object.keys(h).filter(x=>x<=today&&schedule.some(p=>p[0]===x)).sort();let current=0,best=0,run=0,prev='';for(const d of dates){run=d===shift(prev,1)?run+1:1;best=Math.max(best,run);prev=d}let d=h[today]?today:shift(today,-1);while(h[d]&&schedule.some(p=>p[0]===d)){current++;d=shift(d,-1)}return {current,best,total:dates.length}}function record(date,result){if(date!==day()||!schedule.some(p=>p[0]===date))return;try{const h=read();if(!h[date]){h[date]=result;localStorage.setItem('crossreveal-daily-history',JSON.stringify(h))}}catch(e){}}function render(){const el=document.getElementById('dailyCard');if(!el)return;const today=day(),p=schedule.find(x=>x[0]===today),h=read(),s=stats();document.getElementById('dailyDate').textContent=new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'});document.getElementById('dailyStats').textContent='🔥 '+s.current+' day streak · Best: '+s.best+' · Daily solved: '+s.total;const a=document.getElementById('dailyPlay');if(p){a.hidden=false;a.href='daily-'+today+'.html';a.textContent=h[today]?'✓ Today’s puzzle completed':'Play today’s '+p[2].toLowerCase()+' puzzle'}else{a.hidden=true;document.getElementById('dailyNotice').textContent='No daily challenge scheduled today. Enjoy the archive.'}}window.CRDaily={day,record,stats};window.addEventListener('pageshow',render);document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});document.addEventListener('DOMContentLoaded',render)})();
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
    let visibilityRequested = false;
    let keyboardOpen = false;
    let lastBarHeight = 0;
    // Auto-advancing between letters should not trigger Safari's own focus scrolling.
    for (const input of grid.querySelectorAll('input')) {
      const focus = input.focus.bind(input);
      input.focus = function(options) {
        const previous = document.activeElement;
        if (keyboardOpen && previous && previous.matches('input') && grid.contains(previous)) {
          focus({...options, preventScroll:true});
        } else focus(options);
      };
    }
    // Position the selected square inside the visual viewport, not the full
    // layout viewport: iOS can pan the former independently of page scrolling.
    function ensureVisible(expected, retry = false) {
      const active = document.activeElement;
      if (!keyboardOpen || active !== expected || !grid.contains(active)) return;
      const cell = active.getBoundingClientRect();
      const top = vv.offsetTop + 8;
      const bottom = vv.offsetTop + vv.height - bar.offsetHeight - 14;
      const cellHeight = cell.bottom - cell.top;
      const room = bottom - top;
      if (room < cellHeight) return;
      // Leave a little space beneath the next tile so the just-entered
      // letter and the current square stay in view during a long Down word.
      const margin = Math.max(0, Math.min(24, Math.round(cellHeight * .65), (room - cellHeight) / 2));
      let delta = 0;
      if (cell.bottom > bottom - margin + 2) delta = cell.bottom - bottom + margin;
      else if (cell.top < top + margin - 2) delta = cell.top - top - margin;
      if (Math.abs(delta) < 2) return;
      const amount = Math.round(delta);
      // Retake the measurements on each retry. Safari can ignore an initial
      // scroll while it is settling the software keyboard after focus changes.
      if (retry && document.scrollingElement) document.scrollingElement.scrollTop += amount;
      else window.scrollBy(0, amount);
    }
    function cancelVisibilityChecks() {
      scrollTimers.forEach(clearTimeout);
      scrollTimers = [];
    }
    function scheduleVisibilityCheck(active) {
      cancelVisibilityChecks();
      ensureVisible(active);
      scrollTimers = [
        setTimeout(() => ensureVisible(active), 90),
        setTimeout(() => ensureVisible(active, true), 240)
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
      bar.style.top = (vv.pageTop + vv.height - height - 6) + 'px';
      spacer.style.display = 'block';
      const spacerHeight = (Math.max(0, window.innerHeight - vv.height) + height + 32) + 'px';
      if (spacer.style.height !== spacerHeight) spacer.style.height = spacerHeight;
      keyboardOpen = true;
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
