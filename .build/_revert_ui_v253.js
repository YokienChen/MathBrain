const fs=require('fs');
const p='数学_升级版.html';
let s=fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n');
function rep(a,b,label){
  if(!s.includes(a)) throw new Error('MISS: '+label);
  s=s.replace(a,b);
  console.log('ok', label);
}

/* --- 秘境 HTML：恢复带标签文案 --- */
rep('        <div class="secret-bonus" id="secretAllyBonus">我方 +0%</div>\n'+
    '        <div class="secret-bonus" id="secretCatBonus">🐈 +0%</div>\n'+
    '        <div class="secret-bonus" id="secretBonus">🛡 +0%　🗡 +0%</div>',
    '        <div class="secret-bonus" id="secretAllyBonus">我方加成：+0%</div>\n'+
    '        <div class="secret-bonus" id="secretCatBonus">🐈 猫猫加成：+0%</div>\n'+
    '        <div class="secret-bonus" id="secretBonus">敌方加成：🛡+0%　🗡+0%</div>',
    '秘境 HTML 文案');

/* --- 秘境 CSS：回到 v2.5.0 三栏中列 --- */
rep('/* v2.5.1：两侧角色挤占中间列，加成信息改为独占整行横排（任何宽度都不再压缩/竖排） */\n'+
    '.combat{flex-wrap:wrap;align-items:flex-end;}\n'+
    '.combat-mid{\n'+
    '  flex:0 0 100%;order:9;width:100%;min-width:0;\n'+
    '  display:flex;flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:center;\n'+
    '  gap:2px 14px;padding:4px 0 0;\n'+
    '}\n'+
    '.combat-mid .secret-bonus,.combat-mid .passive{font-size:.72rem;margin:0;white-space:nowrap;}',
    '/* v2.5.3：回到 v2.5.0 的三栏（加成竖排在两角色之间的中列），412px 等常见宽度与原版一致；\n'+
    '   ≤400px 三栏确实放不下，另在媒体查询里改为整行横排兜底 */\n'+
    '.combat-mid{\n'+
    '  flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;\n'+
    '  gap:5px;min-width:0;padding:0 8px;\n'+
    '}\n'+
    '.combat-mid .secret-bonus,.combat-mid .passive{font-size:.72rem;margin:0;line-height:1.35;text-align:center;white-space:normal;}',
    '秘境基础样式');

/* --- 秘境 CSS：窄屏媒体查询回到 v2.5.0 --- */
rep('  /* v2.5.1：作风沿用基础样式的整行横排，这里只收紧间距与字号 */\n'+
    '  .combat-mid{gap:1px 9px;padding:3px 0 0;}\n'+
    '  .combat-mid .secret-bonus,.combat-mid .passive{font-size:.64rem;}\n'+
    '  .combat-mid .passive{color:#ffab91;}',
    '  .combat-mid{padding:0 4px;gap:4px;}\n'+
    '  .combat-mid .secret-bonus,.combat-mid .passive{font-size:.66rem;}\n'+
    '  .combat-mid .passive{color:#ffab91;}',
    '秘境窄屏样式');

/* --- 终极 CSS：回到 v2.5.0 中列竖排 --- */
rep('/* v2.5.1：同秘境，我方/猫猫/敌方加成一整行横排，不再挤在中间窄列里竖排 */\n'+
    '.ult-mid{\n'+
    '  flex:0 0 100%;order:9;width:100%;min-width:0;\n'+
    '  display:flex;flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:center;\n'+
    '  gap:2px 14px;padding:4px 0 0;\n'+
    '}\n'+
    '.ult-mid .ult-bonus-text{font-size:.74rem;white-space:nowrap;overflow-wrap:normal;margin:0;}',
    '/* v2.5.3：同秘境，恢复 v2.5.0 的中列竖排 */\n'+
    '.ult-mid{flex:1 1 0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-width:0;padding:0 6px;}',
    '终极基础样式');

/* --- 终极 CSS：删掉 v2.5.1 的横排覆盖，改用统一的 ≤400px 兜底 --- */
rep('  /* v2.5.1：横排作风见基础样式，这里只收紧间距与字号 */\n'+
    '  .ult-mid{gap:1px 9px;padding:3px 0 0;}\n'+
    '  .ult-mid .ult-bonus-text{font-size:.64rem;}\n'+
    '}',
    '}\n'+
    '/* v2.5.3：≤400px 三栏放不下（中列只剩 ~60px），两种战斗统一改为整行横排兜底 */\n'+
    '@media(max-width:400px){\n'+
    '  .combat,.ult-combat{flex-wrap:wrap;align-items:flex-end;}\n'+
    '  .combat-mid,.ult-mid{\n'+
    '    flex:0 0 100%;order:9;width:100%;min-width:0;\n'+
    '    flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:center;\n'+
    '    gap:2px 10px;padding:4px 0 0;\n'+
    '  }\n'+
    '  .combat-mid .secret-bonus,.combat-mid .passive{font-size:.64rem;white-space:normal;}\n'+
    '  .ult-mid .ult-bonus-text{font-size:.62rem;white-space:normal;}\n'+
    '}',
    '窄屏兜底媒体查询');

/* --- 秘境 JS：恢复带标签文本 --- */
rep("  sec.bonus.innerHTML='🛡 +'+lines.bonus.hp+'%　🗡 +'+lines.bonus.dmg+'%';",
    "  sec.bonus.textContent='敌方加成：🛡+'+lines.bonus.hp+'%　🗡+'+lines.bonus.dmg+'%';",
    '秘境敌方加成文本');

rep("  // v2.5.1：中间栏极窄，加成改成图标化短文本，避免 360px 竖排；猫猫显示真实减免比例\n"+
    "  if(sec.allyBonus) sec.allyBonus.textContent='我方 +0%';\n"+
    "  if(sec.catBonus) sec.catBonus.textContent='🐈 '+(reduction>0?('-'+Math.round(reduction/rawDps*100)+'%'):'+0%');\n"+
    "  sec.passive.textContent='🔥 -'+effDps.toFixed(1)+'/秒';",
    "  // v2.5.3：文案回到 v2.5.0 的带标签版本，窄屏由 ≤400px 媒体查询横排兜底\n"+
    "  if(sec.allyBonus) sec.allyBonus.textContent='我方加成：+0%';\n"+
    "  if(sec.catBonus) sec.catBonus.textContent='🐈 猫猫加成：'+(reduction>0?('-'+Math.round(reduction/rawDps*100)+'%'):'+0%');\n"+
    "  sec.passive.textContent='🔥 炽热烈焰：-'+effDps.toFixed(1)+' / 秒';",
    '秘境加成渲染');

fs.writeFileSync(p, s.replace(/\n/g,'\r\n'), 'utf8');
console.log('written');
