(function(){
try{
  var out={sys22wrong:{pass:0,fail:0,ex:[]},eqWrong:{pass:0,fail:0,ex:[]},eqRootOK:{pass:0,fail:0}};
  /* 1) sys22：故意输错答案，看是否会被判对 */
  for(var i=0;i<12;i++){
    Trial.open(); Trial.start(11,0);
    var st=Trial._state();
    if(!st||!st.q||st.q.kind!=='sys22'){ document.getElementById('trialHomeBtn').click(); continue; }
    var q=st.q, kb=document.getElementById('trialKb');
    /* 输入与正确答案完全不同的垃圾值 */
    var wrongNums=['999','-999','7','-7'];
    for(var a2=0;a2<4;a2++){
      document.getElementById('t6In'+a2).click();
      var v2=wrongNums[a2];
      if(v2.charAt(0)==='-'){ kb.querySelector('[data-k="−"]').click(); v2=v2.slice(1); }
      for(var c2=0;c2<v2.length;c2++) kb.querySelector('[data-k="'+v2[c2]+'"]').click();
    }
    var torchBefore=st.torch;
    kb.querySelector('.key-submit').click();
    var after=Trial._state();
    if(after.torch<torchBefore){ out.sys22wrong.pass++; if(out.sys22wrong.ex.length<3) out.sys22wrong.ex.push({html:q.html.replace(/<[^>]+>/g,' '),pairs:JSON.stringify(q.pairs)}); }
    else out.sys22wrong.fail++;
    document.getElementById('trialHomeBtn').click();
  }
  /* 2) eq 重根题：输正确答案，看重根是否判对 */
  for(var d=0;d<4;d++){
    for(var t=0;t<80;t++){
      Trial.open(); Trial.start(9,d);  /* L10 一元二次 */
      var st2=Trial._state();
      if(!st2||!st2.q){ continue; }
      var q2=st2.q;
      if(q2.kind!=='eq'){ continue; }
      var multKeys=Object.keys(q2.mult);
      var isRepeated=multKeys.some(function(k){ return q2.mult[k]>=2; });
      if(!isRepeated) { document.getElementById('trialHomeBtn').click(); continue; }
      var kb2=document.getElementById('trialKb');
      var n=st2.answers.length, seq=[];
      for(var k in q2.mult){ var m2=q2.mult[k]; for(var j=0;j<m2;j++) seq.push(parseInt(k,10)); }
      for(var a3=0;a3<n;a3++){
        document.getElementById('t6In'+a3).click();
        if(a3>=seq.length){ var na=kb2.querySelector('[data-k="N/A"]'); if(na) na.click(); continue; }
        var v3=String(seq[a3]);
        if(v3.charAt(0)==='-'){ kb2.querySelector('[data-k="−"]').click(); v3=v3.slice(1); }
        for(var c3=0;c3<v3.length;c3++) kb2.querySelector('[data-k="'+v3[c3]+'"]').click();
      }
      var tb=st2.torch;
      kb2.querySelector('.key-submit').click();
      var af=Trial._state();
      var okJudge=af.torch<tb;
      var key='d'+d;
      out.eqRootOK[key]=out.eqRootOK[key]||{pass:0,fail:0,html:[],inputs:[]};
      if(okJudge) out.eqRootOK[key].pass++; else { out.eqRootOK[key].fail++; if(out.eqRootOK[key].html.length<2){ out.eqRootOK[key].html.push(q2.html); out.eqRootOK[key].inputs.push(JSON.stringify(af.answers)); } }
      document.getElementById('trialHomeBtn').click();
      break;
    }
  }
  var ss=document.getElementById('startScreen'); if(ss.style.display!=='flex') ss.style.display='flex';
  return JSON.stringify(out);
}catch(e){return JSON.stringify({err:e.message});}
})()
