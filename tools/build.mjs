// Assemble index.html from the screen fragments.  usage: node tools/build.mjs
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const GROUPS = ["menus", "play", "results", "tutorials", "rewards", "meta", "system"];
const SCRIPTS = ["data", "state", "audio", "ui", "game", "main"];

const present = GROUPS.filter(g => existsSync(join(root, "fragments", `${g}.html`)));
const css = present.filter(g => existsSync(join(root, "css", `${g}.css`))).map(g => `  <link rel="stylesheet" href="css/${g}.css">`).join("\n");
const body = present.map(g => `<!-- ===== ${g} ===== -->\n` + readFileSync(join(root, "fragments", `${g}.html`), "utf8").trim()).join("\n\n");
const js = SCRIPTS.map(s => `  <script src="js/${s}.js"></script>`).join("\n");

const html = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">
  <meta name="theme-color" content="#2d1b69">
  <title>Núng Nính · Quầy thạch đêm</title>
  <meta name="description" content="Núng Nính — xếp thạch vào khay 8×8, đầy hàng hoặc cột thì thạch nổ tung. Game giải đố xếp khối chơi theo màn.">
  <link rel="icon" href="assets/art/appicon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=Nunito:wght@600;700;800&display=swap&subset=vietnamese" rel="stylesheet">
  <link rel="stylesheet" href="css/base.css">
${css}
</head>
<body>
<div id="viewport">
<div id="stage">
${body}
</div>
</div>
${js}
</body>
</html>
`;
writeFileSync(join(root, "index.html"), html);
console.log("index.html built from:", present.join(", "));
