(function(){
  var out={};
  try{
    V430.setLevel(2);
    var gs=document.getElementById('gameScreen');
    var keepDisp=gs.style.display; gs.style.display='flex';

    // 1. 一般模式：段位格隐藏 + 连击+1飘字
    var keepCls=gs.className; gs.className='game';
    document.body.classList.remove('v430-ranked');
    V430.startRun(); V430.updateStrip();
    var tierChip=document.getElementById('v430Tier').parentNode;
    out.generalTierDisplay=getComputedStyle(tierChip).display;
    var before=document.querySelectorAll('.v430-plus').length;
    V430.onCorrect({gain:100});
    out.plusCount=document.querySelectorAll('.v430-plus').length-before;
    var p=document.querySelector('.v430-plus');
    out.plusText=p?p.textContent:'none';
    out.plusLeft=p?p.style.left:'none';
    out.plusColor=p?getComputedStyle(p).color:'none';

    // 2. 排位：段位格显示
    gs.className='game ranked';
    V430.startRanked(); V430.updateRankedStrip({myScore:100});
    out.rankedTierDisplay=getComputedStyle(tierChip).display;
    gs.className=keepCls; gs.style.display=keepDisp;

    // 3. 秘境血量里程碑：跨档只取最高
    V430.resetSecretMs();
    var banners=[];
    var bEl=document.getElementById('v430BannerMain');
    V430.secretMilestone(750,1000); banners.push(bEl.textContent);
    V430.secretMilestone(500,1000); banners.push(bEl.textContent);
    V430.secretMilestone(250,1000); banners.push(bEl.textContent);
    V430.secretMilestone(0,1000);   banners.push(bEl.textContent);
    out.milestoneBanners=banners;

    // 4. 终极挑战里程碑
    V430.ultMilestone(50); out.ult50=bEl.textContent;
    V430.ultMilestone(51); out.ult51=bEl.textContent;
    V430.ultMilestone(100); out.ult100=bEl.textContent;

    // 5. 碎片
    var sb=document.querySelectorAll('.v430-shard').length;
    V430.shatter(180,400,26);
    out.shards=document.querySelectorAll('.v430-shard').length-sb;

    // 6. 技能价格
    out.skillCosts=[1,2,5,10,20,30].map(function(l){return skillUpCost(l).gold;});
    out.skillCrystals=[19,20,40].map(function(l){return skillUpCost(l).crystal;});

    // 7. 排位礼盒：countQuestion 是否被排位调用
    out.rankGiftHook=document.documentElement.innerHTML.indexOf('排位赛同样累计礼盒进度')>=0;
    out.ok=true;
  }catch(e){ out.error=String(e); out.stack=e&&e.stack; }
  return JSON.stringify(out);
})()
