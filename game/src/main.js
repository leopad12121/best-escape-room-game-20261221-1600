// main.js — wiring: renders the room, routes clicks into puzzles.js,
// runs the timer and the stall-only hint, and stages ?shot= states so
// screenshots are real renders of this exact code.

import { renderRoom, inspectArt, INSPECT_TEXT } from './room.js';
import { Inventory, ITEMS } from './inventory.js';
import { freshState, interact, tryDial, tryKeypad, currentObjective, hintFor } from './puzzles.js';
import { unlockAudio, sfx } from './audio.js';

const $ = (id) => document.getElementById(id);
const roomEl = $('room');
const toastEl = $('toast');
const objectiveEl = $('objective');
const timerEl = $('timer');
const hintButton = $('hint-button');

let state = freshState();
let startedAt = null;
let toastTimer = null;

const inventory = new Inventory($('inventory'), $('selected-label'), (selected) => {
  if (selected) showToast(ITEMS[selected].blurb, 3600);
  sfx.click();
});

function fmtTime(ms) {
  const total = Math.floor(ms / 1000);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function showToast(text, ms = 4200) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms);
}

function refresh() {
  roomEl.innerHTML = renderRoom(state);
  for (const el of roomEl.querySelectorAll('[data-hotspot]')) {
    el.addEventListener('click', () => onHotspot(el.dataset.hotspot));
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onHotspot(el.dataset.hotspot); }
    });
  }
  objectiveEl.textContent = state.won ? 'Out — before the ninth bell.' : currentObjective(state, inventory);
  inventory.render();
}

function markProgress() {
  state.lastProgressAt = Date.now();
  hintButton.disabled = true;
}

function onHotspot(id) {
  if (!state.started || state.won) return;
  unlockAudio();
  state.clicks++;
  const outcome = interact(state, inventory, id);
  if (outcome.sound) sfx[outcome.sound]();
  else if (outcome.kind === 'say') sfx.click();
  if (outcome.kind === 'progress') { markProgress(); showToast(outcome.text, 5200); refresh(); }
  else if (outcome.kind === 'inspect') openInspect(outcome.id);
  else if (outcome.kind === 'dial') openDial();
  else if (outcome.kind === 'keypad') openKeypad();
  else if (outcome.kind === 'win') winGame(outcome.text);
  else showToast(outcome.text);
}

function openInspect(id) {
  const info = INSPECT_TEXT[id];
  $('inspect-title').textContent = info.title;
  $('inspect-art').innerHTML = inspectArt(id);
  $('inspect-body').textContent = info.body;
  $('inspect-panel').hidden = false;
  sfx.click();
}
$('inspect-close').addEventListener('click', () => { $('inspect-panel').hidden = true; });

function openModal(title, subtitle, bodyHtml) {
  $('modal-title').textContent = title;
  $('modal-subtitle').textContent = subtitle;
  $('modal-body').innerHTML = bodyHtml;
  $('modal-feedback').textContent = '';
  $('modal-backdrop').hidden = false;
}
function closeModal() { $('modal-backdrop').hidden = true; }
$('modal-close').addEventListener('click', closeModal);
$('modal-backdrop').addEventListener('click', (e) => { if (e.target.id === 'modal-backdrop') closeModal(); });

function modalFeedback(text, bad = false) {
  $('modal-feedback').textContent = text;
  if (bad) {
    const modal = $('modal');
    modal.classList.remove('shake');
    void modal.offsetWidth;
    modal.classList.add('shake');
  }
}

function openDial() {
  const labels = ['GULLS?', 'WAVES?', 'MOON?'];
  openModal('The desk dial lock', 'Three brass wheels. The room knows the numbers.', `
    <div class="dial-row">${state.dial.map((n, i) => `
      <div class="dial">
        <button type="button" data-dial="${i}" data-dir="1" aria-label="wheel ${i + 1} up">▲</button>
        <div class="dial-wheel" id="dial-wheel-${i}">${n}</div>
        <button type="button" data-dial="${i}" data-dir="-1" aria-label="wheel ${i + 1} down">▼</button>
        <span class="dial-label">${labels[i]}</span>
      </div>`).join('')}
    </div>
    <button type="button" class="modal-open-button" id="dial-try">TURN THE HANDLE</button>`);
  for (const btn of document.querySelectorAll('[data-dial]')) {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.dial);
      state.dial[i] = (state.dial[i] + Number(btn.dataset.dir) + 10) % 10;
      $(`dial-wheel-${i}`).textContent = state.dial[i];
      sfx.dialTick();
    });
  }
  $('dial-try').addEventListener('click', () => {
    const result = tryDial(state, inventory);
    if (result.ok) {
      sfx.unlock(); markProgress(); closeModal(); showToast(result.text, 5600); refresh();
    } else {
      sfx.denied(); modalFeedback(result.text, true);
    }
  });
}

