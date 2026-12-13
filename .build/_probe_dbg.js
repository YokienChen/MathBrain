(function(){
try{
  var q=Trial._gen(11,0);
  var re=/<span class="sys-line">([^<]+?) = (-?\d+)<\/span>/g;
  var m1=re.exec(q.html), m2=re.exec(q.html);
  var coef=function(s){
    s=s.replace(/−/g,'-');
    var o=[0,0,0], re2=/([+-]?)(\d*)\s*(x²|x·y|y²)/g, m;
    while((m=re2.exec(s))){
      var sign=m[1]==='-'?-1:1;
      var num=m[2]===''?1:parseInt(m[2],10);
      var idx=m[3]==='x²'?0:(m[3]==='x·y'?1:2);
      o[idx]=sign*num;
    }
    return o;
  };
  var c1=coef(m1[1]), c2=coef(m2[1]);
  var val=function(c,p){ return c[0]*p[0]*p[0]+c[1]*p[0]*p[1]+c[2]*p[1]*p[1]; };
  return JSON.stringify({html:q.html,pairs:q.pairs,r1:m1[1],r2:m2[2],c1:c1,c2:c2,
    v1a:val(c1,q.pairs[0]),v1b:val(c1,q.pairs[1]),v2a:val(c2,q.pairs[0]),v2b:val(c2,q.pairs[1])});
}catch(e){return JSON.stringify({err:e.message});}
})()
