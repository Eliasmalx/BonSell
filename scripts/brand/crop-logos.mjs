/**
 * Derives tightly cropped copies of the brand logos (viewBox = content bounds).
 * The originals in assets/brand/ are never modified; only the viewBox and the
 * width/height attributes change, path data is copied verbatim.
 *
 * Usage: node scripts/brand/crop-logos.mjs
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const BRAND_DIR = path.resolve('assets/brand');
const SCALE = 8; // raster density used to measure the bounds (1/8 unit precision)
const LOGOS = ['logo-light', 'logo-dark'];

function readViewBox(svg) {
  const match = svg.match(/viewBox="([\d.\s-]+)"/);
  if (!match) throw new Error('SVG has no viewBox');
  const [x, y, width, height] = match[1].trim().split(/\s+/).map(Number);
  return { x, y, width, height };
}

async function contentBounds(svg, viewBox) {
  const { data, info } = await sharp(Buffer.from(svg), { density: 72 * SCALE })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  let minX = info.width;
  let minY = info.height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      if (data[(y * info.width + x) * info.channels + 3] > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) throw new Error('SVG renders nothing');

  const unitX = viewBox.width / info.width;
  const unitY = viewBox.height / info.height;
  // Round outwards to whole units so no anti-aliased edge is clipped.
  const left = Math.floor(viewBox.x + minX * unitX);
  const top = Math.floor(viewBox.y + minY * unitY);
  const right = Math.ceil(viewBox.x + (maxX + 1) * unitX);
  const bottom = Math.ceil(viewBox.y + (maxY + 1) * unitY);
  return { x: left, y: top, width: right - left, height: bottom - top };
}

for (const name of LOGOS) {
  const source = path.join(BRAND_DIR, `${name}.svg`);
  const svg = await readFile(source, 'utf8');

  if (/<path d="M\d+ 0H0V\d+H\d+V0Z"/.test(svg)) {
    throw new Error(`${name}.svg still has a full-bleed background rect`);
  }

  const bounds = await contentBounds(svg, readViewBox(svg));
  const cropped = svg.replace(
    /<svg([^>]*?)\swidth="[^"]*"\sheight="[^"]*"\sviewBox="[^"]*"/,
    `<svg$1 width="${bounds.width}" height="${bounds.height}" viewBox="${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}"`,
  );
  if (cropped === svg) throw new Error(`Could not rewrite the root <svg> of ${name}.svg`);

  const target = path.join(BRAND_DIR, `${name}-cropped.svg`);
  await writeFile(target, cropped);
  console.log(
    `${name}-cropped.svg  viewBox="${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}"`,
  );
}
