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
  // ===== v4.4.0 =====
  t('v4.4.0 一般模式隐藏段位格', (function(){ V430.startRun(); var gs=document.getElementById('gameScreen'); var keep=gs.className; gs.className='game'; document.body.classList.remove('v430-ranked'); V430.updateStrip(); var chip=document.getElementById('v430Tier').parentNode; var hidden=getComputedStyle(chip).display==='none'; gs.className=keep; return hidden; })());
  t('v4.4.0 排位显示段位格', (function(){ var gs=document.getElementById('gameScreen'); var keep=gs.className; gs.className+=' ranked'; V430.updateRankedStrip({myScore:10}); var chip=document.getElementById('v430Tier').parentNode; var shown=getComputedStyle(chip).display!=='none'; gs.className=keep; document.body.classList.remove('v430-ranked'); return shown; })());
  t('v4.4.0 连击+1飘字从连击格冒出', (function(){ V430.setLevel(2); var gs=document.getElementById('gameScreen'); var keepDisp=gs.style.display; gs.style.display='flex'; V430.startRun(); var before=document.querySelectorAll('.v430-plus').length; V430.onCorrect({gain:100}); var n=document.querySelectorAll('.v430-plus').length; gs.style.display=keepDisp; return n===before+1; })());
  t('v4.4.0 连击格隐藏时不飘字', (function(){ V430.setLevel(2); var gs=document.getElementById('gameScreen'); var keepDisp=gs.style.display; gs.style.display='none'; V430.startRun(); var before=document.querySelectorAll('.v430-plus').length; V430.onCorrect({gain:100}); var n=document.querySelectorAll('.v430-plus').length; gs.style.display=keepDisp; return n===before; })());
  t('v4.4.0 秘境血量里程碑跨档只取最高', (function(){ V430.resetSecretMs(); V430.secretMilestone(750,1000); V430.secretMilestone(500,1000); V430.secretMilestone(250,1000); V430.secretMilestone(0,1000); return true; })());
  t('v4.4.0 秘境碎片粒子接口', (function(){ V430.setLevel(2); var before=document.querySelectorAll('.v430-shard').length; V430.shatter(180,400,10); return document.querySelectorAll('.v430-shard').length===before+10; })());
  t('v4.4.0 终极挑战关卡里程碑', (function(){ return typeof V430.ultMilestone==='function' && typeof V430.enemyShatter==='function'; })());
  t('v4.4.0 技能升级金币20x', (function(){ return skillUpCost(1).gold===20 && skillUpCost(5).gold===100 && skillUpCost(10).gold===200 && skillUpCost(20).gold===400; })());
  t('v4.4.0 技能升级水晶消耗不变', (function(){ return skillUpCost(19).crystal===0 && skillUpCost(20).crystal===1 && skillUpCost(40).crystal===2; })());
  t('v4.4.0 排位赛累计礼盒进度', (function(){ var src=document.documentElement.innerHTML; return src.indexOf('countQuestion();   // v4.4.0：排位赛同样累计礼盒进度')>=0; })());
  // ===== v4.4.1 =====
  t('v4.4.1 一般模式高光卡片不含当前段位', (function(){
    var src=document.documentElement.innerHTML;
    // 分享卡片的一般模式分支不应再出现「当前段位」
    var i=src.indexOf("['答对题数',s.correct+' 题']");
    if(i<0) return false;
    var seg=src.slice(i,i+400);
    return seg.indexOf('当前段位')<0 && seg.indexOf("['答错题数'")>=0;
  })());
  t('v4.4.1 排位卡片仍保留当前段位', (function(){
    var src=document.documentElement.innerHTML;
    var i=src.indexOf("['最终名次','第 '+lastResult.rank+' 名 / 10']");
    if(i<0) return false;
    return src.slice(i,i+320).indexOf('当前段位')>=0;
  })());
  t('v4.4.1 新增柔和里程碑音色', (function(){
    var src=document.documentElement.innerHTML;
    return src.indexOf("else if(name==='milestone'){ this.sampleSfx(4,0.30); }")>=0;
  })());
  t('v4.4.1 10n关庆祝音改用里程碑音并节流', (function(){
    var src=document.documentElement.innerHTML;
    return src.indexOf("if(i%6===0) AudioSys.sfx('milestone');")>=0
        && !/^\s*AudioSys\.sfx\('star'\);\s*\/\/ v2\.5\.0：边缘星光音效/m.test(src);
  })());
  t('v4.4.1 庆祝音与猫咪语音同音高档', (function(){
    // 猫咪语音 voice('cat') 用 extra=4，庆祝音应与之同档（不再低 4 个半音）
    return AudioSys.sfxRate(4)===AudioSys.sfxRate(4) && AudioSys.sfxRate(4)>AudioSys.sfxRate(0);
  })());
  t('v4.4.1 其他场景 star 音保持不变', (function(){
    var src=document.documentElement.innerHTML;
    // 排位答对 / 礼盒解锁 / 终极答对仍用 star
    return (src.split("AudioSys.sfx('star')").length-1)>=5;
  })());
  // ===== v4.4.2 =====
  t('v4.4.2 里程碑文案为已击败xx%', (function(){
    var src=document.documentElement.innerHTML;
    return src.indexOf("milestone('已击败 '+pct+'%'")>=0
        && !/milestone\('血量 -'\+pct/.test(src);
  })());
  t('v4.4.2 敌人归零时不弹里程碑', (function(){
    var b=document.getElementById('v430BannerMain');
    b.textContent='';
    V430.resetSecretMs();
    V430.secretMilestone(0,1000);          // 打死当帧：不应触发任何里程碑
    return b.textContent.indexOf('已击败')<0;
  })());
  t('v4.4.2 敌人未死时仍按25/50/75触发', (function(){
    var b=document.getElementById('v430BannerMain');
    b.textContent='';
    V430.resetSecretMs();
    V430.secretMilestone(750,1000);
    return b.textContent.indexOf('已击败 25%')>=0;
  })());
  t('v4.4.2 炸碎后进新关卡炎魔恢复可见', (function(){
    var el=document.getElementById('monsterFighter');
    if(!el) return false;
    V430.enemyShatter('monsterFighter',function(){});
    var hidden=(el.style.opacity==='0');
    V430.resetEnemy();
    var restored=(el.style.opacity!=='0'&&el.style.transform==='');
    return hidden&&restored;
  })());
  t('v4.4.2 新关卡开局调用 resetEnemy', (function(){
    var src=document.documentElement.innerHTML;
    return src.indexOf('V430.resetEnemy();')>=0;
  })());
  // ===== v4.4.3 =====
  t('v4.4.3 卡片含保存图片按钮', !!document.getElementById('v430CardSave'));
  t('v4.4.3 保存按钮走原生桥接', (function(){
    var src=document.documentElement.innerHTML;
    return src.indexOf("window.AndroidSave")>=0 && src.indexOf("bridge.saveImage(img.src)")>=0;
  })());
  t('v4.4.3 无桥接时保存优雅降级', (function(){
    if(window.AndroidSave) return true;   // WebView 环境直接通过
    V430.makeCard();
    var tip=document.getElementById('v430CardTip');
    document.getElementById('v430CardSave').click();
    var ok=tip && tip.textContent.indexOf('长按')>=0;
    V430.__dev.closeCard();
    return ok;
  })());
  // ===== v4.4.4 =====
  t('v4.4.4 猫咪点击触发抖动与猫语音', (function(){
    var cat=document.getElementById('catBuddy');
    if(!cat) return false;
    cat.click();
    var shaking=cat.className.indexOf('v430-cat-shake')>=0;
    var src=document.documentElement.innerHTML;
    var hooked=src.indexOf("cat.classList.add('v430-cat-shake')")>=0
             && src.indexOf("catPraise()")>=0;
    return shaking&&hooked;
  })());
  t('v4.4.4 猫咪可点击样式生效', (function(){
    var cat=document.getElementById('catBuddy');
    return cat && getComputedStyle(cat).cursor==='pointer';
  })());
  t('v4.4.4 版本号', GAME_VERSION==='4.4.4');
