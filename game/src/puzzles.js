// puzzles.js — the lock chain: what is true, what each click does, and
// the order the room wants to be understood in. Rendering lives elsewhere.
//
// The chain, end to end:
//   rug -> screwdriver -> vent -> fuse -> fuse box powers the safe keypad
//   painting (3 gulls, 7 waves, 1 moon) -> desk dial 3-7-1 -> brass key
//   brass key -> cabinet -> tide log (low water 04:25) -> safe keypad 0425
//   safe -> iron key + crank -> crank raises the shutter FIRST, then the
//   iron key turns in the padlock. Key before shutter: the teeth would snap.

export const DIAL_ANSWER = [3, 7, 1];
export const KEYPAD_ANSWER = '0425';

export function freshState() {
  return {
    started: false,
    won: false,
    rugLifted: false,
    ventOpen: false,
    powered: false,
    drawerOpen: false,
    cabinetOpen: false,
    safeOpen: false,
    shutterRaised: false,
    doorOpen: false,
    dial: [0, 0, 0],
    keypadEntry: '',
    clicks: 0,
    hintsUsed: 0,
    lastProgressAt: 0,
    seen: new Set(),
  };
}

export const OBJECTIVES = [
  { done: (s, inv) => inv.has('screwdriver') || s.ventOpen, text: 'Search the room. Keepers hide tools where feet forget.' },
  { done: (s) => s.powered, text: 'Something here is starved of power. Feed it.' },
  { done: (s) => s.drawerOpen, text: 'The desk dial wants three numbers the room is already showing you.' },
  { done: (s, inv) => inv.has('tideLog') || s.safeOpen, text: 'A brass key, a locked cabinet, and the keeper\u2019s habits.' },
  { done: (s) => s.safeOpen, text: 'The safe remembers an hour. Whose, and which?' },
  { done: (s) => s.shutterRaised, text: 'Iron key in hand — but read the safe\u2019s warning before you turn it.' },
  { done: (s) => s.doorOpen, text: 'Now. Turn the iron key.' },
];

export function currentObjective(state, inv) {
  for (const step of OBJECTIVES) if (!step.done(state, inv)) return step.text;
  return 'Out. Before the ninth bell.';
}

// Hints are earned by stalling, never offered up front: main.js only
// enables the button after 40 quiet seconds, and each press goes deeper.
export const HINTS = [
  'The rug has a lump in it. Keepers always hide the first tool low.',
  'Four screws hold the vent. You are carrying exactly that shape.',
  'The painting is not decoration: count gulls, waves, moon — in that order.',
  'The cabinet log names an hour the sea lets go. Safes like hours.',
  'Raise the shutter with the crank before the iron key ever turns.',
];

export function hintFor(state, inv) {
  if (!inv.has('screwdriver') && !state.ventOpen) return HINTS[0];
  if (!state.powered) return HINTS[1];
  if (!state.drawerOpen) return HINTS[2];
  if (!state.safeOpen) return HINTS[3];
  return HINTS[4];
}

