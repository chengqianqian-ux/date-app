import { expect, it, vi } from 'vitest'
import { clearSnapshot, readSnapshot, saveSnapshot, StorageConflict } from '../src/data/storage'
import { emptyJournal } from '../src/domain/journal'

function memory(initial: string | null = null) {
  let current = initial
  return { getItem: vi.fn(() => current), setItem: vi.fn((_key: string, value: string) => { current = value }), removeItem: vi.fn(() => { current = null }) }
}

it('空档可以写入、回读和清空', () => {
  const storage = memory()
  const read = () => storage
  expect(readSnapshot(read)).toEqual({ ok: true, raw: null, journal: emptyJournal() })
  const saved = saveSnapshot(emptyJournal(), null, read)
  expect(readSnapshot(read)).toEqual(saved)
  expect(clearSnapshot(saved.raw, read)).toEqual({ ok: true, raw: null, journal: emptyJournal() })
})

it('损坏档案读而不写，支持保留原文', () => {
  const storage = memory('{corrupted')
  expect(readSnapshot(() => storage)).toEqual({ ok: false, reason: 'invalid', raw: '{corrupted' })
  expect(storage.setItem).not.toHaveBeenCalled()
})

it('阻止本地存储的时候返回真实错误', () => {
  const noAccess = () => { throw new DOMException('Blocked', 'SecurityError') }
  expect(readSnapshot(noAccess)).toEqual({ ok: false, reason: 'unavailable', raw: null })
  expect(() => saveSnapshot(emptyJournal(), null, noAccess)).toThrow('Blocked')
})

it('写失败不会返回成功快照', () => {
  const storage = memory()
  storage.setItem.mockImplementationOnce(() => { throw new DOMException('Quota full', 'QuotaExceededError') })
  expect(() => saveSnapshot(emptyJournal(), null, () => storage)).toThrow('Quota full')
  expect(storage.getItem()).toBeNull()
})

it('过期版本不能覆盖或清掉另一页写过的数据', () => {
  const storage = memory()
  const read = () => storage
  saveSnapshot(emptyJournal(), null, read)
  expect(() => saveSnapshot(emptyJournal(), null, read)).toThrow(StorageConflict)
  expect(() => clearSnapshot(null, read)).toThrow(StorageConflict)
  expect(storage.setItem).toHaveBeenCalledTimes(1)
  expect(storage.removeItem).not.toHaveBeenCalled()
})
