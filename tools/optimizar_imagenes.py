"""Genera versiones ligeras (WebP/JPG) de las imágenes grandes para la web.
NO modifica los originales. Uso, desde la raíz del repo:  python3 tools/optimizar_imagenes.py
Requiere Pillow:  pip install pillow

  img/hero/<pose>.png        -> img/hero/web/<pose>.webp   (todas recortadas al MISMO recuadro,
                                                           así el tamaño y los pies no saltan al cambiar de pose)
  img/hero/ganadora.png      -> img/hero/web/ganadora.webp
  img/hero/portada.jpeg      -> img/hero/web/portada.webp
  img/backgrounds/<b>.png    -> img/backgrounds/web/<b>.jpg
"""
import glob, os
from PIL import Image

SIN_POSE = {'ganadora', 'portada'}   # no son poses de la escena

def nombre(f): return os.path.splitext(os.path.basename(f))[0]

os.makedirs('img/hero/web', exist_ok=True)
os.makedirs('img/backgrounds/web', exist_ok=True)

# 1) Poses: recuadro común = unión de lo que ocupa la heroína en todas las poses
poses = [f for f in sorted(glob.glob('img/hero/*.png')) if nombre(f) not in SIN_POSE]
cajas = [Image.open(f).convert('RGBA').getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox() for f in poses]
caja = (min(c[0] for c in cajas), min(c[1] for c in cajas), max(c[2] for c in cajas), max(c[3] for c in cajas))
print('recuadro común', caja, '-> la heroína ocupa', round((caja[3] - caja[1]) / 1024 * 100), '% del alto del lienzo original')
for f in poses:
    im = Image.open(f).convert('RGBA').crop(caja)
    im = im.resize((round(im.width * 512 / im.height), 512), Image.LANCZOS)
    im.save(f'img/hero/web/{nombre(f)}.webp', quality=85, method=6)

# 2) Ganadora y portada
im = Image.open('img/hero/ganadora.png').convert('RGBA'); bb = im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()
im = im.crop(bb); im.resize((round(im.width * 640 / im.height), 640), Image.LANCZOS).save('img/hero/web/ganadora.webp', quality=85, method=6)
im = Image.open('img/hero/portada.jpeg').convert('RGB').crop((32, 32, 992, 992)); im.resize((1024, round(im.height * 1024 / im.width)), Image.LANCZOS).save('img/hero/web/portada.webp', quality=80, method=6)

# 3) Fondos (sin transparencia: la escena ya recorta las esquinas)
for f in sorted(glob.glob('img/backgrounds/*.png')):
    im = Image.open(f).convert('RGB'); im.resize((1280, round(im.height * 1280 / im.width)), Image.LANCZOS).save(f'img/backgrounds/web/{nombre(f)}.jpg', quality=82, optimize=True)

for f in sorted(glob.glob('img/hero/web/*') + glob.glob('img/backgrounds/web/*')):
    print(f, os.path.getsize(f) // 1024, 'KB')
