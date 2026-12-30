import { test, expect } from '@playwright/test';

const MOCK_SETTINGS = {
  school_name: 'โรงเรียนทดสอบบล็อกวิทยา',
  school_short_name: 'ทบ.',
  school_subtitle: 'สำนักงานเขตพื้นที่การศึกษาตัวอย่าง',
  school_motto: 'เรียนรู้ สร้างสรรค์ พัฒนา',
  school_vision: 'มุ่งเน้นผู้เรียนเป็นสำคัญ',
  logo_url: '/images/placeholder-logo.svg',
  site_template: 'modern-glass',
  theme_preset: 'emerald',
  e_services_json: JSON.stringify([
    {
      id: 'srv-1',
      title: 'ระบบตรวจสอบผลการเรียน',
      category: 'วิชาการ',
      badge: 'นักเรียน',
      desc: 'ดูเกรดออนไลน์',
      url: 'https://example.com/grades',
    },
  ]),
  school_personnel_json: JSON.stringify([
    {
      name: 'นายทดสอบ ผู้อำนวยการ',
      position: 'ผู้อำนวยการโรงเรียน',
      photo: '/images/placeholder-logo.svg',
    },
  ]),
};

const CUSTOM_BLOCKS = [
  {
    type: 'announcement_ticker',
    props: {
      badge: 'ประกาศด่วน',
      text: 'ทดสอบแถบประกาศด่วนบนสุดของหน้าแรก',
      linkText: 'ดูประกาศทั้งหมด',
      linkUrl: '/news',
      tone: 'emerald',
    },
  },
  {
    type: 'hero_banner',
    props: {
      variant: 'fullscreen',
      badge: 'ยินดีต้อนรับ',
      heading: 'หน้าแรกแบบบล็อกอิสระ',
      subheading: 'ปรับแต่งและจัดลำดับได้ทุกส่วนจากหลังบ้าน',
      ctaText: 'บริการออนไลน์',
      ctaUrl: '/eservice',
      secondaryCtaText: 'ข่าวสารทั้งหมด',
      secondaryCtaUrl: '/news',
      imageUrl: '/images/placeholder-news.svg',
      overlayOpacity: 70,
    },
  },
  {
    type: 'callout_banner',
    props: {
      badge: 'บล็อกซ่อน',
      heading: 'ข้อความนี้ต้องไม่แสดงหน้าเว็บ',
      description: 'ถูกซ่อนไว้ชั่วคราว',
      tone: 'emerald',
      ctaText: 'ดูเพิ่มเติม',
      ctaUrl: '/news',
    },
    hidden: true,
  },
  {
    type: 'quick_links_grid',
    props: {
      title: 'ทางลัดสำคัญ',
      subtitle: '',
      columns: 2,
      items: [
        { icon: 'Sparkles', color: 'emerald', title: 'ข่าวสาร', description: 'ข่าวล่าสุด', url: '/news' },
        { icon: 'Phone', color: 'rose', title: 'ติดต่อเรา', description: 'ข้อมูลติดต่อ', url: '/contact' },
      ],
    },
    style: { bg: 'soft', padding: 'md' },
  },
  {
    type: 'director_message',
    props: {
      badge: 'สารจากผู้บริหาร',
      quote: 'ยินดีต้อนรับทุกท่านสู่สถานศึกษาของเรา',
      name: 'นายทดสอบ ผู้อำนวยการ',
      role: 'ผู้อำนวยการโรงเรียน',
      ctaText: 'ทำเนียบบุคลากร',
      ctaUrl: '/pages/personnel',
      syncFromSettings: true,
    },
    style: { bg: 'white', padding: 'sm' },
  },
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

test.describe('100% custom-block homepage public rendering', () => {
  for (const templateId of ['modern-glass', 'storytelling']) {
    test(`renders ordered custom blocks cleanly on "${templateId}" without overlap or overflow`, async ({ page }) => {
      const pageErrors = [];
      page.on('pageerror', (err) => pageErrors.push(err.message));

      await page.route('**/api/v1/settings', async (route) => {
        if (route.request().method() !== 'GET') return route.continue();
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ ...MOCK_SETTINGS, site_template: templateId }),
        });
      });

      await page.route('**/api/v1/homepage', async (route) => {
        if (route.request().method() !== 'GET') return route.continue();
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            layout_mode: 'blocks',
            intro_animation: 'none',
            custom_blocks: JSON.stringify(CUSTOM_BLOCKS),
          }),
        });
      });

      await page.goto('/', { waitUntil: 'networkidle' });
      await page.waitForTimeout(350);

      await assertNoHorizontalOverflow(page, `public-${templateId}`);
      expect(pageErrors).toEqual([]);

      // Hidden block must not appear in public DOM
      await expect(page.getByText('ข้อความนี้ต้องไม่แสดงหน้าเว็บ')).toHaveCount(0);

      // Visible custom blocks appear in exact vertical order
      const positions = await page.evaluate(() => {
        const findTop = (needle) => {
          const el = Array.from(document.querySelectorAll('h1, h2, h3, blockquote, [data-testid="announcement-ticker"]')).find((n) =>
            (n.textContent || '').includes(needle)
          );
          return el ? el.getBoundingClientRect().top : -1;
        };
        return {
          ticker: findTop('ทดสอบแถบประกาศด่วน'),
          hero: findTop('หน้าแรกแบบบล็อกอิสระ'),
          quickLinks: findTop('ทางลัดสำคัญ'),
          director: findTop('ยินดีต้อนรับทุกท่านสู่สถานศึกษาของเรา'),
        };
      });
      expect(positions.ticker).toBeGreaterThanOrEqual(0);
      expect(positions.hero).toBeGreaterThan(positions.ticker);
      expect(positions.quickLinks).toBeGreaterThan(positions.hero);
      expect(positions.director).toBeGreaterThan(positions.quickLinks);

      // Header vs Hero <h1> non-overlap
      const h1Overlap = await page.evaluate(() => {
        const header = document.querySelector('header');
        const h1 = document.querySelector('main h1');
        if (!header || !h1) return { ok: false, reason: 'missing header or h1' };
        const hRect = header.getBoundingClientRect();
        const tRect = h1.getBoundingClientRect();
        return {
          ok: tRect.top >= hRect.bottom - 1,
          headerBottom: hRect.bottom,
          h1Top: tRect.top,
        };
      });
      expect(h1Overlap.ok, JSON.stringify(h1Overlap)).toBe(true);
    });
  }

  test('classic-prestige renders contact_info_bar block without duplicating SiteHeader utility strip', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.route('**/api/v1/settings', async (route) => {
      if (route.request().method() !== 'GET') return route.continue();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ...MOCK_SETTINGS,
          site_template: 'classic-prestige',
          school_phone: '043-777-666',
          school_email: 'office@test.ac.th',
          school_office_hours: 'จันทร์ – ศุกร์: 08:30 – 16:30 น.',
        }),
      });
    });

    await page.route('**/api/v1/homepage', async (route) => {
      if (route.request().method() !== 'GET') return route.continue();
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          layout_mode: 'blocks',
          intro_animation: 'none',
          custom_blocks: JSON.stringify([
            {
              type: 'contact_info_bar',
              props: {
                phone: '',
                email: '',
                officeHours: '',
                showPhone: true,
                showEmail: true,
                showOfficeHours: true,
                tone: 'emerald',
                syncFromSettings: true,
              },
            },
            ...CUSTOM_BLOCKS.slice(1),
          ]),
        }),
      });
    });

    await page.goto('/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(350);

    await assertNoHorizontalOverflow(page, 'public-classic-prestige-contact-bar');
    expect(pageErrors).toEqual([]);

    // Custom block is visible inside <main>
    await expect(page.locator('main [data-testid="contact-info-bar"]')).toBeVisible();
    // SiteHeader must NOT render a duplicate utility bar with phone/office hours
    await expect(page.locator('header').getByText('043-777-666')).toHaveCount(0);
    await expect(page.locator('main [data-testid="contact-info-bar"]').getByText('043-777-666')).toHaveCount(1);
    await expect(page.locator('main [data-testid="contact-info-bar"]').getByText('จันทร์ – ศุกร์: 08:30 – 16:30 น.')).toHaveCount(1);
  });
});

