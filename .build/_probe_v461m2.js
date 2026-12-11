(function(){
  var o={};
  try{
    var card=document.getElementById('modeTrial');
    card.scrollIntoView({block:'center'});
    var r=card.getBoundingClientRect();
    o.cardRect={y:Math.round(r.top),h:Math.round(r.height)};
    var pts=[[r.left+r.width/2,r.top+r.height/2],[r.left+r.width/2,r.top+10],[r.left+r.width/2,r.bottom-10],[r.left+12,r.top+r.height/2],[r.right-12,r.top+r.height/2]];
    o.hits=pts.map(function(p){
      var el=document.elementFromPoint(p[0],p[1]);
      if(!el) return 'null';
      var chain=[]; var e=el;
      while(e && chain.length<4){ chain.push((e.id||e.className&&e.className.toString().slice(0,20)||e.tagName)); e=e.parentElement; }
      return chain.join('<');
    });
    /* 顺便查卡片所有祖先的 pointer-events */
    o.pe=[];
    var e2=card;
    while(e2){ o.pe.push(((e2.id||e2.className&&e2.className.toString().slice(0,24))||e2.tagName)+':'+getComputedStyle(e2).pointerEvents); e2=e2.parentElement; }
  }catch(e){ o.err=String(e).slice(0,100); }
  return JSON.stringify(o);
})()
