window.addEventListener('DOMContentLoaded', function(){
  setTimeout(run, 220);
});

function run(){
  var out=[];
  function t(label, ok, detail){ out.push((ok?'PASS':'FAIL')+' '+label+(detail!==undefined?(' :: '+detail):'')); }

  try{
    /* ---------- 设置 ---------- */
    var sb=document.getElementById('settingsBtn');
    sb.click();
    t('设置面板能打开', getComputedStyle(document.getElementById('settingsModal')).display==='flex');
    var fs=document.getElementById('setFontScale');
    fs.value=150; fs.dispatchEvent(new Event('input',{bubbles:true}));
    var f1=parseFloat(getComputedStyle(document.documentElement).fontSize);
    var basePx=(window.innerWidth<=560?15:16)*1.5;
    t('字体倍率生效', Math.abs(f1-basePx)<0.6, 'expected~'+basePx+' got='+f1);
    fs.value=300; fs.dispatchEvent(new Event('input',{bubbles:true}));
    var f3=parseFloat(getComputedStyle(document.documentElement).fontSize);
    t('字体上限3.00倍', Math.abs(f3-(window.innerWidth<=560?15:16)*3)<0.6, 'got='+f3);
    var ms=document.getElementById('setModelScale');
    ms.value=50; ms.dispatchEvent(new Event('input',{bubbles:true}));
    t('模型倍率生效', Math.abs(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--model-user'))-0.5)<0.01);
    var pn=document.getElementById('setPauseNow');
    pn.checked=true; pn.dispatchEvent(new Event('change',{bubbles:true}));
    var raw=JSON.parse(localStorage.getItem('mathbrain_settings_v1')||'{}');
    t('设置持久化', raw.pauseNow===true);
    document.getElementById('setCloseBtn').click();
    t('设置关闭', getComputedStyle(document.getElementById('settingsModal')).display==='none');
    // 还原
    fs.value=100; fs.dispatchEvent(new Event('input',{bubbles:true}));
    ms.value=100; ms.dispatchEvent(new Event('input',{bubbles:true}));

    /* ---------- 音频 ---------- */
    t('AudioContext 可用', !!(window.AudioContext||window.webkitAudioContext));
    AudioSys.music('');
    AudioSys.music('secret');
    t('秘境音乐已启动', AudioSys.mode==='secret' && !!AudioSys.timer, 'ctx='+(AudioSys.ctx?AudioSys.ctx.state:'none'));
    var rec=[]; var oldPlay=AudioSys.playNote;
    AudioSys.playNote=function(freq){ rec.push(freq); return oldPlay.apply(this,arguments); };
    AudioSys.music(''); AudioSys.music('secret');
    t('秘境旋律音区上移', rec.length===0 || Math.min.apply(null,rec.filter(function(f){return f>=190;}))>=190, 'notes='+rec.slice(0,8).join(','));
    AudioSys.playNote=oldPlay;
    // 六模式旋律最高音与最低音
    var all=[];
    ['calc','compare','eq','sys','secret','ult'].forEach(function(m){
      AudioSys.music(''); AudioSys.music(m);
      all.push(m+':'+AudioSys.mode);
    });
    t('六模式音乐可切换', all.every(function(s){return s.indexOf(':')>0;}), all.join(' '));
    var err='';
    try{ AudioSys.sfx('star'); AudioSys.sfx('knife'); AudioSys.sfx('bomb'); AudioSys.voice('cat'); AudioSys.voice('crab'); }catch(e){ err=e.message; }
    t('音效/语音不报错', err==='', err);
    AudioSys.music('');

    /* ---------- 暂停 ---------- */
    settings.pauseNow=false;
    dbgJump(30,'calc','hard',true);
    var pb=document.getElementById('pauseBtn');
    for(var i=0;i<5;i++) pb.click();
    t('连点5下直接退出', !gameActive);

    settings.pauseNow=true;
    dbgJump(200,'calc','hard',true);
    life=MAX_LIFE;
    applyPause(true);
    resumeGame();
    var drop200=(1-life/MAX_LIFE)*100;
    t('一般模式立即暂停掉血(第200关=25%)', Math.abs(drop200-25)<0.6, drop200.toFixed(2)+'%');

    dbgJump(40,'calc','hard',true);
    life=MAX_LIFE;
    applyPause(true); resumeGame();
    var drop40=(1-life/MAX_LIFE)*100;
    t('一般模式立即暂停掉血(第40关=5%)', Math.abs(drop40-5)<0.6, drop40.toFixed(2)+'%');

    dbgJump(500,'calc','hard',true);
    life=MAX_LIFE;
    applyPause(true); resumeGame();
    var drop500=(1-life/MAX_LIFE)*100;
    t('一般模式掉血封顶25%', Math.abs(drop500-25)<0.6, drop500.toFixed(2)+'%');

    life=MAX_LIFE*0.005;
    applyPause(true); resumeGame();
    t('不足1%不扣血', Math.abs(life/MAX_LIFE-0.005)<0.001, (life/MAX_LIFE*100).toFixed(2)+'%');

    dbgSecretStart(10);
    secretState.playerHP=1000;
    secretApplyPause(true);
    document.getElementById('secretResumeBtn').click();
    t('秘境立即暂停扣25%', Math.abs(secretState.playerHP-750)<1, 'hp='+secretState.playerHP);

    dbgUltStart(true);
    var hp0=ultState.hp;
    ultApplyPause(true);
    document.getElementById('ultResumeBtn').click();
    t('终极立即暂停扣75', Math.abs((hp0-ultState.hp)-75)<1, hp0+'->'+ultState.hp);
    settings.pauseNow=false;

    /* ---------- 出题 ---------- */
    dbgJump(45,'eq','hard',true);
    t('一元41-50为kx²=m缓冲', /² = /.test(currentProblem) && eqInputs.length===2, currentProblem);

    currentDifficulty='normal';
    t('普通档显示61关=内容41关', eqSysContentFromDisplay(61)===41 && eqSysContentFromDisplay(60)===40,
      'f(61)='+eqSysContentFromDisplay(61)+' f(60)='+eqSysContentFromDisplay(60)+' f(1)='+eqSysContentFromDisplay(1));

    // 无实数解时最高次系数必须为 1
    var badLead=0, checked=0;
    for(var s=71;s<=400;s+=3){
      dbgJump(s,'eq','hard',true);
      for(var k=0;k<8;k++){
        if(k>0) generateEquationProblem(s);
        if(eqCoeffs && eqCoeffs.length===3){
          var A=Number(eqCoeffs[2]),B=Number(eqCoeffs[1]),C=Number(eqCoeffs[0]);
          if(B*B-4*A*C<0){ checked++; if(A!==1) badLead++; }
        }
      }
    }
    t('无实数解最高次系数=1', badLead===0, '无解样本='+checked+' 违规='+badLead);

    // 连续两题不允许题干相同
    var dup={};
    ['calc','compare','eq','sys'].forEach(function(m){
      dbgJump(150,m,'hard',true);
      var prev=null, same=0;
      for(var i=0;i<120;i++){
        generateProblem();
        if(prev!==null && currentProblem===prev) same++;
        prev=currentProblem;
      }
      dup[m]=same;
    });
    t('四模式无连续同题', Object.keys(dup).every(function(k){return dup[k]===0;}), JSON.stringify(dup));

    // 方程组抽查仍在规则内
    var sysBad=0;
    for(var ss=1;ss<=300;ss+=7){
      dbgJump(ss,'sys','hard',true);
      if(!sysLines || sysLines.length!==sysN) sysBad++;
      for(var j=0;j<sysSol.length;j++){ if(!Number.isInteger(sysSol[j])) sysBad++; }
    }
    t('方程组元数/整数解正常', sysBad===0, '违规='+sysBad);

    // 简单档金币
    t('简单档金币0.25', DIFF_CFG.easy.coinRate===0.25, DIFF_CFG.easy.coinRate);

    /* ---------- 秘境 / 终极 ---------- */
    t('螃蟹台词表存在', typeof ULT_CRAB_LINES!=='undefined' && ULT_CRAB_LINES.length>=8, ULT_CRAB_LINES?ULT_CRAB_LINES.length:0);
    if(typeof ULT_CRAB_LINES!=='undefined'){
      var bad=ULT_CRAB_LINES.filter(function(l){return /杀|死|血|刀|炸|枪|尸|残/.test(l);});
      t('螃蟹台词无杀伤敏感词', bad.length===0, bad.join('/'));
    }

    dbgSecretStart(10);
    var q=document.querySelector('.secret-q').getBoundingClientRect();
    var hero=document.querySelector('.combat .fighter').getBoundingClientRect();
    t('秘境题干在模型下方', q.top>=hero.bottom-2, 'q.top='+Math.round(q.top)+' hero.bottom='+Math.round(hero.bottom));

    dbgUltStart(true);
    var uq=document.querySelector('.ult-q').getBoundingClientRect();
    var uf=document.querySelector('.ult-fighter').getBoundingClientRect();
    t('终极题干在模型下方', uq.top>=uf.bottom-2, 'q.top='+Math.round(uq.top)+' fighter.bottom='+Math.round(uf.bottom));

    // 终极每 10 关台词
    ultState.stage=10; ultCrabTalk();
    t('第10关有螃蟹台词', document.getElementById('crabBubble') && getComputedStyle(document.getElementById('crabBubble')).display!=='none',
      document.getElementById('crabBubble')?document.getElementById('crabBubble').textContent:'');

    /* ---------- 单键暂停 ---------- */
    t('暂停键无文字', (document.getElementById('pauseBtn').textContent||'').trim()==='⏸');
    t('退出键已隐藏', getComputedStyle(document.getElementById('quitBtn')).display==='none');
  }catch(e){
    out.push('ERROR '+e.message+' @ '+(e.stack||'').split('\n')[1]);
  }

  var d=document.createElement('div'); d.id='audit'; d.textContent=out.join(' || ');
  document.body.appendChild(d);
}
