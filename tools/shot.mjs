// Screenshot the built index.html at 390×844.  usage: node tools/shot.mjs <out.png> [query] [waitMs]
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const [out, query = "", waitMs = "3000"] = process.argv.slice(2);
const chrome = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
const url = pathToFileURL(join(root, "index.html")).href + "?frame" + (query ? "&" + query : "");
execFileSync(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files", "--force-device-scale-factor=1",
  "--window-size=390,844", `--virtual-time-budget=${waitMs}`, `--screenshot=${resolve(out)}`, url], { stdio: "ignore" });
console.log(resolve(out));
