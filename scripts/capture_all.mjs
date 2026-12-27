import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';

const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const docsDir = path.join(process.cwd(), 'docs', 'screenshots');
if (!fs.existsSync(docsDir)) fs.mkdirSync(docsDir, { recursive: true });

function capture(url, filename, windowSize = '1280,850') {
  const out = path.join(docsDir, filename);
  const cacheDir = path.join(process.cwd(), '.chrome-shot-' + path.parse(filename).name);
  spawnSync(chrome, [
    '--headless=old',
    '--no-sandbox',
    '--disable-gpu',
    '--allow-file-access-from-files',
    '--user-data-dir=' + cacheDir,
    '--virtual-time-budget=6000',
    '--run-all-compositor-stages-before-draw',
    '--window-size=' + windowSize,
    '--screenshot=' + out,
    url
  ]);
  try { fs.rmSync(cacheDir, { recursive: true, force: true }); } catch (e) {}
  const sz = fs.existsSync(out) ? fs.statSync(out).size : 0;
  console.log(`Captured ${filename}: ${sz} bytes`);
}

const baseHtml = 'file:///' + path.join(process.cwd(), 'dist', 'index.html').replace(/\\/g, '/');
const authHtml = 'file:///' + path.join(process.cwd(), 'dist', 'capture_helper.html').replace(/\\/g, '/');

capture(baseHtml + '#/', '01_superadmin_lock.png');
capture(authHtml + '#/', '02_superadmin_hub.png');
capture(baseHtml + '#/r/guru-greens/table/1', '03_customer_menu.png');
capture(authHtml + '#/r/guru-greens/admin', '04_admin_pos.png');
capture(baseHtml + '#/r/guru-greens/kitchen', '05_kitchen_kds.png');
