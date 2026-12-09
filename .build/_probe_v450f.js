(async function(){
  var out={};
  try{
    var gs=document.getElementById('gameScreen'); var keep=gs.style.display;
    gs.style.display='flex';
    var cat=document.getElementById('catBuddy');
    cat.scrollIntoView({block:'center'});
    await new Promise(function(r){setTimeout(r,150);});
    var r=cat.getBoundingClientRect();
    var hit=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2);
    out.hit=(hit===cat)||cat.contains(hit);
    out.hitDesc=hit?(hit.id||hit.className||hit.tagName):'null';
    // 完整链路：真实点击 → 抖动 class + 猫语音气泡
    var shook=false;
    var handler=function(){ shook=true; };
    hit.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
    await new Promise(function(r){setTimeout(r,80);});
    out.shakeClass=cat.className.indexOf('v430-cat-shake')>=0;
    gs.style.display=keep;
  }catch(e){ out.error=String(e); }
  return JSON.stringify(out);
})()
