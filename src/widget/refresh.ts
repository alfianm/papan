import { requestWidgetUpdate } from 'react-native-android-widget';

import type { WidgetSnapshot } from '@/core/types';

import { rebuildSnapshotSerial } from './actions';
import { renderPapanWidget } from './PapanWidget';

export const WIDGET_NAME = 'Papan';

// Dipanggil setelah setiap perubahan data dari aplikasi. Kegagalan tidak boleh membuat layar crash.
export async function refreshWidget(): Promise<WidgetSnapshot | null> {
  try {
    const snapshot = await rebuildSnapshotSerial();
    await requestWidgetUpdate({
      widgetName: WIDGET_NAME,
      renderWidget: (info) => renderPapanWidget(snapshot, info.width, info.height),
    });
    return snapshot;
  } catch {
    return null;
  }
}
