import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeMode = 'dark' | 'light' | 'system';
export type QualityPreset = 'auto' | 'performance' | 'balanced' | 'ultra' | 'high' | 'low';

export interface PendingPcSelection {
  presetId: string;
  titleEn: string;
  titleAr: string;
  selection: Partial<Record<string, string>>;
}

export type EcoSyncVisualState =
  | 'standby'
  | 'listening'
  | 'processing'
  | 'speaking'
  | 'interrupted'
  | 'disconnected'
  | 'error';

export type PortraitColorPresetId =
  | 'electric-blue'
  | 'crimson'
  | 'ice-white'
  | 'emerald'
  | 'monochrome';

export type PortraitModeId =
  | 'hybrid'
  | 'points'
  | 'wireframe'
  | 'photo3d'
  | 'original';

interface AppState {
  language: 'en' | 'ar';
  theme: ThemeMode;
  reducedMotion: boolean;
  classicMode: boolean;
  qualityPreset: QualityPreset;
  soundEnabled: boolean;
  musicEnabled: boolean;
  masterVolume: number;
  musicVolume: number;
  uiVolume: number;
  voiceVolume: number;
  audioMuted: boolean;
  cursorEnabled: boolean;
  mouseSensitivity: number;
  terminalOpen: boolean;
  bootDismissed: boolean;
  pendingPcSelection: PendingPcSelection | null;
  activePcSelection: Partial<Record<string, string>>;
  highlighted3DPart: string | null;
  hardwareCameraResetTick: number;
  ecoVisualState: EcoSyncVisualState;
  portraitColorPreset: PortraitColorPresetId;
  portraitDefaultMode: PortraitModeId;
  setLanguage: (lang: 'en' | 'ar') => void;
  setTheme: (theme: ThemeMode) => void;
  setReducedMotion: (v: boolean) => void;
  setClassicMode: (v: boolean) => void;
  setQualityPreset: (q: QualityPreset) => void;
  setSoundEnabled: (v: boolean) => void;
  setMusicEnabled: (v: boolean) => void;
  setMasterVolume: (v: number) => void;
  setMusicVolume: (v: number) => void;
  setUiVolume: (v: number) => void;
  setVoiceVolume: (v: number) => void;
  setAudioMuted: (v: boolean) => void;
  setCursorEnabled: (v: boolean) => void;
  setMouseSensitivity: (v: number) => void;
  setTerminalOpen: (v: boolean) => void;
  dismissBoot: () => void;
  setPendingPcSelection: (v: PendingPcSelection | null) => void;
  setActivePcSelection: (v: Partial<Record<string, string>>) => void;
  setHighlighted3DPart: (part: string | null) => void;
  triggerHardwareCameraReset: () => void;
  setEcoVisualState: (s: EcoSyncVisualState) => void;
  setPortraitColorPreset: (p: PortraitColorPresetId) => void;
  setPortraitDefaultMode: (m: PortraitModeId) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      language: 'en',
      theme: 'dark',
      reducedMotion: false,
      classicMode: false,
      qualityPreset: 'auto',
      soundEnabled: false,
      musicEnabled: false,
      masterVolume: 0.72,
      musicVolume: 0.42,
      uiVolume: 0.48,
      voiceVolume: 0.9,
      audioMuted: false,
      cursorEnabled: true,
      mouseSensitivity: 1,
      terminalOpen: false,
      bootDismissed: false,
      pendingPcSelection: null,
      activePcSelection: {},
      highlighted3DPart: null,
      hardwareCameraResetTick: 0,
      ecoVisualState: 'standby',
      portraitColorPreset: 'electric-blue',
      portraitDefaultMode: 'hybrid',
      setLanguage: (language) => set({ language }),
      setTheme: (theme) => set({ theme }),
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      setClassicMode: (classicMode) => set({ classicMode }),
      setQualityPreset: (qualityPreset) => set({ qualityPreset }),
      setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
      setMusicEnabled: (musicEnabled) => set({ musicEnabled }),
      setMasterVolume: (masterVolume) => set({ masterVolume: Math.max(0, Math.min(1, masterVolume)) }),
      setMusicVolume: (musicVolume) => set({ musicVolume: Math.max(0, Math.min(1, musicVolume)) }),
      setUiVolume: (uiVolume) => set({ uiVolume: Math.max(0, Math.min(1, uiVolume)) }),
      setVoiceVolume: (voiceVolume) => set({ voiceVolume: Math.max(0, Math.min(1, voiceVolume)) }),
      setAudioMuted: (audioMuted) => set({ audioMuted }),
      setCursorEnabled: (cursorEnabled) => set({ cursorEnabled }),
      setMouseSensitivity: (mouseSensitivity) => set({ mouseSensitivity }),
      setTerminalOpen: (terminalOpen) => set({ terminalOpen }),
      dismissBoot: () => set({ bootDismissed: true }),
      setPendingPcSelection: (pendingPcSelection) => set({ pendingPcSelection }),
      setActivePcSelection: (activePcSelection) => set({ activePcSelection }),
      setHighlighted3DPart: (highlighted3DPart) => set({ highlighted3DPart }),
      triggerHardwareCameraReset: () =>
        set((s) => ({ hardwareCameraResetTick: s.hardwareCameraResetTick + 1 })),
      setEcoVisualState: (ecoVisualState) => set({ ecoVisualState }),
      setPortraitColorPreset: (portraitColorPreset) => set({ portraitColorPreset }),
      setPortraitDefaultMode: (portraitDefaultMode) => set({ portraitDefaultMode }),
    }),
    {
      name: 'emadcoder-preferences',
      partialize: (state) => ({
        language: state.language,
        theme: state.theme,
        reducedMotion: state.reducedMotion,
        classicMode: state.classicMode,
        qualityPreset: state.qualityPreset,
        soundEnabled: state.soundEnabled,
        masterVolume: state.masterVolume,
        musicVolume: state.musicVolume,
        uiVolume: state.uiVolume,
        voiceVolume: state.voiceVolume,
        audioMuted: state.audioMuted,
        cursorEnabled: state.cursorEnabled,
        mouseSensitivity: state.mouseSensitivity,
        portraitColorPreset: state.portraitColorPreset,
        portraitDefaultMode: state.portraitDefaultMode,
      }),
    },
  ),
);
