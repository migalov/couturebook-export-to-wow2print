const fs = require('node:fs');
const dest = 'output/mobile-chat-export/';
fs.mkdirSync(dest, {recursive: true});
fs.copyFileSync('couturebook-cookie.css', dest + 'couturebook-cookie.css');
const css = fs.readFileSync('couturebook-shell.css', 'utf8');
const cssStart = css.indexOf('/* Move the entire Bitrix launcher');
const source = fs.readFileSync('couturebook-shell.js', 'utf8');
const start = source.indexOf('  // Install independently of the loader:');
const end = source.indexOf('  // Original Couture Book Bitrix24 widget.', start);
if (cssStart < 0 || start < 0 || end < 0) throw new Error('Export boundaries missing');
fs.writeFileSync(dest + 'couturebook-mobile-chat.css', css.slice(cssStart));
fs.writeFileSync(dest + 'couturebook-mobile-chat.js',
  "(function () {\n  'use strict';\n  function initMobileChat() {\n" + source.slice(start, end) +
  "  }\n  if (document.readyState === 'loading') {\n    document.addEventListener('DOMContentLoaded', initMobileChat, {once: true});\n  } else {\n    initMobileChat();\n  }\n})();\n");
