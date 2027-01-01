/* A tiny acknowledgement that all squares of the selected entry are filled.
   It does not check correctness, expose answers, or change game state. */
(() => {
  const grid = document.getElementById('grid');
  if (!grid) return;
  function acknowledge(event) {
    if (!(event.target instanceof HTMLInputElement) || !grid.contains(event.target)) return;
    if (event.type === 'keydown' && !/^[a-z]$/i.test(event.key)) return;
    const entry = [...grid.querySelectorAll('.cell.active input')];
    if (!entry.length || entry.every(input => input.value.trim())) return;
    requestAnimationFrame(() => {
      if (!entry.every(input => input.value.trim())) return;
      entry.forEach(input => {
        const cell = input.parentElement;
        cell.classList.add('cr-filled');
        setTimeout(() => cell.classList.remove('cr-filled'), 450);
      });
    });
  }
  grid.addEventListener('keydown', acknowledge, true);
  grid.addEventListener('beforeinput', acknowledge, true);
})();

/* Review a finished board without re-entering the game or touching its save. */
(() => {
  const finish = document.getElementById('finish');
  const grid = document.getElementById('grid');
  const share = document.getElementById('share');
  const answer = document.getElementById('answer');
  if (!finish || !grid || !share || !answer) return;

  const make = (tag, className, label) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (label) el.textContent = label;
    return el;
  };
  const button = (label, className = 'action') => {
    const el = make('button', className, label);
    el.type = 'button';
    return el;
  };
  const view = button('View completed puzzle');
  view.id = 'cr-view-completed';
  const viewRow = make('div', 'cr-review-actions');
  viewRow.append(view);
  share.before(viewRow);

  const review = make('section', 'panel cr-completed-review');
  review.id = 'cr-completed-review';
  review.hidden = true;
  review.setAttribute('aria-labelledby', 'cr-review-heading');
  finish.after(review);

  const returnToResults = () => {
    review.hidden = true;
    finish.style.display = 'block';
    window.scrollTo(0, 0);
    view.focus({preventScroll:true});
  };

  view.addEventListener('click', () => {
    // A result screen is the only entry point. Copy the player's letters, not
    // the solution, and create non-interactive squares rather than inputs.
    if (getComputedStyle(finish).display === 'none' || !answer.textContent.trim()) return;

    const heading = make('h2', '', 'Completed puzzle');
    heading.id = 'cr-review-heading';
    const back = button('← Back to results');
    back.addEventListener('click', returnToResults);
    const top = make('div', 'cr-review-top');
    top.append(heading, back);

    const board = make('div', 'grid cr-review-grid');
    board.style.cssText = grid.style.cssText;
    board.setAttribute('aria-label', 'Completed crossword');
    for (const source of grid.children) {
      const cell = make('div', 'cr-review-cell');
      const input = source.querySelector('input');
      if (input) {
        if (source.classList.contains('gold')) cell.classList.add('gold');
        const letter = make('span', 'cr-review-letter', input.value);
        if (input.classList.contains('revealed')) letter.classList.add('revealed');
        cell.append(letter);
        const number = source.querySelector('.number');
        if (number) cell.append(make('span', 'number', number.textContent));
      }
      board.append(cell);
    }

    const mystery = make('div', 'cr-review-mystery');
    mystery.append(make('div', 'small', 'Mystery word'),
      make('strong', '', answer.textContent));

    const clues = make('details', 'cr-review-clues');
    clues.append(make('summary', '', 'Show clues'));
    const columns = make('div', 'clues');
    for (const [id, title] of [['across', 'Across'], ['down', 'Down']]) {
      const source = document.getElementById(id);
      if (!source) continue;
      const column = make('div');
      column.append(make('b', '', title));
      for (const clue of source.children) {
        column.append(make('div', 'cr-review-clue', clue.textContent));
      }
      columns.append(column);
    }
    clues.append(columns);

    const bottom = make('div', 'cr-review-actions');
    const done = button('Back to results', 'action primary');
    done.addEventListener('click', returnToResults);
    bottom.append(done);
    review.replaceChildren(top, board, mystery, clues, bottom);
    finish.style.display = 'none';
    review.hidden = false;
    window.scrollTo(0, 0);
    back.focus({preventScroll:true});
  });
})();

/* Keep the mystery rack close to the board on every puzzle page.
   Move the original controls, preserving their event handlers and saved state. */
