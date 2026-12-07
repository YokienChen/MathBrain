(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  try{
    ultStart(false);
    const s=ultState; s.hp=ultMaxLife(s);
    const q=s.q; q.special=true; q.revealed=false;
    ultRender(); await wait(80);
    const inputEl=document.getElementById('ultInput');
    const lower=inputEl.parentElement;
    const dump=tag=>({
      tag,children:[...lower.children].map(c=>({id:c.id,cls:c.className,offTop:c.offsetTop,offH:c.offsetHeight,cs:(()=>{const g=getComputedStyle(c);return {h:g.height,mt:g.marginTop,mb:g.marginBottom,pt:g.paddingTop,pb:g.paddingBottom,disp:g.display,lh:g.lineHeight,ws:g.whiteSpace,flex:g.flex};})()})),
      lowerH:lower.getBoundingClientRect().height, gap:getComputedStyle(lower).rowGap
    });
    const base=dump('base');
    s.input=String(BigInt(q.ans)+1n); ultSubmit(); await wait(160);
    const hinted=dump('hinted');
    return {base,hinted,hintScroll:[inputEl.scrollHeight,inputEl.clientHeight,inputEl.scrollWidth,inputEl.clientWidth]};
  }catch(e){ return {error:String(e&&e.message||e)}; }
})()
