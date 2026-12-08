from pathlib import Path
import re
p=Path('pages/status.html');s=p.read_text(encoding='utf-8').replace('https://couturebook.ru/sertifikaty','https://couturebook.ru/produkciya/el-sertificat-cbk')
Path('tmp/status/before-format.html').write_text(s,encoding='utf-8')
# Only break block structure; inline text/tag runs keep their original whitespace.
parts=re.split(r'(<!--[\s\S]*?-->|<(?:script|style)\b[^>]*>[\s\S]*?</(?:script|style)>|</?(?:div|section|article|header|figure|figcaption|h[1-6]|p|ul|ol|li|table|thead|tbody|tr|th|td|form|details|summary)\b[^>]*>)',s,flags=re.I)
level=0;lines=[];current=''
block=re.compile(r'^</?(?:div|section|article|header|figure|figcaption|h[1-6]|p|ul|ol|li|table|thead|tbody|tr|th|td|form|details|summary)\b',re.I)
def flush():
 global current
 if current.strip():lines.append('\t'*level+current.strip())
 current=''
for part in parts:
 if not part:continue
 if block.match(part):
  flush()
  if part.startswith('</'):level=max(0,level-1)
  lines.append('\t'*level+part)
  if not part.startswith('</'):level+=1
 elif part.startswith('<!--') or re.match(r'<(?:script|style)\b',part,re.I):
  flush();lines.append('\t'*level+part)
 else:current+=part
flush();p.write_text('\n'.join(lines)+'\n',encoding='utf-8')
