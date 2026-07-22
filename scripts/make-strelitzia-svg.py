from pathlib import Path

from PIL import Image
import numpy as np

src = Path(
    r"C:\Users\User\.cursor\projects\c-webSva\assets"
    r"\c__Users_User_AppData_Roaming_Cursor_User_workspaceStorage_"
    r"55a2cd8677bc94fe9672d1f5ee7ab5e8_images_"
    r"e80e210e-a6c1-4fab-af04-8bbfa1aff3a1-5daa2a3d-9891-46d2-b987-00263e4aba89.png"
)
out = Path(r"C:\webSva\site\frontend\public\home\hero-strelitzia.png")
svg_path = Path(r"C:\webSva\site\frontend\public\home\hero-strelitzia.svg")

img = Image.open(src).convert("RGBA")
max_w = 1600
if img.width > max_w:
    ratio = max_w / img.width
    img = img.resize((max_w, int(img.height * ratio)), Image.Resampling.LANCZOS)

arr = np.asarray(img).astype(np.float32)
dark = np.min(arr[:, :, :3], axis=2)
alpha = np.clip((dark - 10.0) / 32.0, 0, 1)
pad = np.pad(alpha, 1, mode="edge")
alpha = (
    pad[0:-2, 0:-2]
    + pad[0:-2, 1:-1]
    + pad[0:-2, 2:]
    + pad[1:-1, 0:-2]
    + pad[1:-1, 1:-1]
    + pad[1:-1, 2:]
    + pad[2:, 0:-2]
    + pad[2:, 1:-1]
    + pad[2:, 2:]
) / 9.0
out_a = np.minimum(arr[:, :, 3], alpha * 255.0)
res = arr.copy()
res[:, :, 3] = out_a
ys, xs = np.where(out_a > 6)
p = 12
cropped = res[
    max(0, int(ys.min()) - p) : min(res.shape[0], int(ys.max()) + p + 1),
    max(0, int(xs.min()) - p) : min(res.shape[1], int(xs.max()) + p + 1),
].astype(np.uint8)
Image.fromarray(cropped, "RGBA").save(out, optimize=True)
h, w = cropped.shape[0], cropped.shape[1]
svg_path.write_text(
    f"""<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="100%" height="100%" role="img" aria-label="Стрелиция" preserveAspectRatio="xMidYMid meet">
  <image width="{w}" height="{h}" href="/home/hero-strelitzia.png" preserveAspectRatio="xMidYMid meet"/>
</svg>
""",
    encoding="utf-8",
)
print(w, h, float((cropped[:, :, 3] < 8).mean()))
