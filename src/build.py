# -*- coding: utf-8 -*-
"""Assemble ../index.html from the sources in this folder.

Usage:  python build.py        (from anywhere; paths are relative to this file)
Requires: Python 3 (standard library only).
"""
import os, sys
sys.stdout.reconfigure(encoding='utf-8')

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

tpl = open(os.path.join(HERE, 'qd-template.html'), encoding='utf-8').read()
db = open(os.path.join(HERE, 'qd_db.json'), encoding='utf-8').read()
js = open(os.path.join(HERE, 'qd-parser.js'), encoding='utf-8').read()

assert '</script>' not in db and '</script>' not in js, 'script close tag inside payload'
assert tpl.count('__DB__') == 1 and tpl.count('__PARSER__') == 1, 'template placeholders'

html = tpl.replace('__DB__', db).replace('__PARSER__', js)
out = os.path.join(ROOT, 'index.html')
open(out, 'w', encoding='utf-8').write(html)
print('written:', out, len(html), 'chars')