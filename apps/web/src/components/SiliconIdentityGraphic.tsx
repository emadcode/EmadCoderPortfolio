import { useAppStore } from '../store/useAppStore.js';

interface SiliconIdentityGraphicProps {
  isAr: boolean;
  activeStageIndex: number;
}

const DIE_LAYERS = [
  { id: 'hw', labelEn: 'HARDWARE', labelAr: 'هاردوير' },
  { id: 'pc', labelEn: 'BUILD', labelAr: 'تجميع' },
  { id: 'os', labelEn: 'SYSTEM', labelAr: 'نظام' },
  { id: 'is', labelEn: 'FOUNDATION', labelAr: 'نظم' },
  { id: 'web', labelEn: 'SOFTWARE', labelAr: 'برمجة' },
  { id: 'bot', labelEn: 'AUTOMATION', labelAr: 'أتمتة' },
  { id: 'ai', labelEn: 'AI WORKFLOW', labelAr: 'ذكاء اصطناعي' },
];

/**
 * Original, restrained architectural SVG inspired by processor die geometry,
 * PCB copper traces, and the hardware-to-AI progression.
 * Zero duplicated personal photo, zero neon clutter.
 */
export function SiliconIdentityGraphic({ isAr, activeStageIndex }: SiliconIdentityGraphicProps) {
  const { theme } = useAppStore();
  const isLight = theme === 'light';
  const clamped = Math.max(0, Math.min(DIE_LAYERS.length - 1, activeStageIndex));
  const activeLayer = DIE_LAYERS[clamped];

  const strokeSubtle = isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(226, 232, 240, 0.14)';
  const strokeMid = isLight ? 'rgba(15, 23, 42, 0.28)' : 'rgba(226, 232, 240, 0.28)';
  const chipFill = isLight ? '#EFEFE9' : '#0D111A';
  const dieFill = isLight ? '#FFFFFF' : '#121826';
  const accent = '#377DFF';
  const amber = '#F59E0B';

  return (
    <figure className="relative w-full overflow-hidden rounded-2xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)] p-5 sm:p-6">
      <svg
        viewBox="0 0 460 360"
        className="h-auto w-full"
        role="img"
        aria-label={
          isAr
            ? 'رسم معماري أصلي يربط بين شريحة المعالج ومسارات الدائرة الإلكترونية من الهاردوير إلى البرمجة'
            : 'Original architectural schematic linking processor die geometry and PCB traces from hardware to AI software'
        }
      >
        {/* Outer PCB Copper Traces */}
        <g stroke={strokeSubtle} strokeWidth="1.25" fill="none">
          {/* Left bus traces */}
          {[96, 128, 160, 192, 224, 256].map((y, idx) => {
            const hot = idx === clamped % 6;
            return (
              <path
                key={`l-${y}`}
                d={`M20 ${y} H74 L96 ${y + (idx < 3 ? 10 : -10)} H122`}
                stroke={hot ? accent : strokeSubtle}
                strokeWidth={hot ? 2 : 1.2}
                strokeOpacity={hot ? 0.9 : 1}
              />
            );
          })}
          {/* Right bus traces */}
          {[96, 128, 160, 192, 224, 256].map((y, idx) => {
            const hot = clamped >= 4 && idx === (clamped - 1) % 6;
            return (
              <path
                key={`r-${y}`}
                d={`M440 ${y} H386 L364 ${y + (idx < 3 ? 10 : -10)} H338`}
                stroke={hot ? accent : strokeSubtle}
                strokeWidth={hot ? 2 : 1.2}
                strokeOpacity={hot ? 0.9 : 1}
              />
            );
          })}
          {/* Top & bottom pin rails */}
          {[168, 198, 228, 258, 288].map((x, idx) => (
            <g key={`tb-${x}`}>
              <path
                d={`M${x} 24 V74`}
                stroke={idx === clamped % 5 ? amber : strokeSubtle}
                strokeWidth={idx === clamped % 5 ? 1.8 : 1.1}
              />
              <path d={`M${x} 286 V336`} stroke={strokeSubtle} strokeWidth="1.1" />
              <circle cx={x} cy="24" r="3" fill={idx === clamped % 5 ? amber : dieFill} stroke={strokeMid} />
              <circle cx={x} cy="336" r="3" fill={dieFill} stroke={strokeMid} />
            </g>
          ))}
        </g>

        {/* Substrate Frame */}
        <rect
          x="122"
          y="74"
          width="216"
          height="212"
          rx="18"
          fill={chipFill}
          stroke={strokeMid}
          strokeWidth="1.5"
        />

        {/* Corner Registration Marks */}
        <path
          d="M136 96 V88 H144 M316 88 H324 V96 M136 264 V272 H144 M316 272 H324 V264"
          stroke={amber}
          strokeWidth="1.6"
          fill="none"
        />

        {/* Inner Processor Die */}
        <rect
          x="150"
          y="102"
          width="160"
          height="156"
          rx="12"
          fill={dieFill}
          stroke={accent}
          strokeWidth="1.5"
          strokeOpacity="0.65"
        />

        {/* Die Core Architecture Matrix (6 functional blocks mapped to progression) */}
        {[
          { x: 164, y: 116, w: 62, h: 38, idx: 0, code: 'HW' },
          { x: 234, y: 116, w: 62, h: 38, idx: 1, code: 'PC' },
          { x: 164, y: 162, w: 62, h: 38, idx: 2, code: 'OS' },
          { x: 234, y: 162, w: 62, h: 38, idx: 3, code: 'IS' },
          { x: 164, y: 208, w: 40, h: 36, idx: 4, code: 'WEB' },
          { x: 210, y: 208, w: 40, h: 36, idx: 5, code: 'BOT' },
          { x: 256, y: 208, w: 40, h: 36, idx: 6, code: 'AI' },
        ].map((block) => {
          const active = block.idx === clamped;
          const passed = block.idx < clamped;
          return (
            <g key={block.code} className="transition-all duration-300">
              <rect
                x={block.x}
                y={block.y}
                width={block.w}
                height={block.h}
                rx="6"
                fill={
                  active
                    ? block.idx <= 1
                      ? 'rgba(245, 158, 11, 0.16)'
                      : 'rgba(55, 125, 255, 0.18)'
                    : passed
                      ? isLight
                        ? 'rgba(55, 125, 255, 0.06)'
                        : 'rgba(55, 125, 255, 0.08)'
                      : 'transparent'
                }
                stroke={
                  active
                    ? block.idx <= 1
                      ? amber
                      : accent
                    : passed
                      ? isLight
                        ? 'rgba(55, 125, 255, 0.35)'
                        : 'rgba(55, 125, 255, 0.45)'
                      : strokeSubtle
                }
                strokeWidth={active ? 1.8 : 1}
              />
              <text
                x={block.x + block.w / 2}
                y={block.y + block.h / 2 + 4}
                textAnchor="middle"
                fontSize="10"
                fontFamily="monospace"
                fontWeight={active ? '700' : '500'}
                fill={
                  active
                    ? block.idx <= 1
                      ? amber
                      : accent
                    : isLight
                      ? '#475569'
                      : '#94A3B8'
                }
              >
                {block.code}
              </text>
            </g>
          );
        })}

        {/* Terminal Pin Nodes */}
        {[96, 128, 160, 192, 224, 256].map((y, idx) => (
          <g key={`pin-${y}`}>
            <circle
              cx="20"
              cy={y}
              r="3.2"
              fill={idx === clamped % 6 ? accent : dieFill}
              stroke={idx === clamped % 6 ? accent : strokeMid}
            />
            <circle cx="440" cy={y} r="3.2" fill={dieFill} stroke={strokeMid} />
          </g>
        ))}
      </svg>

      <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] pt-3 text-xs">
        <span className="font-mono-tech text-[11px] font-semibold text-[var(--accent-text)]">
          {isAr ? activeLayer.labelAr : activeLayer.labelEn}
        </span>
        <span className="text-[11px] text-[var(--text-muted)]">
          {isAr ? 'بنية تفاعلية · تتزامن مع مراحل الرحلة أدناه' : 'Interactive die schematic · syncs with journey stages'}
        </span>
      </figcaption>
    </figure>
  );
}
