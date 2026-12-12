// Philosophers Fighting: a pixel brawl between thinkers, for two players.
// Each gamepad is one player; the keyboard works as well (two sets of keys).

// ---------- Layout and constants ----------

const W = 480;
const H = 270;
const GROUND = 236; // y of the floor: where the feet stand
const PX = 3; // one sprite pixel, in canvas units
const HALF_BODY = 14;
const BODY_H = 88;
const STAGE_MIN = 40;
const STAGE_MAX = W - 40;
const ROUND_FRAMES = 99 * 60;
const HURT_FRAMES = 20;
const GRAVITY = 0.45;
const JUMP_V = -8.4;
const SKIN = '#f0c8a0';
const INK = '#120d0a';
const FONT = '"Courier New", monospace';
const BALLOON_FONT = `600 9px ${FONT}`;
const BALLOON_BOLD = `bold 9px ${FONT}`;
const CX = W / 2;

// ---------- Canvas ----------

const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in index.html');

const canvas = document.createElement('canvas');
canvas.width = W;
canvas.height = H;
canvas.className = 'stage';
app.append(canvas);

const context = canvas.getContext('2d');
if (context === null) throw new Error('No 2D canvas support');
const ctx: CanvasRenderingContext2D = context;
ctx.imageSmoothingEnabled = false;

// ---------- Thinkers ----------

type Look = 'mustache' | 'glasses' | 'smoke' | 'bald' | 'wig' | 'hat';

interface Thinker {
  name: string;
  look: Look;
  coat: string;
  pants: string;
  hair: string;
  accent: string;
  claims: string[];
}

const THINKERS: Thinker[] = [
  {
    name: 'Nietzsche',
    look: 'mustache',
    coat: '#3d2e2a',
    pants: '#24201f',
    hair: '#6b4a2b',
    accent: '#c9a227',
    claims: [
      'What does not kill me makes me stronger. Also, you.',
      'God is dead. Your guard is not.',
      'Become who you are. Preferably in the face.',
      'I am not a man, I am dynamite. With a mustache.',
      'He who has a why to live can bear almost any how. Your how is hurting.',
      'Battle is the father of all things. Including this uppercut.',
    ],
  },
  {
    name: 'Fromm',
    look: 'glasses',
    coat: '#2d4a6b',
    pants: '#1f2f44',
    hair: '#9a9a9a',
    accent: '#e0e0e0',
    claims: [
      'Love is the active concern for the life of your nose.',
      'To have or to be? I have a fist, therefore I am a fist.',
      'Man is not a machine. Your jaw, however, is quite mechanical.',
      'The fear of freedom is the fear of this hook.',
      'Mature love is union under the condition of keeping your teeth.',
    ],
  },
  {
    name: 'Socrates',
    look: 'bald',
    coat: '#d9cfae',
    pants: '#b8ad8a',
    hair: '#bdbdbd',
    accent: '#8b7d55',
    claims: [
      'I know that I know nothing. I do know this hurts.',
      'The unexamined punch is not worth throwing.',
      'Hemlock is strong. Are you?',
      'Sit down, let us discuss your jaw.',
      'I am the gadfly of this ring, and this is the sting.',
    ],
  },
  {
    name: 'Kant',
    look: 'wig',
    coat: '#4a3d6b',
    pants: '#2c2540',
    hair: '#f4f4f4',
    accent: '#a58cd6',
    claims: [
      'Act only by that maxim which you would wish to be a universal knockout.',
      'Sapere aude! Aude to the face!',
      'Things in themselves hit harder than things for us.',
      'Duty commands: a right hook. Categorically.',
      'Reason alone is not enough. Add a knee.',
    ],
  },
  {
    name: 'Sartre',
    look: 'smoke',
    coat: '#1d1d22',
    pants: '#101014',
    hair: '#2a2a2a',
    accent: '#f2f2f2',
    claims: [
      'Hell is other people. Especially you.',
      'Existence precedes essence, and your essence is the floor.',
      'Man is condemned to be free, and you are condemned to be punched.',
      'Nausea is what I feel looking at your guard.',
      'I am responsible for everything, including this knee.',
    ],
  },
  {
    name: 'Descartes',
    look: 'hat',
    coat: '#7a1f2b',
    pants: '#3a1015',
    hair: '#6b4a2b',
    accent: '#1d1d1d',
    claims: [
      'I think, therefore I punch.',
      'I doubt, therefore I am standing. For now.',
      'Cogito, ergo sum. And you, ergo are down.',
      'Clear and distinct: this is a kick.',
      'Step one: doubt. Step two: the uppercut.',
    ],
  },
];

// What each thinker says after a kick. The punch claims are in THINKERS above.
const KICK_CLAIMS: Record<string, string[]> = {
  Nietzsche: [
    'Whatever is falling, push! Also, that is my shin.',
    'You have not yet become who you are, but your shin has.',
    'The eternal return of this kick, forever and ever.',
    'Beyond good and evil, and beyond your ribs.',
    'God is dead, but this roundhouse is very much alive.',
    'Joyful wisdom, delivered at knee height.',
  ],
  Fromm: [
    'Love is an art, and this kick is a very clear sentence.',
    'Freedom from your balance, freedom to fall.',
    'Productive orientation: my foot is productive.',
    'We market ourselves. This shin is for sale, and sold.',
    'Escape from freedom, starting with your knee.',
  ],
  Socrates: [
    'Tell me, friend, what is a kick? Ah, this one.',
    'I am wiser than you only in that my foot is higher.',
    'Know thyself, and then know your shin.',
    'A kick that is not examined is not worth kicking.',
    'Are you still standing? Then you misunderstood the question.',
  ],
  Kant: [
    'Act only as if the leg you raise were a universal law.',
    'Space and time are forms of intuition. So is this foot.',
    'Kick so that your maxim would hold for everyone.',
    'The categorical imperative has a shin.',
    'The sublime is this kick, seen from below.',
  ],
  Sartre: [
    'My leg is free, and you are the wall it chose.',
    'The kick is absurd, and I am its author.',
    'Bad faith: you claimed you were out of my range.',
    'Nothingness enters through your ribs.',
    'Existence kicks, essence falls.',
  ],
  Descartes: [
    'I kick, therefore my foot exists.',
    'Extension is what this leg has most of.',
    'My mind is clear, and my leg is distinct.',
    'I doubted your guard, and it was the wrong doubt.',
    'Method, step three: the roundhouse.',
  ],
};

