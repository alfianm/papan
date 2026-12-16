// Kode uji coba Tahap 0 — dibuang di Tahap 1.
import React from 'react';
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';

import { SpikeWidget } from './SpikeWidget';
import { applyAction, isSpikeAction, readState } from './store';

export async function widgetTaskHandler(props: WidgetTaskHandlerProps): Promise<void> {
  switch (props.widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED':
      props.renderWidget(<SpikeWidget state={await readState()} />);
      break;
    case 'WIDGET_CLICK': {
      const state = isSpikeAction(props.clickAction)
        ? await applyAction(props.clickAction, 'widget')
        : await readState();
      props.renderWidget(<SpikeWidget state={state} />);
      break;
    }
    default:
      break;
  }
}
