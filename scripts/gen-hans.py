# gen-hans.py — 由繁中字典轉出簡中字典 public/js/locales-hans.js（自動產生，勿手改）。
# 依賴：pip install opencc-python-reimplemented
# 用法：python scripts/gen-hans.py   （npm run gen:hans）
import json, os, re, subprocess, sys
import opencc

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# 用 Node 讀出繁中字典，避免在 Python 裡解析 JS
src = subprocess.check_output(
    ['node', '-e', "process.stdout.write(JSON.stringify(require('./public/js/i18n.js')['zh-Hant']))"],
    cwd=ROOT)
zh = json.loads(src.decode('utf-8'))

cc = opencc.OpenCC('tw2sp')
# 覆寫表：OpenCC 轉完後再修正的大陸慣用說法（整句片段替換）
OVERRIDES = {
    '裝置': '设备',
    '英文字母': '英文字母',
    '國字': '汉字',
    '單字': '单词',
}

out = {}
for k, v in zh.items():
    s = cc.convert(v)
    for a, b in OVERRIDES.items():
        s = s.replace(cc.convert(a), b)
    # 插值參數必須原樣保留
    if sorted(re.findall(r'\{[^}]+\}', s)) != sorted(re.findall(r'\{[^}]+\}', v)):
        sys.exit('插值參數被改動：' + k)
    out[k] = s

body = json.dumps(out, ensure_ascii=False, indent=2)
js = ('/* locales-hans.js — 由 scripts/gen-hans.py 從繁中字典自動產生，勿手改。 */\n'
      '(function (root, factory) {\n'
      "  if (typeof module === 'object' && module.exports) module.exports = factory();\n"
      '  else root.TKI18nHans = factory();\n'
      "})(typeof self !== 'undefined' ? self : this, function () {\n"
      "  'use strict';\n"
      '  return ' + body.replace('\n', '\n  ') + ';\n'
      '});\n')
with open(os.path.join(ROOT, 'public', 'js', 'locales-hans.js'), 'w', encoding='utf-8', newline='\n') as f:
    f.write(js)
print('wrote locales-hans.js,', len(out), 'keys')
