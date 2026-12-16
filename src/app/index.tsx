// Layar uji coba Tahap 0 — diganti di Tahap 1.
import * as Notifications from 'expo-notifications';
import { useFocusEffect } from 'expo-router';
import * as TaskManager from 'expo-task-manager';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import {
  BACKGROUND_NOTIFICATION_TASK,
  dismissFor,
  handleAction,
  notificationPermission,
  refreshWidget,
  scheduleTestNotification,
  setupNotificationCategory,
} from '@/spike/notifications';
import { appendLog, applyAction, readLog, readState, type SpikeState } from '@/spike/store';

export default function SpikeScreen() {
  const [state, setState] = useState<SpikeState | null>(null);
  const [permission, setPermission] = useState('-');
  const [message, setMessage] = useState('');
  const [log, setLog] = useState<string[]>([]);
  const [tasks, setTasks] = useState('-');

  const reload = useCallback(async () => {
    setState(await readState());
    setPermission(await notificationPermission());
    setLog(await readLog());
    const registered = await TaskManager.getRegisteredTasksAsync();
    setTasks(
      `${TaskManager.isTaskDefined(BACKGROUND_NOTIFICATION_TASK) ? 'terdefinisi' : 'TIDAK terdefinisi'}; terdaftar: ${
        registered.map((t) => t.taskName).join(', ') || 'kosong'
      }`,
    );
  }, []);

  useEffect(() => {
    setupNotificationCategory().catch((e) => setMessage(`Kategori gagal: ${String(e)}`));
    // Saat aplikasi di depan, native tidak menjalankan task; respons datang ke listener ini.
    const sub = Notifications.addNotificationResponseReceivedListener(async (response) => {
      await appendLog(`listener: ${response.actionIdentifier}`);
      await handleAction(response.actionIdentifier, 'listener');
      await dismissFor(response);
      await reload();
    });
    return () => sub.remove();
  }, [reload]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  async function onSchedule() {
    const result = await scheduleTestNotification(30);
    setMessage(result === 'terjadwal' ? 'Notifikasi muncul dalam 30 detik' : 'Izin notifikasi ditolak');
    await reload();
  }

  async function onToggle() {
    const next = await applyAction('TOGGLE', 'aplikasi');
    await refreshWidget(next);
    setState(next);
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.content}>
          <ThemedText type="title">Papan — uji coba</ThemedText>
          <ThemedText>{state ? JSON.stringify(state, null, 2) : 'Memuat…'}</ThemedText>
          <ThemedText>Izin notifikasi: {permission}</ThemedText>
          <Pressable style={styles.button} onPress={onSchedule}>
            <ThemedText style={styles.buttonText}>Jadwalkan notifikasi uji (30 detik)</ThemedText>
          </Pressable>
          <Pressable style={styles.button} onPress={onToggle}>
            <ThemedText style={styles.buttonText}>Centang dari aplikasi</ThemedText>
          </Pressable>
          <Pressable style={styles.button} onPress={reload}>
            <ThemedText style={styles.buttonText}>Muat ulang state</ThemedText>
          </Pressable>
          {message ? <ThemedText>{message}</ThemedText> : null}
          <ThemedText>Task: {tasks}</ThemedText>
          <ThemedText>
            Log:{'\n'}
            {log.join('\n') || '(kosong)'}
          </ThemedText>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  content: { padding: 24, gap: 12 },
  button: { backgroundColor: '#1F6FEB', padding: 14, borderRadius: 10 },
  buttonText: { color: '#FFFFFF', fontWeight: '600' },
});
