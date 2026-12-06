window.addEventListener('DOMContentLoaded',function(){
  setTimeout(function(){
    var out=[];
    out.push('inner='+window.innerWidth+' doc='+document.documentElement.scrollWidth+' body='+document.body.scrollWidth);
    var wide=[];
    document.querySelectorAll('body *').forEach(function(el){
      var r=el.getBoundingClientRect();
      if(r.right>window.innerWidth+1 && r.width>0 && getComputedStyle(el).position!=='fixed'){
        wide.push((el.id||el.className||el.tagName)+'#'+Math.round(r.width)+'@'+Math.round(r.left)+'-'+Math.round(r.right));
      }
    });
    out.push('overflow('+wide.length+'): '+wide.slice(0,12).join(' ; '));
    var d=document.createElement('div'); d.id='diag'; d.textContent=out.join(' | ');
    document.body.appendChild(d);
  },250);
});