function claimPool(kind: number, move: 'punch' | 'kick'): string[] {
  const t = thinker(kind);
  return move === 'punch' ? t.claims : KICK_CLAIMS[t.name] ?? t.claims;
}

function thinker(i: number): Thinker {
  const t = THINKERS[i];
  if (t === undefined) throw new Error(`No thinker ${i}`);
  return t;
}

// ---------- Input ----------

type Btn = 'left' | 'right' | 'up' | 'block' | 'punch' | 'kick' | 'start';
type Pad = Record<Btn, boolean>;
const BTNS: Btn[] = ['left', 'right', 'up', 'block', 'punch', 'kick', 'start'];

// Keyboard: player 1 on the left side of the keyboard, player 2 on the arrows and the K/L keys.
const KEYS: Record<0 | 1, Record<Btn, string[]>> = {
  0: {
    left: ['KeyA'],
    right: ['KeyD'],
    up: ['KeyW'],
    block: ['KeyS'],
    punch: ['KeyF'],
    kick: ['KeyG'],
    start: ['Space'],
  },
  1: {
    left: ['ArrowLeft'],
    right: ['ArrowRight'],
    up: ['ArrowUp'],
    block: ['ArrowDown'],
    punch: ['KeyK', 'Numpad1'],
    kick: ['KeyL', 'Numpad2'],
    start: ['Enter'],
  },
};

const down = new Set<string>();
const usedCodes = new Set(Object.values(KEYS).flatMap((m) => Object.values(m).flat()));

window.addEventListener('keydown', (e) => {
  if (usedCodes.has(e.code)) e.preventDefault();
  if (e.code === 'KeyM' && !e.repeat) toggleMute();
  // Esc goes back to the title screen from the select screen, a match, or the end-of-match screen.
  if (e.code === 'Escape' && phase !== 'title') {
    phase = 'title';
    locked = [false, false];
    banner.t = 0;
    stopSpeech();
  }
  down.add(e.code);
});
window.addEventListener('keyup', (e) => down.delete(e.code));
window.addEventListener('blur', () => down.clear());

function blankPad(): Pad {
  return { left: false, right: false, up: false, block: false, punch: false, kick: false, start: false };
}

// Gamepad mapping (standard layout): d-pad or left stick to move, up/Y or stick up to jump,
// down/X or stick down to guard, A punch, B kick, Start to start.
function readInput(pid: 0 | 1): Pad {
  const out = blankPad();
  for (const b of BTNS) out[b] = KEYS[pid][b].some((code) => down.has(code));

  const pads = navigator.getGamepads().filter((g): g is Gamepad => g !== null);
  const gp = pads[pid];
  if (gp !== undefined) {
    const pressed = (i: number) => gp.buttons[i]?.pressed === true;
    const ax = gp.axes[0] ?? 0;
    const ay = gp.axes[1] ?? 0;
    out.left = out.left || pressed(14) || ax < -0.5;
    out.right = out.right || pressed(15) || ax > 0.5;
    out.up = out.up || pressed(12) || pressed(3) || ay < -0.5;
    out.block = out.block || pressed(13) || pressed(2) || ay > 0.5;
    out.punch = out.punch || pressed(0);
    out.kick = out.kick || pressed(1);
    out.start = out.start || pressed(9);
  }
  return out;
}

function edgesOf(now: Pad, before: Pad): Pad {
  const out = blankPad();
  for (const b of BTNS) out[b] = now[b] && !before[b];
  return out;
}

function padCount(): number {
  return navigator.getGamepads().filter((g) => g !== null).length;
}

// ---------- Fighters ----------

type State = 'idle' | 'walk' | 'jump' | 'jpunch' | 'jkick' | 'block' | 'punch' | 'kick' | 'hurt' | 'ko';

interface Pose {
  kind: number;
  x: number;
  y: number;
  facing: 1 | -1;
  state: State;
  timer: number;
  step: number;
}

interface Balloon {
  text: string;
  age: number;
}

interface Fighter extends Pose {
  pid: 0 | 1;
  vy: number;
  vx: number;
  hp: number;
  wins: number;
  hit: boolean;
  lastClaim: number;
  balloon: Balloon | null;
}

interface Move {
  total: number; // frames of the whole move
  from: number; // first frame the hitbox is live
  to: number; // last frame the hitbox is live
  dmg: number;
  rx: [number, number]; // reach in front of the feet, relative to facing
  ry: [number, number]; // height of the hitbox, relative to the feet (negative is up)
}

// Kicks go for the head: the leg comes up to head height. A jump kick is a flying kick to the head.
const MOVES = {
  punch: { total: 20, from: 5, to: 10, dmg: 7, rx: [10, 56], ry: [-66, -44] },
  kick: { total: 30, from: 9, to: 15, dmg: 11, rx: [6, 54], ry: [-92, -66] },
  jkick: { total: 40, from: 4, to: 22, dmg: 13, rx: [4, 52], ry: [-92, -62] },
  jpunch: { total: 26, from: 4, to: 14, dmg: 6, rx: [10, 54], ry: [-70, -46] },
} satisfies Record<string, Move>;

type Attack = keyof typeof MOVES;

function makeFighter(pid: 0 | 1, kind: number): Fighter {
  return {
    pid,
    kind,
    x: pid === 0 ? 130 : 350,
    y: GROUND,
    facing: pid === 0 ? 1 : -1,
    state: 'idle',
    timer: 0,
    step: 0,
    vy: 0,
    vx: 0,
    hp: 100,
    wins: 0,
    hit: false,
    lastClaim: -1,
    balloon: null,
  };
}

function resetFighter(f: Fighter) {
  f.x = f.pid === 0 ? 130 : 350;
  f.y = GROUND;
  f.vy = 0;
  f.vx = 0;
  f.hp = 100;
  f.hit = false;
  f.balloon = null;
  f.state = 'idle';
  f.timer = 0;
  f.step = 0;
}

