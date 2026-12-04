import { emptyJournal, parseJournal, validateJournal, type Journal } from '../domain/journal'

export const journalKey = 'mood-weather:journal'
export const backupLimit = 8 * 1024 * 1024
export type JournalStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
export type Snapshot =
  | { ok: true; journal: Journal; raw: string | null }
  | { ok: false; reason: 'unavailable' | 'invalid'; raw: string | null }
export class StorageConflict extends Error {}

export function browserStorage(): JournalStorage { return window.localStorage }

export function readSnapshot(getStorage: () => JournalStorage = browserStorage): Snapshot {
  let raw: string | null
  try { raw = getStorage().getItem(journalKey) }
  catch { return { ok: false, reason: 'unavailable', raw: null } }
  if (raw === null) return { ok: true, journal: emptyJournal(), raw }
  try { return { ok: true, journal: parseJournal(raw), raw } }
  catch { return { ok: false, reason: 'invalid', raw } }
}

function checkCurrent(storage: JournalStorage, expected: string | null) {
  if (storage.getItem(journalKey) !== expected) throw new StorageConflict('这份记录在另一个页面发生了变化。请先重新读取，再核对并重试。')
}

export function saveSnapshot(journal: Journal, expected: string | null, getStorage: () => JournalStorage = browserStorage): Extract<Snapshot, { ok: true }> {
  const checked = validateJournal(journal)
  const raw = JSON.stringify(checked)
  const storage = getStorage()
  checkCurrent(storage, expected)
  storage.setItem(journalKey, raw)
  return { ok: true, journal: checked, raw }
}

export function clearSnapshot(expected: string | null, getStorage: () => JournalStorage = browserStorage): Extract<Snapshot, { ok: true }> {
  const storage = getStorage()
  checkCurrent(storage, expected)
  storage.removeItem(journalKey)
  return { ok: true, journal: emptyJournal(), raw: null }
}
