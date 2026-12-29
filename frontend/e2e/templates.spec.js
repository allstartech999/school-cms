import { test, expect } from '@playwright/test';

const TEMPLATES = [
  'modern-glass',
  'classic-prestige',
  'science-minimal',
  'storytelling',
];

async function mockTemplateAndAnnouncement(page, templateId, { forceAnnouncement = false } = {}) {
  await page.route('**/api/v1/settings', async (route) => {
    if (route.request().method() !== 'GET') {
      await route.continue();
      return;
    }
    const response = await route.fetch();
    const json = await response.json();
    const patched = {
      ...json,
      site_template: templateId,
    };
    await route.fulfill({
      status: response.status(),
      contentType: 'application/json',
      body: JSON.stringify(patched),
    });
  });

  await page.route('**/api/v1/homepage', async (route) => {
    if (route.request().method() !== 'GET') {
      await route.continue();
      return;
    }
    const response = await route.fetch();
    const json = await response.json();
    const patched = {
      ...json,
      // Disable splash overlay during automated geometry/occlusion checks
      intro_animation: 'none',
      ...(forceAnnouncement
        ? {
            show_ticker: true,
            announcement: json?.announcement?.trim()
              ? json.announcement
              : 'ประกาศทดสอบการแสดงผลแถบข่าวด่วนสำหรับตรวจสอบการไม่ซ้อนทับกับเมนูด้านบน',
          }
        : {}),
    };
    await route.fulfill({
      status: response.status(),
      contentType: 'application/json',
      body: JSON.stringify(patched),
    });
  });
}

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

