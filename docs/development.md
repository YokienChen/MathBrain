# 开发与构建

## 从哪里改

先在 [模板](../src/index.html) 查找目标文件。以神仙试炼为例，界面、样式和逻辑分别在 [views/trial.html](../src/views/trial.html)、[styles/trial.css](../src/styles/trial.css) 和 [js/trial/game.js](../src/js/trial/game.js)。通用状态、音频和初始化在 [js/core](../src/js/core)，宠物、礼物、技能和升级在 [js/progress](../src/js/progress)。

模板中的 `<!-- include: views/home.html -->` 和 `/* include: js/core/state.js */` 各占一行，路径相对 `src/`。新增文件后，在模板的相应位置引用一次。构建将 JavaScript 合并成一个传统脚本，保留原有共享作用域、声明提升和初始化顺序。音频及图标使用 `{{asset:audio/bgm.mp3}}` 形式，路径相对 `src/assets/`。

## 构建目标

在仓库根目录运行 `npm run build` 或 `node scripts/build.js`。构建只依赖 Node.js 内置模块。

| 目标 | 文件 | 说明 |
| --- | --- | --- |
| 离线版 | `数学_升级版.html` | 原有单文件入口，可直接用浏览器打开 |
| 分享页 | `webapp-sc/index.html` | 统一换行并保留原有平台脚本 |
| Android 正式版 | `android/app/src/main/assets/index.html` | 按原有三组标记移除调试控制台 |
| Android 调试版 | `android/app/src/debug/assets/index.html` | 内容与离线版一致 |

`npm test` 只读检查工作区，适合提交前使用。构建和检查均不会发布网页、生成 APK 或改写玩家存档。为便于比对，迁移时保留了原 HTML 的混合换行，避免对整个源码树批量格式化。

## Android

使用 Android Studio 打开 `android/`。沿用原工程的 SDK 34、JDK 17 和 Gradle 8.7 配置。已有本地开发环境迁移时，请将原来 `.build/app/` 下未跟踪的 `game.jks` 和 `local.properties` 放在 `android/` 下。两种构建类型继续使用原签名配置，这两个本地文件不应提交。

先运行页面构建，再在已配置 SDK、Gradle 和签名的环境中执行以下命令。

```sh
gradle -p android assembleRelease assembleDebug
```

输出目录为 `android/app/build/outputs/apk/`。旧命令 `node .build/make_release_html.js` 仍可将根目录已有的单文件同步到两个 Android 目标。

## 版本归档

版本号继续沿用游戏和 Android 工程现有字段。归档时把当次单文件放在 `archive/html/v主版本.x/v完整版本号.html`，例如 [v4.6.6](../archive/html/v4.x/v4.6.6.html)。正式与调试 APK 均保留在 `releases/`，沿用原有命名。加入 Git 暂存区后运行 `npm run versions`，同时提交 [版本索引](versions.md)。脚本读取 Git 索引，因此也可在不下载 APK 的稀疏检出中使用。

[早期版本工具](../tools/versions/index.html) 保留当时内嵌的元数据，只覆盖早期版本。工具里的复制命令以仓库根目录为工作目录，只替换单文件。查看旧版本可直接打开归档里的 HTML。需要恢复完整工程时按 Git 提交检出相应版本。

`.build/` 仍保留历史补丁、探针、旧版本测试及兼容命令。旧的 `rebuild.sh` 会从历史快照重放补丁，部分历史脚本依赖作者原来的绝对路径。日常开发统一使用根目录的构建命令。
