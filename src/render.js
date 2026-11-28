import { existsSync } from 'node:fs';
import { readdir, unlink } from 'node:fs/promises';
import path from 'node:path';
import { slideHtml, WIDTH, HEIGHT } from './template.js';
import { loadCard, slideFileName } from './card.js';

const BROWSER_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
];

export function findBrowser() {
  if (process.env.BROWSER_PATH) return process.env.BROWSER_PATH;
  const found = BROWSER_CANDIDATES.find((p) => existsSync(p));
  if (!found) throw new Error('Chrome/Edge를 찾지 못했습니다. .env에 BROWSER_PATH를 지정하세요.');
  return found;
}

// cards/<slug>/card.json → cards/<slug>/01.jpg, 02.jpg ...
export async function renderCard(dir) {
  const card = await loadCard(dir);
  const { default: puppeteer } = await import('puppeteer-core');

  // 이전 렌더 결과 제거 (슬라이드 수가 줄었을 때 남는 파일 방지)
  for (const f of await readdir(dir)) {
    if (/^\d{2}\.jpg$/.test(f)) await unlink(path.join(dir, f));
  }

  const browser = await puppeteer.launch({ executablePath: findBrowser(), headless: true });
  const files = [];
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: 1 });
    const total = card.slides.length;
    for (let i = 0; i < total; i++) {
      await page.setContent(slideHtml(card, card.slides[i], i, total), { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      const out = path.join(dir, slideFileName(i));
      // Instagram API는 JPEG만 지원
      await page.screenshot({ path: out, type: 'jpeg', quality: 92 });
      files.push(out);
    }
  } finally {
    await browser.close();
  }
  return files;
}
