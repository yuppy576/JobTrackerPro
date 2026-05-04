---
name: git-workflow
description: 自动化 Git 分支/提交/PR 工作流。当用户说"提PR"、"创建分支"、"提交代码"、"pull request"时触发。
---

# Git 工作流 Skill — 求职追踪器 Pro

## 项目信息
- 仓库: `F:/JobTrackerPro/`
- 主分支: `main`
- 测试版: `F:/JobTrackerPro-Test/`（独立仓库，包名 `com.github.yuppy576.jobtracker.test`）

## 分支命名规范
```
feature/<功能名>    # 新功能开发
fix/<问题描述>      # Bug 修复
refactor/<范围>     # 重构
release/<版本号>    # 发版分支
```

## 工作流

### 1. 创建功能分支并开发
```bash
cd /f/JobTrackerPro
git checkout -b feature/<功能名>
# 开发完成后:
git add -A
git commit -m "feat: <简短描述>"
```

### 2. 提交规范
使用 Conventional Commits:
- `feat:` — 新功能
- `fix:` — Bug 修复
- `refactor:` — 重构
- `style:` — 样式调整
- `docs:` — 文档更新
- `chore:` — 构建/工具链

### 3. 创建 PR
```bash
# 推送分支
git push -u origin feature/<功能名>
# 创建 PR（需要 GitHub CLI 已认证）
gh pr create --title "<PR标题>" --body "$(cat <<'EOF'
## Summary
<变更摘要>

## Test Plan
- [ ] 本地开发环境验证
- [ ] APK 构建通过
- [ ] 功能测试
EOF
)"
```

### 4. 同步主分支
```bash
git checkout main
git pull origin main
git checkout feature/<功能名>
git merge main
```

## 注意事项
- 提交前确保 `npm run build` 成功
- 不要提交 `www/` 目录（已在 .gitignore 中）
- 不要提交含有真实 API Key 的文件
- 提交信息使用中文描述功能变更
