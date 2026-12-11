(function(){
  var o={};
  try{
    var card=document.getElementById('modeTrial');
    var r=card.getBoundingClientRect();
    o.cardRect={x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height)};
    /* 卡片中心 + 上下左右多点命中测试，看落点被谁截胡 */
    var pts=[[r.left+r.width/2,r.top+r.height/2],[r.left+r.width/2,r.top+8],[r.left+r.width/2,r.bottom-8],[r.left+10,r.top+r.height/2]];
    o.hits=pts.map(function(p){
      var el=document.elementFromPoint(p[0],p[1]);
      return el?(el.id||el.className||el.tagName):'null';
    });
    /* 猫咪位置 */
    var cat=document.getElementById('catBuddy');
    if(cat){ var cr=cat.getBoundingClientRect(); o.catRect={x:Math.round(cr.left),y:Math.round(cr.top),w:Math.round(cr.width),h:Math.round(cr.height)}; o.catPE=getComputedStyle(cat).pointerEvents; o.catZ=getComputedStyle(cat).zIndex; }
    /* v430 背景 */
    var bg=document.getElementById('v430Bg');
    if(bg){ o.bgPE=getComputedStyle(bg).pointerEvents; o.bgZ=getComputedStyle(bg).zIndex; var br=bg.getBoundingClientRect(); o.bgRect={w:Math.round(br.width),h:Math.round(br.height)}; }
  }catch(e){ o.err=String(e).slice(0,100); }
  return JSON.stringify(o);
})()
