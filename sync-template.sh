#!/bin/sh
# docs/ で直した UI を Unity の書き出し元（WebGLTemplates/Koma）へ写す。index.html の KB_BUILD の行はテンプレートのまま
cd "$(dirname "$0")"
T=unity/Assets/WebGLTemplates/Koma
cp docs/TemplateData/ui.js docs/TemplateData/pc.js docs/TemplateData/pad.js docs/TemplateData/sfx.js docs/TemplateData/ui.css docs/TemplateData/face.js docs/TemplateData/face-data.js $T/TemplateData/ && mkdir -p $T/TemplateData/face && cp docs/TemplateData/face/*.webp $T/TemplateData/face/ && mkdir -p $T/TemplateData/icons && cp docs/TemplateData/icons/*.webp $T/TemplateData/icons/
python3 - <<'PY'
T='unity/Assets/WebGLTemplates/Koma/index.html'
tl=[l for l in open(T) if l.startswith('window.KB_BUILD')][0]
d=[tl if l.startswith('window.KB_BUILD') else l for l in open('docs/index.html')]
open(T,'w').write(''.join(d))
PY
echo synced
