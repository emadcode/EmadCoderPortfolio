import type { CurrencyCode, MarketRegion, PCComponentCategory } from '@emadcoder/shared';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeMode = 'dark' | 'light' | 'system';
export type QualityPreset = 'auto' | 'performance' | 'balanced' | 'ultra' | 'high' | 'low';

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

export interface PendingComponentChange {
  category: PCComponentCategory;
  componentId: string;
  ts: number;
}

export interface LaptopViewerCommand {
  laptopId?: string;
  tab?: 'gallery' | '3d' | 'internals' | 'videos';
  hotspot?: 'display' | 'keyboard' | 'ports' | 'cooling';
  ts: number;
}

interface AppState {
  language: 'en' | 'ar';
  theme: ThemeMode;
  market: MarketRegion;
  currency: CurrencyCode;
  ownedPcSlots: PCComponentCategory[];
  reducedMotion: boolean;
  classicMode: boolean;
  qualityPreset: QualityPreset;
  soundEnabled: boolean;
  musicEnabled: boolean;
  masterVolume: number;
  musicVolume: number;
  uiVolume: number;
  audioMuted: boolean;
  cursorEnabled: boolean;
  mouseSensitivity: number;
  terminalOpen: boolean;
  bootDismissed: boolean;
  pendingComponentChange: PendingComponentChange | null;
  activePcSelection: Partial<Record<string, string>>;
  laptopViewerCommand: LaptopViewerCommand | null;
  hardwareCameraResetTick: number;
  portraitColorPreset: PortraitColorPresetId;
  portraitDefaultMode: PortraitModeId;
  setLanguage: (lang: 'en' | 'ar') => void;
  setTheme: (theme: ThemeMode) => void;
  setMarket: (market: MarketRegion, currency?: CurrencyCode) => void;
  toggleOwnedPcSlot: (slot: PCComponentCategory) => void;
  setOwnedPcSlot: (slot: PCComponentCategory, owned: boolean) => void;
  setReducedMotion: (v: boolean) => void;
  setClassicMode: (v: boolean) => void;
  setQualityPreset: (q: QualityPreset) => void;
  setSoundEnabled: (v: boolean) => void;
  setMusicEnabled: (v: boolean) => void;
  setMasterVolume: (v: number) => void;
  setMusicVolume: (v: number) => void;
  setUiVolume: (v: number) => void;
  setAudioMuted: (v: boolean) => void;
  setCursorEnabled: (v: boolean) => void;
  setMouseSensitivity: (v: number) => void;
  setTerminalOpen: (v: boolean) => void;
  dismissBoot: () => void;
  requestComponentChange: (category: PCComponentCategory, componentId: string) => void;
  clearPendingComponentChange: () => void;
  setActivePcSelection: (v: Partial<Record<string, string>>) => void;
  dispatchLaptopViewerCommand: (cmd: Omit<LaptopViewerCommand, 'ts'>) => void;
  clearLaptopViewerCommand: () => void;
  triggerHardwareCameraReset: () => void;
  setPortraitColorPreset: (p: PortraitColorPresetId) => void;
  setPortraitDefaultMode: (m: PortraitModeId) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      language: 'en',
      theme: 'dark',
      market: 'eg',
      currency: 'EGP',
      ownedPcSlots: [],
      reducedMotion: false,
      classicMode: false,
      qualityPreset: 'auto',
      soundEnabled: false,
      musicEnabled: false,
      masterVolume: 0.72,
      musicVolume: 0.42,
      uiVolume: 0.48,
      audioMuted: false,
      cursorEnabled: true,
      mouseSensitivity: 1,
      terminalOpen: false,
      bootDismissed: false,
      pendingComponentChange: null,
      activePcSelection: {},
      laptopViewerCommand: null,
      hardwareCameraResetTick: 0,
      portraitColorPreset: 'electric-blue',
      portraitDefaultMode: 'hybrid',
      setLanguage: (language) => set({ language }),
      setTheme: (theme) => set({ theme }),
      setMarket: (market, currency) =>
        set({ market, currency: currency ?? (market === 'eu' ? 'EUR' : 'EGP') }),
      toggleOwnedPcSlot: (slot) =>
        set((s) => ({
          ownedPcSlots: s.ownedPcSlots.includes(slot)
            ? s.ownedPcSlots.filter((x) => x !== slot)
            : [...s.ownedPcSlots, slot],
        })),
      setOwnedPcSlot: (slot, owned) =>
        set((s) => {
          const exists = s.ownedPcSlots.includes(slot);
          if (owned && !exists) return { ownedPcSlots: [...s.ownedPcSlots, slot] };
          if (!owned && exists) return { ownedPcSlots: s.ownedPcSlots.filter((x) => x !== slot) };
          return {};
        }),
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      setClassicMode: (classicMode) => set({ classicMode }),
      setQualityPreset: (qualityPreset) => set({ qualityPreset }),
      setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
      setMusicEnabled: (musicEnabled) => set({ musicEnabled }),
      setMasterVolume: (masterVolume) => set({ masterVolume: Math.max(0, Math.min(1, masterVolume)) }),
      setMusicVolume: (musicVolume) => set({ musicVolume: Math.max(0, Math.min(1, musicVolume)) }),
      setUiVolume: (uiVolume) => set({ uiVolume: Math.max(0, Math.min(1, uiVolume)) }),
      setAudioMuted: (audioMuted) => set({ audioMuted }),
      setCursorEnabled: (cursorEnabled) => set({ cursorEnabled }),
      setMouseSensitivity: (mouseSensitivity) => set({ mouseSensitivity }),
      setTerminalOpen: (terminalOpen) => set({ terminalOpen }),
      dismissBoot: () => set({ bootDismissed: true }),
      requestComponentChange: (category, componentId) =>
        set({ pendingComponentChange: { category, componentId, ts: Date.now() } }),
      clearPendingComponentChange: () => set({ pendingComponentChange: null }),
      setActivePcSelection: (activePcSelection) => set({ activePcSelection }),
      dispatchLaptopViewerCommand: (cmd) =>
        set({ laptopViewerCommand: { ...cmd, ts: Date.now() } }),
      clearLaptopViewerCommand: () => set({ laptopViewerCommand: null }),
      triggerHardwareCameraReset: () =>
        set((s) => ({ hardwareCameraResetTick: s.hardwareCameraResetTick + 1 })),
      setPortraitColorPreset: (portraitColorPreset) => set({ portraitColorPreset }),
      setPortraitDefaultMode: (portraitDefaultMode) => set({ portraitDefaultMode }),
    }),
    {
      name: 'emadcoder-preferences',
      partialize: (state) => ({
        language: state.language,
        theme: state.theme,
        market: state.market,
        currency: state.currency,
        ownedPcSlots: state.ownedPcSlots,
        reducedMotion: state.reducedMotion,
        classicMode: state.classicMode,
        qualityPreset: state.qualityPreset,
        soundEnabled: state.soundEnabled,
        masterVolume: state.masterVolume,
        musicVolume: state.musicVolume,
        uiVolume: state.uiVolume,
        audioMuted: state.audioMuted,
        cursorEnabled: state.cursorEnabled,
        mouseSensitivity: state.mouseSensitivity,
        portraitColorPreset: state.portraitColorPreset,
        portraitDefaultMode: state.portraitDefaultMode,
      }),
    },
  ),
);
