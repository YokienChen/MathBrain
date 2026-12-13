# MathBrain · 最强大脑

数学答题游戏，支持浏览器离线运行和 Android WebView。当前版本 **v4.6.6**。

[正式版 APK](releases/最强大脑_v4.6.6.apk) · [调试版 APK](releases/最强大脑_v4.6.6_调试台.apk) · [离线 HTML](数学_升级版.html) · [全部版本](docs/versions.md)

## 本地运行

下载并用浏览器打开 `数学_升级版.html` 即可游玩。修改游戏时，编辑 [src](src) 下的文件，在仓库根目录运行以下命令。需要 Node.js 18 或更高版本，无需安装依赖。

```sh
npm run build
npm test
```

构建后重新打开根目录的 HTML。测试会重新在内存中生成四份页面，与磁盘文件逐一比对，并检查调试控制台的保留范围。

## 目录

| 路径 | 用途 |
| --- | --- |
| [src/index.html](src/index.html) | 页面模板，按原顺序引入样式、视图和脚本 |
| [src/js](src/js) | [练习](src/js/practice)、[秘境](src/js/secret)、[终极挑战](src/js/ultimate)、[排位](src/js/ranked)、[神仙试炼](src/js/trial)及共享逻辑 |
| [src/views](src/views) · [src/styles](src/styles) | 各界面的 HTML 片段和样式 |
| [src/assets](src/assets) | 音频和段位图标，构建时嵌入页面 |
| [android](android) | Android Studio 工程，原路径为 `.build/app` |
| [scripts](scripts) · [tests](tests) | 页面构建、版本索引和一致性测试 |
| [archive/html](archive/html) · [releases](releases) | 按主版本分组的 HTML 快照及原路径下的 APK |
| [docs](docs) · [tools/versions](tools/versions) | 开发说明、版本索引和早期本地版本查看工具 |

## 发布与维护

- 修改 [src](src) 后运行构建，将源码与更新后的发布页面一起提交。只改根目录 HTML 会在下次构建时被覆盖。
- 分享页使用 [webapp-sc](webapp-sc)。另一个部署目录 [webapp](webapp) 保留 v4.5.2，构建不会覆盖它。
- 新增版本先把快照和 APK 加入 Git，再运行 `npm run versions` 更新索引。
- [开发与构建](docs/development.md) · [历史开发记录](docs/history.md) · [版本下载表](docs/versions.md)
