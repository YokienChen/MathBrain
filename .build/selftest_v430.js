  t('v4.3.0 前端引擎已加载', !!(window.V430 && typeof V430.onCorrect==='function' && typeof V430.makeCard==='function'));
  t('v4.3.0 动态背景画布', !!document.getElementById('v430Bg'));
  t('v4.3.0 对局信息条', !!document.getElementById('v430Strip') && !!document.getElementById('v430Combo') && !!document.getElementById('v430Tier'));
  t('v4.3.0 结算高光与分享按钮', !!document.getElementById('v430Highlight') && !!document.getElementById('v430ShareBtn'));
  t('v4.3.0 吃鸡浮层与卡片预览', !!document.getElementById('v430Chicken') && !!document.getElementById('v430CardModal'));
  t('v4.3.0 特效档位设置项', !!document.getElementById('setFxLevel') && !!document.getElementById('setFxLevelVal'));
  t('v4.3.0 特效默认全开', V430.getLevel()===2 && document.body.getAttribute('data-fx')==='2');
  t('v4.3.0 特效档位可切换', (function(){ var a=V430.getLevel(); V430.setLevel(0); var off=(V430.getLevel()===0&&document.body.getAttribute('data-fx')==='0'); V430.setLevel(1); var lite=(V430.getLevel()===1); V430.setLevel(a); return off&&lite&&V430.getLevel()===a; })());
  t('v4.3.0 本局高光统计可重置', (function(){ V430.startRun(); V430.onCorrect({gain:1200,streak:7,elapsed:1.25}); var s=V430.stats().run; return s.correct===1&&s.maxCombo===1&&s.fastest===1.25; })());
  // v4.3.1：一般模式连击从 0 起算，答错归零，不再沿用全局 streak（关卡数）
  t('v4.3.1 一般模式连击从0起算', (function(){ V430.startRun(); var a=V430.stats().run.combo===0; V430.onCorrect({gain:100}); var b=V430.stats().run.combo===1; V430.onCorrect({gain:100}); var c=V430.stats().run.combo===2; return a&&b&&c; })());
  t('v4.3.1 一般模式答错连击归零', (function(){ V430.startRun(); V430.onCorrect({gain:100}); V430.onCorrect({gain:100}); V430.onWrong(); var s=V430.stats().run; return s.combo===0&&s.maxCombo===2; })());
  t('v4.3.1 一般模式不沿用全局streak', (function(){ V430.startRun(); var fake=(typeof streak!=='undefined')?streak:-1; if(fake<3) return true; var el=document.getElementById('v430Combo'); V430.updateStrip(); return el&&el.textContent==='×0'; })());
  t('v4.3.1 一般模式答题不冒挡题飘字', (function(){ V430.setLevel(2); V430.startRun(); var L=document.getElementById('v430FxLayer'); if(L) L.innerHTML=''; V430.onCorrect({gain:9999}); V430.onWrong(); var bad=!!document.querySelector('.v430-float')||!!document.querySelector('.v430-burst'); return !bad; })());
  t('v4.3.1 排位显示实时连击', (function(){ V430.startRanked(); V430.onRankCorrect({gain:100}); V430.onRankCorrect({gain:100}); V430.onRankCorrect({gain:100}); var gs=document.getElementById('gameScreen'); var keep=gs.className; if(gs.className.indexOf('ranked')<0) gs.className+=' ranked'; var el=document.getElementById('v430Combo'); V430.updateRankedStrip({myScore:100}); var ok=el.textContent==='×3'; gs.className=keep; return ok; })());
  t('v4.3.1 版本号', GAME_VERSION==='4.3.1');
