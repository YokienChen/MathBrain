(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  AudioSys.ensure();
  for(let i=0;i<40&&!AudioSys.buffers.bgm;i++) await wait(100);
  AudioSys.music('calc'); await wait(150);
  const playing=!!AudioSys.bgmNode;
  AudioSys.stopBgm();
  const stopped=!AudioSys.bgmNode;
  AudioSys.resumeBgm(); await wait(120);
  const resumed=!!AudioSys.bgmNode;
  AudioSys.music('');
  return {loaded:!!AudioSys.buffers.bgm,playing,stopped,resumed,mode:AudioSys.mode,node:!!AudioSys.bgmNode,state:AudioSys.ctx?AudioSys.ctx.state:null};
})()
