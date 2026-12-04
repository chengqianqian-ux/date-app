import { formatDate, indexEntries, minYear, monthLength, monthsThrough, periodStats, recentDays, weatherInfo, weatherOptions, weekday, type Entry } from '../domain/journal'
import { WeatherIcon } from '../ui/WeatherIcon'

const weekdays = ['一', '二', '三', '四', '五', '六', '日']

export function WeekStrip({ entries, today, onDay }: { entries: Entry[]; today: string; onDay: (key: string) => void }) {
  const index = indexEntries(entries)
  const days = recentDays(today)
  const count = days.filter(day => index.has(day)).length
  return <>
    <div className="week-strip">{days.map(day => {
      const entry = index.get(day)
      return <button key={day} className="week-day" data-weather={entry?.weather} aria-current={day === today ? 'date' : undefined} aria-label={`${formatDate(day)}，${entry ? weatherInfo(entry.weather).name : '未记录'}`} onClick={() => onDay(day)}>
        <span className="week-date">{day === today ? '今' : `周${weekdays[(weekday(day) + 6) % 7]}`}</span>
        <span className="week-icon">{entry ? <WeatherIcon weather={entry.weather} size={25}/> : <span className="empty-dot"/>}</span>
        <span className="week-number">{Number(day.slice(-2))}</span>
      </button>
    })}</div>
    <p className="fine-print">最近 7 天记了 {count} 天。空白只表示没记，不用补齐。</p>
  </>
}

export function MonthGrid({ month, today, entries, selected, onDay }: { month: string; today: string; entries: Entry[]; selected: string; onDay: (day: string) => void }) {
  const [year, monthNumber] = month.split('-').map(Number)
  const blanks = (weekday(`${month}-01`) + 6) % 7
  const index = indexEntries(entries)
  return <>
    <div className="calendar-grid" aria-label={`${formatDate(month)}心情日历`}>
      {weekdays.map(day => <div key={day} className="calendar-label">周{day}</div>)}
      {Array.from({ length: blanks }, (_, n) => <span key={`blank-${n}`} aria-hidden="true"/>)}
      {Array.from({ length: monthLength(year, monthNumber) }, (_, n) => {
        const day = `${month}-${String(n + 1).padStart(2, '0')}`
        const future = day > today
        const entry = future ? undefined : index.get(day)
        const label = `${formatDate(day)}，${future ? '未到这天' : entry ? weatherInfo(entry.weather).name : '未记录'}`
        return <button type="button" key={day} className="calendar-day" data-weather={entry?.weather} disabled={future} aria-label={label} aria-pressed={selected === day} aria-current={day === today ? 'date' : undefined} onClick={() => onDay(day)}>
          <span>{n + 1}</span>{entry ? <WeatherIcon weather={entry.weather} size={22}/> : <span className="empty-dot" aria-hidden="true"/>}
        </button>
      })}
    </div>
    <div className="calendar-legend"><span><i className="legend-dot"/>未记录</span><span><i className="legend-dot is-future"/>未到这天</span><span>点日期可以查看或补记。</span></div>
  </>
}

export function PeriodNavigation({ label, earlier, later, onEarlier, onLater, kind }: { label: string; earlier: boolean; later: boolean; onEarlier: () => void; onLater: () => void; kind: '月' | '年' }) {
  return <div className="period-nav">
    <button className="icon-button" type="button" aria-label={`上个${kind}`} disabled={!earlier} onClick={onEarlier}>‹</button>
    <h2>{label}</h2>
    <button className="icon-button" type="button" aria-label={`下个${kind}`} disabled={!later} onClick={onLater}>›</button>
  </div>
}

