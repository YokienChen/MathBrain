window.addEventListener('load', function(){
  setTimeout(function(){
    var f=document.querySelector('iframe');
    var d=f.contentDocument, w=f.contentWindow;
    var out=['vw='+w.innerWidth];
    var combat=d.querySelector('.combat');
    if(combat){
      var cr=combat.getBoundingClientRect();
      out.push('combat='+Math.round(cr.left)+'..'+Math.round(cr.right));
      Array.prototype.forEach.call(combat.children,function(el){
        var r=el.getBoundingClientRect();
        out.push((el.id||el.className)+'['+Math.round(r.left)+'..'+Math.round(r.right)+' w'+Math.round(r.width)+']');
      });
      var sc=d.querySelector('.secret-q').getBoundingClientRect();
      out.push('q top='+Math.round(sc.top));
    }
    var box=document.createElement('div'); box.id='diag'; box.textContent=out.join(' | ');
    document.body.appendChild(box);
  },1200);
});