function setState(f: Pose, s: State) {
  if (f.state !== s) {
    f.state = s;
    f.timer = 0;
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

function face(me: Fighter, other: Fighter) {
  if (me.state === 'ko') return;
  me.facing = me.x <= other.x ? 1 : -1;
}

function pickClaim(f: Fighter, move: 'punch' | 'kick'): string {
  const list = claimPool(f.kind, move);
  let i = Math.floor(Math.random() * list.length);
  if (i === f.lastClaim) i = (i + 1) % list.length;
  f.lastClaim = i;
  return list[i] ?? '';
}

function stepFighter(f: Fighter, inp: Pad, edge: Pad) {
  f.vx *= 0.8;
  // A fighter who is in the air but not jumping (for example, hit while jumping) keeps falling.
  if (f.y < GROUND && f.state !== 'jump' && f.state !== 'jkick' && f.state !== 'jpunch') {
    f.vy += GRAVITY;
    f.y += f.vy;
    if (f.y >= GROUND) {
      f.y = GROUND;
      f.vy = 0;
    }
  }
  if (f.state === 'ko') {
    f.x += f.vx;
  } else if (f.state === 'hurt') {
    f.timer++;
    f.x += f.vx;
    if (f.timer >= HURT_FRAMES) setState(f, 'idle');
  } else if (f.state === 'punch' || f.state === 'kick') {
    f.timer++;
    f.x += f.vx;
    if (f.timer >= MOVES[f.state].total) setState(f, 'idle');
  } else if (f.state === 'jump' || f.state === 'jkick' || f.state === 'jpunch') {
    // In the air, punch and kick attack too; the attack lasts until the fighter lands.
    if (f.state === 'jump' && edge.kick) {
      f.hit = false;
      setState(f, 'jkick');
    } else if (f.state === 'jump' && edge.punch) {
      f.hit = false;
      setState(f, 'jpunch');
    }
    f.timer++;
    f.vy += GRAVITY;
    f.y += f.vy;
    f.x += ((inp.left ? -1 : 0) + (inp.right ? 1 : 0)) * 1.8;
    if (f.y >= GROUND) {
      f.y = GROUND;
      f.vy = 0;
      setState(f, 'idle');
    }
  } else {
    // On the ground: idle, walk or block.
    const dir = (inp.left ? -1 : 0) + (inp.right ? 1 : 0);
    if (edge.punch) {
      f.hit = false;
      setState(f, 'punch');
    } else if (edge.kick) {
      f.hit = false;
      setState(f, 'kick');
    } else if (edge.up) {
      f.vy = JUMP_V;
      setState(f, 'jump');
    } else if (inp.block) {
      setState(f, 'block');
    } else if (dir !== 0) {
      f.x += dir * 2;
      f.step++;
      setState(f, 'walk');
    } else {
      setState(f, 'idle');
    }
  }
  f.x = clamp(f.x, STAGE_MIN, STAGE_MAX);
}

function separate(a: Fighter, b: Fighter) {
  const gap = b.x - a.x;
  const min = 30;
  if (Math.abs(gap) >= min) return;
  const push = (min - Math.abs(gap)) / 2;
  const s = gap >= 0 ? 1 : -1;
  a.x = clamp(a.x - s * push, STAGE_MIN, STAGE_MAX);
  b.x = clamp(b.x + s * push, STAGE_MIN, STAGE_MAX);
}

// The attack a fighter is making at the start of the frame, or null. Both attacks are read before any
// hit is applied, so two fighters can knock each other out in the same frame (a draw).
function attackOf(f: Fighter): Attack | null {
  switch (f.state) {
    case 'punch':
    case 'kick':
    case 'jkick':
    case 'jpunch':
      return f.state;
    default:
      return null;
  }
}

// The attack that is live this frame: making an attack, on its active frames, and not yet landed.
function activeAttack(f: Fighter): Attack | null {
  const key = attackOf(f);
  if (key === null || f.hit) return null;
  const m = MOVES[key];
  return f.timer >= m.from && f.timer <= m.to ? key : null;
}

function combat(att: Fighter, def: Fighter, key: Attack | null) {
  if (key === null) return;
  const m = MOVES[key];

  const x1 = att.x + att.facing * m.rx[0];
  const x2 = att.x + att.facing * m.rx[1];
  const hx1 = Math.min(x1, x2);
  const hx2 = Math.max(x1, x2);
  const hy1 = att.y + m.ry[0];
  const hy2 = att.y + m.ry[1];
  const dx1 = def.x - HALF_BODY;
  const dx2 = def.x + HALF_BODY;
  const dy1 = def.y - BODY_H;
  const dy2 = def.y;
  if (hx2 < dx1 || hx1 > dx2 || hy2 < dy1 || hy1 > dy2) return;

  att.hit = true;
  resolveHit(att, def, key, m.dmg);
}

function resolveHit(att: Fighter, def: Fighter, kind: Attack, dmg: number) {
  const blocked = def.state === 'block';
  spawnSparks(def.x - att.facing * 6, def.y - 52, blocked ? '#8fd3ff' : '#ffd34d');

  if (blocked) {
    def.hp = Math.max(0, def.hp - Math.ceil(dmg * 0.2));
    def.vx = att.facing * 2;
  } else {
    def.hp = Math.max(0, def.hp - dmg);
    // A fighter who is attacking keeps the attack when hit, so two attacks that land together both count.
    if (attackOf(def) === null) setState(def, 'hurt');
    const punching = kind === 'punch' || kind === 'jpunch';
    def.vx = att.facing * (punching ? 3 : 5);
    shake = punching ? 6 : 10;
  }

  // The attacker makes a claim.
  const move = kind === 'punch' || kind === 'jpunch' ? 'punch' : 'kick';
  const claim = pickClaim(att, move);
  att.balloon = { text: claim, age: 0 };
  say(att.kind, claim);

  if (def.hp <= 0) {
    setState(def, 'ko');
    def.vx = att.facing * 4.5;
  }
}

// ---------- Sound: music and voices ----------
import { speakAnnouncer, speakClaim, stopSpeech } from './voice';

// Music is synthesized with the Web Audio API, so there are no sound files. Whoever has more life
// sets the mood: major and bright for player 1, minor and dark for player 2, a drone on a tie.
// Voices use the browser's speech synthesis: a punch sounds quick and high, a kick slow and low.

type Mode = 'p1' | 'p2' | 'even';

interface Chord {
  root: number; // MIDI note number
  tones: number[]; // intervals above the root, for the arpeggio
}

const PROGRESSIONS: Record<Mode, Chord[]> = {
  p1: [
    { root: 48, tones: [0, 4, 7] }, // C
    { root: 55, tones: [0, 4, 7] }, // G
    { root: 45, tones: [0, 3, 7] }, // Am
    { root: 53, tones: [0, 4, 7] }, // F
  ],
  p2: [
    { root: 45, tones: [0, 3, 7] }, // Am
    { root: 53, tones: [0, 4, 7] }, // F
    { root: 50, tones: [0, 3, 7] }, // Dm
    { root: 52, tones: [0, 4, 7] }, // E
  ],
  even: [
    { root: 50, tones: [0, 3, 7] }, // Dm
    { root: 46, tones: [0, 4, 7] }, // Bb
  ],
};

let audio: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;
let musicMode: Mode = 'even';
let wantMode: Mode = 'even';
let fast = false;
let wantFast = false;
let stepIndex = 0;
let nextStepTime = 0;

const MASTER_GAIN = 0.25;

function mtof(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

function ensureAudio() {
  if (audio === null) {
    const ctxA = new AudioContext();
    const out = ctxA.createGain();
    out.gain.value = muted ? 0 : MASTER_GAIN;
    out.connect(ctxA.destination);
    audio = ctxA;
    master = out;
    nextStepTime = ctxA.currentTime + 0.1;
    window.setInterval(scheduleAhead, 25);
  }
  if (audio.state === 'suspended') void audio.resume();
}

function tone(ctxA: AudioContext, out: GainNode, freq: number, type: OscillatorType, t: number, dur: number, gain: number) {
  const osc = ctxA.createOscillator();
  const g = ctxA.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g);
  g.connect(out);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function kickDrum(ctxA: AudioContext, out: GainNode, t: number, gain: number) {
  const osc = ctxA.createOscillator();
  const g = ctxA.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(140, t);
  osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
  osc.connect(g);
  g.connect(out);
  osc.start(t);
  osc.stop(t + 0.22);
}

function playStep(ctxA: AudioContext, out: GainNode, step: number, t: number, stepDur: number) {
  const bar = Math.floor(step / 16);
  const beat = step % 16;
  const prog = PROGRESSIONS[musicMode];
  const chord = prog[bar % prog.length];
  if (chord === undefined) return;

  if (beat % 4 === 0) {
    tone(ctxA, out, mtof(chord.root - 12), 'triangle', t, stepDur * 3.5, 0.5);
    kickDrum(ctxA, out, t, musicMode === 'p2' ? 0.7 : 0.5);
  }
  const every = musicMode === 'even' ? 4 : 1;
  if (beat % every === 0) {
    const interval = chord.tones[beat % chord.tones.length] ?? 0;
    const wave: OscillatorType = musicMode === 'p1' ? 'triangle' : musicMode === 'p2' ? 'sawtooth' : 'sine';
    tone(ctxA, out, mtof(chord.root + 24 + interval), wave, t, stepDur * 1.6, musicMode === 'p2' ? 0.06 : 0.09);
  }
}

function scheduleAhead() {
  const ctxA = audio;
  const out = master;
  if (ctxA === null || out === null) return;
  while (nextStepTime < ctxA.currentTime + 0.15) {
    // The mood and the tempo change on a bar line, never in the middle of one.
    if (stepIndex % 16 === 0) {
      musicMode = wantMode;
      fast = wantFast;
    }
    const stepDur = 60 / (fast ? 140 : 108) / 4;
    playStep(ctxA, out, stepIndex, nextStepTime, stepDur);
    nextStepTime += stepDur;
    stepIndex++;
  }
}

function updateMusicTarget() {
  if (phase === 'title' || phase === 'select') {
    wantMode = 'even';
    wantFast = false;
    return;
  }
  const [a, b] = fighters;
  wantMode = a.hp === b.hp ? 'even' : a.hp > b.hp ? 'p1' : 'p2';
  // The music speeds up when the trailing fighter is nearly out.
  wantFast = Math.min(a.hp, b.hp) < 30;
}

// The winner's line, in a low, deep voice. Browser speech cannot go through a Web Audio reverb,
// so the reverb is imitated: a second, quieter copy of the line follows as a tail.
function endgameVoice(line: string, interrupt = true) {
  if (muted) return;
  speakAnnouncer(line, interrupt);
}

function toggleMute() {
  muted = !muted;
  if (master !== null) master.gain.value = muted ? 0 : MASTER_GAIN;
  if (muted) stopSpeech();
  showBanner(muted ? 'MUTED' : 'SOUND ON', '#ffffff', 60, null);
}

// Every thinker's claim is squeaky, whatever the attack: punch, kick, or a jump attack.
function say(kind: number, line: string) {
  if (muted) return;
  speakClaim(kind, line);
}

// ---------- Game flow ----------

type Phase = 'title' | 'select' | 'play' | 'over';
type Sub = 'intro' | 'fight' | 'ko';

let phase: Phase = 'title';
let sub: Sub = 'intro';
let subT = 0;
let round = 1;
let clock = ROUND_FRAMES;
let cursor: [number, number] = [0, 1];
let locked: [boolean, boolean] = [false, false];
let fighters: [Fighter, Fighter] = [makeFighter(0, 0), makeFighter(1, 1)];
let banner = { text: '', color: '#ffffff', t: 0 };
let shake = 0;
let frame = 0;
let prevIn: [Pad, Pad] = [blankPad(), blankPad()];

// Announcer lines (ROUND, FIGHT!, K.O., TIME!, DRAW, the winner) are read in the deep voice.
// Pass speak = null for a line that should stay silent.
function showBanner(text: string, color: string, t: number, speak: string | null = text) {
  banner = { text, color, t };
  // A new announcer line starts at once and cuts the previous line and its echo: browser speech is one
  // queue, so waiting for the echo would delay the next line.
  if (speak !== null) endgameVoice(speak, true);
}

// After the last round, the loser is shown as a gravestone (the player who died).
let deadPid: 0 | 1 | null = null;
let overT = 0;

function startMatch() {
  deadPid = null;
  overT = 0;
  fighters = [makeFighter(0, cursor[0]), makeFighter(1, cursor[1])];
  round = 1;
  phase = 'play';
  startRound();
}

function startRound() {
  const [a, b] = fighters;
  resetFighter(a);
  resetFighter(b);
  face(a, b);
  face(b, a);
  sparks = [];
  sub = 'intro';
  subT = 0;
  clock = ROUND_FRAMES;
  showBanner(`ROUND ${round}`, '#ffffff', 70);
}

function endRound() {
  const [a, b] = fighters;
  let winner: Fighter | null = null;
  if (a.hp <= 0 && b.hp <= 0) winner = null;
  else if (a.hp <= 0) winner = b;
  else if (b.hp <= 0) winner = a;
  else if (a.hp !== b.hp) winner = a.hp > b.hp ? a : b;

  if (a.hp <= 0) setState(a, 'ko');
  if (b.hp <= 0) setState(b, 'ko');
  if (winner !== null) {
    winner.wins++;
    round++;
  }

  const ended = a.hp <= 0 || b.hp <= 0;
  if (winner === null) showBanner('DRAW', '#ffffff', 110);
  else showBanner(ended ? 'K.O.!' : 'TIME!', '#ff4d4d', 110);

  sub = 'ko';
  subT = 0;
}

function matchOver() {
  const [a, b] = fighters;
  const w = a.wins >= 2 ? a : b;
  const l = w === a ? b : a;
  phase = 'over';
  overT = 0;
  deadPid = l.pid;
  l.state = 'ko';
  l.balloon = null;
  w.balloon = { text: pickClaim(w, 'punch'), age: 0 };
  const line = `${thinker(w.kind).name} wins the argument`;
  showBanner(line.toUpperCase(), '#ffd34d', 1e9, line);
}

function updateSelect(edge: [Pad, Pad]) {
  for (const pid of [0, 1] as const) {
    if (locked[pid]) {
      if (edge[pid].kick) locked[pid] = false;
      continue;
    }
    const n = THINKERS.length;
    if (edge[pid].left) cursor[pid] = (cursor[pid] + n - 1) % n;
    if (edge[pid].right) cursor[pid] = (cursor[pid] + 1) % n;
    if (edge[pid].punch || edge[pid].start) locked[pid] = true;
  }
  if (locked[0] && locked[1]) startMatch();
}

function updatePlay(cur: [Pad, Pad], edge: [Pad, Pad]) {
  if (sub === 'intro') {
    subT++;
    if (subT === 70) showBanner('FIGHT!', '#ffd34d', 60);
    if (subT >= 130) sub = 'fight';
    return;
  }

  if (sub === 'ko') {
    subT++;
    // Fighters keep falling during the K.O. pause, so nobody hangs in the air.
    stepFighter(fighters[0], blankPad(), blankPad());
    stepFighter(fighters[1], blankPad(), blankPad());
    if (subT >= 170) {
      if (fighters[0].wins >= 2 || fighters[1].wins >= 2) matchOver();
      else startRound();
    }
    return;
  }

  clock--;
  const [a, b] = fighters;
  face(a, b);
  face(b, a);
  stepFighter(a, cur[0], edge[0]);
  stepFighter(b, cur[1], edge[1]);
  separate(a, b);
  const aMove = activeAttack(a);
  const bMove = activeAttack(b);
  combat(a, b, aMove);
  combat(b, a, bMove);

  if (a.hp <= 0 || b.hp <= 0 || clock <= 0) endRound();
}

function updateSparks() {
  for (const s of sparks) {
    s.x += s.vx;
    s.y += s.vy;
    s.vy += 0.3;
    s.life--;
  }
  sparks = sparks.filter((s) => s.life > 0);
}

function update() {
  frame++;
  const cur: [Pad, Pad] = [readInput(0), readInput(1)];
  const edge: [Pad, Pad] = [edgesOf(cur[0], prevIn[0]), edgesOf(cur[1], prevIn[1])];
  prevIn = cur;

  if (BTNS.some((b) => edge[0][b] || edge[1][b])) ensureAudio();
  updateMusicTarget();
  updateSnow();
  updateSparks();
  if (shake > 0) shake--;
  if (banner.t > 0) banner.t--;
  if (phase === 'over') overT++;

  if (phase === 'title') {
    if (edge[0].start || edge[1].start) {
      phase = 'select';
      cursor = [0, 1];
      locked = [false, false];
    }
  } else if (phase === 'select') {
    updateSelect(edge);
  } else if (phase === 'play') {
    updatePlay(cur, edge);
  } else if (edge[0].start || edge[1].start || edge[0].punch || edge[1].punch) {
    phase = 'select';
    cursor = [0, 1];
    locked = [false, false];
    banner.t = 0;
  }

  for (const f of fighters) {
    if (f.balloon !== null) {
      f.balloon.age++;
      if (f.balloon.age > 320 && phase !== 'over') f.balloon = null;
    }
  }
}

// ---------- Effects ----------

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

let sparks: Spark[] = [];

function spawnSparks(x: number, y: number, color: string) {
  for (let i = 0; i < 12; i++) {
    sparks.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 6,
      vy: (Math.random() - 0.8) * 5,
      life: 18 + Math.random() * 12,
      color,
    });
  }
}

interface Flake {
  x: number;
  y: number;
  v: number;
  s: number;
}

const flakes: Flake[] = Array.from({ length: 70 }, () => ({
  x: Math.random() * W,
  y: Math.random() * H,
  v: 0.4 + Math.random() * 0.8,
  s: Math.random() > 0.8 ? 3 : 2,
}));

function updateSnow() {
  for (const f of flakes) {
    f.y += f.v;
    f.x += Math.sin(frame * 0.02 + f.y * 0.05) * 0.3;
    if (f.y > H) {
      f.y = -3;
      f.x = Math.random() * W;
    }
  }
}

function drawSnow() {
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha = 0.85;
  for (const f of flakes) ctx.fillRect(Math.round(f.x), Math.round(f.y), f.s, f.s);
  ctx.globalAlpha = 1;
}

// ---------- Drawing helpers ----------

function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function text(s: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = 'left', stroke = false) {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (stroke) {
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.strokeText(s, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function wrap(s: string, maxW: number): string[] {
  ctx.font = BALLOON_FONT;
  const lines: string[] = [];
  let line = '';
  for (const word of s.split(' ')) {
    const test = line === '' ? word : `${line} ${word}`;
    if (line !== '' && ctx.measureText(test).width > maxW) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

// ---------- Scenery ----------

const STARS = (() => {
  const r = seeded(3);
  return Array.from({ length: 60 }, () => ({ x: r() * W, y: r() * 130, p: r() * 6 }));
})();

interface Tier {
  top: number;
  h: number;
  w: number;
}

const TIERS: Tier[] = [
  { top: 40, h: 58, w: 44 },
  { top: 74, h: 58, w: 58 },
  { top: 108, h: 58, w: 72 },
  { top: 140, h: 60, w: 86 },
];
const TREE_BOTTOM = 200;

const ORNAMENTS = (() => {
  const r = seeded(12);
  const colors = ['#ff3b3b', '#ffd34d', '#4da3ff', '#ff8ad8', '#ffffff'];
  return Array.from({ length: 26 }, (_, i) => {
    const y = 60 + r() * 130;
    const half = 4 + ((y - 40) / 160) * 80;
    return { x: CX + (r() * 2 - 1) * half * 0.9, y, color: colors[i % colors.length] ?? '#ffffff', i };
  });
})();

const STAR_SHAPE = ['..#..', '.###.', '#####', '.###.', '..#..'];

function drawSky() {
  const g = ctx.createLinearGradient(0, 0, 0, GROUND);
  g.addColorStop(0, '#081529');
  g.addColorStop(1, '#23467a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, GROUND);
  for (const s of STARS) {
    ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(frame * 0.04 + s.p));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(s.x), Math.round(s.y), 2, 2);
  }
  ctx.globalAlpha = 1;
}

function drawTree() {
  // Trunk
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(CX - 7, TREE_BOTTOM, 14, GROUND + 4 - TREE_BOTTOM);

  // Tiers of pixel foliage, lit from the left
  for (const t of TIERS) {
    for (let y = t.top; y < t.top + t.h; y += PX) {
      const k = (y - t.top) / t.h;
      const half = 4 + k * t.w;
      ctx.fillStyle = '#1e7a3a';
      ctx.fillRect(CX - half, y, half * 2, PX);
      ctx.fillStyle = '#14552a';
      ctx.fillRect(CX, y, half, PX);
    }
    // Snow along the lower edge of each tier
    ctx.fillStyle = '#eaf6ff';
    const edge = t.top + t.h - PX;
    for (let x = -t.w - 4; x < t.w + 4; x += 9) {
      ctx.fillRect(CX + x, edge, 6, PX);
    }
  }

  // Garland: a gold zigzag down the tree
  for (let y = 40; y < TREE_BOTTOM; y += 4) {
    const half = 4 + ((y - 40) / 160) * 80;
    const x = CX + Math.sin(y * 0.18) * half * 0.85;
    ctx.fillStyle = '#ffd34d';
    ctx.fillRect(Math.round(x), y, 3, 3);
  }

  // Ornaments that blink
  for (const o of ORNAMENTS) {
    ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(frame * 0.07 + o.i));
    ctx.fillStyle = o.color;
    ctx.fillRect(Math.round(o.x), Math.round(o.y), 3, 3);
  }
  ctx.globalAlpha = 1;

  // Star on top, flickering
  ctx.fillStyle = frame % 40 < 20 ? '#ffd34d' : '#fff6b0';
  STAR_SHAPE.forEach((row, ry) => {
    [...row].forEach((c, rx) => {
      if (c === '#') ctx.fillRect(CX - 7 + rx * 3, 14 + ry * 3, 3, 3);
    });
  });
}

function drawGround() {
  ctx.fillStyle = '#dfeefc';
  ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, GROUND, W, 4);
  ctx.fillStyle = '#b9d6f2';
  for (let i = 0; i < 30; i++) {
    ctx.fillRect((i * 67) % W, GROUND + 12 + ((i * 29) % (H - GROUND - 16)), 8, 2);
  }
}

function gift(x: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x, GROUND - h, w, h);
  ctx.fillStyle = '#ffd34d';
  ctx.fillRect(x + w / 2 - 1, GROUND - h, 3, h);
  ctx.fillRect(x, GROUND - h / 2 - 1, w, 3);
}

// ---------- Fighter sprites ----------

function attackExtent(p: Pose): number {
  if (p.state !== 'punch' && p.state !== 'kick') return 0;
  const m = MOVES[p.state];
  const t = p.timer;
  if (t < m.from) return t / m.from;
  if (t <= m.to) return 1;
  return Math.max(0, 1 - (t - m.to) / 6);
}

// Draws one thinker as pixels. The origin is the feet; one sprite pixel is PX units.
function drawBody(p: Pose) {
  const th = thinker(p.kind);
  const f = p.facing;
  const ext = attackExtent(p);
  const swing = p.state === 'walk' ? (Math.floor(p.step / 5) % 2 === 0 ? 1 : -1) : 0;
  const airborne = p.state === 'jump' || p.state === 'jpunch';
  const legTop = airborne ? -7 : -10;

  ctx.save();
  ctx.translate(Math.round(p.x), Math.round(p.y));
  if (p.state === 'ko') {
    ctx.translate(0, -14);
    ctx.rotate((-f * Math.PI) / 2);
  }

  // Helper: a block of sprite pixels, mirrored when facing left.
  const put = (gx: number, gy: number, w: number, h: number, col: string) => {
    if (w <= 0 || h <= 0) return;
    ctx.fillStyle = col;
    const sx = f > 0 ? gx : -gx - w;
    ctx.fillRect(sx * PX, gy * PX, w * PX, h * PX);
  };
  const lift = (on: boolean) => (on ? 1 : 0);

  // Legs
  if (p.state === 'kick') {
    // Standing leg, and the other leg raised to head height.
    put(-3, -10, 2, 10, th.pants);
    const len = 3 + Math.round(ext * 13);
    put(1, -27, len, 3, th.pants);
    put(1 + len, -27, 1, 4, INK);
  } else if (p.state === 'jkick') {
    // Tucked legs in the air, one leg stretched out to the head.
    put(-3, -7, 2, 7, th.pants);
    put(1, -27, 16, 3, th.pants);
    put(17, -27, 1, 4, INK);
  } else {
    const back = lift(swing < 0);
    const front = lift(swing > 0);
    put(-3, legTop + back, 2, -legTop - back, th.pants);
    put(1, legTop + front, 2, -legTop - front, th.pants);
  }

  // Torso
  put(-4, -20, 9, 10, th.coat);
  put(-4, -11, 9, 1, INK);
  put(-1, -19, 2, 6, th.accent);

  // Arms
  switch (p.state) {
    case 'block':
      put(-5, -27, 11, 3, th.coat);
      put(-5, -27, 2, 3, SKIN);
      put(4, -27, 2, 3, SKIN);
      break;
    case 'punch': {
      put(-6, -18, 2, 8, th.coat);
      const len = 2 + Math.round(ext * 13);
      put(4, -18, len, 2, th.coat);
      put(4 + len, -18, 2, 2, SKIN);
      break;
    }
    case 'jpunch':
      // Tucked in the air, with the punching arm stretched forward.
      put(-6, -24, 2, 8, th.coat);
      put(4, -22, 14, 2, th.coat);
      put(18, -22, 2, 2, SKIN);
      break;
    case 'hurt':
      put(-7, -24, 2, 7, th.coat);
      put(5, -26, 2, 7, th.coat);
      break;
    case 'jump':
      put(-6, -24, 2, 8, th.coat);
      put(4, -24, 2, 8, th.coat);
      break;
    default:
      put(-6, -18, 2, 8, th.coat);
      put(4, -18, 2, 8, th.coat);
      put(-6, -10, 2, 2, SKIN);
      put(4, -10, 2, 2, SKIN);
  }

  // Head and face
  put(-3, -29, 7, 9, SKIN);
  put(-2, -25, 1, 2, INK);
  put(1, -25, 1, 2, INK);

  // The look: hair, glasses, beard, wig, hat, cigarette
  switch (th.look) {
    case 'mustache':
      put(-3, -29, 7, 3, th.hair);
      put(-4, -27, 1, 4, th.hair);
      put(3, -27, 1, 4, th.hair);
      put(-1, -23, 4, 1, th.hair);
      break;
    case 'glasses':
      put(-3, -29, 7, 2, th.hair);
      put(-3, -26, 3, 3, INK);
      put(1, -26, 3, 3, INK);
      put(0, -25, 1, 1, INK);
      put(-2, -25, 1, 1, '#9ad8ff');
      put(2, -25, 1, 1, '#9ad8ff');
      break;
    case 'smoke':
      put(-3, -29, 7, 2, th.hair);
      put(-3, -26, 3, 3, INK);
      put(1, -26, 3, 3, INK);
      put(0, -25, 1, 1, INK);
      put(3, -22, 4, 1, '#f2f2f2');
      put(7, -23, 1, 1, '#ff5a1f');
      put(8, -26, 1, 1, '#bbbbbb');
      break;
    case 'bald':
      put(-2, -29, 3, 1, '#ffffff');
      put(-3, -23, 7, 2, th.hair);
      break;
    case 'wig':
      put(-4, -31, 9, 4, th.hair);
      put(-4, -28, 1, 7, th.hair);
      put(4, -28, 1, 7, th.hair);
      put(-5, -24, 1, 4, th.hair);
      break;
    case 'hat':
      put(-5, -31, 11, 2, th.accent);
      put(-3, -37, 7, 6, th.accent);
      put(-3, -32, 7, 1, '#c9a227');
      break;
  }

  ctx.restore();
}

// ---------- Speech balloons ----------

function drawBalloon(f: Fighter) {
  const b = f.balloon;
  if (b === null) return;
  const th = thinker(f.kind);
  const full = wrap(b.text, 160);
  const shown = wrap(b.text.slice(0, Math.floor(b.age * 0.9)), 160);

  ctx.font = BALLOON_FONT;
  const widest = Math.max(...full.map((l) => ctx.measureText(l).width), 60);
  const w = widest + 16;
  const h = (full.length + 1) * 11 + 12;
  // Player 1 speaks from the left half, player 2 from the right half, so the two never overlap.
  const bx =
    f.pid === 0
      ? clamp(f.x - 60, 4, W / 2 - w - 8)
      : clamp(f.x + 60 - w, W / 2 + 8, W - w - 4);
  // Below the HUD (which ends near y 84), above the head where possible.
  const by = Math.max(92, f.y - 118 - h);
  const tipY = by + h + 8;

  // Pointer toward the speaker's head
  ctx.fillStyle = '#fffbea';
  ctx.beginPath();
  ctx.moveTo(clamp(f.x - 5, bx + 6, bx + w - 16), by + h - 1);
  ctx.lineTo(clamp(f.x + 5, bx + 16, bx + w - 6), by + h - 1);
  ctx.lineTo(clamp(f.x, bx + 10, bx + w - 10), tipY);
  ctx.closePath();
  ctx.fill();

  // Box with a border
  ctx.fillStyle = '#fffbea';
  ctx.fillRect(bx, by, w, h);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.strokeRect(bx + 1, by + 1, w - 2, h - 2);

  // Name strip in the thinker's coat colour
  ctx.fillStyle = th.coat;
  ctx.fillRect(bx + 2, by + 2, w - 4, 12);
  text(th.name.toUpperCase(), bx + 8, by + 8, BALLOON_BOLD, '#fffbea');

  shown.forEach((line, i) => {
    text(line, bx + 8, by + 22 + i * 11, BALLOON_FONT, INK);
  });
}

// ---------- HUD ----------

function drawBar(x: number, hp: number, fromRight: boolean) {
  const barW = 200;
  const barH = 12;
  const y = 40;
  ctx.fillStyle = '#2a0a0a';
  ctx.fillRect(x, y, barW, barH);
  const fillW = (barW * hp) / 100;
  ctx.fillStyle = hp > 30 ? '#ffd34d' : '#ff3b3b';
  ctx.fillRect(fromRight ? x + barW - fillW : x, y, fillW, barH);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 1, y - 1, barW + 2, barH + 2);
}

function drawHud() {
  const [a, b] = fighters;
  drawBar(14, a.hp, false);
  drawBar(W - 14 - 200, b.hp, true);

  const nameA = thinker(a.kind).name.toUpperCase();
  const nameB = thinker(b.kind).name.toUpperCase();
  text(nameA, 14, 62, `bold 10px ${FONT}`, '#f6ecd6');
  text(nameB, W - 14, 62, `bold 10px ${FONT}`, '#f6ecd6', 'right');

  // Round wins
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = a.wins > i ? '#ffd34d' : '#334';
    ctx.fillRect(14 + i * 12, 72, 8, 8);
    ctx.fillStyle = b.wins > i ? '#ffd34d' : '#334';
    ctx.fillRect(W - 14 - 8 - i * 12, 72, 8, 8);
  }

  // Clock
  ctx.fillStyle = 'rgba(8,10,20,0.85)';
  ctx.fillRect(CX - 24, 36, 48, 30);
  text(String(Math.max(0, Math.ceil(clock / 60))), CX, 51, `bold 22px ${FONT}`, '#ffffff', 'center');
  text(`ROUND ${round}`, CX, 76, `bold 9px ${FONT}`, '#f6ecd6', 'center', true);
}

