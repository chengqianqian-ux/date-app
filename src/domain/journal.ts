export const weatherOptions = [
  { id: 'sunny', name: '晴', feeling: '愉快', color: '#f6bc61', background: '#fff3d9' },
  { id: 'breeze', name: '微风', feeling: '平静', color: '#64ad98', background: '#e1f2e9' },
  { id: 'cloudy', name: '多云', feeling: '复杂', color: '#8b9bbd', background: '#ebeffa' },
  { id: 'rain', name: '雨', feeling: '低落', color: '#528fc9', background: '#e3f0fb' },
  { id: 'storm', name: '雷阵雨', feeling: '烦躁', color: '#9f81c6', background: '#f0e7fa' },
] as const

export type Weather = typeof weatherOptions[number]['id']
export type Entry = { date: string; weather: Weather; tags: string[]; note: string; updatedAt: string }
export type Journal = { schemaVersion: 1; entries: Entry[] }
export type EditableEntry = Pick<Entry, 'weather' | 'tags' | 'note'>
export const tagOptions = ['工作', '学习', '休息', '睡眠', '运动', '独处', '家人', '朋友', '通勤', '户外']
export const noteLimit = 120
export const minYear = 1900
export const emptyJournal = (): Journal => ({ schemaVersion: 1, entries: [] })
const pad = (value: number) => String(value).padStart(2, '0')

export function dateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function monthLength(year: number, month: number): number {
  return new Date(year, month, 0).getDate()
}

export function isDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const year = Number(value.slice(0, 4))
  const month = Number(value.slice(5, 7))
  const day = Number(value.slice(8))
  return year >= minYear && month >= 1 && month <= 12 && day >= 1 && day <= monthLength(year, month)
}

export function moveDay(key: string, offset: number): string {
  const [year, month, day] = key.split('-').map(Number)
  return dateKey(new Date(year, month - 1, day + offset, 12))
}

export function moveMonth(key: string, offset: number): string {
  const [year, month] = key.split('-').map(Number)
  return dateKey(new Date(year, month - 1 + offset, 1, 12)).slice(0, 7)
}

export function weekday(key: string): number {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day, 12).getDay()
}

export function formatDate(key: string): string {
  const [year, month, day] = key.split('-').map(Number)
  return day ? `${year}年${month}月${day}日` : `${year}年${month}月`
}

export function weatherInfo(weather: Weather) {
  const option = weatherOptions.find(({ id }) => id === weather)
  if (!option) throw new Error('未知天气')
  return option
}

export function countText(text: string): number { return Array.from(text).length }
export function isWeather(value: unknown): value is Weather {
  return weatherOptions.some(({ id }) => id === value)
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isCanonicalTimestamp(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) return false
  const time = new Date(value)
  return Number.isFinite(time.getTime()) && time.toISOString() === value
}

export function validateJournal(value: unknown): Journal {
  if (!isObject(value) || value.schemaVersion !== 1) throw new Error('备份版本不受支持。')
  if (!Array.isArray(value.entries)) throw new Error('缺少记录列表。')
  const dates = new Set<string>()
  const entries: Entry[] = []
  for (const item of value.entries) {
    if (!isObject(item) || !isDateKey(item.date) || !isWeather(item.weather)
      || !Array.isArray(item.tags) || item.tags.length > 3
      || item.tags.some(tag => typeof tag !== 'string' || !tag.trim() || countText(tag) > 24)
      || new Set(item.tags).size !== item.tags.length
      || typeof item.note !== 'string' || countText(item.note) > noteLimit
      || !isCanonicalTimestamp(item.updatedAt)) throw new Error('备份中有无效记录，尚未修改任何数据。')
    if (dates.has(item.date)) throw new Error('备份中有重复日期，尚未修改任何数据。')
    dates.add(item.date)
    entries.push({ date: item.date, weather: item.weather, tags: [...item.tags], note: item.note, updatedAt: item.updatedAt })
  }
  return { schemaVersion: 1, entries: entries.sort((a, b) => a.date.localeCompare(b.date)) }
}

export function parseJournal(text: string): Journal {
  let value: unknown
  try { value = JSON.parse(text) } catch { throw new Error('文件不是有效的 JSON。') }
  return validateJournal(value)
}

export function withEntry(journal: Journal, date: string, draft: EditableEntry, now: Date): Journal {
  if (!isDateKey(date) || date > dateKey(now)) throw new Error('请选择今天或过去的有效日期。')
  return validateJournal({ schemaVersion: 1, entries: [
    ...journal.entries.filter(entry => entry.date !== date),
    { date, weather: draft.weather, tags: draft.tags, note: draft.note, updatedAt: now.toISOString() },
  ] })
}

export function withoutEntry(journal: Journal, date: string): Journal {
  return { schemaVersion: 1, entries: journal.entries.filter(entry => entry.date !== date) }
}

export function planImport(local: Journal, incoming: Journal) {
  const localDates = new Set(local.entries.map(entry => entry.date))
  const added = incoming.entries.filter(entry => !localDates.has(entry.date))
  const merged = [...local.entries, ...added].sort((a, b) => a.date.localeCompare(b.date))
  return { additions: added.length, conflicts: incoming.entries.length - added.length, journal: { schemaVersion: 1, entries: merged } satisfies Journal }
}

export function indexEntries(entries: Entry[]): Map<string, Entry> {
  return new Map(entries.map(entry => [entry.date, entry]))
}

export function recentDays(today: string): string[] {
  return Array.from({ length: 7 }, (_, index) => moveDay(today, index - 6))
}

export function periodStats(entries: Entry[], period: string, today: string) {
  const eligible = entries.filter(entry => entry.date.startsWith(`${period}-`) && entry.date <= today)
  const counts = weatherOptions.map(weather => ({ ...weather, count: 0 }))
  const byWeather = new Map(counts.map(item => [item.id, item]))
  for (const entry of eligible) {
    const category = byWeather.get(entry.weather)
    if (category) category.count += 1
  }
  const total = eligible.length
  const top = total < 3 ? [] : counts.filter(item => item.count === Math.max(...counts.map(category => category.count)))
  return { entries: eligible, total, counts, top }
}

export function monthsThrough(year: string, today: string) {
  return Array.from({ length: 12 }, (_, index) => `${year}-${pad(index + 1)}`).filter(month => month <= today.slice(0, 7))
}
