import { isTabId, type WidgetAction } from './types';

type Data = Record<string, unknown> | undefined;

function str(data: Data, key: string): string | null {
  const v = data?.[key];
  return typeof v === 'string' && v.length > 0 ? v : null;
}

// Mengubah clickAction + clickActionData dari library menjadi WidgetAction; data tidak sah → null.
export function parseAction(clickAction: string | undefined, data: Data): WidgetAction | null {
  switch (clickAction) {
    case 'SWITCH_TAB': {
      const tab = data?.tab;
      return isTabId(tab) ? { type: 'SWITCH_TAB', tab } : null;
    }
    case 'NOTE_NEXT':
    case 'NOTE_PREV':
    case 'CARD_REVEAL':
      return { type: clickAction };
    case 'CHECKLIST_TOGGLE':
    case 'REMINDER_DONE':
    case 'REMINDER_SNOOZE': {
      const id = str(data, 'id');
      return id ? { type: clickAction, id } : null;
    }
    case 'CARD_GRADE': {
      const cardId = str(data, 'cardId');
      const result = data?.result;
      return cardId && (result === 'hafal' || result === 'ulang') ? { type: 'CARD_GRADE', cardId, result } : null;
    }
    default:
      return null;
  }
}

export function stepIndex(index: number, total: number, dir: 1 | -1): number {
  if (total <= 0) return 0;
  const current = Math.min(Math.max(index, 0), total - 1);
  return (current + dir + total) % total;
}
