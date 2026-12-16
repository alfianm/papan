function pad(n: number): string {
  return String(n).padStart(2, '0');
}

// Tanggal lokal YYYY-MM-DD; dipakai sebagai kunci harian (mis. checklist_done).
export function localDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function localIso(d: Date): string {
  return `${localDate(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
