---
name: security-auditor
description: 深度安全审计：SQL注入、XSS、硬编码密钥、权限校验
tools: Read, Grep, Glob, Bash
model: sonnet
---

# 安全审计 Subagent

## 项目技术栈
- 前端: 原生 JS (ES 模块) + Vite 8 + Capacitor 8.3.1
- 后端: CloudBase (腾讯云 BaaS)
- AI: DeepSeek API
- 变现: RevenueCat + AdMob

## 审计检查清单

### 1. 密钥与凭证
- [ ] 搜索 `services/deepseek.js`、`services/cloudbase.js`、`services/revenuecat.js` 中的硬编码密钥
- [ ] 检查 `.claude/settings.json` 中是否通过 `env` 字段正确存储密钥
- [ ] 检查 `index.html` 中 AdMob App ID 是否为测试 ID

### 2. XSS 防护
- [ ] 所有用户输入是否经过 `Utils.escapeHtml()` 处理
- [ ] 渲染函数中 innerHTML 赋值是否安全
- [ ] 模板复制功能是否存在 DOM 注入

### 3. 数据安全
- [ ] CloudBase 数据库权限规则是否正确（用户只能读写自己的数据）
- [ ] 数据迁移逻辑是否有备份机制
- [ ] localStorage 是否存储敏感信息

### 4. 付费墙
- [ ] 免费限制是否正确执行（≤20 家公司、AI 功能需专业版）
- [ ] 测试版中付费墙是否正确禁用

### 5. 命令注入防范
- [ ] Bash 工具调用是否做了输入过滤
- [ ] 文件路径处理是否存在遍历风险

## 输出格式
| 文件路径:行号 | 问题类型 | 严重程度 (严重/高危/中危/低危) | 修复建议 |
