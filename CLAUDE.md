# 求职追踪器 Pro — 架构文档

> **最后更新**: 2026-05-04
> **当前阶段**: Phase 1 ✅ → Phase 2 ✅ → Phase 3 ✅ → Phase 4 ✅ → Phase 5 ✅ → Phase 6 ✅ → Phase 7 ✅ → Phase 8 ✅
> **APK**: `android/app/build/outputs/apk/debug/app-debug.apk` (9.4 MB, 已验证可构建)

---

## 一、项目概览

将求职投递追踪工具从纯前端 localStorage 单文件应用，升级为支持云同步、多设备、简历管理、面试日历、AI 的商业化 Android App。

```
技术栈: Capacitor 8.3.1 + Vite 8 + 原生 JS (ES 模块)
后端:   腾讯云 CloudBase (国内 BaaS)
AI:     DeepSeek API (通过 CloudBase 云函数代理)
变现:   免费 + AdMob 广告 + ¥68 一次性买断 (RevenueCat)
构建:   Vite → www/ → Capacitor → Android APK
```

## 二、项目目录结构

```
F:/JobTrackerPro/
│
├── package.json              # 所有 npm 依赖
├── vite.config.js            # Vite 配置 (root=src, outDir=../www)
├── capacitor.config.json     # appId: com.github.yuppy576.jobtracker, webDir: www
│
├── src/                      # 源代码目录 (Vite 入口)
│   ├── index.html            # HTML shell (~180行)，含所有 UI 骨架
│   ├── app.js                # JS 入口，导入所有模块，绑定事件，初始化
│   │
│   ├── styles/
│   │   ├── themes.css        # CSS 变量：dark/light 两套主题
│   │   ├── base.css          # 核心样式：布局、表格、模态框、toast、图表等
│   │   └── components.css    # 新组件样式：auth、sync、paywall、calendar、file、skeleton
│   │
│   └── modules/
│       ├── utils.js           # 工具函数 (escapeHtml, randomId, debounce, sanitizeCompany 等)
│       ├── state.js           # 全局状态 + undo stack + 权限标记
│       ├── data.js            # localStorage 读写 + 默认示例数据 (10家公司, 9个话术)
│       │
│       ├── services/          # 外部服务封装
│       │   ├── cloudbase.js   # CloudBase SDK 初始化 (Phase 2)
│       │   ├── leancloud.js   # LeanCloud SDK (兼容占位)
│       │   ├── auth.js        # 认证服务：邮箱/游客/OAuth (Phase 2)
│       │   ├── sync.js        # SyncEngine — 实时监听 + CRUD + 冲突解决 (Phase 2)
│       │   ├── migration.js   # localStorage → CloudBase 数据迁移 (Phase 2)
│       │   ├── resume.js      # 简历文件服务 — Camera + Filesystem (Phase 3)
│       │   ├── revenuecat.js  # RevenueCat 付费服务 (Phase 4)
│       │   ├── ads.js         # AdMob 广告服务 (Phase 4)
│       │   ├── deepseek.js    # DeepSeek AI 服务 (Phase 6)
│       │   └── notifications.js # 本地通知 — 面试/跟进/日报 (Phase 7)
│       │
│       ├── ui/                # UI 组件
│       │   ├── renderer.js    # 核心渲染：统计卡片、公司表格/卡片、模板列表、待办、分析
│       │   ├── modal.js       # 模态框管理器: showInput / showConfirm / showDetail
│       │   ├── toast.js       # Toast 消息系统
│       │   └── commandPalette.js  # Ctrl+K 命令面板
│       │
│       └── actions/           # 业务逻辑
│           ├── companies.js   # 公司 CRUD + 状态流转 + 详情页 + 沟通记录
│           ├── templates.js   # 话术 CRUD + 复制
│           ├── tasks.js       # 自定义任务 CRUD
│           └── exportImport.js # 导出/导入/重置/重命名/每日目标/关键词/撤销
│
├── www/                      # Vite 构建输出 (gitignore, 每次 build 清空)
│
├── android/                  # Capacitor 生成的 Android 工程
│   ├── build.gradle          # 根: AGP 8.9.1, subprojects 仓库
│   ├── settings.gradle       # 模块声明 + capacitor.settings.gradle
│   ├── gradle.properties     # JVM 参数
│   ├── local.properties      # sdk.dir 指向 Android SDK (已创建)
│   ├── gradle/wrapper/       # Gradle 8.14.3
│   └── app/
│       ├── build.gradle      # compileSdk 36, targetSdk 36, minSdk 24, Java 21
│       ├── capacitor.build.gradle  # 自动生成，插件依赖注入点
│       └── src/main/
│           ├── AndroidManifest.xml  # INTERNET + 各插件权限
│           ├── java/.../MainActivity.java  # 空 BridgeActivity
│           ├── assets/        # www → public 的同步目标
│           └── res/           # 图标、样式、FileProvider XML
│
├── node_modules/             # 23 个包
└── cloud/                    # LeanCloud 云引擎代码 (Phase 6 创建)
```

