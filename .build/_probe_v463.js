(function(){
var out={hints:[],layout:null,err:null};
try{
  for(var d=0;d<4;d++){
    for(var i=0;i<6;i++){
      var q=Trial._gen(3,d);
      out.hints.push({d:d,html:q.html,hint:q.hint,ans:q.ans});
    }
  }
  // 布局：模拟手机宽度下测量
  document.getElementById('modeTrial').click();
  var scr=document.getElementById('trialSelectScreen');
  out.layout={scrW:Math.round(scr.getBoundingClientRect().width),scrollW:scr.scrollWidth,clientW:scr.clientWidth};
  var g=document.getElementById('trialGrid').getBoundingClientRect();
  out.grid=[Math.round(g.left),Math.round(g.right),Math.round(g.width)];
}catch(e){out.err=e.message;}
return JSON.stringify(out);
})()
