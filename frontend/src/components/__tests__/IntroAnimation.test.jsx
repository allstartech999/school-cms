import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import IntroAnimation, {
  INTRO_ANIMATION_STYLES,
  normalizeIntroAnimation,
} from '../home/IntroAnimation';

const mockSettings = {
  school_name: 'โรงเรียนทดสอบวิทยา',
  school_name_en: 'Test Wittaya School',
  school_subtitle: 'มุ่งมั่นพัฒนาผู้เรียน',
  logo_url: '/images/placeholder-logo.svg',
};

describe('IntroAnimation', () => {
  beforeEach(() => {
    sessionStorage.clear();
    document.body.style.overflow = '';
    vi.useFakeTimers();
  });

  it('normalizes unknown variants to none', () => {
    expect(normalizeIntroAnimation('')).toBe('none');
    expect(normalizeIntroAnimation('unknown')).toBe('none');
    expect(normalizeIntroAnimation('curtain')).toBe('curtain');
    expect(normalizeIntroAnimation('aurora')).toBe('aurora');
  });

  it('renders nothing when variant is none', () => {
    const { container } = render(
      <IntroAnimation variant="none" siteSettings={mockSettings} />
    );
    expect(container.firstChild).toBeNull();
  });

  it.each(
    INTRO_ANIMATION_STYLES.filter((s) => s.id !== 'none').map((s) => s.id)
  )('renders %s style with school branding', (variant) => {
    render(
      <IntroAnimation
        variant={variant}
        siteSettings={mockSettings}
        previewMode={true}
      />
    );
    const overlay = screen.getByTestId('intro-animation-overlay');
    expect(overlay).toBeTruthy();
    expect(overlay.getAttribute('data-intro-variant')).toBe(variant);
    expect(screen.getByText('โรงเรียนทดสอบวิทยา')).toBeTruthy();
    expect(screen.getByText('Test Wittaya School')).toBeTruthy();
  });

  it('skips when clicked and records sessionStorage if oncePerSession is true', () => {
    const onFinish = vi.fn();
    render(
      <IntroAnimation
        variant="curtain"
        siteSettings={mockSettings}
        oncePerSession={true}
        onFinish={onFinish}
      />
    );
    expect(screen.getByTestId('intro-animation-overlay')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /ข้าม/ }));
    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem('school_cms_intro_played')).toBe('1');
    expect(screen.queryByTestId('intro-animation-overlay')).toBeNull();
    expect(document.body.style.overflow).toBe('');
  });

  it('does not replay when sessionStorage marks intro as played, unless previewMode', () => {
    sessionStorage.setItem('school_cms_intro_played', '1');
    const { rerender } = render(
      <IntroAnimation variant="iris" siteSettings={mockSettings} oncePerSession={true} />
    );
    expect(screen.queryByTestId('intro-animation-overlay')).toBeNull();

    rerender(
      <IntroAnimation
        variant="iris"
        siteSettings={mockSettings}
        oncePerSession={true}
        previewMode={true}
      />
    );
    expect(screen.getByTestId('intro-animation-overlay')).toBeTruthy();
  });
});
