import {
  Bot,
  Box,
  Cpu,
  Database,
  Globe,
  HardDrive,
  Laptop,
  Layers,
  Monitor,
  Server,
  Sparkles,
  Wrench,
  Workflow,
  Zap,
} from 'lucide-react';

interface TechLogoProps {
  slug: string;
  className?: string;
}

/**
 * Clean, recognizable inline SVG brand marks for Emad's verified technologies,
 * falling back to consistent Lucide icons for domain capabilities (hardware/AI/automation).
 * Zero unverified brand logos are included.
 */
export function TechLogo({ slug, className = 'h-4 w-4 shrink-0' }: TechLogoProps) {
  const key = slug.toLowerCase();

  switch (key) {
    case 'javascript':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect width="24" height="24" rx="4" fill="#F7DF1E" />
          <path
            d="M15.4 17.5c.4.7 1 1.2 2 1.2.8 0 1.4-.4 1.4-1 0-.7-.5-1-1.5-1.4l-.5-.2c-1.5-.6-2.5-1.4-2.5-3.1 0-1.5 1.2-2.7 3-2.7 1.3 0 2.2.4 2.9 1.6l-1.6 1c-.3-.6-.7-.9-1.3-.9-.6 0-1 .4-1 .9 0 .6.4.9 1.3 1.3l.5.2c1.8.8 2.8 1.5 2.8 3.2 0 1.9-1.5 2.9-3.5 2.9-1.9 0-3.2-.9-3.8-2.1l1.8-.9zm-6.8.2c.3.5.6 1 1.2 1 .6 0 1-.2 1-1.2v-6.9h2v7c0 2.1-1.2 3.1-3 3.1-1.6 0-2.5-.8-3-1.9l1.8-1.1z"
            fill="#0A0D14"
          />
        </svg>
      );
    case 'typescript':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect width="24" height="24" rx="4" fill="#3178C6" />
          <path
            d="M11.6 12.6H9.2V20H7.1v-7.4H4.7v-1.8h6.9v1.8zm1.9 5.5c.5.3 1.2.6 2 .6.9 0 1.4-.4 1.4-.9 0-.5-.3-.8-1.4-1.2l-.7-.3c-1.5-.5-2.3-1.3-2.3-2.6 0-1.6 1.3-2.8 3.3-2.8 1.1 0 2 .3 2.7.7l-.7 1.7c-.5-.3-1.2-.5-1.9-.5-.8 0-1.3.3-1.3.8 0 .5.4.7 1.3 1l.7.3c1.6.6 2.5 1.4 2.5 2.8 0 1.8-1.4 2.9-3.6 2.9-1.3 0-2.4-.3-3.1-.8l.7-1.7z"
            fill="#FFFFFF"
          />
        </svg>
      );
    case 'python':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M11.9 2C7.8 2 8.1 3.8 8.1 3.8v1.9h4v.6H6.5S4 6 4 10.1s2.2 3.9 2.2 3.9h1.3v-1.9s-.1-2.2 2.2-2.2h3.8s2.1 0 2.1-2.1V4.1S15.9 2 11.9 2zm-2.1 1.2a.8.8 0 1 1 0 1.6.8.8 0 0 1 0-1.6z"
            fill="#3776AB"
          />
          <path
            d="M12.1 22c4.1 0 3.8-1.8 3.8-1.8v-1.9h-4v-.6h5.6S20 18 20 13.9s-2.2-3.9-2.2-3.9h-1.3v1.9s.1 2.2-2.2 2.2h-3.8s-2.1 0-2.1 2.1v3.7S8.1 22 12.1 22zm2.1-1.2a.8.8 0 1 1 0-1.6.8.8 0 0 1 0 1.6z"
            fill="#FFD43B"
          />
        </svg>
      );
    case 'react':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="2.1" fill="#06B6D4" />
          <ellipse cx="12" cy="12" rx="10" ry="3.8" stroke="#06B6D4" strokeWidth="1.4" />
          <ellipse cx="12" cy="12" rx="10" ry="3.8" transform="rotate(60 12 12)" stroke="#06B6D4" strokeWidth="1.4" />
          <ellipse cx="12" cy="12" rx="10" ry="3.8" transform="rotate(120 12 12)" stroke="#06B6D4" strokeWidth="1.4" />
        </svg>
      );
    case 'html-css':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M4 3l1.4 16L12 21l6.6-2L20 3H4z" fill="#E34F26" />
          <path d="M12 4.8v14.4l5.2-1.6L18.2 4.8H12z" fill="#EF652A" />
          <path d="M7.5 7.5h9l-.3 2.3H9.9l.2 2h5.8l-.4 4.2-3.5 1-3.5-1-.2-2.4h2.1l.1 1 1.5.4 1.5-.4.2-1.9H8.1L7.5 7.5z" fill="#FFF" />
        </svg>
      );
    case 'tailwindcss':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M12 6c-2.7 0-4.3 1.3-5 4 1-1.3 2.2-1.8 3.5-1.5.8.2 1.3.8 1.9 1.4 1 1 2.1 2.1 4.6 2.1 2.7 0 4.3-1.3 5-4-1 1.3-2.2 1.8-3.5 1.5-.8-.2-1.3-.8-1.9-1.4C15.6 7.1 14.5 6 12 6zM7 12c-2.7 0-4.3 1.3-5 4 1-1.3 2.2-1.8 3.5-1.5.8.2 1.3.8 1.9 1.4 1 1 2.1 2.1 4.6 2.1 2.7 0 4.3-1.3 5-4-1 1.3-2.2 1.8-3.5 1.5-.8-.2-1.3-.8-1.9-1.4C10.6 13.1 9.5 12 7 12z"
            fill="#0EA5E9"
          />
        </svg>
      );
    case 'nodejs':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 2l8.5 4.9v9.8L12 21.6l-8.5-4.9V6.9L12 2z" fill="#3C873A" />
          <path d="M12 6.5l4.6 2.7v5.3L12 17.2l-4.6-2.7V9.2L12 6.5z" fill="#FFFFFF" fillOpacity="0.92" />
        </svg>
      );
    case 'cloudflare':
    case 'cloudflare-workers':
    case 'cloudflare-pages':
    case 'cloudflare-d1':
    case 'cloudflare-kv-r2':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M17.7 16.5H6.4a3.4 3.4 0 0 1-.5-6.8A4.8 4.8 0 0 1 15 8.5a3.7 3.7 0 0 1 3.7 2.8 2.6 2.6 0 0 1-1 5.2z"
            fill="#F38020"
          />
        </svg>
      );
    case 'telegram-bots':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#26A5E4" />
          <path
            d="M17 7.8l-1.9 9.1c-.1.6-.5.8-1 .5l-2.8-2.1-1.3 1.3c-.2.2-.3.3-.6.3l.2-2.9 5.2-4.7c.2-.2 0-.3-.3-.1l-6.4 4-2.8-.9c-.6-.2-.6-.6.1-.9l10.9-4.2c.5-.2.9.1.7.7z"
            fill="#FFF"
          />
        </svg>
      );
    case 'git':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="4" y="4" width="16" height="16" rx="2.5" transform="rotate(45 12 12)" fill="#F05032" />
          <circle cx="9.5" cy="11.5" r="1.4" fill="#FFF" />
          <circle cx="14.5" cy="14" r="1.4" fill="#FFF" />
          <circle cx="12" cy="8.5" r="1.4" fill="#FFF" />
          <path d="M12 8.5L9.5 11.5M12 8.5l2.5 5.5" stroke="#FFF" strokeWidth="1.2" />
        </svg>
      );
    case 'github':
    case 'github-actions':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.2-3.4-1.2-.5-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.4 1.1 3 .8.1-.7.4-1.1.7-1.4-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.4 9.4 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .4.3.7 1 .7 1.9v2.8c0 .3.2.6.7.5A10 10 0 0 0 12 2z" />
        </svg>
      );
    case 'vite':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M21 5l-9 16L3 5l9 2 9-2z" fill="#646CFF" />
          <path d="M15.8 3.6L11.5 12l2.1-.6-1.3 5.2 4.3-7.6-2.2.6 1.4-6z" fill="#FFD62E" />
        </svg>
      );
    case 'windows':
    case 'drivers-firmware':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2.5" y="2.5" width="8.6" height="8.6" rx="1" fill="#0078D4" />
          <rect x="12.9" y="2.5" width="8.6" height="8.6" rx="1" fill="#0078D4" />
          <rect x="2.5" y="12.9" width="8.6" height="8.6" rx="1" fill="#0078D4" />
          <rect x="12.9" y="12.9" width="8.6" height="8.6" rx="1" fill="#0078D4" />
        </svg>
      );
    case 'threejs':
      return <Box className={`${className} text-[var(--text-primary)]`} aria-hidden="true" />;
    case 'gsap':
      return <Zap className={`${className} text-[#88CE02]`} aria-hidden="true" />;
    case 'hono':
      return <Zap className={`${className} text-[#E36002]`} aria-hidden="true" />;
    case 'sql':
    case 'sqlite':
      return <Database className={`${className} text-[#3B82F6]`} aria-hidden="true" />;
    case 'rest-apis':
      return <Server className={`${className} text-[var(--accent-text)]`} aria-hidden="true" />;
    case 'computer-hardware':
      return <Cpu className={`${className} text-[#F59E0B]`} aria-hidden="true" />;
    case 'pc-building':
      return <HardDrive className={`${className} text-[#377DFF]`} aria-hidden="true" />;
    case 'laptop-diagnostics':
      return <Laptop className={`${className} text-[#10B981]`} aria-hidden="true" />;
    case 'upgrades-thermals':
      return <Wrench className={`${className} text-[#F59E0B]`} aria-hidden="true" />;
    case 'workflow-automation':
      return <Workflow className={`${className} text-[#0EA5E9]`} aria-hidden="true" />;
    case 'ai-assisted-dev':
    case 'vibe-coding':
      return <Sparkles className={`${className} text-[var(--accent-text)]`} aria-hidden="true" />;
    case 'web-development':
      return <Globe className={`${className} text-[var(--accent-text)]`} aria-hidden="true" />;
    case 'operating_systems':
      return <Monitor className={`${className} text-[#0078D4]`} aria-hidden="true" />;
    case 'automation':
      return <Bot className={`${className} text-[#26A5E4]`} aria-hidden="true" />;
    default:
      return <Layers className={`${className} text-[var(--text-muted)]`} aria-hidden="true" />;
  }
}

