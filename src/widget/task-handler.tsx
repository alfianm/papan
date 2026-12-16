import type { WidgetTaskHandlerProps } from 'react-native-android-widget';

import { parseAction } from '@/core/actions';
import type { WidgetSnapshot } from '@/core/types';

import { applyWidgetAction, rebuildSnapshotSerial } from './actions';
import { renderPapanWidget } from './PapanWidget';
import { loadLastSnapshot } from './snapshot';

async function resolveSnapshot(props: WidgetTaskHandlerProps): Promise<WidgetSnapshot | null> {
  try {
    if (props.widgetAction === 'WIDGET_CLICK') {
      const action = parseAction(props.clickAction, props.clickActionData);
      // Aksi tak dikenal atau dari widget lama diabaikan; ringkasan tetap dibuat ulang.
      return action ? await applyWidgetAction(action) : await rebuildSnapshotSerial();
    }
    return await rebuildSnapshotSerial();
  } catch {
    // Ringkasan cadangan ada di database yang sama; kalau itu pun gagal, tampilkan "Buka Papan untuk memuat".
    return loadLastSnapshot().catch(() => null);
  }
}

export async function widgetTaskHandler(props: WidgetTaskHandlerProps): Promise<void> {
  if (props.widgetAction === 'WIDGET_DELETED') return;
  const snapshot = await resolveSnapshot(props);
  props.renderWidget(renderPapanWidget(snapshot, props.widgetInfo.width, props.widgetInfo.height));
}
