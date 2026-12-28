import type { EcoToolAction, EcoVoiceProfile } from '@emadcoder/shared';
import {
  AlertCircle,
  ArrowUpRight,
  Cpu,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Send,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch, hasLiveBackend } from '../lib/api.js';
import { audioEngine } from '../lib/audioEngine.js';
import { executeValidatedEcoAction, runLocalVerifiedEcoQuery } from '../lib/ecoTools.js';
import { useAppStore } from '../store/useAppStore.js';
import { EcoCoreCanvas, type EcoVisualState } from './EcoCoreCanvas.js';

interface EcoMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  actions?: EcoToolAction[];
  providerLabel?: string;
}

interface AssistantConfig {
  assistantName: string;
  subtitleEn: string;
  subtitleAr: string;
  defaultVoice: EcoVoiceProfile;
  welcomeEn: string;
  welcomeAr: string;
  providerConfigured: boolean;
  activeProvider: 'openai' | 'gemini' | 'unconfigured';
  realtimeSupported: boolean;
  voiceProvider?: 'elevenlabs' | 'browser_fallback';
  elevenlabsConfigured?: boolean;
  elevenlabsAgentConfigured?: boolean;
  portrait?: { colorPreset?: string; defaultMode?: string };
  dailyUsage?: { charactersUsed: number; dailyCharLimit: number; remainingChars: number };
  setupRequirements: string[];
}

const DEFAULT_CONFIG: AssistantConfig = {
  assistantName: 'E.C.O',
  subtitleEn: 'Emad Cognitive Operator',
  subtitleAr: 'المشغل المعرفي لعماد',
  defaultVoice: 'en-male',
  welcomeEn:
    "E.C.O online in Verified Local Tools mode. Ask about Emad's experience, projects, or a compatible PC build recommendation.",
  welcomeAr:
    'أهلاً بك، أنا E.C.O (وضع الأدوات المحلية الموثقة). اسألني عن خبرة عماد، المشاريع، أو استشارة تجميعة كمبيوتر متوافقة.',
  providerConfigured: false,
  activeProvider: 'unconfigured',
  realtimeSupported: false,
  voiceProvider: 'browser_fallback',
  elevenlabsConfigured: false,
  elevenlabsAgentConfigured: false,
  setupRequirements: [
    'ElevenLabs premium voice requires ELEVENLABS_API_KEY via `npx wrangler secret put ELEVENLABS_API_KEY` on Cloudflare Workers.',
    'Cloud LLM/Realtime responses require server-side OPENAI_API_KEY or GEMINI_API_KEY. Keys are never exposed in frontend assets.',
  ],
};

const VOICE_OPTIONS: Array<{ id: EcoVoiceProfile; labelEn: string; labelAr: string; lang: string; preferFemale: boolean }> = [
  { id: 'ar-eg-male', labelEn: 'Egyptian AR (Male)', labelAr: 'عربي مصري (ذكر)', lang: 'ar-EG', preferFemale: false },
  { id: 'ar-eg-female', labelEn: 'Egyptian AR (Female)', labelAr: 'عربي مصري (أنثى)', lang: 'ar-EG', preferFemale: true },
  { id: 'en-male', labelEn: 'English (Male)', labelAr: 'إنجليزي (ذكر)', lang: 'en-US', preferFemale: false },
  { id: 'en-female', labelEn: 'English (Female)', labelAr: 'إنجليزي (أنثى)', lang: 'en-US', preferFemale: true },
];

