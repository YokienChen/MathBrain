/* ================= 键盘 ================= */
function initKeyboard(){
  keyboard.innerHTML='';
  if(currentMode==='compare'){
    keyboard.className='keyboard keyboard-compare';
    const keys=[
      {text:'<',cls:'key-cmp'},{text:'=',cls:'key-cmp eq'},{text:'>',cls:'key-cmp'}
    ];
    keys.forEach(k=>{
      const b=document.createElement('button');
      b.className='key '+k.cls;
      b.textContent=k.text;
      b.addEventListener('click',()=>{
        if(!gameActive||answerLocked) return;
        currentInput=k.text;
        updateInputDisplay();
        checkAnswer();              // 点下即提交
      });
      keyboard.appendChild(b);
    });
  }else if(currentMode==='eq'){
    // v2.3.0 解方程：数字键盘 + 负号 / N/A
    keyboard.className='keyboard keyboard-eq';
    const keys=[
      {text:'1'},{text:'2'},{text:'3'},{text:'−',cls:'key-neg'},
      {text:'4'},{text:'5'},{text:'6'},{text:'N/A',cls:'key-na'},
      {text:'7'},{text:'8'},{text:'9'},{text:'删除',cls:'key-del'},
      {text:'0'},{text:'提交',cls:'key-submit'}
    ];
    keys.forEach(k=>{
      const b=document.createElement('button');
      b.className='key '+(k.cls||'');
      b.textContent=k.text;
      b.addEventListener('click',()=>handleEqKey(k.text));
      keyboard.appendChild(b);
    });
  }else if(currentMode==='sys'){
    // v2.4.0 方程组：数字键盘 + 负号（无 N/A）
    keyboard.className='keyboard keyboard-sys';
    const keys=[
      {text:'1'},{text:'2'},{text:'3'},{text:'−',cls:'key-neg'},
      {text:'4'},{text:'5'},{text:'6'},{text:'删除',cls:'key-del'},
      {text:'7'},{text:'8'},{text:'9'},{text:'提交',cls:'key-submit'},
      {text:'0'}
    ];
    keys.forEach(k=>{
      const b=document.createElement('button');
      b.className='key '+(k.cls||'');
      b.textContent=k.text;
      b.addEventListener('click',()=>handleSysKey(k.text));
      keyboard.appendChild(b);
    });
  }else{
    keyboard.className='keyboard';
    const keys=[
      {text:'1',cls:''},{text:'2',cls:''},{text:'3',cls:''},
      {text:'4',cls:''},{text:'5',cls:''},{text:'6',cls:''},
      {text:'7',cls:''},{text:'8',cls:''},{text:'9',cls:''},
      {text:'删除',cls:'key-del'},{text:'0',cls:''},{text:'提交',cls:'key-submit'}
    ];
    keys.forEach(k=>{
      const b=document.createElement('button');
      b.className='key '+k.cls;
      b.textContent=k.text;
      b.addEventListener('click',()=>handleCalcKey(k.text));
      keyboard.appendChild(b);
    });
  }
}
function handleCalcKey(key){
  if(!gameActive||answerLocked) return;
  if(key==='删除') currentInput=currentInput.slice(0,-1);
  else if(key==='提交'){ checkAnswer(); return; }
  else currentInput+=key;   // 已取消 14 位上限
  updateInputDisplay();
}
function updateInputDisplay(){ inputDisplay.textContent=currentInput||' '; }
/* v2.3.0 解方程：多答题框输入 */
function eqRenderBoxes(){
  const wrap=document.getElementById('eqBoxes');
  if(!wrap) return;
  wrap.innerHTML='';
  eqInputs.forEach((v,i)=>{
    const d=document.createElement('div');
    d.className='eq-box'+(i===eqSel?' sel':'')+(v==='N/A'?' na':'');
    d.textContent=v;
    d.addEventListener('click',()=>{ if(!gameActive||answerLocked) return; eqSel=i; eqRenderBoxes(); });
    wrap.appendChild(d);
  });
}
function eqNextEmpty(i){
  for(let d=1;d<=eqInputs.length;d++){
    const j=(i+d)%eqInputs.length;
    if(eqInputs[j]==='') return j;
  }
  return i;
}
function handleEqKey(key){
  if(!gameActive||answerLocked) return;
  const i=eqSel;
  if(key==='删除'){
    eqInputs[i]= eqInputs[i]==='N/A' ? '' : eqInputs[i].slice(0,-1);
  }else if(key==='提交'){
    checkAnswer(); return;
  }else if(key==='N/A'){
    if(eqInputs[i]!=='') return;                 // 仅空框可输入 N/A
    eqInputs[i]='N/A';
    eqSel=eqNextEmpty(i);                        // 填完自动跳到下一个空框
  }else if(key==='−'){                           // 负号：切换当前框正负
    if(eqInputs[i]==='N/A') return;
    eqInputs[i]= eqInputs[i].charAt(0)==='-' ? eqInputs[i].slice(1) : '-'+eqInputs[i];
  }else{                                         // 数字
    if(eqInputs[i]==='N/A') return;
    if(eqInputs[i].replace('-','').length>=7) return;
    eqInputs[i]+=key;
  }
  eqRenderBoxes();
}
/* v2.4.0 方程组：n 个「未知数 = 」答题框 */
function sysRenderBoxes(){
  const wrap=document.getElementById('sysBoxes');
  if(!wrap) return;
  wrap.innerHTML='';
  sysInputs.forEach((v,i)=>{
    const d=document.createElement('div');
    d.className='sys-box'+(i===sysSel?' sel':'');
    const lab=document.createElement('span');
    lab.className='sys-label';
    lab.textContent=sysVars[i]+' = ';
    const val=document.createElement('span');
    val.className='sys-val';
    val.textContent=v||' ';
    d.appendChild(lab);d.appendChild(val);
    d.addEventListener('click',()=>{ if(!gameActive||answerLocked) return; sysSel=i; sysRenderBoxes(); });
    wrap.appendChild(d);
  });
}
function handleSysKey(key){
  if(!gameActive||answerLocked) return;
  const i=sysSel;
  if(key==='删除') sysInputs[i]=sysInputs[i].slice(0,-1);
  else if(key==='提交'){ checkAnswer(); return; }
  else if(key==='−'){
    sysInputs[i]=sysInputs[i].charAt(0)==='-' ? sysInputs[i].slice(1) : '-'+sysInputs[i];
  }else{
    if(sysInputs[i].replace('-','').length>=6) return;
    sysInputs[i]+=key;
  }
  sysRenderBoxes();
}

