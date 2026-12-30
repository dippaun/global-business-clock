import { build } from "esbuild";
import { cpSync, mkdirSync, rmSync, existsSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const testOrigins = process.env.GBC_TEST_ORIGINS
  ? process.env.GBC_TEST_ORIGINS.split(",").map((item) => item.trim()).filter(Boolean)
  : [];
const out = join(root, testOrigins.length ? "extension-dist-test" : "extension-dist");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const define = {
  __GBC_TEST_ORIGINS__: JSON.stringify(testOrigins),
};

await build({
  entryPoints: [join(root, "extension/background.ts")],
  bundle: true,
  outfile: join(out, "background.js"),
  format: "esm",
  target: "chrome120",
  define,
});

await build({
  entryPoints: [join(root, "extension/content.ts")],
  bundle: true,
  outfile: join(out, "content.js"),
  format: "iife",
  target: "chrome120",
  define,
});

await build({
  entryPoints: [join(root, "extension/popup.ts")],
  bundle: true,
  outfile: join(out, "popup.js"),
  format: "iife",
  target: "chrome120",
  define,
});

cpSync(join(root, "extension/manifest.json"), join(out, "manifest.json"));
cpSync(join(root, "extension/popup.html"), join(out, "popup.html"));

for (const size of [16, 48, 128]) {
  const src = join(root, "public", `icon-${size}.png`);
  if (existsSync(src)) cpSync(src, join(out, `icon-${size}.png`));
}

if (testOrigins.length) {
  writeFileSync(join(out, "README.txt"), "Test-only extension. Do not ship.\n");
  console.log("Packed test extension to", out);
  process.exit(0);
}

const zipPath = join(root, "public", "extension.zip");
rmSync(zipPath, { force: true });
execFileSync("python3", ["-c", `
import zipfile, os
root = ${JSON.stringify(out)}
zip_path = ${JSON.stringify(zipPath)}
with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as z:
    for dirpath, _, files in os.walk(root):
        for name in files:
            full = os.path.join(dirpath, name)
            z.write(full, os.path.relpath(full, root))
`], { stdio: "inherit" });

const distZip = join(root, "dist", "extension.zip");
if (existsSync(join(root, "dist"))) {
  cpSync(zipPath, distZip);
}

writeFileSync(join(out, "README.txt"), "Load this folder unpacked in chrome://extensions.\n");
console.log("Packed extension to", zipPath);
