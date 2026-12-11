(function(){
try{
  var out={eqSamples:[],sysFail:null};
  for(var d=0;d<2;d++){
    for(var i=0;i<3;i++){
      var q=Trial._gen(7,d);
      out.eqSamples.push({d:d,kind:q.kind,html:q.html,tail:JSON.stringify(q.html.slice(-8))});
    }
  }
  /* sys22 解析失败样本 */
  var re=/<span class="sys-line">([^<]+?) = (-?\d+)<\/span>/g;
  var q=Trial._gen(11,3);
  var m1=re.exec(q.html), m2=re.exec(q.html);
  out.sysFail={html:q.html,pairs:q.pairs,m1:m1?m1[1]:null,m2:m2?m2[1]:null};
  return JSON.stringify(out);
}catch(e){return JSON.stringify({err:e.message});}
})()