## 三、数据模型

### 3.1 Company (20+ 字段)

```javascript
{
  id: "c1a2b3c4",              // UUID 前缀 'c'
  companyName: "星辰科技",       // 必填
  jobTitle: "产品经理",          // 必填
  city: "北京",
  salaryRange: "18-25K",
  priority: "第一梯队",          // enum: 第一/第二/第三梯队
  status: "沟通中",              // enum: 10 种状态 (见状态机)
  tags: "产品,AI",
  channel: "Boss直聘",          // enum: Boss直聘/官网/猎头/内推/其他
  jobUrl: "https://...",
  hrName: "张经理",
  hrPhone: "",
  hrEmail: "",
  interviewDate: "",            // YYYY-MM-DD
  interviewTime: "",            // HH:MM
  createdAt: "2026-04-28",     // YYYY-MM-DD
  lastActionDate: "2026-04-30",
  nextActionDate: "2026-05-04", // null 表示无需跟进
  communications: [             // Phase 1 添加了 UUID
    { id: "comm_xxx", date: "2026-04-28", type: "投递", note: "Boss投递" }
  ],
  linkedTemplateIds: ["t1","t3"],
  resumeIds: [],                // Phase 3 启用
  updatedAt: "2026-05-02T10:00:00Z"  // Phase 1 新增
}
```

### 3.2 状态流转机

```
待投递 → 已投递-未读 → 已读-未回 → 沟通中 → 已转技术 → 待面试 → 面试完成 → 拿offer
                                                      ↓              ↓
                                                   已拒绝          已放弃
```

每个状态对应跟进策略：
- 已投递-未读: 3天后发送礼貌追问
- 已读-未回: 3天后电话或再次追问
- 沟通中: 2天后主动询问进展
- 已转技术: 5天后跟进评审进度
- 待面试: 保持面试日期
- 面试完成: 3天后发送感谢信

### 3.3 Template

```javascript
{ id: "t1", scene: "主动投递招呼语（通用版）", content: "您好，我看到贵司...", updatedAt: "..." }
```

默认 9 个话术模板：投递招呼/技术定制/礼貌追问/电话破冰/薪资谈判/面试感谢/总机转HR/薪资回复/拒绝Offer

### 3.4 ManualTask

```javascript
{ id: "mt_xxx", text: "更新简历", completed: false, createdAt: "...", updatedAt: "..." }
```

### 3.5 State 对象额外字段

```javascript
{
  dailyGoal: 5,            // 每日投递目标
  appTitle: "📋 求职追踪器 Pro",
  theme: "dark",           // 'dark' | 'light'
  currentUser: null,       // Phase 2: { id, type, trialEnd }
  isPremium: false,        // Phase 4: 是否付费
  syncEnabled: false,      // Phase 2: 云同步开关
  undoStack: [],           // 最多 20 个快照
}
```

### 3.6 localStorage 键名

| Key | 内容 |
|-----|------|
| `job_tracker_pro_v1` | 公司数组 JSON |
| `job_tracker_pro_templates_v1` | 话术数组 JSON |
| `job_tracker_pro_keywords_v1` | {P0,P1,P2} JSON |
| `job_tracker_pro_tasks_v1` | 任务数组 JSON |
| `app_title_pro_v1` | 标题字符串 |
| `job_tracker_daily_goal` | 数字字符串 |
| `job_tracker_theme` | 'dark'/'light' |

## 四、模块依赖图

