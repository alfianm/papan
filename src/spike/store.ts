// Kode uji coba Tahap 0 — dibuang di Tahap 1.
import * as SQLite from 'expo-sqlite';

export type SpikeState = {
  tab: 'a' | 'b';
  checked: boolean;
  taps: number;
  lastSource: 'widget' | 'notifikasi' | 'aplikasi';
  lastAt: string;
  lastMs: number;
  error: string | null;
};

export type SpikeAction = 'SWITCH_TAB_A' | 'SWITCH_TAB_B' | 'TOGGLE' | 'NOTIF_SELESAI' | 'NOTIF_TUNDA';

const INITIAL: SpikeState = {
  tab: 'a',
  checked: false,
  taps: 0,
  lastSource: 'aplikasi',
  lastAt: '',
  lastMs: 0,
  error: null,
};

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('papan-spike.db');
      await db.execAsync('CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT)');
      return db;
    })();
    dbPromise.catch(() => {
      dbPromise = null;
    });
  }
  return dbPromise;
}

// Antrean per proses supaya tap beruntun tidak saling menimpa.
let queue: Promise<unknown> = Promise.resolve();
function serial<T>(job: () => Promise<T>): Promise<T> {
  const next = queue.then(job, job);
  queue = next.catch(() => undefined);
  return next;
}

function errorText(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

async function readRaw(): Promise<SpikeState> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM kv WHERE key = ?', 'state');
  return row ? { ...INITIAL, ...(JSON.parse(row.value) as Partial<SpikeState>) } : INITIAL;
}

async function writeRaw(next: SpikeState): Promise<void> {
  const db = await getDb();
  await db.runAsync('INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)', 'state', JSON.stringify(next));
}

export function readState(): Promise<SpikeState> {
  return serial(async () => {
    try {
      return await readRaw();
    } catch (e) {
      return { ...INITIAL, error: errorText(e) };
    }
  });
}

export function writeState(next: SpikeState): Promise<void> {
  return serial(() => writeRaw(next));
}

function clock(d: Date): string {
  return [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, '0')).join(':');
}

export function applyAction(action: SpikeAction, source: SpikeState['lastSource']): Promise<SpikeState> {
  return serial(async () => {
    const started = Date.now();
    try {
      const s = await readRaw();
      const next: SpikeState = { ...s, error: null };
      if (action === 'SWITCH_TAB_A') next.tab = 'a';
      if (action === 'SWITCH_TAB_B') next.tab = 'b';
      if (action === 'TOGGLE' || action === 'NOTIF_SELESAI') {
        next.checked = !s.checked;
        next.taps = s.taps + 1;
      }
      if (action === 'NOTIF_TUNDA') next.taps = s.taps + 1;
      next.lastSource = source;
      next.lastAt = clock(new Date());
      next.lastMs = Date.now() - started;
      await writeRaw(next);
      return next;
    } catch (e) {
      return {
        ...INITIAL,
        lastSource: source,
        lastAt: clock(new Date()),
        error: errorText(e),
      };
    }
  });
}

export function isSpikeAction(value: string | undefined): value is SpikeAction {
  return (
    value === 'SWITCH_TAB_A' ||
    value === 'SWITCH_TAB_B' ||
    value === 'TOGGLE' ||
    value === 'NOTIF_SELESAI' ||
    value === 'NOTIF_TUNDA'
  );
}

// Log diagnostik (maks 15 baris terbaru) untuk melacak task notifikasi tanpa adb.
export function appendLog(line: string): Promise<void> {
  return serial(async () => {
    try {
      const db = await getDb();
      const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM kv WHERE key = ?', 'log');
      const lines = row ? (JSON.parse(row.value) as string[]) : [];
      lines.unshift(`${clock(new Date())} ${line}`);
      await db.runAsync(
        'INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)',
        'log',
        JSON.stringify(lines.slice(0, 15)),
      );
    } catch {
      // Log hanya alat bantu; kegagalannya tidak boleh mengganggu aksi.
    }
  });
}

export function readLog(): Promise<string[]> {
  return serial(async () => {
    try {
      const db = await getDb();
      const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM kv WHERE key = ?', 'log');
      return row ? (JSON.parse(row.value) as string[]) : [];
    } catch (e) {
      return [`log gagal dibaca: ${errorText(e)}`];
    }
  });
}
