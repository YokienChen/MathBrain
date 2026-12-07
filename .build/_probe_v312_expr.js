(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  await wait(300);
  giftOpenState={items:[{kind:'coin',n:80}],idx:0,phase:'cards'};
  const ov=document.getElementById('giftOpen'); if(ov) ov.style.display='flex';
  showGiftCard();
  await wait(150);
  const ico=document.getElementById('goIco');
  const n=document.getElementById('goN');
  return {
    version:GAME_VERSION,
    iconHTML:ico?ico.innerHTML:'',
    svgCount:ico?ico.querySelectorAll('svg').length:0,
    useHref:ico&&ico.querySelector('use')?ico.querySelector('use').getAttribute('href'):null,
    literalTag:ico?ico.textContent.includes('<svg'):null,
    amount:n?n.textContent:'',
    tip:document.getElementById('goTip')?document.getElementById('goTip').textContent:''
  };
})()
