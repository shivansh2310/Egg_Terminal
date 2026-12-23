import { test, expect } from '@playwright/test';

test('dashboard dates, chart, search, export and saved markets', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page.locator('main canvas').first()).toBeVisible();
  await page.getByRole('button', { name: '5Y' }).click();
  await expect(page.locator('.quote small')).toHaveText(/since/);
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export CSV' }).click();
  expect((await downloaded).suggestedFilename()).toContain('necc-');
  await page.getByLabel('Filter cities').fill('Namakkal');
  await page.getByLabel('Watch Namakkal').click();
  await page.reload();
  await page.locator('nav').getByText('Watchlist').click();
  await expect(page.locator('tbody')).toContainText('Namakkal');
  await page.keyboard.press('Control+k');
  await page.getByLabel('Market name').fill('Bhopal');
  await page.keyboard.press('Enter');
  await expect(page.locator('main h2').first()).toContainText('PREVAILING');
  await expect(page.locator('main canvas').first()).toBeVisible();
});

test('analytics pages load with no uncaught browser errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const route of [
    'map',
    'national-index',
    'volatility',
    'spreads',
    'correlations',
    'forecasts',
    'network',
    'market-stress',
    'research-lab',
  ]) {
    await page.goto('/' + route);
    await expect(page.locator('main canvas').first(), route).toBeVisible();
    await expect(page.locator('.loading')).toHaveCount(0);
    await expect(page.locator('main [role=alert]')).toHaveCount(0);
    if (route === 'market-stress') {
      const value = await page.locator('.stat strong').first().innerText();
      expect(parseFloat(value)).toBeLessThanOrEqual(100);
    }
  }
  await page.getByRole('button', { name: 'Cointegration' }).click();
  await expect(page.locator('.stat').first()).toContainText('Engle');
  await page.getByRole('button', { name: 'Structural breaks' }).click();
  await expect(page.locator('main h2')).toContainText('Shifts');
  await page.getByRole('button', { name: 'Volatility regimes' }).click();
  await expect(page.locator('main canvas').first()).toBeVisible();
  expect(errors).toEqual([]);
});

test('small screen navigation and estimate mode', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 810 });
  await page.goto('/dashboard');
  await expect(page.locator('tbody tr').first()).toBeVisible();
  await page.getByLabel('Price series').selectOption('estimated');
  await expect(page.locator('main h1')).toHaveText('Market overview');
  await page.getByLabel('Open navigation').click();
  await page.locator('nav').getByText('Data quality').click();
  await expect(page.locator('tbody tr').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test('warns on an old report and a failed refresh', async ({ page }) => {
  await page.route('**/analytics/dashboard?*', async (route) => {
    const response = await route.fetch();
    const data = await response.json();
    data.latest.date = '2020-01-01';
    await route.fulfill({ response, json: data });
  });
  await page.route('**/health?*', async (route) => {
    await route.fulfill({
      json: { last_refresh_failed: true, last_refreshed: '2020-01-01T12:00:00+05:30' },
    });
  });
  await page.goto('/quality');
  await expect(page.locator('main')).toContainText('The latest available report is dated');
  await expect(page.locator('main [role=alert]')).toContainText('The last refresh failed');
});
