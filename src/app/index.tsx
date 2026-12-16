// Sementara; layar pengaturan widget dibuat di Task 4.
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

export default function WidgetScreen() {
  return (
    <ThemedView style={{ flex: 1, padding: 24, justifyContent: 'center' }}>
      <ThemedText>Papan</ThemedText>
    </ThemedView>
  );
}