test.describe('Multi-template visual layout checks', () => {
  for (const templateId of TEMPLATES) {
    test(`template "${templateId}" renders cleanly without overlap or overflow`, async ({ page }, testInfo) => {
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await mockTemplateAndAnnouncement(page, templateId, {
        forceAnnouncement: true,
      });

      await page.goto('/', { waitUntil: 'networkidle' });
      await page.waitForTimeout(450);

      // 1. Confirm data-template applied on <html>
      const appliedTemplate = await page.evaluate(() =>
        document.documentElement.getAttribute('data-template')
      );
      expect(appliedTemplate, `Expected data-template="${templateId}"`).toBe(templateId);

      // 2. Zero uncaught page errors
      expect(pageErrors, `Uncaught page errors on template ${templateId}`).toEqual([]);

      // 3. Zero horizontal overflow
      await assertNoHorizontalOverflow(page, templateId);

      // 4. Header vs AnnouncementTicker non-overlap
      const tickerOverlap = await page.evaluate(() => {
        const header = document.querySelector('header');
        const ticker = document.querySelector('[data-testid="announcement-ticker"]');
        if (!header || !ticker) return { present: false, ok: true };
        const hRect = header.getBoundingClientRect();
        const tRect = ticker.getBoundingClientRect();
        return {
          present: true,
          ok: tRect.top >= hRect.bottom - 1,
          headerBottom: hRect.bottom,
          tickerTop: tRect.top,
        };
      });
      expect(
        tickerOverlap.ok,
        `[${templateId}] AnnouncementTicker overlaps header: ${JSON.stringify(tickerOverlap)}`
      ).toBe(true);

      // 5. Header vs Hero <h1> non-overlap
      const h1Check = await page.evaluate(() => {
        const header = document.querySelector('header');
        const h1 = document.querySelector('main h1');
        if (!header || !h1) return { ok: true, skipped: true };
        const hRect = header.getBoundingClientRect();
        const tRect = h1.getBoundingClientRect();
        return {
          ok: tRect.top >= hRect.bottom - 1,
          headerBottom: hRect.bottom,
          h1Top: tRect.top,
          h1Text: h1.textContent?.trim().slice(0, 40),
        };
      });
      expect(
        h1Check.ok,
        `[${templateId}] Hero <h1> overlaps header: ${JSON.stringify(h1Check)}`
      ).toBe(true);

      // 6. Desktop header nav items: single-line, within header, no logo overlap
      if (testInfo.project.name === 'desktop') {
        const navCheck = await page.evaluate(() => {
          const header = document.querySelector('header');
          const nav = header?.querySelector('nav');
          if (!header || !nav) return { ok: true, issues: [] };
          const hRect = header.getBoundingClientRect();
          const logoEl = header.querySelector('img')?.closest('div.flex');
          const logoRect = logoEl ? logoEl.getBoundingClientRect() : null;
          const issues = [];
          const buttons = Array.from(nav.querySelectorAll('button')).filter(
            (b) => b.getBoundingClientRect().width > 0 && b.getBoundingClientRect().height > 0
          );
          for (const btn of buttons) {
            const r = btn.getBoundingClientRect();
            const label = btn.textContent?.trim() || 'btn';
            if (r.height > 48) {
              issues.push(`Nav item "${label}" wrapped (height=${Math.round(r.height)}px)`);
            }
            if (r.right > hRect.right + 1) {
              issues.push(`Nav item "${label}" overflows right edge (${Math.round(r.right)} > ${Math.round(hRect.right)})`);
            }
            if (logoRect && r.left < logoRect.right - 1 && r.right > logoRect.left + 1 && r.top < logoRect.bottom - 1 && r.bottom > logoRect.top + 1) {
              issues.push(`Nav item "${label}" overlaps logo`);
            }
          }
          return { ok: issues.length === 0, issues };
        });
        expect(
          navCheck.ok,
          `[${templateId}] Desktop nav layout issues: ${navCheck.issues.join('; ')}`
        ).toBe(true);
      }

      // 7. Hero primary CTA visible and not occluded
      const ctaCheck = await page.evaluate(() => {
        const hero = document.querySelector('main section');
        if (!hero) return { ok: true, skipped: true };
        const candidates = Array.from(hero.querySelectorAll('a, button')).filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 40 && r.height >= 28 && r.top >= 0 && r.bottom <= window.innerHeight;
        });
        if (candidates.length === 0) {
          return { ok: true, skipped: true, reason: 'no in-viewport CTA' };
        }
        const btn = candidates[0];
        const r = btn.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        const notOccluded = !!hit && (hit === btn || btn.contains(hit));
        return {
          ok: notOccluded,
          text: btn.textContent?.trim().slice(0, 40),
          hitTag: hit ? `${hit.tagName}.${String(hit.className).slice(0, 50)}` : 'null',
        };
      });
      expect(
        ctaCheck.ok,
        `[${templateId}] Hero CTA occluded: ${JSON.stringify(ctaCheck)}`
      ).toBe(true);

      // 8. Overlay scroll transition check for storytelling template
      if (templateId === 'storytelling') {
        await page.evaluate(() => window.scrollTo(0, 240));
        await page.waitForTimeout(350);
        const headerScrolled = await page.evaluate(() => {
          const header = document.querySelector('header');
          if (!header) return null;
          const style = window.getComputedStyle(header);
          const rect = header.getBoundingClientRect();
          return {
            top: rect.top,
            height: rect.height,
            bg: style.backgroundColor,
          };
        });
        expect(headerScrolled, 'Header missing after scroll').not.toBeNull();
        expect(headerScrolled.height).toBeGreaterThan(40);
        expect(headerScrolled.bg).not.toBe('rgba(0, 0, 0, 0)');
        expect(headerScrolled.bg).not.toBe('transparent');
      }

      // 9. Footer visibility & non-overflow
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(250);
      const footerCheck = await page.evaluate(() => {
        const footer = document.querySelector('footer');
        if (!footer) return { ok: false, reason: 'missing footer' };
        const rect = footer.getBoundingClientRect();
        return {
          ok: rect.height > 80 && footer.scrollWidth <= window.innerWidth + 1,
          height: rect.height,
          scrollWidth: footer.scrollWidth,
          innerWidth: window.innerWidth,
        };
      });
      expect(
        footerCheck.ok,
        `[${templateId}] Footer check failed: ${JSON.stringify(footerCheck)}`
      ).toBe(true);
    });
  }
});
