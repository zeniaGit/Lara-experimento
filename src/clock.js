import { soundManager } from './audioManager.js';
import { clockRoundScore, clockFinalScore } from './clockRules.js';

const byId = (id) => document.getElementById(id);

const menu = byId('modal-select-mode');
const modal = byId('modal-clock-game');
const openButton = byId('btn-choose-clock');
const backButton = byId('clock-back');
const face = byId('clock-face');
const hourHand = byId('clock-hour-hand');
const minuteHand = byId('clock-minute-hand');
const digitalTime = byId('digital-time');
const digitalCard = byId('digital-clock-card');
const analogCard = byId('analog-clock-card');
const digitalRole = byId('digital-role');
const analogRole = byId('analog-role');
const digitalCaption = byId('digital-caption');
const instruction = byId('clock-instruction');
const speakButton = byId('clock-speak');
const progress = byId('clock-progress');
const hourSlider = byId('clock-hour-slider');
const minuteSlider = byId('clock-minute-slider');
const hourValue = byId('clock-hour-value');
const minuteValue = byId('clock-minute-value');
const hourLegend = byId('clock-hour-legend');
const minuteLegend = byId('clock-minute-legend');
const controls = modal.querySelector('.clock-controls');
const celebration = byId('clock-celebration');
const successMessage = byId('clock-time-caption');
const nextButton = byId('clock-next');
const confettiLayer = byId('clock-confetti');

const ROUND_COUNT = 8;
const praise = [
  '¡Buen trabajo!',
  '¡Bien hecho!',
  '¡Excelente!',
  '¡Lo has conseguido!',
  '¡Qué bien leíste la hora!',
  '¡Lo has clavado!',
];
const hourNames = {
  1: 'una', 2: 'dos', 3: 'tres', 4: 'cuatro', 5: 'cinco', 6: 'seis',
  7: 'siete', 8: 'ocho', 9: 'nueve', 10: 'diez', 11: 'once', 12: 'doce',
};
const minuteNames = { 5: 'cinco', 10: 'diez', 20: 'veinte', 25: 'veinticinco' };
const confettiColors = ['#ff6b6b', '#ffd166', '#72d6bd', '#8e72df', '#54b9ef', '#ff91bf'];

let questionNumber = 0;
let direction = 'digital-to-analog';
let sourceHour = 10;
let sourceMinute = 10;
let targetHour = 12;
let targetMinute = 0;
let digitalTargetHasInput = false;
let roundComplete = false;
let finalScreen = false;
let roundStartedAt = 0;
let totalStartedAt = 0;
let roundScores = [];
let totalElapsed = 0;

function makeClockFace() {
  const ticks = byId('clock-ticks');
  const numbers = byId('clock-numbers');

  for (let index = 0; index < 60; index += 1) {
    const tick = document.createElement('span');
    tick.className = `clock-tick${index % 5 === 0 ? ' major' : ''}`;
    tick.style.setProperty('--tick-angle', `${index * 6}deg`);
    ticks.appendChild(tick);
  }

  for (let value = 1; value <= 12; value += 1) {
    const number = document.createElement('span');
    const angle = (value * 30 - 90) * (Math.PI / 180);
    // Los números deben sentarse cerca de las marcas, no en un círculo
    // interior demasiado pequeño. El porcentaje se calcula sobre la esfera
    // real del reloj y se mantiene centrado en todos los tamaños.
    const radius = 43;
    number.className = 'clock-number';
    number.textContent = String(value);
    number.style.left = `${50 + Math.cos(angle) * radius}%`;
    number.style.top = `${50 + Math.sin(angle) * radius}%`;
    numbers.appendChild(number);
  }
}

