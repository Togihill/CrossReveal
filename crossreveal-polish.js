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
