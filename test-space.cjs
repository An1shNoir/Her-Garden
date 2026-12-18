const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  
  // Navigate and wait for app to load
  await page.goto('http://127.0.0.1:5173/?q=low&fx=0', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(5000);
  
  // Check for console errors
  page.on('console', msg => console.log('CONSOLE:', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('PAGE ERROR:', err.message));
  
  // Set up tea party progression via store
  await page.evaluate(() => {
    const store = window.__VALLEY_STORE__ || (window.useValley && window.useValley.getState());
    if (store) {
      store.set({ teasBrewed: 2, atTeaParty: false, drankTeaAtParty: false, spaceTransition: 0 });
    }
  });
  
  await page.waitForTimeout(1000);
  
  // Click "Attend Tea Party" button
  const attendBtn = page.locator('button:has-text("Attend Tea Party")');
  if (await attendBtn.count() > 0) {
    await attendBtn.click();
    await page.waitForTimeout(1000);
  }
  
  // Drink tea via store
  await page.evaluate(() => {
    const store = window.__VALLEY_STORE__ || (window.useValley && window.useValley.getState());
    if (store) {
      store.drinkTeaAtParty();
    }
  });
  
  // Wait for space transition
  await page.waitForTimeout(12000);
  
  // Take screenshot without waiting for fonts
  await page.screenshot({ path: 'space-skybox.png', fullPage: true, timeout: 60000, omitBackground: false });
  console.log('Screenshot saved');
  
  await browser.close();
})();
