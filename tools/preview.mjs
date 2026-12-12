// Render one screen/overlay fragment at 390×844 with headless Chrome and save a PNG.
// usage: node tools/preview.mjs <group> <elementId> [out.png]
//   e.g. node tools/preview.mjs menus scr-home C:/tmp/home.png
// Loads css/base.css + css/<group>.css + fragments/<group>.html, un-hides only <elementId>.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { tmpdir } from "node:os";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const [group, id, outArg] = process.argv.slice(2);
if (!group || !id) { console.error("usage: node tools/preview.mjs <group> <elementId> [out.png]"); process.exit(1); }
const frag = readFileSync(join(root, "fragments", `${group}.html`), "utf8");
const groupCss = existsSync(join(root, "css", `${group}.css`)) ? `<link rel="stylesheet" href="css/${group}.css">` : "";
const html = `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8">
<base href="${pathToFileURL(root + "/").href}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=Nunito:wght@600;700;800&display=swap&subset=vietnamese" rel="stylesheet">
<link rel="stylesheet" href="css/base.css">${groupCss}
<style>body{overflow:hidden;background:#000}#stage{margin:0;box-shadow:none}
.overlay.is-open .pop-body,.overlay.is-open .overlay__scrim{animation:none!important}</style></head>
<body><div id="stage">${frag}</div>
<script>
document.querySelectorAll('#stage > [id]').forEach(el => { el.hidden = el.id !== ${JSON.stringify(id)}; });
const t = document.getElementById(${JSON.stringify(id)});
if (!t) document.body.innerHTML = '<h1 style="color:red">missing #${id}</h1>';
else if (t.classList.contains('overlay')) t.classList.add('is-open');
</script></body></html>`;
const tmp = join(tmpdir(), `nn-preview-${group}-${id}.html`);
writeFileSync(tmp, html);
const out = resolve(outArg || join(tmpdir(), `nn-preview-${group}-${id}.png`));
const chrome = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
execFileSync(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files",
  "--force-device-scale-factor=1", "--window-size=390,844", "--virtual-time-budget=4000", `--screenshot=${out}`, pathToFileURL(tmp).href], { stdio: "ignore" });
console.log(out);
