// Usage: npm run mockup -- <slug> <url> [label]   (output: tools/out/<slug>-mockup.webp)
// Upload the webp as the project cover image in /admin.
// Captures desktop + mobile screenshots, then composes a 16:10 device mockup (webp).
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
import path from 'node:path';

const [slug, url, label] = process.argv.slice(2);
const out = path.resolve(import.meta.dirname, "out");
fs.mkdirSync(out, { recursive: true });
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const host = label || new URL(url).hostname.replace(/^www\./, '');

const browser = await puppeteer.launch({ executablePath: EDGE, headless: true, args: ['--hide-scrollbars', '--no-first-run'] });

async function capture(viewport, ua, file) {
  const page = await browser.newPage();
  if (ua) await page.setUserAgent(ua);
  await page.setViewport(viewport);
  try { await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 }); } catch (e) { console.warn('goto:', e.message); }
  // Trigger lazy-loaded images/animations, then return to top.
  await page.evaluate(async () => {
    for (let y = 0; y < 3000; y += 400) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 150)); }
    window.scrollTo(0, 0);
  });
  // Hide common cookie/chat popups so the hero is visible.
  await page.addStyleTag({ content: `[id*="cookie" i],[class*="cookie" i],[id*="consent" i],[class*="consent" i],iframe[src*="tawk"],#tidio-chat,.crisp-client,[class*="whatsapp" i],[class*="wa-" i],[id*="whatsapp" i],[class*="chat" i]{display:none!important}` }).catch(() => {});
  await new Promise((r) => setTimeout(r, +(process.env.WAIT||2500)));
  await page.screenshot({ path: file, type: 'png' });
  await page.close();
}

const desk = path.join(out, `${slug}-desktop.png`);
const mob = path.join(out, `${slug}-mobile.png`);
await capture({ width: 1440, height: 900, deviceScaleFactor: 1 }, null, desk);
await capture({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1', mob);

const b64 = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
const mock = `<!doctype html><html><head><style>
*{box-sizing:border-box;margin:0}
body{width:1600px;height:1000px;overflow:hidden;font-family:Segoe UI,Arial,sans-serif;
 background:radial-gradient(900px 600px at 18% 12%,#2a4fb8 0%,transparent 60%),radial-gradient(800px 600px at 90% 95%,#1e3a8a 0%,transparent 60%),linear-gradient(135deg,#0a1530,#050b1a);position:relative}
.grid{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.04) 1px,transparent 1px);background-size:56px 56px}
.win{position:absolute;left:90px;top:95px;width:1180px;border-radius:18px;overflow:hidden;background:#0f1a33;
 box-shadow:0 50px 120px -30px rgba(0,0,0,.8),0 0 0 1px rgba(255,255,255,.08)}
.bar{height:46px;display:flex;align-items:center;gap:9px;padding:0 18px;background:#16223f}
.dot{width:12px;height:12px;border-radius:50%}
.url{margin-left:22px;flex:1;max-width:560px;height:28px;border-radius:14px;background:#0b1430;color:#9fb3dd;font-size:14px;display:flex;align-items:center;padding:0 14px;gap:8px}
.win img{display:block;width:1180px;height:737px;object-fit:cover;object-position:top}
.phone{position:absolute;right:110px;bottom:70px;width:300px;height:620px;border-radius:46px;background:#05080f;padding:12px;
 box-shadow:0 50px 100px -20px rgba(0,0,0,.85),0 0 0 2px #2a3550,inset 0 0 0 2px #111a2e}
.phone .scr{width:100%;height:100%;border-radius:36px;overflow:hidden;position:relative;background:#fff}
.phone img{width:100%;height:100%;object-fit:cover;object-position:top;display:block}
.notch{position:absolute;top:10px;left:50%;transform:translateX(-50%);width:96px;height:26px;border-radius:14px;background:#05080f;z-index:2}
</style></head><body><div class="grid"></div>
<div class="win"><div class="bar"><span class="dot" style="background:#ff5f57"></span><span class="dot" style="background:#febc2e"></span><span class="dot" style="background:#28c840"></span>
<div class="url">🔒 ${host}</div></div><img src="${b64(desk)}"></div>
<div class="phone"><div class="scr"><div class="notch"></div><img src="${b64(mob)}"></div></div>
</body></html>`;
const page = await browser.newPage();
await page.setViewport({ width: 1600, height: 1000, deviceScaleFactor: 1.25 });
await page.setContent(mock, { waitUntil: 'load' });
const file = path.join(out, `${slug}-mockup.webp`);
await page.screenshot({ path: file, type: 'webp', quality: 86 });
await browser.close();
console.log(file, fs.statSync(file).size);
