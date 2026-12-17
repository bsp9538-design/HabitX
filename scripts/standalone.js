import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const assets = readdirSync("dist/assets");
const asset = (ext) => assets.find((file) => file.endsWith(ext));
const data = (file, type) =>
  "data:" + type + ";base64," + readFileSync("dist/" + file).toString("base64");
const css = readFileSync("dist/assets/" + asset(".css"), "utf8").replace(
  /\.\/([^"'() ]+\.woff2?)/g,
  (_, file) => data("assets/" + file, "font/" + file.split(".").at(-1)),
);
const js = readFileSync("dist/assets/" + asset(".js"), "utf8")
  .replaceAll("./icon.svg", data("icon.svg", "image/svg+xml"))
  .replaceAll(/<\/script/gi, "<\\/script");
const html =
  readFileSync("dist/index.html", "utf8").split("<!-- Icons")[0] +
  "<style>" +
  css +
  '</style></head><body><div id="root"></div><script type="module">' +
  js +
  "</script><template id=licenses>" +
  readFileSync("public/NOTICE.txt", "utf8")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;") +
  "</template></body></html>";
writeFileSync(process.argv[2] || "HabitX.html", html);
