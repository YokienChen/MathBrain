(function(){
try{
  var out={eq:null,sys:null};
  /* eq 断言逐步查 */
  var eqBad=null;
  outer:
  for(var d=0;d<4;d++){
    for(var i=0;i<60;i++){
      var q2=Trial._gen(7,d), q3=Trial._gen(8,d);
      if(!q2||!q3){ eqBad={d:d,i:i,reason:'null',k2:q2&&q2.kind,k3:q3&&q3.kind}; break outer; }
      if(q2.html.indexOf('= 0 = 0')>=0){ eqBad={d:d,i:i,reason:'double0',html:q2.html}; break outer; }
      if(q3.html.indexOf('= 0 = 0')>=0){ eqBad={d:d,i:i,reason:'double0-3',html:q3.html}; break outer; }
      if(q2.html.slice(-4)!=='= 0'){ eqBad={d:d,i:i,reason:'tail2',tail:JSON.stringify(q2.html.slice(-6))}; break outer; }
      if(q3.html.slice(-4)!=='= 0'){ eqBad={d:d,i:i,reason:'tail3',tail:JSON.stringify(q3.html.slice(-6)),html:q3.html}; break outer; }
    }
  }
  out.eq=eqBad||'all-pass';
  /* sys22 断言逐步查 */
  var sysBad=null;
  outer2:
  for(var n=0;n<20;n++){
    var q=Trial._gen(11,3);
    var re=/<span class="sys-line">([^<]+?) = (-?\d+)<\/span>/g;
    var m1=re.exec(q.html), m2=re.exec(q.html);
    if(!m1||!m2){ sysBad={n:n,reason:'noMatch',html:q.html}; break outer2; }
    var coef=function(s){
      s=s.replace(/−/g,'-');
      var o=[0,0,0], rg=/([+-]?)(\d*)(x²|xy|y²)/g, m;
      while((m=rg.exec(s))){
        var sign=m[1]==='-'?-1:1;
        var num=m[2]===''?1:parseInt(m[2],10);
        var idx=m[3]==='x²'?0:(m[3]==='xy'?1:2);
        o[idx]=sign*num;
      }
      return o;
    };
    var c1=coef(m1[1]), c2=coef(m2[1]);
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
    if(nOk!==2){ sysBad={n:n,reason:'nOk',nOk:nOk,c1:c1,c2:c2,V1:V1,V2:V2,m1:m1[1],m2:m2[1],html:q.html}; break outer2; }
    var pts={};
    for(var x2=-10;x2<=10;x2++){ if(!x2)continue; for(var y2=-10;y2<=10;y2++){ if(!y2)continue;
      var a=val(c1,[x2,y2]), b=val(c2,[x2,y2]);
      if(a===V1&&b===V2&&a===b) pts[x2+','+y2]=1; } }
    var p0=q.pairs[0][0]+','+q.pairs[0][1], p1=q.pairs[1][0]+','+q.pairs[1][1];
    if(!pts[p0]){ sysBad={n:n,reason:'pair0',p0:p0,html:q.html}; break outer2; }
    if(!pts[p1]){ sysBad={n:n,reason:'pair1',p1:p1,html:q.html}; break outer2; }
  }
  out.sys=sysBad||'all-pass';
  return JSON.stringify(out);
}catch(e){return JSON.stringify({err:e.message,stack:(e.stack||'').slice(0,300)});}
})()