function renderFormattedText(text: string, isLight = false) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className={`font-semibold ${isLight ? 'text-[var(--text-primary)]' : 'text-white'}`}>
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={i}
          dir="ltr"
          className={`rounded px-1 py-0.5 font-mono-tech text-[10px] ${
            isLight
              ? 'bg-[var(--bg-surface)] text-[var(--accent-text)] border border-[var(--hairline)]'
              : 'bg-white/10 text-[#93C5FD]'
          }`}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export function EcoAssistant({ defaultOpen = false }: { defaultOpen?: boolean } = {}) {
  const navigate = useNavigate();
  const {
    language,
    theme,
    voiceVolume,
    audioMuted,
    activePcSelection,
    ecoOpenRequest,
    clearEcoOpenRequest,
    setEcoVisualState,
    setPortraitColorPreset,
    setPortraitDefaultMode,
  } = useAppStore();
  const isAr = language === 'ar';
  const isLight = theme === 'light';

  const [open, setOpen] = useState(defaultOpen);
  const [expanded, setExpanded] = useState(false);
  const [showSetup, setShowSetup] = useState(false);
  const [continuousVoice, setContinuousVoice] = useState(false);
  const [audioPaused, setAudioPaused] = useState(false);
  const continuousVoiceRef = useRef(false);
  useEffect(() => {
    continuousVoiceRef.current = continuousVoice;
  }, [continuousVoice]);
  const [config, setConfig] = useState<AssistantConfig>(DEFAULT_CONFIG);
  const [ecoState, setEcoState] = useState<EcoVisualState>('standby');
  const [audioLevel, setAudioLevel] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [errorNote, setErrorNote] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [muted, setMuted] = useState(false);
  const [voiceProfile, setVoiceProfile] = useState<EcoVoiceProfile>(isAr ? 'ar-eg-male' : 'en-male');
  const [messages, setMessages] = useState<EcoMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: isAr ? DEFAULT_CONFIG.welcomeAr : DEFAULT_CONFIG.welcomeEn,
      providerLabel: isAr ? 'أدوات محلية موثقة' : 'Verified Local Tools',
    },
  ]);

  const abortRef = useRef<AbortController | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micCtxRef = useRef<AudioContext | null>(null);
  const micRafRef = useRef(0);
  const speakTimerRef = useRef(0);
  const recognitionRef = useRef<any>(null);
  const listEndRef = useRef<HTMLDivElement>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const activeAudioUrlRef = useRef<string | null>(null);
  const outCtxRef = useRef<AudioContext | null>(null);
  const outRafRef = useRef(0);

  // Publish live E.C.O state to store (synchronizes 3D portrait intensity/scan speed safely)
  useEffect(() => {
    const mapped =
      ecoState === 'listening'
        ? 'listening'
        : ecoState === 'speaking'
          ? 'speaking'
          : ecoState === 'processing'
            ? 'thinking'
            : 'standby';
    setEcoVisualState(open ? mapped : 'standby');
    return () => setEcoVisualState('standby');
  }, [open, ecoState, setEcoVisualState]);

  // Sync voice-ducking with centralized audioEngine
  useEffect(() => {
    const active = open && (ecoState === 'listening' || ecoState === 'speaking');
    audioEngine.setVoiceActive(active);
    return () => {
      audioEngine.setVoiceActive(false);
    };
  }, [open, ecoState]);

  // Fetch server-side assistant config only when a live backend exists
  useEffect(() => {
    if (!hasLiveBackend()) {
      setConfig(DEFAULT_CONFIG);
      return;
    }
    apiFetch<{ ok: boolean; config: AssistantConfig }>('/api/v1/assistant/config')
      .then((res) => {
        if (res.ok && res.config) {
          setConfig(res.config);
          setVoiceProfile(res.config.defaultVoice);
          if (res.config.portrait?.colorPreset) {
            setPortraitColorPreset(res.config.portrait.colorPreset as any);
          }
          if (res.config.portrait?.defaultMode) {
            setPortraitDefaultMode(res.config.portrait.defaultMode as any);
          }
          setMessages([
            {
              id: 'welcome',
              role: 'assistant',
              content: isAr ? res.config.welcomeAr : res.config.welcomeEn,
              providerLabel: res.config.providerConfigured
                ? res.config.activeProvider.toUpperCase()
                : isAr
                  ? 'أدوات محلية موثقة'
                  : 'Verified Local Tools',
            },
          ]);
        }
      })
      .catch(() => {
        setConfig(DEFAULT_CONFIG);
      });
  }, [isAr]);

  // Keyboard shortcuts: Alt+E toggles E.C.O, Escape closes
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === 'Escape' && open) {
        stopEverything();
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Allow page CTAs (e.g., AboutPage "Ask E.C.O") to open drawer & optionally send a verified prompt
  useEffect(() => {
    if (!ecoOpenRequest) return;
    setOpen(true);
    if (ecoOpenRequest.prompt) {
      const prompt = ecoOpenRequest.prompt;
      window.setTimeout(() => {
        handleSend(prompt);
      }, 120);
    }
    clearEcoOpenRequest();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ecoOpenRequest, clearEcoOpenRequest]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, liveTranscript]);

  const stopMic = () => {
    if (micRafRef.current) {
      cancelAnimationFrame(micRafRef.current);
      micRafRef.current = 0;
    }
    try {
      recognitionRef.current?.stop?.();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((tr) => tr.stop());
      micStreamRef.current = null;
    }
    if (micCtxRef.current) {
      micCtxRef.current.close().catch(() => {});
      micCtxRef.current = null;
    }
    setAudioLevel(0);
    setLiveTranscript('');
  };

  const stopSpeech = () => {
    if (speakTimerRef.current) {
      clearInterval(speakTimerRef.current);
      speakTimerRef.current = 0;
    }
    if (outRafRef.current) {
      cancelAnimationFrame(outRafRef.current);
      outRafRef.current = 0;
    }
    if (activeAudioRef.current) {
      try {
        activeAudioRef.current.pause();
        activeAudioRef.current.src = '';
      } catch {
        // ignore
      }
      activeAudioRef.current = null;
    }
    if (activeAudioUrlRef.current) {
      URL.revokeObjectURL(activeAudioUrlRef.current);
      activeAudioUrlRef.current = null;
    }
    if (outCtxRef.current) {
      outCtxRef.current.close().catch(() => {});
      outCtxRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setAudioLevel(0);
  };

  /**
   * Primary speech playback: streams real ElevenLabs MP3 audio from our secure
   * backend endpoint through a live AnalyserNode (zero fake waveform!).
   * Falls back honestly to Browser TTS when ELEVENLABS_API_KEY is not configured.
   */
  const speakResponse = async (text: string) => {
    if (muted || audioMuted || voiceVolume <= 0.01) return;
    if (!config.elevenlabsConfigured) {
      speakBrowserFallback(text);
      return;
    }

    stopSpeech();
    const apiBase = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch(`${apiBase}/api/v1/assistant/speak`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ text: text.replace(/\*\*/g, '') }),
      });
      if (!res.ok) {
        if (res.status === 429) {
          setErrorNote(
            isAr
              ? 'تم الوصول للحد اليومي لحصة ElevenLabs الصوتية. تم التحويل لصوت المتصفح مؤقتاً.'
              : 'Daily ElevenLabs character quota limit reached. Falling back to browser voice.',
          );
        }
        speakBrowserFallback(text);
        return;
      }

      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      activeAudioUrlRef.current = objUrl;

      const audio = new Audio(objUrl);
      audio.volume = audioEngine.getVoiceVolume();
      activeAudioRef.current = audio;

      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        const ctx = new Ctx();
        outCtxRef.current = ctx;
        const src = ctx.createMediaElementSource(audio);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        src.connect(analyser);
        analyser.connect(ctx.destination);
        const bins = new Uint8Array(analyser.frequencyBinCount);
        const pump = () => {
          if (!outCtxRef.current) return;
          analyser.getByteFrequencyData(bins);
          let sum = 0;
          for (let i = 0; i < bins.length; i++) sum += bins[i];
          setAudioLevel(Math.min(1, sum / (bins.length * 140)));
          outRafRef.current = requestAnimationFrame(pump);
        };
        outRafRef.current = requestAnimationFrame(pump);
      }

      audio.onplay = () => {
        setAudioPaused(false);
        setEcoState('speaking');
      };
      audio.onended = () => {
        stopSpeech();
        setAudioPaused(false);
        setEcoState('standby');
        if (continuousVoiceRef.current && open) {
          window.setTimeout(() => {
            toggleMic();
          }, 260);
        }
      };
      audio.onerror = () => {
        stopSpeech();
        setEcoState('standby');
      };
      await audio.play();
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return;
      speakBrowserFallback(text);
    }
  };

  const stopEverything = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    stopMic();
    stopSpeech();
    setEcoState((prev) => (prev === 'speaking' || prev === 'processing' || prev === 'listening' ? 'interrupted' : 'standby'));
    window.setTimeout(() => {
      setEcoState((prev) => (prev === 'interrupted' ? 'standby' : prev));
    }, 900);
  };

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      stopMic();
      stopSpeech();
    };
  }, []);

  const speakBrowserFallback = (text: string) => {
    if (muted || audioMuted || voiceVolume <= 0.01) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    stopSpeech();
    const cleanText = text.replace(/\*\*/g, '').replace(/[•✓]/g, '');
    const opt = VOICE_OPTIONS.find((v) => v.id === voiceProfile) ?? VOICE_OPTIONS[0];
    const hasArabic = /[\u0600-\u06FF]/.test(cleanText);
    const targetLang = hasArabic ? 'ar-EG' : opt.lang;

    const utter = new SpeechSynthesisUtterance(cleanText);
    utter.lang = targetLang;
    utter.rate = 0.96;
    utter.pitch = opt.preferFemale ? 1.06 : 0.95;
    utter.volume = audioEngine.getVoiceVolume();

    const voices = window.speechSynthesis.getVoices();
    const langPrefix = hasArabic ? 'ar' : 'en';
    const matching = voices.filter((v) => v.lang.toLowerCase().startsWith(langPrefix));
    if (matching.length > 0) {
      utter.voice = matching[0];
    }

    utter.onstart = () => {
      setEcoState('speaking');
      let phase = 0;
      speakTimerRef.current = window.setInterval(() => {
        phase += 0.35;
        setAudioLevel(0.28 + Math.abs(Math.sin(phase) * 0.45));
      }, 90);
    };
    utter.onend = () => {
      stopSpeech();
      setEcoState('standby');
    };
    utter.onerror = () => {
      stopSpeech();
      setEcoState('standby');
    };

    window.speechSynthesis.speak(utter);
  };

  const handleSend = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) return;

    // Barge-in cancellation if currently speaking or processing
    stopSpeech();
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setErrorNote(null);
    setInput('');
    setLiveTranscript('');
    setEcoState('processing');

    const userMsg: EcoMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);

    const detectedLang: 'en' | 'ar' = /[\u0600-\u06FF]/.test(trimmed) ? 'ar' : language;

    try {
      const res = await apiFetch<{
        ok: boolean;
        reply: string;
        provider: string;
        providerConfigured?: boolean;
        actions?: EcoToolAction[];
      }>('/api/v1/assistant/chat', {
        method: 'POST',
        signal: controller.signal,
        body: JSON.stringify({
          message: trimmed,
          language: detectedLang,
          activeBuild: Object.keys(activePcSelection).length > 0 ? activePcSelection : undefined,
          history: messages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const assistantMsg: EcoMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        actions: res.actions ?? [],
        providerLabel:
          res.provider === 'openai' || res.provider === 'gemini'
            ? res.provider.toUpperCase()
            : detectedLang === 'ar'
              ? 'أدوات محلية موثقة'
              : 'Verified Local Tools',
      };
      setMessages((prev) => [...prev, assistantMsg]);
      setEcoState('standby');
      if (!muted && !audioMuted) speakResponse(res.reply);
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
      // Transparent local verified tool mode (never fabricates cloud AI responses)
      const local = runLocalVerifiedEcoQuery(trimmed, detectedLang);
      const assistantMsg: EcoMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: local.reply,
        actions: local.actions,
        providerLabel: detectedLang === 'ar' ? 'أدوات محلية موثقة' : 'Verified Local Tools',
      };
      setMessages((prev) => [...prev, assistantMsg]);
      setEcoState('standby');
      if (!muted && !audioMuted) speakResponse(local.reply);
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
    }
  };

  const toggleMic = async () => {
    if (ecoState === 'listening') {
      stopMic();
      setEcoState('standby');
      return;
    }

    // Interrupt any active speech immediately when user starts speaking
    stopSpeech();
    setErrorNote(null);

    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition;

    if (!navigator.mediaDevices?.getUserMedia && !SpeechRecognition) {
      setErrorNote(
        isAr
          ? 'المتصفح لا يدعم التقاط الصوت المباشر — يمكنك الكتابة في الحقل أدناه.'
          : 'Live microphone recognition is unavailable in this browser. Please type below.',
      );
      setEcoState('error');
      return;
    }

    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        micStreamRef.current = stream;
        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (Ctx) {
          const ctx = new Ctx();
          micCtxRef.current = ctx;
          const src = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          src.connect(analyser);
          const data = new Uint8Array(analyser.frequencyBinCount);

          const pump = () => {
            if (!micCtxRef.current) return;
            analyser.getByteFrequencyData(data);
            let sum = 0;
            for (let i = 0; i < data.length; i++) sum += data[i];
            setAudioLevel(Math.min(1, sum / (data.length * 145)));
            micRafRef.current = requestAnimationFrame(pump);
          };
          micRafRef.current = requestAnimationFrame(pump);
        }
      }

      setEcoState('listening');

      if (SpeechRecognition) {
        const rec = new SpeechRecognition();
        recognitionRef.current = rec;
        rec.lang = voiceProfile.startsWith('ar') ? 'ar-EG' : 'en-US';
        rec.interimResults = true;
        rec.maxAlternatives = 1;
        rec.onresult = (e: any) => {
          const result = e.results?.[e.results.length - 1];
          const text = result?.[0]?.transcript || '';
          setLiveTranscript(text);
          if (result?.isFinal && text.trim()) {
            stopMic();
            handleSend(text);
          }
        };
        rec.onerror = () => {
          stopMic();
          setEcoState('standby');
        };
        rec.onend = () => {
          stopMic();
          setEcoState((s) => (s === 'listening' ? 'standby' : s));
        };
        rec.start();
      }
    } catch {
      stopMic();
      setErrorNote(
        isAr
          ? 'تم رفض إذن الميكروفون. اسمح بالوصول من إعدادات المتصفح أو اكتب رسالتك.'
          : 'Microphone access denied. Enable mic permission in browser settings or type below.',
      );
      setEcoState('error');
    }
  };

  const resetConversation = () => {
    stopEverything();
    setErrorNote(null);
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content: isAr ? config.welcomeAr : config.welcomeEn,
        providerLabel: config.providerConfigured
          ? config.activeProvider.toUpperCase()
          : isAr
            ? 'أدوات محلية موثقة'
            : 'Verified Local Tools',
      },
    ]);
  };

  const statusText: Record<EcoVisualState, string> = {
    standby: isAr ? 'جاهز' : 'STANDBY',
    listening: isAr ? 'جاري الاستماع...' : 'LISTENING',
    processing: isAr ? 'جاري المعالجة...' : 'PROCESSING',
    speaking: isAr ? 'يتحدث الآن' : 'SPEAKING',
    interrupted: isAr ? 'تمت المقاطعة' : 'INTERRUPTED',
    disconnected: isAr ? 'غير متصل' : 'DISCONNECTED',
    error: isAr ? 'تنبيه' : 'ERROR',
  };

  const renderActionLabel = (a: EcoToolAction, preferAr = isAr): string => {
    switch (a.type) {
      case 'suggest_pc_build':
        return preferAr ? `تطبيق تجميعة: ${a.titleAr}` : `Apply Build: ${a.titleEn}`;
      case 'compare_pc_builds':
        return preferAr ? 'مقارنة التجميعات في المختبر' : 'Compare Builds in Lab';
      case 'navigate_to':
        return preferAr ? a.labelAr || `فتح ${a.target}` : a.labelEn || `Open ${a.target}`;
      case 'open_contact_form':
        return preferAr ? 'فتح نموذج التواصل' : 'Open Contact Form';
      case 'set_theme':
        return preferAr ? (a.theme === 'light' ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الداكن') : `Switch to ${a.theme} mode`;
      case 'set_language':
        return a.language === 'ar' ? 'التبديل للعربية' : 'Switch to English';
      case 'toggle_music':
        return preferAr ? (a.enabled ? 'تشغيل الموسيقى' : 'إيقاف الموسيقى') : a.enabled ? 'Start Music' : 'Pause Music';
      case 'reset_3d_camera':
        return preferAr ? 'إعادة ضبط كاميرا 3D' : 'Reset 3D Camera';
      case 'highlight_3d_part':
        return preferAr ? `تحديد ${a.part.toUpperCase()} في 3D` : `Highlight ${a.part.toUpperCase()} in 3D`;
      case 'set_pc_component':
        return preferAr ? `إضافة قطعة (${a.category.toUpperCase()})` : `Set ${a.category.toUpperCase()}`;
      case 'toggle_owned_component':
        return preferAr
          ? a.owned ? `تحديد كمملوكة (${a.componentName || a.category.toUpperCase()})` : `إلغاء الملكية (${a.category.toUpperCase()})`
          : a.owned ? `Mark Owned: ${a.componentName || a.category.toUpperCase()}` : `Unmark Owned: ${a.category.toUpperCase()}`;
      case 'update_3d_view': {
        const mapEn: Record<string, string> = {
          open_glass: 'Open Side Glass',
          close_glass: 'Close Side Glass',
          explode: 'Explode 3D PC',
          assemble: 'Assemble 3D PC',
          set_camera: `3D View: ${a.preset ?? 'iso'}`,
          set_rgb: a.rgbMode === 'off' ? 'RGB Off' : 'Apply RGB Color',
          reset_camera: 'Reset 3D Camera',
        };
        const mapAr: Record<string, string> = {
          open_glass: 'فتح الزجاج الجانبي',
          close_glass: 'إغلاق الزجاج الجانبي',
          explode: 'تفكيك الجهاز 3D',
          assemble: 'تجميع الجهاز 3D',
          set_camera: `منظور 3D: ${a.preset ?? 'iso'}`,
          set_rgb: a.rgbMode === 'off' ? 'إيقاف RGB' : 'تطبيق لون RGB',
          reset_camera: 'إعادة ضبط الكاميرا',
        };
        return preferAr ? mapAr[a.action] ?? a.action : mapEn[a.action] ?? a.action;
      }
      case 'set_market':
        return preferAr
          ? a.market === 'eu' ? 'التبديل لسوق أوروبا (EUR)' : 'التبديل لسوق مصر (EGP)'
          : a.market === 'eu' ? 'Switch to Europe (EUR)' : 'Switch to Egypt (EGP)';
      case 'open_review_videos':
        return preferAr ? `مراجعات فيديو: ${a.query}` : `Review Videos: ${a.query}`;
      case 'focus_about_section': {
        const secEn: Record<string, string> = {
          story: 'Open My Story',
          journey: a.stageSlug ? `View Journey Stage` : 'Open Career Journey',
          skills: 'View Technical Skills',
          education: 'View Education',
          social: 'View Social Links & CV',
        };
        const secAr: Record<string, string> = {
          story: 'عرض القصة الشخصية',
          journey: a.stageSlug ? 'عرض المرحلة في الرحلة' : 'عرض المسار المهني',
          skills: 'عرض المهارات التقنية',
          education: 'عرض التعليم والشهادات',
          social: 'عرض الروابط والسيرة الذاتية',
        };
        return preferAr ? secAr[a.section] ?? a.section : secEn[a.section] ?? a.section;
      }
      case 'control_laptop_viewer': {
        if (a.compareIds && a.compareIds.length > 0) {
          return preferAr ? 'فتح مقارنة اللابتوب' : 'Open Laptop Comparison';
        }
        const tabEn: Record<string, string> = {
          gallery: 'Gallery',
          '3d': '3D Preview',
          internals: 'Internals',
          diagram: 'Technical Diagram',
          videos: 'Video Reviews',
        };
        const tabAr: Record<string, string> = {
          gallery: 'معرض الصور',
          '3d': 'معاينة 3D',
          internals: 'المخطط الداخلي',
          diagram: 'المخطط التقني',
          videos: 'مراجعات الفيديو',
        };
        const partSuffix = a.hotspot ? ` (${a.hotspot})` : '';
        return preferAr
          ? `فتح عارض اللابتوب: ${a.tab ? tabAr[a.tab] : 'معاينة'}${partSuffix}`
          : `Open Laptop Viewer: ${a.tab ? tabEn[a.tab] : 'Inspect'}${partSuffix}`;
      }
      case 'open_hardware_detail':
        return preferAr ? 'عرض المواصفات الكاملة' : 'Open Full Specs';
      default:
        return preferAr ? 'تنفيذ الإجراء' : 'Run Action';
    }
  };

  return (
    <div
      className={
        open
          ? expanded
            ? 'fixed inset-3 z-50 sm:inset-8'
            : 'fixed inset-x-3 bottom-3 z-50 sm:inset-x-auto sm:bottom-5 sm:end-5'
          : 'fixed bottom-4 end-4 z-50 sm:bottom-5 sm:end-5'
      }
    >
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          title={`${config.assistantName} (Alt+E)`}
          aria-label={isAr ? `فتح ${config.assistantName} المساعد الذكي (Alt+E)` : `Open ${config.assistantName} Cognitive Operator (Alt+E)`}
          className="group flex min-h-11 touch-manipulation items-center gap-2 rounded-full border border-[var(--accent)]/45 bg-[#0A0F1A] px-3.5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:border-[var(--accent)] hover:bg-[#111827] sm:px-4"
        >
          <span className="relative flex h-2.5 w-2.5 items-center justify-center">
            <span className="h-2.5 w-2.5 rounded-full bg-[#38BDF8]" />
          </span>
          <span className="hidden font-mono-tech text-xs tracking-wider sm:inline">
            {config.assistantName}
          </span>
        </button>
      ) : (
        <div
          role="dialog"
          aria-label={`${config.assistantName} — ${isAr ? config.subtitleAr : config.subtitleEn}`}
          className={`flex flex-col overflow-hidden rounded-[20px] border transition-all duration-300 ${
            isLight
              ? 'border-[var(--hairline-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl shadow-black/15'
              : 'border-[var(--hairline-strong)] bg-[#090D16] text-[#F5F7FA] shadow-2xl shadow-black/60'
          } ${
            expanded
              ? 'h-full w-full'
              : 'h-[560px] max-h-[calc(100dvh-28px)] w-full sm:w-[396px]'
          }`}
        >
          {/* Header */}
          <div className={`flex items-center justify-between border-b px-4 py-2.5 ${isLight ? 'border-[var(--hairline)] bg-[var(--bg-elevated)]' : 'border-white/10'}`}>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className={`font-mono-tech text-xs font-bold tracking-wider ${isLight ? 'text-[var(--text-primary)]' : 'text-white'}`}>
                  {config.assistantName}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono-tech text-[9px] font-semibold ${
                    ecoState === 'error'
                      ? 'bg-[#EF4444]/20 text-[#FCA5A5]'
                      : ecoState === 'interrupted'
                        ? 'bg-[#F59E0B]/20 text-[#FCD34D]'
                        : 'bg-[#38BDF8]/15 text-[#38BDF8]'
                  }`}
                >
                  {statusText[ecoState]}
                </span>
              </div>
              <p className="truncate text-[10px] text-[#94A3B8]">
                {isAr ? config.subtitleAr : config.subtitleEn}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                onClick={() => setMuted(!muted)}
                aria-label={muted ? 'Unmute voice' : 'Mute voice'}
                className="rounded-lg p-1.5 text-[#94A3B8] hover:text-white"
              >
                {muted ? <VolumeX className="h-3.5 w-3.5 text-[#EF4444]" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={resetConversation}
                aria-label="Reset conversation"
                title="Reset conversation"
                className="rounded-lg p-1.5 text-[#94A3B8] hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                aria-label={expanded ? 'Compact mode' : 'Expand immersive mode'}
                className="hidden rounded-lg p-1.5 text-[#94A3B8] hover:text-white sm:inline-flex"
              >
                {expanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  stopEverything();
                  setOpen(false);
                }}
                aria-label={`Close ${config.assistantName}`}
                className="rounded-lg p-1.5 text-[#94A3B8] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Honest Provider Status Bar */}
          {!config.providerConfigured && hasLiveBackend() && (
            <div className={`border-b px-3.5 py-2 text-[10px] ${isLight ? 'border-[var(--hairline)] bg-[var(--bg-elevated)]' : 'border-white/10 bg-[#111827]/90'}`}>
              <div className="flex items-center justify-between gap-2">
                <span className={`inline-flex items-center gap-1.5 ${isLight ? 'text-[#B45309]' : 'text-[#FCD34D]'}`}>
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  {isAr
                    ? 'ElevenLabs غير مُهيأ بعد — وضع الأدوات الموثقة'
                    : 'ElevenLabs unconfigured — Verified Local Tools'}
                </span>
                <button
                  type="button"
                  onClick={() => setShowSetup((v) => !v)}
                  className={`shrink-0 font-mono-tech hover:underline ${isLight ? 'text-[var(--accent-text)]' : 'text-[#38BDF8]'}`}
                >
                  {showSetup ? (isAr ? 'إخفاء' : 'Hide') : isAr ? 'التفاصيل' : 'Setup'}
                </button>
              </div>
              {showSetup && (
                <ul className={`mt-1.5 list-disc space-y-0.5 ps-4 ${isLight ? 'text-[var(--text-secondary)]' : 'text-[#94A3B8]'}`}>
                  {config.setupRequirements.map((req, i) => (
                    <li key={i}>{req}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {!hasLiveBackend() && (
            <div className="border-b border-white/10 bg-[#111827]/90 px-3.5 py-1.5 text-[10px] text-[#94A3B8]">
              {isAr
                ? 'وضع الاستشارة المحلية الموثقة — فحص توافق القطع، مقارنات CPU/GPU، وتوصيات الميزانية بالجنيه المصري.'
                : 'Verified Local Hardware & Portfolio Mode — compatibility checks, CPU/GPU comparisons & EGP estimates.'}
            </div>
          )}

          {/* Central Energy Core + Voice Controls (Compact so chat history stays readable) */}
          <div className="flex items-center gap-2.5 border-b border-white/10 bg-[#060910] px-3.5 py-1.5">
            <EcoCoreCanvas state={ecoState} audioLevel={audioLevel} size={expanded ? 96 : 54} />
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="text-[11px] leading-snug text-[#CBD5E1]">
                {ecoState === 'listening' && liveTranscript
                  ? liveTranscript
                  : isAr
                    ? 'تحكم بالصوت أو النص · استشارة الهاردوير · التنقل الآمن'
                    : 'Voice or text · PC compatibility advisor · Safe site controls'}
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <select
                  id="eco-voice-profile"
                  name="voiceProfile"
                  aria-label="Assistant voice profile"
                  value={voiceProfile}
                  onChange={(e) => setVoiceProfile(e.target.value as EcoVoiceProfile)}
                  className="rounded-md border border-white/15 bg-[#0F172A] px-2 py-1 text-[10px] text-[#E2E8F0] focus:border-[#38BDF8] focus:outline-none"
                >
                  {VOICE_OPTIONS.map((v) => (
                    <option key={v.id} value={v.id}>
                      {isAr ? v.labelAr : v.labelEn}
                    </option>
                  ))}
                </select>
                {!config.providerConfigured && (
                  <span className="font-mono-tech text-[9px] text-[#64748B]">
                    {isAr ? 'صوت المتصفح الاحتياطي' : 'Browser fallback TTS'}
                  </span>
                )}
                <button
                  type="button"
                  aria-pressed={continuousVoice}
                  onClick={() => setContinuousVoice((v) => !v)}
                  className={`rounded-full border px-2 py-0.5 font-mono-tech text-[9px] transition ${
                    continuousVoice
                      ? 'border-[#22D3EE] bg-[#22D3EE]/15 text-[#22D3EE]'
                      : 'border-white/15 text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {isAr ? 'محادثة متصلة' : 'Continuous'}
                </button>
                {ecoState === 'speaking' && activeAudioRef.current && (
                  <button
                    type="button"
                    aria-label={audioPaused ? 'Resume voice' : 'Pause voice'}
                    onClick={() => {
                      const audio = activeAudioRef.current;
                      if (!audio) return;
                      if (audio.paused) {
                        audio.play().catch(() => {});
                        setAudioPaused(false);
                      } else {
                        audio.pause();
                        setAudioPaused(true);
                      }
                    }}
                    className="rounded-full border border-white/15 p-1 text-[#CBD5E1] hover:border-[#38BDF8]"
                  >
                    {audioPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Conversation Log */}
          <div className="flex-1 space-y-3 overflow-y-auto px-3.5 py-3 text-xs" aria-live="polite">
            {messages.map((m) => (
              <div key={m.id} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                <div
                  className={`max-w-[90%] space-y-2 rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[var(--accent)] text-white'
                      : isLight
                        ? 'border border-[var(--hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                        : 'border border-white/10 bg-[#111827] text-[#E2E8F0]'
                  }`}
                >
                  <p
                    dir={/[\u0600-\u06FF]/.test(m.content) ? 'rtl' : 'ltr'}
                    className={`whitespace-pre-line ${/[\u0600-\u06FF]/.test(m.content) ? 'text-right' : 'text-left'}`}
                  >
                    {renderFormattedText(m.content, m.role === 'assistant' && isLight)}
                  </p>
                  {m.providerLabel && (
                    <p
                      dir={/[\u0600-\u06FF]/.test(m.providerLabel) ? 'rtl' : 'ltr'}
                      className={`font-mono-tech text-[9px] text-[#64748B] ${
                        /[\u0600-\u06FF]/.test(m.providerLabel) ? 'text-right' : 'text-left'
                      }`}
                    >
                      {m.providerLabel}
                    </p>
                  )}
                  {m.actions && m.actions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {m.actions.map((action, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            executeValidatedEcoAction(action, navigate);
                            if (expanded) setExpanded(false);
                          }}
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold transition ${
                            action.type === 'suggest_pc_build' || action.type === 'highlight_3d_part'
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-white'
                              : isLight
                                ? 'border-[var(--hairline-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                                : 'border-white/20 bg-white/5 text-white hover:border-[#38BDF8]'
                          }`}
                        >
                          {action.type === 'suggest_pc_build' && <Cpu className="h-3 w-3" />}
                          <span>{renderActionLabel(action, /[\u0600-\u06FF]/.test(m.content) || isAr)}</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {errorNote && (
              <div className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 px-3 py-2 text-[11px] text-[#FCA5A5]">
                {errorNote}
              </div>
            )}
            <div ref={listEndRef} />
          </div>

          {/* Quick Hardware Prompt Chips */}
          <div className={`flex gap-1.5 overflow-x-auto border-t px-3 py-2 ${isLight ? 'border-[var(--hairline)] bg-[var(--bg-elevated)]' : 'border-white/10 bg-[#080C14]'}`}>
            {(isAr
              ? [
                  'افتح الزجاج الجانبي',
                  'عندي كرت شاشة 4070 Super',
                  'قارن LOQ و TUF',
                  'التبديل لسوق أوروبا (EUR)',
                ]
              : [
                  'Open side panel',
                  'I already own RTX 4070 Super',
                  'Compare LOQ vs TUF',
                  'Switch to Europe (EUR)',
                ]
            ).map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => handleSend(chip)}
                className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] transition ${
                  isLight
                    ? 'border-[var(--hairline-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)]'
                    : 'border-white/15 bg-white/5 text-[#CBD5E1] hover:border-[#38BDF8] hover:text-white'
                }`}
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(input);
            }}
            className={`flex items-center gap-2 border-t p-2.5 ${isLight ? 'border-[var(--hairline)] bg-[var(--bg-surface)]' : 'border-white/10 bg-[#060910]'}`}
          >
            {ecoState === 'speaking' || ecoState === 'processing' ? (
              <button
                type="button"
                onClick={stopEverything}
                aria-label="Interrupt assistant"
                title={isAr ? 'إيقاف / مقاطعة' : 'Interrupt'}
                className="shrink-0 rounded-full border border-[#F59E0B]/60 bg-[#F59E0B]/15 p-2 text-[#F59E0B]"
              >
                <Square className="h-4 w-4 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={toggleMic}
                aria-label={ecoState === 'listening' ? 'Stop microphone' : 'Start microphone'}
                aria-pressed={ecoState === 'listening'}
                className={`shrink-0 rounded-full border p-2 transition ${
                  ecoState === 'listening'
                    ? 'border-[#22D3EE] bg-[#22D3EE]/20 text-[#22D3EE]'
                    : 'border-white/15 text-[#CBD5E1] hover:border-[#38BDF8] hover:text-[#38BDF8]'
                }`}
              >
                {ecoState === 'listening' ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
            )}
            <input
              id="eco-chat-input"
              name="ecoMessage"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                isAr ? 'اسأل عن تجميعة، مشروع، أو تحكم بالموقع...' : 'Ask E.C.O...'
              }
              className={`min-w-0 flex-1 rounded-full border px-3.5 py-2 text-xs focus:border-[var(--accent)] focus:outline-none ${
                isLight
                  ? 'border-[var(--hairline-strong)] bg-[var(--bg-primary)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]'
                  : 'border-white/15 bg-[#0F172A] text-white placeholder:text-[#64748B]'
              }`}
            />
            <button
              type="submit"
              disabled={!input.trim()}
              aria-label="Send message"
              className="shrink-0 rounded-full bg-[#377DFF] p-2 text-white transition hover:bg-[#5390FF] disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
