'use no memo'; // React Compiler membuat widget gagal dirender (Invalid Hook Call).
// Kode uji coba Tahap 0 — dibuang di Tahap 1.
import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';

import type { SpikeState } from './store';

const BG = '#FFFFFF';
const FG = '#111111';
const MUTED = '#666666';
const ACCENT = '#1F6FEB';

function Tab({ label, active, action }: { label: string; active: boolean; action: string }) {
  return (
    <FlexWidget
      clickAction={action}
      style={{
        flex: 1,
        alignItems: 'center',
        paddingVertical: 8,
        borderBottomWidth: active ? 4 : 1,
        borderBottomColor: active ? ACCENT : '#DDDDDD',
      }}>
      <TextWidget text={label} style={{ fontSize: 18, fontWeight: active ? 'bold' : 'normal', color: active ? ACCENT : MUTED }} />
    </FlexWidget>
  );
}

export function SpikeWidget({ state }: { state: SpikeState }) {
  const diag = `taps: ${state.taps} · ${state.lastSource} ${state.lastAt || '-'} · ${state.lastMs} ms`;
  return (
    <FlexWidget
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: BG,
        borderRadius: 16,
        padding: 12,
        flexDirection: 'column',
      }}>
      <FlexWidget style={{ flexDirection: 'row', width: 'match_parent' }}>
        <Tab label="A" active={state.tab === 'a'} action="SWITCH_TAB_A" />
        <Tab label="B" active={state.tab === 'b'} action="SWITCH_TAB_B" />
      </FlexWidget>

      <FlexWidget style={{ flex: 1, justifyContent: 'center', width: 'match_parent' }}>
        {state.tab === 'a' ? (
          <FlexWidget clickAction="TOGGLE" style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 8 }}>
            <TextWidget text={state.checked ? '☑' : '☐'} style={{ fontSize: 26, color: FG }} />
            <TextWidget text="  Item uji" style={{ fontSize: 20, color: FG }} />
          </FlexWidget>
        ) : (
          <TextWidget text="Tab B" style={{ fontSize: 20, color: FG }} />
        )}
      </FlexWidget>

      <TextWidget text={diag} style={{ fontSize: 12, color: MUTED }} />
      {state.error ? (
        <TextWidget text={`error: ${state.error}`} maxLines={2} style={{ fontSize: 12, color: '#CC0000' }} />
      ) : null}
    </FlexWidget>
  );
}
