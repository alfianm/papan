import * as Crypto from 'expo-crypto';

import { localIso } from '@/core/date';
import { orderPinnedNotes } from '@/core/notes';
import type { Note } from '@/core/types';

import { getDb } from './db';

type NoteRow = { id: string; text: string; pinned: number; sort: number; created_at: string; updated_at: string };

function toNote(r: NoteRow): Note {
  return {
    id: r.id,
    text: r.text,
    pinned: r.pinned === 1,
    sort: r.sort,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function listNotes(): Promise<Note[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<NoteRow>('SELECT * FROM notes ORDER BY pinned DESC, updated_at DESC');
  return rows.map(toNote);
}

// Urutan inilah yang dipakai widget untuk ◀ ▶.
export async function listPinnedNotes(): Promise<Note[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<NoteRow>('SELECT * FROM notes WHERE pinned = 1');
  return orderPinnedNotes(rows.map(toNote));
}

export async function getNote(id: string): Promise<Note | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<NoteRow>('SELECT * FROM notes WHERE id = ?', id);
  return row ? toNote(row) : null;
}

export async function createNote(text: string, pinned: boolean): Promise<Note> {
  const db = await getDb();
  const now = localIso(new Date());
  const id = Crypto.randomUUID();
  await db.runAsync(
    'INSERT INTO notes (id, text, pinned, sort, created_at, updated_at) VALUES (?, ?, ?, 0, ?, ?)',
    id,
    text,
    pinned ? 1 : 0,
    now,
    now,
  );
  return { id, text, pinned, sort: 0, createdAt: now, updatedAt: now };
}

export async function updateNote(id: string, patch: { text?: string; pinned?: boolean }): Promise<void> {
  const db = await getDb();
  const current = await getNote(id);
  if (!current) return;
  await db.runAsync(
    'UPDATE notes SET text = ?, pinned = ?, updated_at = ? WHERE id = ?',
    patch.text ?? current.text,
    (patch.pinned ?? current.pinned) ? 1 : 0,
    localIso(new Date()),
    id,
  );
}

export async function deleteNote(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM notes WHERE id = ?', id);
}
