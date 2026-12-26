import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore.js';

export function NotFoundPage() {
  const { language } = useAppStore();
  const isAr = language === 'ar';

  return (
    <div className="mx-auto flex min-h-[58vh] max-w-2xl flex-col items-start justify-center gap-6 px-4 py-16 sm:px-6">
      <p className="font-mono-tech text-xs font-semibold tracking-widest text-[var(--accent-text)]">
        404
      </p>
      <h1 className="font-display text-4xl font-bold tracking-[-0.03em] text-[var(--text-primary)] sm:text-5xl">
        {isAr ? 'الصفحة غير موجودة' : 'Page not found'}
      </h1>
      <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
        {isAr
          ? 'الرابط الذي طلبته غير متاح أو ربما تم نقله. يمكنك العودة إلى الصفحة الرئيسية أو تصفح الأقسام الأساسية.'
          : 'The link you followed is unavailable or may have moved. Head back home or jump directly to a section below.'}
      </p>
      <div className="flex flex-wrap items-center gap-4 pt-2">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)]"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          <span>{isAr ? 'العودة للرئيسية' : 'Back Home'}</span>
        </Link>
        <Link to="/projects" className="text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--accent-text)]">
          {isAr ? 'المشاريع' : 'Projects'}
        </Link>
        <Link to="/hardware" className="text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--accent-text)]">
          {isAr ? 'مُجمّع 3D' : 'PC Configurator'}
        </Link>
        <Link to="/services" className="text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--accent-text)]">
          {isAr ? 'اللابتوب والصيانة' : 'Laptop Support'}
        </Link>
      </div>
    </div>
  );
}
