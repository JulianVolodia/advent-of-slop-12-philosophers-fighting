// The game's voices: the claims of the thinkers, and the announcer. Browser speech synthesis only,
// no sound files. The settings object is shared with the voice test page (voice.html).
//
// Only male voices are used. If no male voice is installed, or the list of voices has not loaded yet,
// nothing is spoken: the browser's default voice can be a female one, so it is never used.

export interface VoiceSettings {
  voiceName: string; // a voice chosen on the test page; empty means the first male voice found
  claimPitch: number; // the thinkers: high and squeaky
  claimRate: number;
  announcerPitch: number; // ROUND, FIGHT!, K.O., TIME!, DRAW and the winner: low and deep
  announcerRate: number;
  tailPitch: number; // the echo tail that imitates reverb
  tailRate: number;
  tailVolume: number;
}

export const settings: VoiceSettings = {
  voiceName: '',
  claimPitch: 1.7,
  claimRate: 1.15,
  announcerPitch: 0.7,
  announcerRate: 0.6,
  tailPitch: 0.68,
  tailRate: 1.3,
  tailVolume: 0, // 0 turns the echo off
};

// Male voice names on macOS and common platforms. Any voice whose name starts with one of these is male.
export const MALE_VOICES = [
  'Alex', 'Daniel', 'Fred', 'Ralph', 'Tom', 'Aaron', 'Oliver', 'Gordon', 'Albert', 'Bruce', 'Eddy', 'Reed', 'Rocko', 'Junior',
  'David', 'Mark', 'George', 'James', 'Guy', 'Ryan',
];

const PREFERRED_VOICES = ['Google UK English Male', 'Daniel', 'Alex', 'Aaron', 'Oliver', 'Gordon', 'Tom', 'David', 'Mark', 'George', 'James', 'Guy', 'Ryan'];

// A voice is male if its name starts with a known male name, or contains the word "Male"
// (for example "Google UK English Male").
function isMale(v: SpeechSynthesisVoice): boolean {
  return MALE_VOICES.some((n) => v.name.startsWith(n)) || /\bMale\b/i.test(v.name);
}

export function availableVoices(): SpeechSynthesisVoice[] {
  if (!('speechSynthesis' in window)) return [];
  return speechSynthesis.getVoices();
}

export function maleVoices(): SpeechSynthesisVoice[] {
  return availableVoices().filter(isMale);
}

function findVoice(): SpeechSynthesisVoice | null {
  const males = maleVoices();
  if (settings.voiceName !== '') {
    const chosen = males.find((x) => x.name === settings.voiceName);
    if (chosen !== undefined) return chosen;
  }
  // The best male voice first: Chrome's "Google UK English Male", then the natural-sounding Mac voices.
  // Novelty voices (Albert, Bruce, Junior, Rocko, ...) come last.
  for (const name of PREFERRED_VOICES) {
    const v = males.find((x) => x.name.startsWith(name));
    if (v !== undefined) return v;
  }
  return males[0] ?? null;
}

// Runs the speech with a male voice, or does nothing when there is none. If the voice list has not
// loaded yet, it waits for it and then tries again.
function withMaleVoice(speak: (voice: SpeechSynthesisVoice) => void) {
  if (!('speechSynthesis' in window)) return;
  if (availableVoices().length === 0) {
    speechSynthesis.addEventListener('voiceschanged', () => withMaleVoice(speak), { once: true });
    return;
  }
  const voice = findVoice();
  if (voice !== null) speak(voice);
}

// A thinker's claim: squeaky. Each thinker has a slightly different pitch.
export function speakClaim(kind: number, line: string) {
  withMaleVoice((voice) => {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(line);
    u.lang = 'en-US';
    u.voice = voice;
    u.pitch = Math.min(2, Math.max(0, settings.claimPitch + (kind - 2.5) * 0.05));
    u.rate = settings.claimRate;
    speechSynthesis.speak(u);
  });
}

// The announcer: low and deep, with a quiet second copy after it as the reverb.
// Browser speech cannot go through a Web Audio reverb, so the reverb is imitated.
export function speakAnnouncer(line: string, interrupt = true) {
  withMaleVoice((voice) => {
    if (interrupt) speechSynthesis.cancel();
    const main = new SpeechSynthesisUtterance(line);
    main.lang = 'en-US';
    main.voice = voice;
    main.pitch = settings.announcerPitch;
    main.rate = settings.announcerRate;
    main.volume = 1;
    const tail = new SpeechSynthesisUtterance(line);
    tail.lang = 'en-US';
    tail.voice = voice;
    tail.pitch = settings.tailPitch;
    tail.rate = settings.tailRate;
    tail.volume = settings.tailVolume;
    speechSynthesis.speak(main);
    if (settings.tailVolume > 0) speechSynthesis.speak(tail);
  });
}

export function stopSpeech() {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}
