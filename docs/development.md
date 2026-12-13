# 开发与发行

## 修改游戏

[模板](../src/index.html) 决定视图、样式和脚本的加载顺序。游戏脚本合并为一个传统脚本，保留共享作用域、声明提升和初始化顺序。以神仙试炼为例，分别编辑 [页面](../src/views/trial.html)、[样式](../src/styles/trial.css) 和 [逻辑](../src/js/trial/game.js)。

运行 `npm run build` 后再运行 `npm test`。以下页面均由源码生成。

| 文件 | 用途 | 是否提交 |
| --- | --- | --- |
| `dist/MathBrain.html` | 离线版，包含调试控制台 | 仅作为 Release 附件 |
| `webapp-sc/index.html` | 带原有平台脚本的分享页 | 随源码提交 |
| `android/app/src/main/assets/index.html` | Android 正式版页面 | 随源码提交 |
| `android/app/src/debug/assets/index.html` | Android 调试版页面 | 随源码提交 |

`webapp/index.html` 是另一个部署入口，当前构建不会覆盖它。需要使用本地 MCP 时，先构建离线版，服务入口为 `tools/mcp/server.js`。

## Android 打包

使用 Android Studio 打开 `android/`，沿用 SDK 34、JDK 17 和 Gradle 8.7。两种构建类型均沿用原签名配置。已有开发环境中的 `game.jks` 和 `local.properties` 放在 `android/` 下，仅保存在本机。

在已配置的环境中运行 `gradle -p android assembleRelease assembleDebug`，生成的安装包在 `android/app/build/outputs/apk/`。

## 用 Git 管理版本

- 通过 [Tags](https://github.com/YokienChen/MathBrain/tags) 查找源码，使用 `git log` 或 `git diff` 查看变化。需要查看旧版时可在干净工作区运行 `git switch --detach v4.6.6`，完成后用 `git switch -` 返回。
- 发布前核对游戏版本和 Android 的 `versionName`、`versionCode`，完成构建、测试和提交。给已验证的提交创建 `v主版本.次版本.修订号` 标签并单独推送该标签。已发布的标签保持原指向。
- 在 [GitHub Releases](https://github.com/YokienChen/MathBrain/releases) 选择对应标签创建草稿。附上正式 APK、调试 APK、离线 HTML 和 SHA-256 校验文件，核对后发布。沿用 `MathBrain-vX.Y.Z-release.apk`、`MathBrain-vX.Y.Z-debug.apk`、`MathBrain-vX.Y.Z.html` 的命名。

[历史归档](https://github.com/YokienChen/MathBrain/releases/tag/archive/pre-v4.6.6) 收录截至 v4.6.5 的安装包和已有 HTML 快照。早期部分版本没有独立 Git 提交。v1.1.0 的原 Git 标签与同名页面快照有差异，两者分别保留。归档标签 `archive/pre-v4.6.6` 标记归档范围的最后一个提交。
