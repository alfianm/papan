import type { Note } from './types';

// Widget menyimpan posisi (indeks), jadi urutan tidak boleh berubah saat catatan diubah.
export function orderPinnedNotes(notes: Note[]): Note[] {
  return [...notes].sort((a, b) => a.sort - b.sort || a.createdAt.localeCompare(b.createdAt));
}
