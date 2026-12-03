import { test, expect } from './fixtures';
import { mapWith, node } from './helpers';

// Section 3.1/3.2 routes: every navigation item works; Home, history, reference and challenges.

test('every navigation link resolves to a working page', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  const nav = page.getByRole('complementary', { name: 'Main navigation' });
  const hrefs = await nav
    .getByRole('link')
    .evaluateAll((links) => links.map((l) => (l as HTMLAnchorElement).getAttribute('href')!));
  expect(hrefs).toEqual(['/', '/learn', '/learn/challenges', '/reference', '/editor']);
  for (const href of hrefs.filter((h) => h !== '/editor')) {
    const res = await page.goto(href);
    expect(res?.status(), href).toBeLessThan(400);
    await expect(page.locator('main h1').first()).toBeVisible();
    await page.waitForLoadState('networkidle');
  }
});

test('Maps editor opens straight on a canvas: a blank map first, then the latest one', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Maps editor', exact: true }).click();
  await page.waitForURL(/\/maps\/map_/);
  const first = page.url();
  await expect(page.getByRole('group', { name: 'Wardley map canvas' })).toBeVisible();

  await page.goto('/');
  await page.getByRole('link', { name: 'Maps editor', exact: true }).click();
  await page.waitForURL(/\/maps\/map_/);
  expect(page.url()).toBe(first); // reopens the same map instead of making another
  await expect(page.getByRole('link', { name: 'Maps editor', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
});

test('retired pages redirect to Home', async ({ page }) => {
  for (const path of ['/maps', '/settings', '/help', '/scenarios']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: 'Home', level: 1 })).toBeVisible();
  }
});

test('version history: preview and restore as a new version', async ({ page }) => {
  const url = await mapWith(page);
  await page.getByRole('button', { name: 'Save version' }).click();
  await page.getByLabel('What changed? (optional)').fill('First draft');
  await page
    .getByRole('dialog', { name: 'Save version' })
    .getByRole('button', { name: 'Save version' })
    .click();
  await expect(page.getByText(/Revision \d+ saved/).first()).toBeVisible();

  await node(page, 'Power').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Delete');
  await page.getByRole('button', { name: 'Save version' }).click();
  await page
    .getByRole('dialog', { name: 'Save version' })
    .getByRole('button', { name: 'Save version' })
    .click();
  await expect(page.getByText(/Revision \d+ saved/).first()).toBeVisible();

  await page.getByRole('button', { name: 'Version history' }).click();
  await page.waitForURL(/\/history$/);
  const table = page.getByRole('table');
  await expect(table).toContainText('First draft');
  await page.getByRole('button', { name: /Preview revision 2/ }).click();
  await expect(page.getByRole('img', { name: 'Map at revision 2' })).toContainText('Power');
  await page.getByRole('button', { name: /Restore as new version from revision 2/ }).click();
  await page.waitForURL(url);
  await expect(node(page, 'Power')).toBeVisible();

  await page.goto(`${url}/history`);
  await expect(page.getByRole('row')).toHaveCount(4); // header + 3 versions: history never rewritten
  await expect(page.getByRole('table')).toContainText('Restored from revision 2');
});

test('home: delete one map, clear all maps, theme button', async ({ page }) => {
  await mapWith(page);
  await page.goto('/maps/new');
  await page.waitForURL(/\/maps\/map_/);
  await page.goto('/');
  await expect(page.getByRole('listitem').filter({ hasText: 'Tea Shop' })).toHaveCount(1);
  await expect(page.getByRole('heading', { name: /Recent maps/ })).toContainText('2');

  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Delete Untitled Map' }).click();
  await expect(page.getByRole('heading', { name: /Recent maps/ })).toContainText('1');

  await page.getByRole('button', { name: 'Clear projects…' }).click();
  await page.getByRole('button', { name: 'Yes, clear all' }).click();
  await expect(page.getByText('No maps yet')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Tea Shop')).toHaveCount(0); // cleared maps do not come back

  const theme = page.getByRole('button', { name: /^Theme:/ });
  await theme.click();
  const after = await page.locator('html').getAttribute('data-theme');
  expect(['light', 'dark']).toContain(after);
});

test('reference lists catalogs with cautions and attribution', async ({ page }) => {
  await page.goto('/reference#gameplay');
  await expect(page.getByRole('heading', { name: 'Gameplay', level: 2 })).toBeVisible();
  await expect(page.getByRole('note').filter({ hasText: 'competition law' }).first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Sources and licence' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'CC BY-SA 4.0' })).toHaveAttribute(
    'href',
    'https://creativecommons.org/licenses/by-sa/4.0/',
  );
});

test('challenges index opens a module straight on its challenge', async ({ page }) => {
  await page.goto('/learn/challenges');
  await page.getByRole('link', { name: 'Open challenge: Read and annotate a map' }).click();
  await page.waitForURL(/reading-complete-map\?tab=challenge/);
  await expect(page.getByRole('region', { name: 'Practice map editor' })).toBeVisible();
});
