import { describe, expect, it } from 'vitest';
import {
  PUBLIC_PROJECTS,
  getVisibleProjects,
  type ManagedProjectEntry,
} from './projects.js';

describe('code-managed PUBLIC_PROJECTS list', () => {
  it('returns the default published projects in ascending order', () => {
    const visible = getVisibleProjects(PUBLIC_PROJECTS);
    expect(visible.map((p) => p.id)).toEqual([
      'smart-services-bot',
      'larose-js',
      'noor-al-quran',
      'deep-vision',
    ]);
    expect(visible.every((p) => p.visibility === 'published')).toBe(true);
  });

  it('supports adding a new published project', () => {
    const updated: ManagedProjectEntry[] = [
      ...PUBLIC_PROJECTS,
      {
        id: 'pc-bench-notes',
        name: 'PC Bench Notes',
        demoUrl: 'https://emadcoder.com/bench-notes',
        order: 5,
        visibility: 'published',
      },
    ];
    const visible = getVisibleProjects(updated);
    expect(visible).toHaveLength(5);
    expect(visible[4].id).toBe('pc-bench-notes');
  });

  it('supports temporarily hiding a project without removing the entry', () => {
    const updated = PUBLIC_PROJECTS.map((p) =>
      p.id === 'larose-js' ? { ...p, visibility: 'hidden' as const } : p,
    );
    const visible = getVisibleProjects(updated);
    expect(visible.map((p) => p.id)).toEqual([
      'smart-services-bot',
      'noor-al-quran',
      'deep-vision',
    ]);
  });

  it('supports removing a project entry from the list', () => {
    const updated = PUBLIC_PROJECTS.filter((p) => p.id !== 'deep-vision');
    const visible = getVisibleProjects(updated);
    expect(visible.map((p) => p.id)).toEqual([
      'smart-services-bot',
      'larose-js',
      'noor-al-quran',
    ]);
  });

  it('supports reordering projects via the numeric order field', () => {
    const updated = PUBLIC_PROJECTS.map((p) =>
      p.id === 'deep-vision' ? { ...p, order: 0 } : p,
    );
    const visible = getVisibleProjects(updated);
    expect(visible[0].id).toBe('deep-vision');
    expect(visible[1].id).toBe('smart-services-bot');
  });
});
