# 项目长期约定（数学游戏 / MathBrain）

## 版本更新流程（用户明确要求，必须遵守）
- **每次版本更新后必须 git 存档**：改完代码、验证通过、打包 APK 之后，在工作区根目录执行 `git add -A && git commit -m "<版本> ..."`，把本次改动存进本地 git 仓库。
- 用户目标：把代码同时存到 GitHub 私有仓库（账号 YokienChen，SSH 已配置可用）。本地仓库已 `git init`，首次提交 `3f13a21`。
- **远程仓库已配置**：`origin = https://github.com/YokienChen/MathBrain.git`（2026-11-24 21:48 起为公开仓库 PUBLIC，用户主动开放；首次提交 `3f13a21` 已推送到 master）。
- **每次更新的最后一步**：`git add -A && git commit -m "<版本> ..." && git push`，确保 GitHub 上始终有最新代码。
- `.gitignore` 已排除：`.build/tools/`（1.3G 工具链）、`.build/app/.gradle/`、`app/build/`、临时截图与预览 HTML。保留：主源码、各版本备份、APK、APK 工程源码、历史版本资源、验证脚本。**排除 `*.jks` 签名密钥**（仓库公开后用户要求移除，本地 `.build/app/game.jks` 保留用于打包签名）。

## 交付约定（2026-12-07 用户明确要求）
- 每次打包完成后，**双 APK 直接复制到桌面** `C:/Users/lenovo/Desktop`：`最强大脑_v<版本>.apk` + `最强大脑_v<版本>_调试台.apk`；同时 `releases/` 保留归档。
- 备份 HTML 也放桌面一份（`数学_v<版本>_备份.html`）。

## 构建环境
- JAVA_HOME / ANDROID_HOME / GRADLE_HOME 位于 `.build/tools/`，Gradle 8.7，签名 digest `4ae1394a…`。
- **打包必须用绝对 Windows 路径**：`export JAVA_HOME='C:/Users/lenovo/WorkBuddy/2026-11-18-20-03-11/.build/tools/jdk/jdk-17.0.21+9'`、`ANDROID_HOME='C:/.../.build/tools/android-sdk'`（再设 `ANDROID_SDK_ROOT`）。相对路径会报 `SDK location not found` 并带出 `xargs: environment is too large for exec`。
- **`aapt dump badging` 不能直接读中文文件名**（Windows 程序按 GBK 解析 UTF-8 路径 → `neither a directory nor file`）：先复制成 `.build/_t_rel.apk` 这类 ASCII 名再 dump。
- 版本三处同步：`build.gradle`（versionCode/versionName）、`MainActivity.java` 的 `return "x.y.z"`、HTML 顶部 `<!-- MathBrain vX -->` 及全文版本号。

## 历史版本重编号（2026-11-24 21:54）
- 用户要求把 v8.7 及以前所有版本号改成 v0.x.x（vX.Y→v0.X.Y），v1.0.x 与当前主源码不动。
- 改了 85 个文件名（19 备份HTML + v8.7基线 + 两套各23 APK + 19 历史资源），以及 versions-meta.json、版本管理工具.html 的内嵌数据与硬编码判断、旧备份内部注释。
- APK 内部 versionName 是编译进二进制的历史标识（如 5.3/8.7），只改文件名不改内部，保留历史归档真实性。
- 版本工具回滚命令同步改为 `cp 数学_v<版本>_备份.html ...`。

## Git push 代理问题最终解（2026-12-09 v4.5.0 验证）
- 环境 HTTP 代理（127.0.0.1:54054）对 github.com HTTPS 反复 502，HTTP/1.1+postBuffer 也不再可靠。
- **最终方案：push 走 SSH over 443**：`git config remote.origin.pushurl 'ssh://git@ssh.github.com:443/YokienChen/MathBrain.git'`（fetch 保持 https）。已验证 `ssh -p 443 -T git@ssh.github.com` 认证为 YokienChen，push 成功。注意 `git remote set-url --add --push` 会追加重复条目导致双推，用 `git config remote.origin.pushurl <值>` 设单条最稳。

## v4.5.0（2026-12-09）平衡性调整 + 猫咪修复
- **猫咪点击 bug 根因**：基线 `.cat-buddy{pointer-events:none}`（v3.1.4 装饰防误触），v4.4.4 只加 cursor/监听无效。修复：viral.css `#catBuddy{cursor:pointer;pointer-events:auto}`。
- 构建链新增 `inject_v450.js`（rebuild.sh 三段注入）+ `selftest_v450.js`（内置自检 98 项）+ verify 追加第 23 节（共 649 项）。
- 平衡改动：钥匙线 40→35（SECRET_INIT_LEVEL/claimSecretKey/loadV7 过滤器三处同步，漏一处会把 35-39 领取记录清掉）+ migrateSecretKeys35() 开机幂等补发；简单/普通金币改"按绝对关卡逐关计价"（只算起点关→达到关，防高起点刷差价；困难维持旧公式）；giftBonus 封顶 400%；petPrice 100+20L→100+15L；排位 1700 杯（开放大学 t>=4）起每个小段位首次达成 +1 钥匙（SUB_COIN 之外新加，rkKeyDone 标记一次性补发老玩家，赛季不刷新），提示文案"首次达到新段位 · 金币 +X · 钥匙 +Y"。
- 探针教训：elementFromPoint 测猫咪命中要先把猫滚进视口（在 gameScreen 深处 y≈2700）；计算类自检要手算边界（L=200 属于 ≤200 档算 2 金币）。
- webapp/index.html 生成方式：数学_升级版.html + 在 `<head>` 后插 workbuddy-analytics script 标签。
