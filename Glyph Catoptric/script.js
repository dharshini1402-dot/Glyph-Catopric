const $ = (id) => document.getElementById(id);
const targets = { a: 42, b: 206, c: 319 };
const initial = { a: 24, b: 118, c: 276 };
let angles = { ...initial };
let selected = 'a';
let seconds = 90;
let noise = 0;
let windPhase = 0;
let holdSeconds = 0;
let gameOver = false;
let alarmTimer;

const delta = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
const setText = (id, value) => { $(id).textContent = value; };

function beamPower() {
  const averageError = Object.keys(angles).reduce((sum, key) => sum + delta(angles[key], targets[key]), 0) / 3;
  return Math.max(0, Math.round(100 - averageError * 1.38));
}

function update() {
  const power = beamPower();
  const aligned = power >= 94;
  setText('intensity', `${power}%`);
  $('progressBar').style.width = `${power}%`;
  setText('statusValue', gameOver ? (seconds > 0 ? 'COURT ALERT' : 'WINDOW CLOSED') : aligned ? 'ON RECEIVER' : power > 65 ? 'NEAR ALIGNMENT' : 'ALIGNING');
  $('statusValue').classList.toggle('good', aligned && !gameOver);
  $('lockButton').disabled = !aligned || gameOver;
  setText('lockNote', gameOver ? 'Restart the watch to try again.' : aligned ? 'Hold the clean beam steady for 5 seconds.' : 'Tune all three obelisks to bring the beam home.');
  setText('noise', noise >= 100 ? 'AWAKE' : noise > 70 ? 'ALERT' : noise > 35 ? 'RESTLESS' : 'LOW');
  $('noiseMeter').textContent = noise;
  document.querySelector('.noise-value').classList.toggle('alert', noise > 35);
  setText('timeLeft', seconds);
  ['a', 'b', 'c'].forEach((key) => {
    setText(`angle${key.toUpperCase()}`, `${angles[key]}°`);
    const beam = $(`beam${key.toUpperCase()}`);
    beam.style.setProperty('--turn', `${angles[key]}deg`);
    beam.classList.toggle('aligned', delta(angles[key], targets[key]) < 8);
  });
  $('rotation').value = angles[selected];
  setText('rotationDisplay', `${angles[selected]}°`);
  $('scene').classList.toggle('alert', noise > 70);
}

function choose(key) {
  selected = key;
  document.querySelectorAll('.obelisk').forEach((button) => button.classList.toggle('active', button.dataset.ob === key));
  setText('selectedTitle', `Obelisk 0${key === 'a' ? 1 : key === 'b' ? 2 : 3}`);
  document.querySelector('.stone-stamp').textContent = key.toUpperCase();
  update();
}

function turn(amount, slider = false) {
  if (gameOver) return;
  const previous = angles[selected];
  angles[selected] = slider ? Number(amount) : (previous + amount + 360) % 360;
  const movement = delta(previous, angles[selected]);
  if (windPhase === 2 && movement > 5) {
    noise = Math.min(100, noise + Math.ceil(movement / 5) * 3);
    setText('eventLog', 'GUST SHAKES THE ETCHING · SENTRIES STIR');
    clearTimeout(alarmTimer);
    alarmTimer = setTimeout(() => update(), 1000);
  } else if (movement > 18) {
    noise = Math.min(100, noise + 2);
  }
  if (noise >= 100) finish(false, 'The sentries woke. The court is lost.');
  update();
}

function finish(won, message) {
  if (gameOver) return;
  gameOver = true;
  setText('statusValue', won ? 'COURT CHARGED' : 'WATCH ENDED');
  $('lockButton').disabled = true;
  $('lockNote').textContent = message;
  setText('eventLog', won ? 'SUCCESS · RECEIVER FULLY CHARGED' : 'MISSION FAILED · RESTART THE WATCH');
  $('scene').classList.toggle('victory', won);
  update();
  setText('statusValue', won ? 'COURT CHARGED' : 'WATCH ENDED');
  $('lockNote').textContent = message;
}

function restart() {
  angles = { ...initial };
  seconds = 90;
  noise = 0;
  windPhase = 0;
  holdSeconds = 0;
  gameOver = false;
  $('scene').classList.remove('victory');
  setText('eventLog', 'WIND SHIFT IN ~12 SECONDS');
  choose('a');
  update();
}

document.querySelectorAll('.obelisk').forEach((button) => button.addEventListener('click', () => choose(button.dataset.ob)));
$('rotation').addEventListener('input', (event) => turn(event.target.value, true));
$('turnLeft').addEventListener('click', () => turn(-5));
$('turnRight').addEventListener('click', () => turn(5));
$('lockButton').addEventListener('click', () => { if (beamPower() >= 94 && !gameOver) setText('lockNote', 'Keep hands off the controls. Hold the beam steady…'); });
$('restartButton').addEventListener('click', restart);
$('soundToggle').addEventListener('click', (event) => {
  const enabled = event.currentTarget.getAttribute('aria-pressed') !== 'true';
  event.currentTarget.setAttribute('aria-pressed', String(enabled));
  event.currentTarget.textContent = enabled ? 'SOUND ON' : 'SOUND OFF';
});

setInterval(() => {
  if (gameOver) return;
  seconds -= 1;
  if (beamPower() >= 94) {
    holdSeconds += 1;
    setText('lockNote', `Beam held steady · ${holdSeconds}/5 seconds`);
    if (holdSeconds >= 5) finish(true, 'The receiver is charged. The sentries never stirred.');
  } else holdSeconds = 0;
  if (seconds <= 0) finish(false, 'Sunrise passed before the receiver could be charged.');
  update();
}, 1000);

setInterval(() => {
  if (gameOver) return;
  windPhase = (windPhase + 1) % 3;
  const phases = [
    { speed: 12, direction: 'ENE ↗', status: 'EASING', advice: 'A calm pocket is opening. Adjust now.' },
    { speed: 8, direction: 'E ↗', status: 'CALM POCKET', advice: 'Ideal conditions. Turn the mirrors gently.' },
    { speed: 23, direction: 'SE ↘', status: 'GUSTING', advice: 'Gust front crossing. Keep adjustments small.' }
  ];
  const wind = phases[windPhase];
  setText('windSpeed', wind.speed);
  setText('windDirection', wind.direction);
  setText('windStatus', wind.status);
  setText('windAdvice', wind.advice);
  $('windFill').style.width = `${wind.speed * 3}%`;
  $('windFill').classList.toggle('gust', windPhase === 2);
  setText('eventLog', windPhase === 2 ? 'GUST FRONT CROSSING · HOLD STEADY' : `WIND SHIFT IN ~${(3 - windPhase) * 6} SECONDS`);
}, 6000);

update();


// Keyboard controls: 1–3 select a mirror, arrows rotate it, and R restarts the watch.
document.addEventListener('keydown', (event) => {
  if (event.target.matches('input, textarea, select, [contenteditable=true]')) return;
  const choices = { '1': 'a', '2': 'b', '3': 'c' };
  if (choices[event.key]) { choose(choices[event.key]); return; }
  if (event.key === 'ArrowLeft') { event.preventDefault(); turn(-5); }
  if (event.key === 'ArrowRight') { event.preventDefault(); turn(5); }
  if (event.key.toLowerCase() === 'r') restart();
});
