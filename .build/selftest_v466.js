  // ===== v4.6.6 两仪归元地狱难度构造式出题 =====
  t('v4.6.6 版本号',GAME_VERSION==='4.6.6');
  t('v4.6.6 地狱难度不再出固定兜底题（60 次零 fallback）',(function(){
    for(var i=0;i<60;i++){
      var q=Trial._gen(11,3);
      if(q.html.indexOf('x² − y² = −3')>=0) return false;
    }
    return true;
  })());
  t('v4.6.6 地狱难度两行方程不再一模一样（60 次）',(function(){
    for(var i=0;i<60;i++){
      var q=Trial._gen(11,3);
      var m=q.html.match(/<span class="sys-line">([^<]+)<\/span><span class="sys-line">([^<]+)<\/span>/);
      if(!m||m[1]===m[2]) return false;
    }
    return true;
  })());
  t('v4.6.6 地狱难度题目多样性（60 次至少 15 种）',(function(){
    var set={};
    for(var i=0;i<60;i++){ set[Trial._gen(11,3).html]=1; }
    return Object.keys(set).length>=15;
  })());
  t('v4.6.6 地狱难度解对有效且唯一（全格点恰 2 公共解）',(function(){
    for(var i=0;i<20;i++){
      var q=Trial._gen(11,3);
      /* 从 html 提取两行二次系数与右值，验证 pairs 两点均满足、且全格点无第三解 */
      var re=/<span class="sys-line">([^<]+?) = (-?\d+)<\/span>/g;
      var m1=re.exec(q.html), m2=re.exec(q.html);
      if(!m1||!m2) return false;
      var coef=function(s){
        /* 宽松解析：去空格（fmtQuadRow 输出 ' − 7xy' 负号两侧有空格）+ 缺项处理 */
        s=s.replace(/−/g,'-').replace(/\s/g,'');
        var out=[0,0,0], re=/([+-]?)(\d*)(x²|xy|y²)/g, m;
        while((m=re.exec(s))){
          var sign=m[1]==='-'?-1:1;
          var num=m[2]===''?1:parseInt(m[2],10);
          var idx=m[3]==='x²'?0:(m[3]==='xy'?1:2);
          out[idx]=sign*num;
        }
        return out;
      };
      var c1=coef(m1[1]), c2=coef(m2[1]);
      if(!c1||!c2) return false;
      var V1=parseInt(m1[2],10), V2=parseInt(m2[2],10);
      var val=function(c,p){ return c[0]*p[0]*p[0]+c[1]*p[0]*p[1]+c[2]*p[1]*p[1]; };
      var nOk=0;
      for(var x=-10;x<=10;x++){
        if(x===0) continue;
        for(var y=-10;y<=10;y++){
          if(y===0) continue;
          var v1=val(c1,[x,y]), v2=val(c2,[x,y]);
          if(v1===V1&&v2===V2&&v1===v2) nOk++;
        }
      }
      if(nOk!==2) return false;
      /* pairs 两点必须是这 2 个解 */
      var pts={};
      for(var x2=-10;x2<=10;x2++){ if(!x2)continue; for(var y2=-10;y2<=10;y2++){ if(!y2)continue;
        var a=val(c1,[x2,y2]), b=val(c2,[x2,y2]);
        if(a===V1&&b===V2&&a===b) pts[x2+','+y2]=1; } }
      if(!pts[q.pairs[0][0]+','+q.pairs[0][1]]) return false;
      if(!pts[q.pairs[1][0]+','+q.pairs[1][1]]) return false;
    }
    return true;
  })());
  t('v4.6.6 简单/普通/大师难度不受影响（各 30 次无 fallback、无重复行）',(function(){
    for(var d=0;d<3;d++){
      for(var i=0;i<30;i++){
        var q=Trial._gen(11,d);
        if(q.html.indexOf('x² − y² = −3')>=0) return false;
        var m=q.html.match(/<span class="sys-line">([^<]+)<\/span><span class="sys-line">([^<]+)<\/span>/);
        if(!m||m[1]===m[2]) return false;
      }
    }
    return true;
  })());
  t('v4.6.6 一元二次/三次题干不再出现 "= 0 = 0"（各 60 次）',(function(){
    for(var d=0;d<4;d++){
      for(var i=0;i<60;i++){
        var q2=Trial._gen(7,d), q3=Trial._gen(8,d);
        if(q2.html.indexOf('= 0 = 0')>=0||q3.html.indexOf('= 0 = 0')>=0) return false;
        if(q2.html.slice(-4)!==' = 0'||q3.html.slice(-4)!==' = 0') return false;
      }
    }
    return true;
  })());
  t('v4.6.6 多位数连续输入不跳框 + 负号键可切换（真实按键模拟）',(function(){
    Trial.open(); Trial.start(11,0);                 // 两仪归元 → 4 个输入框
    var kb=document.getElementById('trialKb');
    kb.querySelector('[data-k="1"]').click();
    kb.querySelector('[data-k="2"]').click();
    var st1=Trial._state();
    var ok1=(st1.answers[0]==='12'&&st1.sel===0);    // 不自动跳框，两位数连续输入
    kb.querySelector('[data-k="−"]').click();        // 负号 → '-12'（ASCII）
    var ok2=(Trial._state().answers[0]==='-12');
    document.getElementById('t6In1').click();        // 点框切换
    kb.querySelector('[data-k="7"]').click();
    var st3=Trial._state();
    var ok3=(st3.answers[1]==='7'&&st3.answers[0]==='-12'&&st3.sel===1);
    /* 恢复现场，避免污染其它自检断言 */
    document.getElementById('trialBackBtn').click();
    var ss=document.getElementById('startScreen');
    if(ss.style.display!=='flex'){ ss.style.display='flex'; }
    return ok1&&ok2&&ok3;
  })());
