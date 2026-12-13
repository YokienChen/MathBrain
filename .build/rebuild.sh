#!/bin/sh
# v4.0.0 重建：从 v3.1.5 归档源码 + 排位战补丁，生成当前主源码
set -e
cd /c/Users/lenovo/WorkBuddy/2026-11-18-20-03-11
cp "数学_v3.1.5_备份.html" "数学_升级版.html"
node .build/inject_v400.js
node .build/inject_v430.js
node .build/inject_v450.js
node .build/inject_v451.js
node .build/inject_v452.js
node .build/inject_v454.js
node .build/inject_v455.js
node .build/inject_v460.js
node .build/inject_v461.js
node .build/inject_v462.js
node .build/inject_v463.js
node .build/inject_v464.js
node .build/inject_v465.js
node .build/inject_v466.js
node .build/inject_v467.js
