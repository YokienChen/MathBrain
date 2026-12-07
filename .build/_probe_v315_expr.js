(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const R=el=>{const b=el.getBoundingClientRect();return {top:+b.top.toFixed(1),h:+b.height.toFixed(1)};};
  try{
    ultStart(false);
    const s=ultState;
    s.hp=ultMaxLife(s);
    const q=s.q;
    // 造一道真实的 🔥 未揭晓题：先渲染出火焰，再取基线（模拟玩家正在看题）
    q.special=true; q.revealed=false;
    ultRender();
    await wait(80);
    const box=document.getElementById('ultKeyboard');
    const inputEl=document.getElementById('ultInput');
    const lower=inputEl.parentElement;
    const base={kb:R(box),input:R(inputEl),lower:R(lower),q:R(document.getElementById('ultProblem'))};
    s.input=String(BigInt(q.ans)+1n);
    ultSubmit();
    await wait(160);
    const hinted={kb:R(box),input:R(inputEl),lower:R(lower),q:R(document.getElementById('ultProblem')),text:inputEl.textContent.trim(),cls:inputEl.className};
    await wait(2300);
    const after={kb:R(box),input:R(inputEl),lower:R(lower),q:R(document.getElementById('ultProblem')),text:inputEl.textContent.trim()};
    return {
      base,hinted,after,
      kbShiftOnHint:+(hinted.kb.top-base.kb.top).toFixed(1),
      kbShiftBack:+(hinted.kb.top-after.kb.top).toFixed(1),
      inputH:[base.input.h,hinted.input.h,after.input.h],
      hintOverflow:inputEl.scrollWidth>inputEl.clientWidth+1||inputEl.scrollHeight>inputEl.clientHeight+1,
      hintLines:Math.round(inputEl.scrollHeight/Math.max(1,parseFloat(getComputedStyle(inputEl).lineHeight))),
      lowerH:[base.lower.h,hinted.lower.h,after.lower.h]
    };
  }catch(e){ return {error:String(e&&e.message||e)}; }
})()
