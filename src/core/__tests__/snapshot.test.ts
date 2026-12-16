import { buildSnapshot, parseSnapshot } from '../snapshot';
import { ALL_TABS, DEFAULT_SETTINGS, type Note, type WidgetSettings } from '../types';

const now = new Date(2026, 11, 16, 8, 0, 0);

function note(id: string, text = `isi ${id}`): Note {
  return { id, text, pinned: true, sort: 0, createdAt: '2026-12-01T00:00:00', updatedAt: '2026-12-01T00:00:00' };
}

function build(settings: Partial<WidgetSettings> = {}, pinnedNotes: Note[] = []) {
  return buildSnapshot({ settings: { ...DEFAULT_SETTINGS, ...settings }, pinnedNotes, theme: 'light', now });
}

describe('buildSnapshot', () => {
  it('tanpa data menghasilkan semua tab kosong', () => {
    const snap = build();
    expect(snap.version).toBe(1);
    expect(snap.generatedAt).toBe('2026-12-16T08:00:00');
    expect(snap.catatan).toBeNull();
    expect(snap.hafalan).toBeNull();
    expect(snap.pengingat).toEqual({ items: [], snoozeMinutes: 15 });
    expect(snap.checklist).toEqual({ items: [] });
    expect(snap.tabs).toEqual(ALL_TABS);
  });

  it('menampilkan catatan sesuai indeks dan urutan masukan', () => {
    const snap = build({ noteIndex: 1 }, [note('c'), note('a'), note('b')]);
    expect(snap.catatan).toEqual({ id: 'a', text: 'isi a', index: 1, total: 3 });
  });

  it('menjepit indeks catatan yang melewati jumlah catatan', () => {
    const snap = build({ noteIndex: 5 }, [note('a'), note('b')]);
    expect(snap.catatan).toMatchObject({ id: 'b', index: 1, total: 2 });
  });

  it('menjepit indeks negatif ke nol', () => {
    const snap = build({ noteIndex: -3 }, [note('a'), note('b')]);
    expect(snap.catatan).toMatchObject({ id: 'a', index: 0 });
  });

  it('tab aktif yang disembunyikan jatuh ke tab pertama yang tampil', () => {
    const snap = build({ tabs: ['checklist', 'catatan'], activeTab: 'hafalan' });
    expect(snap.tabs).toEqual(['checklist', 'catatan']);
    expect(snap.activeTab).toBe('checklist');
  });

  it('daftar tab kosong kembali ke semua tab', () => {
    const snap = build({ tabs: [], activeTab: 'catatan' });
    expect(snap.tabs).toEqual(ALL_TABS);
    expect(snap.activeTab).toBe('catatan');
  });

  it('memakai lama tunda dari pengaturan dan tema dari masukan', () => {
    const snap = buildSnapshot({
      settings: { ...DEFAULT_SETTINGS, snoozeMinutes: 30 },
      pinnedNotes: [],
      theme: 'dark',
      now,
    });
    expect(snap.pengingat.snoozeMinutes).toBe(30);
    expect(snap.theme).toBe('dark');
  });
});

describe('parseSnapshot', () => {
  it('menolak nilai kosong, JSON rusak, dan versi tak dikenal', () => {
    expect(parseSnapshot(null)).toBeNull();
    expect(parseSnapshot('bukan json')).toBeNull();
    expect(parseSnapshot('{"version":2}')).toBeNull();
    expect(parseSnapshot('null')).toBeNull();
  });

  it('membaca kembali ringkasan yang disimpan', () => {
    const snap = build({}, [note('a')]);
    expect(parseSnapshot(JSON.stringify(snap))).toEqual(snap);
  });
});
