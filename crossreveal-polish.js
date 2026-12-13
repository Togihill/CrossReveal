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
