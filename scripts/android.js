'use strict';

function cut(s, start, end) {
  const a = s.indexOf(start), b = s.indexOf(end);
  if (a < 0 || b < 0 || b < a) throw new Error('找不到标记: ' + start + ' / ' + end);
  return s.slice(0, a) + s.slice(b + end.length).replace(/^\r?\n/, '');
}

function androidPages(full) {
  let release = full;
  release = cut(release, '/* DBG_CONSOLE_CSS_START */', '/* DBG_CONSOLE_CSS_END */');
  release = cut(release, '/* DBG_CONSOLE_JS_START */', '/* DBG_CONSOLE_JS_END */');
  release = cut(release, '<!-- DBG_CONSOLE_HTML_START -->', '<!-- DBG_CONSOLE_HTML_END -->');
  if (/dbgModal|MathBrainDebug|DBG_CONSOLE_/.test(release)) {
    throw new Error('正式版仍残留调试控制台标记');
  }
  return {
    'android/app/src/main/assets/index.html': release,
    'android/app/src/debug/assets/index.html': full
  };
}

module.exports = { androidPages };
