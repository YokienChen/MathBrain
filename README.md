# MathBrain · 最强大脑

支持心算、比大小、解方程、秘境挑战、排位战和神仙试炼的数学游戏。可用浏览器离线游玩，也可安装 Android 版。

**[下载最新版](https://github.com/YokienChen/MathBrain/releases/latest)** · [历史安装包](https://github.com/YokienChen/MathBrain/releases/tag/archive/pre-v4.6.6) · [源码标签](https://github.com/YokienChen/MathBrain/tags)

在最新版的 Assets 中选择以 `-release.apk` 结尾的正式版，或下载 `.html` 后直接用浏览器打开。带 `-debug.apk` 的安装包包含调试控制台。

## 本地开发

需要 Node.js 18 或更高版本，无需安装依赖。

```sh
npm run build
npm test
```

打开 `dist/MathBrain.html` 预览游戏。修改 [src](src) 后重新构建，Android 和分享页的资源也会同步更新。

| 目录 | 内容 |
| --- | --- |
| [src](src) | [页面模板](src/index.html)、[视图](src/views)、[样式](src/styles)、[脚本](src/js)和[资源](src/assets) |
| [android](android) | Android Studio 工程 |
| [scripts](scripts) · [tests](tests) | 构建脚本与一致性测试 |
| [webapp-sc](webapp-sc) · [webapp](webapp) | 当前分享页与独立的旧版网页部署入口 |
| [tools/mcp](tools/mcp) | 本地调试工具 |

[开发说明与发行流程](docs/development.md)
