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
