import { isTabId, type TabId } from './types';

// Daftar tab tersimpan; kosong, rusak, atau tanpa tab yang dikenal → null (pakai bawaan).
export function parseTabs(raw: string | null): TabId[] | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return null;
    const tabs = value.filter(isTabId);
    const unique = tabs.filter((t, i) => tabs.indexOf(t) === i);
    return unique.length > 0 ? unique : null;
  } catch {
    return null;
  }
}
