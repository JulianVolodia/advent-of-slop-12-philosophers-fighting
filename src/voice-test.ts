// Voice test page (voice.html): play each kind of line, tune the voices with the sliders,
// and export the values as JSON to paste into the settings in src/voice.ts.
import { maleVoices, settings, speakAnnouncer, speakClaim, stopSpeech, type VoiceSettings } from './voice';

const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in voice.html');

const DEFAULTS: VoiceSettings = { ...settings };

function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text !== '') node.textContent = text;
  return node;
}

function section(title: string): HTMLElement {
  const box = el('section');
  box.append(el('h2', {}, title));
  app!.append(box);
  return box;
}

function button(label: string, onClick: () => void): HTMLButtonElement {
  const b = el('button', {}, label);
  b.addEventListener('click', onClick);
  return b;
}

// ---------- Export (filled in below; sliders call it on every change) ----------

const exportOut = el('textarea', { rows: '12', cols: '70', readonly: '' });
function refreshExport() {
  exportOut.value = JSON.stringify(settings, null, 2);
}

// ---------- Voice picker ----------

const voiceBox = section('Voice (male only)');
const voiceSelect = el('select');
voiceBox.append(voiceSelect);

function fillVoices() {
  const current = settings.voiceName;
  voiceSelect.replaceChildren(el('option', { value: '' }, '(automatic: first male voice found)'));
  const voices = maleVoices().slice().sort((a, b) => a.name.localeCompare(b.name));
  for (const v of voices) {
    voiceSelect.append(el('option', { value: v.name }, `${v.name} (${v.lang})`));
  }
  voiceSelect.value = current;
  refreshExport();
}

voiceSelect.addEventListener('change', () => {
  settings.voiceName = voiceSelect.value;
  refreshExport();
});
fillVoices();
if ('speechSynthesis' in window) speechSynthesis.addEventListener('voiceschanged', fillVoices);

// ---------- Sliders ----------

const sliderBox = section('Settings');
const sliders: { key: keyof VoiceSettings; label: string; min: number; max: number; step: number }[] = [
  { key: 'claimPitch', label: 'Claim pitch (squeaky)', min: 0, max: 2, step: 0.05 },
  { key: 'claimRate', label: 'Claim rate', min: 0.5, max: 2, step: 0.05 },
  { key: 'announcerPitch', label: 'Announcer pitch (deep)', min: 0, max: 2, step: 0.05 },
  { key: 'announcerRate', label: 'Announcer rate', min: 0.3, max: 1.5, step: 0.05 },
  { key: 'tailPitch', label: 'Echo tail pitch', min: 0, max: 2, step: 0.05 },
  { key: 'tailRate', label: 'Echo tail rate', min: 0.3, max: 1.5, step: 0.05 },
  { key: 'tailVolume', label: 'Echo tail volume', min: 0, max: 1, step: 0.05 },
];

const sliderRows: { key: keyof VoiceSettings; input: HTMLInputElement; show: () => void }[] = [];

for (const s of sliders) {
  const value = el('span', {}, '');
  const input = el('input', { type: 'range', min: String(s.min), max: String(s.max), step: String(s.step) });
  const show = () => {
    value.textContent = input.value;
  };
  input.addEventListener('input', () => {
    const n = Number(input.value);
    if (typeof settings[s.key] === 'number') (settings[s.key] as number) = n;
    show();
    refreshExport();
  });
  sliderRows.push({ key: s.key, input, show });
  const row = el('label', {}, `${s.label}: `);
  row.append(input, ' ', value);
  sliderBox.append(row, el('br'));
}

function syncSliders() {
  for (const r of sliderRows) {
    const v = settings[r.key];
    if (typeof v === 'number') r.input.value = String(v);
    r.show();
  }
}
syncSliders();

// ---------- Export ----------

const exportBox = section('Export');
exportBox.append(exportOut, el('br'));
const copyBtn = button('Copy values', () => {
  void navigator.clipboard.writeText(exportOut.value).then(() => {
    copyBtn.textContent = 'Copied';
    setTimeout(() => {
      copyBtn.textContent = 'Copy values';
    }, 1200);
  });
});
exportBox.append(
  copyBtn,
  ' ',
  button('Reset to the game values', () => {
    Object.assign(settings, DEFAULTS);
    syncSliders();
    voiceSelect.value = settings.voiceName;
    refreshExport();
  }),
  el('p', { class: 'note' }, 'Paste these values into the settings object in src/voice.ts to make them the game\'s voices.'),
);
refreshExport();

// ---------- Lines ----------

const claimBox = section('Thinker claims (squeaky)');
const claims: { name: string; kind: number; line: string }[] = [
  { name: 'Nietzsche', kind: 0, line: 'What does not kill me makes me stronger. Also, you.' },
  { name: 'Fromm', kind: 1, line: 'Man is not a machine. Your jaw, however, is quite mechanical.' },
  { name: 'Socrates', kind: 2, line: 'The unexamined punch is not worth throwing.' },
  { name: 'Kant', kind: 3, line: 'Sapere aude! Aude to the face!' },
  { name: 'Sartre', kind: 4, line: 'Hell is other people. Especially you.' },
  { name: 'Descartes', kind: 5, line: 'I think, therefore I punch.' },
];
for (const c of claims) {
  claimBox.append(button(c.name, () => speakClaim(c.kind, c.line)), ' ');
}

const announcerBox = section('Announcer (deep, with echo)');
const announcerLines = ['ROUND 1', 'FIGHT!', 'K.O.!', 'TIME!', 'DRAW', 'Fromm wins the argument'];
for (const line of announcerLines) {
  announcerBox.append(button(line, () => speakAnnouncer(line)), ' ');
}

const typeBox = section('Type your own line');
const textInput = el('input', { type: 'text', size: '60', value: 'The unexamined punch is not worth throwing.' });
typeBox.append(textInput, el('br'));
typeBox.append(
  button('Play as claim', () => speakClaim(2, textInput.value)),
  ' ',
  button('Play as announcer', () => speakAnnouncer(textInput.value)),
  ' ',
  button('Stop', () => stopSpeech()),
);

// Shows what the page can see, because some browsers have no voices.
const info = el('p', { class: 'note' });
info.textContent = `Male voices found: ${maleVoices().length}. Without a male voice, nothing is spoken. Speech starts only after a click.`;
app.append(info);
