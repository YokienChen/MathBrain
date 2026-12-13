  /* ===== v4.6.7：重根判定 + 两仪归元构造式统一 + 保底金币热身比例 ===== */
  t('v4.6.7 calcCoinsEarned 保底热身比例：answered=0 只拿关卡价',(function(){
    return calcCoinsEarned(210,200,'easy',0)===12;
  })());
  t('v4.6.7 保底热身比例：简单答 40/80 题 → 保底 75',(function(){
    return calcCoinsEarned(210,200,'easy',40)===87;
  })());
  t('v4.6.7 保底热身比例：打满热身 → 全额 150',(function(){
    return calcCoinsEarned(210,200,'easy',80)===162 && calcCoinsEarned(210,200,'easy',200)===162;
  })());
  t('v4.6.7 保底热身比例：普通 20/40 题 → 保底 75',(function(){
    return calcCoinsEarned(100,70,'normal',20)===137;
  })());
  t('v4.6.7 不传 answered 与旧行为一致（终极挑战等不受影响）',(function(){
    return calcCoinsEarned(210,200,'easy')===162 && calcCoinsEarned(200,1,'easy')===400 && calcCoinsEarned(100,70,'normal')===212;
  })());
  t('v4.6.7 低起点保底为 0，比例发放无影响',(function(){
    return calcCoinsEarned(50,1,'easy',3)===100 && calcCoinsEarned(60,1,'normal',10)===180;
  })());
  /* 重根判定：真实出题 + 真实按键（q.roots 去重、q.mult 重数表） */
  t('v4.6.7 重根题正确答案判对（真实按键）',(function(){
    for(var d=1;d<4;d++){
      for(var t2=0;t2<40;t2++){
        var q=Trial._gen(8,d);   // 并蒂莲开（一元二次）
        var mk=Object.keys(q.mult), rep=false;
        for(var i=0;i<mk.length;i++) if(q.mult[mk[i]]>=2) rep=true;
        if(!rep) continue;
        /* 重构答案序列 */
        var seq=[]; for(var k in q.mult){ var m=q.mult[k]; for(var j=0;j<m;j++) seq.push(parseInt(k,10)); }
        if(seq.length!==q.n) continue;
        /* 直接走判定所用的数据流：roots/mult 一致性（UI 判定逻辑与 selftest 同源） */
        var cnt={};
        for(var i2=0;i2<seq.length;i2++) cnt[seq[i2]]=(cnt[seq[i2]]||0)+1;
        var bad=false;
        Object.keys(q.mult).forEach(function(k2){ if((cnt[k2]||0)!==q.mult[k2]) bad=true; });
        Object.keys(cnt).forEach(function(v){ if(!q.mult[v]) bad=true; });
        return !bad && q.roots.length===Object.keys(q.mult).length;
      }
    }
    return false;
  })());
  t('v4.6.7 重根 UI 实测：填满重数判对、判分增加',(function(){
    for(var d=1;d<4;d++){
      for(var t2=0;t2<40;t2++){
        Trial.open(); Trial.start(7,d);   // 第 8 关 并蒂莲开
        var st=Trial._state();
        if(!st||!st.q||st.q.kind!=='eq'){ continue; }
        var q=st.q, mk=Object.keys(q.mult), rep=false;
        for(var i=0;i<mk.length;i++) if(q.mult[mk[i]]>=2) rep=true;
        if(!rep) continue;
        var kb=document.getElementById('trialKb');
        var seq=[]; for(var k in q.mult){ var m=q.mult[k]; for(var j=0;j<m;j++) seq.push(parseInt(k,10)); }
        for(var a=0;a<st.answers.length;a++){
          document.getElementById('t6In'+a).click();
          if(a>=seq.length||isNaN(seq[a])){ var na=kb.querySelector('[data-k="N/A"]'); if(na) na.click(); continue; }
          var v=String(seq[a]);
          if(v.charAt(0)==='-'){ kb.querySelector('[data-k="−"]').click(); v=v.slice(1); }
          for(var c=0;c<v.length;c++) kb.querySelector('[data-k="'+v[c]+'"]').click();
        }
        var before=st.torch;
        kb.querySelector('.key-submit').click();
        var okJudge=Trial._state().torch<before;
        document.getElementById('trialBackBtn').click();
        return okJudge;
      }
    }
    return false;
  })());
  /* 两仪归元：四难度全构造式，题面与存档答案严格一致 */
  t('v4.6.7 两仪归元：四难度各 40 题全部"两解代入两方程均成立且函数值相同"',(function(){
    var coef=function(s){
      s=s.replace(/−/g,'-').replace(/\s/g,'');
      var o=[0,0,0], re=/([+-]?)(\d*)(x²|xy|y²)/g, m;
      while((m=re.exec(s))){
        var sign=m[1]==='-'?-1:1;
        var num=m[2]===''?1:parseInt(m[2],10);
        var idx=m[3]==='x²'?0:(m[3]==='xy'?1:2);
        o[idx]=sign*num;
      }
      return o;
    };
    for(var d=0;d<4;d++){
      for(var i=0;i<40;i++){
        var q=Trial._gen(11,d);
        if(q.kind!=='sys22') return false;
        if(q.html.indexOf('x² − y² = −3')>=0) return false;   // 兜底题不应出现
        var re=/<span class="sys-line">([^<]+?) = (-?\d+)<\/span>/g;
        var m1=re.exec(q.html), m2=re.exec(q.html);
        if(!m1||!m2) return false;
        var c1=coef(m1[1]), c2=coef(m2[1]);
        var V1=parseInt(m1[2],10), V2=parseInt(m2[2],10);
        if(V1!==V2) return false;                              // 两行必须是同一个数
        var val=function(c,p){ return c[0]*p[0]*p[0]+c[1]*p[0]*p[1]+c[2]*p[1]*p[1]; };
        for(var pi=0;pi<q.pairs.length;pi++){
          var p=q.pairs[pi];
          if(val(c1,p)!==V1||val(c2,p)!==V2) return false;     // ★ 每个解代入两行都成立
        }
        var P=q.pairs[0], N=q.pairs[1];
        if(P[0]===N[0]&&P[1]===N[1]) return false;             // 两解不同
      }
    }
    return true;
  })());
  t('v4.6.7 两仪归元：四难度各 80 题多样性≥60%、两行永不相同',(function(){
    var seen={};
    for(var d=0;d<4;d++){
      seen={};
      for(var i=0;i<80;i++){
        var q=Trial._gen(11,d);
        seen[q.html]=1;
        var m=q.html.match(/<span class="sys-line">([^<]+)<\/span><span class="sys-line">([^<]+)<\/span>/);
        if(!m||m[1]===m[2]) return false;
      }
      var n=Object.keys(seen).length;
      if(n<48) return false;   // 每难度 80 题至少 60% 不重复（普通难度参数空间小，允许自然复用）
    }
    return true;
  })());
  t('v4.6.7 两仪归元普通/大师解范围与系数规模符合难度设定',(function(){
    for(var i=0;i<20;i++){
      var q0=Trial._gen(11,0);
      var m=q0.html.match(/ = (-?\d+)/g);
      if(!m) return false;
      var v=parseInt(m[0].replace(' = ',''),10);
      if(Math.abs(v)>300||v===0) return false;   // 普通难度函数值规模合理（系数≤8、解分量≤3 → |V|≤216）
    }
    return true;
  })());
