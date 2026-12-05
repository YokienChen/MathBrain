# MathBrain 最强大脑

WebView 封装的数学心算 / 比大小 / 秘境挑战 / 终极挑战 Android 游戏。

## 项目结构

| 路径 | 说明 |
|---|---|
| `数学_升级版.html` | **唯一源码入口**。所有功能改动只编辑这个文件。 |
| `数学_vX.Y.Z_备份.html` | 各版本源码归档（只读，勿直接编辑）。 |
| `.build/app/` | Android Studio 工程；`app/src/main/assets/index.html` 是打包用的 HTML 副本。 |
| `releases/*.apk` | 各版本 APK 归档（二进制产物）。 |
| `版本管理工具.html` | 本地版本对比 / 回滚命令生成工具。 |
| `.build/verify_v110.js` | 逻辑验证脚本（纯 Node，190+ 项断言）。 |

## 构建 APK

`assets/index.html` 由主源码复制而来，**不要直接编辑它**。构建前先同步：

```bash
# v2.2.4 起：自动拆出正式版（无控制台）与调试版（带控制台）两份资源
node .build/make_release_html.js
export JAVA_HOME="$(pwd)/.build/tools/jdk/jdk-17.0.21+9"
export ANDROID_HOME="$(pwd)/.build/tools/android-sdk"
.build/tools/gradle-dist/gradle-8.7/bin/gradle -p .build/app assembleRelease assembleDebug --no-daemon
# 正式版：app/build/outputs/apk/release/app-release.apk       包名 com.mathbrain.game
# 调试版：app/build/outputs/apk/debug/app-debug.apk           包名 com.mathbrain.game.debug
```

签名密钥 `.build/app/game.jks` 与口令配置 `.build/app/local.properties` **只存本地**，
已加入 `.gitignore`，不会进入公开仓库。口令也可通过环境变量
`MATHBRAIN_STORE_PASSWORD` / `MATHBRAIN_KEY_PASSWORD` 提供。

## 验证

```bash
node .build/verify_v110.js
```

覆盖终极挑战全部公式、关卡规则、蓝条/冰/🔥、存档与弃权、v1.2.0 宠物等级体系等。
v2.2.3 起有 `verify_v223.js`（缓冲带），v2.2.4 起有 `verify_v224.js`（调试控制台与 MCP 接口）。

## 调试控制台 / MCP

- 游戏内控制台：主页连点标题 5 下（2 秒内，或桌面端 `Ctrl+Shift+D`）打开，可跳关、强制题型/缓冲侧、自动答题、改生命、任意增减/设定金币/钥匙/水晶、导入导出存档、自检。
- 页面 API：`window.MathBrainDebug`；货币接口 `MathBrainDebug.currency('coins'|'keys'|'crystals', 数量, 'add'|'set'|'zero')`，`addCoins(n)` 保留兼容。
- MCP Server：`.build/mcp/server.js`，通过 CDP 驱动无头 Chrome；已在 `~/.workbuddy/mcp.json` 注册为 `mathbrain-game`，需在连接器页面点「信任」启用。工具包括 `game_status` / `game_jump` / `game_auto` / `game_force` / `game_screenshot` 等。

## 版本管理

- 每个正式版本在 git 上打 `vX.Y.Z` tag（如 `v1.1.5`），可用
  `git show v1.1.5:数学_升级版.html` 查看当时源码。
- 三处版本号必须同步：`build.gradle` 的 `versionCode`/`versionName`、
  `MainActivity.java` 的 `return "X.Y.Z"`、HTML 顶部 `<!-- MathBrain vX.Y.Z -->`。
- 历史归档里的旧体系版本（v2.0~v8.7）已重编号为 `v0.X.Y`；APK 内部
  `versionName` 保留编译时的历史值，不做篡改。
