import {
  VERIFIED_EDUCATION,
  VERIFIED_GAMING_LIBRARY,
  VERIFIED_PROFILE,
  VERIFIED_PROJECTS,
  VERIFIED_SERVICES,
  VERIFIED_SKILLS,
} from '@emadcoder/shared/core';
import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAppStore } from '../store/useAppStore.js';

const SUPPORTED_COMMANDS = [
  'help',
  'about',
  'skills',
  'projects',
  'hardware',
  'builds',
  'experience',
  'education',
  'achievements',
  'gaming',
  'github',
  'contact',
  'cv',
  'theme',
  'clear',
  'whoami',
  'neofetch',
  'exit',
];

interface TerminalPaneProps {
  onExit?: () => void;
  embedded?: boolean;
}

export function TerminalPane({ onExit, embedded = false }: TerminalPaneProps) {
  const { theme, setTheme } = useAppStore();
  const [lines, setLines] = useState<Array<{ type: 'cmd' | 'out'; text: string }>>([
    { type: 'out', text: 'EMAD OS Terminal v1.0 — Simulated Portfolio Shell' },
    { type: 'out', text: 'Type "help" to list available commands. Press Tab to autocomplete.' },
  ]);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lines]);

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const [cmd, ...args] = trimmed.toLowerCase().split(/\s+/);
    setHistory((h) => [trimmed, ...h.slice(0, 49)]);
    setHistIdx(-1);

    const append = (out: string) =>
      setLines((prev) => [...prev, { type: 'cmd', text: `emad@system:~$ ${trimmed}` }, { type: 'out', text: out }]);

    switch (cmd) {
      case 'help':
        append(`Supported commands:\n  ${SUPPORTED_COMMANDS.join('  ')}`);
        break;
      case 'whoami':
        append(`${VERIFIED_PROFILE.fullNameEn} (${VERIFIED_PROFILE.brandName}) — ${VERIFIED_PROFILE.headlineEn}`);
        break;
      case 'about':
        append(`${VERIFIED_PROFILE.bioEn}\nLocation: ${VERIFIED_PROFILE.locationEn} | Age: ${VERIFIED_PROFILE.age}`);
        break;
      case 'skills':
        append(
          `Core & Project Skills:\n` +
            VERIFIED_SKILLS.map((s) => `  - ${s.nameEn} [${s.tier}]`).join('\n'),
        );
        break;
      case 'projects':
        append(
          VERIFIED_PROJECTS.map(
            (p) => `  * ${p.titleEn} (${p.visibility}) — ${p.summaryEn}`,
          ).join('\n'),
        );
        break;
      case 'hardware':
        append(
          `Hardware Experience: ${VERIFIED_PROFILE.hardwareYears} years\n` +
            VERIFIED_SERVICES.map((s) => `  - ${s.titleEn}`).join('\n'),
        );
        break;
      case 'builds':
        void import('@emadcoder/shared/hardware').then(({ PC_BUILD_CATEGORIES }) => {
          append(
            `PC Build Categories (Example Configurations):\n` +
              PC_BUILD_CATEGORIES.map((b) => `  * ${b.titleEn} [${b.highlights.join(' | ')}] — ${b.summaryEn}`).join('\n') +
              `\nOpen /hardware to configure and validate compatibility.`,
          );
        });
        break;
      case 'experience':
        append(
          `Hardware & PC Building: ${VERIFIED_PROFILE.hardwareYears} years\nProgramming & Web Dev: ${VERIFIED_PROFILE.programmingYears} years`,
        );
        break;
      case 'education':
        append(VERIFIED_EDUCATION.map((e) => `  - ${e.degreeEn} (${e.status})`).join('\n'));
        break;
      case 'achievements':
        append(
          `Verified Milestones & Public Projects:\n` +
            `  - Bachelor's Degree in Information Systems\n` +
            `  - ALX Learning Experience (program/certification pending verification)\n` +
            `  - 10 Years practical hardware & custom PC building\n` +
            `  - 4 Curated Public Projects: SmartServicesBot, LaRose.js, Noor Al-Quran, DeepVision`,
        );
        break;
      case 'gaming':
        append(
          `Favorite Games & Platforms (PC / PlayStation):\n` +
            VERIFIED_GAMING_LIBRARY.map((g) => `  - ${g.title} [${g.genre}]`).join('\n'),
        );
        break;
      case 'github':
        append(`GitHub Profile: https://github.com/${VERIFIED_PROFILE.githubUsername}\nFeatured Repo: https://github.com/emadcode/SmartServicesBot`);
        break;
      case 'contact':
        append(`Email: ${VERIFIED_PROFILE.email}\nGitHub: https://github.com/emadcode\nLinkedIn: https://www.linkedin.com/in/emad-abdel-halim-`);
        break;
      case 'cv':
        append(`CV Summary: ${VERIFIED_PROFILE.fullNameEn} | Bachelor's in Information Systems | ${VERIFIED_PROFILE.hardwareYears}y Hardware, ${VERIFIED_PROFILE.programmingYears}y Code.\nOpen /os -> CV Viewer for full formatted view.`);
        break;
      case 'theme': {
        const next = args[0] === 'light' || args[0] === 'dark' ? args[0] : theme === 'dark' ? 'light' : 'dark';
        setTheme(next);
        append(`Theme switched to ${next}.`);
        break;
      }
      case 'neofetch':
        append(
          `EMAD CODER — SYSTEM ONLINE\n--------------------------\nHost:      Emad Abdelhalim Ahmed\nRole:      Hardware Specialist & AI-Assisted Dev\nHardware:  ${VERIFIED_PROFILE.hardwareYears} years\nCode:      ${VERIFIED_PROFILE.programmingYears} years\nEducation: B.Sc. Information Systems | ALX\nStack:     TypeScript, React, Three.js, Python, Cloudflare`,
        );
        break;
      case 'clear':
        setLines([]);
        break;
      case 'exit':
        onExit?.();
        break;
      default:
        append(`Command not found: "${cmd}". Type "help" for available commands.`);
    }
    setInput('');
  };

  return (
    <div
      className={`flex flex-col bg-[#08090C] font-mono-tech text-xs text-[#F5F7FA] ${
        embedded ? 'h-full' : 'h-[420px] rounded-b-xl'
      }`}
    >
      <div className="flex-1 space-y-2 overflow-y-auto p-4">
        {lines.map((line, i) => (
          <pre
            key={i}
            className={`whitespace-pre-wrap break-words ${
              line.type === 'cmd' ? 'text-[#377DFF]' : 'text-[#C8CDD4]'
            }`}
          >
            {line.text}
          </pre>
        ))}
        <div ref={endRef} />
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runCommand(input);
        }}
        className="flex items-center gap-2 border-t border-[#23262D] bg-[#0E1015] px-4 py-2.5"
      >
        <span className="text-[#377DFF]">emad@system:~$</span>
        <input
          id="terminal-command-input"
          name="terminal-command"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Tab') {
              e.preventDefault();
              const match = SUPPORTED_COMMANDS.find((c) => c.startsWith(input.toLowerCase()));
              if (match) setInput(match);
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              const next = Math.min(histIdx + 1, history.length - 1);
              if (history[next]) {
                setHistIdx(next);
                setInput(history[next]);
              }
            } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              const next = histIdx - 1;
              if (next < 0) {
                setHistIdx(-1);
                setInput('');
              } else {
                setHistIdx(next);
                setInput(history[next]);
              }
            }
          }}
          placeholder="Type command (e.g. neofetch, help)..."
          aria-label="Terminal command input"
          className="flex-1 bg-transparent text-[#F5F7FA] placeholder-[#6B7280] focus:outline-none"
          autoFocus={!embedded}
        />
      </form>
    </div>
  );
}

export function TerminalModal() {
  const { terminalOpen, setTerminalOpen } = useAppStore();
  if (!terminalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Interactive Terminal"
    >
      <div className="w-full max-w-3xl overflow-hidden rounded-xl border border-[#23262D] bg-[#08090C] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#23262D] bg-[#111318] px-4 py-2.5">
          <span className="font-mono-tech text-xs font-semibold text-[#C8CDD4]">
            EMAD_SYSTEM_TERMINAL — bash (simulated)
          </span>
          <button
            type="button"
            onClick={() => setTerminalOpen(false)}
            aria-label="Close Terminal"
            className="rounded p-1 text-[#8B93A1] hover:bg-[#23262D] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <TerminalPane onExit={() => setTerminalOpen(false)} />
      </div>
    </div>
  );
}
