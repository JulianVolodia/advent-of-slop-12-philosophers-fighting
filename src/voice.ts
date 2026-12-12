// The game's voices: the claims of the thinkers, and the announcer. Browser speech synthesis only,
// no sound files. The settings object is shared with the voice test page (voice.html).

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
  tailPitch: 0.65,
  tailRate: 0.5,
  tailVolume: 0.2,
};

// Male Mac voices only. There is no generic fallback, because the default voice may be a female one.
export const MALE_VOICES = ['Alex', 'Daniel', 'Fred', 'Ralph'];

export function availableVoices(): SpeechSynthesisVoice[] {
  if (!('speechSynthesis' in window)) return [];
  return speechSynthesis.getVoices();
}

function findVoice(): SpeechSynthesisVoice | null {
  const voices = availableVoices();
  if (settings.voiceName !== '') {
    const chosen = voices.find((x) => x.name === settings.voiceName);
    if (chosen !== undefined) return chosen;
  }
  for (const n of MALE_VOICES) {
    const v = voices.find((x) => x.name.startsWith(n));
    if (v !== undefined) return v;
  }
  return null;
}

// A thinker's claim: squeaky. Each thinker has a slightly different pitch.
export function speakClaim(kind: number, line: string) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(line);
  u.lang = 'en-US';
  u.voice = findVoice();
  u.pitch = Math.min(2, Math.max(0, settings.claimPitch + (kind - 2.5) * 0.05));
  u.rate = settings.claimRate;
  speechSynthesis.speak(u);
}

// The announcer: low and deep, with a quiet second copy after it as the reverb.
// Browser speech cannot go through a Web Audio reverb, so the reverb is imitated.
export function speakAnnouncer(line: string, interrupt = true) {
  if (!('speechSynthesis' in window)) return;
  if (interrupt) speechSynthesis.cancel();
  const voice = findVoice();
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
  speechSynthesis.speak(tail);
}

export function stopSpeech() {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}
