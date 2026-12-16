const elf = document.getElementById('holiday-elf');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const entrances = ['peek', 'drop', 'wave'];
let timer = null;

function gameIsVisible() {
  const menu = document.getElementById('modal-select-mode');
  return menu?.hasAttribute('hidden') && !reduceMotion.matches;
}

function showElf() {
  if (!elf || !gameIsVisible()) return scheduleElf();
  const entrance = entrances[Math.floor(Math.random() * entrances.length)];
  elf.className = `holiday-elf holiday-elf--${entrance}`;
  elf.hidden = false;
  window.setTimeout(() => {
    elf.hidden = true;
  }, entrance === 'drop' ? 5200 : 4400);
  scheduleElf();
}

function scheduleElf() {
  window.clearTimeout(timer);
  timer = window.setTimeout(showElf, 30000 + Math.random() * 30000);
}

reduceMotion.addEventListener?.('change', () => {
  if (reduceMotion.matches && elf) elf.hidden = true;
});

scheduleElf();
