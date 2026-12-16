import { Appearance } from 'react-native';

import { buildSnapshot, parseSnapshot } from '@/core/snapshot';
import type { WidgetSnapshot } from '@/core/types';
import { listPinnedNotes } from '@/data/notes';
import { getSetting, getWidgetSettings, setSetting } from '@/data/settings';

const SNAPSHOT_KEY = 'snapshot';

// Menyusun ringkasan dari data lalu menyimpannya sebagai cadangan kalau pembacaan berikutnya gagal.
export async function rebuildSnapshot(): Promise<WidgetSnapshot> {
  const [settings, pinnedNotes] = await Promise.all([getWidgetSettings(), listPinnedNotes()]);
  const snapshot = buildSnapshot({
    settings,
    pinnedNotes,
    theme: Appearance.getColorScheme() === 'dark' ? 'dark' : 'light',
    now: new Date(),
  });
  await setSetting(SNAPSHOT_KEY, JSON.stringify(snapshot));
  return snapshot;
}

export async function loadLastSnapshot(): Promise<WidgetSnapshot | null> {
  return parseSnapshot(await getSetting(SNAPSHOT_KEY));
}
