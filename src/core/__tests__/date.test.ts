import { localDate, localIso } from '../date';

describe('localDate', () => {
  it('memakai tanggal lokal, bukan UTC', () => {
    expect(localDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});

describe('localIso', () => {
  it('menulis waktu lokal tanpa zona dengan nol di depan', () => {
    expect(localIso(new Date(2026, 11, 16, 7, 3, 9))).toBe('2026-12-16T07:03:09');
  });
});
