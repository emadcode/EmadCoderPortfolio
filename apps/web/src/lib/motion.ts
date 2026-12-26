import gsap from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

/**
 * Centralized GSAP motion registry for Emad Coder.
 * Single registration point with Premium + Technical personality:
 * crisp deceleration, zero cartoon bounce, respects mobile resize & reduced motion.
 */

export const EMAD_EASE = {
  /** Default UI settling curve. */
  spring: [0.32, 0.72, 0, 1] as const,
  /** Editorial typography & section entrances. */
  outExpo: [0.16, 1, 0.3, 1] as const,
} as const;

export const EMAD_DURATION = {
  micro: 0.14,
  hover: 0.22,
  standard: 0.38,
  reveal: 0.72,
  editorial: 1.0,
} as const;

export const EMAD_STAGGER = {
  words: 0.045,
  lines: 0.075,
  rows: 0.06,
} as const;

let registered = false;

export function registerMotion() {
  if (registered || typeof window === 'undefined') return;
  gsap.registerPlugin(CustomEase, ScrollTrigger, SplitText, ScrollToPlugin);
  // Mobile browser chrome retracting changes innerHeight without altering story layout
  ScrollTrigger.config({ ignoreMobileResize: true });
  gsap.ticker.lagSmoothing(0);
  CustomEase.create('emadSpring', `M0,0 C${EMAD_EASE.spring.join(',')} 1,1`);
  CustomEase.create('emadExpo', `M0,0 C${EMAD_EASE.outExpo.join(',')} 1,1`);
  gsap.defaults({ ease: 'emadSpring', duration: EMAD_DURATION.reveal });
  registered = true;
}

registerMotion();

export { CustomEase, gsap, ScrollToPlugin, ScrollTrigger, SplitText };
