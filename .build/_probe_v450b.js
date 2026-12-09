(function(){
  var out={};
  out.a=calcCoinsEarned(210,200,'easy');
  out.b=calcCoinsEarned(500,300,'easy');
  var src=document.documentElement.innerHTML;
  var i=src.indexOf("msg+=' · 钥匙 +'");
  out.idx=i;
  out.ctx=i>=0?src.slice(i-40,i+60):'NOT FOUND';
  return JSON.stringify(out);
})()
