(async function(){
  var out={};
  var openBtn=document.querySelector('.settings-btn');
  if(openBtn) openBtn.click();
  await new Promise(function(r){setTimeout(r,300);});
  var span=document.getElementById('setFontScaleVal');
  out.spanFound=!!span;
  if(!span) return JSON.stringify(out);
  span.click();
  await new Promise(function(r){setTimeout(r,150);});
  var inp=span.querySelector('input');
  out.inputCreated=!!inp;
  if(!inp) return JSON.stringify(out);
  // 1) 超范围 → 取边界
  inp.value='9.9';
  inp.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
  await new Promise(function(r){setTimeout(r,150);});
  out.highClamp={font:settings.font,text:span.textContent,range:document.getElementById('setFontScale').value};
  // 2) 低于下限 → 取边界
  span.click(); await new Promise(function(r){setTimeout(r,120);});
  inp=span.querySelector('input'); inp.value='0.01';
  inp.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
  await new Promise(function(r){setTimeout(r,150);});
  out.lowClamp={font:settings.font,text:span.textContent};
  // 3) 乱输 → 默认值 100
  span.click(); await new Promise(function(r){setTimeout(r,120);});
  inp=span.querySelector('input'); inp.value='abc?!';
  inp.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
  await new Promise(function(r){setTimeout(r,150);});
  out.junk={font:settings.font,text:span.textContent};
  // 4) 正常输入 1.25 → 125
  span.click(); await new Promise(function(r){setTimeout(r,120);});
  inp=span.querySelector('input'); inp.value='1.25';
  inp.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
  await new Promise(function(r){setTimeout(r,150);});
  out.normal={font:settings.font,text:span.textContent,range:document.getElementById('setFontScale').value};
  // 5) Esc 取消不生效
  span.click(); await new Promise(function(r){setTimeout(r,120);});
  inp=span.querySelector('input'); inp.value='1.70';
  inp.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
  await new Promise(function(r){setTimeout(r,150);});
  out.escCancel={font:settings.font,text:span.textContent};
  // 6) 模型滑杆同样可编辑
  var m=document.getElementById('setModelScaleVal');
  m.click(); await new Promise(function(r){setTimeout(r,120);});
  var mi=m.querySelector('input'); mi.value='0.45';
  mi.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
  await new Promise(function(r){setTimeout(r,150);});
  out.model={model:settings.model,text:m.textContent};
  return JSON.stringify(out);
})()
