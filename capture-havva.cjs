const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });

  // Enable console logging
  page.on('console', msg => console.log('[BROWSER]', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('[PAGE ERROR]', err.message));

  // Navigate to the dev server at tea party position
  // p=0.57 is close to the tea party (routeT=0.64)
  const url = 'http://127.0.0.1:5173/?q=low&fx=0&p=0.57';
  console.log('Navigating to:', url);

  await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });

  // Wait for canvas to be ready and scene to render
  await page.waitForSelector('canvas', { timeout: 15000 });
  await page.waitForTimeout(3000); // Let scene settle

  // Take screenshot
  await page.screenshot({ path: 'havva-highpoly.png', fullPage: true });
  console.log('Screenshot saved: havva-highpoly.png');

  // Also check for HAVVA label
  const label = await page.$eval('div', els => els.map(e => e.textContent).find(t => t?.includes('HAVVA'))).catch(() => null);
  console.log('HAVVA label found:', label ? 'YES' : 'NO');

  await browser.close();
})();