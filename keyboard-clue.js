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
