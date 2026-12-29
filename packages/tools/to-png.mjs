// Convert an image (JPG, WebP, PNG) into an 8-bit RGBA PNG that clear-bg can read, scaled down for video use.
//   npm run vs -- to-png <in.jpg> <out.png> [--width=1400] [--trim]
// Generated images are often 2700 px wide; the video shows them at 640 px, so a smaller file renders faster.
import path from "node:path";
import sharp from "sharp";

const args = process.argv.slice(2), files = args.filter((a) => !a.startsWith("--"));
const width = Number(args.find((a) => a.startsWith("--width="))?.split("=")[1] ?? 1400);
if (files.length !== 2 || !(width > 0)) {
  console.error("Usage: npm run vs -- to-png <in.jpg> <out.png> [--width=1400]");
  process.exit(1);
}
const [input, output] = files;
// --trim: crop empty margins (for an image that is already transparent and needs no clear-bg)
let img = sharp(input).ensureAlpha();
if (args.includes("--trim")) img = sharp(await img.trim().png().toBuffer());
const info = await img.resize({ width, withoutEnlargement: true }).png().toFile(output);
console.log(`${path.basename(input)} -> ${output} (${info.width}x${info.height})`);
