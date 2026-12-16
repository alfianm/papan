// Kode uji coba Tahap 0 — dibuang di Tahap 1.
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import React from 'react';
import { requestWidgetUpdate } from 'react-native-android-widget';

import { SpikeWidget } from './SpikeWidget';
import { appendLog, applyAction, type SpikeState } from './store';

export const BACKGROUND_NOTIFICATION_TASK = 'papan-notif-bg';
const CATEGORY = 'pengingat';

export async function refreshWidget(state: SpikeState): Promise<void> {
  await requestWidgetUpdate({
    widgetName: 'PapanSpike',
    renderWidget: () => <SpikeWidget state={state} />,
  });
}

export async function handleAction(actionIdentifier: string, via: string): Promise<void> {
  if (actionIdentifier !== 'selesai' && actionIdentifier !== 'tunda') return;
  const next = await applyAction(actionIdentifier === 'selesai' ? 'NOTIF_SELESAI' : 'NOTIF_TUNDA', 'notifikasi');
  await appendLog(`${via}: aksi ${actionIdentifier} -> taps ${next.taps}${next.error ? ` error ${next.error}` : ''}`);
  try {
    await refreshWidget(next);
    await appendLog(`${via}: widget diperbarui`);
  } catch (e) {
    await appendLog(`${via}: refreshWidget gagal ${String(e)}`);
  }
}

// Tombol aksi dengan opensAppToForeground:false tidak menutup notifikasinya sendiri.
export async function dismissFor(response: Notifications.NotificationResponse): Promise<void> {
  await Notifications.dismissNotificationAsync(response.notification.request.identifier).catch(() => undefined);
}

// Harus dipanggil di tingkat modul pada entry point (index.ts).
export function defineNotificationTask(): void {
  TaskManager.defineTask<Notifications.NotificationTaskPayload>(
    BACKGROUND_NOTIFICATION_TASK,
    async ({ data, error }) => {
      await appendLog(
        `task: dipanggil, kunci data [${data ? Object.keys(data).join(',') : 'null'}]${error ? ` error ${error.message}` : ''}`,
      );
      if (data && 'actionIdentifier' in data) {
        await handleAction(data.actionIdentifier, 'task');
        await dismissFor(data);
      }
    },
  );
  Notifications.registerTaskAsync(BACKGROUND_NOTIFICATION_TASK).catch((e) =>
    appendLog(`registerTaskAsync gagal ${String(e)}`),
  );
}

export async function setupNotificationCategory(): Promise<void> {
  await Notifications.setNotificationCategoryAsync(CATEGORY, [
    {
      identifier: 'selesai',
      buttonTitle: 'Selesai',
      options: { opensAppToForeground: false },
    },
    {
      identifier: 'tunda',
      buttonTitle: 'Tunda',
      options: { opensAppToForeground: false },
    },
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
    content: {
      title: 'Pengingat uji',
      body: 'Tekan Selesai atau Tunda',
      categoryIdentifier: CATEGORY,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
    },
  });
  return 'terjadwal';
}
