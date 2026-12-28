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

export interface PendingPcSelection {
  presetId?: string;
  titleEn?: string;
  titleAr?: string;
  selection: Partial<Record<string, string>>;
}

export interface Hardware3DCommand {
  action: 'open_glass' | 'close_glass' | 'explode' | 'assemble' | 'set_rgb' | 'reset_camera' | 'set_camera';
  preset?: string;
  rgbColor?: string;
  rgbMode?: 'static' | 'breathing' | 'off';
  rgbBrightness?: number;
  ts: number;
}

export interface ReviewVideoQueryState {
  query: string;
  language?: 'all' | 'en' | 'ar';
  ts: number;
}

export interface PendingAboutFocus {
  section?: string;
  stageSlug?: string;
  ts: number;
}

export type EcoSyncVisualState =
  | 'standby'
  | 'listening'
  | 'thinking'
  | 'processing'
  | 'speaking'
  | 'interrupted'
  | 'disconnected'
  | 'error';

export interface EcoOpenRequest {
  prompt?: string;
  ts: number;
}

export interface PendingComponentChange {
  category: PCComponentCategory;
  componentId: string;
  ts: number;
}

export interface LaptopViewerCommand {
  laptopId?: string;
  tab?: 'gallery' | '3d' | 'internals' | 'diagram' | 'videos';
  hotspot?: 'display' | 'keyboard' | 'ports' | 'cooling' | 'motherboard' | 'ram' | 'ssd' | 'wifi' | 'battery' | 'speakers';
  disassemblyStep?: 'assembled' | 'cover' | 'battery' | 'ram' | 'ssd' | 'wifi' | 'cooling' | 'motherboard';
  thermalMode?: boolean;
  compareIds?: string[];
  brandFilter?: string;
  budgetEgp?: number;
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
  voiceVolume: number;
  audioMuted: boolean;
  cursorEnabled: boolean;
  mouseSensitivity: number;
  terminalOpen: boolean;
  bootDismissed: boolean;
  pendingPcSelection: PendingPcSelection | null;
  pendingComponentChange: PendingComponentChange | null;
  activePcSelection: Partial<Record<string, string>>;
  highlighted3DPart: string | null;
  hardware3DCommand: Hardware3DCommand | null;
  reviewVideoQuery: ReviewVideoQueryState | null;
  pendingAboutFocus: PendingAboutFocus | null;
  ecoOpenRequest: EcoOpenRequest | null;
  laptopViewerCommand: LaptopViewerCommand | null;
  hardwareCameraResetTick: number;
  ecoVisualState: EcoSyncVisualState;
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
  setVoiceVolume: (v: number) => void;
  setAudioMuted: (v: boolean) => void;
  setCursorEnabled: (v: boolean) => void;
  setMouseSensitivity: (v: number) => void;
  setTerminalOpen: (v: boolean) => void;
  dismissBoot: () => void;
  setPendingPcSelection: (v: PendingPcSelection | null) => void;
  requestComponentChange: (category: PCComponentCategory, componentId: string) => void;
  clearPendingComponentChange: () => void;
  setActivePcSelection: (v: Partial<Record<string, string>>) => void;
  setHighlighted3DPart: (part: string | null) => void;
  dispatchHardware3DCommand: (cmd: Omit<Hardware3DCommand, 'ts'>) => void;
  clearHardware3DCommand: () => void;
  setReviewVideoQuery: (q: Omit<ReviewVideoQueryState, 'ts'> | null) => void;
  setPendingAboutFocus: (f: Omit<PendingAboutFocus, 'ts'> | null) => void;
  requestOpenEco: (prompt?: string) => void;
  clearEcoOpenRequest: () => void;
  dispatchLaptopViewerCommand: (cmd: Omit<LaptopViewerCommand, 'ts'>) => void;
  clearLaptopViewerCommand: () => void;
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
      voiceVolume: 0.9,
      audioMuted: false,
      cursorEnabled: true,
      mouseSensitivity: 1,
      terminalOpen: false,
      bootDismissed: false,
      pendingPcSelection: null,
      pendingComponentChange: null,
      activePcSelection: {},
      highlighted3DPart: null,
      hardware3DCommand: null,
      reviewVideoQuery: null,
      pendingAboutFocus: null,
      ecoOpenRequest: null,
      laptopViewerCommand: null,
      hardwareCameraResetTick: 0,
      ecoVisualState: 'standby',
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
      setVoiceVolume: (voiceVolume) => set({ voiceVolume: Math.max(0, Math.min(1, voiceVolume)) }),
      setAudioMuted: (audioMuted) => set({ audioMuted }),
      setCursorEnabled: (cursorEnabled) => set({ cursorEnabled }),
      setMouseSensitivity: (mouseSensitivity) => set({ mouseSensitivity }),
      setTerminalOpen: (terminalOpen) => set({ terminalOpen }),
      dismissBoot: () => set({ bootDismissed: true }),
      setPendingPcSelection: (pendingPcSelection) => set({ pendingPcSelection }),
      requestComponentChange: (category, componentId) =>
        set({ pendingComponentChange: { category, componentId, ts: Date.now() } }),
      clearPendingComponentChange: () => set({ pendingComponentChange: null }),
      setActivePcSelection: (activePcSelection) => set({ activePcSelection }),
      setHighlighted3DPart: (highlighted3DPart) => set({ highlighted3DPart }),
      dispatchHardware3DCommand: (cmd) =>
        set({ hardware3DCommand: { ...cmd, ts: Date.now() } }),
      clearHardware3DCommand: () => set({ hardware3DCommand: null }),
      setReviewVideoQuery: (q) =>
        set({ reviewVideoQuery: q ? { ...q, ts: Date.now() } : null }),
      setPendingAboutFocus: (f) =>
        set({ pendingAboutFocus: f ? { ...f, ts: Date.now() } : null }),
      requestOpenEco: (prompt) =>
        set({ ecoOpenRequest: { prompt, ts: Date.now() } }),
      clearEcoOpenRequest: () => set({ ecoOpenRequest: null }),
      dispatchLaptopViewerCommand: (cmd) =>
        set({ laptopViewerCommand: { ...cmd, ts: Date.now() } }),
      clearLaptopViewerCommand: () => set({ laptopViewerCommand: null }),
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
