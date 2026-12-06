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
function expected(stage){
  var n=Math.min(26,Math.floor((stage-1)/50)+1);
  var zone=Math.floor(((stage-1)%50)/10);
  if(n===1&&zone===4) return {n:2,max:10,small:0,special:true,zone:zone};
  if(n===2&&zone<=1) return {n:2,max:[4,8][zone],small:0,zone:zone};
  if(n===3&&zone<=1) return {n:3,max:[5,10][zone],small:0,zone:zone};
  return {n:n,max:[8,12,20,30,40][zone],small:[0,0,15,20,25][zone],zone:zone};
}
function sample(stage,N){
  currentMode='sys';currentDifficulty='hard';fromStartRun=true;gameActive=true;answerLocked=false;
  var exp=expected(stage);
  var bad={n:0,sol:0,half:0,rhs:0,det:0,zone0:0,xpos:0,xone:0,xdep:0,special:0,fmt:0,box:0,inv:0};
  for(var it=0;it<N;it++){
    currentStage=stage;
    try{ generateProblem(); }catch(e){ bad.n++; errs.push(stage+':'+e.message); continue; }
    if(sysN!==exp.n||sysMat.length!==exp.n||sysSol.length!==exp.n||sysInputs.length!==exp.n) bad.n++;
    var small=0;
    for(var i=0;i<sysSol.length;i++){
      if(Math.abs(sysSol[i])>exp.max) bad.sol++;
      if(exp.small>0&&Math.abs(sysSol[i])<=exp.small) small++;
      if(evRow(sysMat[i],sysSol)!==sysRhs[i]) bad.rhs++;
    }
    if(exp.small>0&&small<Math.ceil(exp.n/2)) bad.half++;
    if(exp.n<=8&&detBI(sysMat)===0n) bad.det++;
    if(exp.zone===0){
      var any=false;
      for(var j=0;j<exp.n;j++){
        var all=true; for(var i=0;i<exp.n;i++) if(sysMat[i][j]!==1) all=false;
        if(all) any=true;
      }
      if(!any) bad.zone0++;
    }
    if(exp.zone<=2){
      for(var i=0;i<exp.n;i++) if(sysMat[i][0]<=0) bad.xpos++;
    }
    if(exp.zone<=1){
      var has=false; for(var i=0;i<exp.n;i++) if(sysMat[i][0]===1) has=true;
      if(!has) bad.xone++;
    }
    if(exp.special){
      if(sysMat[0][1]!==0||sysMat[1][1]===0||sysMat[0][0]<=0) bad.special++;
    }else if(sysN<=6&&!sysInvRowNonzero(sysMat)) bad.inv++;
    if(sysLines.length!==exp.n||sysLines.some(function(l){return l.indexOf(' = ')<0;})) bad.fmt++;
    if(document.querySelectorAll('#sysBoxes .sys-label').length!==exp.n) bad.box++;
  }
  return bad;
}
try{
  startScreen.style.display='none';gameScreen.style.display='flex';
  [[5,1,'zone0'],[25,1,'zone1'],[45,1,'special'],[46,1,'special'],[50,1,'special'],
   [55,2,'2元1区'],[65,2,'2元2区'],[75,3,'2元3区'],[95,2,'2元5区'],
   [105,3,'3元1区'],[115,3,'3元2区'],[125,3,'3元3区'],[145,3,'3元5区'],
   [155,4,'4元1区'],[165,4,'4元2区'],[175,4,'4元3区'],[195,4,'4元5区'],
   [205,5,'5元1区'],[255,6,'6元1区'],[1005,21,'21元1区']].forEach(function(p){
    var N=p[1]>=20?20:(p[1]>=6?60:120);
    out.push(p[2]+'S'+p[0]+'='+JSON.stringify(sample(p[0],N)));
  });
  // 字体与行高对齐
  currentStage=105;generateProblem();initKeyboard();
  var line=document.querySelector('#sysBoxes .sys-label');
  var val=document.querySelector('#sysBoxes .sys-val');
  var sl=document.querySelector('.sys-line');
  out.push('FONT='+(sl?getComputedStyle(sl).fontFamily:'none'));
  out.push('ALIGN='+(line?getComputedStyle(line).fontSize:'x')+'/'+getComputedStyle(line).lineHeight+'|'+(val?getComputedStyle(val).fontSize:'x')+'/'+getComputedStyle(val).lineHeight);
  out.push('LABEL='+Array.from(document.querySelectorAll('#sysBoxes .sys-label')).slice(0,4).map(function(n){return n.textContent.trim();}).join(','));
  // 过渡题题面与两个框
  currentStage=45;generateProblem();
  out.push('SPECIAL='+JSON.stringify(sysMat)+'|'+sysLines.join(' ; ')+'|boxes='+document.querySelectorAll('#sysBoxes .sys-box').length+'|sol='+sysSol.join(','));
  // 判题 & 清框
  currentStage=105;generateProblem();var st0=currentStage;life=100;var life0=life;answerLocked=false;
  sysInputs=sysSol.map(String);sysRenderBoxes();checkAnswer();
  out.push('OK='+(currentStage===st0+1)+','+(life>life0));
  currentStage=105;generateProblem();st0=currentStage;life0=life;answerLocked=false;
  sysInputs=sysSol.map(String);sysInputs[0]=String(sysSol[0]+1);sysRenderBoxes();checkAnswer();
  out.push('BAD='+(currentStage===st0)+','+(life===life0-3)+','+sysInputs.every(function(v){return v==='';}));
}catch(e){ out.push('ERR='+e.message+'|'+(e.stack||'').slice(0,300)); }
var d=document.createElement("div");d.id="p241";d.textContent=out.join(" | ")+' | ERRS='+errs.slice(0,5).join(';');document.body.appendChild(d);
},0);});
