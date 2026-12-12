// Minimal Chrome DevTools Protocol driver for testing the game (no dependencies).
// import { launch } from "./cdp.mjs"; const b = await launch("index.html?frame"); await b.drag(x1,y1,x2,y2); await b.shot("a.png"); await b.close();
import { spawn } from "node:child_process";
import { existsSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { tmpdir } from "node:os";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const chromePath = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function launch(page = "index.html?frame", { width = 500, height = 844 } = {}) {
  const port = 9300 + Math.floor(Math.random() * 500);
  const profile = mkdtempSync(join(tmpdir(), "nn-cdp-"));
  const proc = spawn(chromePath, [`--remote-debugging-port=${port}`, "--headless=new", "--disable-gpu", "--hide-scrollbars",
    "--allow-file-access-from-files", "--force-device-scale-factor=1", "--autoplay-policy=no-user-gesture-required",
    `--user-data-dir=${profile}`, `--window-size=${width},${height}`, "about:blank"], { stdio: "ignore" });
  let targets;
  for (let i = 0; i < 50; i++) {
    try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (targets.some(t => t.type === "page")) break; } catch {}
    await sleep(150);
  }
  const ws = new WebSocket(targets.find(t => t.type === "page").webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener("open", r, { once: true }));
  let id = 0; const pending = new Map(); const logs = [];
  ws.addEventListener("message", ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); }
    if (m.method === "Runtime.consoleAPICalled") logs.push(m.params.type + ": " + m.params.args.map(a => a.value ?? a.description).join(" "));
    if (m.method === "Runtime.exceptionThrown") logs.push("EXCEPTION: " + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
  });
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  await send("Runtime.enable"); await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
  const url = pathToFileURL(join(root, page.split("?")[0])).href + (page.includes("?") ? "?" + page.split("?")[1] : "");
  await send("Page.navigate", { url });
  await sleep(1500);

  const api = {
    send, logs, sleep,
    async eval(expr) {
      const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    },
    async mouse(type, x, y, buttons = 1) {
      await send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" ? 0 : buttons, clickCount: 1, pointerType: "mouse" });
    },
    async click(x, y) { await api.mouse("mouseMoved", x, y, 0); await api.mouse("mousePressed", x, y); await sleep(40); await api.mouse("mouseReleased", x, y); await sleep(120); },
    async drag(x1, y1, x2, y2, steps = 12) {
      await api.mouse("mouseMoved", x1, y1, 0); await api.mouse("mousePressed", x1, y1);
      for (let i = 1; i <= steps; i++) { await api.mouse("mouseMoved", x1 + (x2 - x1) * i / steps, y1 + (y2 - y1) * i / steps); await sleep(16); }
      await sleep(60); await api.mouse("mouseReleased", x2, y2); await sleep(100);
    },
    async shot(file) {
      const r = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: 390, height: 844, scale: 1 } });
      writeFileSync(file, Buffer.from(r.data, "base64")); return file;
    },
    async close() { try { await send("Browser.close"); } catch {} ws.close(); await sleep(300); try { proc.kill(); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} },
  };
  return api;
}
