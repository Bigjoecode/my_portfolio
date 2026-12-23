// Build a 16:10 device mockup from your own screenshots (no live site needed).
// npm run mockup:images -- phones out.webp shot1.png shot2.png shot3.png
// npm run mockup:images -- window out.webp app.png "Window title"
// npm run mockup:images -- stack  out.webp back.png front.png "site.com"
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const [mode, out, ...rest] = process.argv.slice(2);
const uri = (f) => `data:image/${f.endsWith('.png') ? 'png' : f.endsWith('.webp') ? 'webp' : 'jpeg'};base64,` + fs.readFileSync(f).toString('base64');
const bg = `background:radial-gradient(900px 600px at 18% 12%,#2a4fb8 0%,transparent 60%),radial-gradient(800px 600px at 90% 95%,#1e3a8a 0%,transparent 60%),linear-gradient(135deg,#0a1530,#050b1a);`;
const grid = `<div style="position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.04) 1px,transparent 1px);background-size:56px 56px"></div>`;
let body;
if (mode === 'phones') {
  const ph = (f, x, y, r, s) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${300 * s}px;height:${650 * s}px;transform:rotate(${r}deg);border-radius:${46 * s}px;background:#05080f;padding:${12 * s}px;box-shadow:0 60px 110px -20px rgba(0,0,0,.85),0 0 0 2px #2a3550">
    <div style="width:100%;height:100%;border-radius:${36 * s}px;overflow:hidden;background:#000"><img src="${uri(f)}" style="width:100%;height:100%;object-fit:cover;object-position:top;display:block"></div></div>`;
  const [a, b, c] = rest;
  body = ph(c, 250, 205, -7, 0.95) + ph(b, 1060, 205, 7, 0.95) + ph(a, 640, 120, 0, 1.17);
} else if (mode === 'stack') {
  const [back, front, title] = rest;
  const win = (f, x, y, w, h, t, z) => `<div style="position:absolute;left:${x}px;top:${y}px;width:${w}px;border-radius:14px;overflow:hidden;background:#fff;z-index:${z};box-shadow:0 50px 120px -30px rgba(0,0,0,.85),0 0 0 1px rgba(255,255,255,.12)">
   <div style="height:38px;display:flex;align-items:center;gap:8px;padding:0 14px;background:#16223f;color:#9fb3dd;font:13px Segoe UI"><span style="width:11px;height:11px;border-radius:50%;background:#ff5f57"></span><span style="width:11px;height:11px;border-radius:50%;background:#febc2e"></span><span style="width:11px;height:11px;border-radius:50%;background:#28c840"></span><span style="margin-left:14px">${t}</span></div>
   <img src="${uri(f)}" style="display:block;width:${w}px;height:${h}px;object-fit:cover;object-position:top left"></div>`;
  body = win(back, 70, 70, 1040, 605, title + '/admin', 1) + win(front, 470, 300, 1060, 616, title + '/admin/agent', 2);
} else {
  const [f, title] = rest;
  body = `<div style="position:absolute;left:110px;top:105px;width:1380px;border-radius:16px;overflow:hidden;background:#0f1a33;box-shadow:0 50px 120px -30px rgba(0,0,0,.8),0 0 0 1px rgba(255,255,255,.1)">
   <div style="height:42px;display:flex;align-items:center;gap:9px;padding:0 16px;background:#16223f;color:#9fb3dd;font:14px Segoe UI">
   <span style="width:12px;height:12px;border-radius:50%;background:#ff5f57"></span><span style="width:12px;height:12px;border-radius:50%;background:#febc2e"></span><span style="width:12px;height:12px;border-radius:50%;background:#28c840"></span>
   <span style="margin-left:14px">${title || ''}</span></div>
   <img src="${uri(f)}" style="display:block;width:1380px;height:748px;object-fit:cover;object-position:top left"></div>`;
}
const b = await puppeteer.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
const p = await b.newPage();
await p.setViewport({ width: 1600, height: 1000, deviceScaleFactor: 1.25 });
await p.setContent(`<!doctype html><body style="margin:0;width:1600px;height:1000px;overflow:hidden;position:relative;${bg}">${grid}${body}</body>`, { waitUntil: 'load' });
await p.screenshot({ path: out, type: 'webp', quality: 88 });
await b.close();
console.log(out, fs.statSync(out).size);
