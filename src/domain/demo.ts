import { dateKey, moveDay, type Entry, type Weather } from './journal'

const example: Array<{ ago: number; weather: Weather; tags: string[]; note: string }> = [
  { ago: 0, weather: 'breeze', tags: ['户外', '休息'], note: '晚饭后绕公园走了一圈，风刚好。' },
  { ago: 1, weather: 'sunny', tags: ['朋友'], note: '和很久没见的朋友喝了杯咖啡。' },
  { ago: 3, weather: 'rain', tags: ['睡眠'], note: '昨晚没睡好，今天早一点关灯。' },
  { ago: 4, weather: 'breeze', tags: ['独处'], note: '窗边看完了一本旧书。' },
  { ago: 6, weather: 'cloudy', tags: ['工作'], note: '事情告一段落，说不上开心也不算糟。' },
  { ago: 11, weather: 'sunny', tags: ['户外'], note: '拐进没走过的小路，看到一家花店。' },
  { ago: 24, weather: 'storm', tags: ['通勤'], note: '回家路上堵了很久。' },
  { ago: 37, weather: 'cloudy', tags: ['学习'], note: '新课程有趣，但作业比想象的难。' },
]

export function demoEntries(now: Date): Entry[] {
  return example.map(({ ago, ...entry }) => ({ ...entry, date: moveDay(dateKey(now), -ago), updatedAt: now.toISOString() }))
}
