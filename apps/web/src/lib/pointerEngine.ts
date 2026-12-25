/**
 * Unified Global Pointer & Scroll Interaction Engine (V5).
 *
 * Single requestAnimationFrame loop outside React state:
 * - Zero per-frame React rerenders
 * - Passive listeners only (never interferes with click, scroll, selection, or keyboard)
 * - Pauses automatically when document is hidden or when 0 subscribers are active
 * - Respects prefers-reduced-motion
 */

export interface PointerSnapshot {
  clientX: number;
  clientY: number;
  /** Normalized viewport pointer X in [-1, 1] */
  nx: number;
  /** Normalized viewport pointer Y in [-1, 1] (+1 top, -1 bottom) */
  ny: number;
  /** Smoothly damped normalized X in [-1, 1] */
  sx: number;
  /** Smoothly damped normalized Y in [-1, 1] */
  sy: number;
  /** Normalized pointer velocity */
  vx: number;
  vy: number;
  /** Scalar velocity magnitude (0..~3) */
  speed: number;
  /** Direction angle in radians */
  angle: number;
  insideViewport: boolean;
  isIdle: boolean;
  isTouch: boolean;
  scrollY: number;
  scrollProgress: number;
  scrollVelocity: number;
  activeSection: string;
  cursorLabel: string;
  hoveredInteractive: boolean;
}

type PointerListener = (snap: PointerSnapshot) => void;

const INITIAL_SNAPSHOT: PointerSnapshot = {
  clientX: -100,
  clientY: -100,
  nx: 0,
  ny: 0,
  sx: 0,
  sy: 0,
  vx: 0,
  vy: 0,
  speed: 0,
  angle: 0,
  insideViewport: false,
  isIdle: true,
  isTouch: false,
  scrollY: 0,
  scrollProgress: 0,
  scrollVelocity: 0,
  activeSection: '',
  cursorLabel: '',
  hoveredInteractive: false,
};

class GlobalPointerEngine {
  private snap: PointerSnapshot = { ...INITIAL_SNAPSHOT };
  private listeners = new Set<PointerListener>();
  private rafId = 0;
  private running = false;
  private lastTs = 0;
  private lastMoveTs = 0;
  private lastRawX = 0;
  private lastRawY = 0;
  private lastScrollY = 0;
  private reducedMotion = false;
  private motionMq: MediaQueryList | null = null;
  private sectionCheckAcc = 0;

  private onPointerMove = (e: PointerEvent) => {
    const w = Math.max(window.innerWidth, 1);
    const h = Math.max(window.innerHeight, 1);
    const nx = Math.max(-1, Math.min(1, (e.clientX / w) * 2 - 1));
    const ny = Math.max(-1, Math.min(1, -(e.clientY / h) * 2 + 1));

    const now = performance.now();
    const dt = Math.max(8, now - this.lastMoveTs);
    const dx = nx - this.lastRawX;
    const dy = ny - this.lastRawY;
    this.lastRawX = nx;
    this.lastRawY = ny;
    this.lastMoveTs = now;

    this.snap.clientX = e.clientX;
    this.snap.clientY = e.clientY;
    this.snap.nx = nx;
    this.snap.ny = ny;
    this.snap.vx = Math.max(-4, Math.min(4, (dx / dt) * 16));
    this.snap.vy = Math.max(-4, Math.min(4, (dy / dt) * 16));
    this.snap.speed = Math.min(4, Math.hypot(this.snap.vx, this.snap.vy));
    if (this.snap.speed > 0.01) {
      this.snap.angle = Math.atan2(this.snap.vy, this.snap.vx);
    }
    this.snap.insideViewport = true;
    this.snap.isIdle = false;
    this.snap.isTouch = e.pointerType === 'touch';

    const target = e.target as HTMLElement | null;
    const el = target?.closest?.('[data-cursor], a, button, input, select, textarea') as HTMLElement | null;
    if (!el) {
      this.snap.cursorLabel = '';
      this.snap.hoveredInteractive = false;
    } else if (el.matches('input, textarea, select')) {
      this.snap.cursorLabel = 'TEXT';
      this.snap.hoveredInteractive = true;
    } else {
      const custom = el.getAttribute('data-cursor');
      this.snap.cursorLabel = custom || '•';
      this.snap.hoveredInteractive = true;
    }
  };

