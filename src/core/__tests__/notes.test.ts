import { orderPinnedNotes } from '../notes';
import type { Note } from '../types';

function note(id: string, createdAt: string, updatedAt: string, sort = 0): Note {
  return { id, text: id, pinned: true, sort, createdAt, updatedAt };
}

describe('orderPinnedNotes', () => {
  it('mengurutkan menurut waktu dibuat, bukan waktu diubah', () => {
    const a = note('a', '2026-12-01T08:00:00', '2026-12-16T09:00:00');
    const b = note('b', '2026-12-02T08:00:00', '2026-12-02T08:00:00');
    const c = note('c', '2026-12-03T08:00:00', '2026-12-03T08:00:00');
    expect(orderPinnedNotes([c, a, b]).map((n) => n.id)).toEqual(['a', 'b', 'c']);
  });

  it('mengutamakan nilai sort', () => {
    const a = note('a', '2026-12-01T08:00:00', '2026-12-01T08:00:00', 2);
    const b = note('b', '2026-12-02T08:00:00', '2026-12-02T08:00:00', 1);
    expect(orderPinnedNotes([a, b]).map((n) => n.id)).toEqual(['b', 'a']);
  });
});
