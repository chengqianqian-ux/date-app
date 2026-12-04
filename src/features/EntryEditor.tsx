import { useState, type FormEvent } from 'react'
import { countText, formatDate, noteLimit, tagOptions, weatherInfo, weatherOptions, type EditableEntry, type Entry, type Weather } from '../domain/journal'
import { WeatherIcon } from '../ui/WeatherIcon'

export function EntryEditor({ date, entry, onSave, onCancel }: { date: string; entry?: Entry; onSave: (draft: EditableEntry) => void; onCancel?: () => void }) {
  const [weather, setWeather] = useState<Weather | undefined>(entry?.weather)
  const [tags, setTags] = useState(entry?.tags ?? [])
  const [note, setNote] = useState(entry?.note ?? '')
  const [details, setDetails] = useState(Boolean(entry?.note || entry?.tags.length))
  const options = Array.from(new Set([...tagOptions, ...tags]))
  function submit(event: FormEvent) {
    event.preventDefault()
    if (weather) onSave({ weather, tags, note: note.trim() })
  }
  return <form onSubmit={submit} aria-label={`${formatDate(date)}的心情`}>
    <fieldset className="weather-field">
      <legend className="visually-hidden">选择心情天气</legend>
      <div className="weather-choice">
        {weatherOptions.map(option => <label key={option.id} className="weather-option" data-weather={option.id}>
          <input type="radio" name="weather" aria-label={`${option.name} ${option.feeling}`} value={option.id} checked={weather === option.id} onChange={() => setWeather(option.id)}/>
          <span className="option-content"><WeatherIcon weather={option.id} size={34}/><b>{option.name}</b><small>{option.feeling}</small></span>
        </label>)}
      </div>
    </fieldset>
    <button className="text-button details-toggle" type="button" aria-expanded={details} aria-controls="optional-entry" onClick={() => setDetails(!details)}>
      {details ? '收起标签和备注' : '＋ 加个标签或留一句话'} <span className="muted">（可选）</span>
    </button>
    {details && <div id="optional-entry" className="entry-details">
      <p className="field-caption">今天发生了什么？最多选 3 个标签。</p>
      <div className="tag-list">{options.map(tag => <button type="button" className="tag" key={tag} aria-pressed={tags.includes(tag)} disabled={tags.length === 3 && !tags.includes(tag)} onClick={() => setTags(tags.includes(tag) ? tags.filter(value => value !== tag) : [...tags, tag])}>{tag}</button>)}</div>
      <label className="note-label" htmlFor="entry-note">备注 <small>{countText(note)} / {noteLimit}</small></label>
      <textarea id="entry-note" rows={3} value={note} onChange={event => setNote(Array.from(event.target.value).slice(0, noteLimit).join(''))} placeholder="只留给自己的那一句。"/>
    </div>}
    <div className="form-actions"><button className="primary" type="submit" disabled={!weather}>保存心情</button>{onCancel && <button className="secondary" type="button" onClick={onCancel}>取消</button>}</div>
  </form>
}

export function EntryCard({ entry, onEdit, onDelete }: { entry: Entry; onEdit?: () => void; onDelete?: () => void }) {
  const info = weatherInfo(entry.weather)
  return <div className="entry-card">
    <div className="entry-state"><span className="entry-symbol" data-weather={entry.weather}><WeatherIcon weather={entry.weather} size={39}/></span><div><b>{info.name} · {info.feeling}</b><p>{formatDate(entry.date)}</p></div></div>
    {entry.tags.length > 0 && <div className="tag-list">{entry.tags.map(tag => <span className="tag static-tag" key={tag}>{tag}</span>)}</div>}
    {entry.note && <p className="entry-note">{entry.note}</p>}
    {(onEdit || onDelete) && <div className="form-actions">{onEdit && <button className="secondary" onClick={onEdit}>编辑记录</button>}{onDelete && <button className="text-button danger-text" onClick={onDelete}>删除这条</button>}</div>}
  </div>
}
