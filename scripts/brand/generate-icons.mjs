/**
 * Generates the raster brand assets that are not provided as files.
 * Sources are only the files in assets/brand/; nothing is redrawn or recolored.
 *
 *   assets/brand/generated/splash-mark-light.png  icon-mark.svg, 1024 px
 *   assets/brand/generated/splash-mark-dark.png   icon-mark-dark.svg, 1024 px
 *   assets/brand/generated/favicon-48.png         icon-mark.svg, 48 px
 *   public/apple-touch-icon.png                   app-icon-1024.png, 180 px, opaque
 *   public/icon-192.png, public/icon-512.png      app-icon-1024.png (web manifest)
 *   public/manifest.json                          names from i18n, colors from tokens
 *
 * Usage: node scripts/brand/generate-icons.mjs [--preview <dir>]
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

import { darkColors, lightColors } from '../../src/theme/colors.ts';

const BRAND_DIR = path.resolve('assets/brand');
const GENERATED_DIR = path.join(BRAND_DIR, 'generated');
const PUBLIC_DIR = path.resolve('public');
const MANIFEST_ICON_SIZES = [192, 512];

function renderSvg(file, size) {
  return sharp(path.join(BRAND_DIR, file), { density: 72 * (size / 1024) * 4 })
    .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png();
}

async function generate() {
  await mkdir(GENERATED_DIR, { recursive: true });
  await mkdir(PUBLIC_DIR, { recursive: true });

  const outputs = [
    [renderSvg('icon-mark.svg', 1024), path.join(GENERATED_DIR, 'splash-mark-light.png')],
    [renderSvg('icon-mark-dark.svg', 1024), path.join(GENERATED_DIR, 'splash-mark-dark.png')],
    [renderSvg('icon-mark.svg', 48), path.join(GENERATED_DIR, 'favicon-48.png')],
    [
      // iOS touch icons must be square, full bleed and without transparency.
      sharp(path.join(BRAND_DIR, 'app-icon-1024.png'))
        .resize(180, 180)
        .flatten({ background: lightColors.primary })
        .removeAlpha()
        .png(),
      path.join(PUBLIC_DIR, 'apple-touch-icon.png'),
    ],
  ];

  for (const size of MANIFEST_ICON_SIZES) {
    outputs.push([
      sharp(path.join(BRAND_DIR, 'app-icon-1024.png')).resize(size, size).png(),
      path.join(PUBLIC_DIR, `icon-${size}.png`),
    ]);
  }

  for (const [image, target] of outputs) {
    const info = await image.toFile(target);
    console.log(`${path.relative(process.cwd(), target)}  ${info.width}x${info.height}`);
  }

  await writeManifest();
}

/** Web app manifest; name, description and colors come from i18n and tokens. */
async function writeManifest() {
  const en = JSON.parse(await readFile(path.resolve('src/i18n/locales/en.json'), 'utf8'));
  const manifest = {
    name: en.common.appName,
    short_name: en.common.appName,
    description: en.brand.tagline,
    start_url: '/',
    display: 'standalone',
    background_color: lightColors.background,
    theme_color: lightColors.primary,
    icons: MANIFEST_ICON_SIZES.map((size) => ({
      src: `/icon-${size}.png`,
      sizes: `${size}x${size}`,
      type: 'image/png',
      purpose: 'any',
    })),
  };
  const target = path.join(PUBLIC_DIR, 'manifest.json');
  await writeFile(target, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(path.relative(process.cwd(), target));
}

/** Review sheets: each asset on the background it will be shown on. */
async function preview(dir) {
  await mkdir(dir, { recursive: true });
  const sheets = [
    ['splash-light', 'splash-mark-light.png', lightColors.background, 200],
    ['splash-dark', 'splash-mark-dark.png', darkColors.background, 200],
  ];
  for (const [name, file, background, markSize] of sheets) {
    const mark = await sharp(path.join(GENERATED_DIR, file)).resize(markSize).toBuffer();
    // Phone-shaped canvas (360x780) with the mark centered, as the splash shows it.
    await sharp({ create: { width: 360, height: 780, channels: 4, background } })
      .composite([{ input: mark, gravity: 'centre' }])
      .png()
      .toFile(path.join(dir, `preview-${name}.png`));
  }
  const favicon = await sharp(path.join(GENERATED_DIR, 'favicon-48.png')).toBuffer();
  const faviconZoom = await sharp(favicon).resize(192, 192, { kernel: 'nearest' }).toBuffer();
  const touch = path.join(PUBLIC_DIR, 'apple-touch-icon.png');
  await sharp({ create: { width: 480, height: 240, channels: 4, background: '#808080' } })
    .composite([
      { input: favicon, left: 16, top: 16 },
      { input: faviconZoom, left: 80, top: 24 },
      { input: touch, left: 288, top: 30 },
    ])
    .png()
    .toFile(path.join(dir, 'preview-favicon-touch.png'));
  console.log(`previews written to ${dir}`);
}

await generate();
const previewIndex = process.argv.indexOf('--preview');
if (previewIndex !== -1) await preview(process.argv[previewIndex + 1]);
