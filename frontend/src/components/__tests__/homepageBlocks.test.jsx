import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';
import BlockRenderer from '../BlockRenderer';
import { AdaptiveProvider } from '../../context/AdaptiveContext';
import AnnouncementTickerBlock from '../blocks/AnnouncementTickerBlock';
import DirectorMessageBlock from '../blocks/DirectorMessageBlock';
import ContactInfoBarBlock from '../blocks/ContactInfoBarBlock';
import HeroBannerBlock from '../blocks/HeroBannerBlock';
import {
  HOMEPAGE_PRESETS,
  buildBlocksFromLegacyHomepageConfig,
  hasCustomHomepageBlocks,
  parseHomepageBlocks,
} from '../../utils/homepageBlocks';

afterEach(() => {
  cleanup();
});

const MOCK_SETTINGS = {
  school_name: 'โรงเรียนทดสอบวิทยา',
  school_subtitle: 'สำนักงานเขตพื้นที่การศึกษาตัวอย่าง',
  school_motto: 'เรียนรู้คู่คุณธรรม',
  school_vision: 'มุ่งมั่นพัฒนาผู้เรียนสู่มาตรฐานสากล',
  school_personnel_json: JSON.stringify([
    {
      name: 'นายสมชาย ใจดี',
      position: 'ผู้อำนวยการโรงเรียนทดสอบวิทยา',
      photo: '/images/placeholder-logo.svg',
    },
  ]),
};

describe('homepageBlocks helpers', () => {
  it('parses valid block arrays and strings safely', () => {
    expect(parseHomepageBlocks('invalid json')).toEqual([]);
    expect(parseHomepageBlocks(null)).toEqual([]);
    const parsed = parseHomepageBlocks(
      JSON.stringify([
        { type: 'hero_banner', props: { heading: 'สวัสดี' }, hidden: true },
        { type: '', props: {} },
        null,
        { type: 'news_feed', props: { limit: 4 }, style: { bg: 'soft' } },
      ])
    );
    expect(parsed).toEqual([
      { type: 'hero_banner', props: { heading: 'สวัสดี' }, hidden: true },
      { type: 'news_feed', props: { limit: 4 }, style: { bg: 'soft' } },
    ]);
  });

  it('detects custom homepage block mode accurately', () => {
    expect(hasCustomHomepageBlocks(null)).toBe(false);
    expect(hasCustomHomepageBlocks({ layout_mode: 'legacy', custom_blocks: '[{"type":"rich_text"}]' })).toBe(false);
    expect(hasCustomHomepageBlocks({ layout_mode: 'blocks', custom_blocks: '[]' })).toBe(true);
    expect(hasCustomHomepageBlocks({ layout_mode: '', custom_blocks: '[{"type":"hero_banner"}]' })).toBe(true);
    expect(hasCustomHomepageBlocks({ layout_mode: '', custom_blocks: '[]' })).toBe(false);
  });

  it('provides 5 presets including blank with no hardcoded school names', () => {
    expect(HOMEPAGE_PRESETS.map((p) => p.id)).toEqual([
      'modern-glass',
      'classic-prestige',
      'science-minimal',
      'storytelling',
      'blank',
    ]);
    for (const preset of HOMEPAGE_PRESETS) {
      const blocks = preset.buildBlocks(MOCK_SETTINGS);
      expect(Array.isArray(blocks)).toBe(true);
      if (preset.id === 'blank') {
        expect(blocks).toEqual([]);
      } else {
        expect(blocks.length).toBeGreaterThanOrEqual(4);
        const raw = JSON.stringify(blocks);
        expect(raw).not.toContain('โพนงามพิทยานุกูล');
      }
    }
  });

  it('converts legacy homepageConfig into ordered custom blocks without losing text', () => {
    const blocks = buildBlocksFromLegacyHomepageConfig(
      {
        announcement: 'เปิดรับสมัครนักเรียนใหม่',
        show_ticker: true,
        show_eservices: true,
        show_recent_news: true,
        show_director: true,
        show_campus_explorer: true,
        hero: {
          heading: 'หัวข้อเดิม',
          subheading: 'คำขวัญเดิม',
          primary_cta: 'ดูข่าว',
          primary_url: 'news',
          image_url: '/images/placeholder-news.svg',
          overlay_opacity: 65,
        },
        custom_blocks: JSON.stringify([{ type: 'stats_bar', props: { title: 'สถิติเดิม' } }]),
      },
      MOCK_SETTINGS,
      {
        homeSectionOrder: ['hero', 'news', 'director', 'campus', 'custom_blocks'],
      }
    );

    expect(blocks.map((b) => b.type)).toEqual([
      'announcement_ticker',
      'hero_banner',
      'news_feed',
      'director_message',
      'school_map',
      'stats_bar',
    ]);
    expect(blocks[0].props.text).toBe('เปิดรับสมัครนักเรียนใหม่');
    expect(blocks[1].props.heading).toBe('หัวข้อเดิม');
    expect(blocks[1].props.overlayOpacity).toBe(65);
  });
});

