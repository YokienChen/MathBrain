(async function(){
  var out={};
  try{
    /* 1) 猫咪命中诊断：看猫中心点上到底是什么元素 */
    var gs=document.getElementById('gameScreen'); var keep=gs.style.display;
    gs.style.display='flex';
    var cat=document.getElementById('catBuddy');
    var r=cat.getBoundingClientRect();
    var x=r.left+r.width/2, y=r.top+r.height/2;
    var hit=document.elementFromPoint(x,y);
    out.catRect={w:r.width,h:r.height,x:x,y:y};
    out.hitTag=hit?hit.tagName+'#'+(hit.id||'')+'.'+(hit.className&&hit.className.toString().slice(0,30)):'null';
    out.catPE=getComputedStyle(cat).pointerEvents;
    // 检查 v430Bg 是否挡路
    var bg=document.getElementById('v430Bg');
    out.bgPE=bg?getComputedStyle(bg).pointerEvents:'no-bg';
    out.bgZ=bg?getComputedStyle(bg).zIndex:'';
    out.catZ=getComputedStyle(cat).zIndex;
    gs.style.display=keep;

    /* 2) 秘境选关网格 */
    try{
      renderSecretGrid();
      var cells=document.querySelectorAll('.secret-cell');
      out.secretCells=cells.length;
      out.first=cells[0]?cells[0].textContent.slice(0,6):'';
      out.last=cells[cells.length-1].textContent.slice(0,8);
    }catch(e){ out.secretErr=String(e); }

    /* 3) 35-39 补发（正确存档 key） */
    try{
      var saves={};
      for(var k=35;k<=39;k++) saves[k]={best:100+k,stars:2};
      localStorage.setItem('mathbrain_secret_v1',JSON.stringify(saves));
      var v7=loadV7(); var k0=v7.keys;
      var got=migrateSecretKeys35();
      var v72=loadV7();
      out.keys35={got:got,added:v72.keys-k0,has36:v72.keyClaimed.indexOf(36)>=0,has34:v72.keyClaimed.indexOf(34)>=0};
    }catch(e){ out.keys35err=String(e); }
  }catch(e){ out.error=String(e); }
  return JSON.stringify(out);
})()
