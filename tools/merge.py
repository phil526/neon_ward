# merge.py OUT A B ... : stacks sprite atlases vertically into one (frames in order)
import json, sys
from PIL import Image
out, parts = sys.argv[1], sys.argv[2:]
ims = [Image.open(f'assets/sprites/{p}.png') for p in parts]; js = [json.load(open(f'assets/sprites/{p}.json')) for p in parts]
W = max(i.width for i in ims); H = sum(i.height for i in ims) + 2 * len(ims)
big = Image.new('RGBA', (W, H)); y = 0; frames = []
for im, j in zip(ims, js):
    big.paste(im, (0, y)); frames += [[f[0], f[1] + y] + f[2:] for f in j['frames']]; y += im.height + 2
big.save(f'assets/sprites/{out}.png'); json.dump({'frames': frames}, open(f'assets/sprites/{out}.json', 'w'))
print(out, len(frames), W, H)
