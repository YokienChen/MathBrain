(async function(){
  var out={};
  try{
    V430.setLevel(2);
    V430.startRun();
    V430.onCorrect({gain:1200}); V430.onCorrect({gain:900});
    await new Promise(r=>setTimeout(r,200));
    V430.makeCard();
    await new Promise(r=>setTimeout(r,300));
    var img=document.getElementById('v430CardImg');
    var tip=document.getElementById('v430CardTip');
    var saveBtn=document.getElementById('v430CardSave');
    out.btnExists=!!saveBtn;
    out.btnText=saveBtn?saveBtn.textContent:'';
    out.imgIsDataUrl=img&&img.src.indexOf('data:image/png')===0;
    out.tipText=tip?tip.textContent:'';
    // 1) 无桥接（Chrome 环境）：点保存 → 优雅降级提示
    saveBtn.click();
    out.noBridgeTip=tip.textContent;
    // 2) 模拟桥接：点保存 → 调用桥接并提示正在保存
    var called=[];
    window.AndroidSave={saveImage:function(u){ called.push(u.slice(0,30)); }};
    saveBtn.click();
    out.bridgeCalled=called.length===1&&called[0].indexOf('data:image/png')===0;
    out.bridgeTip=tip.textContent;
    delete window.AndroidSave;
    V430.__dev.closeCard();
    out.modalClosed=!document.getElementById('v430CardModal').classList.contains('show');
    out.ok=true;
  }catch(e){ out.error=String(e); }
  return JSON.stringify(out);
})()
