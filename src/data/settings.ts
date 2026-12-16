import { DEFAULT_SETTINGS, isTabId, type TabId, type WidgetSettings } from '@/core/types';

import { getDb } from './db';

export async function getSetting(key: string): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', key);
  return row?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', key, value);
}

const KEYS = {
  tabs: 'tabs',
  activeTab: 'active_tab',
  openTab: 'open_tab',
  snoozeMinutes: 'snooze_minutes',
  noteIndex: 'note_index',
} as const satisfies Record<keyof WidgetSettings, string>;

function parseTabs(raw: string | null): TabId[] | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return null;
    const tabs = value.filter(isTabId);
    return tabs.filter((t, i) => tabs.indexOf(t) === i);
  } catch {
    return null;
  }
}

function parseInt0(raw: string | null): number | null {
  if (raw === null) return null;
  const n = Number(raw);
  return Number.isInteger(n) ? n : null;
}

// Nilai yang hilang atau rusak diganti nilai bawaan.
export async function getWidgetSettings(): Promise<WidgetSettings> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM settings');
  const map = new Map(rows.map((r) => [r.key, r.value]));
  const activeTab = map.get(KEYS.activeTab);
  const openTab = map.get(KEYS.openTab);
  const snooze = parseInt0(map.get(KEYS.snoozeMinutes) ?? null);
  return {
    tabs: parseTabs(map.get(KEYS.tabs) ?? null) ?? DEFAULT_SETTINGS.tabs,
    activeTab: isTabId(activeTab) ? activeTab : DEFAULT_SETTINGS.activeTab,
    openTab: isTabId(openTab) ? openTab : DEFAULT_SETTINGS.openTab,
    snoozeMinutes: snooze !== null && snooze > 0 ? snooze : DEFAULT_SETTINGS.snoozeMinutes,
    noteIndex: parseInt0(map.get(KEYS.noteIndex) ?? null) ?? DEFAULT_SETTINGS.noteIndex,
  };
}

export async function saveWidgetSettings(patch: Partial<WidgetSettings>): Promise<WidgetSettings> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    for (const [field, value] of Object.entries(patch) as [keyof WidgetSettings, unknown][]) {
      if (value === undefined) continue;
      const stored = field === 'tabs' ? JSON.stringify(value) : String(value);
      await db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', KEYS[field], stored);
    }
  });
  return getWidgetSettings();
}
