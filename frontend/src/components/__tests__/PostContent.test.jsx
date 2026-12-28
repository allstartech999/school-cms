import React from 'react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import PostContent from '../PostContent';

afterEach(() => {
  cleanup();
});

const LONG_FB_URL =
  'https://www.facebook.com/phonngampittayanukul/posts/pfbid0Dv5ScF11i83myhhVQ9SHbutpzamAXZgsdPBBau3c5RBQRS7gaydtWHBjmRYN1Pusl';

describe('PostContent markdown & overflow safety', () => {
  it('renders nested markdown link inside italic text instead of raw URL', () => {
    const content = `*แหล่งที่มา: [เพจทางการโรงเรียนโพนงามพิทยานุกูล](${LONG_FB_URL}) (วันที่ 2026-11-26)*`;
    const { container, getByRole } = render(<PostContent content={content} />);

    const link = getByRole('link', { name: /เพจทางการโรงเรียนโพนงามพิทยานุกูล/ });
    expect(link).not.toBeNull();
    expect(link.getAttribute('href')).toBe(LONG_FB_URL);
    expect(container.querySelector('em')).not.toBeNull();
    // Raw URL must not be dumped as visible text
    expect(container.textContent).not.toContain('pfbid0Dv5ScF11i83myhhVQ9SHbutpzamAXZgsdPBBau3c5RBQRS7gaydtWHBjmRYN1Pusl');
  });

  it('renders nested markdown links inside bold and strikethrough text', () => {
    const content = `**ดูรายละเอียดที่ [เว็บไซต์หลัก](https://example.com/a)**\n\n~~ลิงก์เก่า [ประกาศเดิม](https://example.com/old)~~`;
    const { getByRole, container } = render(<PostContent content={content} />);

    expect(getByRole('link', { name: /เว็บไซต์หลัก/ }).getAttribute('href')).toBe('https://example.com/a');
    expect(getByRole('link', { name: /ประกาศเดิม/ }).getAttribute('href')).toBe('https://example.com/old');
    expect(container.querySelector('strong')).not.toBeNull();
    expect(container.querySelector('del')).not.toBeNull();
  });

  it('sanitizes unsafe link URLs', () => {
    const { getByRole } = render(
      <PostContent content="คลิก [ลิงก์อันตราย](javascript:alert(1)) หรือ [ข้อมูล](data:text/html,hi)" />
    );

    expect(getByRole('link', { name: /ลิงก์อันตราย/ }).getAttribute('href')).toBe('#');
    expect(getByRole('link', { name: /ข้อมูล/ }).getAttribute('href')).toBe('#');
  });

  it('applies overflow-wrapping classes to root container and inline links', () => {
    const content = `ข้อความยาว ${'ก'.repeat(80)}\n\nอ่านเอกสาร [ดาวน์โหลดประกาศ](https://example.com/file.pdf) เพิ่มเติม\n\n[ลิงก์ทั่วไป](${LONG_FB_URL})`;
    const { container, getAllByRole } = render(<PostContent content={content} />);

    const root = container.firstChild;
    expect(root.className).toContain('min-w-0');
    expect(root.className).toContain('max-w-full');
    expect(root.className).toContain('wrap-anywhere');

    for (const link of getAllByRole('link')) {
      expect(link.className).toContain('max-w-full');
      expect(link.className).toContain('wrap-anywhere');
    }
  });

  it('keeps multi-image galleries responsive and clipped', () => {
    const content = [
      '![ภาพ 1](/uploads/1.webp)',
      '![ภาพ 2](/uploads/2.webp)',
      '![ภาพ 3](/uploads/3.webp)',
    ].join('\n');
    const { container } = render(<PostContent content={content} />);

    const grid = container.querySelector('.grid');
    expect(grid).not.toBeNull();
    expect(grid.className).toContain('grid-cols-1');
    expect(grid.className).toContain('sm:grid-cols-2');
    expect(grid.className).toContain('lg:grid-cols-3');

    const cards = grid.querySelectorAll('.overflow-hidden');
    expect(cards.length).toBeGreaterThanOrEqual(3);
  });
});

describe('Post Reader Modal layout & stacking contract (App.jsx)', () => {
  const appSource = readFileSync(resolve(process.cwd(), 'src/App.jsx'), 'utf8');
  const modalStart = appSource.indexOf('{(readingPost || loadingPost) && (');
  const modalEnd = appSource.indexOf('/* 7. Footer', modalStart);
  const modalSection = modalStart >= 0 && modalEnd > modalStart ? appSource.slice(modalStart, modalEnd) : '';

  const parseMaxZ = (source, regex) => {
    const match = source.match(regex);
    return match ? Number(match[1]) : 0;
  };

  it('prevents horizontal overflow and respects mobile dynamic viewport height (dvh)', () => {
    expect(modalSection.length).toBeGreaterThan(0);
    expect(modalSection).toContain('overflow-hidden');
    expect(modalSection).toContain('overflow-x-hidden');
    expect(modalSection).toContain('100dvh');
    expect(modalSection).toContain('90dvh');
    expect(modalSection).toContain('overscroll-contain');
    expect(modalSection).toContain('wrap-anywhere');
    expect(modalSection).toContain('min-w-0');
  });

  it('layers Post Reader Modal above sticky AdminBar, Header, ForcedDesktop banner, and floating AWD switcher', () => {
    const modalZ = parseMaxZ(modalSection, /fixed inset-0[^"]*z-\[(\d+)\]/);
    const adminBarZ = parseMaxZ(appSource, /Admin Floating \/ Sticky Top Bar[\s\S]*?z-\[(\d+)\]/);
    const forcedDesktopZ = parseMaxZ(appSource, /Forced Desktop Mode Notification Banner[\s\S]*?z-\[(\d+)\]/);
    const switcherSource = readFileSync(
      resolve(process.cwd(), 'src/components/adaptive/AdaptiveModeSwitcher.jsx'),
      'utf8'
    );
    const switcherZ = parseMaxZ(switcherSource, /fixed z-(\d+)/);

    expect(modalZ).toBeGreaterThan(adminBarZ);
    expect(modalZ).toBeGreaterThan(forcedDesktopZ);
    expect(modalZ).toBeGreaterThan(switcherZ);
  });
});
