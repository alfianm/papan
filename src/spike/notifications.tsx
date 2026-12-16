// Kode uji coba Tahap 0 — dibuang di Tahap 1.
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import React from 'react';
import { requestWidgetUpdate } from 'react-native-android-widget';

import { SpikeWidget } from './SpikeWidget';
import { applyAction, type SpikeState } from './store';

export const BACKGROUND_NOTIFICATION_TASK = 'papan-notif-bg';
const CATEGORY = 'pengingat';

export async function refreshWidget(state: SpikeState): Promise<void> {
  await requestWidgetUpdate({ widgetName: 'PapanSpike', renderWidget: () => <SpikeWidget state={state} /> });
}

async function handleAction(actionIdentifier: string): Promise<void> {
  if (actionIdentifier !== 'selesai' && actionIdentifier !== 'tunda') return;
  const next = await applyAction(actionIdentifier === 'selesai' ? 'NOTIF_SELESAI' : 'NOTIF_TUNDA', 'notifikasi');
  await refreshWidget(next);
}

// Harus dipanggil di tingkat modul pada entry point (index.ts).
export function defineNotificationTask(): void {
  TaskManager.defineTask<Notifications.NotificationTaskPayload>(BACKGROUND_NOTIFICATION_TASK, async ({ data }) => {
    if (data && 'actionIdentifier' in data) {
      await handleAction(data.actionIdentifier);
    }
  });
  Notifications.registerTaskAsync(BACKGROUND_NOTIFICATION_TASK).catch(() => undefined);
}

export async function setupNotificationCategory(): Promise<void> {
  await Notifications.setNotificationCategoryAsync(CATEGORY, [
    { identifier: 'selesai', buttonTitle: 'Selesai', options: { opensAppToForeground: false } },
    { identifier: 'tunda', buttonTitle: 'Tunda', options: { opensAppToForeground: false } },
  ]);
}

export async function notificationPermission(): Promise<string> {
  const { status } = await Notifications.getPermissionsAsync();
  return status;
}

export async function scheduleTestNotification(seconds: number): Promise<'terjadwal' | 'izin-ditolak'> {
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') {
    ({ status } = await Notifications.requestPermissionsAsync());
  }
  if (status !== 'granted') return 'izin-ditolak';
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Pengingat uji', body: 'Tekan Selesai atau Tunda', categoryIdentifier: CATEGORY },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds },
  });
  return 'terjadwal';
}
