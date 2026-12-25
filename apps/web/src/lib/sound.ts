import { audioEngine } from './audioEngine.js';

export function playTick(enabled: boolean, freq = 520) {
  audioEngine.playUiTick(enabled, freq);
}

export function playBootChime(enabled: boolean) {
  audioEngine.playBootChime(enabled);
}

export function setAmbientMusic(active: boolean) {
  audioEngine.syncPreferences({ musicEnabled: active });
}
