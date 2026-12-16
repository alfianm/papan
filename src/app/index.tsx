import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Switch, useColorScheme, useWindowDimensions, View } from 'react-native';
import { WidgetPreview } from 'react-native-android-widget';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { parseAction } from '@/core/actions';
import { ALL_TABS, type TabId, type WidgetSettings, type WidgetSnapshot } from '@/core/types';
import { serial } from '@/data/db';
import { getWidgetSettings, saveWidgetSettings } from '@/data/settings';
import { useTheme } from '@/hooks/use-theme';
import { applyWidgetAction } from '@/widget/actions';
import { PapanWidget } from '@/widget/PapanWidget';
import { refreshWidget } from '@/widget/refresh';

const TAB_NAMES: Record<TabId, string> = {
  pengingat: 'Pengingat',
  hafalan: 'Hafalan',
  catatan: 'Catatan',
  checklist: 'Checklist',
};

const SNOOZE_OPTIONS = [5, 10, 15, 30, 60];

// Tab yang tampil dulu (urutan tersimpan), lalu yang disembunyikan.
function fullOrder(tabs: TabId[]): TabId[] {
  return [...tabs, ...ALL_TABS.filter((t) => !tabs.includes(t))];
}

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, { backgroundColor: selected ? '#1F6FEB' : theme.backgroundElement }]}>
      <ThemedText style={{ color: selected ? '#FFFFFF' : theme.text, fontWeight: '600' }}>{label}</ThemedText>
    </Pressable>
  );
}

export default function WidgetScreen() {
  const theme = useTheme();
  const scheme = useColorScheme();
  const { width: windowWidth } = useWindowDimensions();
  const [settings, setSettings] = useState<WidgetSettings | null>(null);
  const [order, setOrder] = useState<TabId[]>(ALL_TABS);
  const [snapshot, setSnapshot] = useState<WidgetSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);

  const previewWidth = Math.min(windowWidth - 32, 380);
  const previewHeight = Math.round(previewWidth / 2);

  const load = useCallback(async () => {
    try {
      const s = await getWidgetSettings();
      setSettings(s);
      setOrder(fullOrder(s.tabs));
      setSnapshot(await refreshWidget());
      setError(null);
    } catch (e) {
      setError(String(e));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function save(patch: Partial<WidgetSettings>) {
    try {
      // Dibaca ulang di dalam antrean supaya tap beruntun tidak menimpa perubahan sebelumnya.
      const next = await serial(async () => {
        const merged = { ...(await getWidgetSettings()), ...patch };
        // Tab pembuka harus salah satu tab yang tampil; widget dibuka ulang di tab itu.
        const openTab = merged.tabs.includes(merged.openTab) ? merged.openTab : merged.tabs[0];
        return saveWidgetSettings({ ...patch, openTab, activeTab: openTab });
      });
      setSettings(next);
      setSnapshot(await refreshWidget());
      setError(null);
    } catch (e) {
      setError(String(e));
    }
  }

  function toggleTab(tab: TabId, visible: boolean) {
    if (!settings) return;
    const visibleSet = new Set(settings.tabs);
    if (visible) visibleSet.add(tab);
    else visibleSet.delete(tab);
    save({ tabs: order.filter((t) => visibleSet.has(t)) });
  }

  function move(tab: TabId, dir: -1 | 1) {
    if (!settings) return;
    const i = order.indexOf(tab);
    const j = i + dir;
    if (j < 0 || j >= order.length) return;
    const next = [...order];
    [next[i], next[j]] = [next[j], next[i]];
    setOrder(next);
    save({ tabs: next.filter((t) => settings.tabs.includes(t)) });
  }

  async function onPreviewClick({
    clickAction,
    clickActionData,
  }: {
    clickAction: string;
    clickActionData?: Record<string, unknown>;
  }) {
    const action = parseAction(clickAction, clickActionData);
    if (!action) return;
    await applyWidgetAction(action);
    setSettings(await getWidgetSettings());
    setSnapshot(await refreshWidget());
  }

  return (
    <Screen title="Widget">
      {error ? <ThemedText>Gagal memuat pengaturan: {error}</ThemedText> : null}
      <View style={styles.preview}>
        <WidgetPreview
          width={previewWidth}
          height={previewHeight}
          onClick={onPreviewClick}
          renderWidget={() => (
            <PapanWidget
              snapshot={snapshot}
              theme={scheme === 'dark' ? 'dark' : 'light'}
              width={previewWidth}
              height={previewHeight}
            />
          )}
        />
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        Pratinjau bisa ditekan seperti widget aslinya. Tambahkan widget lewat tekan lama di layar utama → Widget →
        Papan.
      </ThemedText>

      {settings ? (
        <>
          <ThemedText type="smallBold">Tab yang tampil dan urutannya</ThemedText>
          {order.map((tab, i) => {
            const visible = settings.tabs.includes(tab);
            const lastVisible = visible && settings.tabs.length === 1;
            return (
              <View key={tab} style={[styles.tabRow, { backgroundColor: theme.backgroundElement }]}>
                <ThemedText style={styles.tabName}>{TAB_NAMES[tab]}</ThemedText>
                <Button label="▲" variant="secondary" compact disabled={i === 0} onPress={() => move(tab, -1)} />
                <Button
                  label="▼"
                  variant="secondary"
                  compact
                  disabled={i === order.length - 1}
                  onPress={() => move(tab, 1)}
                />
                <Switch
                  accessibilityLabel={`Tampilkan tab ${TAB_NAMES[tab]}`}
                  value={visible}
                  disabled={lastVisible}
                  onValueChange={(v) => toggleTab(tab, v)}
                />
              </View>
            );
          })}

          <ThemedText type="smallBold">Tab pembuka</ThemedText>
          <View style={styles.chips}>
            {settings.tabs.map((tab) => (
              <Chip
                key={tab}
                label={TAB_NAMES[tab]}
                selected={settings.openTab === tab}
                onPress={() => save({ openTab: tab })}
              />
            ))}
          </View>

          <ThemedText type="smallBold">Lama tunda pengingat</ThemedText>
          <View style={styles.chips}>
            {SNOOZE_OPTIONS.map((m) => (
              <Chip
                key={m}
                label={`${m} menit`}
                selected={settings.snoozeMinutes === m}
                onPress={() => save({ snoozeMinutes: m })}
              />
            ))}
          </View>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  preview: { alignItems: 'center' },
  tabRow: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 12 },
  tabName: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20 },
});
