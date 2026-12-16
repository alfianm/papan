import { localIso } from './date';
import { ALL_TABS, type Note, type WidgetSettings, type WidgetSnapshot } from './types';

export const SNAPSHOT_VERSION = 1;

export type SnapshotInput = {
  settings: WidgetSettings;
  // Sudah terurut oleh lapisan data; urutannya dipertahankan.
  pinnedNotes: Note[];
  theme: 'light' | 'dark';
  now: Date;
};

function clamp(n: number, min: number, max: number): number {
  return Math.min(Math.max(n, min), max);
}

export function buildSnapshot({ settings, pinnedNotes, theme, now }: SnapshotInput): WidgetSnapshot {
  const tabs = settings.tabs.length > 0 ? settings.tabs : ALL_TABS;
  const activeTab = tabs.includes(settings.activeTab) ? settings.activeTab : tabs[0];

  let catatan: WidgetSnapshot['catatan'] = null;
  if (pinnedNotes.length > 0) {
    const index = clamp(settings.noteIndex, 0, pinnedNotes.length - 1);
    const n = pinnedNotes[index];
    catatan = { id: n.id, text: n.text, index, total: pinnedNotes.length };
  }

  return {
    version: SNAPSHOT_VERSION,
    generatedAt: localIso(now),
    activeTab,
    tabs,
    theme,
    pengingat: { items: [], snoozeMinutes: settings.snoozeMinutes },
    hafalan: null,
    catatan,
    checklist: { items: [] },
  };
}

// Ringkasan rusak atau dari versi lain diperlakukan sebagai tidak ada (spek bagian 7).
export function parseSnapshot(raw: string | null): WidgetSnapshot | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return null;
    if ((value as { version?: unknown }).version !== SNAPSHOT_VERSION) return null;
    return value as WidgetSnapshot;
  } catch {
    return null;
  }
}
