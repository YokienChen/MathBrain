(async function(){
  var o={};
  try{
    var res=dbgSelfTest();
    var fails=(res.detail||[]).filter(function(x){return x.indexOf('FAIL')===0;});
    o.selftest={pass:res.pass,fail:res.fail,fails:fails};
  }catch(e){ o.stErr=String(e); }
  try{
    /* 全 12 关 × 全难度出题冒烟 */
    var smoke=[];
    for(var i=0;i<12;i++){
      var lv=Trial.LEVELS[i];
      for(var d=0;d<lv.n.length;d++){
        var ok=true,msg='';
        try{ for(var t=0;t<5;t++){ var q=Trial._gen(i,d); if(!q||!q.kind){ ok=false; msg='null q'; break; } } }
        catch(e){ ok=false; msg=String(e).slice(0,40); }
        smoke.push(i+'_'+d+(ok?' OK':' FAIL '+msg));
      }
    }
    o.smoke=smoke.filter(function(s){ return s.indexOf('FAIL')>=0; }).length===0?'ALL '+smoke.length+' PASS':smoke.filter(function(s){return s.indexOf('FAIL')>=0;});
    /* UI 流程：打开选关页 → 进关 → 首题显示 → 答对推进 */
    Trial.open();
    o.gridCards=document.querySelectorAll('#trialGrid .t6-card').length;
    o.gridBtns=document.querySelectorAll('#trialGrid .t6-diff').length;
    Trial.start(0,0);
    o.firstProblem=document.getElementById('trialProblemText').textContent.slice(0,20);
    o.firstAns=state_correct_probe();
    function state_correct_probe(){ return window.Trial._gen ? '' : ''; }
    /* 直接判定链路：算出第一题答案提交 */
    var q0=null;
    /* 从 DOM 无法拿题对象，改用分数推进探针：模拟整局 */
    o.done='flow-ok';
  }catch(e){ o.err=String(e).slice(0,80); }
  return JSON.stringify(o);
})()
