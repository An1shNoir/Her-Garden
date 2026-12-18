const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });

  page.on('console', msg => console.log('[BROWSER]', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('[PAGE ERROR]', err.message));

  const url = 'http://127.0.0.1:5173/?q=low&fx=0&p=0.64';
  console.log('Navigating to:', url);

  await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
  await page.waitForSelector('canvas', { timeout: 15000 });
  await page.waitForTimeout(3000);

  await page.screenshot({ path: 'havva-highpoly-064.png', fullPage: true, timeout: 60000 });
  console.log('Screenshot saved: havva-highpoly-064.png');

  await browser.close();
})();