export function SocialBrandIcon({ platform, className = 'h-4 w-4 shrink-0' }: { platform: string; className?: string }) {
  const key = platform.toLowerCase();
  if (key.includes('github')) {
    return <TechLogo slug="github" className={className} />;
  }
  if (key.includes('linkedin')) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14zM8.3 17v-7H5.7v7h2.6zM7 8.8c.9 0 1.5-.6 1.5-1.4S7.9 6 7 6 5.5 6.6 5.5 7.4 6.1 8.8 7 8.8zm11.3 8.2v-3.9c0-2.1-1.1-3.1-2.6-3.1-1.2 0-1.8.7-2.1 1.1v-1H11v7h2.6v-3.6c0-.2 0-.4.1-.6.2-.4.6-.8 1.2-.8.9 0 1.2.7 1.2 1.6V17h2.2z" />
      </svg>
    );
  }
  if (key === 'x' || key.includes('twitter')) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
        <path d="M18.2 2.5h3.1l-6.8 7.8 8 10.6h-6.3l-4.9-6.4-5.6 6.4H2.6l7.3-8.3-7.7-10.1h6.4l4.4 5.9 5.2-5.9zm-1.1 16.5h1.7L7.1 4.2H5.3L17.1 19z" />
      </svg>
    );
  }
  if (key.includes('instagram')) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (key.includes('whatsapp')) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
        <path d="M12 2a9.9 9.9 0 0 0-8.6 14.9L2 22l5.3-1.4A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3.1.8.8-3-.2-.3a8.2 8.2 0 1 1 7 3.8zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.2-.7.8-.8 1-.2.2-.3.2-.6.1-.2-.1-1.1-.4-2-1.2a7.5 7.5 0 0 1-1.4-1.7c-.1-.2 0-.4.1-.5l.4-.5.2-.4v-.5c-.1-.1-.6-1.4-.8-1.9-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.2-.9.9-.9 2.2s1 2.5 1.1 2.7c.1.2 1.9 2.9 4.6 4 2.2.9 2.7.7 3.2.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.5-.3z" />
      </svg>
    );
  }
  return <Globe className={className} aria-hidden="true" />;
}
