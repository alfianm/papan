import { parseTabs } from '../settings';

describe('parseTabs', () => {
  it('membaca daftar tab tersimpan dan membuang duplikat', () => {
    expect(parseTabs('["catatan","catatan","hafalan"]')).toEqual(['catatan', 'hafalan']);
  });

  it('daftar kosong atau tanpa tab yang dikenal dianggap tidak ada', () => {
    expect(parseTabs('[]')).toBeNull();
    expect(parseTabs('["x","y"]')).toBeNull();
  });

  it('nilai kosong atau rusak dianggap tidak ada', () => {
    expect(parseTabs(null)).toBeNull();
    expect(parseTabs('rusak')).toBeNull();
    expect(parseTabs('{"tab":"catatan"}')).toBeNull();
  });
});
