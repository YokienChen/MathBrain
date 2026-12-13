/* ================= v4.2.0 排位战数据与模块 ================= */
/* v4.1.0 段位图标（base64 内嵌，7 个段位 + 最强大脑=应用图标）
   —— 白框统一：内容裁到外接框后按 256×256、四周留 10px 白边重绘
   生成方式：canvas 归一化脚本 .build/_p4100_norm.js（见 README v4.1.0） */
const RANK_ICON_JPEG=[
'data:image/jpeg;base64,{{asset:ranks/tier0.jpg}}',
'data:image/jpeg;base64,{{asset:ranks/tier1.jpg}}',
'data:image/jpeg;base64,{{asset:ranks/tier2.jpg}}',
'data:image/jpeg;base64,{{asset:ranks/tier3.jpg}}',
'data:image/jpeg;base64,{{asset:ranks/tier4.jpg}}',
'data:image/jpeg;base64,{{asset:ranks/tier5.jpg}}',
'data:image/jpeg;base64,{{asset:ranks/tier6.jpg}}'
];
const RANK_ICON_BRAIN='data:image/jpeg;base64,{{asset:ranks/brain.jpg}}';