function openKeypad() {
  state.keypadEntry = '';
  openModal('The safe keypad', 'Four digits. The keeper set it to an hour.', `
    <div class="keypad-display" id="keypad-display">····</div>
    <div class="keypad-grid">
      ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-key="${n}">${n}</button>`).join('')}
      <button type="button" class="wide-action" data-key="clear">CLEAR</button>
      <button type="button" data-key="0">0</button>
      <button type="button" class="wide-action" data-key="enter">OPEN</button>
    </div>`);
  const display = () => {
    $('keypad-display').textContent = state.keypadEntry.padEnd(4, '·');
  };
  for (const btn of document.querySelectorAll('[data-key]')) {
    btn.addEventListener('click', () => {
      const key = btn.dataset.key;
      if (key === 'clear') { state.keypadEntry = ''; sfx.click(); }
      else if (key === 'enter') {
        const result = tryKeypad(state, inventory);
        if (result.ok) {
          sfx.unlock(); markProgress(); closeModal(); showToast(result.text, 6200); refresh();
          return;
        }
        sfx.denied(); modalFeedback(result.text, true);
      } else if (state.keypadEntry.length < 4) {
        state.keypadEntry += key;
        sfx.keyBeep();
      }
      display();
    });
  }
  display();
}

function winGame(text) {
  sfx.win();
  refresh();
  const elapsed = startedAt ? fmtTime(Date.now() - startedAt) : '00:00';
  $('win-stats').textContent =
    `${text} Escaped in ${elapsed} · ${state.clicks} clicks · ${state.hintsUsed} hint${state.hintsUsed === 1 ? '' : 's'}. ` +
    'The tide takes the room; the bell rings for nobody.';
  $('win-panel').hidden = false;
  showToast('The padlock falls. Cold, clean air.', 6000);
}

function startGame() {
  state = freshState();
  state.started = true;
  state.lastProgressAt = Date.now();
  startedAt = Date.now();
  inventory.held = [];
  inventory.selected = null;
  $('intro-panel').hidden = true;
  $('win-panel').hidden = true;
  $('inspect-panel').hidden = true;
  closeModal();
  hintButton.disabled = true;
  refresh();
  showToast('Locked in with the storm. Three locks, one room — everything you need is already here.', 5600);
}

$('intro-start').addEventListener('click', () => { unlockAudio(); sfx.bell(); startGame(); });
$('win-again').addEventListener('click', startGame);
$('restart-button').addEventListener('click', startGame);

hintButton.addEventListener('click', () => {
  if (hintButton.disabled) return;
  state.hintsUsed++;
  state.lastProgressAt = Date.now();
  hintButton.disabled = true;
  showToast(`Hint: ${hintFor(state, inventory)}`, 7000);
  sfx.click();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closeModal(); $('inspect-panel').hidden = true; }
  if ((e.key === 'h' || e.key === 'H') && !hintButton.disabled) hintButton.click();
  if (!$('modal-backdrop').hidden && /^[0-9]$/.test(e.key) && $('keypad-display')) {
    const btn = document.querySelector(`[data-key="${e.key}"]`);
    if (btn) btn.click();
  }
  if (!$('modal-backdrop').hidden && e.key === 'Enter' && $('keypad-display')) {
    const btn = document.querySelector('[data-key="enter"]');
    if (btn) btn.click();
  }
});

// Timer + the stall rule: a hint exists only after 40 seconds without
// progress, so the room never nags a player who is getting somewhere.
setInterval(() => {
  if (state.started && !state.won && startedAt) {
    timerEl.textContent = fmtTime(Date.now() - startedAt);
    if (Date.now() - state.lastProgressAt > 40000) hintButton.disabled = false;
  }
}, 250);

// Screenshot staging: ?shot=cover|keypad|inspect|win renders a real
// mid-game state of this same code, so captures show the true room.
function stageShot(name) {
  startGame();
  startedAt = Date.now() - 184000;
  timerEl.textContent = '03:04';
  state.rugLifted = true;
  state.ventOpen = true;
  state.powered = true;
  inventory.add('screwdriver');
  if (name === 'cover') {
    state.drawerOpen = true;
    state.dial = [3, 7, 1];
    inventory.add('brassKey');
    inventory.add('tideLog');
    state.cabinetOpen = true;
    refresh();
    showToast('Drawer open, cabinet open — the keypad safe is awake and waiting for its hour.', 60000);
  } else if (name === 'keypad') {
    toastEl.classList.remove('show');
    state.drawerOpen = true;
    state.dial = [3, 7, 1];
    state.cabinetOpen = true;
    inventory.add('brassKey');
    inventory.add('tideLog');
    refresh();
    openKeypad();
    state.keypadEntry = '042';
    $('keypad-display').textContent = '042·';
    modalFeedback('Low water, from the keeper\u2019s own log…');
  } else if (name === 'inspect') {
    refresh();
    openInspect('painting');
    showToast('A clue in plain sight: count what the painter counted.', 60000);
  } else if (name === 'win') {
    toastEl.classList.remove('show');
    state.drawerOpen = true;
    state.dial = [3, 7, 1];
    state.cabinetOpen = true;
    state.safeOpen = true;
    state.shutterRaised = true;
    state.doorOpen = true;
    state.won = true;
    inventory.add('screwdriver');
    inventory.add('tideLog');
    inventory.add('crank');
    refresh();
    $('win-stats').textContent =
      'The padlock falls. Escaped in 03:04 · 23 clicks · 0 hints. The tide takes the room; the bell rings for nobody.';
    $('win-panel').hidden = false;
  }
  window.__shotReady = true;
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);
else refresh();
