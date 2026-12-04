import { describe, expect, it } from 'vitest'
import { countText, dateKey, emptyJournal, isDateKey, moveDay, moveMonth, monthsThrough, parseJournal, periodStats, planImport, recentDays, validateJournal, withEntry, withoutEntry, type Entry } from '../src/domain/journal'

const entry = (date: string, weather: Entry['weather'] = 'sunny', note = ''): Entry => ({ date, weather, note, tags: [], updatedAt: '2026-03-04T00:00:00.000Z' })

describe('日历日期', () => {
  it('按本地日历记录并跨月、跨年和跨闰日', () => {
    const local = new Date(2026, 0, 1, 0, 1)
    expect(dateKey(local)).toBe('2026-01-01')
    expect(moveDay('2026-01-01', -1)).toBe('2025-12-31')
    expect(moveDay('2024-03-01', -1)).toBe('2024-02-29')
    expect(moveMonth('2026-01', -1)).toBe('2025-12')
    expect(moveMonth('2025-12', 1)).toBe('2026-01')
    expect(recentDays('2026-01-03')).toEqual(['2025-12-28', '2025-12-29', '2025-12-30', '2025-12-31', '2026-01-01', '2026-01-02', '2026-01-03'])
  })
  it('拒绝无效日历日期和未来的手工记录', () => {
    expect(isDateKey('2024-02-29')).toBe(true)
    for (const bad of ['2026-02-29', '2026-03-00', '2026-3-01', '2026-13-01', '2026-04-31']) expect(isDateKey(bad)).toBe(false)
    expect(() => withEntry(emptyJournal(), '2026-01-02', entry('2026-01-02'), new Date(2026, 0, 1, 23, 59))).toThrow('过去')
  })
})

describe('记录与备份', () => {
  it('同日编辑只保留一条并可删除', () => {
    const now = new Date(2026, 2, 4, 12)
    const first = withEntry(emptyJournal(), '2026-03-04', entry('2026-03-04'), now)
    const edited = withEntry(first, '2026-03-04', entry('2026-03-04', 'rain'), now)
    expect(edited.entries.map(item => item.weather)).toEqual(['rain'])
    expect(withoutEntry(edited, '2026-03-04').entries).toEqual([])
  })
  it('拒绝无效 JSON、未知版本、重复日期和超长字段', () => {
    expect(() => parseJournal('{')).toThrow('JSON')
    expect(() => validateJournal({ schemaVersion: 2, entries: [] })).toThrow('版本')
    const day = entry('2026-03-02')
    for (const invalid of [
      { ...day, weather: 'score' }, { ...day, tags: ['重复', '重复'] }, { ...day, tags: ['1', '2', '3', '4'] },
      { ...day, tags: [' '] }, { ...day, note: '𠮷'.repeat(121) }, { ...day, updatedAt: '2026-02-30T12:00:00.000Z' },
    ]) expect(() => validateJournal({ schemaVersion: 1, entries: [invalid] })).toThrow('无效记录')
    expect(countText('𠮷'.repeat(120))).toBe(120)
    expect(() => validateJournal({ schemaVersion: 1, entries: [day, day] })).toThrow('重复日期')
  })
  it('导入仅补新日期并保留本地的同日内容', () => {
    const local = validateJournal({ schemaVersion: 1, entries: [entry('2026-03-02', 'rain', '本地')] })
    const incoming = validateJournal({ schemaVersion: 1, entries: [entry('2026-03-01'), entry('2026-03-02', 'sunny', '备份')] })
    const plan = planImport(local, incoming)
    expect([plan.additions, plan.conflicts]).toEqual([1, 1])
    expect(plan.journal.entries.map(item => item.note)).toEqual(['', '本地'])
    expect(local.entries).toHaveLength(1)
  })
})

describe('统计边界', () => {
  const today = '2026-03-04'
  const entries = [entry('2026-03-01', 'rain'), entry('2026-03-02', 'rain'), entry('2026-03-03', 'sunny'), entry('2026-03-04', 'sunny'), entry('2026-03-05', 'storm'), entry('2026-02-28', 'cloudy')]
  it('缺失日期及未来数据不参与当前统计，正确保留并列', () => {
    const stats = periodStats(entries, '2026-03', today)
    expect(stats.total).toBe(4)
    expect(stats.top.map(item => item.id)).toEqual(['sunny', 'rain'])
    expect(stats.counts.find(item => item.id === 'storm')?.count).toBe(0)
    expect(periodStats(entries, '2026', today).total).toBe(5)
    expect(monthsThrough('2026', today)).toEqual(['2026-01', '2026-02', '2026-03'])
    expect(monthsThrough('2025', today)).toHaveLength(12)
  })
  it.each([0, 1, 2])('只有 %i 个记录日时不生成概括', (count) => {
    const stats = periodStats(entries.slice(0, count), '2026-03', today)
    expect(stats.total).toBe(count)
    expect(stats.top).toEqual([])
  })
})
