import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
const files = readdirSync("dist/assets").map((file) => "./assets/" + file);
const sw = readFileSync("public/sw.js", "utf8");
const hash = createHash("sha256")
  .update(sw)
  .update(readFileSync("dist/index.html"))
  .update(files.join())
  .digest("hex")
  .slice(0, 16);
writeFileSync(
  "dist/sw.js",
  sw
    .replace("BUILD_HASH", hash)
    .replace(
      '"__PRECACHE__"',
      files.map((file) => JSON.stringify(file)).join(","),
    ),
);
