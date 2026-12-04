import { useEffect, useRef, type ChangeEvent } from 'react'
import { periodStats } from '../domain/journal'
import type { Snapshot } from '../data/storage'

export function ConfirmDialog({ title, description, action, danger, onConfirm, onCancel }: { title: string; description: string; action: string; danger?: boolean; onConfirm: () => void; onCancel: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => { if (dialog?.open) dialog.close() }
  }, [])
  return <dialog ref={ref} aria-labelledby="confirmation-heading" aria-describedby="confirmation-text" onCancel={event => { event.preventDefault(); onCancel() }}>
    <h2 id="confirmation-heading">{title}</h2><p id="confirmation-text">{description}</p>
    <div className="form-actions"><button className="secondary" autoFocus onClick={onCancel}>取消</button><button className={danger ? 'danger-button' : 'primary'} onClick={onConfirm}>{action}</button></div>
  </dialog>
}

export function DataSettings({ snapshot, today, busy, onExport, onImport, onClear, onReload }: {
  snapshot: Snapshot; today: string; busy: boolean; onExport: () => void; onImport: (file: File) => void; onClear: () => void; onReload: () => void;
}) {
  function pick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) onImport(file)
  }
  const count = snapshot.ok ? snapshot.journal.entries.length : null
  const year = today.slice(0, 4)
  const thisYear = snapshot.ok ? periodStats(snapshot.journal.entries, year, today).total : null
  return <>
    {snapshot.ok && <div className="privacy-strip"><span className="privacy-badge" aria-hidden="true">◇</span><div><b>你的心情，留在你的浏览器。</b><p>不用账号，不上传记录。清浏览器数据、换浏览器或设备、结束无痕会话都可能丢失记录，请先备份。浏览器里的记录和备份文件都不是加密保险箱。</p></div></div>}
    {!snapshot.ok && <div className="privacy-strip"><span className="privacy-badge" aria-hidden="true">!</span><div><b>{snapshot.reason === 'invalid' ? '检测到无法读取的本地数据' : '浏览器不允许读取本地记录'}</b><p>{snapshot.reason === 'invalid' ? '不会自动覆盖原数据。请先保存原始文件，再考虑清空或恢复已有备份。' : '请确认浏览器允许这个站点使用本地存储，然后重试。'}</p><button className="text-button" onClick={onReload}>重新读取本地数据</button></div></div>}
    <section className="panel settings-list" aria-label="本地数据管理">
      <div className="setting-row"><div><h2>{!snapshot.ok && snapshot.reason === 'invalid' ? '导出原始数据' : '导出备份'}</h2><p>{count === null ? '原始文件可能含私人信息。' : `本浏览器共 ${count} 条记录，今年截至今天 ${thisYear} 条；备份包含完整原文。`}</p></div><button className="secondary" onClick={onExport} disabled={!snapshot.ok && snapshot.raw === null}>{snapshot.ok ? '导出 JSON' : '导出原文件'}</button></div>
      <div className="setting-row"><div><h2>恢复备份</h2><p>选择 JSON 后会先显示新增与冲突；同一天保留本机记录。</p></div><label className={`secondary file-button${!snapshot.ok || busy ? ' is-disabled' : ''}`}><input type="file" accept=".json,application/json" aria-label="选择备份 JSON" disabled={!snapshot.ok || busy} onChange={pick}/><span>{busy ? '读取中…' : '选择备份'}</span></label></div>
      <div className="setting-row"><div><h2>清空本地记录</h2><p>只作用于当前浏览器，已经下载的文件不受影响。</p></div><button className="secondary danger-text" disabled={snapshot.raw === null} onClick={onClear}>清空记录</button></div>
    </section>
  </>
}