```
app.js (入口)
├── modules/utils.js          [纯函数，无依赖]
├── modules/state.js          → utils
├── modules/data.js           → utils, state, toast
├── modules/services/
│   ├── leancloud.js          [独立，动态 import]
│   ├── auth.js               → state, data, renderer, toast
│   ├── migration.js          → state, data, utils, leancloud
│   ├── sync.js               → state, cloudbase, data
│   ├── resume.js             [独立，Capacitor Camera/Filesystem]
│   ├── revenuecat.js         → state, toast
│   ├── ads.js                → state
│   ├── deepseek.js           → state
│   └── notifications.js      → state, toast [Capacitor LocalNotifications]
├── modules/ui/
│   ├── toast.js              → utils
│   ├── modal.js              [独立，DOM 操作]
│   ├── commandPalette.js     → utils
│   ├── renderer.js           → state, utils
│   └── paywall.js            → state, revenuecat, toast
└── modules/actions/
    ├── companies.js           → state, utils, data, toast, modal, renderer, sync, notifications, resumes
    ├── templates.js           → state, utils, data, toast, modal, renderer
    ├── tasks.js               → state, utils, data, toast, renderer
    ├── resumes.js             → state, data, resume, toast, renderer
    └── exportImport.js        → state, data, utils, toast, modal, renderer
```

## 五、npm 依赖 (23 个包)

### 生产依赖
| 包 | 版本 | 用途 |
|----|------|------|
| @capacitor/android | 8.3.1 | Android 运行时 |
| @capacitor/cli | 8.3.1 | CLI 工具 (cap sync/open) |
| @capacitor/app | 8.1.0 | 返回键监听、App 状态 |
| @capacitor/camera | 8.2.0 | 拍照/相册选择 (Phase 3) |
| @capacitor/filesystem | 8.1.2 | 文件系统读写 (Phase 3) |
| @capacitor/local-notifications | 8.0.2 | 本地通知 — 面试提醒/跟进/日报 (Phase 7) |
| @capacitor/preferences | 8.0.1 | 更可靠的 KV 存储 |
| @capacitor/share | 8.0.1 | 系统分享面板 |
| @cloudbase/js-sdk | ^2.x | 腾讯云 CloudBase SDK (Phase 2) |
| date-fns | 4.1.0 | 日期处理 |
| uuid | 14.0.0 | UUID 生成 |

### 开发依赖
| 包 | 版本 | 用途 |
|----|------|------|
| vite | 8.0.10 | 构建工具 |

## 六、Android 构建配置

```
compileSdk: 36
targetSdk:  36
minSdk:     24 (Android 7.0)
Java:       21 (source + target)
AGP:        8.9.1
Gradle:     8.14.3 (services.gradle.org)
```

已安装的 Capacitor 插件模块 (6个):
- `:capacitor-android` (核心)
- `:capacitor-app`, `:capacitor-camera`, `:capacitor-filesystem`
- `:capacitor-local-notifications`, `:capacitor-preferences`, `:capacitor-share`
- `:capacitor-cordova-android-plugins` (兼容桥，空)

AndroidManifest 权限:
```xml
<uses-permission android:name="android.permission.INTERNET" />
<!-- Camera 插件自动添加: CAMERA, READ_MEDIA_IMAGES, READ_EXTERNAL_STORAGE -->
```

## 七、Phase 1 已完成清单

- [x] Vite 项目结构搭建
- [x] 单文件拆分 → 20 个 ES 模块
- [x] CSS 主题系统 (dark/light)
- [x] 所有原始功能保留 (CRUD/状态流转/话术/待办/分析/导入导出/撤销/命令面板)
- [x] communications[] 添加 UUID 字段
- [x] 新增 resumeIds[] 和 updatedAt 字段
- [x] 6 个 Capacitor 插件安装并同步
- [x] APK 构建通过 (9.4 MB debug)
- [x] Auth UI 框架 (自动游客登录，Phase 2 接入 LeanCloud)
- [x] 同步状态指示器 (当前显示离线模式)
- [x] 主题切换按钮
- [x] LeanCloud 初始化占位 + 数据迁移逻辑占位

## 八、Phase 2 完成清单 — 云同步引擎 (CloudBase)

- [x] `cloudbase.js` — CloudBase SDK 初始化 (env ID: 需用户配置)
- [x] `auth.js` — 邮箱注册/登录/游客登录/密码重置/登出
- [x] `sync.js` — SyncEngine: start/stop, CRUD, 实时监听 (companies/templates/tasks/resumes)
- [x] `migration.js` — localStorage → CloudBase 数据迁移 + 24h 备份
- [x] `app.js` — AuthUI 完整接入，CloudBase init + auth state listener
- [x] `companies.js` — SyncEngine.saveCompany/deleteCompany 已接入
- [x] `templates.js` — SyncEngine.saveTemplate/deleteTemplate 已接入
- [x] `tasks.js` — SyncEngine.saveTask/deleteTask 已接入

