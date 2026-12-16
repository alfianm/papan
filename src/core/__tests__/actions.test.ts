import { parseAction, stepIndex } from '../actions';

describe('parseAction', () => {
  it('membaca SWITCH_TAB dengan tab yang dikenal', () => {
    expect(parseAction('SWITCH_TAB', { tab: 'catatan' })).toEqual({ type: 'SWITCH_TAB', tab: 'catatan' });
    expect(parseAction('SWITCH_TAB', { tab: 'x' })).toBeNull();
    expect(parseAction('SWITCH_TAB', undefined)).toBeNull();
  });

  it('membaca aksi tanpa data', () => {
    expect(parseAction('NOTE_NEXT', undefined)).toEqual({ type: 'NOTE_NEXT' });
    expect(parseAction('NOTE_PREV', {})).toEqual({ type: 'NOTE_PREV' });
    expect(parseAction('CARD_REVEAL', undefined)).toEqual({ type: 'CARD_REVEAL' });
  });

  it('mewajibkan id untuk aksi item', () => {
    expect(parseAction('CHECKLIST_TOGGLE', { id: 'a' })).toEqual({ type: 'CHECKLIST_TOGGLE', id: 'a' });
    expect(parseAction('CHECKLIST_TOGGLE', {})).toBeNull();
    expect(parseAction('REMINDER_DONE', { id: 'r' })).toEqual({ type: 'REMINDER_DONE', id: 'r' });
    expect(parseAction('REMINDER_SNOOZE', { id: 'r' })).toEqual({ type: 'REMINDER_SNOOZE', id: 'r' });
    expect(parseAction('REMINDER_DONE', { id: 5 })).toBeNull();
  });

  it('mewajibkan cardId dan hasil yang sah untuk CARD_GRADE', () => {
    expect(parseAction('CARD_GRADE', { cardId: 'k', result: 'hafal' })).toEqual({
      type: 'CARD_GRADE',
      cardId: 'k',
      result: 'hafal',
    });
    expect(parseAction('CARD_GRADE', { cardId: 'k', result: 'lupa' })).toBeNull();
    expect(parseAction('CARD_GRADE', { result: 'ulang' })).toBeNull();
  });

  it('mengabaikan aksi yang ditangani native atau tidak dikenal', () => {
    expect(parseAction('OPEN_APP', { path: '/' })).toBeNull();
    expect(parseAction('APA', {})).toBeNull();
    expect(parseAction(undefined, undefined)).toBeNull();
  });
});

describe('stepIndex', () => {
  it('berputar ke awal dan ke akhir', () => {
    expect(stepIndex(2, 3, 1)).toBe(0);
    expect(stepIndex(0, 3, -1)).toBe(2);
    expect(stepIndex(1, 3, 1)).toBe(2);
  });

  it('mengembalikan nol saat tidak ada item', () => {
    expect(stepIndex(0, 0, 1)).toBe(0);
    expect(stepIndex(4, 0, -1)).toBe(0);
  });

  it('menjepit indeks lama yang melewati jumlah item sebelum melangkah', () => {
    expect(stepIndex(7, 2, 1)).toBe(0);
  });
});