(() => {
  const byId = id => document.getElementById(id);
  const grid = byId('grid');
  const rack = byId('rack');
  const toggle = byId('clueToggle');
  const clues = byId('clueList');
  const mystery = rack && rack.parentElement;
  const board = grid && grid.parentElement;
  const instructions = mystery && mystery.querySelector('.hint');
  if (!board || !mystery || !instructions || !toggle || !clues ||
      mystery === board || mystery.parentElement === board ||
      toggle.parentElement !== board || clues.parentElement !== board) return;

  // Keep the active clue directly beneath the crossword. The full clue list
  // comes after the mystery section, so expanding it cannot move the rack.
  toggle.before(mystery);
  mystery.classList.remove('panel');
  mystery.classList.add('cr-mystery-inline');
  rack.after(instructions);
  toggle.setAttribute('aria-controls', 'clueList');

  const style = document.createElement('style');
  style.textContent = `
    #game .cr-mystery-inline { padding: 5px 0 8px; }
    #game .cr-mystery-inline .rack { margin: 6px 0; gap: 3px; }
    #game .cr-mystery-inline .tile { min-width: 0; flex: 0 1 48px; padding: 0; }
    #game .cr-mystery-inline .hint { margin: 6px 0 8px; line-height: 1.35; }
    #game .cr-mystery-inline .message:empty { display: none; }
    #game .cr-mystery-inline .message:not(:empty) { margin: 6px 0; }
    #game .cr-mystery-inline .actions { margin-top: 6px; }
    #game #clueToggle { border-top: 1px solid #dce5f0; border-radius: 0; min-height: 44px; }
  `;
  document.head.append(style);
})();

/* Explain the three progressive mystery-word hints without changing play. */
(() => {
  const hint = document.getElementById('hint');
  const actions = hint?.closest('.actions');
  if (!actions || document.getElementById('cr-hint-help')) return;
  const help = document.createElement('p');
  help.id = 'cr-hint-help';
  help.className = 'small';
  help.style.cssText = 'text-align:center;margin:6px 0 0;line-height:1.35';
  help.textContent = 'Tap Hint up to 3 times for more clues.';
  actions.after(help);
  hint.setAttribute('aria-describedby', [hint.getAttribute('aria-describedby'), help.id].filter(Boolean).join(' '));
})();

/* Original CrossReveal pictograms, drawn from its sapphire-and-gold tiles.
   Decorative only: leave the wording, game state and share text unchanged. */
(() => {
  const finish = document.getElementById('finish');
  const heading = finish && finish.querySelector('h2');
  const stats = document.getElementById('dailyStats');
  if (!heading && !stats) return;

  const style = document.createElement('style');
  style.textContent = `
    .cr-mark {
      display:inline-block; position:relative; flex:none;
      vertical-align:-.12em; margin-right:.36em; box-sizing:border-box;
      pointer-events:none;
    }
    #finish .cr-win-mark {
      width:1.15em; height:1.15em; vertical-align:-.18em;
    }
    .cr-win-mark .cr-mark-tile {
      position:absolute; width:32%; height:32%; border-radius:15%;
      background:linear-gradient(150deg,#3969a4,#203f72);
    }
    .cr-win-mark .cr-mark-tile:nth-child(1) { left:34%; top:0; }
    .cr-win-mark .cr-mark-tile:nth-child(2) { left:0; top:34%; }
    .cr-win-mark .cr-mark-tile:nth-child(3) {
      left:34%; top:34%;
      background:linear-gradient(150deg,#ffe5a1,#dba749);
      box-shadow:inset 0 1px 0 #fff0c6;
    }
    .cr-win-mark .cr-mark-tile:nth-child(4) { left:68%; top:34%; }
    .cr-win-mark .cr-mark-tile:nth-child(5) { left:34%; top:68%; }
    #dailyStats .cr-streak-mark { width:1.35em; height:1.05em; }
    .cr-streak-mark .cr-mark-tile {
      position:absolute; width:38%; height:49%; border-radius:18%;
      background:linear-gradient(150deg,#ffe6a6,#e3b453);
      box-shadow:inset 0 -1px 0 #a77c31,0 0 0 1px #18344d;
    }
    .cr-streak-mark .cr-mark-tile:nth-child(1) { left:0; bottom:0; }
    .cr-streak-mark .cr-mark-tile:nth-child(2) { left:30%; bottom:23%; }
    .cr-streak-mark .cr-mark-tile:nth-child(3) { left:60%; bottom:46%; }
  `;
  document.head.append(style);

  function mark(name, count) {
    const el = document.createElement('span');
    el.className = 'cr-mark ' + name;
    el.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < count; i++) {
      const tile = document.createElement('span');
      tile.className = 'cr-mark-tile';
      el.append(tile);
    }
    return el;
  }

  if (heading && /^\s*🎉/u.test(heading.textContent)) {
    const label = heading.textContent.replace(/^\s*🎉\s*/u, '');
    heading.replaceChildren(mark('cr-win-mark', 5), document.createTextNode(label));
  }

  if (stats) {
    // daily.js may refresh this text after the page becomes visible.
    const decorate = () => {
      const label = stats.textContent;
      if (!/^\s*🔥/u.test(label)) return;
      stats.replaceChildren(mark('cr-streak-mark', 3),
        document.createTextNode(label.replace(/^\s*🔥\s*/u, '')));
    };
    decorate();
    new MutationObserver(decorate).observe(stats, {
      childList:true, characterData:true, subtree:true
    });
  }
})();

