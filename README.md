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
v2.2.3 起有 `verify_v223.js`（缓冲带），v2.2.4 起有 `verify_v224.js`（调试控制台与 MCP 接口），v2.2.6 起有 `verify_v226.js`（排行榜名次与赛季/等级调试），v2.2.7 起有 `verify_v227.js`（暂停气泡、暂停期退出、自动答题间隔）。

## 调试控制台 / MCP

- 游戏内控制台：主页连点标题 5 下（2 秒内，或桌面端 `Ctrl+Shift+D`）打开，可跳关、强制题型/缓冲侧、自动答题、改生命、任意增减/设定金币/钥匙/水晶、导入导出存档、自检。
- 页面 API：`window.MathBrainDebug`；货币接口 `MathBrainDebug.currency('coins'|'keys'|'crystals', 数量, 'add'|'set'|'zero')`，`addCoins(n)` 保留兼容。秘境/挑战自动答题可设间隔：`MathBrainDebug.setBattleDelay(ms)`，或在控制台「答题间隔 ms」输入；`secretAuto(n,{answer,delay})` / `ultAuto(n,{answer,delay})` 支持逐次指定。
- v2.2.7 暂停：一般模式点暂停后猫咪显示蓝字提示；秘境/挑战提示气泡从所点暂停键/退出键冒出。三种模式暂停面板均可退出，终极挑战退出前自动保存进度。
- MCP Server：`.build/mcp/server.js`，通过 CDP 驱动无头 Chrome；已在 `~/.workbuddy/mcp.json` 注册为 `mathbrain-game`，需在连接器页面点「信任」启用。工具包括 `game_status` / `game_jump` / `game_auto` / `game_force` / `game_screenshot` 等。

## v2.2.7 暂停提示 + 暂停期退出 + 答题间隔（12-05 11:18-11:45）
- 用户要求：点暂停后提示「做完这题后再休息吧~」；一般模式用蓝色猫咪气泡，秘境/挑战从所点暂停键或退出键冒出；所有模式暂停期间可退出，挑战退出自动保存进度；调试台可设秘境/挑战自动答题间隔（任意毫秒）。
- 实现：新增 `.cat-bubble.pause-note` 与 `.op-tip`（含向下翻转/箭头跟随按钮）；`showCatBubble(text,cls)`、`showOpTip(btn,text)`；秘境/终极加入 `paused` 状态与暂停面板退出按钮，暂停期 Guard 不扣血/不推进；`setBattleDelay(ms)` 无参数时返回当前值，`secretAuto`/`ultAuto` 支持 `delay`，MCP 透传。
- 验证：新增 `verify_v227.js` 62 项；八套共 192+119+30+69+39+137+75+62=723 项全过。浏览器实测：一般模式蓝字气泡、暂停退出回主页、挑战保存退出、秘境暂停/继续/退出、60ms 间隔下双模式自动答题各 2 题 0 异常；正式版资源保留暂停功能且无控制台标记。
- APK：正式版 49/2.2.7，调试版 49/2.2.7-debug；签名 digest 4ae1394a…。源码/调试资源/APK 内 MD5 26d02e04…一致，正式资源 e92c7588…。交付 `releases/最强大脑_v2.2.7.apk`、`releases/最强大脑_v2.2.7_调试台.apk`、`数学_v2.2.7_备份.html`，桌面各一份。

## 版本管理

- 每个正式版本在 git 上打 `vX.Y.Z` tag（如 `v1.1.5`），可用
  `git show v1.1.5:数学_升级版.html` 查看当时源码。
- 三处版本号必须同步：`build.gradle` 的 `versionCode`/`versionName`、
  `MainActivity.java` 的 `return "X.Y.Z"`、HTML 顶部 `<!-- MathBrain vX.Y.Z -->`。
- 历史归档里的旧体系版本（v2.0~v8.7）已重编号为 `v0.X.Y`；APK 内部
  `versionName` 保留编译时的历史值，不做篡改。
