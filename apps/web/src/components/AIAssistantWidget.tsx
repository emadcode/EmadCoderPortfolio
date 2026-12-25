import { Bot, Mic, Send, Volume2, X } from 'lucide-react';
import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { apiFetch } from '../lib/api.js';
import { useAppStore } from '../store/useAppStore.js';

interface ChatMsg {
  role: 'user' | 'assistant';
  content: string;
}

export function AIAssistantWidget() {
  const { pathname } = useLocation();
  const { language } = useAppStore();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      content:
        language === 'ar'
          ? 'أهلاً بك! أنا المساعد الذكي لبورتفوليو عماد كودر (تمثيل ذكي للمعلومات العامة، ولست عماد شخصياً). اسألني عن مشاريعه، خدمات الهاردوير، أو كيفية التواصل.'
          : 'Hello! I am the AI assistant for Emad Coder’s portfolio (an AI representation of public info, not Emad himself). Ask about his projects, hardware services, or skills.',
    },
  ]);

  const speak = (text: string) => {
    if (!voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = language === 'ar' ? 'ar-EG' : 'en-US';
    window.speechSynthesis.speak(utter);
  };

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    const nextMsgs: ChatMsg[] = [...messages, { role: 'user', content: trimmed }];
    setMessages(nextMsgs);
    setInput('');
    setLoading(true);
    try {
      const res = await apiFetch<{ ok: boolean; reply: string }>('/api/v1/assistant/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: trimmed,
          language,
          history: nextMsgs.slice(-6),
        }),
      });
      setMessages((prev) => [...prev, { role: 'assistant', content: res.reply }]);
      speak(res.reply);
    } catch {
      const fallback =
        language === 'ar'
          ? 'الخدمة السحابية غير متصلة حالياً. يمكنك تصفح المشاريع أو مراسلة عماد عبر emad.abdelhalim.dev@gmail.com.'
          : 'Assistant backend is offline in standalone preview. You can browse projects or contact emad.abdelhalim.dev@gmail.com.';
      setMessages((prev) => [...prev, { role: 'assistant', content: fallback }]);
    } finally {
      setLoading(false);
    }
  };

  const startVoiceInput = () => {
    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    const rec = new SpeechRecognition();
    rec.lang = language === 'ar' ? 'ar-EG' : 'en-US';
    rec.onresult = (e: any) => {
      const transcript = e.results?.[0]?.[0]?.transcript;
      if (transcript) setInput(transcript);
    };
    rec.start();
  };

  if (pathname === '/os') return null;

  return (
    <div className="fixed bottom-4 right-4 z-40 sm:bottom-5 sm:right-5">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open AI Portfolio Assistant"
          className="flex items-center gap-2 rounded-full bg-[#377DFF] p-2.5 text-sm font-semibold text-white shadow-lg transition hover:bg-[#5390FF] sm:px-4 sm:py-3"
        >
          <Bot className="h-5 w-5" />
          <span className="hidden sm:inline">{language === 'ar' ? 'المساعد الذكي' : 'AI Assistant'}</span>
        </button>
      ) : (
        <div
          className="flex h-[460px] max-h-[calc(100vh-110px)] w-[min(calc(100vw-32px),380px)] flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
          role="dialog"
          aria-label="AI Portfolio Assistant"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-[#377DFF]" />
              <div>
                <p className="text-sm font-semibold">
                  {language === 'ar' ? 'مساعد عماد الذكي' : 'Emad Portfolio AI'}
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {language === 'ar' ? 'تمثيل ذكي للمعلومات العامة' : 'AI representation • Public KB'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setVoiceEnabled(!voiceEnabled)}
                aria-pressed={voiceEnabled}
                title="Toggle optional voice output"
                className={`rounded p-1.5 ${voiceEnabled ? 'text-[#377DFF]' : 'text-[var(--text-muted)]'}`}
              >
                <Volume2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close AI Assistant"
                className="rounded p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`rounded-xl px-3.5 py-2.5 ${
                  m.role === 'user'
                    ? 'ml-8 bg-[#377DFF] text-white'
                    : 'mr-6 border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                }`}
              >
                {m.content}
              </div>
            ))}
            {loading && <p className="text-xs text-[var(--text-muted)]">Thinking...</p>}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-[var(--border-subtle)] p-3"
          >
            <button
              type="button"
              onClick={startVoiceInput}
              title="Voice Input"
              aria-label="Voice Input"
              className="rounded-lg border border-[var(--border-subtle)] p-2 text-[var(--text-secondary)] hover:border-[#377DFF]"
            >
              <Mic className="h-4 w-4" />
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={language === 'ar' ? 'اكتب سؤالك...' : 'Ask about projects, hardware...'}
              className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm focus:border-[#377DFF] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              aria-label="Send message"
              className="rounded-lg bg-[#377DFF] p-2 text-white hover:bg-[#5390FF] disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