/* Distinguish the optional crossword-check hint from ordinary selection. */
(() => {
  const grid = document.getElementById('grid');
  const clue = document.getElementById('activeClue');
  const list = document.getElementById('clueList');
  const check = document.getElementById('checkCrossword');
  if (!grid || !clue || typeof check?.onclick !== 'function') return;
  const suffix = ' · Check this word';
  const selected = () => [...grid.children].filter(cell => cell.classList.contains('active'));
  let marked = null;
  function clear() {
    if (!marked) return;
    marked = null;
    grid.classList.toggle('cr-check-word', false);
    clue.classList.toggle('cr-check-word-clue', false);
    list?.classList.toggle('cr-check-word-list', false);
    if (clue.textContent.endsWith(suffix)) clue.textContent = clue.textContent.slice(0, -suffix.length);
  }
  const original = check.onclick;
  check.onclick = function (...args) {
    clear();
    const result = original.apply(this, args);
    const cells = selected();
    if (cells.length && clue.textContent.endsWith(suffix)) {
      marked = cells;
      grid.classList.add('cr-check-word');
      clue.classList.add('cr-check-word-clue');
      list?.classList.add('cr-check-word-list');
    }
    return result;
  };
  // Leaving the entry or starting a new check clears only this visual hint.
  // Keep the word marked while editing it, without checking individual letters.
  const observer = new MutationObserver(() => {
    if (!marked) return;
    const cells = selected();
    if (cells.length !== marked.length || cells.some((cell, i) => cell !== marked[i])) {
      clear();
    } else if (!clue.textContent.endsWith(suffix)) {
      clue.textContent += suffix;
    }
  });
  observer.observe(grid, {subtree:true, attributes:true, attributeFilter:['class'], childList:true});
  observer.observe(clue, {childList:true, characterData:true, subtree:true});
  for (const id of ['check', 'hint', 'again']) {
    const button = document.getElementById(id);
    if (typeof button?.onclick !== 'function') continue;
    const handler = button.onclick;
    button.onclick = function (...args) {
      clear();
      return handler.apply(this, args);
    };
  }
})();

/* Spoiler-free share card: the actual crossword silhouette, not its answers.
   No personal statistics or game state are read or modified. */
