import { WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAppStore } from '../store/useAppStore.js';

export function NetworkStatusBanner() {
  const { language } = useAppStore();
  const [online, setOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (online) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 border-b border-[var(--accent-secondary)]/40 bg-[var(--accent-secondary-soft)] px-4 py-2 text-xs font-medium text-[var(--accent-secondary)]"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>
        {language === 'ar'
          ? 'أنت غير متصل بالإنترنت — يتم عرض النسخة المحفوظة محلياً.'
          : 'You are offline — showing locally cached content where available.'}
      </span>
    </div>
  );
}
