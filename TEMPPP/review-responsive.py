from pathlib import Path
from sys import argv

from PIL import Image, ImageDraw

root = Path(__file__).resolve().parent / 'responsive'
for device, width in [('phone', 260), ('tablet', 410)]:
    frames = []
    for name in argv[2:]:
        image = Image.open(root / f'{name}-{device}.png').convert('RGB')
        image.thumbnail((width, width * 3))
        frames.append((name, image))

    gutter, label_height = 16, 24
    row_height = max(image.height for _, image in frames) + label_height + gutter
    sheet = Image.new('RGB', (gutter + (width + gutter) * len(frames), row_height + gutter), '#09090b')
    labels = ImageDraw.Draw(sheet)
    for index, (name, image) in enumerate(frames):
        x = gutter + index * (width + gutter)
        labels.text((x, gutter), name, fill='#e9eae6')
        sheet.paste(image, (x, gutter + label_height))
    sheet.save(root / f'{argv[1]}-{device}.jpg', quality=92)
