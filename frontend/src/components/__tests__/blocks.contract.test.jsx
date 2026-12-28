import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';
import { BLOCK_COMPONENTS } from '../BlockRenderer';
import ContactCardBlock from '../blocks/ContactCardBlock';
import DocumentListBlock from '../blocks/DocumentListBlock';
import VideoEmbedBlock from '../blocks/VideoEmbedBlock';
import SchoolHistoryBlock from '../blocks/SchoolHistoryBlock';
import SchoolHistoryStoryBlock from '../blocks/SchoolHistoryStoryBlock';
import SchoolVisionMissionBlock from '../blocks/SchoolVisionMissionBlock';
import { splitSchoolHistoryBlock } from '../blocks/schoolProfileUtils';

afterEach(() => {
  cleanup();
});

const MOCK_SITE_SETTINGS = {
  school_name: 'โรงเรียนทดสอบวิทยา',
  school_address: '123 ถนนทดสอบ ต.ในเมือง อ.เมือง จ.ขอนแก่น 40000',
  school_phone: '043-000-111',
  school_email: 'info@test.ac.th',
  school_map_query: 'โรงเรียนทดสอบวิทยา ขอนแก่น',
};

const EDITOR_ONLY_MARKERS = [
  'แยกเป็นบล็อกย่อย',
  'ตั้งค่าแผนที่ Google Maps',
  'เพิ่มลิงก์นำทาง Google Maps',
  'ใส่ลิงก์วิดีโอ',
  'ใส่ลิงก์เอกสาร',
];

describe('BLOCK_COMPONENTS contract (all blocks)', () => {
  const entries = Object.entries(BLOCK_COMPONENTS);

  it('registers visual blocks', () => {
    expect(entries.length).toBeGreaterThanOrEqual(25);
  });

  describe.each(entries)('block: %s', (type, Component) => {
    it('renders non-empty DOM in editable mode with empty props', () => {
      const { container } = render(
        <Component
          editable={true}
          siteSettings={MOCK_SITE_SETTINGS}
          onPatchProps={vi.fn()}
          editorContext={{}}
        />
      );
      expect(container.firstChild).not.toBeNull();
      expect(container.innerHTML.trim().length).toBeGreaterThan(0);
    });

    it('never leaks editor-only chrome in public mode with empty props', () => {
      const { container } = render(
        <Component
          editable={false}
          siteSettings={MOCK_SITE_SETTINGS}
        />
      );
      expect(container.querySelector('.inline-editable-text')).toBeNull();
      const text = container.textContent || '';
      for (const marker of EDITOR_ONLY_MARKERS) {
        expect(text, `public render of "${type}" leaked "${marker}"`).not.toContain(marker);
      }
    });
  });
});

describe('ContactCardBlock inline map contract', () => {
  it('shows Google Maps placeholder and inline editor when empty in editable mode', () => {
    const onPatchProps = vi.fn();
    const { getByText, getByPlaceholderText } = render(
      <ContactCardBlock
        editable={true}
        mapEmbedUrl=""
        externalMapUrl=""
        siteSettings={MOCK_SITE_SETTINGS}
        onPatchProps={onPatchProps}
      />
    );

    expect(getByText('ยังไม่ได้กำหนดแผนที่ Google Maps')).toBeTruthy();
    fireEvent.click(getByText('ตั้งค่าแผนที่ Google Maps'));

    const input = getByPlaceholderText(/โรงเรียนตัวอย่าง/);
    fireEvent.change(input, { target: { value: 'โรงเรียนทดสอบวิทยา' } });
    fireEvent.click(getByText('ใช้แผนที่นี้'));

    expect(onPatchProps).toHaveBeenCalledTimes(1);
    expect(onPatchProps.mock.calls[0][0].mapEmbedUrl).toContain('https://maps.google.com/maps?q=');
  });

  it('hides map iframe in public mode when mapEmbedUrl is empty', () => {
    const { container } = render(
      <ContactCardBlock editable={false} mapEmbedUrl="" siteSettings={MOCK_SITE_SETTINGS} />
    );
    expect(container.querySelector('iframe')).toBeNull();
  });
});

describe('DocumentListBlock inline URL contract', () => {
  it('allows setting a document URL inline when empty in editable mode', () => {
    const onPatchProps = vi.fn();
    const { getByText, getByPlaceholderText } = render(
      <DocumentListBlock
        editable={true}
        items={[{ title: 'กำหนดการ', description: '', category: '', date: '', url: '' }]}
        onPatchProps={onPatchProps}
      />
    );

    fireEvent.click(getByText('ใส่ลิงก์เอกสาร'));
    const input = getByPlaceholderText(/วาง URL ไฟล์/);
    fireEvent.change(input, { target: { value: 'https://example.com/schedule.pdf' } });
    fireEvent.click(getByText('บันทึก'));

    expect(onPatchProps).toHaveBeenCalledWith({
      items: [
        expect.objectContaining({
          title: 'กำหนดการ',
          url: 'https://example.com/schedule.pdf',
        }),
      ],
    });
  });
});

describe('VideoEmbedBlock inline URL contract', () => {
  it('allows setting a video URL inline when empty in editable mode', () => {
    const onPatchProps = vi.fn();
    const { getByText, getByPlaceholderText } = render(
      <VideoEmbedBlock editable={true} url="" onPatchProps={onPatchProps} />
    );

    fireEvent.click(getByText('ใส่ลิงก์วิดีโอ'));
    const input = getByPlaceholderText('https://www.youtube.com/watch?v=...');
    fireEvent.change(input, { target: { value: 'https://youtu.be/dQw4w9WgXcQ' } });
    fireEvent.click(getByText('ใช้วิดีโอนี้'));

    expect(onPatchProps).toHaveBeenCalledWith({ url: 'https://youtu.be/dQw4w9WgXcQ' });
  });
});

describe('SchoolHistory split and composable sub-blocks contract', () => {
  it('shows split hint banner in legacy SchoolHistoryBlock when editable', () => {
    const { getByText } = render(
      <SchoolHistoryBlock editable={true} siteSettings={MOCK_SITE_SETTINGS} />
    );
    expect(getByText(/แยกเป็นบล็อกย่อย/)).toBeTruthy();
  });

  it('splits SchoolHistoryBlock into 3 composable sub-blocks', () => {
    const split = splitSchoolHistoryBlock(
      {
        title: 'ประวัติโรงเรียน',
        historyParagraphs: ['ย่อหน้าที่ 1'],
        missions: ['พันธกิจ 1'],
      },
      MOCK_SITE_SETTINGS
    );
    expect(split.map((b) => b.type)).toEqual([
      'school_identity_header',
      'school_history_story',
      'school_vision_mission',
    ]);
  });

  it('renders inline add buttons for empty milestones/missions in sub-blocks', () => {
    const { getByText: getStoryText } = render(
      <SchoolHistoryStoryBlock editable={true} siteSettings={MOCK_SITE_SETTINGS} />
    );
    expect(getStoryText('เพิ่มย่อหน้าประวัติ')).toBeTruthy();
    expect(getStoryText('เพิ่มหมุดหมายสำคัญ')).toBeTruthy();
    expect(getStoryText('เพิ่มป้ายสรุป')).toBeTruthy();

    const { getByText: getVisionText } = render(
      <SchoolVisionMissionBlock editable={true} siteSettings={MOCK_SITE_SETTINGS} />
    );
    expect(getVisionText('เพิ่มพันธกิจ')).toBeTruthy();
  });
});
