import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeMode = 'dark' | 'light' | 'system';
export type QualityPreset = 'auto' | 'high' | 'low';

interface AppState {
  language: 'en' | 'ar';
  theme: ThemeMode;
  reducedMotion: boolean;
  classicMode: boolean;
  qualityPreset: QualityPreset;
  soundEnabled: boolean;
  musicEnabled: boolean;
  cursorEnabled: boolean;
  mouseSensitivity: number;
  terminalOpen: boolean;
  bootDismissed: boolean;
  setLanguage: (lang: 'en' | 'ar') => void;
  setTheme: (theme: ThemeMode) => void;
  setReducedMotion: (v: boolean) => void;
  setClassicMode: (v: boolean) => void;
  setQualityPreset: (q: QualityPreset) => void;
  setSoundEnabled: (v: boolean) => void;
  setMusicEnabled: (v: boolean) => void;
  setCursorEnabled: (v: boolean) => void;
  setMouseSensitivity: (v: number) => void;
  setTerminalOpen: (v: boolean) => void;
  dismissBoot: () => void;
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
      cursorEnabled: true,
      mouseSensitivity: 1,
      terminalOpen: false,
      bootDismissed: false,
      setLanguage: (language) => set({ language }),
      setTheme: (theme) => set({ theme }),
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      setClassicMode: (classicMode) => set({ classicMode }),
      setQualityPreset: (qualityPreset) => set({ qualityPreset }),
      setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
      setMusicEnabled: (musicEnabled) => set({ musicEnabled }),
      setCursorEnabled: (cursorEnabled) => set({ cursorEnabled }),
      setMouseSensitivity: (mouseSensitivity) => set({ mouseSensitivity }),
      setTerminalOpen: (terminalOpen) => set({ terminalOpen }),
      dismissBoot: () => set({ bootDismissed: true }),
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
        cursorEnabled: state.cursorEnabled,
        mouseSensitivity: state.mouseSensitivity,
      }),
    },
  ),
);
