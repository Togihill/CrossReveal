/* CrossReveal: keep the selected clue immediately above the on-screen keyboard. */
(() => {
  function init() {
    const clue = document.getElementById('activeClue');
    const grid = document.getElementById('grid');
    const vv = window.visualViewport;
    if (!clue || !grid || !vv || document.getElementById('crKeyboardClue')) return;
    const bar = document.createElement('div');
    bar.id = 'crKeyboardClue';
    bar.setAttribute('aria-hidden', 'true');
    bar.style.cssText = 'display:none;position:absolute;z-index:1000;box-sizing:border-box;background:#e0edff;color:#172a45;border:1px solid #b5c6db;border-radius:9px;padding:8px 12px;font:650 14px/1.3 system-ui,-apple-system,sans-serif;box-shadow:0 2px 8px #172a4522;pointer-events:none;overflow-wrap:anywhere';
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
        return;
      }
      bar.textContent = clue.textContent;
      bar.style.display = 'block';
      bar.style.left = (vv.pageLeft + 8) + 'px';
      bar.style.width = Math.min(604, Math.max(0, vv.width - 16)) + 'px';
      bar.style.left = (vv.pageLeft + (vv.width - bar.offsetWidth) / 2) + 'px';
      const height = bar.offsetHeight;
      bar.style.top = (vv.pageTop + vv.height - height - 6) + 'px';
      spacer.style.display = 'block';
      spacer.style.height = (Math.max(0, window.innerHeight - vv.height) + height + 16) + 'px';
      // Keep the selected cell clear of the clue strip when switching letters.
      if (lastFocused !== active) {
        lastFocused = active;
        const cell = active.getBoundingClientRect();
        const visibleBottom = vv.offsetTop + vv.height - height - 12;
        const visibleTop = vv.offsetTop + 8;
        if (cell.bottom > visibleBottom) window.scrollBy(0, cell.bottom - visibleBottom);
        else if (cell.top < visibleTop) window.scrollBy(0, cell.top - visibleTop);
      }
    }
    function queue() {
      if (!pending) { pending = true; requestAnimationFrame(refresh); }
    }
    vv.addEventListener('resize', () => { lastFocused = null; queue(); });
    vv.addEventListener('scroll', queue);
    window.addEventListener('scroll', queue, {passive:true});
    window.addEventListener('resize', queue);
    window.addEventListener('orientationchange', () => { restingHeight = window.innerHeight; queue(); });
    document.addEventListener('focusin', queue);
    document.addEventListener('focusout', queue);
    new MutationObserver(queue).observe(clue, {childList:true,characterData:true,subtree:true});
    window.addEventListener('pageshow', queue);
    queue();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
