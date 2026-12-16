// Ukuran dalam dp. Tombol ◀ ▶ ada di sisi kiri/kanan teks supaya tinggi widget habis untuk teks catatan.
export const TAB_ROW_HEIGHT = 36;
export const PADDING = 10;
export const ARROW_COLUMN_WIDTH = 40;
const NOTE_LINE_HEIGHT = 26;

export function noteMaxLines(height: number): number {
  const textHeight = height - TAB_ROW_HEIGHT - PADDING * 2 - 6;
  return Math.max(1, Math.floor(textHeight / NOTE_LINE_HEIGHT));
}
