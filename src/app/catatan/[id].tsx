import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Switch, TextInput, View } from 'react-native';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { createNote, deleteNote, getNote, updateNote } from '@/data/notes';
import { useTheme } from '@/hooks/use-theme';
import { refreshWidget } from '@/widget/refresh';

const NEW_ID = 'baru';

function leave() {
  // Layar ini juga bisa dibuka langsung dari widget, tanpa riwayat untuk kembali.
  if (router.canGoBack()) router.back();
  else router.replace('/catatan');
}

export default function CatatanEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === NEW_ID;
  const theme = useTheme();
  const [text, setText] = useState('');
  const [pinned, setPinned] = useState(true);
  const [loaded, setLoaded] = useState(isNew);
  const [missing, setMissing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isNew) return;
    getNote(id)
      .then((note) => {
        if (note) {
          setText(note.text);
          setPinned(note.pinned);
        } else {
          setMissing(true);
        }
      })
      .catch(() => setMissing(true))
      .finally(() => setLoaded(true));
  }, [id, isNew]);

  async function save() {
    const value = text.trim();
    if (!value) {
      Alert.alert('Catatan masih kosong', 'Tulis isinya dulu sebelum menyimpan.');
      return;
    }
    setSaving(true);
    try {
      if (isNew) await createNote(value, pinned);
      else await updateNote(id, { text: value, pinned });
      await refreshWidget();
      leave();
    } catch (e) {
      Alert.alert('Gagal menyimpan', String(e));
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete() {
    Alert.alert('Hapus catatan ini?', 'Catatan yang dihapus tidak bisa dikembalikan.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          await deleteNote(id);
          await refreshWidget();
          leave();
        },
      },
    ]);
  }

  if (missing) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Catatan' }} />
        <ThemedText>Catatan ini sudah dihapus.</ThemedText>
        <Button label="Kembali ke daftar" variant="secondary" onPress={() => router.replace('/catatan')} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: isNew ? 'Catatan baru' : 'Ubah catatan' }} />
      <TextInput
        value={text}
        onChangeText={setText}
        editable={loaded}
        multiline
        autoFocus={isNew}
        placeholder="Tulis catatan…"
        placeholderTextColor={theme.textSecondary}
        textAlignVertical="top"
        style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
      />
      <View style={styles.row}>
        <ThemedText style={styles.rowLabel}>Sematkan ke widget</ThemedText>
        <Switch value={pinned} onValueChange={setPinned} />
      </View>
      <Button label={saving ? 'Menyimpan…' : 'Simpan'} onPress={save} disabled={!loaded || saving} />
      {isNew ? null : <Button label="Hapus" variant="danger" onPress={confirmDelete} disabled={saving} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: { minHeight: 180, borderRadius: 12, padding: 14, fontSize: 18, lineHeight: 26 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowLabel: { flex: 1 },
});
