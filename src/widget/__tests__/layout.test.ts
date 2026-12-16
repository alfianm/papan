import { noteMaxLines } from '../layout';

describe('noteMaxLines', () => {
  it('ukuran 4x2 umum (sekitar 150dp) memuat minimal tiga baris', () => {
    expect(noteMaxLines(150)).toBeGreaterThanOrEqual(3);
  });

  it('tinggi minimum widget tetap menampilkan satu baris', () => {
    expect(noteMaxLines(110)).toBeGreaterThanOrEqual(1);
    expect(noteMaxLines(40)).toBe(1);
  });

  it('widget lebih tinggi memuat lebih banyak baris', () => {
    expect(noteMaxLines(300)).toBeGreaterThan(noteMaxLines(150));
  });
});
