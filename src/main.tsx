import { StrictMode, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { backupLimit, clearSnapshot, readSnapshot, saveSnapshot, StorageConflict, type Snapshot } from './data/storage'
import { dateKey, formatDate, minYear, moveMonth, parseJournal, planImport, weatherInfo, withEntry, withoutEntry, type EditableEntry, type Journal } from './domain/journal'
import { demoEntries } from './domain/demo'
import { ConfirmDialog, DataSettings } from './features/DataSettings'
import { EntryCard, EntryEditor } from './features/EntryEditor'
import { MonthGrid, PeriodNavigation, Review, WeekStrip } from './features/History'
import { SkyArt, WeatherIcon } from './ui/WeatherIcon'
import './styles.css'

const views = [
  { id: 'today', label: '今天' }, { id: 'calendar', label: '日历' },
  { id: 'review', label: '回顾' }, { id: 'data', label: '我的数据' },
] as const
type View = typeof views[number]['id']
type Message = { text: string; error?: boolean; retryRead?: boolean }
type Confirmation = { title: string; description: string; action: string; danger?: boolean; confirm: () => void }

function downloadText(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 10000)
}

function App() {
  const [today, setToday] = useState(() => dateKey(new Date()))
  const [view, setView] = useState<View>('today')
  const [snapshot, setSnapshot] = useState<Snapshot>(() => readSnapshot())
  const [demo, setDemo] = useState(false)
  const [selectedDay, setSelectedDay] = useState(today)
  const [month, setMonth] = useState(today.slice(0, 7))
  const [reviewYear, setReviewYear] = useState(today.slice(0, 4))
  const [reviewMode, setReviewMode] = useState<'month' | 'year'>('month')
  const [edit, setEdit] = useState(false)
  const [message, setMessage] = useState<Message | null>(null)
  const [confirm, setConfirm] = useState<Confirmation | null>(null)
  const [importing, setImporting] = useState(false)
  const viewRef = useRef<HTMLElement>(null)
  const dayDetailRef = useRef<HTMLElement>(null)
  const importGeneration = useRef(0)

  useEffect(() => {
    const refreshDate = () => setToday(dateKey(new Date()))
    const interval = window.setInterval(refreshDate, 30_000)
    window.addEventListener('focus', refreshDate)
    document.addEventListener('visibilitychange', refreshDate)
    return () => { window.clearInterval(interval); window.removeEventListener('focus', refreshDate); document.removeEventListener('visibilitychange', refreshDate) }
  }, [])

  const visibleMonth = month > today.slice(0, 7) ? today.slice(0, 7) : month
  const visibleYear = reviewYear > today.slice(0, 4) ? today.slice(0, 4) : reviewYear
  const activeDay = view === 'today' ? today : selectedDay > today ? today : selectedDay
  const entries = demo ? demoEntries(new Date()) : snapshot.ok ? snapshot.journal.entries : []
  const current = entries.find(entry => entry.date === activeDay)
  const todayEntry = entries.find(entry => entry.date === today)
  const usable = demo || snapshot.ok

  function go(to: View, scrollToTop = true) {
    setView(to)
    setEdit(false)
    setMessage(null)
    if (to !== 'data') { importGeneration.current++; setImporting(false) }
    if (scrollToTop) {
      if (to !== view) requestAnimationFrame(() => viewRef.current?.focus({ preventScroll: true }))
      window.scrollTo(0, 0)
    }
  }

  function chooseDay(date: string, reveal = true) {
    setSelectedDay(date)
    setMonth(date.slice(0, 7))
    setReviewYear(date.slice(0, 4))
    go('calendar', !reveal)
    if (reveal) requestAnimationFrame(() => {
      dayDetailRef.current?.focus({ preventScroll: true })
      dayDetailRef.current?.scrollIntoView({ block: 'nearest' })
    })
  }

  function shiftMonth(offset: number) {
    const target = moveMonth(visibleMonth, offset)
    if (target < `${minYear}-01` || target > today.slice(0, 7)) return
    setMonth(target)
    setSelectedDay(target === today.slice(0, 7) ? today : `${target}-01`)
    setEdit(false)
    setMessage(null)
  }

  function load() {
    const result = readSnapshot()
    setSnapshot(result)
    setMessage(result.ok ? { text: '已重新读取。若有未保存内容，请核对后再提交。' } : { error: true, text: '仍无法读取本地记录，请检查浏览器权限或导出原数据。' })
  }

  function storageFailure(error: unknown) {
    setMessage(error instanceof StorageConflict
      ? { error: true, retryRead: true, text: error.message }
      : { error: true, text: '浏览器未能写入记录。请检查存储权限或容量后重试，尚未保存。' })
  }

  function commit(journal: Journal, expected: string | null, text: string): boolean {
    try { setSnapshot(saveSnapshot(journal, expected)) }
    catch (error) { storageFailure(error); return false }
    setMessage({ text })
    return true
  }

  function save(draft: EditableEntry) {
    if (demo || !snapshot.ok) return
    const now = new Date()
    if (view === 'today' && dateKey(now) !== activeDay) {
      setToday(dateKey(now))
      setMessage({ error: true, text: '跨过午夜了，请核对新日期再记录。' })
      return
    }
    let updated: Journal
    try { updated = withEntry(snapshot.journal, activeDay, draft, now) }
    catch (error) { setMessage({ error: true, text: error instanceof Error ? error.message : '记录格式不正确。' }); return }
    if (commit(updated, snapshot.raw, '已保存，天气图更新了。')) setEdit(false)
  }

  function deleteEntry() {
    if (demo || !snapshot.ok || !current) return
    const next = withoutEntry(snapshot.journal, current.date)
    const expected = snapshot.raw
    setConfirm({ title: '删除这条心情？', description: `${formatDate(current.date)}的天气、标签和备注将从这个浏览器删除。`, action: '确认删除', danger: true, confirm: () => { commit(next, expected, '已删除这条心情。') } })
  }

  function clearAll() {
    if (demo || snapshot.raw === null) return
    const expected = snapshot.raw
    setConfirm({ title: '清空这个浏览器里的记录？', description: '此操作不能撤销。已导出的备份文件不会被删除。', action: '确认清空', danger: true, confirm: () => {
      try { setSnapshot(clearSnapshot(expected)); setMessage({ text: '已清空此浏览器的心情记录。' }) }
      catch (error) { storageFailure(error) }
    } })
  }

  async function importFile(file: File) {
    if (demo || !snapshot.ok) return
    if (file.size > backupLimit) { setMessage({ error: true, text: '备份文件不能超过 8 MB。' }); return }
    const generation = ++importGeneration.current
    const expected = snapshot.raw
    setImporting(true)
    setMessage(null)
    try {
      const incoming = parseJournal(await file.text())
      if (generation !== importGeneration.current) return
      const plan = planImport(snapshot.journal, incoming)
      if (!plan.additions) { setMessage({ text: `没有可新增的记录。同日冲突 ${plan.conflicts} 条，保留本机记录。` }); return }
      setConfirm({ title: '确认恢复备份？', description: `将新增 ${plan.additions} 条。同日冲突 ${plan.conflicts} 条，保留本机记录。确认前不会写入。`, action: '确认导入', confirm: () => { commit(plan.journal, expected, `已导入 ${plan.additions} 条记录。`) } })
    } catch (error) { if (generation === importGeneration.current) setMessage({ error: true, text: error instanceof Error ? error.message : '无法读取备份。' }) }
    finally { if (generation === importGeneration.current) setImporting(false) }
  }

  function exportFile() {
    if (demo) return
    if (snapshot.ok) downloadText(JSON.stringify(snapshot.journal, null, 2), `情绪天气备份-${today}.json`)
    else if (snapshot.raw !== null) downloadText(snapshot.raw, `情绪天气原始数据-${today}.json`)
  }

  function changeDemo() {
    setDemo(!demo)
    setMonth(today.slice(0, 7))
    setSelectedDay(today)
    setReviewYear(today.slice(0, 4))
    go('today')
  }

  function renderEntry() {
    if (current && (!edit || demo)) return <EntryCard entry={current} onEdit={demo ? undefined : () => setEdit(true)} onDelete={demo ? undefined : deleteEntry}/>
    if (demo) return <div className="empty-state"><WeatherIcon weather="cloudy" size={48}/><p>示例在这天没有记录。</p></div>
    return <EntryEditor key={activeDay} date={activeDay} entry={current} onSave={save} onCancel={current ? () => { setEdit(false); setMessage(null) } : undefined}/>
  }

  return <div className="shell">
    <header className="topbar"><div className="topbar-inner">
      <button type="button" className="brand" onClick={() => go('today')}><span className="brand-mark"><WeatherIcon weather="cloudy" size={29}/></span><span><strong>情绪天气</strong><small>MOOD WEATHER</small></span></button>
      <nav aria-label="主要导航">{views.filter(item => !demo || item.id !== 'data').map(item => <button key={item.id} type="button" aria-current={view === item.id ? 'page' : undefined} onClick={() => go(item.id)}>{item.label}</button>)}</nav>
      <button className="secondary demo-button" type="button" onClick={changeDemo}>{demo ? '退出示例' : '看看示例'}</button>
    </div></header>
    <main ref={viewRef} tabIndex={-1}>
      {demo && <div className="demo-banner"><b>正在查看示例</b><span>这里是虚构的心情，不会写进你的记录。</span></div>}
      {message && <div className={`message${message.error ? ' error-message' : ''}`} role={message.error ? 'alert' : 'status'}><span>{message.text}</span>{message.retryRead && <button className="text-button" onClick={load}>重新读取本地数据</button>}</div>}
      {view === 'today' && <>
        <div className="intro"><span className="eyebrow">一份只给自己的天气记录</span><h1>今天，心里是什么天气？</h1><p>不用写一篇日记。选一种天气，留住这一刻就够了。</p></div>
        {!usable ? <div className="panel empty-state"><h2>暂时无法打开记录</h2><p>现有数据没有被覆盖。请先到「我的数据」查看原因。</p><button className="primary" onClick={() => go('data')}>打开我的数据</button></div> : <div className="today-layout">
          <section className="panel entry-panel" aria-label="记录今天">
            <div className="panel-heading"><span className="date-chip">{formatDate(today)}</span><h2>{current && !edit ? '今天的天气已记下' : current ? '编辑今天' : '给今天选一种天气'}</h2><p>{demo ? '这是一条虚构的示例记录。' : current && !edit ? '如果感受变了，随时可以回来修改。' : '没有好的或坏的天气，只选最贴近你的。'}</p></div>
            {renderEntry()}
          </section>
          <aside className="panel week-panel" data-sky={todayEntry?.weather ?? 'cloudy'} aria-label="最近 7 天的云图">
            <div className="week-heading"><span className="eyebrow">你的心情云图</span><h2>最近 7 天</h2></div>
            <SkyArt weather={todayEntry?.weather}/>
            <WeekStrip entries={entries} today={today} onDay={chooseDay}/>
            <button className="text-button week-link" onClick={() => chooseDay(today, false)}>打开完整日历 <span aria-hidden="true">→</span></button>
          </aside>
        </div>}
      </>}
      {view === 'calendar' && <>
        <div className="intro compact"><span className="eyebrow">翻一翻之前的日子</span><h1>心情日历</h1><p>点开一天，看看那时发生了什么；也可以补记过去的日子。</p></div>
        {!usable ? <div className="panel empty-state"><p>暂时无法打开本地记录。</p><button className="secondary" onClick={() => go('data')}>打开我的数据</button></div> : <div className="calendar-layout">
          <section className="panel calendar-panel"><PeriodNavigation label={formatDate(visibleMonth)} kind="月" earlier={visibleMonth > `${minYear}-01`} later={visibleMonth < today.slice(0, 7)} onEarlier={() => shiftMonth(-1)} onLater={() => shiftMonth(1)}/><MonthGrid month={visibleMonth} today={today} entries={entries} selected={activeDay} onDay={chooseDay}/></section>
          <section className="panel entry-panel" aria-label="日期详情" tabIndex={-1} ref={dayDetailRef}><div className="panel-heading"><span className="date-chip">{formatDate(activeDay)}</span><h2>{current ? (edit ? '编辑这一天' : '这一天的天气') : '这一天没有记录'}</h2>{!current && !demo && <p>如果还记得，可以留下一种天气。</p>}</div>{renderEntry()}</section>
        </div>}
      </>}
      {view === 'review' && <>
        <div className="intro compact"><span className="eyebrow">回望，而不是打分</span><h1>我的天气回顾</h1><p>看一看记录过的日子，按月份和年份回到那时的自己。</p></div>
        {usable ? <Review entries={entries} today={today} month={visibleMonth} year={visibleYear} mode={reviewMode} onMode={setReviewMode} onMonth={shiftMonth} onYear={offset => setReviewYear(String(Number(visibleYear) + offset))} onDay={chooseDay} onToday={demo ? undefined : () => go('today')}/> : <div className="panel empty-state"><p>暂时无法打开本地记录。</p><button className="secondary" onClick={() => go('data')}>打开我的数据</button></div>}
      </>}
      {view === 'data' && <><div className="intro compact"><span className="eyebrow">备份与隐私</span><h1>我的数据</h1><p>决定什么时候备份、恢复，或删除你的记录。</p></div><DataSettings snapshot={snapshot} today={today} busy={importing} onExport={exportFile} onImport={importFile} onClear={clearAll} onReload={load}/></>}
      <footer><span>情绪天气 · {todayEntry ? `今天：${weatherInfo(todayEntry.weather).name}` : '每种天气都可以被记下'}</span><span>免注册 · 记录仅存此浏览器</span></footer>
    </main>
    {confirm && <ConfirmDialog {...confirm} onConfirm={() => { setConfirm(null); confirm.confirm() }} onCancel={() => setConfirm(null)}/>}
  </div>
}

createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>)