test.describe('Admin custom-block homepage customizer UI/UX', () => {
  test('opens /admin/customizer, adds/reorders/hides blocks, and saves layout_mode=blocks', async ({ page }, testInfo) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    let savedPayload = null;
    const initialHomepage = {
      layout_mode: 'blocks',
      intro_animation: 'none',
      intro_once_per_session: true,
      custom_blocks: JSON.stringify([
        {
          type: 'hero_banner',
          props: {
            variant: 'fullscreen',
            badge: 'ป้ายทดสอบ',
            heading: 'หัวข้อที่หนึ่ง',
            subheading: 'คำอธิบายทดสอบ',
            ctaText: 'ปุ่มหลัก',
            ctaUrl: '/eservice',
            imageUrl: '/images/placeholder-news.svg',
            overlayOpacity: 70,
          },
        },
        {
          type: 'director_message',
          props: {
            badge: 'สารจากผู้บริหาร',
            quote: 'ข้อความผู้บริหารทดสอบ',
            name: 'นายทดสอบ',
            role: 'ผู้อำนวยการ',
            ctaText: 'ดูบุคลากร',
            ctaUrl: '/pages/personnel',
            syncFromSettings: false,
          },
        },
      ]),
    };

    await page.addInitScript(() => {
      localStorage.setItem('school_admin_token', 'fake-e2e-token');
      localStorage.setItem('school_admin_user', JSON.stringify({ id: 1, username: 'admin', name: 'ผู้ดูแลระบบ', role: 'admin' }));
    });

    await page.route('**/api/v1/**', async (route) => {
      const url = route.request().url();
      const method = route.request().method();

      if (url.includes('/api/v1/homepage')) {
        if (method === 'PUT') {
          savedPayload = route.request().postDataJSON();
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ message: 'ok', config: savedPayload }),
          });
          return;
        }
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(initialHomepage),
        });
        return;
      }
      if (url.includes('/api/v1/settings')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(MOCK_SETTINGS),
        });
        return;
      }
      if (url.includes('/api/v1/auth/me') || url.includes('/api/v1/admin/me')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ id: 1, username: 'admin', name: 'ผู้ดูแลระบบ', role: 'admin' }),
        });
        return;
      }
      if (url.includes('/api/v1/stats')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ posts: 0, pages: 0, media: 0, views: 0 }),
        });
        return;
      }
      if (url.includes('/api/v1/extensions/public')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ extensions: [] }),
        });
        return;
      }
      if (url.includes('/api/v1/system/update') || url.includes('/api/v1/storage/drive/status')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ has_update: false, enabled: false, needs_reconnect: false }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
    });

    await page.goto('/admin/customizer', { waitUntil: 'networkidle' });
    await page.waitForTimeout(450);

    await expect(page.getByRole('heading', { name: 'จัดวางหน้าแรก' })).toBeVisible({ timeout: 10_000 });
    await assertNoHorizontalOverflow(page, 'admin-customizer-initial');
    expect(pageErrors).toEqual([]);

    // On mobile, inspector sidebar should default closed so canvas isn't occluded
    if (testInfo.project.name === 'mobile') {
      await expect(page.getByText('ลำดับบล็อกหน้าแรก')).toHaveCount(0);
      await page.getByTitle('แสดงแถบตั้งค่าหน้าแรก').click();
      await expect(page.getByText('ลำดับบล็อกหน้าแรก')).toBeVisible();
    } else {
      await expect(page.getByText('ลำดับบล็อกหน้าแรก')).toBeVisible();
    }

    // Reorder: move block 2 (director_message) UP to index 0
    await page.getByRole('button', { name: 'เลื่อนบล็อกที่ 2 ขึ้น' }).click();
    await page.waitForTimeout(150);

    // Hide block 2 (now hero_banner)
    await page.getByRole('button', { name: 'ซ่อนบล็อกที่ 2' }).click();
    await page.waitForTimeout(150);

    // On mobile close sidebar drawer so top Add Block button is unoccluded
    if (testInfo.project.name === 'mobile') {
      await page.getByTitle('ซ่อนแถบตั้งค่า', { exact: true }).click();
      await page.waitForTimeout(150);
    }

    // Add a new custom block via "เพิ่มบล็อก"
    await page.getByRole('button', { name: 'เพิ่มบล็อก', exact: true }).click();
    await page.getByRole('button', { name: /แถบประกาศด่วนวิ่ง/ }).click();
    await page.waitForTimeout(200);

    await assertNoHorizontalOverflow(page, 'admin-customizer-after-edits');

    // Save button must stay visible inside viewport after edits
    const saveBtn = page.getByRole('button', { name: 'บันทึกหน้าแรก' });
    await expect(saveBtn).toBeVisible();
    await saveBtn.click();
    await page.waitForTimeout(300);

    expect(savedPayload).not.toBeNull();
    expect(savedPayload.layout_mode).toBe('blocks');
    const savedBlocks = JSON.parse(savedPayload.custom_blocks);
    expect(savedBlocks.length).toBe(3);
    expect(savedBlocks[0].type).toBe('director_message');
    expect(savedBlocks[1].type).toBe('hero_banner');
    expect(savedBlocks[1].hidden).toBe(true);
    expect(savedBlocks[2].type).toBe('announcement_ticker');
    expect(pageErrors).toEqual([]);
  });
});
