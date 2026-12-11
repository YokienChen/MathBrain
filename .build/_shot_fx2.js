var fx=document.getElementById('trialFx');
fx.className='t6-fx t6-ult';
for(var i=0;i<50;i++){
  var p=document.createElement('span');
  p.className='t6-spark t6-spark-u';
  p.style.left=(Math.random()*100)+'%';
  p.style.animationDelay=(Math.random()*400)+'ms';
  fx.appendChild(p);
}
try{ if(typeof V430!=='undefined'&&V430.makeCard) V430.makeCard(); }catch(e){}
