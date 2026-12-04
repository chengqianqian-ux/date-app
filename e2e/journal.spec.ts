import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

const now = new Date('2026-03-04T04:00:00.000Z')
const today = '2026年3月4日'
const sample = (date: string, note = '一条虚构记录') => ({ date, weather: 'breeze', tags: ['户外'], note, updatedAt: now.toISOString() })
const file = (entries: ReturnType<typeof sample>[]) => ({ name: 'test.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ schemaVersion: 1, entries })) })

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(now)
  await page.goto('./')
})

test('手机端写入、刷新、按日期找回；记录和备注不触发网络请求', async ({ page }) => {
  const note = '<b>虚构测试</b> WEATHER_CHECK_839'
  const requests: string[] = []
  const errors: string[] = []
  page.on('request', request => requests.push(request.url()))
  page.on('pageerror', error => errors.push(error.message))
  await expect(page.getByRole('button', { name: '保存心情' })).toBeDisabled()
  await page.getByRole('radio', { name: '晴 愉快', exact: true }).check()
  await page.getByRole('button', { name: /加个标签/ }).click()
  await page.getByRole('button', { name: '户外', exact: true }).click()
  await page.getByLabel(/^备注/).fill(note)
  await page.getByRole('button', { name: '保存心情' }).click()
  await expect(page.getByRole('status')).toHaveText('已保存，天气图更新了。')
  await expect(page.getByText(note, { exact: true })).toBeVisible()
  await expect(page.locator('.entry-note b')).toHaveCount(0)
  expect(requests).toEqual([])
  expect(errors).toEqual([])
  await page.reload()
  await expect(page.getByText('今天的天气已记下')).toBeVisible()
  await page.getByRole('button', { name: '回顾', exact: true }).click()
  await expect(page.getByText('记录了 1 天')).toBeVisible()
  await expect(page.getByText(/最常选的是/)).toHaveCount(0)
  await page.getByRole('button', { name: '看年报' }).click()
  await expect(page.getByRole('button', { name: /2026年4月.*打开日历/ })).toHaveCount(0)
  await page.getByRole('button', { name: /2026年3月，记录 1 天/ }).click()
  await expect(page.getByText(note, { exact: true })).toBeVisible()
  await page.getByRole('button', { name: '编辑记录' }).click()
  await page.getByRole('radio', { name: '雨 低落', exact: true }).check()
  await page.getByRole('button', { name: '保存心情' }).click()
  await expect(page.getByRole('button', { name: `${today}，雨` })).toBeVisible()
  await expect(page.getByRole('button', { name: '2026年3月5日，未到这天' })).toBeDisabled()
  await page.getByRole('button', { name: '删除这条' }).click()
  await page.getByRole('button', { name: '确认删除' }).click()
  await expect(page.getByRole('button', { name: `${today}，未记录` })).toBeVisible()
})

test('备份先预览，取消不写入，冲突保留本地，导出后能在另一个浏览器恢复', async ({ page, browser }) => {
  await page.getByRole('radio', { name: '晴 愉快', exact: true }).check()
  await page.getByRole('button', { name: '保存心情' }).click()
  await page.getByRole('button', { name: '我的数据' }).click()
  const input = page.getByLabel('选择备份 JSON')
  await input.setInputFiles(file([sample('2026-03-04'), sample('2026-03-04')]))
  await expect(page.getByRole('alert')).toContainText('重复日期')
  await input.setInputFiles(file([sample('2026-03-04', '不应覆盖'), sample('2026-03-02')]))
  await expect(page.getByRole('dialog')).toContainText('新增 1 条。同日冲突 1 条')
  await page.getByRole('button', { name: '取消', exact: true }).click()
  await expect(page.getByText(/本浏览器共 1 条/)).toBeVisible()
  await input.setInputFiles(file([sample('2026-03-04', '不应覆盖'), sample('2026-03-02')]))
  await page.getByRole('button', { name: '确认导入' }).click()
  await expect(page.getByText(/本浏览器共 2 条/)).toBeVisible()
  const download = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '导出 JSON' }).click()]).then(([result]) => result)
  expect(download.suggestedFilename()).toContain('2026-03-04.json')
  const buffer = await readFile((await download.path())!)
  const backup = JSON.parse(buffer.toString())
  expect(backup.entries.map((entry: { date: string; weather: string }) => [entry.date, entry.weather])).toEqual([['2026-03-02', 'breeze'], ['2026-03-04', 'sunny']])
  const other = await browser.newContext({ timezoneId: 'Asia/Shanghai' })
  try {
    const cleanPage = await other.newPage()
    await cleanPage.clock.setFixedTime(now)
    await cleanPage.goto(page.url())
    await expect(cleanPage.getByText('给今天选一种天气')).toBeVisible()
    await cleanPage.getByRole('button', { name: '我的数据' }).click()
    await cleanPage.getByLabel('选择备份 JSON').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer })
    await cleanPage.getByRole('button', { name: '确认导入' }).click()
    await expect(cleanPage.getByText(/本浏览器共 2 条/)).toBeVisible()
  } finally { await other.close() }
  await page.getByRole('button', { name: '清空记录' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByRole('button', { name: '确认清空' }).click()
  await expect(page.getByText(/本浏览器共 0 条/)).toBeVisible()
})

test('示例不写入，360px 无横向滚动且键盘可记录', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await expect.poll(() => page.locator('html').evaluate(root => root.scrollWidth <= root.clientWidth)).toBe(true)
  await page.getByRole('button', { name: '看看示例' }).click()
  await expect(page.getByText('正在查看示例')).toBeVisible()
  await expect(page.getByText('晚饭后绕公园走了一圈，风刚好。')).toBeVisible()
  await page.getByRole('button', { name: '退出示例' }).click()
  await expect(page.getByText('给今天选一种天气')).toBeVisible()
  const sunny = page.getByRole('radio', { name: '晴 愉快', exact: true })
  await sunny.focus()
  await sunny.press('Space')
  await expect(sunny).toBeChecked()
  await page.getByRole('button', { name: '保存心情' }).press('Enter')
  await expect(page.getByRole('status')).toContainText('已保存')
})

test('模拟存储写入失败时保留输入，恢复后才显示保存成功', async ({ page }) => {
  await page.addInitScript(() => {
    let writes = 0
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key === 'mood-weather:journal' && writes++ === 0) throw new DOMException('quota', 'QuotaExceededError')
      return original.call(this, key, value)
    }
  })
  await page.reload()
  await page.getByRole('radio', { name: '微风 平静', exact: true }).check()
  await page.getByRole('button', { name: /加个标签/ }).click()
  await page.getByLabel(/^备注/).fill('输入应该保留')
  await page.getByRole('button', { name: '保存心情' }).click()
  await expect(page.getByRole('alert')).toContainText('尚未保存')
  await expect(page.getByLabel(/^备注/)).toHaveValue('输入应该保留')
  await expect(page.getByRole('status')).toHaveCount(0)
  await page.getByRole('button', { name: '保存心情' }).click()
  await expect(page.getByRole('status')).toContainText('已保存')
})