describe('AnnouncementTickerBlock', () => {
  it('hides cleanly in public mode when text is empty', () => {
    const { container } = render(<AnnouncementTickerBlock editable={false} text="   " />);
    expect(container.firstChild).toBeNull();
  });

  it('renders inline placeholder in editable mode when text is empty', () => {
    const onPatchProps = vi.fn();
    const { container } = render(
      <AnnouncementTickerBlock editable={true} text="" onPatchProps={onPatchProps} />
    );
    expect(container.querySelector('[data-testid="announcement-ticker"]')).not.toBeNull();
    expect(
      container.querySelector('[data-placeholder="คลิกเพื่อพิมพ์ข้อความประกาศด่วน..."]')
    ).not.toBeNull();
  });

  it('renders marquee ticker in public mode when text is provided', () => {
    const { getAllByText, container } = render(
      <AnnouncementTickerBlock editable={false} text="ประกาศสำคัญมาก" fullBleed={true} />
    );
    expect(container.querySelector('[data-testid="announcement-ticker"]')).not.toBeNull();
    expect(getAllByText('ประกาศสำคัญมาก').length).toBeGreaterThanOrEqual(1);
  });
});

describe('DirectorMessageBlock', () => {
  it('hides cleanly in public mode when no explicit or settings data exist', () => {
    const { container } = render(<DirectorMessageBlock editable={false} siteSettings={{}} />);
    expect(container.firstChild).toBeNull();
  });

  it('pulls fallback director info from siteSettings when syncFromSettings is enabled', () => {
    const { getByText } = render(
      <DirectorMessageBlock editable={false} siteSettings={MOCK_SETTINGS} syncFromSettings={true} />
    );
    expect(getByText('นายสมชาย ใจดี')).toBeTruthy();
    expect(getByText('ผู้อำนวยการโรงเรียนทดสอบวิทยา')).toBeTruthy();
    expect(getByText('เรียนรู้คู่คุณธรรม')).toBeTruthy();
  });

  it('reads director info from personnel_json and overrides default generic role', () => {
    const settings = {
      school_name: 'โรงเรียนทดสอบวิทยา',
      school_motto: 'เรียนรู้คู่คุณธรรม',
      personnel_json: JSON.stringify({
        director: {
          name: 'นายวัชรินทร์ ทดสอบ',
          role: 'ผู้อำนวยการโรงเรียนทดสอบวิทยา',
          position: 'วิทยฐานะ: ผู้อำนวยการชำนาญการพิเศษ',
          photo: '/images/placeholder-logo.svg',
          quote: 'มุ่งมั่นบริหารจัดการด้วยหลักธรรมาภิบาล',
          badges: ['ประธาน กก.สถานศึกษา'],
        },
        administrators: [],
        teachers: [],
      }),
    };
    const { getByText } = render(
      <DirectorMessageBlock
        editable={false}
        siteSettings={settings}
        role="ผู้อำนวยการสถานศึกษา"
        syncFromSettings={true}
      />
    );
    expect(getByText('นายวัชรินทร์ ทดสอบ')).toBeTruthy();
    expect(getByText('ผู้อำนวยการโรงเรียนทดสอบวิทยา')).toBeTruthy();
    expect(getByText('มุ่งมั่นบริหารจัดการด้วยหลักธรรมาภิบาล')).toBeTruthy();
    expect(getByText('ประธาน กก.สถานศึกษา')).toBeTruthy();
  });

  it('includes pride_showcase and director_message in all non-blank presets', () => {
    for (const preset of HOMEPAGE_PRESETS.filter((p) => p.id !== 'blank')) {
      const types = preset.buildBlocks(MOCK_SETTINGS).map((b) => b.type);
      expect(types).toContain('pride_showcase');
      expect(types).toContain('director_message');
    }
  });

  it('converts legacy pride section into pride_showcase block', () => {
    const blocks = buildBlocksFromLegacyHomepageConfig(
      { show_pride: true, show_director: true },
      MOCK_SETTINGS,
      { homeSectionOrder: ['pride', 'director'] }
    );
    expect(blocks.map((b) => b.type)).toEqual(['pride_showcase', 'director_message']);
  });

  it('shows inline image/text placeholders in editable mode when empty', () => {
    const { getByText } = render(
      <DirectorMessageBlock editable={true} siteSettings={{}} onPatchProps={vi.fn()} />
    );
    expect(getByText('เพิ่มรูปผู้บริหาร')).toBeTruthy();
  });
});

