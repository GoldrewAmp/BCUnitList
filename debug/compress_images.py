import os
from PIL import Image

def compress_pngs(root_folder):
    for root, _, files in os.walk(root_folder):
        for file in files:
            if file.lower().endswith(".png"):
                full_path = os.path.join(root, file)
                try:
                    img = Image.open(full_path)
                    img = img.convert("P", palette=Image.ADAPTIVE)
                    img.save(full_path, optimize=True)
                    print(f"Compressed: {full_path}")
                except Exception as e:
                    print(f"Failed: {full_path} ({e})")

# Usage
compress_pngs("./assets/")