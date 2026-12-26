import { Cpu, Globe, Layers, Terminal } from 'lucide-react';
import { BezelPanel } from './BezelPanel.js';

interface SystemArchitectureSchematicProps {
  isAr: boolean;
  activeStep?: number;
}

export function SystemArchitectureSchematic({
  isAr,
  activeStep = 3,
}: SystemArchitectureSchematicProps) {
  const layers = [
    {
      icon: Cpu,
      code: 'L0 / HARDWARE',
      titleEn: 'PC Builds & Diagnostics',
      titleAr: 'تجميع الأجهزة وتشخيص الأعطال',
      detailEn: '10 years hands-on · Custom rigs, thermal checks, component upgrades',
      detailAr: '10 سنوات خبرة عملية · تجميع، تبريد، وترقيات',
      accent: '#F59E0B',
    },
    {
      icon: Terminal,
      code: 'L1 / SYSTEMS',
      titleEn: 'Operating Systems & Troubleshooting',
      titleAr: 'أنظمة التشغيل وحل المشاكل',
      detailEn: 'Windows clean installs, driver stability, laptop repair workflows',
      detailAr: 'تثبيت Windows النظيف، تعريفات، وصيانة اللابتوب',
      accent: '#38BDF8',
    },
    {
      icon: Layers,
      code: 'L2 / FOUNDATION',
      titleEn: "B.Sc. Information Systems",
      titleAr: 'بكالوريوس نظم المعلومات',
      detailEn: 'Structured thinking across databases, systems, and software design',
      detailAr: 'تفكير منهجي في قواعد البيانات والنظم وتصميم البرمجيات',
      accent: '#10B981',
    },
    {
      icon: Globe,
      code: 'L3 / SOFTWARE & AI',
      titleEn: 'Web Platforms, Bots & Vibe Coding',
      titleAr: 'تطوير الويب والبوتات والذكاء الاصطناعي',
      detailEn: '3 years coding · JavaScript, TypeScript, Python, Telegram bots',
      detailAr: '3 سنوات برمجة · JavaScript وTypeScript وPython وتيليجرام',
      accent: '#377DFF',
    },
  ];

  return (
    <BezelPanel className="w-full" coreClassName="overflow-hidden p-5 sm:p-7">
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-[var(--hairline)] pb-3">
          <span className="font-mono-tech text-[11px] font-semibold tracking-wider text-[var(--accent-text)]">
            {isAr ? 'معمارية الخبرة // من الهاردوير للبرمجة' : 'STACK // HARDWARE → CODE'}
          </span>
          <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">
            {isAr ? 'القاهرة، مصر' : 'CAIRO, EG'}
          </span>
        </div>

        {/* Crisp minimal circuit schematic SVG */}
        <svg
          viewBox="0 0 420 76"
          className="h-auto w-full text-[var(--border-subtle)]"
          aria-hidden="true"
        >
          <path
            d="M16 38 H108 M132 38 H198 M222 38 H288 M312 38 H404"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          <path
            d="M16 38 H404"
            stroke="#377DFF"
            strokeWidth="1.5"
            strokeOpacity="0.45"
          />
          {[16, 120, 210, 300, 404].map((x, idx) => (
            <g key={x}>
              <circle
                cx={x}
                cy="38"
                r={idx === 0 || idx === 4 ? 7 : 5}
                fill={idx === 4 ? '#377DFF' : idx === 0 ? '#F59E0B' : '#0E1320'}
                stroke={idx === 0 ? '#F59E0B' : '#377DFF'}
                strokeWidth="2"
              />
            </g>
          ))}
          <text x="16" y="64" fontSize="9" fill="currentColor" fontFamily="monospace">HW</text>
          <text x="112" y="64" fontSize="9" fill="currentColor" fontFamily="monospace">OS</text>
          <text x="200" y="64" fontSize="9" fill="currentColor" fontFamily="monospace">IS</text>
          <text x="290" y="64" fontSize="9" fill="currentColor" fontFamily="monospace">WEB</text>
          <text x="394" y="64" fontSize="9" fill="#377DFF" fontFamily="monospace" fontWeight="bold">AI</text>
        </svg>

        <div className="divide-y divide-[var(--hairline)] border-t border-[var(--hairline)]">
          {layers.map((layer, idx) => {
            const Icon = layer.icon;
            const highlighted = activeStep >= idx;
            return (
              <div
                key={layer.code}
                className={`flex items-start gap-3.5 py-3.5 transition-opacity duration-200 ${
                  highlighted ? 'opacity-100' : 'opacity-65'
                }`}
              >
                <span
                  className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)]"
                  style={{ color: layer.accent }}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 space-y-0.5">
                  <p className="font-mono-tech text-[10px] tracking-wider text-[var(--text-muted)]">
                    <bdi dir="ltr">{layer.code}</bdi>
                  </p>
                  <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
                    {isAr ? layer.titleAr : layer.titleEn}
                  </p>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {isAr ? layer.detailAr : layer.detailEn}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </BezelPanel>
  );
}
