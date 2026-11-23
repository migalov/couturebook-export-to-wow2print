const fs = require('node:fs');
const { chromium } = require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  try {
    const page = await browser.newPage({ ignoreHTTPSErrors: true, viewport: { width: 1440, height: 1000 } });
    // Stop every form submission; this check only exercises local validation.
    await page.addInitScript(() => document.addEventListener('submit', e => e.preventDefault(), true));
    await page.goto('file:///C:/Projects/refactoring/couturebook/new-year.html', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.ny-bitrix .b24-form-control', { timeout: 45000 });
    await page.locator('.ny-bitrix button[type="submit"]').click();
    await page.waitForSelector('.ny-bitrix .b24-form-control-alert-message', { state: 'visible' });
    await page.mouse.move(0, 900);
    await page.locator('.ny-bitrix input').first().blur();
    const cookie = page.getByText('Я согласен', { exact: true });
    if (await cookie.isVisible()) await cookie.click();
    await page.mouse.move(0, 900);
    await page.waitForTimeout(600);
    const results = [];
    for (const width of [1440, 390, 320]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.locator('.ny-bitrix').scrollIntoViewIfNeeded();
      const result = await page.evaluate(() => {
        const root = document.querySelector('.ny-bitrix');
        const messages = [...root.querySelectorAll('.b24-form-control-alert-message')].filter(n => n.getBoundingClientRect().height > 0);
        const colorProbe = document.createElement('span');
        colorProbe.style.color = 'var(--ny-red)'; root.append(colorProbe);
        const accent = getComputedStyle(colorProbe).color; colorProbe.remove();
        return { width: innerWidth, accent, count: messages.length, overflow: document.documentElement.scrollWidth > innerWidth,
          fields: messages.map(n => {
            const s = getComputedStyle(n), input = n.closest('.b24-form-field').querySelector('.b24-form-control');
            const box = n.getBoundingClientRect(), field = input.getBoundingClientRect();
            return { text: n.textContent.trim(), color: s.color, background: s.backgroundColor, border: getComputedStyle(input).borderColor,
              below: box.top >= field.bottom, inside: box.left >= 0 && box.right <= innerWidth, before: getComputedStyle(n, '::before').display };
          }) };
      });
      results.push(result);
      // Isolate the form for evidence: suppress unrelated sticky site chrome only during capture.
      const captureStyle = await page.addStyleTag({ content: 'body * { visibility: hidden !important; } .ny-request, .ny-request * { visibility: visible !important; }' });
      await page.locator('.ny-request').screenshot({ path: `output/ny-validation-${width}.png` });
      await captureStyle.evaluate(n => n.remove());
    }
    // Correcting a required field must clear its error using Bitrix's own validation.
    const name = page.locator('.ny-bitrix [data-ny-field="name"] input');
    await name.fill('Тест');
    await name.blur();
    await page.waitForTimeout(250);
    const corrected = await page.locator('.ny-bitrix [data-ny-field="name"]').evaluate(n => !n.classList.contains('b24-form-control-alert'));
    const report = { results, corrected };
    fs.writeFileSync('output/ny-validation-report.json', JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
    if (!corrected || results.some(r => !r.count || r.overflow || r.fields.some(f => !f.below || !f.inside || f.color !== r.accent || f.background !== 'rgba(0, 0, 0, 0)' || f.border !== r.accent || f.before !== 'none'))) process.exitCode = 1;
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
