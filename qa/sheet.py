import sys, glob, os
from PIL import Image, ImageDraw
out, cols, scale = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]); files = sys.argv[4:]
ims = [Image.open(f).convert('RGB') for f in files]
ims = [im.crop((0, 0, im.width, min(im.height, 1000))) for im in ims]
w = max(int(i.width*scale) for i in ims); h = max(int(i.height*scale) for i in ims) + 16
rows = (len(ims)+cols-1)//cols
sheet = Image.new('RGB', (w*cols + 4*(cols+1), h*rows + 4), 'white'); d = ImageDraw.Draw(sheet)
for k, (im, f) in enumerate(zip(ims, files)):
    im = im.resize((int(im.width*scale), int(im.height*scale)))
    x, y = 4 + (k % cols)*(w+4), 4 + (k//cols)*h
    sheet.paste(im, (x, y+14)); d.text((x+2, y), os.path.basename(f)[:44], fill='black')
sheet.save(out)
