  // ===== v4.6.0 神仙试炼 =====
  t('v4.6.0 版本号',GAME_VERSION==='4.6.0');
  t('v4.6.0 12 个关卡配置齐全', Trial.LEVELS.length===12 && Trial.LEVELS.every(function(l){ return l.name.length===4 && l.n.length>=3 && l.ops.length===l.n.length; }));
  t('v4.6.0 难度等级：第①关普通=1', Trial.RANK['0_0']===1);
  t('v4.6.0 等级单调（①普<①困<①大<④地狱）', Trial.RANK['0_0']<Trial.RANK['0_1'] && Trial.RANK['0_1']<Trial.RANK['0_2'] && Trial.RANK['0_2']<Trial.RANK['3_3']);
  t('v4.6.0 计分比例：<10s=101%（v4.6.4 更新档位）', Trial.ratioOf(0)===1.01 && Trial.ratioOf(9.9)===1.01);
  t('v4.6.0 计分比例：10-15s 每 0.05s +0.01%（v4.6.4 更新档位）', Trial.ratioOf(10)===1.01 && Trial.ratioOf(14.95)===1.0001 && Trial.ratioOf(14.99)===1);
  t('v4.6.0 计分比例：分档衰减（v4.6.4 更新档位）', Trial.ratioOf(15)===0.9 && Trial.ratioOf(17.9)===0.9 && Trial.ratioOf(18)===0.8 && Trial.ratioOf(20.9)===0.8 && Trial.ratioOf(21)===0.7 && Trial.ratioOf(23.9)===0.7 && Trial.ratioOf(24)===0.6 && Trial.ratioOf(26.9)===0.6 && Trial.ratioOf(27)===0.5 && Trial.ratioOf(31.9)===0.5 && Trial.ratioOf(32)===0.4 && Trial.ratioOf(39.9)===0.4 && Trial.ratioOf(40)===0.3 && Trial.ratioOf(99)===0.3);
  t('v4.6.0 出题器①乘法有解', (function(){ var q=Trial._gen(0,0); return q.kind==='num'&&String(Number(q.ans))===q.ans; })());
  t('v4.6.0 出题器②③⑤⑦可生成', (function(){ return [1,2,4,6].every(function(i){ var q=Trial._gen(i,0); return q&&(q.kind==='num'); }); })());
  t('v4.6.0 出题器④火焰题带秘境式提示（v4.6.3 更新格式）', (function(){ var q=Trial._gen(3,0); return q.kind==='num'&&q.hint&&q.hint.indexOf('提示：')===0&&q.hint.indexOf('位是')>0&&q.hint.indexOf('另一个因数')<0; })());
  t('v4.6.0 出题器⑥开方地狱遮两位', (function(){ for(var t=0;t<20;t++){ var q=Trial._gen(5,3); if(q.html.indexOf('🔥🔥')<0) return false; } return true; })());
  t('v4.6.0 出题器⑧一元二次', (function(){ var q=Trial._gen(7,0); return q.kind==='eq'&&q.n===2&&q.roots.length>0; })());
  t('v4.6.0 出题器⑨一元三次无0根', (function(){ for(var t=0;t<8;t++){ var q=Trial._gen(8,1); if(q.kind!=='eq'||q.n!==3||q.roots.some(function(r){return r===0;})) return false; } return true; })());
  t('v4.6.0 出题器⑩二元一次', (function(){ var q=Trial._gen(9,0); return q.kind==='sys'&&q.sol.length===2; })());
  t('v4.6.0 出题器⑪三元一次', (function(){ var q=Trial._gen(10,2); return q.kind==='sys'&&q.sol.length===3; })());
  t('v4.6.0 出题器⑫二元二次恰好两组非零整数解', (function(){
    for(var t=0;t<10;t++){
      var q=Trial._gen(11,0);
      if(q.kind!=='sys22'||q.pairs.length!==2) return false;
      var p=q.pairs;
      if(p[0][0]===0||p[0][1]===0||p[1][0]===0||p[1][1]===0) return false;
      if(p[0][0]===p[1][0]&&p[0][1]===p[1][1]) return false;
    }
    return true;
  })());
  t('v4.6.0 分数颜色档位', Trial.scoreClass(1010000)==='t6-rainbow' && Trial.scoreClass(1000000)==='t6-gold' && Trial.scoreClass(950000)==='t6-purple' && Trial.scoreClass(800000)==='t6-blue' && Trial.scoreClass(12345)==='');
  t('v4.6.0 火炬血条/水枪/火焰渐灭 DOM 就绪', !!document.getElementById('t6TorchFill') && !!document.getElementById('trialStage') && !!document.getElementById('t6Flame') && !!document.getElementById('trialKb'));
  t('v4.6.0 选关页就绪且无序号', (function(){
    var g=document.getElementById('trialGrid');
    return !!g && document.getElementById('trialSelectScreen').innerHTML.indexOf('关卡')<0;
  })());
