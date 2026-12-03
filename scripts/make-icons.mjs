// Regenerates the logo and PWA icons from assets/logo-original.jpeg
// Usage: node scripts/make-icons.mjs
import sharp from 'sharp';

const src = 'assets/logo-original.jpeg';
const meta = await sharp(src).metadata();
const sq = Math.min(meta.width, meta.height);
const base = sharp(src).extract({
  left: Math.floor((meta.width - sq) / 2),
  top: Math.floor((meta.height - sq) / 2),
  width: sq,
  height: sq,
});

await base.clone().resize(1024, 1024).png().toFile('assets/logo.png');
await base.clone().resize(320, 320).png().toFile('src/assets/logo.png');
await base.clone().resize(192, 192).png().toFile('public/icons/icon-192.png');
await base.clone().resize(512, 512).png().toFile('public/icons/icon-512.png');
await base.clone().resize(180, 180).png().toFile('public/icons/apple-touch-icon.png');
await base.clone().resize(64, 64).png().toFile('public/icons/favicon-64.png');

// Maskable icon: logo at 80% on black so Android can crop it safely
const inner = await base.clone().resize(410, 410).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: '#0B0B0B' } })
  .composite([{ input: inner, gravity: 'centre' }])
  .png()
  .toFile('public/icons/icon-maskable-512.png');

console.log(`Icons generated from ${meta.width}x${meta.height} source`);