  private onTouchMove = (e: TouchEvent) => {
    const t = e.touches[0];
    if (!t) return;
    const w = Math.max(window.innerWidth, 1);
    const h = Math.max(window.innerHeight, 1);
    this.snap.clientX = t.clientX;
    this.snap.clientY = t.clientY;
    this.snap.nx = Math.max(-1, Math.min(1, (t.clientX / w) * 2 - 1));
    this.snap.ny = Math.max(-1, Math.min(1, -(t.clientY / h) * 2 + 1));
    this.snap.insideViewport = true;
    this.snap.isIdle = false;
    this.snap.isTouch = true;
    this.lastMoveTs = performance.now();
  };

  private onLeave = () => {
    this.snap.insideViewport = false;
    this.snap.nx = 0;
    this.snap.ny = 0;
    this.snap.cursorLabel = '';
    this.snap.hoveredInteractive = false;
  };

  private onScroll = () => {
    const y = window.scrollY || 0;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    this.snap.scrollVelocity = y - this.lastScrollY;
    this.lastScrollY = y;
    this.snap.scrollY = y;
    this.snap.scrollProgress = Math.max(0, Math.min(1, y / max));
  };

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.stopLoop();
    } else if (this.listeners.size > 0) {
      this.lastTs = performance.now();
      this.startLoop();
    }
  };

  private onMotionChange = (e: MediaQueryListEvent) => {
    this.reducedMotion = e.matches;
  };

  private updateActiveSection() {
    const sections = document.querySelectorAll<HTMLElement>('section[id]');
    if (sections.length === 0) return;
    const pivot = window.innerHeight * 0.42;
    let found = sections[0].id;
    sections.forEach((sec) => {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= pivot) {
        found = sec.id;
      }
    });
    this.snap.activeSection = found;
  }

  private tick = (now: number) => {
    if (!this.running) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
    this.lastTs = now;

    // Frame-rate independent damping
    const damp = this.reducedMotion ? 1 : 1 - Math.exp(-9.5 * dt);
    const velDecay = Math.exp(-10 * dt);
    this.snap.sx += (this.snap.nx - this.snap.sx) * damp;
    this.snap.sy += (this.snap.ny - this.snap.sy) * damp;
    this.snap.vx *= velDecay;
    this.snap.vy *= velDecay;
    this.snap.speed *= velDecay;
    this.snap.scrollVelocity *= Math.exp(-12 * dt);

    if (now - this.lastMoveTs > 2200) {
      this.snap.isIdle = true;
    }

    this.sectionCheckAcc += dt;
    if (this.sectionCheckAcc >= 0.16) {
      this.sectionCheckAcc = 0;
      this.updateActiveSection();
    }

    this.listeners.forEach((fn) => {
      try {
        fn(this.snap);
      } catch {
        // Isolate subscriber errors so the engine stays healthy
      }
    });

    this.rafId = requestAnimationFrame(this.tick);
  };

  private startLoop() {
    if (this.running || typeof window === 'undefined' || document.hidden) return;
    this.running = true;
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.tick);
  }

  private stopLoop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  private attachDom() {
    if (typeof window === 'undefined') return;
    this.snap.isTouch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    this.motionMq = window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null;
    this.reducedMotion = this.motionMq?.matches ?? false;
    this.motionMq?.addEventListener?.('change', this.onMotionChange);

    this.onScroll();
    this.updateActiveSection();

    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    window.addEventListener('touchmove', this.onTouchMove, { passive: true });
    document.addEventListener('pointerleave', this.onLeave);
    window.addEventListener('blur', this.onLeave);
    window.addEventListener('scroll', this.onScroll, { passive: true });
    document.addEventListener('visibilitychange', this.onVisibilityChange);
  }

  private detachDom() {
    if (typeof window === 'undefined') return;
    this.motionMq?.removeEventListener?.('change', this.onMotionChange);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('touchmove', this.onTouchMove);
    document.removeEventListener('pointerleave', this.onLeave);
    window.removeEventListener('blur', this.onLeave);
    window.removeEventListener('scroll', this.onScroll);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
  }

  getSnapshot(): PointerSnapshot {
    if (typeof window !== 'undefined' && this.listeners.size === 0) {
      return this.snap;
    }
    return this.snap;
  }

  subscribe(listener: PointerListener): () => void {
    const first = this.listeners.size === 0;
    this.listeners.add(listener);
    if (first) {
      this.attachDom();
      this.startLoop();
    }
    listener(this.snap);
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0) {
        this.stopLoop();
        this.detachDom();
      }
    };
  }
}

export const pointerEngine = new GlobalPointerEngine();