function drawBanner() {
  if (banner.t <= 0) return;
  const fade = Math.min(1, banner.t / 12);
  ctx.globalAlpha = fade;
  text(banner.text, CX, 120, `bold 26px ${FONT}`, banner.color, 'center', true);
  ctx.globalAlpha = 1;
}

function drawSparks() {
  for (const s of sparks) {
    ctx.globalAlpha = Math.min(1, s.life / 10);
    ctx.fillStyle = s.color;
    ctx.fillRect(Math.round(s.x), Math.round(s.y), 3, 3);
  }
  ctx.globalAlpha = 1;
}

// ---------- Screens ----------

function drawStageBackground() {
  drawSky();
  drawTree();
  drawGround();
  gift(34, 28, 18, '#b8232f');
  gift(414, 26, 16, '#2f7fd6');
}

function drawTitle() {
  text('PHILOSOPHERS', CX, 40, `bold 38px ${FONT}`, '#ffd34d', 'center', true);
  text('FIGHTING', CX, 84, `bold 34px ${FONT}`, '#ff4d4d', 'center', true);
  text('a pixel brawl of big ideas', CX, 110, `12px ${FONT}`, '#f6ecd6', 'center', true);

  // Controls panel
  ctx.fillStyle = 'rgba(8,10,20,0.8)';
  ctx.fillRect(60, 128, W - 120, 84);
  const lines = [
    'P1  A D move   W jump   S guard   F punch   G kick',
    'P2  arrows move   UP jump   DOWN guard   K punch   L kick',
    'Gamepads: pad 1 = player 1, pad 2 = player 2.   M: mute',
  ];
  lines.forEach((l, i) => text(l, CX, 142 + i * 20, `10px ${FONT}`, '#f6ecd6', 'center'));

  const pads = padCount();
  text(`Controllers connected: ${pads}`, CX, 206, `10px ${FONT}`, pads > 0 ? '#7dff9a' : '#f6ecd6', 'center', true);

  if (Math.floor(frame / 30) % 2 === 0) {
    text('PRESS START (SPACE / ENTER / PAD START)', CX, 252, `bold 11px ${FONT}`, INK, 'center');
  }
}

