import sharp from "sharp";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.resolve(__dirname, "../public");

if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

const icon = (
  radius,
) => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 100 100">
<rect width="100" height="100" rx="${radius}" fill="#5751cf"/>
<g transform="translate(50 50)" fill="#fff9e9">${Array.from({ length: 8 }, (_, i) => '<ellipse transform="rotate(' + i * 45 + ')" cy="-22" rx="11" ry="19"/>').join("")}</g>
<circle cx="50" cy="50" r="17" fill="#ffcf65" stroke="#292638" stroke-width="3"/>
<path d="M43 50l5 5 10-11" stroke="#292638" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const svgIcon = icon(29);
const maskableSvg = icon(0);

async function generate() {
  const svgBuffer = Buffer.from(svgIcon);
  const maskableBuffer = Buffer.from(maskableSvg);

  fs.writeFileSync(path.join(publicDir, "icon.svg"), svgIcon);
  fs.writeFileSync(path.join(publicDir, "favicon.svg"), svgIcon);

  await sharp(svgBuffer)
    .resize(512, 512)
    .png()
    .toFile(path.join(publicDir, "pwa-512x512.png"));
  await sharp(svgBuffer)
    .resize(192, 192)
    .png()
    .toFile(path.join(publicDir, "pwa-192x192.png"));
  await sharp(maskableBuffer)
    .resize(512, 512)
    .png()
    .toFile(path.join(publicDir, "pwa-maskable-512x512.png"));
  await sharp(svgBuffer)
    .resize(180, 180)
    .png()
    .toFile(path.join(publicDir, "apple-touch-icon.png"));
  await sharp(svgBuffer)
    .resize(32, 32)
    .png()
    .toFile(path.join(publicDir, "favicon-32x32.png"));

  console.log("Icons generated successfully in /public!");
}

generate().catch(console.error);
