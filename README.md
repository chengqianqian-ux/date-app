# 情绪天气

一份私人的心情日历。选一种天气就能保存；也可以加标签或写一句话。在最近 7 天、月历、月报和年报里回看记录。网页不要求注册，不使用后端、分析 SDK 或外部资源。示例使用明确标记的虚构数据。

## 本地运行

需要 Node.js 22.12 或更新的受支持版本，和 npm。

```sh
npm ci
npm run dev
```

按终端提示打开本机地址。不要直接双击源代码里的 `index.html`；浏览器需要从 HTTP 或 HTTPS 加载模块。

## 验证和构建

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm run preview
```

`dist/` 是可发布的静态文件。应用仅使用页内导航和相对资源，能部署在域名根目录或带末尾斜线的子目录（如 `/mood-weather/`）。

## 发布给别人

### GitHub Pages

1. 将项目源码放在你有权管理的个人仓库。不要上传 `.tooling/`、`node_modules/`、本地备份或真实日记。仓库是否公开由你决定；私有仓库使用 Pages 取决于账号套餐和仓库策略。
2. 在仓库 **Settings → Pages → Build and deployment → Source** 中选择 **GitHub Actions**。CI 会验证每次改动，但不会自动发布。
3. 在默认分支打开 **Actions → Verify and publish → Run workflow**。验证通过后发布 `dist/`；地址会出现在部署步骤和 Pages 设置里。
4. 用无痕窗口打开发布地址验证无需访客登录。请用虚构记录测试保存和刷新，不要把个人笔记放进仓库或分享链接。

若不想公开源码且现有套餐不支持私有仓库 Pages，也可以在支持公开静态站点的托管服务上只部署 `dist/`。托管环境必须允许页面访问 `localStorage`；仅能在禁止该能力的沙箱里预览的平台不适合。

## 数据与隐私

- 心情、标签和备注只保存在当前浏览器的 `localStorage`。公开的是网页，不是你的记录。共同使用同一台设备和浏览器时，不要把它当作加密应用。
- 正式构建的 CSP 禁止页面发起连接请求；发布平台仍可能有正常的静态页面访问日志，但应用不会提交日记内容。
- 更换浏览器、域名或设备，使用无痕窗口，或清理站点存储前，请主动导出 JSON。备份包含原始备注，请妥善保管。导入默认保留已有的同日记录。
- 仅统计有记录的日期；未记录不当作某种天气。不提供情绪诊断、因果结论或天气预测。

## 目录

`src/domain`：天气分类、日期、统计、验证和示例。`src/data`：浏览器存储及写入保护。`src/features`：记录、回顾和数据管理。`tests`、`e2e`：单元测试和浏览器验收。