// One entry point for every hotspot. Returns an outcome describing what
// the room should say/show; main.js performs it (toast, modal, sound).
export function interact(state, inv, hotspot) {
  const sel = inv.selected;
  const say = (text, extra = {}) => ({ kind: 'say', text, ...extra });
  const progress = (text, extra = {}) => ({ kind: 'progress', text, ...extra });

  switch (hotspot) {
    case 'rug':
      if (state.rugLifted) return say('Bare boards under the rug, and a screwdriver-shaped dust print.');
      state.rugLifted = true;
      inv.add('screwdriver');
      return progress('Under the rug: a stubby screwdriver. Taken.', { sound: 'pickup' });

    case 'vent':
      if (state.ventOpen) return say('The vent gapes. Nothing left but cold air and gull feathers.');
      if (sel !== 'screwdriver') return say('A vent, four flat-head screws, and something ceramic glinting inside.');
      state.ventOpen = true;
      inv.add('fuse');
      inv.clearSelection();
      return progress('Four screws out. Inside: a ceramic fuse, unblown. Taken.', { sound: 'unlock' });

    case 'fusebox':
      if (state.powered) return say('The fuse hums. Somewhere, a keypad has woken up.');
      if (sel !== 'fuse') return say('A fuse box with one empty ceramic socket. The room\u2019s small lights are dead.');
      state.powered = true;
      inv.remove('fuse');
      return progress('The fuse seats with a click. The safe\u2019s keypad glows green.', { sound: 'unlock' });

    case 'painting':
      return { kind: 'inspect', id: 'painting' };

    case 'clock':
      return { kind: 'inspect', id: 'clock' };

    case 'tidechart':
      return { kind: 'inspect', id: 'tidechart' };

    case 'books':
      return say('Salt-swollen logbooks, 1897 to now. Every keeper signed the same page: \u201CWind nothing backwards.\u201D');

    case 'lamp':
      return say(state.powered
        ? 'The lamp steadies. In its light the painting\u2019s gulls look almost counted.'
        : 'A dead lamp. Its cord runs to the fuse box, patient as rope.');

    case 'desk':
      if (state.drawerOpen) return say('The drawer stands open: oilcloth, twine, and the ghost of a brass key.');
      return { kind: 'dial' };

    case 'cabinet':
      if (state.cabinetOpen) return say('The cabinet holds oil cans and the space where the tide log sat.');
      if (sel !== 'brassKey') return say('A wall cabinet with a small brass lock, stamped with a wave.');
      state.cabinetOpen = true;
      inv.add('tideLog');
      inv.clearSelection();
      return progress('The brass key turns. Inside: the keeper\u2019s tide log. Taken — click it to read.', { sound: 'unlock' });

    case 'safe':
      if (state.safeOpen) return say('The safe yawns open. A note inside reads: \u201CShutter first, or the teeth snap.\u201D');
      if (!state.powered) return say('A steel safe. Its keypad is dark — no power, no opinion.', { sound: 'locked' });
      return { kind: 'keypad' };

    case 'winch':
      if (state.shutterRaised) return say('The shutter is up and locked off. The door is only a door now.');
      if (sel !== 'crank') return say('A winch with a square socket and no handle. It guards the door\u2019s storm shutter.');
      state.shutterRaised = true;
      inv.clearSelection();
      return progress('The crank bites. Chain over chain, the storm shutter climbs off the door.', { sound: 'creak' });

    case 'door':
      if (state.doorOpen) return say('Cold, clean air. Go.');
      if (sel === 'ironKey' && !state.shutterRaised) {
        return say('The key starts to turn — and the shutter\u2019s weight leans on it. \u201CShutter first, or the teeth snap.\u201D You stop.', { sound: 'locked' });
      }
      if (sel === 'ironKey' && state.shutterRaised) {
        state.doorOpen = true;
        state.won = true;
        inv.remove('ironKey');
        return { kind: 'win', text: 'The padlock falls. The door swings into the storm-washed dark.' };
      }
      return say(state.shutterRaised
        ? 'The shutter is up. Only the padlock argues now, and it wants an iron key.'
        : 'A riveted door, a storm shutter over it, and a padlock the size of a fist. Three arguments, one exit.', { sound: 'locked' });

    case 'window':
      return say('Black water, white teeth. The tide is at the rocks and climbing. The ninth bell is not far.');

    default:
      return say('Salt, dust, and the smell of lamp oil.');
  }
}

export function tryDial(state, inv) {
  const ok = state.dial.every((n, i) => n === DIAL_ANSWER[i]);
  if (!ok) return { ok: false, text: 'The drawer stays shut. The dials feel smug.' };
  state.drawerOpen = true;
  inv.add('brassKey');
  return { ok: true, text: '3 gulls, 7 waves, 1 moon. The drawer springs open: a brass key. Taken.' };
}

export function tryKeypad(state, inv) {
  if (state.keypadEntry !== KEYPAD_ANSWER) {
    state.keypadEntry = '';
    return { ok: false, text: 'A flat buzz. The safe keeps its hour to itself.' };
  }
  state.safeOpen = true;
  state.keypadEntry = '';
  inv.add('ironKey');
  inv.add('crank');
  return { ok: true, text: '04:25 — low water. The safe opens: an iron key, a winch crank, and a warning note.' };
}
