// Kontrak ringkasan dan aksi widget (spek bagian 3.2).
export type TabId = 'pengingat' | 'hafalan' | 'catatan' | 'checklist';

export const ALL_TABS: TabId[] = ['pengingat', 'hafalan', 'catatan', 'checklist'];

export function isTabId(value: unknown): value is TabId {
  return typeof value === 'string' && (ALL_TABS as string[]).includes(value);
}

export type WidgetSnapshot = {
  version: 1;
  generatedAt: string;
  activeTab: TabId;
  tabs: TabId[];
  theme: 'light' | 'dark';
  pengingat: {
    items: { id: string; title: string; time: string; overdue: boolean }[];
    snoozeMinutes: number;
  };
  hafalan: null | {
    source: 'quran' | 'deck';
    title: string;
    position: string;
    cardId: string;
    front: string;
    back: string;
    rtl: boolean;
    revealed: boolean;
  };
  catatan: null | { id: string; text: string; index: number; total: number };
  checklist: { items: { id: string; label: string; done: boolean }[] };
};

// OPEN_APP tetap bagian kontrak, tetapi library menanganinya secara native sehingga tidak pernah sampai ke JS.
export type WidgetAction =
  | { type: 'SWITCH_TAB'; tab: TabId }
  | { type: 'REMINDER_DONE'; id: string }
  | { type: 'REMINDER_SNOOZE'; id: string }
  | { type: 'CARD_REVEAL' }
  | { type: 'CARD_GRADE'; cardId: string; result: 'hafal' | 'ulang' }
  | { type: 'NOTE_NEXT' }
  | { type: 'NOTE_PREV' }
  | { type: 'CHECKLIST_TOGGLE'; id: string }
  | { type: 'OPEN_APP'; path: string };

export type Note = {
  id: string;
  text: string;
  pinned: boolean;
  sort: number;
  createdAt: string;
  updatedAt: string;
};

export type WidgetSettings = {
  tabs: TabId[];
  activeTab: TabId;
  openTab: TabId;
  snoozeMinutes: number;
  noteIndex: number;
};

export const DEFAULT_SETTINGS: WidgetSettings = {
  tabs: ALL_TABS,
  activeTab: 'catatan',
  openTab: 'catatan',
  snoozeMinutes: 15,
  noteIndex: 0,
};
