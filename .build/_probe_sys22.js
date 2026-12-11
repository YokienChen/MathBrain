(function(){
try{
  var out={};
  for(var d=0;d<4;d++){
    var cnt={},fb=0,same=0,tot=200;
    for(var i=0;i<tot;i++){
      var q=Trial._gen(11,d);
      cnt[q.html]=(cnt[q.html]||0)+1;
      if(q.html.indexOf('x² − y² = −3')>=0) fb++;
      var lines=q.html.split('sys-line').length-1;
      if(lines===2){
        var m=q.html.match(/<span class="sys-line">([^<]+)<\/span><span class="sys-line">([^<]+)<\/span>/);
        if(m&&m[1]===m[2]) same++;
      }
    }
    var keys=Object.keys(cnt);
    keys.sort(function(a,b){return cnt[b]-cnt[a];});
    out['d'+d]={distinct:keys.length,fallback:fb,identicalRows:same,
      top3:keys.slice(0,3).map(function(k){return [cnt[k],k.slice(0,60)];})};
  }
  return JSON.stringify(out);
}catch(e){return JSON.stringify({err:e.message});}
})()