describe('HeroBannerBlock fullscreen variant', () => {
  it('renders heading, secondary CTA, and media button in editable mode', () => {
    const openMediaPicker = vi.fn();
    const { getByText } = render(
      <HeroBannerBlock
        variant="fullscreen"
        heading="โรงเรียนทดสอบ"
        subheading="คำอธิบาย"
        ctaText="ปุ่มหลัก"
        secondaryCtaText="ปุ่มรอง"
        fullBleed={true}
        editable={true}
        editorContext={{ openMediaPicker }}
      />
    );
    expect(getByText('โรงเรียนทดสอบ')).toBeTruthy();
    expect(getByText('ปุ่มหลัก')).toBeTruthy();
    expect(getByText('ปุ่มรอง')).toBeTruthy();
    fireEvent.click(getByText('เปลี่ยนรูปพื้นหลัง'));
    expect(openMediaPicker).toHaveBeenCalledTimes(1);
  });
});

describe('BlockRenderer hidden and fullBleed support', () => {
  it('hides blocks marked hidden: true in public mode and removes vertical gap in fullBleed mode', () => {
    const { container, queryByText, getAllByText } = render(
      <AdaptiveProvider>
        <BlockRenderer
          fullBleed={true}
          siteSettings={MOCK_SETTINGS}
          blocks={[
            { type: 'announcement_ticker', props: { text: 'ข่าวด่วน visible' } },
            { type: 'announcement_ticker', props: { text: 'ข่าวด่วน hidden' }, hidden: true },
          ]}
        />
      </AdaptiveProvider>
    );
    expect(getAllByText('ข่าวด่วน visible').length).toBeGreaterThanOrEqual(1);
    expect(queryByText('ข่าวด่วน hidden')).toBeNull();
    expect(container.firstChild.className).toContain('space-y-0');
  });
});

describe('ContactInfoBarBlock', () => {
  const CONTACT_SETTINGS = {
    school_phone: '043-999-888',
    school_email: 'hello@school.ac.th',
    school_office_hours: 'จันทร์ – ศุกร์: 08:30 – 16:30 น.',
  };

  it('pulls phone, email, and office hours from siteSettings by default', () => {
    const { getByText, container } = render(
      <ContactInfoBarBlock editable={false} siteSettings={CONTACT_SETTINGS} fullBleed={true} />
    );
    expect(container.querySelector('[data-testid="contact-info-bar"]')).not.toBeNull();
    expect(getByText('043-999-888')).toBeTruthy();
    expect(getByText('hello@school.ac.th')).toBeTruthy();
    expect(getByText('จันทร์ – ศุกร์: 08:30 – 16:30 น.')).toBeTruthy();
  });

  it('allows overriding values and hiding individual items', () => {
    const { getByText, queryByText } = render(
      <ContactInfoBarBlock
        editable={false}
        siteSettings={CONTACT_SETTINGS}
        phone="02-111-2222"
        showEmail={false}
        showOfficeHours={true}
      />
    );
    expect(getByText('02-111-2222')).toBeTruthy();
    expect(queryByText('hello@school.ac.th')).toBeNull();
    expect(getByText('จันทร์ – ศุกร์: 08:30 – 16:30 น.')).toBeTruthy();
  });

  it('hides cleanly in public mode when empty', () => {
    const { container } = render(<ContactInfoBarBlock editable={false} siteSettings={{}} />);
    expect(container.firstChild).toBeNull();
  });

  it('shows inline placeholders in editable mode when empty', () => {
    const { container } = render(
      <ContactInfoBarBlock editable={true} siteSettings={{}} onPatchProps={vi.fn()} />
    );
    expect(container.querySelector('[data-placeholder="เพิ่มเบอร์โทรศัพท์"]')).not.toBeNull();
    expect(container.querySelector('[data-placeholder="เพิ่มอีเมลติดต่อ"]')).not.toBeNull();
  });

  it('prepends contact_info_bar when converting legacy double-bar templates', () => {
    const blocks = buildBlocksFromLegacyHomepageConfig(
      { hero: { heading: 'โรงเรียน' } },
      MOCK_SETTINGS,
      { headerVariant: 'double-bar', homeSectionOrder: ['hero'] }
    );
    expect(blocks[0].type).toBe('contact_info_bar');
    expect(blocks[1].type).toBe('hero_banner');
  });
});
