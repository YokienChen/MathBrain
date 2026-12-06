window.addEventListener("DOMContentLoaded",function(){setTimeout(async function(){
var out=[],errs=[];
function evRow(row,sol){ var s=0; for(var i=0;i<row.length;i++) s+=row[i]*sol[i]; return s; }
function detBI(M){
  var n=M.length; if(n===0) return 1n;
  var a=M.map(function(r){return r.map(function(v){return BigInt(v);});}), sign=1, prev=1n;
  for(var k=0;k<n-1;k++){
    var piv=-1; for(var i=k;i<n;i++) if(a[i][k]!==0n){piv=i;break;}
    if(piv<0) return 0n;
    if(piv!==k){var t=a[piv];a[piv]=a[k];a[k]=t;sign=-sign;}
    var pk=a[k][k];
    for(var i=k+1;i<n;i++) for(var j=k+1;j<n;j++) a[i][j]=(a[i][j]*pk-a[i][k]*a[k][j])/prev;
    prev=pk;
  }
  return BigInt(sign)*a[n-1][n-1];
}
function rankNum(rows){
  if(!rows.length) return 0;
  var m=rows.length,n=rows[0].length,a=rows.map(function(r){return r.slice();}),rank=0,max=1;
  a.forEach(function(r){r.forEach(function(v){if(Math.abs(v)>max)max=Math.abs(v);});});
  var tol=1e-9*max;
  for(var col=0;col<n&&rank<m;col++){
    var piv=-1,best=tol;
    for(var i=rank;i<m;i++) if(Math.abs(a[i][col])>best){best=Math.abs(a[i][col]);piv=i;}
    if(piv<0) continue;
    var t=a[piv];a[piv]=a[rank];a[rank]=t;
    for(var i=rank+1;i<m;i++){
      if(Math.abs(a[i][col])<tol) continue;
      var f=a[i][col]/a[rank][col];
      for(var j=col;j<n;j++) a[i][j]-=f*a[rank][j];
    }
    rank++;
  }
  return rank;
}
function subsets(n,k){
  var res=[];
  function go(start,arr){
    if(arr.length===k){res.push(arr.slice());return;}
    for(var i=start;i<n;i++){arr.push(i);go(i+1,arr);arr.pop();}
  }
  go(0,[]); return res;
}
function sampleSys(stage,N){
  currentMode='sys';currentDifficulty='hard';fromStartRun=true;gameActive=true;answerLocked=false;
  var st={n:0,sol:0,rhs:0,det:0,xdep:0,zone:0,half:0,box:0,fmt:0,inv:0};
  for(var it=0;it<N;it++){
    currentStage=stage;
    try{ generateProblem(); }catch(e){ st.n++; errs.push(stage+':'+e.message); continue; }
    var expN=Math.min(26,Math.floor((stage-1)/50)+1);
    if(sysN!==expN||sysMat.length!==expN||sysSol.length!==expN||sysInputs.length!==expN) st.n++;
    var zone=Math.floor(((stage-1)%50)/10);
    var mx=[8,12,20,30,40][zone], sm=[0,0,15,20,25][zone];
    var small=0;
    for(var i=0;i<sysSol.length;i++){
      if(Math.abs(sysSol[i])>mx) st.sol++;
      if(sm>0&&Math.abs(sysSol[i])<=sm) small++;
      if(evRow(sysMat[i],sysSol)!==sysRhs[i]) st.rhs++;
    }
    if(sm>0&&small<Math.ceil(expN/2)) st.half++;
    if(expN<=7&&detBI(sysMat)===0n) st.det++;
    var k=expN<=3?expN-1:expN-2;
    if(expN>=2&&expN<=6){
      subsets(expN,k).forEach(function(ss){
        var base=ss.map(function(i){return sysMat[i];});
        var e1=[]; for(var j=0;j<expN;j++) e1.push(j===0?1:0);
        if(rankNum(base.concat([e1]))===rankNum(base)) st.xdep++;
      });
    }
    if(!sysInvRowNonzero(sysMat)) st.inv++;
    if(sysLines.length!==expN) st.fmt++;
    if(sysLines.some(function(l){return l.indexOf(' = ')<0;})) st.fmt++;
  }
  return st;
}
try{
  startScreen.style.display='none';gameScreen.style.display='flex';
  [5,25,45,55,75,95,105,125,145,155,175,195,205,255,355,505,1005].forEach(function(s){
    var N=s>=1000?20:(s>=500?40:80);
    out.push('S'+s+'='+JSON.stringify(sampleSys(s,N)));
  });
  // 简单/普通内容关映射
  currentMode='sys';currentDifficulty='easy';fromStartRun=true;
  [[1000,2],[6000,12],[150,1]].forEach(function(p){
    currentStage=p[0];generateProblem();out.push('EASY'+p[0]+'='+sysN+'/'+p[1]);
  });
  currentDifficulty='normal';
  [[300,2],[1500,10]].forEach(function(p){
    currentStage=p[0];generateProblem();out.push('NORM'+p[0]+'='+sysN+'/'+p[1]);
  });
  // UI：键盘无 N/A、有负号；答题框带变量名
  currentDifficulty='hard';currentStage=105;generateProblem();initKeyboard();
  out.push('KEYS='+(keyboard.textContent.indexOf('N/A')<0)+','+(keyboard.textContent.indexOf('\u2212')>=0));
  out.push('LBL='+document.querySelectorAll('#sysBoxes .sys-label').length+'/'+sysN+'|'+document.querySelector('#sysBoxes .sys-label').textContent);
  out.push('VIS='+(document.getElementById('sysBoxes').style.display)+','+(document.getElementById('eqBoxes').style.display));
  // 判题：答对进题、回血
  currentStage=105;generateProblem();var st0=currentStage;life=100;var life0=life;answerLocked=false;
  sysInputs=sysSol.map(String);sysSel=0;sysRenderBoxes();checkAnswer();
  out.push('OK='+(currentStage===st0+1)+'|lifeUp:'+(life>life0));
  // 答错：不进题、-3、清框
  currentStage=105;generateProblem();st0=currentStage;life0=life;answerLocked=false;
  sysInputs=sysSol.map(String);sysInputs[0]=String(sysSol[0]+1);sysRenderBoxes();checkAnswer();
  out.push('BAD='+(currentStage===st0)+'|life-3:'+(life===life0-3)+'|cleared:'+sysInputs.every(function(v){return v==='';}));
  // 键盘输入：负号切换、删除、框选
  currentStage=105;generateProblem();answerLocked=false;sysSel=0;sysInputs=['','',''];sysRenderBoxes();
  handleSysKey('5');handleSysKey('\u2212');var neg=sysInputs[0]==='-5';
  handleSysKey('删除');var del=sysInputs[0]==='-';
  sysSel=1;handleSysKey('3');var sel=sysInputs[1]==='3'&&sysInputs[0]==='-';
  out.push('INPUT='+neg+','+del+','+sel);
  // 调试台自动答题
  currentStage=105;generateProblem();
  var r=await dbgAutoPlay(40,{answer:'correct',delay:0});
  out.push('AUTO='+r.done+'/'+r.errors+'|stage:'+(currentStage-105>=38));
  // 结算不显示百分比
  currentDifficulty='hard';currentMode='sys';startStage=1;currentStage=2;gameActive=true;
  endGame();
  out.push('PCT='+document.getElementById('percentileRow').style.display);
}catch(e){ out.push('ERR='+e.message+'|'+(e.stack||'').slice(0,300)); }
var d=document.createElement("div");d.id="p240";d.textContent=out.join(" | ");document.body.appendChild(d);
},0);});
