(function(){
try{
  var out={};
  var coef=function(s){
    s=s.replace(/−/g,'-');
    var o=[0,0,0], re=/([+-]?)(\d*)\s*(x²|x·y|y²)/g, m;
    while((m=re.exec(s))){
      var sign=m[1]==='-'?-1:1;
      var num=m[2]===''?1:parseInt(m[2],10);
      var idx=m[3]==='x²'?0:(m[3]==='x·y'?1:2);
      o[idx]=sign*num;
    }
    return o;
  };
  for(var d=0;d<4;d++){
    var seen={},fb=0,badVal=0,badEq=0,mx=0;
    var N=150;
    for(var i=0;i<N;i++){
      var q=Trial._gen(11,d);
      if(q.html.indexOf('x² − y² = −3')>=0){ fb++; continue; }
      seen[q.html]=1;
      var re=/<span class="sys-line">([^<]+?) = (-?\d+)<\/span>/g;
      var m1=re.exec(q.html), m2=re.exec(q.html);
      var c1=coef(m1[1]), c2=coef(m2[1]);
      var V1=parseInt(m1[2],10), V2=parseInt(m2[2],10);
      if(V1!==V2) badVal++;
      var val=function(c,p){ return c[0]*p[0]*p[0]+c[1]*p[0]*p[1]+c[2]*p[1]*p[1]; };
      for(var pi=0;pi<q.pairs.length;pi++){
        if(val(c1,q.pairs[pi])!==V1||val(c2,q.pairs[pi])!==V2) badEq++;
      }
      for(var t=0;t<6;t++) mx=Math.max(mx,Math.abs(c1[t%3]),Math.abs(c2[t%3]));
    }
    out['d'+d]={fallback:fb,distinct:Object.keys(seen).length,badVal:badVal,badEq:badEq,maxCoef:mx};
  }
  return JSON.stringify(out);
}catch(e){return JSON.stringify({err:e.message});}
})()
