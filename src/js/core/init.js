/* ================= 初始化 ================= */
initKeyboard();   // 默认按 calc 渲染，进游戏时会重新初始化
initStartDecor();
secretInitKeyboard();
// v7.0：页面加载即执行每日衰减并渲染金币
(function initV7(){
  const v7=applyDailyDecay(loadV7(),Date.now());
  saveV7(v7);
  renderCoins();
})();
Guard.init();
V430.init();   // v4.3.0 流量密码：背景 / 动效 / 信息条 / 高光分享
try{ migrateSecretKeys35(); }catch(e){}   // v4.5.0：开机补发 35-39 关钥匙（幂等）
Ranked.init();   // v4.2.0 排位战：入口渲染 / 赛季滚动 / 中途退出补结算 / 按钮绑定   // v1.1.0：启动防外挂（生命周期监听/心跳/检测/重启补扣）
// v1.1.5：页面重新加载（=app 被杀后重进）时，未暂停/未显式保存的存档视为弃权
if(ultCheckAbandon()){
  const g=ultLastAbandonGain||{coins:0,crystals:0};
  ultToast('检测到未暂停直接退出，本次挑战已作废 · '+ICO_COIN+'+'+g.coins+' · '+ICO_CRYSTAL+'+'+g.crystals);
  ultRenderBest();
}
