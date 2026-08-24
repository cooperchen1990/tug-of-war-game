const $ = (selector) => document.querySelector(selector);
const rope = $('#rope');
const startBtn = $('#startBtn');
const tapButton = $('#tapButton');
const statusText = $('#status');
const countdown = $('#countdown');
const dialog = $('#resultDialog');

const settings = {
  easy: { cpu: 7.0, label: '輕鬆' },
  normal: { cpu: 9.2, label: '標準' },
  hard: { cpu: 11.2, label: '高手' },
};

let state = { playing:false, position:0, hits:0, combo:0, maxCombo:0, lastHit:0, playerRate:0 };
let frameId = 0;
let lastFrame = 0;
let audioOn = true;
let audioContext;

function tone(frequency, duration = .05, type = 'square', volume = .035, delay = 0) {
  if (!audioOn) return;
  audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const start = audioContext.currentTime + delay;
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(.001, start + duration);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start(start);
  oscillator.stop(start + duration);
}

function countdownSound(finalBeat) {
  if (finalBeat) {
    tone(180, .12, 'sawtooth', .06);
    tone(360, .18, 'square', .045, .07);
    tone(720, .25, 'sawtooth', .04, .14);
  } else {
    tone(150, .10, 'square', .055);
    tone(95, .14, 'sine', .07, .02);
  }
}

function resultSound(won) {
  const notes = won ? [392, 523, 659, 784] : [294, 247, 196, 147];
  notes.forEach((note, index) => tone(note, .22, won ? 'square' : 'sawtooth', .045, index * .11));
}

function render() {
  rope.style.transform = `translateX(calc(-50% + ${state.position * .37}%))`;
  $('#combo').textContent = state.combo;
  $('#bestCombo').textContent = state.maxCombo;
  $('#playerPower').textContent = Math.round(state.playerRate);
  $('#comboBar').style.setProperty('--combo', `${Math.min(100, state.combo * 5)}%`);
}

function pull() {
  if (!state.playing) return;
  const now = performance.now();
  const gap = now - state.lastHit;
  state.combo = gap < 520 ? state.combo + 1 : 1;
  state.maxCombo = Math.max(state.maxCombo, state.combo);
  state.lastHit = now;
  state.hits++;
  const burst = Math.max(1.35, 2.25 - state.combo * .015);
  state.position -= burst;
  state.playerRate = Math.min(99, state.playerRate * .65 + (gap ? 1000 / gap : 1) * 3.5);
  tapButton.classList.add('pressed');
  setTimeout(() => tapButton.classList.remove('pressed'), 70);
  const pitch = 125 + Math.min(420, state.combo * 9);
  tone(pitch, .045, state.combo > 12 ? 'sawtooth' : 'square', .045);
  if (state.combo > 0 && state.combo % 10 === 0) {
    tone(pitch * 1.5, .10, 'sawtooth', .04, .025);
  }
  render();
}

function gameLoop(time) {
  if (!state.playing) return;
  const dt = Math.min(.04, (time - lastFrame) / 1000 || 0);
  lastFrame = time;
  const base = settings[$('#difficulty').value].cpu;
  const variation = Math.sin(time / 800) * 1.4 + Math.random() * 1.2;
  state.position += (base + variation) * dt;
  state.playerRate *= Math.pow(.89, dt * 8);
  if (time - state.lastHit > 520) state.combo = 0;
  $('#cpuPower').textContent = Math.round(base + variation);
  render();
  if (state.position <= -100) return endGame(true);
  if (state.position >= 100) return endGame(false);
  frameId = requestAnimationFrame(gameLoop);
}

async function beginGame() {
  if (state.playing) return;
  dialog.close();
  startBtn.disabled = true;
  $('#difficulty').disabled = true;
  for (const word of ['3', '2', '1', '拉！']) {
    countdown.textContent = word;
    countdown.classList.remove('show');
    void countdown.offsetWidth;
    countdown.classList.add('show');
    countdownSound(word === '拉！');
    await new Promise(resolve => setTimeout(resolve, word === '拉！' ? 500 : 650));
  }
  countdown.classList.remove('show');
  state = { playing:true, position:0, hits:0, combo:0, maxCombo:0, lastHit:0, playerRate:0 };
  statusText.textContent = '比賽進行中——用最快速度連打！';
  tapButton.disabled = false;
  lastFrame = performance.now();
  frameId = requestAnimationFrame(gameLoop);
}

function endGame(won) {
  state.playing = false;
  cancelAnimationFrame(frameId);
  tapButton.disabled = true;
  startBtn.disabled = false;
  $('#difficulty').disabled = false;
  statusText.textContent = won ? '精彩勝利！準備好可以再挑戰。' : '差一點！調整節奏再試一次。';
  $('#resultTitle').textContent = won ? '你贏了！' : '電腦獲勝';
  $('#resultText').textContent = won ? '漂亮的連打節奏，紅旗已經進入你的領地。' : '別灰心，穩定而快速的連打就是致勝關鍵。';
  $('#totalHits').textContent = state.hits;
  $('#maxCombo').textContent = state.maxCombo;
  resultSound(won);
  setTimeout(() => dialog.showModal(), 350);
}

function returnHome() {
  dialog.close();
  state = { playing:false, position:0, hits:0, combo:0, maxCombo:0, lastHit:0, playerRate:0 };
  cancelAnimationFrame(frameId);
  tapButton.disabled = true;
  startBtn.disabled = false;
  $('#difficulty').disabled = false;
  $('#cpuPower').textContent = '0';
  statusText.textContent = '按「開始比賽」準備挑戰';
  render();
}

window.addEventListener('keydown', (event) => {
  if (['Space', 'KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
    event.preventDefault();
    if (!event.repeat) pull();
  }
});
tapButton.addEventListener('pointerdown', pull);
startBtn.addEventListener('click', beginGame);
$('#againBtn').addEventListener('click', beginGame);
$('#restBtn').addEventListener('click', returnHome);
$('#soundBtn').addEventListener('click', () => {
  audioOn = !audioOn;
  $('#soundBtn').classList.toggle('muted', !audioOn);
  $('#soundBtn').setAttribute('aria-label', audioOn ? '關閉音效' : '開啟音效');
});
tapButton.disabled = true;
render();
