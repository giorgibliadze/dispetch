"""Compare settled design-system baselines/local screenshots; requires Pillow."""
from PIL import Image, ImageChops
from pathlib import Path
import json
root = Path(__file__).resolve().parents[1] / 'docs/screenshots'
results = []
for width in [1440, 1280, 1024, 768, 390]:
    reference = Image.open(root / f'design-system-baseline-{width}.png').convert('RGB')
    actual = Image.open(root / f'implementation-{width}.png').convert('RGB')
    item = dict(width=width, reference=reference.size, implementation=actual.size)
    if reference.size == actual.size:
        diff = ImageChops.difference(reference, actual)
        count = sum(max(pixel) > 20 for pixel in diff.getdata())
        item['differentPixelPercent'] = round(100 * count / (reference.width * reference.height), 3)
        diff.save(root / f'design-system-diff-{width}.png')
    else:
        item['differentPixelPercent'] = None
    results.append(item)
(root / 'design-system-comparison.json').write_text(json.dumps(results, indent=2))
print(json.dumps(results, indent=2))
if any(item['differentPixelPercent'] is None or item['differentPixelPercent'] > 0.5 for item in results):
    raise SystemExit('Visual regression exceeds 0.5% threshold')