(() => {
  const grid = document.getElementById('grid');
  const share = document.getElementById('share');
  const finish = document.getElementById('finish');
  if (!grid || !share || !finish) return;
  const status = document.getElementById('shareStatus');
  const playURL = 'https://togihill.github.io/CrossReveal/';
  const filename = location.pathname.split('/').pop() || 'index.html';
  const date = /^daily-(\d{4}-\d{2}-\d{2})\.html$/.exec(filename);
  const practice = /^practice-easy-(\d+)\.html$/.exec(filename);
  const archive = /^puzzle(\d+)\.html$/.exec(filename);
  // Daily #1 is the first published daily, 2026-11-27; UTC arithmetic
  // gives the same serial everywhere, even across daylight saving changes.
  const serial = date ? Math.round((Date.parse(date[1]+'T00:00:00Z') -
    Date.UTC(2026,10,27))/86400000) + 1 : null;
  const title = serial > 0 ? 'CrossReveal #' + serial :
    practice ? 'CrossReveal · Practice #' + Number(practice[1]) :
    'CrossReveal · Archive #' + Number(archive ? archive[1] : 1);
  const heading = document.querySelector('#game .top b')?.textContent || '';
  const difficulty = /\b(Easy|Medium|Hard)\b/.exec(heading)?.[1] ||
    (practice || !date ? 'Easy' : '');
  // Use the puzzle's own rating on the results screen, including saved wins.
  const finishTime = document.getElementById('finishTime');
  if (difficulty && finishTime && !document.getElementById('cr-finish-difficulty')) {
    const level = document.createElement('p');
    level.id = 'cr-finish-difficulty';
    level.textContent = 'Difficulty: ' + difficulty;
    finishTime.before(level);
  }
  const summary = (difficulty ? difficulty+' · ' : '')+'Connection revealed!';
  // Only read coordinates and tile classes; never read input values,
  // clues, answer text or assistance counts. Trim the empty outside edges.
  function pattern() {
    const cells = [...grid.children].filter(el => el.querySelector('input')).map(el => {
      const [r,c] = el.dataset.key.split(',').map(Number);
      return {r,c,gold:el.classList.contains('gold')};
    });
    if (!cells.length) throw Error('No crossword tiles');
    const r0=Math.min(...cells.map(e=>e.r)), c0=Math.min(...cells.map(e=>e.c));
    const rows=Array.from({length:Math.max(...cells.map(e=>e.r))-r0+1},()=>
      Array(Math.max(...cells.map(e=>e.c))-c0+1).fill('.'));
    for (const e of cells) rows[e.r-r0][e.c-c0]=e.gold?'G':'B';
    return rows;
  }
  function textResult(rows) {
    // Equal-width emoji placeholders retain the crossword's geometry
    // in plain text when a sharing destination cannot accept images.
    return [title,...rows.map(row=>row.map(ch=>({G:'🟨',B:'🟦','.':'⬜'})[ch]).join('')),
      summary,playURL].join('\n');
  }
  function imageResult(rows) {
    const canvas = document.createElement('canvas');
    const w=720, gap=6, margin=56, maxBoard=430;
    const cols=rows[0].length, n=rows.length;
    const tile=Math.min(42,Math.floor((maxBoard-gap*(Math.max(cols,n)-1))/Math.max(cols,n)));
    const bw=cols*tile+(cols-1)*gap,bh=n*tile+(n-1)*gap;
    canvas.width=w;canvas.height=margin+80+bh+82+margin;
    const ctx=canvas.getContext('2d');
    if(!ctx) throw Error('Image rendering unavailable');
    ctx.fillStyle='#ffffff';ctx.fillRect(0,0,w,canvas.height);
    ctx.fillStyle='#172a45';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='700 40px system-ui, sans-serif';ctx.fillText(title,w/2,margin+16,w-60);
    const x0=(w-bw)/2, y0=margin+80;
    rows.forEach((row,r)=>row.forEach((ch,c)=>{
      if(ch==='.')return;
      const x=x0+c*(tile+gap), y=y0+r*(tile+gap);
      ctx.fillStyle=ch==='G'?'#EBC15F':'#244B80';
      ctx.beginPath();
      if(typeof ctx.roundRect==='function')ctx.roundRect(x,y,tile,tile,Math.min(5,tile/4));
      else ctx.rect(x,y,tile,tile);
      ctx.fill();
    }));
    ctx.font='600 27px system-ui, sans-serif';ctx.fillStyle='#172a45';
    ctx.fillText(summary,w/2,y0+bh+48,w-60);
    // Encoding synchronously keeps the original button-tap activation
    // available for the native sharing sheet.
    const binary=atob(canvas.toDataURL('image/png').split(',')[1]);
    const bytes=Uint8Array.from(binary,ch=>ch.charCodeAt(0));
    return new File([bytes],'crossreveal-'+(serial>0?serial:practice?'practice-'+Number(practice[1]):'archive-'+Number(archive?archive[1]:1))+'.png',{type:'image/png'});
  }
  async function copy(text) {
    if(navigator.clipboard?.writeText){
      try{await navigator.clipboard.writeText(text);return true}catch{}
    }
    // Older webviews may not provide the asynchronous clipboard API.
    const box=document.createElement('textarea');
    box.value=text;box.style.cssText='position:fixed;left:0;top:0;opacity:0;pointer-events:none';
    document.body.append(box);box.select();
    try{return document.execCommand('copy')}catch{return false}finally{box.remove()}
  }
  share.onclick=async()=>{
    if(getComputedStyle(finish).display==='none')return;
    if(status)status.textContent='';
    try{
      const rows=pattern(), text=textResult(rows);
      if(typeof navigator.share==='function'){
        let filePayload;
        try{
          if(typeof navigator.canShare==='function'){
            const file=imageResult(rows);
            const payload={files:[file],text:playURL};
            if(navigator.canShare(payload))filePayload=payload;
          }
        }catch{/* text remains available */}
        if(filePayload){
          try{await navigator.share(filePayload);return}
          catch(e){if(e.name==='AbortError')return;/* try text/copy instead */}
        }
        try{await navigator.share({text});return}
        catch(e){if(e.name==='AbortError')return}
      }
      if(status)status.textContent=await copy(text)?'Copied!':'Sharing unavailable on this device.';
    }catch(e){if(status&&e.name!=='AbortError')status.textContent='Sharing unavailable on this device.'}
  };
})();
