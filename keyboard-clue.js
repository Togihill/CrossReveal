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
    bar.style.cssText = 'display:none;position:static;flex:0 0 auto;margin:0 8px 6px;box-sizing:border-box;background:#e0edff;color:#172a45;border:1px solid #b5c6db;border-radius:9px;padding:6px 8px 6px 12px;gap:8px;align-items:center;font:650 14px/1.3 system-ui,-apple-system,sans-serif;box-shadow:0 2px 8px #172a4522;overflow-wrap:anywhere';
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
    // Wrap the *existing* grid before any letter receives focus. During
    // keyboard editing, the same inputs stay in the DOM in a dedicated
    // scroll pane. The clue is a separate flex row, never an overlay.
    const slot = document.createElement('div');
    slot.id = 'crKeyboardSlot';
    const shell = document.createElement('div');
    shell.id = 'crKeyboardShell';
    const pane = document.createElement('div');
    pane.id = 'crKeyboardPane';
    grid.parentElement.insertBefore(slot, grid);
    slot.append(shell);
    shell.append(pane, bar);
    pane.append(grid);
    const style = document.createElement('style');
    style.textContent = `
      #crKeyboardSlot { display:flow-root }
      #crKeyboardShell.cr-editing {
        position:absolute;z-index:1000;box-sizing:border-box;
        display:flex;flex-direction:column;gap:4px;overflow:hidden;
        background:#edf3fa;border-radius:12px;
        box-shadow:0 1px 10px #172a451e;
      }
      #crKeyboardShell.cr-editing #crKeyboardPane {
        flex:1 1 0;min-height:0;min-width:0;overflow:auto;
        overscroll-behavior:contain;-webkit-overflow-scrolling:touch;
        padding:6px 10px 16px;
      }
      #crKeyboardShell.cr-editing #grid { margin:0 auto }
      #crKeyboardShell.cr-editing #crKeyboardClue {
        flex:0 0 auto;display:flex;max-height:40%;overflow:auto;
      }
      @media (pointer:coarse){#grid .cell input{font-size:clamp(16px,4vw,23px)}}
    `;
    document.head.append(style);
    let pending = false;
    let restingHeight = window.innerHeight;
    let lastFocused = null;
    let scrollTimers = [];
    let visibilityRequested = false;
    let keyboardOpen = false;
    let lastGeometry = "";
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
    // The board's scroll position is entirely independent of the page
    // and the clue. Scroll the actual selected input into the pane before
    // typing, reserving extra room for the preceding and following tiles.
    function ensureVisible(expected) {
      const active = document.activeElement;
      if (!keyboardOpen || active !== expected || !grid.contains(active)) return;
      const visible = pane.getBoundingClientRect();
      const cell = active.getBoundingClientRect();
      const cellHeight = cell.bottom - cell.top;
      if (cellHeight <= 0 || visible.bottom - visible.top < cellHeight) return;
      const margin = Math.min(cellHeight * 1.5, (visible.bottom - visible.top - cellHeight) / 2);
      if (cell.bottom > visible.bottom - margin || cell.top < visible.top + margin) {
        const center = (visible.top + visible.bottom - cellHeight) / 2;
        // Directly scroll the board, not window or document. Unlike
        // page scroll, this cannot move the clue over the current tile.
        pane.scrollTop += Math.round(cell.top - center);
      }
    }
    function cancelVisibilityChecks() {
      scrollTimers.forEach(clearTimeout);
      scrollTimers = [];
    }
    function scheduleVisibilityCheck(active) {
      cancelVisibilityChecks();
      ensureVisible(active);
      scrollTimers = [
        setTimeout(() => ensureVisible(active), 60),
        setTimeout(() => ensureVisible(active), 160),
        setTimeout(() => ensureVisible(active), 320)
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
      if (!editing) restingHeight = Math.max(restingHeight, window.innerHeight, vv.height * vv.scale);
      const keyboard = editing && Math.max(window.innerHeight, restingHeight) - vv.height * vv.scale > 100;
      if (!keyboard) {
        if (keyboardOpen) {
          shell.classList.remove('cr-editing');
          shell.style.cssText = '';
          slot.style.height = '';
          pane.scrollTop = 0;
        }
        bar.style.display = 'none';
        lastFocused = null;
        keyboardOpen = false;
        cancelVisibilityChecks();
        visibilityRequested = false;
        return;
      }
      if (label.textContent !== clue.textContent) label.textContent = clue.textContent;
      if (!keyboardOpen) {
        // Preserve the original board's place in normal document flow
        // so switching mode cannot suddenly shorten Safari's page.
        slot.style.height = Math.ceil(slot.getBoundingClientRect().height) + 'px';
        shell.classList.add('cr-editing');
      }
      bar.style.display = 'flex';
      const width = Math.min(604, Math.max(0, vv.width - 12));
      const height = Math.max(0, vv.height - 8);
      shell.style.width = width + 'px';
      shell.style.height = height + 'px';
      shell.style.left = (vv.pageLeft + (vv.width - width) / 2) + 'px';
      shell.style.top = (vv.pageTop + 2) + 'px';
      keyboardOpen = true;
      const geometry = [pane.clientHeight, pane.clientWidth, bar.offsetHeight].join(':');
      if (visibilityRequested || lastFocused !== active || lastGeometry !== geometry) {
        lastFocused = active;
        lastGeometry = geometry;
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
    grid.addEventListener('keydown', requestVisibilityCheck, true);
    grid.addEventListener('click', requestVisibilityCheck);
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
