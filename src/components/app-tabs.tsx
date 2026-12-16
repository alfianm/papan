import { NativeTabs } from 'expo-router/native-tabs';
import { useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';

export default function AppTabs() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  return (
    <NativeTabs
      backgroundColor={colors.background}
      indicatorColor={colors.backgroundElement}
      labelStyle={{ selected: { color: colors.text } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Widget</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="widgets" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="pengingat">
        <NativeTabs.Trigger.Label>Pengingat</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="alarm" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="hafalan">
        <NativeTabs.Trigger.Label>Hafalan</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="menu_book" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="catatan">
        <NativeTabs.Trigger.Label>Catatan</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="sticky_note_2" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="checklist">
        <NativeTabs.Trigger.Label>Checklist</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="checklist" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
