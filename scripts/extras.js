import { mkdirSync, copyFileSync } from "node:fs";
mkdirSync("public/scan", { recursive: true });
for (const [lib, name] of [
  ["tesseract.js/dist/tesseract.min.js", "reader.js"],
  ["tesseract.js/dist/worker.min.js", "worker.js"],
  ["tesseract.js/dist/worker.min.js.LICENSE.txt", "worker.LICENSE.txt"],
  ["tesseract.js/dist/tesseract.min.js.LICENSE.txt", "reader.LICENSE.txt"],
  ["tesseract.js-core/tesseract-core-lstm.wasm.js", "engine.wasm.js"],
  [
    "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
    "eng.traineddata.gz",
  ],
])
  copyFileSync("node_modules/" + lib, "public/scan/" + name);