function spokenTime(hour, minute) {
  if (minute === 0) {
    return hour === 1 ? 'Es la una en punto' : `Son las ${hourNames[hour]} en punto`;
  }

  if (minute === 15 || minute === 30) {
    const phrase = minute === 15 ? 'y cuarto' : 'y media';
    return hour === 1 ? `Es la una ${phrase}` : `Son las ${hourNames[hour]} ${phrase}`;
  }

  const nextHour = (hour % 12) + 1;
  const minutesUntil = 60 - minute;
  const phrase = minutesUntil === 15 ? 'menos cuarto' : `menos ${minuteNames[minutesUntil]}`;
  return nextHour === 1
    ? `Es la una ${phrase}`
    : `Son las ${hourNames[nextHour]} ${phrase}`;
}

function timeText(hour, minute) {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function timeLabel(hour, minute) {
  return spokenTime(hour, minute).replace(/[¡!]/g, '');
}

function speakChallengeTime() {
  if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(timeLabel(sourceHour, sourceMinute));
  utterance.lang = 'es-ES';
  utterance.rate = 0.82;
  utterance.pitch = 1.05;
  window.speechSynthesis.speak(utterance);
}

function setControlLabels() {
  if (direction === 'digital-to-analog') {
    instruction.textContent = 'Copia la hora digital en el reloj de agujas.';
    digitalRole.textContent = 'TE DICE LA HORA';
    analogRole.textContent = 'TU TURNO: AJUSTA LAS AGUJAS';
    digitalCaption.textContent = 'Lee las horas y los minutos que aparecen.';
    hourLegend.innerHTML = '<span class="control-emoji" aria-hidden="true">🟣</span> Aguja corta <span class="control-hint">(horas)</span>';
    minuteLegend.innerHTML = '<span class="control-emoji" aria-hidden="true">🟠</span> Aguja larga <span class="control-hint">(minutos)</span>';
    hourSlider.setAttribute('aria-label', 'Ajustar la aguja de las horas');
    minuteSlider.setAttribute('aria-label', 'Ajustar la aguja de los minutos');
    controls.setAttribute('aria-label', 'Ajustar las agujas del reloj');
  } else {
    instruction.textContent = 'Mira el reloj de agujas y pon esa hora en el digital.';
    digitalRole.textContent = 'TU TURNO: ELIGE LA HORA';
    analogRole.textContent = 'TE DICE LA HORA';
    digitalCaption.textContent = 'Elige las horas y los minutos con los controles.';
    hourLegend.innerHTML = '<span class="control-emoji" aria-hidden="true">🟣</span> Horas <span class="control-hint">(reloj digital)</span>';
    minuteLegend.innerHTML = '<span class="control-emoji" aria-hidden="true">🟠</span> Minutos <span class="control-hint">(reloj digital)</span>';
    hourSlider.setAttribute('aria-label', 'Elegir las horas del reloj digital');
    minuteSlider.setAttribute('aria-label', 'Elegir los minutos del reloj digital');
    controls.setAttribute('aria-label', 'Elegir la hora del reloj digital');
  }

  digitalCard.classList.toggle('is-source', direction === 'digital-to-analog');
  digitalCard.classList.toggle('is-target', direction === 'analog-to-digital');
  analogCard.classList.toggle('is-source', direction === 'analog-to-digital');
  analogCard.classList.toggle('is-target', direction === 'digital-to-analog');
}

function renderTime() {
  const digitalIsTarget = direction === 'analog-to-digital';
  const visibleDigitalTime = digitalIsTarget
    ? (digitalTargetHasInput ? timeText(targetHour, targetMinute) : '--:--')
    : timeText(sourceHour, sourceMinute);
  const analogHour = digitalIsTarget ? sourceHour : targetHour;
  const analogMinute = digitalIsTarget ? sourceMinute : targetMinute;
  const minuteAngle = analogMinute * 6;
  const hourAngle = ((analogHour % 12) + analogMinute / 60) * 30;

  digitalTime.textContent = visibleDigitalTime;
  digitalTime.classList.toggle('is-blank', digitalIsTarget && !digitalTargetHasInput);
  digitalTime.setAttribute('aria-label', digitalIsTarget
    ? (digitalTargetHasInput
      ? `Hora digital elegida: ${timeLabel(targetHour, targetMinute)}`
      : 'Elige una hora digital con los controles')
    : `Hora digital: ${timeLabel(sourceHour, sourceMinute)}`);

  hourHand.style.transform = `rotate(${hourAngle}deg)`;
  minuteHand.style.transform = `rotate(${minuteAngle}deg)`;
  face.setAttribute('aria-label', `Reloj analógico: ${timeLabel(analogHour, analogMinute)}`);
  hourValue.textContent = String(targetHour);
  minuteValue.textContent = String(targetMinute).padStart(2, '0');
  hourSlider.value = String(targetHour);
  minuteSlider.value = String(targetMinute);
  hourSlider.setAttribute('aria-valuetext', `${targetHour} ${targetHour === 1 ? 'hora' : 'horas'}`);
  const minuteDescription = {
    0: 'en punto',
    15: 'y cuarto',
    30: 'y media',
    45: 'menos cuarto',
  }[targetMinute] ?? `${targetMinute} minutos`;
  minuteSlider.setAttribute('aria-valuetext', minuteDescription);

  if (!roundComplete && questionNumber > 0 && targetHour === sourceHour && targetMinute === sourceMinute) {
    completeRound();
  }
}

function pickSourceTime() {
  const importantMinutes = [0, 15, 30, 45];
  do {
    sourceHour = Math.floor(Math.random() * 12) + 1;
    sourceMinute = importantMinutes[Math.floor(Math.random() * importantMinutes.length)];
  } while (sourceHour === 12 && sourceMinute === 0);
}

function startRound() {
  if (questionNumber >= ROUND_COUNT) {
    showFinalScreen();
    return;
  }

  questionNumber += 1;
  roundStartedAt = performance.now();
  if (questionNumber === 1) totalStartedAt = roundStartedAt;
  direction = questionNumber % 2 === 1 ? 'digital-to-analog' : 'analog-to-digital';
  pickSourceTime();
  targetHour = 12;
  targetMinute = 0;
  digitalTargetHasInput = false;
  roundComplete = false;
  finalScreen = false;
  progress.textContent = `${questionNumber} / ${ROUND_COUNT}`;
  nextButton.hidden = true;
  nextButton.textContent = questionNumber === ROUND_COUNT ? 'Terminar' : 'Siguiente reto';
  celebration.hidden = true;
  controls.classList.remove('is-locked');
  hourSlider.disabled = false;
  minuteSlider.disabled = false;
  modal.querySelectorAll('.clock-step-button').forEach((button) => { button.disabled = false; });
  setControlLabels();
  renderTime();
  window.setTimeout(speakChallengeTime, 180);
}

function setConfetti() {
  confettiLayer.replaceChildren();
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const viewportWidth = window.innerWidth;
  for (let index = 0; index < 90; index += 1) {
    const piece = document.createElement('span');
    const spark = Math.random() > 0.72;
    piece.className = 'clock-confetti';
    piece.style.setProperty('--left', `${Math.random() * 100}%`);
    piece.style.setProperty('--width', spark ? '7px' : `${6 + Math.random() * 6}px`);
    piece.style.setProperty('--height', spark ? '7px' : `${9 + Math.random() * 10}px`);
    piece.style.setProperty('--shape', spark ? '2px' : '2px');
    piece.style.setProperty('--color', confettiColors[Math.floor(Math.random() * confettiColors.length)]);
    piece.style.setProperty('--drift', `${(Math.random() - 0.5) * Math.min(viewportWidth * 0.55, 360)}px`);
    piece.style.setProperty('--start-rotation', `${Math.random() * 180}deg`);
    piece.style.setProperty('--turn', `${360 + Math.random() * 1080}deg`);
    piece.style.setProperty('--duration', `${2.1 + Math.random() * 1.4}s`);
    piece.style.setProperty('--delay', `${Math.random() * 0.45}s`);
    confettiLayer.appendChild(piece);
  }

  window.setTimeout(() => confettiLayer.replaceChildren(), 4100);
}

function completeRound() {
  if (roundComplete) return;
  roundComplete = true;
  const roundElapsed = Math.max(0, (performance.now() - roundStartedAt) / 1000);
  roundScores.push(clockRoundScore(roundElapsed));
  controls.classList.add('is-locked');
  hourSlider.disabled = true;
  minuteSlider.disabled = true;
  modal.querySelectorAll('.clock-step-button').forEach((button) => { button.disabled = true; });
  successMessage.textContent = praise[Math.floor(Math.random() * praise.length)];
  byId('clock-success-detail').textContent = `${timeText(sourceHour, sourceMinute)} · ${timeLabel(sourceHour, sourceMinute)}.`;
  celebration.hidden = false;
  nextButton.textContent = questionNumber === ROUND_COUNT ? 'Ver resultado' : 'Siguiente reto';
  nextButton.hidden = false;
  soundManager.playClockChime();
  soundManager.playGlitter();
  setConfetti();
}

function showFinalScreen() {
  finalScreen = true;
  totalElapsed = Math.max(0, (performance.now() - totalStartedAt) / 1000);
  progress.textContent = `${ROUND_COUNT} / ${ROUND_COUNT}`;
  instruction.textContent = '¡Has superado todos los retos!';
  successMessage.textContent = `¡${clockFinalScore(roundScores)} puntos!`;
  byId('clock-success-detail').textContent = `${totalElapsed.toFixed(1)} s en total · ${roundScores.length} retos completados.`;
  byId('clock-success-detail').textContent = `${timeText(sourceHour, sourceMinute)} · ${timeLabel(sourceHour, sourceMinute)}.`;
  celebration.hidden = false;
  nextButton.textContent = 'Jugar otra vez';
  nextButton.hidden = false;
  controls.hidden = true;
  digitalRole.textContent = '¡LO LOGRASTE!';
  analogRole.textContent = '¡LO LOGRASTE!';
  digitalCard.classList.remove('is-target');
  analogCard.classList.remove('is-target');
  digitalCard.classList.remove('is-source');
  analogCard.classList.remove('is-source');
  soundManager.playClockChime();
  soundManager.playGlitter();
  setConfetti();
}

function updateFromSlider() {
  targetHour = Number(hourSlider.value);
  targetMinute = Number(minuteSlider.value);
  if (direction === 'analog-to-digital') digitalTargetHasInput = true;
  renderTime();
}

function stepTime(control, step) {
  if (control === 'hour') {
    targetHour = ((targetHour - 1 + step + 12) % 12) + 1;
  } else {
    targetMinute = (targetMinute + step * 15 + 60) % 60;
  }
  if (direction === 'analog-to-digital') digitalTargetHasInput = true;
  renderTime();
}

function openClock() {
  menu?.setAttribute('hidden', '');
  modal?.removeAttribute('hidden');
  questionNumber = 0;
  roundScores = [];
  totalElapsed = 0;
  controls.hidden = false;
  confettiLayer.replaceChildren();
  startRound();
  backButton?.focus();
}

function closeClock() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  modal?.setAttribute('hidden', '');
  menu?.removeAttribute('hidden');
  openButton?.focus();
}

function onNext() {
  if (finalScreen) {
    questionNumber = 0;
    roundScores = [];
    totalElapsed = 0;
    controls.hidden = false;
    startRound();
    return;
  }
  startRound();
}

makeClockFace();
openButton?.addEventListener('click', openClock);
backButton?.addEventListener('click', closeClock);
hourSlider?.addEventListener('input', updateFromSlider);
minuteSlider?.addEventListener('input', updateFromSlider);
nextButton?.addEventListener('click', onNext);
speakButton?.addEventListener('click', speakChallengeTime);

modal?.addEventListener('click', (event) => {
  if (event.target === modal) closeClock();
});

modal?.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeClock();
});

modal?.querySelectorAll('[data-clock-control]').forEach((button) => {
  button.addEventListener('click', () => {
    stepTime(button.dataset.clockControl, Number(button.dataset.step));
  });
});
