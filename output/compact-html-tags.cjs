// Preserve quoted attribute values, text, comments and embedded JavaScript/CSS.
const compactTag = tag => !/[\r\n]/.test(tag) ? tag : tag
  .replace(/"[^"]*"|'[^']*'|[ \t\r\n]+/g, token => /^[ \t\r\n]/.test(token) ? ' ' : token)
  .replace(/ +>$/, '>');

module.exports = html => html.replace(
  /<!--[\s\S]*?-->|(<(script|style|pre|code)\b(?:"[^"]*"|'[^']*'|[^'">])*>)([\s\S]*?)(<\/\2\s*>)|<\/?[a-z][a-z0-9:-]*\b(?:"[^"]*"|'[^']*'|[^'">])*>/gi,
  (token, open, name, body, close) => token.startsWith('<!--') ? token
    : open ? compactTag(open) + body + compactTag(close) : compactTag(token),
);
