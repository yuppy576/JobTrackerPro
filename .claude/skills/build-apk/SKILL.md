---
name: build-apk
description: 构建求职追踪器 Pro 的 Android APK。当用户说"构建APK"、"打包"、"编译"、"build"时触发。
---

# APK 构建 Skill

## 项目路径
- 正式版: `F:/JobTrackerPro/`
- 测试版: `F:/JobTrackerPro-Test/`

## 构建流程（按顺序执行）

### 1. Vite 打包
```bash
cd /f/JobTrackerPro && npm run build
```

### 2. 同步到 Android
```bash
cd /f/JobTrackerPro && npx cap sync
```

### 3. 编译 APK
```bash
export JAVA_HOME=/f/JobTrackerPro-Test/temurin-jdk/jdk-21.0.6+7
cd /f/JobTrackerPro/android && ./gradlew assembleDebug
```

### 4. 输出位置
`android/app/build/outputs/apk/debug/app-debug.apk`

## 构建测试版
将路径中的 `JobTrackerPro` 替换为 `JobTrackerPro-Test`，其他步骤相同。

## 注意事项
- JAVA_HOME 必须指向 JDK 21+（当前使用 Eclipse Temurin 21.0.6）
- 首次构建需要联网下载 Gradle 依赖（约 5-10 分钟）
- 如遇 JDK 错误，检查 JAVA_HOME 指向 `temurin-jdk/jdk-21.0.6+7`
- APK 签名使用 debug keystore，仅用于测试
