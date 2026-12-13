# -*- coding: utf-8 -*-
import io
p='verify_v400.js'
s=io.open(p,encoding='utf-8').read()

# 1) 先替换第 34 节里指向旧注释文本的 needle
a="ok(H.includes('v4.6.6：地狱难度改构造式出题'),'地狱构造式注释存在');"
b="ok(H.includes('v4.6.7：普通/困难/大师也改构造式'),'四难度构造式注释存在');"
assert s.count(a)==1
s=s.replace(a,b)

# 2) versionCode 110 → 111
a2="ok(/versionCode\\s+110/.test(gradle),'Gradle versionCode 110');"
b2="ok(/versionCode\\s+111/.test(gradle),'Gradle versionCode 111');"
assert s.count(a2)==1
s=s.replace(a2,b2)

# 3) 其余 4.6.6 → 4.6.7 全局替换
assert s.count('4.6.6')>0
s=s.replace('4.6.6','4.6.7')

# 4) 追加第 35 节
sec=u"""/* ---------------- 35. v4.6.7 重根判定 + 两仪归元四难度构造式 + 保底金币热身比例 ---------------- */
ok(H.includes("Object.keys(mult).forEach(function(k){ rc[k]=mult[k]; });"),'试炼重根判定按重数表建需求');
ok(!H.includes("roots.forEach(function(r){ rc[r]=(rc[r]||0)+1; });"),'旧去重根计数已移除');
ok(!H.includes('const A1=d===3?row1:row2'),'旧随机出题路径已移除');
ok(H.includes('const paLo=d===0?2:(d===1?3:6)'),'构造式难度分级参数存在');
ok(release.includes("Object.keys(mult).forEach(function(k){ rc[k]=mult[k]; });"),'正式包重根判定已同步');
ok(!release.includes('const A1=d===3?row1:row2'),'正式包旧随机路径已移除');
ok(H.includes('function calcCoinsEarned(reached,start,difficulty,answered)'),'金币公式带 answered 参数');
ok(H.includes('bd=Math.round(bd*answered/wu)'),'保底按热身比例发放');
ok(H.split('calcCoinsEarned(reached,startStage,currentDifficulty,Math.max(0,reached-startStage))').length-1===2,'两处结算（退出+阵亡）都传已完成题数');
ok(release.includes('bd=Math.round(bd*answered/wu)'),'正式包保底比例已同步');
ok(release.split('calcCoinsEarned(reached,startStage,currentDifficulty,Math.max(0,reached-startStage))').length-1===2,'正式包两处结算已同步');
"""
anchor=u"console.log('v4.2.0 + v4.3.x + v4.4.x + v4.5.x + v4.6.x 验证：通过 '+pass+'，失败 '+fail);"
assert s.count(anchor)==1
s=s.replace(anchor,sec+anchor)

io.open(p,'w',encoding='utf-8',newline='\n').write(s)
print('verify updated')
