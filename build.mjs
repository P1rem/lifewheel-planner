// Build script: bundles src/style.css, src/js/*.js and SETUP_PROMPT.txt into a single planner.html.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const read = p => readFileSync(join(root, p), "utf8");

const promptText = read("SETUP_PROMPT.txt");
const escapedPrompt = promptText
  .replace(/\\/g, "\\\\")
  .replace(/`/g, "\\`")
  .replace(/\$\{/g, "\\${");

const css = read("src/style.css");
const jsDir = join(root, "src/js");
const files = readdirSync(jsDir).filter(f => f.endsWith(".js")).sort();
let js = "/* Embedded setup prompt (identical to SETUP_PROMPT.txt) */\nconst SETUP_PROMPT = `" + escapedPrompt + "`;\n\n";
for (const f of files) {
  js += "\n/* ===== " + f + " ===== */\n" + read("src/js/" + f) + "\n";
}
js += "\nwindow.__SETUP_PROMPT = SETUP_PROMPT;\n";

const shell = read("src/shell.html");
const html = shell
  .replace("/*__CSS__*/", () => css)
  .replace("/*__JS__*/", () => js);
writeFileSync(join(root, "planner.html"), html, "utf8");
console.log("Built planner.html (" + (html.length / 1024).toFixed(1) + " KB) from " + files.length + " JS modules.");