## 九、Phase 3 完成清单 — 简历管理

- [x] `State.resumes[]` — 简历元数据数组 `{ id, fileName, fileType, companyId, fileSize, createdAt, filesystemUri, inlineData }`
- [x] `data.js` — `RESUME_KEY`, `loadResumes()`, `saveResumes()`，`saveAll()` 已包含
- [x] `services/resume.js` — ResumeService: takePhoto/pickFile/getFileData/deleteResume，Capacitor Camera + Filesystem + web fallback (IndexedDB)
- [x] `actions/resumes.js` — ResumeActions: uploadResume/viewResume/deleteResume/renderResumeList
- [x] `sync.js` — saveResume/deleteResume + resumes 集合监听
- [x] `companies.js` — openDetail() 简历区域从纯文本升级为完整 UI（上传/查看/删除）
- [x] `app.js` — ResumeActions 已导入并暴露到 window.AppActions
- [x] `index.html` — hidden file input `#resumeFileInput`
- [x] `components.css` — .resume-grid / .resume-card 样式

## 十、Phase 4 完成清单 — 付费系统

- [x] `npm install @revenuecat/purchases-capacitor` — RevenueCat Capacitor 插件
- [x] `services/revenuecat.js` — RevenueCatService: init/purchase/restore/loadPersisted
- [x] `services/ads.js` — AdService: init/showBanner/hideAds/showInterstitial/trackAction (AdMob SDK)
- [x] `ui/paywall.js` — PaywallUI: show/hide/checkFreeLimits（¥68 买断 + 恢复购买）
- [x] `app.js` — RevenueCat 初始化 + 广告展示 + 升级按钮显示逻辑
- [x] `index.html` — 升级按钮 `#upgradeBtn` + 广告容器 `#adBanner` + AdMob script
- [x] `components.css` — .ad-placeholder / .ad-tag 样式
- [x] 免费限制：≤20 家公司（超过弹出付费墙）
- [x] 用户需替换：RevenueCat API Key + AdMob App ID + Ad Unit IDs + Google Play 商品 ID

## 十一、Phase 5 完成清单 — 面试日历

- [x] `index.html` — 新增「📅 日历」Tab + 月视图面板（导航/网格/事件列表）
- [x] `renderer.js` — renderCalendar/_hasEventOn/_renderCalendarEvents/calendarPrevMonth/NextMonth/Today/Select
- [x] `app.js` — CalendarActions 已暴露到 window.AppActions，tab 切换已接线
- [x] `components.css` — .calendar-day.selected + .calendar-day.selected.has-event::after
- [x] 面试日期显示蓝色圆点标记，选中日期列出当天面试 & 跟进公司

## 十二、Phase 6 完成清单 — AI 助手 (DeepSeek)

- [x] `services/deepseek.js` — AIService: generateFollowUp/generateInterviewPrep/analyzeStrategy/improveTemplate
- [x] DeepSeek API 集成（OpenAI 兼容接口），API Key 已配置
- [x] `index.html` — 「🤖 AI 助手」Tab：智能跟进话术 / 面试准备指导 / 求职策略分析
- [x] `app.js` — AI Actions 接线 + 公司选择器填充 + 结果渲染 + 一键复制
- [x] `renderer.js` — 话术库每条新增「✨ AI」优化按钮
- [x] `components.css` — .ai-tools / .ai-card / .ai-result 样式
- [x] 免费限制：AI 功能需专业版（付费墙检查）
- [x] 支持月导航（◀ ▶）+ 「今天」按钮快速跳回

## 十三、Phase 7 完成清单 — 通知与移动体验

- [x] `services/notifications.js` — NotificationService: 面试提醒 (提前1天+1小时) / 跟进提醒 / 每日9点摘要
- [x] `@capacitor/local-notifications` 插件集成 — 权限请求、计划通知、点击跳转
- [x] `index.html` — 底部导航栏 (追踪/日历/➕添加/待办/更多) + 溢出菜单 (分析/AI/话术/关于)
- [x] `base.css` — 移动端隐藏顶部Tabs显示底部Nav、body padding-bottom 适配安全区域
- [x] `components.css` — .bottom-nav / .bottom-nav-add / .overflow-menu / .nav-badge-dot 样式
- [x] `app.js` — toggleOverflowMenu / syncBottomNav / updateNavReminderBadge / NotificationService.init
- [x] `companies.js` — updateStatus/quickCommunicate/editCompanyFull 自动调度通知
- [x] `app.js` init — 启动时自动刷新过期 nextActionDate
- [x] 5 项底部 Tab: 追踪 / 日历 / 添加 / 待办 / 更多

