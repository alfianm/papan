'use no memo'; // React Compiler membuat widget gagal dirender (Invalid Hook Call).
import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';

import type { TabId, WidgetSnapshot } from '@/core/types';

import { WIDGET_COLORS, type WidgetTheme } from './colors';

type Palette = (typeof WIDGET_COLORS)[WidgetTheme];

const TAB_LABEL: Record<TabId, string> = {
  pengingat: 'Ingat',
  hafalan: 'Hafal',
  catatan: 'Catat',
  checklist: 'Cek',
};

const TAB_ROW_HEIGHT = 44;
const FOOTER_HEIGHT = 40;
const PADDING = 12;

function Tab({ tab, active, c }: { tab: TabId; active: boolean; c: Palette }) {
  return (
    <FlexWidget
      clickAction="SWITCH_TAB"
      clickActionData={{ tab }}
      style={{
        flex: 1,
        height: TAB_ROW_HEIGHT,
        alignItems: 'center',
        justifyContent: 'center',
        borderBottomWidth: active ? 4 : 1,
        borderBottomColor: active ? c.accent : c.divider,
      }}>
      <TextWidget
        text={TAB_LABEL[tab]}
        style={{ fontSize: 15, fontWeight: active ? 'bold' : 'normal', color: active ? c.accent : c.muted }}
      />
    </FlexWidget>
  );
}

function Message({ text, uri, c }: { text: string; uri: string; c: Palette }) {
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri }}
      style={{ flex: 1, width: 'match_parent', justifyContent: 'center', alignItems: 'center', padding: 8 }}>
      <TextWidget text={text} maxLines={3} style={{ fontSize: 16, color: c.muted, textAlign: 'center' }} />
    </FlexWidget>
  );
}

function Arrow({ label, action, c }: { label: string; action: string; c: Palette }) {
  return (
    <FlexWidget
      clickAction={action}
      style={{
        width: 56,
        height: FOOTER_HEIGHT - 6,
        borderRadius: 10,
        backgroundColor: c.surface,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <TextWidget text={label} style={{ fontSize: 18, color: c.text }} />
    </FlexWidget>
  );
}

function CatatanTab({ snapshot, height, c }: { snapshot: WidgetSnapshot; height: number; c: Palette }) {
  const note = snapshot.catatan;
  if (!note) return <Message text="Belum ada catatan tersemat. Tap untuk menulis" uri="papan://catatan" c={c} />;
  const textHeight = height - TAB_ROW_HEIGHT - FOOTER_HEIGHT - PADDING * 2 - 8;
  const maxLines = Math.max(1, Math.floor(textHeight / 27));
  return (
    <FlexWidget style={{ flex: 1, width: 'match_parent', flexDirection: 'column' }}>
      <FlexWidget
        clickAction="OPEN_URI"
        clickActionData={{ uri: `papan://catatan/${note.id}` }}
        style={{ flex: 1, width: 'match_parent', justifyContent: 'center', paddingTop: 8 }}>
        <TextWidget text={note.text} maxLines={maxLines} truncate="END" style={{ fontSize: 20, color: c.text }} />
      </FlexWidget>
      <FlexWidget
        style={{
          height: FOOTER_HEIGHT,
          width: 'match_parent',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
        <Arrow label="◀" action="NOTE_PREV" c={c} />
        <TextWidget text={`${note.index + 1}/${note.total}`} style={{ fontSize: 14, color: c.muted }} />
        <Arrow label="▶" action="NOTE_NEXT" c={c} />
      </FlexWidget>
    </FlexWidget>
  );
}

function TabContent({ snapshot, height, c }: { snapshot: WidgetSnapshot; height: number; c: Palette }) {
  switch (snapshot.activeTab) {
    case 'catatan':
      return <CatatanTab snapshot={snapshot} height={height} c={c} />;
    case 'pengingat':
      return <Message text="Pengingat hadir di versi berikutnya" uri="papan://" c={c} />;
    case 'hafalan':
      return <Message text="Hafalan hadir di versi berikutnya" uri="papan://" c={c} />;
    case 'checklist':
      return <Message text="Checklist hadir di versi berikutnya" uri="papan://" c={c} />;
  }
}

export type PapanWidgetProps = {
  snapshot: WidgetSnapshot | null;
  theme: WidgetTheme;
  width: number;
  height: number;
};

export function PapanWidget({ snapshot, theme, height }: PapanWidgetProps) {
  const c = WIDGET_COLORS[theme];
  return (
    <FlexWidget
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: c.background,
        borderRadius: 20,
        padding: PADDING,
        flexDirection: 'column',
      }}>
      {/* Library widget tidak mengenal Fragment, jadi tiap anak ditulis bersyarat sendiri. */}
      {snapshot ? (
        <FlexWidget style={{ flexDirection: 'row', width: 'match_parent' }}>
          {snapshot.tabs.map((tab) => (
            <Tab key={tab} tab={tab} active={tab === snapshot.activeTab} c={c} />
          ))}
        </FlexWidget>
      ) : null}
      {snapshot ? <TabContent snapshot={snapshot} height={height} c={c} /> : null}
      {snapshot ? null : (
        <FlexWidget
          clickAction="OPEN_APP"
          style={{ flex: 1, width: 'match_parent', justifyContent: 'center', alignItems: 'center' }}>
          <TextWidget text="Buka Papan untuk memuat" style={{ fontSize: 16, color: c.muted }} />
        </FlexWidget>
      )}
    </FlexWidget>
  );
}

// Android memilih versi terang/gelap sendiri mengikuti tema sistem.
export function renderPapanWidget(snapshot: WidgetSnapshot | null, width: number, height: number) {
  return {
    light: <PapanWidget snapshot={snapshot} theme="light" width={width} height={height} />,
    dark: <PapanWidget snapshot={snapshot} theme="dark" width={width} height={height} />,
  };
}
