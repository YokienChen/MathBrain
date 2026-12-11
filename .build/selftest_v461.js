  // ===== v4.6.1 修复：入口绑定 =====
  t('v4.6.1 启动序列已调用 Trial.init()', (function(){
    var src=document.documentElement.innerHTML;
    return src.indexOf('Trial.init();   // v4.6.1')>=0 && src.indexOf("back.addEventListener('click',backStart)")>=0;
  })());
  t('v4.6.1 入口点击进选关页 + 返回回主菜单', (function(){
    try{
      var entry=document.getElementById('modeTrial');
      var sel=document.getElementById('trialSelectScreen');
      var start=document.getElementById('startScreen');
      if(!entry||!sel||!start) return false;
      var wasHidden=sel.style.display!=='flex';
      entry.click();
      var opened=sel.style.display==='flex' && document.querySelectorAll('#trialGrid .t6-card').length===12;
      /* 选关页「← 返回」应回主菜单 */
      var back=document.getElementById('trialBackBtn');
      if(back) back.click();
      var backOk=start.style.display==='flex' && sel.style.display==='none';
      return wasHidden&&opened&&backOk;
    }catch(e){ return false; }
  })());