function drawSelect() {
  text('CHOOSE YOUR THINKER', CX, 20, `bold 18px ${FONT}`, '#ffd34d', 'center', true);

  THINKERS.forEach((th, i) => {
    const x = 14 + i * 76;
    const y = 36;
    ctx.fillStyle = 'rgba(8,12,24,0.85)';
    ctx.fillRect(x, y, 72, 168);

    drawBody({ kind: i, x: x + 36, y: y + 120, facing: 1, state: 'idle', timer: 0, step: 0 });
    text(th.name.toUpperCase(), x + 36, y + 142, `bold 9px ${FONT}`, '#f6ecd6', 'center');

    for (const pid of [0, 1] as const) {
      if (cursor[pid] !== i) continue;
      const offset = pid === 0 ? 1 : 4;
      ctx.strokeStyle = pid === 0 ? '#ff4d4d' : '#4da3ff';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + offset, y + offset, 72 - offset * 2, 168 - offset * 2);
    }
    // Who is on this card: one label per player, stacked when both stand on it.
    for (const pid of [0, 1] as const) {
      if (cursor[pid] !== i) continue;
      // Until a player confirms, the label flashes and shows the key that confirms: F for P1, K for P2.
      const key = pid === 0 ? 'F' : 'K';
      const label = locked[pid] ? `P${pid + 1} READY` : `P${pid + 1} (${key})`;
      if (!locked[pid] && Math.floor(frame / 15) % 2 === 1) continue;
      const color = pid === 0 ? '#ff7a7a' : '#7fbfff';
      text(label, x + 36, y + 156 + pid * 8, `bold 8px ${FONT}`, color, 'center', true);
    }
  });

  text('PUNCH: choose    KICK: back    LEFT / RIGHT: move', CX, 224, `bold 10px ${FONT}`, INK, 'center');
}

