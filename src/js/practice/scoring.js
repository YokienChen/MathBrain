/* ================= 判题 ================= */
/* v4.5.4：答题速度系数——超过 20 秒一律按 20 秒计（c 保底 1），
   慢题不再得 0 分 / 倒扣分（旧公式 elapsed=30 时 c=-1 会负分） */
function speedCoef(elapsed){
  const t=Math.min(Number(elapsed)||0,20);
  return Math.ceil((5-t*0.2)*10)/10;
}
function checkAnswer(){
  if(!gameActive || answerLocked) return;
  if(currentMode!=='eq' && currentMode!=='sys' && currentInput==="") return;   // 空输入直接忽略，防止连点重复判题（解方程/方程组走答题框）
  const elapsed=(Date.now()-startTime)/1000;
  let correct;
  if(currentMode==='calc'){
    let u;
    try{ u=BigInt(currentInput); }catch(e){ return; }
    correct=(u===currentAnswer);
  }else if(currentMode==='eq'){
    // v2.3.3：每个数字框填一个整数解，某解可填 1~重数 次（重根=两个相同的解），其余框 N/A；顺序无关
    if(eqInputs.some(v=>v==='')) return;
    const nums=[];
    for(const v of eqInputs){
      if(v==='N/A') continue;
      if(!/^-?\d+$/.test(v)) return;            // 只有负号等无效内容不判
      nums.push(parseInt(v,10));
    }
    if(nums.length>eqInputs.length){ correct=false; }
    else{
      const cnt={};
      let bad=false;
      for(const v of nums){
        cnt[v]=(cnt[v]||0)+1;
        if(!eqRootMult[v] || cnt[v]>eqRootMult[v]) bad=true;   // 非解 / 填得比重数还多
      }
      for(const r of eqRoots) if(!cnt[r]) bad=true;            // 每个不同的解至少要填一次
      correct=!bad;
    }
  }else if(currentMode==='sys'){
    // v2.4.0 方程组：n 个框与未知数一一对应，逐个填整数解
    if(sysInputs.length!==sysSol.length) return;
    if(sysInputs.some(v=>!/^-?\d+$/.test(v))) return;   // 空框 / 只有负号不判
    correct=sysInputs.every((v,i)=>parseInt(v,10)===sysSol[i]);
  }else{
    correct=(currentInput===currentAnswer);  // '<' '=' '>'
  }

  countQuestion();                           // v3.0.0：每 30 题一个礼盒
  if(correct){
    answerLocked=true;                       // 立刻上锁，防止连点重复得分/回血
    streak++;
    wrongStreak=0;                           // v8.7：答对清零连续错误数
    life=Math.min(MAX_LIFE,life+40/3);
    const a=currentStage;
    const b=Math.max(15,streak+20);
    const c=speedCoef(elapsed);
    score+=Math.ceil(a*b*c);
    V430.onCorrect({gain:Math.ceil(a*b*c),streak:streak,elapsed:elapsed});
    currentStage++;

    const passed=currentStage-1;
    // v3.1.4：突破个人最高分优先于每 10 关特效；同一局只庆祝一次
    const brokeRecord=!recordBroken && bestScoreBeforeRun>0 && score>bestScoreBeforeRun;
    if(brokeRecord){
      recordBroken=true;
      spawnStars(true);
      showMilestone('突破最高分！');
    }else if(passed%10===0){
      spawnStars(false);
      showMilestone('第 '+passed+' 关达成 ✦');
    }
    if(passed%5===0) catPraise();                // v1.1.0：猫咪鼓励从每10关改为每5关

    problemText.style.color='#4caf50';
    if(typeof debugFastMode!=='undefined' && debugFastMode){
      problemText.style.color='#ffeb3b';
      generateProblem();
      answerLocked=false;                    // v2.2.4 控制台：跳过切题动画延迟
    }else{
      setTimeout(()=>{
        if(pauseArmed){ applyPause(); return; } // v1.1.0：切下一题瞬间才真正暂停，不提前透题
        problemText.style.color='#ffeb3b';
        generateProblem();
        answerLocked=false;                    // 新题就绪后解锁
      },300);
    }
  }else{
    streak-=2;
    V430.onWrong();
    wrongStreak++;                             // v8.7：连续错误数+1（答对时清零）
    AudioSys.sfx('knife');                      // v2.5.0：挨刀音效
    catFocus();                                // 答错时猫咪冒提醒气泡
    if(currentMode==='compare'){
      // 比大小：答错立即进下一关（本题 0 分），上锁防连点误触
      // v8.7：扣血百分比 = 8 + 关卡数÷40 + 连续错误数×3（%），扣血 = MAX_LIFE × 该百分比 ÷ 100
      const lossPct=8 + currentStage/40 + wrongStreak*3;
      life=Math.max(0,life-MAX_LIFE*lossPct/100);
      currentInput="";updateInputDisplay();
      if(life<=0){endGame();return;}        // 本题未通过，关号不增加
      currentStage++;
      problemText.style.color='#f44336';
      answerLocked=true;
      if(typeof debugFastMode!=='undefined' && debugFastMode){
        problemText.style.color='#ffeb3b';
        generateProblem();
        answerLocked=false;
      }else{
        setTimeout(()=>{
          if(pauseArmed){ applyPause(); return; } // v1.1.0：比大小答错切题时同样先拦截
          problemText.style.color='#ffeb3b';
          generateProblem();
          answerLocked=false;
        },280);
      }
    }else{
      life=Math.max(0,life-3);
      if(currentMode==='eq'){
        // v2.3.0 解方程：答错血量同心算，框全清空但不进下一题
        eqInputs=eqInputs.map(()=>'' );
        eqSel=0;
        eqRenderBoxes();
      }else if(currentMode==='sys'){
        // v2.4.0 方程组：答错同心算扣血，框全清空但不进下一题
        sysInputs=sysInputs.map(()=>'' );
        sysSel=0;
        sysRenderBoxes();
      }
      currentInput="";updateInputDisplay();
      problemText.style.color='#f44336';
      setTimeout(()=>{problemText.style.color='#ffeb3b';},300);
      if(life<=0){endGame();return;}
    }
  }
  updateUI();
}

function updateUI(){
  stageNum.textContent=currentStage;
  lifeValue.textContent=Math.round(life/MAX_LIFE*100)+'%';
  lifeFill.style.width=(life/MAX_LIFE*100)+'%';
  scoreValue.textContent=Math.round(score);
  V430.updateStrip();
}

