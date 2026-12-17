import fs from "node:fs";
import sharp from "sharp";
const base = "android/app/src/main/res/",
  ios = "ios/App/App/Assets.xcassets/";
const logo = fs.readFileSync("public/icon.svg");
await sharp(logo)
  .resize(1024)
  .flatten({ background: "#5751cf" })
  .png()
  .toFile(ios + "AppIcon.appiconset/AppIcon-512@2x.png");
for (const dir of [
  ios + "Splash.imageset/",
  ...fs
    .readdirSync(base)
    .filter((n) => n.startsWith("drawable") || n.startsWith("mipmap-"))
    .map((n) => base + n + "/"),
]) {
  for (const name of fs
    .readdirSync(dir)
    .filter((n) => n.endsWith(".png") && /splash|launcher/.test(n))) {
    const path = dir + name,
      { width, height } = await sharp(path).metadata();
    if (name.startsWith("splash") || name.includes("foreground")) {
      const splash = name.startsWith("splash");
      const icon = await sharp(logo)
        .resize(Math.round(Math.min(width, height) * (splash ? 0.19 : 0.67)))
        .png()
        .toBuffer();
      await sharp({
        create: {
          width,
          height,
          channels: 4,
          background: splash ? "#faf8f1" : "#5751cf",
        },
      })
        .composite([{ input: icon }])
        .png()
        .toFile(path);
    } else await sharp(logo).resize(width, height).png().toFile(path);
  }
}
