(function(){
try{
  var out={okCnt:0,failCnt:0,wrongRej:0,wrongAcc:0,ex:[]};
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
    for(var t=0;t<8;t++){
      Trial.open(); Trial.start(11,d);
      var st=Trial._state();
      if(!st||!st.q||st.q.kind!=='sys22'){ continue; }
      var q=st.q, kb=document.getElementById('trialKb');
      /* 像玩家一样：全格点解方程组 */
      var re=/<span class="sys-line">([^<]+?) = (-?\d+)<\/span>/g;
      var m1=re.exec(q.html), m2=re.exec(q.html);
      var c1=coef(m1[1]), c2=coef(m2[1]);
      var V1=parseInt(m1[2],10), V2=parseInt(m2[2],10);
      var val=function(c,p){ return c[0]*p[0]*p[0]+c[1]*p[0]*p[1]+c[2]*p[1]*p[1]; };
      var sols=[];
      for(var x=-10;x<=10;x++){ if(!x) continue;
        for(var y=-10;y<=10;y++){ if(!y) continue;
          if(val(c1,[x,y])===V1&&val(c2,[x,y])===V2) sols.push([x,y]);
        } }
      if(sols.length!==2){ out.ex.push({t:'sols!=2',d:d,n:sols.length,html:q.html}); }
      /* 输入枚举出的解（玩家真实解） → 必须判对 */
      for(var a=0;a<4;a++){
        document.getElementById('t6In'+a).click();
        var v=String(sols[a<2?0:1][a%2]);
        if(v.charAt(0)==='-'){ kb.querySelector('[data-k="−"]').click(); v=v.slice(1); }
        for(var c=0;c<v.length;c++) kb.querySelector('[data-k="'+v[c]+'"]').click();
      }
      var before=st.torch;
      kb.querySelector('.key-submit').click();
      if(Trial._state().torch<before) out.okCnt++; else { out.failCnt++; if(out.ex.length<3) out.ex.push({t:'correct rejected',d:d,html:q.html,sols:JSON.stringify(sols),stored:JSON.stringify(q.pairs)}); }
      /* 再来一题，故意输错 → 必须判错 */
      Trial.open(); Trial.start(11,d);
      var st2=Trial._state();
      if(st2&&st2.q&&st2.q.kind==='sys22'){
        var kb2=document.getElementById('trialKb');
        var bad=[[ -1,-1],[ -1,-1]];
        for(var a2=0;a2<4;a2++){
          document.getElementById('t6In'+a2).click();
          var v2=String(bad[a2<2?0:1][a2%2]);
          if(v2.charAt(0)==='-'){ kb2.querySelector('[data-k="−"]').click(); v2=v2.slice(1); }
          for(var c2=0;c2<v2.length;c2++) kb2.querySelector('[data-k="'+v2[c2]+'"]').click();
        }
        var tb2=st2.torch;
        kb2.querySelector('.key-submit').click();
        if(Trial._state().torch>=tb2) out.wrongRej++; else out.wrongAcc++;
      }
    }
  }
  var ss=document.getElementById('startScreen'); if(ss.style.display!=='flex') ss.style.display='flex';
  return JSON.stringify(out);
}catch(e){return JSON.stringify({err:e.message});}
})()
