(async function(){
  var out={steps:[]};
  try{
    /* 1) 猫咪真实点击命中：pointer-events:none 时 elementFromPoint 不会返回猫 */
    var gs=document.getElementById('gameScreen'); var keep=gs.style.display;
    gs.style.display='flex';
    var cat=document.getElementById('catBuddy');
    var r=cat.getBoundingClientRect();
    var hit=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2);
    out.catHit=(hit===cat)||(cat.contains(hit));
    var shook=false;
    cat.onclick_check=null;
    // 触发真实 click 事件路径（isTrusted 仍为 false，但事件传播与 pointer-events 已验证）
    var before=document.querySelectorAll('.v430-cat-shake').length;
    cat.click();
    shook=cat.className.indexOf('v430-cat-shake')>=0;
    out.catShake=shook;
    gs.style.display=keep;

    /* 2) 秘境选关网格初始显示 1-35 关 */
    try{
      var grid=document.querySelector('#secretGrid .secret-cell:last-child');
      var cells=document.querySelectorAll('.secret-cell').length;
      out.secretCells=cells;
      out.lastCell=grid?grid.textContent.slice(0,8):'';
    }catch(e){ out.secretErr=String(e); }

    /* 3) 老玩家 35-39 补发：构造通关存档 → 补 5 把 */
    try{
      var saves={};
      for(var k=35;k<=39;k++) saves[k]={best:100+k,stars:2};
      localStorage.setItem('mathbrain_secret_saves_v1',JSON.stringify(saves));
      var v7=loadV7(); var k0=v7.keys;
      var got=migrateSecretKeys35();
      var v72=loadV7();
      out.keys35={got:got,added:v72.keys-k0,claimedHas36:v72.keyClaimed.indexOf(36)>=0};
    }catch(e){ out.keys35err=String(e); }

    /* 4) 段位钥匙补发：cups=3500（院士 idx19）→ 应补 idx16..19 = 4 把 */
    try{
      var d=Ranked.__dev.data();
      var dk=Ranked.loadData();
      dk.cups=3500; dk.rkKeyDone=false;
      var v73=loadV7(); var k1=v73.keys;
      var n=Ranked.__dev.backfillRankKeys();
      var v74=loadV7();
      out.rankKeys={n:n,added:v74.keys-k1,doneFlag:Ranked.loadData().rkKeyDone};
      var n2=Ranked.__dev.backfillRankKeys();
      out.rankKeysIdempotent=n2===0;
      // 还原
      var dr=Ranked.loadData(); dr.cups=0; Ranked.__dev.save();
    }catch(e){ out.rankKeyserr=String(e); }

    /* 5) keyClaimed 过滤放宽：36 不会被清掉 */
    try{
      var v75=loadV7();
      out.claim36Survives=v75.keyClaimed.indexOf(36)>=0;
    }catch(e){}
  }catch(e){ out.error=String(e); }
  return JSON.stringify(out);
})()
