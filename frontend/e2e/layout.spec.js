import { test, expect } from '@playwright/test';

const PUBLIC_ROUTES = [
  { name: 'home', path: '/' },
  { name: 'basic-info', path: '/page/basic-info' },
  { name: 'history', path: '/page/history' },
  { name: 'personnel', path: '/page/personnel' },
  { name: 'contact', path: '/contact' },
];

async function assertNoHorizontalOverflow(page, label) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    bodyScrollWidth: document.body.scrollWidth,
  }));
  expect(
    metrics.scrollWidth,
    `[${label}] document scrollWidth (${metrics.scrollWidth}) > innerWidth (${metrics.innerWidth})`
  ).toBeLessThanOrEqual(metrics.innerWidth + 1);
  expect(
    metrics.bodyScrollWidth,
    `[${label}] body scrollWidth (${metrics.bodyScrollWidth}) > innerWidth (${metrics.innerWidth})`
  ).toBeLessThanOrEqual(metrics.innerWidth + 1);
}

test.describe('Responsive layout smoke tests', () => {
  for (const route of PUBLIC_ROUTES) {
    test(`${route.name} (${route.path}) has no horizontal overflow or uncaught errors`, async ({ page }) => {
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await page.goto(route.path, { waitUntil: 'networkidle' });
      await page.waitForTimeout(400);

      await assertNoHorizontalOverflow(page, route.name);
      expect(pageErrors, `Uncaught page errors on ${route.path}`).toEqual([]);
    });
  }

  test('post reader modal (/posts/103) fits viewport, does not overflow, and close button is not occluded', async ({ page }, testInfo) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/posts/103', { waitUntil: 'networkidle' });

    const closeBtn = page.getByRole('button', { name: 'Close modal' });
    await expect(closeBtn).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(400);

    await assertNoHorizontalOverflow(page, 'post-103');

    const checkCloseButton = async (stage) => {
      const result = await page.evaluate(() => {
        const btn = document.querySelector('[aria-label="Close modal"]');
        if (!btn) return { ok: false, reason: 'missing button' };
        const rect = btn.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const hit = document.elementFromPoint(cx, cy);
        const inside =
          rect.top >= 0 &&
          rect.left >= 0 &&
          rect.bottom <= window.innerHeight + 1 &&
          rect.right <= window.innerWidth + 1;
        const notOccluded = !!hit && (hit === btn || btn.contains(hit));
        return {
          ok: inside && notOccluded,
          inside,
          notOccluded,
          rect: { top: rect.top, left: rect.left, bottom: rect.bottom, right: rect.right },
          viewport: { width: window.innerWidth, height: window.innerHeight },
          hitTag: hit ? `${hit.tagName}.${String(hit.className).slice(0, 60)}` : 'null',
        };
      });
      expect(result.ok, `[${stage}] Close button check failed: ${JSON.stringify(result)}`).toBe(true);
    };

    // Check initial open state
    await checkCloseButton('initial');

    // Find the modal scroll area and verify no horizontal overflow inside it
    const scrollInfo = await page.evaluate(() => {
      const btn = document.querySelector('[aria-label="Close modal"]');
      const modalCard = btn?.closest('.rounded-t-3xl, .rounded-3xl');
      const scroller = modalCard?.querySelector('.overflow-y-auto') || modalCard;
      if (!scroller) return null;
      return {
        scrollWidth: scroller.scrollWidth,
        clientWidth: scroller.clientWidth,
        scrollHeight: scroller.scrollHeight,
        clientHeight: scroller.clientHeight,
      };
    });

    expect(scrollInfo, 'Modal scroll container not found').not.toBeNull();
    expect(
      scrollInfo.scrollWidth,
      `Modal content scrollWidth (${scrollInfo.scrollWidth}) > clientWidth (${scrollInfo.clientWidth})`
    ).toBeLessThanOrEqual(scrollInfo.clientWidth + 1);

    // Raw Facebook URL slug must not appear as visible text
    const bodyText = await page.evaluate(() => document.body.innerText);
    expect(bodyText).not.toContain('pfbid0Dv5ScF11i83myhhVQ9SHbutpzamAXZgsdPBBau3c5RBQRS7gaydtWHBjmRYN1Pusl');

    // On mobile, scroll down inside the modal and confirm the close button stays visible & unoccluded
    if (testInfo.project.name === 'mobile') {
      await page.evaluate(() => {
        const btn = document.querySelector('[aria-label="Close modal"]');
        const modalCard = btn?.closest('.rounded-t-3xl, .rounded-3xl');
        const scroller = modalCard?.querySelector('.overflow-y-auto');
        if (scroller) scroller.scrollTop = Math.min(600, scroller.scrollHeight);
      });
      await page.waitForTimeout(200);
      await checkCloseButton('after-scroll');
    }

    expect(pageErrors, 'Uncaught page errors on /posts/103').toEqual([]);
  });
});
