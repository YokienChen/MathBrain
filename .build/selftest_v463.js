  // ===== v4.6.3 火焰题秘境式提示 + 选关页出界修复 =====
  t('v4.6.3 版本号',GAME_VERSION==='4.6.3');
  t('v4.6.3 火焰题提示为秘境式（不再送另一个因数）',(function(){
    for(var i=0;i<40;i++){
      var q=Trial._gen(3,i%4);
      if(!q.hint) return false;
      if(q.hint.indexOf('提示：')!==0) return false;
      if(q.hint.indexOf('另一个因数')>=0) return false;
      if(q.hint.indexOf('🔥 ×')>=0) return false;
      if(q.hint.indexOf('位是')<0) return false;
    }
    return true;
  })());
  t('v4.6.3 秘境式提示可唯一锁定答案',(function(){
    function dAt(n,p){ return Math.floor(Math.round(Math.abs(n))/Math.pow(10,p))%10; }
    var NAME={'个':0,'十':1,'百':2,'千':3,'万':4,'十万':5,'百万':6};
    for(var i=0;i<40;i++){
      var q=Trial._gen(3,i%4);
      var parts=q.html.split(' × ');
      if(parts.length!==2) return false;
      var cands=[];
      for(var dg=0;dg<=9;dg++){
        var ops=parts.map(function(p){
          if(p.indexOf('🔥')>=0) return Number(p.replace('🔥',String(dg)));
          return Number(p);
        });
        cands.push({ans:ops[0]*ops[1]});
      }
      var hs=q.hint.replace('提示：','').split('　');
      for(var hi=0;hi<hs.length;hi++){
        var m=hs[hi].match(/^[①②③④](.+?)位是(\d+)$/);
        if(!m||NAME[m[1]]===undefined) return false;
        var p=NAME[m[1]], v=Number(m[2]);
        cands=cands.filter(function(c){ return dAt(c.ans,p)===v; });
      }
      if(cands.length!==1||cands[0].ans!==Number(q.ans)) return false;
    }
    return true;
  })());
  t('v4.6.3 选关/试炼页宽度已改 min(560px,100%) 无出界',(function(){
    var cssText='';
    document.querySelectorAll('style').forEach(function(s){ cssText+=s.textContent; });
    return cssText.indexOf('min(560px,94vw)')<0 && cssText.indexOf('min(560px,100%)')>=0;
  })());
