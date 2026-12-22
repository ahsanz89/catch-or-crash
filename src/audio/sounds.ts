import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

const FILES = {
  tap: require('../../assets/sounds/tap.wav'),
  catch: require('../../assets/sounds/catch.wav'),
  silly: require('../../assets/sounds/silly.wav'),
  toss: require('../../assets/sounds/toss.wav'),
  bell: require('../../assets/sounds/bell.wav'),
  giggle: require('../../assets/sounds/giggle.wav'),
  sparkle: require('../../assets/sounds/sparkle.wav'),
  best: require('../../assets/sounds/best.wav'),
};
export type SoundName = keyof typeof FILES;
const VOLUME: Record<SoundName, number> = { tap: 0.4, catch: 0.6, silly: 0.6, toss: 0.5, bell: 0.55, giggle: 0.6, sparkle: 0.45, best: 0.6 };
/** Each ingredient sounds one note higher, so a finished dish plays a little run up the scale. */
export const CATCH_RATES = [1, 1.1225, 1.2599, 1.4983, 1.6818, 2];

let players: Partial<Record<SoundName, AudioPlayer>> = {};
let music: AudioPlayer | null = null;

/** Audio is decoration: if the device cannot play it, the game carries on silently. */
const quietly = (fn: () => void) => { try { fn(); } catch { /* no audio on this device */ } };

export function loadSounds() {
  quietly(() => {
    setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false }).catch(() => {});
    for (const name of Object.keys(FILES) as SoundName[]) {
      const p = createAudioPlayer(FILES[name]);
      p.volume = VOLUME[name];
      players[name] = p;
    }
    music = createAudioPlayer(require('../../assets/sounds/music.wav'));
    music.loop = true;
    music.volume = 0.26;
  });
}
export function unloadSounds() {
  quietly(() => { Object.values(players).forEach((p) => p?.remove()); music?.remove(); });
  players = {};
  music = null;
}
export function playSound(name: SoundName, rate = 1) {
  quietly(() => {
    const p = players[name];
    if (!p) return;
    if (name === 'catch') {
      p.shouldCorrectPitch = false;
      p.setPlaybackRate(rate);
    }
    p.seekTo(0).catch(() => {});
    p.play();
  });
}
export function setMusic(on: boolean) { quietly(() => (on ? music?.play() : music?.pause())); }
