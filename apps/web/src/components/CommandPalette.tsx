import { EGYPTIAN_MARKET_LAPTOPS, VERIFIED_PROJECTS } from '@emadcoder/shared/hardware';
import { ArrowRight, Cpu, Globe, Laptop, Monitor, Moon, Search, Sun, Terminal, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore.js';

interface PaletteItem {
  id: string;
  groupEn: string;
  groupAr: string;
  titleEn: string;
  titleAr: string;
  keywords: string;
  run: () => void;
  icon: 'page' | 'project' | 'laptop' | 'action' | 'terminal';
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { language, setLanguage, theme, setTheme, setTerminalOpen, setQualityPreset } = useAppStore();
  const isAr = language === 'ar';
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    setTimeout(() => inputRef.current?.focus(), 10);
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const go = (path: string) => () => {
      navigate(path);
      onClose();
    };

    const pages: PaletteItem[] = [
      { id: 'pg-home', groupEn: 'Pages', groupAr: 'الصفحات', titleEn: 'Home', titleAr: 'الرئيسية', keywords: 'home hero intro start', run: go('/'), icon: 'page' },
      { id: 'pg-about', groupEn: 'Pages', groupAr: 'الصفحات', titleEn: 'About Emad', titleAr: 'عن عماد', keywords: 'about story education alx bio', run: go('/about'), icon: 'page' },
      { id: 'pg-projects', groupEn: 'Pages', groupAr: 'الصفحات', titleEn: 'Projects Index', titleAr: 'المشاريع', keywords: 'projects code github portfolio', run: go('/projects'), icon: 'page' },
      { id: 'pg-hardware', groupEn: 'Pages', groupAr: 'الصفحات', titleEn: '3D PC Configurator', titleAr: 'مُجمّع الكمبيوتر 3D', keywords: 'pc builder hardware gpu cpu ram amazon eg', run: go('/hardware'), icon: 'page' },
      { id: 'pg-services', groupEn: 'Pages', groupAr: 'الصفحات', titleEn: 'Laptop & PC Support (Egypt Market)', titleAr: 'اللابتوب والصيانة (سوق مصر)', keywords: 'laptop repair support egypt lenovo dell asus msi hp', run: go('/services'), icon: 'laptop' },
      { id: 'pg-gaming', groupEn: 'Pages', groupAr: 'الصفحات', titleEn: 'Favorite Games', titleAr: 'الألعاب المفضلة', keywords: 'games spiderman god of war pragmata resident evil', run: go('/gaming'), icon: 'page' },
      { id: 'pg-os', groupEn: 'Pages', groupAr: 'الصفحات', titleEn: 'EMAD OS Desktop', titleAr: 'EMAD OS', keywords: 'os desktop windows', run: go('/os'), icon: 'page' },
      { id: 'pg-contact', groupEn: 'Pages', groupAr: 'الصفحات', titleEn: 'Contact', titleAr: 'تواصل', keywords: 'contact email whatsapp', run: go('/contact'), icon: 'page' },
    ];

    const projects: PaletteItem[] = VERIFIED_PROJECTS.filter((p) => p.visibility !== 'private_showcase').map((p) => ({
      id: `prj-${p.slug}`,
      groupEn: 'Projects',
      groupAr: 'مشاريع',
      titleEn: p.titleEn,
      titleAr: p.titleAr,
      keywords: `${p.titleEn} ${p.technologies.join(' ')}`,
      run: go(`/projects/${p.slug}`),
      icon: 'project',
    }));

    const laptops: PaletteItem[] = EGYPTIAN_MARKET_LAPTOPS.map((l) => ({
      id: `lap-${l.id}`,
      groupEn: 'Egypt Laptops',
      groupAr: 'لابتوب مصر',
      titleEn: `${l.name} (${l.modelNumber})`,
      titleAr: `${l.name} (${l.modelNumber})`,
      keywords: `${l.brand} ${l.name} ${l.modelNumber} ${l.specs.cpu} ${l.specs.gpu} ${l.category}`,
      run: go('/services'),
      icon: 'laptop',
    }));

    const actions: PaletteItem[] = [
      {
        id: 'act-theme',
        groupEn: 'Commands',
        groupAr: 'أوامر',
        titleEn: theme === 'dark' ? 'Switch to Light Mode' : theme === 'light' ? 'Switch to System Theme' : 'Switch to Dark Mode',
        titleAr: theme === 'dark' ? 'تفعيل الوضع الفاتح' : theme === 'light' ? 'مظهر النظام التلقائي' : 'تفعيل الوضع الداكن',
        keywords: 'theme dark light system mode',
        run: () => {
          setTheme(theme === 'dark' ? 'light' : theme === 'light' ? 'system' : 'dark');
          onClose();
        },
        icon: 'action',
      },
      {
        id: 'act-lang',
        groupEn: 'Commands',
        groupAr: 'أوامر',
        titleEn: language === 'en' ? 'Switch Language to Arabic' : 'Switch Language to English',
        titleAr: language === 'en' ? 'التبديل إلى العربية' : 'التبديل إلى الإنجليزية',
        keywords: 'language arabic english ar en rtl',
        run: () => {
          setLanguage(language === 'en' ? 'ar' : 'en');
          onClose();
        },
        icon: 'action',
      },
      {
        id: 'act-term',
        groupEn: 'Commands',
        groupAr: 'أوامر',
        titleEn: 'Open Interactive Terminal',
        titleAr: 'فتح الطرفية التفاعلية',
        keywords: 'terminal cli console',
        run: () => {
          setTerminalOpen(true);
          onClose();
        },
        icon: 'terminal',
      },
      {
        id: 'act-q-perf',
        groupEn: '3D Quality',
        groupAr: 'جودة 3D',
        titleEn: '3D Quality: Performance',
        titleAr: 'جودة 3D: أداء سريع',
        keywords: '3d quality performance low fast',
        run: () => {
          setQualityPreset('performance');
          onClose();
        },
        icon: 'action',
      },
      {
        id: 'act-q-bal',
        groupEn: '3D Quality',
        groupAr: 'جودة 3D',
        titleEn: '3D Quality: Balanced',
        titleAr: 'جودة 3D: متوازن',
        keywords: '3d quality balanced auto medium',
        run: () => {
          setQualityPreset('balanced');
          onClose();
        },
        icon: 'action',
      },
      {
        id: 'act-q-ultra',
        groupEn: '3D Quality',
        groupAr: 'جودة 3D',
        titleEn: '3D Quality: Ultra',
        titleAr: 'جودة 3D: فائق',
        keywords: '3d quality ultra high dpr',
        run: () => {
          setQualityPreset('ultra');
          onClose();
        },
        icon: 'action',
      },
    ];

    return [...pages, ...actions, ...projects, ...laptops];
  }, [language, navigate, onClose, setLanguage, setQualityPreset, setTerminalOpen, setTheme, theme]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 14);
    return items
      .filter(
        (it) =>
          it.titleEn.toLowerCase().includes(q) ||
          it.titleAr.toLowerCase().includes(q) ||
          it.keywords.toLowerCase().includes(q),
      )
      .slice(0, 16);
  }, [items, query]);

  if (!open) return null;

  const renderIcon = (item: PaletteItem) => {
    if (item.id === 'act-theme') return theme === 'dark' ? <Sun className="h-4 w-4" /> : theme === 'light' ? <Moon className="h-4 w-4" /> : <Monitor className="h-4 w-4" />;
    if (item.id === 'act-lang') return <Globe className="h-4 w-4" />;
    if (item.icon === 'terminal') return <Terminal className="h-4 w-4" />;
    if (item.icon === 'laptop') return <Laptop className="h-4 w-4" />;
    if (item.icon === 'project') return <Cpu className="h-4 w-4" />;
    return <ArrowRight className="h-4 w-4 rtl:rotate-180" />;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-4 pt-[14vh] backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? 'لوحة الأوامر والبحث' : 'Command Palette'}
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[var(--hairline)] px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
          <input
            ref={inputRef}
            id="cmd-palette-search"
            name="commandSearch"
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                onClose();
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((i) => Math.min(filtered.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter' && filtered[activeIndex]) {
                e.preventDefault();
                filtered[activeIndex].run();
              }
            }}
            placeholder={isAr ? 'ابحث في الصفحات أو المشاريع أو لابتوب مصر...' : 'Search pages, projects, Egypt laptops, or commands...'}
            className="min-w-0 flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق البحث' : 'Close command palette'}
            className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <ul className="max-h-80 divide-y divide-[var(--hairline)] overflow-y-auto p-1.5" role="listbox">
          {filtered.length === 0 && (
            <li className="px-4 py-8 text-center text-xs text-[var(--text-muted)]">
              {isAr ? 'لا توجد نتائج مطابقة.' : 'No matching pages or items.'}
            </li>
          )}
          {filtered.map((item, idx) => {
            const active = idx === activeIndex;
            return (
              <li key={item.id} role="option" aria-selected={active}>
                <button
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={item.run}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-start text-sm transition ${
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className="shrink-0 opacity-75">{renderIcon(item)}</span>
                    <span className="truncate font-medium">{isAr ? item.titleAr : item.titleEn}</span>
                  </span>
                  <span className="shrink-0 font-mono-tech text-[10px] text-[var(--text-muted)]">
                    {isAr ? item.groupAr : item.groupEn}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
