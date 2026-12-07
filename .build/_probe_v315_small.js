(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const T=el=>+el.getBoundingClientRect().top.toFixed(1);
  try{
    ultStart(false);
    const s=ultState; s.hp=ultMaxLife(s);
    const q=s.q; q.special=true; q.revealed=false; ultRender(); await wait(60);
    const kb=document.getElementById('ultKeyboard');
    const inp=document.getElementById('ultInput');
    const before={kb:T(kb),inp:T(inp)};
    s.input=String(BigInt(q.ans)-1n);
    ultSubmit(); await wait(150);
    const on={kb:T(kb),inp:T(inp),text:inp.textContent.trim(),h:inp.getBoundingClientRect().height};
    // 连续再错几题，确认多轮后仍不位移
    for(let i=0;i<3;i++){
      s.input=String(BigInt(s.q.ans)-1n);
      ultSubmit(); await wait(120);
    }
    const multi={kb:T(kb),inp:T(inp)};
    await wait(2200);
    const back={kb:T(kb),inp:T(inp),text:inp.textContent.trim()};
    return {before,on,multi,back,
      shiftSmall:+(on.kb-before.kb).toFixed(1),
      shiftMulti:+(multi.kb-before.kb).toFixed(1),
      shiftBack:+(on.kb-back.kb).toFixed(1)};
  }catch(e){ return {error:String(e&&e.message||e)}; }
})()
