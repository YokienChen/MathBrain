(async function(){
  var o={};
  try{
    o.hasModule=typeof Trial!=='undefined' && !!Trial.init;
    /* 1) 入口真实点击 → 选关页 */
    var entry=document.getElementById('modeTrial');
    entry.click();
    o.select=document.getElementById('trialSelectScreen').style.display;
    o.cards=document.querySelectorAll('#trialGrid .t6-card').length;
    /* 2) 返回回主菜单 */
    document.getElementById('trialBackBtn').click();
    o.back=document.getElementById('startScreen').style.display;
    /* 3) 再进 → 选难度 → 游戏页 */
    entry.click();
    Trial.start(0,0);
    o.game=document.getElementById('trialGameScreen').style.display;
    o.q=document.getElementById('trialProblemText').textContent.slice(0,20);
    o.qFont=getComputedStyle(document.getElementById('trialProblemText')).fontFamily.slice(0,30);
    /* 4) 退出键命中测试（旧版被舞台浮层盖住） */
    var btn=document.getElementById('trialHomeBtn');
    var r=btn.getBoundingClientRect();
    var hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    o.exitHit=(hit===btn||btn.contains(hit))?'OK':'BLOCKED by '+(hit?(hit.id||hit.className):'null');
    btn.click();
    o.exit=document.getElementById('trialSelectScreen').style.display;
    /* 5) 间距：试炼卡与宠物卡的 margin */
    var tc=document.getElementById('modeTrial');
    o.trialMargin=getComputedStyle(tc).marginBottom;
  }catch(e){ o.err=String(e).slice(0,120); }
  return JSON.stringify(o);
})()
