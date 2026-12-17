import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const packages = [
  "react",
  "react-dom",
  "scheduler",
  "lucide-react",
  "canvas-confetti",
  "motion",
  "motion-dom",
  "motion-utils",
  "framer-motion",
  "zustand",
  "ical.js",
  "@fontsource-variable/dm-sans",
  "@fontsource/caveat",
  "@fontsource/fraunces",
  "tesseract.js",
  "tesseract.js-core",
  "@capacitor/core",
  "@capacitor/haptics",
  "@capacitor/local-notifications",
  "@supabase/supabase-js",
];
const notices = [];
for (const name of packages) {
  const dir = "node_modules/" + name + "/";
  const file = readdirSync(dir).find((n) =>
    /^licen[sc]e(\.txt|\.md)?$/i.test(n),
  );
  if (file) notices.push(name + "\n" + readFileSync(dir + file, "utf8"));
}
writeFileSync("public/NOTICE.txt", notices.join("\n\n"));
