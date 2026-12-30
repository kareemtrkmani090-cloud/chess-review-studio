import { copyFile, mkdir, readdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve, basename } from "node:path";

const source = resolve("node_modules/stockfish/bin");
const target = resolve("public/engine");

await mkdir(target, { recursive: true });

if (!existsSync(source)) {
  throw new Error(`Stockfish package directory not found: ${source}`);
}

const entries = await readdir(source);
const js = entries.filter(n => /^stockfish-19-lite-single\.js$/i.test(n));

if (!js.length) {
  throw new Error(`Stockfish engine not found. Files: ${entries.join(", ")}`);
}

const jsFile = js[0];
const stem = jsFile.replace(/\.js$/i, "");
const wasmFile = entries.find(n => n.toLowerCase() === `${stem}.wasm`.toLowerCase());

if (!wasmFile) {
  throw new Error(`Matching WASM file for ${jsFile} not found.`);
}

await copyFile(resolve(source, jsFile), resolve(target, jsFile));
await copyFile(resolve(source, wasmFile), resolve(target, wasmFile));

const licenseCandidates = [
  resolve("node_modules/stockfish/Copying.txt"),
  resolve("node_modules/stockfish/bin/Copying.txt")
];

for (const license of licenseCandidates) {
  if (existsSync(license)) {
    await copyFile(license, resolve(target, "Copying.txt"));
    break;
  }
}

await writeFile(
  resolve(target, "engine-manifest.json"),
  JSON.stringify({
    js: basename(jsFile),
    wasm: basename(wasmFile),
    version: "19.0.2",
    flavor: "lite-single"
  }, null, 2)
);

console.log(`Prepared Stockfish 19.0.2: ${jsFile} + ${wasmFile}`);
