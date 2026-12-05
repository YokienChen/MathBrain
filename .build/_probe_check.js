window.addEventListener("DOMContentLoaded",function(){setTimeout(async function(){
var out=[],errs=[];
function evAt(coeffs,r){ var acc=0n; for(var i=coeffs.length-1;i>=0;i--){ acc=acc*BigInt(r)+coeffs[i]; } return acc; }
function sampleEq(stage,N){
  currentMode='eq';currentDifficulty='hard';fromStartRun=true;gameActive=true;answerLocked=false;
  var st={deg:0,bad:0,rootsBad:0,kmin:0,halfBad:0,zeroBad:0,leadBad:0,coeffBad:0,axbBad:0,n2two:0,n2one:0,n2none:0,leadPos:0,leadN:0,fmtBad:0,boxBad:0};
  for(var i=0;i<N;i++){
    currentStage=stage;
    try{ generateProblem(); }catch(e){ st.bad++; errs.push(stage+':'+e.message); continue; }
    var deg=Math.floor((stage-1)/50)+1;
    if(eqInputs.length!==deg) st.deg++;
    // 根与方程一致
    for(var j=0;j<eqRoots.length;j++){ if(evAt(eqCoeffs,eqRoots[j])!==0n) st.rootsBad++; }
    // 判重根
    if(new Set(eqRoots).size!==eqRoots.length) st.rootsBad++;
    // 格式
    if(currentProblem.indexOf(' = 0')<0 && currentProblem.indexOf(' = ')<0) st.fmtBad++;
    if(eqAxb){
      var m=currentProblem.match(/^(\\d*)x = (\\d+)$/);
      if(!m) st.axbBad++;
      else{ var a=m[1]===''?1:+m[1], b=+m[2];
        if(a<1||a>25||b<0||b>25||b/a!==eqRoots[0]||eqRoots[0]<0||eqRoots[0]>10) st.axbBad++; }
    }
    var n2=deg===2;
    if(n2){
      if(eqRoots.length===2) st.n2two++; else if(eqRoots.length===1) st.n2one++; else st.n2none++;
    }
    if(deg>=3){
      var zone=Math.min(4,Math.floor((stage-((deg-1)*50+1))/10));
      var need= zone===0?deg : zone===1?deg-1 : Math.max(1,deg-2);
      if(eqRoots.length<need) st.kmin++;
      var lead=eqCoeffs[eqCoeffs.length-1];
      if(zone===0||zone===1){ if(lead!==1n) st.leadBad++; }
      if(zone===2){ if(lead<1n||lead>5n) st.leadBad++; }
      if(zone===3){ if(lead===0n||lead>8n||lead<-8n) st.leadBad++; }
      if(zone===4){ if(lead===0n||lead>10n||lead<-10n) st.leadBad++; }
      var range=[5,10,20,30,40][zone];
      var small=[0,0,5,10,12][zone];
      var zeroOk=zone!==4;
      var half=0;
      for(var j=0;j<eqRoots.length;j++){
        var r=eqRoots[j];
        if(r>range||r<-range) st.rootsBad++;
        if(!zeroOk&&r===0) st.zeroBad++;
        if(small>0&&Math.abs(r)<=small) half++;
      }
      if(small>0&&half<Math.ceil(eqRoots.length/2)) st.halfBad++;
      var B=[0,0,8*Math.pow(3,deg-1),10*Math.pow(4,deg-1),15*Math.pow(4,deg-1)][zone];
      if(B>0){
        for(var p=0;p<eqCoeffs.length-1;p++){
          var v=eqCoeffs[p];
          if(v>BigInt(Math.floor(B))||v<BigInt(-Math.floor(B))) st.coeffBad++;
        }
      }
    }
    if(deg===2){
      var cfgP={leadMin:1,leadMax:1,other:10,root:5};
      if(stage<=60){ if(eqCoeffs[2]!==1n) st.leadBad++;
        if(eqRoots.length===2){ if(Math.abs(eqRoots[0])>5||Math.abs(eqRoots[1])>5) st.rootsBad++; }
      } else if(stage<=70){ if(eqCoeffs[2]!==1n) st.leadBad++;
        for(var j=0;j<eqRoots.length;j++) if(Math.abs(eqRoots[j])>10) st.rootsBad++;
        for(var p=0;p<2;p++){ var v=eqCoeffs[p]; if(v>30n||v<-30n) st.coeffBad++; }
      } else if(stage<=80){ if(eqCoeffs[2]<1n||eqCoeffs[2]>6n) st.leadBad++;
        for(var j=0;j<eqRoots.length;j++) if(Math.abs(eqRoots[j])>20) st.rootsBad++;
        for(var p=0;p<2;p++){ var v=eqCoeffs[p]; if(v>50n||v<-50n) st.coeffBad++; }
      } else if(stage<=90){ if(eqCoeffs[2]<1n||eqCoeffs[2]>10n) st.leadBad++;
        for(var j=0;j<eqRoots.length;j++) if(Math.abs(eqRoots[j])>30) st.rootsBad++;
        for(var p=0;p<2;p++){ var v=eqCoeffs[p]; if(v>100n||v<-100n) st.coeffBad++; }
      } else { var L=eqCoeffs[2];
        if(L===0n||L>25n||L<-25n) st.leadBad++;
        if(L>0n) st.leadPos++; else st.leadN++;
        for(var j=0;j<eqRoots.length;j++) if(Math.abs(eqRoots[j])>40) st.rootsBad++;
        for(var p=0;p<2;p++){ var v=eqCoeffs[p]; if(v>200n||v<-200n) st.coeffBad++; }
      }
    }
  }
  return st;
}
try{
  var stages=[5,15,30,45,55,65,75,85,95,105,115,125,135,145,155,165,185,305,355,455,1450];
  stages.forEach(function(s){
    var N=s>=1000?30:120;
    var st=sampleEq(s,N);
    out.push("S"+s+"="+JSON.stringify(st));
  });
  // 显示格式抽查
  currentMode='eq';currentDifficulty='hard';fromStartRun=true;gameActive=true;answerLocked=false;currentStage=105;
  var f205=0,fGood=0;
  for(var i=0;i<100;i++){ currentStage=105; generateProblem();
    if(/^x\u00b3(| \u2212| \+|\u00b2|x)/.test(currentProblem)||currentProblem.indexOf('x\u00b3')===0) f205++;
    if(currentProblem.indexOf('x\u00b3')===0) fGood++;
  }
  out.push("F105=x3start:"+fGood+"/100");
  // 判题流程：答对进题
  currentStage=105;generateProblem();
  var st0=currentStage, life0=life;
  var roots=eqRoots.slice();
  // 洗乱顺序填入 + N/A 补位
  for(var i=roots.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=roots[i];roots[i]=roots[j];roots[j]=t; }
  eqInputs=eqInputs.map(function(){return '';});
  for(var i=0;i<eqInputs.length;i++) eqInputs[i]= i<roots.length?String(roots[i]):'N/A';
  checkAnswer();
  out.push("OK="+(currentStage===st0+1)+"|lifeUp:"+(life>life0));
  // 答错：清框不进题，扣血同心算(-3)
  currentStage=105;generateProblem();
  st0=currentStage; life0=life;
  eqInputs=eqInputs.map(function(v,i){ return i===0?String(eqRoots[0]+999):'';});
  for(var i=1;i<eqInputs.length;i++) eqInputs[i]= i<eqRoots.length?String(eqRoots[i]):'N/A';
  checkAnswer();
  out.push("BAD="+(currentStage===st0)+"|life-3:"+(life===life0-3)+"|cleared:"+eqInputs.every(function(v){return v==='';}));
  // N/A 仅空框可输入
  currentStage=105;generateProblem();
  eqSel=0; eqInputs=eqInputs.map(function(){return '';});
  eqInputs[0]='5'; eqRenderBoxes();
  handleEqKey('N/A');
  var naBlocked=eqInputs[0]==='5';
  eqInputs[0]=''; eqRenderBoxes();
  handleEqKey('N/A');
  var naOk=eqInputs[0]==='N/A' && eqSel===1;
  // 负号与删除
  eqSel=1; handleEqKey('5'); handleEqKey('\u2212');
  var negToggle=eqInputs[1]==='-5';
  handleEqKey('\u2212');
  var negBack=eqInputs[1]==='5';
  eqInputs[1]='N/A'; eqRenderBoxes(); handleEqKey('\u5220\u9664');
  var delNa=eqInputs[1]==='';
  out.push("NA="+naBlocked+","+naOk+"|NEG="+negToggle+","+negBack+"|DEL="+delNa);
  // 调试台自动答题 30 题
  currentStage=105;generateProblem();
  var r=await dbgAutoPlay(30,{answer:'correct',delay:0});
  out.push("AUTO="+r.done+"/"+r.errors+"|stage:"+(currentStage-105>=28));
}catch(e){ out.push("ERR="+e.message); }
var d=document.createElement("div");d.id="p230";d.textContent=out.join(" | ");document.body.appendChild(d);
},0);});