## 十四、Phase 8 完成清单 — Offer对比 + 面试复盘 + 表格排序

- [x] `utils.js` — sanitizeCompany 扩展: `offer` 对象 (6维度评分+文字+加权总分) + `debrief` 对象 (7字段结构化复盘)
- [x] `index.html` — 「⚖️ Offer对比」Tab + 表头 sortable 列 + 排序箭头
- [x] `renderer.js` — renderOfferCompare (Offer卡片+对比表格+评分条) + sortCompanies (6列可排序: 公司/岗位/梯队/状态/日期/下一步)
- [x] `renderer.js` — 排序持久化 (localStorage: sort_field + sort_dir)
- [x] `companies.js` — editOffer (12字段评分编辑, 加权总分自动计算) + addDebrief + viewDebrief
- [x] `companies.js` — openDetail 详情页集成: Offer编辑按钮 (拿offer状态) + 复盘按钮 (待面试/面试完成/拿offer)
- [x] `app.js` — Offers Tab 切换渲染 + editOffer/addDebrief/viewDebrief 暴露到 window.AppActions
- [x] `components.css` — .offer-table / .offer-bar-track / .offer-card / .sortable / .debrief-section 样式
- [x] Offer 评分维度及权重: 薪资(25) / 福利(15) / 地点(15) / 通勤(10) / 发展(20) / 文化(15)

## 十五、Phase 2 原始任务预览 (CloudBase, 已全部完成)

