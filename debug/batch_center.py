#!/usr/bin/env python3
import sys
import re
import os
from PIL import Image

if len(sys.argv) != 3:
    print("Usage: batch_center.py <folder> <regex>")
    sys.exit(1)

folder = sys.argv[1]
pattern = re.compile(sys.argv[2])

for name in os.listdir(folder):
    if not pattern.match(name):
        continue

    path = os.path.join(folder, name)
    src = Image.open(path).convert("RGBA")
    canvas = Image.new("RGBA", (128, 128), (0, 0, 0, 0))
    offset = ((128 - src.width) // 2, (128 - src.height) // 2)
    canvas.paste(src, offset, src)
    canvas.save(path)