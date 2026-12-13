/* ================= 游戏状态 ================= */
const MAX_LIFE = 200;   // 血量上限（翻倍，容错更高）
let currentMode = 'calc';   // 'calc' 心算 | 'compare' 比大小 | 'eq' 解方程 | 'sys' 方程组（v2.4.0）
/* v2.2.0 难度档位：原版设定=困难；关卡放大系数 1/3/10；热身 20/40/80；起点回退 50/100/200；金币倍率 1/0.5/0.15 */
const DIFF_CFG={
  hard:  {key:'hard',  name:'困难', factor:1,  startOffset:50,  warmup:20, coinRate:1},
  normal:{key:'normal',name:'普通', factor:3,  startOffset:100, warmup:40, coinRate:0.5},
  easy:  {key:'easy',  name:'简单', factor:10, startOffset:200, warmup:80, coinRate:0.25}   // v2.5.0：0.15 → 0.25
};
const GAME_VERSION='4.6.6';     // 控制台对外暴露的版本标识
const MODE_LABEL={calc:'心算',compare:'比大小',eq:'解方程',sys:'方程组'};   // v3.1.4 结算显示
let currentDifficulty='hard';   // 本局难度
let fromStartRun=false;         // v2.2.0 从头开始：不从历史最高关定制热身
let bestScoreBeforeRun=0;       // v3.1.4：本局开始前的个人最高分
let recordBroken=false;         // v3.1.4：本局是否已触发「突破最高分」特效