function Summary({ stats, emptyAction }: { stats: ReturnType<typeof periodStats>; emptyAction?: () => void }) {
  if (!stats.total) return <div className="empty-state"><WeatherIcon weather="cloudy" size={52}/><h3>这里还没有记录</h3><p>愿意的时候，给今天留下一种天气就好。</p>{emptyAction && <button className="secondary" onClick={emptyAction}>去记今天</button>}</div>
  return <>
    <p className="count-heading">记录了 <strong>{stats.total}</strong> 天</p>
    {stats.top.length > 0 && <p className="summary-copy">{stats.top.length > 1 ? `比较常选的是${stats.top.map(item => item.name).join('、')}，各 ${stats.top[0].count} 天。` : `最常选的是${stats.top[0].name}，共 ${stats.top[0].count} 天。`}</p>}
    <ul className="distribution">{stats.counts.map(item => <li key={item.id}>
      <span className="distribution-name"><WeatherIcon weather={item.id} size={24}/>{item.name}</span>
      <span className="bar-track" aria-hidden="true"><span style={{ inlineSize: `${item.count / stats.total * 100}%`, backgroundColor: item.color }}/></span>
      <span className="bar-count">{item.count} 天</span>
    </li>)}</ul>
    <p className="fine-print">只统计有记录的日期。天气是你选择的描述，不是对这些天的评分。</p>
  </>
}

export function Review({ entries, today, mode, month, year, onMode, onMonth, onYear, onDay, onToday }: {
  entries: Entry[]; today: string; mode: 'month' | 'year'; month: string; year: string;
  onMode: (mode: 'month' | 'year') => void; onMonth: (offset: number) => void; onYear: (offset: number) => void;
  onDay: (day: string) => void; onToday?: () => void;
}) {
  const stats = periodStats(entries, mode === 'month' ? month : year, today)
  return <>
    <div className="segmented" aria-label="回顾周期"><button aria-pressed={mode === 'month'} onClick={() => onMode('month')}>看月报</button><button aria-pressed={mode === 'year'} onClick={() => onMode('year')}>看年报</button></div>
    <section className="panel review-panel" aria-label={mode === 'month' ? '月度回顾' : '年度回顾'}>
      {mode === 'month' ? <PeriodNavigation label={formatDate(month)} earlier={month > `${minYear}-01`} later={month < today.slice(0, 7)} onEarlier={() => onMonth(-1)} onLater={() => onMonth(1)} kind="月"/> : <PeriodNavigation label={`${year}年`} earlier={Number(year) > minYear} later={year < today.slice(0, 4)} onEarlier={() => onYear(-1)} onLater={() => onYear(1)} kind="年"/>}
      <Summary stats={stats} emptyAction={onToday}/>
    </section>
    {mode === 'month' && stats.total > 0 && <section className="panel review-panel"><h2>那些日子</h2><p className="fine-print">点开一天，回到那条记录。</p><div className="record-links">{[...stats.entries].reverse().map(entry => <button key={entry.date} data-weather={entry.weather} onClick={() => onDay(entry.date)}><WeatherIcon weather={entry.weather} size={24}/>{formatDate(entry.date).replace(/^\d+年/, '')} · {weatherInfo(entry.weather).name}</button>)}</div></section>}
    {mode === 'year' && <section className="panel review-panel"><h2>逐月天气</h2><p className="fine-print">只列已到的月份。点月份看具体日子。</p><div className="year-grid">{monthsThrough(year, today).map(key => {
      const monthly = periodStats(entries, key, today)
      return <button key={key} className="year-month" onClick={() => onDay(monthly.entries[0]?.date ?? `${key}-01`)} aria-label={`${formatDate(key)}，记录 ${monthly.total} 天，打开日历`}>
        <span><b>{Number(key.slice(-2))}月</b><small>{monthly.total} 天</small></span>
        <span className="month-mix" aria-hidden="true">{monthly.total > 0 && monthly.counts.map(item => item.count > 0 && <i key={item.id} style={{ flexGrow: item.count, backgroundColor: item.color }}/>)}</span>
      </button>
    })}</div><div className="calendar-legend">{weatherOptions.map(item => <span key={item.id}><WeatherIcon weather={item.id} size={17}/>{item.name}</span>)}</div></section>}
  </>
}
