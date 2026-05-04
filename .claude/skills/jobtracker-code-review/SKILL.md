---
name: jobtracker-code-review
description: 按求职追踪器 Pro 项目标准审查代码。检查安全、性能、模块化。
---

# 代码审查 Skill — 求职追踪器 Pro

## 项目技术栈
- 前端: 原生 JS (ES 模块) + Vite 8
- 框架: Capacitor 8.3.1
- 后端: CloudBase (腾讯云 BaaS)
- AI: DeepSeek API

## 审查检查清单

### 1. 安全
- [ ] 无硬编码的 API Key 或 Token（检查 `services/deepseek.js`、`services/cloudbase.js`）
- [ ] 用户输入经过 `Utils.escapeHtml()` 处理（防止 XSS）
- [ ] 无 SQL 注入风险（使用 CloudBase SDK，非原始 SQL）
- [ ] `revenuecat.js` 中 API Key 使用占位符 `rc_placeholder_google_api_key`

### 2. 模块化
- [ ] 新功能放在 `modules/` 对应子目录（actions/services/ui）
- [ ] 导入路径使用相对路径（`../state.js`、`../utils.js`）
- [ ] 不直接在 `index.html` 中写大量 JS 逻辑

### 3. 数据完整性
- [ ] 修改公司数据后调用 `Data.saveCompanies()`
- [ ] 修改话术后调用 `Data.saveTemplates()`
- [ ] 涉及云同步时检查 `State.syncEnabled`

### 4. 付费墙
- [ ] 新专业版功能需要 `PaywallUI.checkPremium('功能名')` 检查
- [ ] 测试版中付费墙已禁用（`paywall.js` 直接返回）

### 5. 性能
- [ ] 避免在 render 循环中进行 localStorage 写入
- [ ] 搜索/过滤使用 `Utils.debounce()`
- [ ] 大量数据时考虑分页（当前无分页，后续优化）

### 6. Android 兼容
- [ ] Capacitor 插件调用前检查 `typeof Capacitor !== 'undefined'`
- [ ] 文件路径使用 Capacitor Filesystem API，不用 Web File API

## 输出格式
以 Markdown 表格输出：
| 文件路径 | 问题类型 | 严重程度 | 修复建议 |
|----------|----------|----------|----------|