### 2.1 CloudBase 配置
- [ ] 在 [cloud.tencent.com](https://cloud.tencent.com) 注册，开通 CloudBase
- [ ] 创建环境，获取 envId
- [ ] 在 `src/modules/services/cloudbase.js` 初始化 SDK
- [ ] 在 CloudBase 控制台创建集合: companies, templates, tasks

### 2.2 认证系统
- [ ] 实现 `auth.js` 中的邮箱注册/登录 (cloudbase.auth())
- [ ] 实现匿名游客登录 (auth.signInAnonymously)
- [ ] 实现密码重置 (auth.sendPasswordResetEmail)
- [ ] 实现登出 (auth.signOut)
- [ ] 打开 Auth UI (移除自动游客登录)
- [ ] 登录态持久化 (auth.onLoginStateChanged)

### 2.3 数据存储层
- [ ] 实现 CompanyTemplate/Task 的 CRUD 封装
- [ ] CloudBase 文档数据库: db.collection('companies').add/where/update/remove
- [ ] 用户设置存储到 users 集合

### 2.4 同步引擎
- [ ] 创建 `src/modules/services/sync.js` (SyncEngine)
- [ ] 使用 db.collection().watch() 实时监听
- [ ] 离线缓存：变更时同时写 localStorage
- [ ] 冲突策略：updatedAt 最后写入胜出
- [ ] 同步状态指示器工作

### 2.5 数据迁移
- [ ] 完善 `migration.js`: 首次登录后自动迁移 localStorage → CloudBase
- [ ] 迁移确认 UI
- [ ] 迁移完成后清除 localStorage (保留 24h 备份)

### 2.6 安全
- [ ] CloudBase 数据库权限：用户只能读写自己的数据 (_openid 字段)
- [ ] 免费版限制: ≤20 家公司, ≤10 个模板

## 十一、构建 & 开发命令

```bash
# 进入项目目录 (必须先切盘符)
F:
cd F:\JobTrackerPro

# 开发模式 (浏览器热重载)
npm run dev              # http://localhost:5173

# 生产构建
npm run build            # vite build → www/

# 同步 Web 到 Android
npx cap sync

# 构建 APK
cd android
# ⚠️ Android Studio JBR 已损坏 (缺 jvm.cfg / java.security)
# 使用 Eclipse Temurin JDK 21.0.6 (位于 JobTrackerPro-Test)
export JAVA_HOME=/f/JobTrackerPro-Test/temurin-jdk/jdk-21.0.6+7
cd /f/JobTrackerPro/android && ./gradlew assembleDebug

# 安装到设备
adb install android/app/build/outputs/apk/debug/app-debug.apk
```

## 十、常见问题

| 问题 | 解决 |
|------|------|
| `local.properties` 缺失 | 文件已创建，指向 `C:\Users\...\Android\Sdk` |
| Gradle 下载慢 | wrapper 已配置 `services.gradle.org`，gradle-8.14.3 已缓存 |
| `capacitor.js` 404 | Vite 构建后 `www/` 中不包含此文件，由 Capacitor 在运行时注入 |
| 节点模块编译警告 | Kotlin/Java 编译警告来自插件，不影响功能 |
| `android.jar` stat 失败 | 无影响，Gradle 能找到正确的 platform |
| 模拟器/设备无法访问 localhost | 使用 `npx cap sync` 本地构建 APK，无需网络服务器 |

## 十一、全局 window 对象暴露

```javascript
window.App = { Utils, State, Data, Toast, Modal, UI, CommandPalette };
window.AppActions = { /* 所有 Actions 的扁平合并 */ };
window.AuthUI = { showAuth, showApp, login, signUp, loginAsGuest, logout, forgotPassword };
window.CommandPalette = CommandPalette;
window.toggleTheme = function() { ... };
window.showSyncStatus = function() { ... };
window.toggleOverflowMenu = function() { ... };
window.PaywallUI = PaywallUI;
```

这些在 `app.js` 中设置，被 HTML 中的 `onclick` 属性引用。

## 十二、关键设计决策记录

1. **为什么拆模块** — 后续加 auth/sync/calendar/ai 功能，单文件会膨胀到 5000+ 行不可维护
2. **为什么不用框架** — 保持轻量，Vite 足够处理模块打包，Capacitor WebView 对框架无偏好
3. **为什么 LeanCloud 替代 Firebase** — 用户在中国大陆，Firebase 实时同步可能被墙
4. **为什么 DeepSeek 替代 Claude** — 国内直连，成本低 50 倍，中文能力相当
5. **为什么免费+买断 替代 订阅制** — 中国求职市场竞争激烈，低价买断降低决策门槛
6. **为什么 communications 加了 UUID** — 云同步时需要唯一标识来冲突解决
7. **为什么 `updatedAt` 采用 ISO 字符串而非 timestamp** — 跨平台兼容、人类可读、JSON 友好

## 十三、自动化配置 (2026-05-04 搭建)

按照五层架构搭建：**MCP → Skills → Hooks → Subagents → Plugins**

### 13.1 MCP 服务器 (`.mcp.json`)
- **GitHub MCP**: 管理 PR/Issue/代码搜索 (需设置 `GITHUB_PERSONAL_ACCESS_TOKEN`)
- **Filesystem MCP**: 访问 `F:/JobTrackerPro/` 和 `F:/JobTrackerPro-Test/`
- **Playwright MCP**: 浏览器自动化测试 (`@executeautomation/playwright-mcp-server`)

### 13.2 自定义 Skills (`.claude/skills/`)
- **build-apk**: 构建正式版/测试版 APK，含 JDK 路径修正 (JAVA_HOME → Temurin 21)
- **jobtracker-code-review**: 项目专用代码审查（安全/模块化/数据完整性/性能/付费墙）
- **git-workflow**: 自动化 Git 分支/提交/PR，Conventional Commits 规范

### 13.3 Subagents (`.claude/agents/`)
- **security-auditor**: 深度安全审计 — 密钥泄露、XSS、命令注入、付费墙绕过
- **db-query**: CloudBase 数据库查询 — 投递漏斗、面试日历、Offer 转化率分析

### 13.4 自动化 Hooks (`.claude/settings.json`)
- **PreToolUse**: 拦截危险命令 (rm -rf / git push --force / git reset --hard / git clean -f)
- **PostToolUse**: 文件写操作日志 (JS/TS/HTML/CSS) + 构建完成提醒
- **Stop**: 会话结束时追加日志到 `.claude/session.log`

### 13.5 测试版
独立测试版位于 `F:/JobTrackerPro-Test/`，包名 `com.github.yuppy576.jobtracker.test`
- `src/modules/state.js` → `isPremium: true` (全功能解锁)
- `src/modules/ui/paywall.js` → `show()` 直接返回
- 跳过 RevenueCat/AdMob 初始化

### 13.6 安全注意事项
- API Key 仅存储在 `~/.claude/settings.json` 的 `env` 字段中（Claude Code 标准做法）
- 不要在 CLAUDE.md / Skill / Hook 中写入任何密钥
- JDK 使用 Eclipse Temurin 21.0.6 (非 Android Studio 损坏的 JBR)
- 版本要求: Claude Code ≥ 2.1.64（修复 CVE-2026-39861 沙箱逃逸）
