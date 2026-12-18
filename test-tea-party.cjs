const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

  // Listen for console messages
  page.on('console', msg => console.log('CONSOLE:', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('PAGE ERROR:', err.message));

  await page.goto('http://127.0.0.1:5173/?q=high&fx=1', { waitUntil: 'networkidle', timeout: 60000 });

  // Wait for canvas to be ready
  await page.waitForSelector('canvas', { timeout: 30000 });

  // Wait for fonts to load
  await page.evaluate(async () => {
    await document.fonts.ready;
  });

  // Additional wait for Three.js scene
  await page.waitForTimeout(5000);

  // Check for Havva label
  const havvaLabel = await page.$eval('div:has-text("HAVVA")', el => el.textContent).catch(() => null);
  console.log('HAVVA label:', havvaLabel);

  // Check for bouquet button
  const bouquetBtn = await page.$('button.bouquet-toggle');
  console.log('Bouquet button exists:', !!bouquetBtn);

  // Check tea party state via store - use evaluate to access Zustand store directly
  const state = await page.evaluate(() => {
    // The store is created with create() from zustand
    // We need to access it via the hook or the module
    // Since useValley is exported, we can try to get the state from the React fiber
    let foundState = null;

    // Try to find the store via React DevTools fiber
    const root = document.querySelector('#root');
    if (root) {
      const fiber = root._reactRootContainer?._internalRoot?.current?.child;
      function traverse(f) {
        while (f) {
          if (f.memoizedState && f.memoizedState.teasBrewed !== undefined) {
            foundState = f.memoizedState;
            return true;
          }
          if (f.child && traverse(f.child)) return true;
          f = f.sibling;
        }
        return false;
      }
      traverse(fiber);
    }

    // Alternative: check if there's a global reference
    if (!foundState && window.__VALLEY_STORE__) {
      foundState = window.__VALLEY_STORE__.getState();
    }

    return foundState;
  });
  console.log('Store state from fiber:', state);

  // Also try to access store via module
  const storeState = await page.evaluate(async () => {
    // Try importing the store module
    try {
      const mod = await import('/src/store.js');
      if (mod.useValley) {
        return mod.useValley.getState();
      }
    } catch (e) {
      console.log('Import failed:', e.message);
    }
    return null;
  });
  console.log('Store state from import:', storeState);

  // Check what's in the bouquet card without clicking
  const bouquetCard = await page.$('.bouquet-card');
  console.log('Bouquet card exists (before click):', !!bouquetCard);

  // Check for floating tea party button
  const floatingBtn = await page.$('.floating-tea-party-btn');
  console.log('Floating tea party button exists:', !!floatingBtn);

  // Check flower heads
  const flowerHeads = await page.evaluate(() => window.live?.flowerHeads?.length || 0);
  console.log('Flower heads count:', flowerHeads);

  console.log('All checks completed!');

  await browser.close();
})();