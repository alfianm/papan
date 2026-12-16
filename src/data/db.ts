import * as SQLite from 'expo-sqlite';

// Migrasi berurutan; indeks + 1 = PRAGMA user_version setelah migrasi dijalankan.
const MIGRATIONS: string[] = [
  `
  CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY NOT NULL,
    text TEXT NOT NULL,
    pinned INTEGER NOT NULL DEFAULT 0,
    sort INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS checklist_items (
    id TEXT PRIMARY KEY NOT NULL,
    label TEXT NOT NULL,
    sort INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE IF NOT EXISTS checklist_done (
    item_id TEXT NOT NULL,
    date TEXT NOT NULL,
    PRIMARY KEY (item_id, date)
  );
  CREATE TABLE IF NOT EXISTS reminders (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    hour INTEGER NOT NULL,
    minute INTEGER NOT NULL,
    repeat TEXT NOT NULL,
    weekdays TEXT NOT NULL DEFAULT '',
    date TEXT,
    enabled INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE IF NOT EXISTS reminder_state (
    reminder_id TEXT NOT NULL,
    occurrence TEXT NOT NULL,
    status TEXT NOT NULL,
    snoozed_until TEXT,
    PRIMARY KEY (reminder_id, occurrence)
  );
  CREATE TABLE IF NOT EXISTS decks (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT 'deck'
  );
  CREATE TABLE IF NOT EXISTS cards (
    id TEXT PRIMARY KEY NOT NULL,
    deck_id TEXT NOT NULL,
    front TEXT NOT NULL,
    back TEXT NOT NULL,
    sort INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS card_progress (
    card_id TEXT PRIMARY KEY NOT NULL,
    status TEXT NOT NULL DEFAULT 'baru',
    last_seen TEXT
  );
  CREATE TABLE IF NOT EXISTS quran_ayat (
    surah INTEGER NOT NULL,
    ayat INTEGER NOT NULL,
    arab TEXT NOT NULL,
    terjemah TEXT NOT NULL,
    PRIMARY KEY (surah, ayat)
  );
  CREATE TABLE IF NOT EXISTS quran_selection (
    id INTEGER PRIMARY KEY,
    surah INTEGER NOT NULL,
    from_ayat INTEGER NOT NULL,
    to_ayat INTEGER NOT NULL
  );
  `,
];

async function migrate(db: SQLite.SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  while (version < MIGRATIONS.length) {
    await db.withExclusiveTransactionAsync(async (txn) => {
      await txn.execAsync(MIGRATIONS[version]);
      await txn.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
    version += 1;
  }
}

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('papan.db');
      await db.execAsync('PRAGMA journal_mode = WAL');
      await migrate(db);
      return db;
    })();
    // Gagal membuka tidak boleh terkunci selamanya; percobaan berikutnya membuka ulang.
    dbPromise.catch(() => {
      dbPromise = null;
    });
  }
  return dbPromise;
}

// Antrean per proses untuk urutan baca-ubah-tulis (tap widget beruntun, aksi aplikasi).
// Jangan memanggil serial() di dalam job serial() lain: antreannya akan saling menunggu.
let queue: Promise<unknown> = Promise.resolve();
export function serial<T>(job: () => Promise<T>): Promise<T> {
  const next = queue.then(job, job);
  queue = next.catch(() => undefined);
  return next;
}
