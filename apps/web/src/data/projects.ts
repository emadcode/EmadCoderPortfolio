/**
 * Code-Managed Public Portfolio Projects
 * --------------------------------------
 * This is the single source of truth for the public project list rendered on:
 *   - Home page (`/#ch-systems`)
 *   - Projects page (`/projects`)
 *
 * Each published entry displays ONLY its project name and direct demo link.
 * Changing, hiding, or removing an entry here affects ONLY the portfolio listing;
 * underlying GitHub repositories and historical records remain completely untouched.
 *
 * How to manage projects:
 *   1. Add a project: append a new object with a unique `id`, `name`, `demoUrl`, `order`, and `visibility: 'published'`.
 *   2. Temporarily hide a project: change `visibility` to `'hidden'`.
 *   3. Reorder projects: update the numeric `order` field (lower numbers appear first).
 *   4. Remove a project: delete its entry from `PUBLIC_PROJECTS`.
 *
 * Private projects (such as SmartCashGateway) are intentionally excluded here.
 */

export type ProjectVisibility = 'published' | 'hidden';

export interface ManagedProjectEntry {
  /** Stable unique identifier (kebab-case). */
  id: string;
  /** Public display name (English). */
  name: string;
  /** Optional Arabic display name. Falls back to `name` when omitted. */
  nameAr?: string;
  /** Direct demo or live web URL. Use null only if no public URL exists. */
  demoUrl: string | null;
  /** Display sort order (ascending). */
  order: number;
  /** `'published'` shows the entry publicly; `'hidden'` temporarily unlists it. */
  visibility: ProjectVisibility;
}

export const PUBLIC_PROJECTS: ManagedProjectEntry[] = [
  {
    id: 'smart-services-bot',
    name: 'SmartServicesBot',
    nameAr: 'SmartServicesBot',
    demoUrl: 'https://smartservicesbot.pages.dev/',
    order: 1,
    visibility: 'published',
  },
  {
    id: 'larose-js',
    name: 'LaRose.js',
    nameAr: 'LaRose.js',
    demoUrl: 'https://github.com/emadcode/LaRose.js',
    order: 2,
    visibility: 'published',
  },
  {
    id: 'noor-al-quran',
    name: 'Noor Al-Quran',
    nameAr: 'نور القرآن',
    demoUrl: 'https://emadcode.github.io/noor-al-quran/',
    order: 3,
    visibility: 'published',
  },
  {
    id: 'deep-vision',
    name: 'DeepVision',
    nameAr: 'DeepVision',
    demoUrl: 'https://emadcode.github.io/DeepVision/',
    order: 4,
    visibility: 'published',
  },
];

/**
 * Returns only `published` projects sorted ascending by `order` (tie-break by `id`).
 */
export function getVisibleProjects(
  entries: readonly ManagedProjectEntry[] = PUBLIC_PROJECTS,
): ManagedProjectEntry[] {
  return entries
    .filter((entry) => entry.visibility === 'published')
    .slice()
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}
