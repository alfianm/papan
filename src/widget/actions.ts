import { stepIndex } from '@/core/actions';
import type { WidgetAction, WidgetSnapshot } from '@/core/types';
import { serial } from '@/data/db';
import { listPinnedNotes } from '@/data/notes';
import { getWidgetSettings, saveWidgetSettings } from '@/data/settings';

import { rebuildSnapshot } from './snapshot';

async function apply(action: WidgetAction): Promise<void> {
  switch (action.type) {
    case 'SWITCH_TAB':
      await saveWidgetSettings({ activeTab: action.tab });
      return;
    case 'NOTE_NEXT':
    case 'NOTE_PREV': {
      const [settings, notes] = await Promise.all([getWidgetSettings(), listPinnedNotes()]);
      await saveWidgetSettings({
        noteIndex: stepIndex(settings.noteIndex, notes.length, action.type === 'NOTE_NEXT' ? 1 : -1),
      });
      return;
    }
    default:
      // Aksi pengingat, hafalan, dan checklist ditangani mulai Tahap 2–4.
      return;
  }
}

export function applyWidgetAction(action: WidgetAction): Promise<WidgetSnapshot> {
  return serial(async () => {
    await apply(action);
    return rebuildSnapshot();
  });
}

export function rebuildSnapshotSerial(): Promise<WidgetSnapshot> {
  return serial(rebuildSnapshot);
}