// A gravestone with a name on it: where the loser of the match ends up.
function drawTombstone(f: Fighter, alpha: number) {
  const x = Math.round(f.x);
  const y = GROUND;
  const name = thinker(f.kind).name.toUpperCase();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#8a93a6';
  ctx.fillRect(x - 16, y - 40, 32, 40);
  ctx.fillRect(x - 12, y - 46, 24, 6);
  ctx.fillRect(x - 8, y - 50, 16, 4);
  ctx.fillStyle = '#5d6679';
  ctx.fillRect(x + 10, y - 40, 6, 40);
  ctx.fillStyle = '#3e7a3a';
  ctx.fillRect(x - 22, y - 4, 44, 6);
  text('R.I.P.', x, y - 36, `bold 7px ${FONT}`, INK, 'center');
  text(name, x, y - 27, `bold 5px ${FONT}`, INK, 'center');
  ctx.globalAlpha = 1;
}

// The loser lies down for a moment, then becomes a gravestone.
function drawFighterOrTomb(f: Fighter) {
  if (phase === 'over' && f.pid === deadPid) {
    if (overT < 45) drawBody(f);
    else drawTombstone(f, Math.min(1, (overT - 45) / 30));
    return;
  }
  drawBody(f);
}

function drawFight() {
  const [a, b] = fighters;
  drawFighterOrTomb(a);
  drawFighterOrTomb(b);
  drawBalloon(a);
  drawBalloon(b);
  drawSparks();
  drawHud();
}

// ---------- Render ----------

function render() {
  ctx.save();
  if (shake > 0) {
    ctx.translate(Math.round((Math.random() - 0.5) * shake), Math.round((Math.random() - 0.5) * shake));
  }
  drawStageBackground();

  if (phase === 'title') {
    drawTitle();
  } else if (phase === 'select') {
    drawSelect();
  } else {
    drawFight();
  }

  drawSnow();
  drawBanner();
  ctx.restore();
}

// Test hook: with ?test in the address, the tests in tests/ can read the game state and set fighters.
// It does nothing for an ordinary visit.
if (new URLSearchParams(location.search).has('test')) {
  (window as unknown as { __game: unknown }).__game = {
    fighters: () => fighters,
    banner: () => banner,
    phase: () => phase,
    sub: () => sub,
    round: () => round,
  };
}

// ---------- Loop ----------

const STEP = 1000 / 60;
let acc = 0;
let last = performance.now();

function loop(now: number) {
  acc += Math.min(100, now - last);
  last = now;
  while (acc >= STEP) {
    update();
    acc -= STEP;
  }
  render();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
