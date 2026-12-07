// Reads an uploaded image and, when it is bigger than the theme needs, shrinks it in the browser (canvas):
// nothing is uploaded anywhere. GIF and ICO files are kept as they are. SVG is not accepted: it can carry script.

export const MAX_INPUT_BYTES = 25 * 1024 * 1024; // refuse bigger files before reading them into memory

export function readFile(file, as = 'dataURL', max = MAX_INPUT_BYTES) {
  return new Promise((resolve, reject) => {
    if (file.size > max) { reject(new Error('That image is too large, even after resizing.')); return; }
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error('The file could not be read.'));
    if (as === 'text') r.readAsText(file); else r.readAsDataURL(file);
  });
}

const dataUrlBytes = (u) => Math.floor(((u.length - u.indexOf(',') - 1) * 3) / 4);

function encode(canvas, type, quality) {
  return canvas.toDataURL(type, quality);
}

// opts: { types, bytes, max (longest side, px), keep: 'png'|'jpeg', square (px) }
export async function shrinkImage(file, opts) {
  if (!opts.types.includes(file.type)) throw new Error('That file type is not supported.');
  const original = await readFile(file);
  const asIs = ['image/gif', 'image/x-icon', 'image/vnd.microsoft.icon'].includes(file.type);
  if (asIs) {
    if (dataUrlBytes(original) > opts.bytes) throw new Error('That image is too large, even after resizing.');
    return original;
  }
  const bmp = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (opts.square) {
      canvas.width = canvas.height = opts.square;
      const side = Math.min(bmp.width, bmp.height); // crop the middle square
      ctx.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, opts.square, opts.square);
      const out = encode(canvas, 'image/png');
      if (dataUrlBytes(out) > opts.bytes) throw new Error('That image is too large, even after resizing.');
      return out;
    }
    const longest = Math.max(bmp.width, bmp.height);
    if (longest <= opts.max && dataUrlBytes(original) <= opts.bytes && file.type !== 'image/webp') return original;
    // try the requested size first, then smaller, until it fits the byte budget
    for (const factor of [1, 0.8, 0.64, 0.5]) {
      const scale = Math.min(1, (opts.max * factor) / longest);
      canvas.width = Math.max(1, Math.round(bmp.width * scale));
      canvas.height = Math.max(1, Math.round(bmp.height * scale));
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (opts.keep === 'jpeg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
      ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
      const tries = opts.keep === 'jpeg' ? [['image/jpeg', 0.82], ['image/jpeg', 0.7], ['image/jpeg', 0.55]] : [['image/png'], ['image/webp', 0.85]];
      for (const [type, q] of tries) {
        const out = encode(canvas, type, q);
        if (out.startsWith(`data:${type}`) && dataUrlBytes(out) <= opts.bytes) return out;
      }
    }
    throw new Error('That image is too large, even after resizing.');
  } finally {
    bmp.close?.();
  }
}
