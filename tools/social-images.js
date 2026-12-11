#!/usr/bin/env node
/**
 * Makes the square and vertical photo for every product, for the post kit.
 *
 *   npm install --no-save sharp
 *   node tools/social-images.js
 *   rm -rf node_modules            (sharp is only needed for this one job)
 *
 * Writes share/<id>-square.jpg (1080 x 1080) and share/<id>-vertical.jpg
 * (1080 x 1350). The photo is never cropped: it is fitted and padded with the
 * site background colour, so the product keeps its shape.
 */

const fs = require("fs");
const sharp = require("sharp");

const PAPER = "#f7f3ea";
const MARGIN = 50;
const SIZES = [
  ["square", 1080, 1080],
  ["vertical", 1080, 1350],
];

const data = JSON.parse(fs.readFileSync("data/products.json", "utf8"));

async function make(source, out, W, H) {
  const meta = await sharp(source).metadata();
  const scale = Math.min((W - MARGIN * 2) / meta.width, (H - MARGIN * 2) / meta.height);
  const w = Math.round(meta.width * scale);
  const h = Math.round(meta.height * scale);
  const padX = Math.floor((W - w) / 2);
  const padY = Math.floor((H - h) / 2);

  await sharp(source)
    .resize({ width: w, height: h })
    .extend({ top: padY, bottom: H - h - padY, left: padX, right: W - w - padX, background: PAPER })
    .jpeg({ quality: 88 })
    .toFile(out);
}

(async () => {
  fs.mkdirSync("share", { recursive: true });

  let count = 0;
  for (const p of data.products || []) {
    for (const [name, W, H] of SIZES) {
      const out = `share/${p.id}-${name}.jpg`;
      await make(p.image, out, W, H);
      count += 1;
    }
  }

  console.log(`Made ${count} social images in share/.`);
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
