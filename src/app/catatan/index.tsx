import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import type { Note } from '@/core/types';
import { listNotes } from '@/data/notes';
import { useTheme } from '@/hooks/use-theme';

export default function CatatanList() {
  const theme = useTheme();
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      listNotes()
        .then((n) => {
          setNotes(n);
          setError(null);
        })
        .catch((e: unknown) => setError(String(e)));
    }, []),
  );

  return (
    <Screen title="Catatan">
      <Button label="Tulis catatan" onPress={() => router.push('/catatan/baru')} />
      {error ? <ThemedText>Gagal memuat catatan: {error}</ThemedText> : null}
      {notes && notes.length === 0 ? (
        <ThemedText themeColor="textSecondary">
          Belum ada catatan. Catatan yang disematkan akan tampil di widget.
        </ThemedText>
      ) : null}
      {notes?.map((note) => (
        <Pressable
          key={note.id}
          accessibilityRole="button"
          onPress={() => router.push(`/catatan/${note.id}`)}
          style={({ pressed }) => [
            styles.item,
            { backgroundColor: theme.backgroundElement, opacity: pressed ? 0.7 : 1 },
          ]}>
          <ThemedText numberOfLines={3}>{note.text}</ThemedText>
          {note.pinned ? (
            <ThemedText type="small" themeColor="textSecondary">
              📌 Tersemat di widget
            </ThemedText>
          ) : null}
        </Pressable>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: { padding: 16, borderRadius: 12, gap: 6 },
});
