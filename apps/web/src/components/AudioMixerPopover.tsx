import { Music2, SlidersHorizontal, Volume2, VolumeX, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { audioEngine } from '../lib/audioEngine.js';
import { useAppStore } from '../store/useAppStore.js';

export function AudioMixerPopover() {
  const {
    language,
    soundEnabled,
    setSoundEnabled,
    musicEnabled,
    setMusicEnabled,
    masterVolume,
    setMasterVolume,
    musicVolume,
    setMusicVolume,
    uiVolume,
    setUiVolume,
    voiceVolume,
    setVoiceVolume,
    audioMuted,
    setAudioMuted,
  } = useAppStore();
  const isAr = language === 'ar';
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    audioEngine.syncPreferences({
      masterVolume,
      musicVolume,
      uiVolume,
      voiceVolume,
      muted: audioMuted,
      musicEnabled,
      soundEnabled,
    });
  }, [masterVolume, musicVolume, uiVolume, voiceVolume, audioMuted, musicEnabled, soundEnabled]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  const sliders = [
    { label: isAr ? 'الرئيسي' : 'Master', value: masterVolume, onChange: setMasterVolume },
    { label: isAr ? 'الموسيقى والجو' : 'Music & Ambience', value: musicVolume, onChange: setMusicVolume },
    { label: isAr ? 'مؤثرات الواجهة' : 'Interface SFX', value: uiVolume, onChange: setUiVolume },
    { label: isAr ? 'صوت المساعد' : 'Assistant Voice', value: voiceVolume, onChange: setVoiceVolume },
  ];

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={isAr ? 'وحدة التحكم بالصوت' : 'Open Audio Mixer'}
        aria-expanded={open}
        title={isAr ? 'وحدة الصوت' : 'Audio Mixer'}
        className={`hidden rounded-full p-2 transition md:inline-flex ${
          musicEnabled || soundEnabled
            ? 'text-[#38BDF8]'
            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
        }`}
      >
        <SlidersHorizontal className="h-4 w-4" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={isAr ? 'وحدة مزج الصوت' : 'Audio Mixer'}
          className={`absolute top-12 z-50 w-72 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 p-4 shadow-2xl backdrop-blur-xl ${
            isAr ? 'left-0' : 'right-0'
          }`}
        >
          <div className="mb-3 flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
            <span className="font-mono-tech text-xs font-semibold text-[var(--text-primary)]">
              {isAr ? 'وحدة مزج الصوت' : 'AUDIO MIXER'}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close Audio Mixer"
              className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mb-3 grid grid-cols-3 gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => setMusicEnabled(!musicEnabled)}
              className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 font-medium transition ${
                musicEnabled
                  ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              <Music2 className="h-3 w-3" />
              <span>{isAr ? 'موسيقى' : 'Music'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) audioEngine.playBootChime(true);
              }}
              className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 font-medium transition ${
                soundEnabled
                  ? 'border-[#377DFF] bg-[#377DFF]/15 text-[#377DFF]'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              <Volume2 className="h-3 w-3" />
              <span>{isAr ? 'مؤثرات' : 'SFX'}</span>
            </button>
            <button
              type="button"
              onClick={() => setAudioMuted(!audioMuted)}
              className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 font-medium transition ${
                audioMuted
                  ? 'border-[#EF4444] bg-[#EF4444]/15 text-[#EF4444]'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              <VolumeX className="h-3 w-3" />
              <span>{isAr ? 'كتم' : 'Mute'}</span>
            </button>
          </div>

          <div className="space-y-3">
            {sliders.map((s) => (
              <div key={s.label} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[var(--text-secondary)]">{s.label}</span>
                  <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                    {Math.round(s.value * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={s.value}
                  onChange={(e) => s.onChange(Number(e.target.value))}
                  aria-label={s.label}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[var(--border-subtle)] accent-[#377DFF]"
                />
              </div>
            ))}
          </div>

          <p className="mt-3 border-t border-[var(--border-subtle)] pt-2 text-[10px] leading-relaxed text-[var(--text-muted)]">
            {isAr
              ? 'ينخفض صوت الموسيقى تلقائياً عند تحدث E.C.O.'
              : 'Music ducks smoothly while E.C.O listens or speaks. Silent by default.'}
          </p>
        </div>
      )}
    </div>
  );
}
