import React, { useEffect, useRef, useState } from 'react';
import {
  Plus,
  Sparkles,
  Type,
  Columns2,
  BarChart3,
  LayoutGrid,
  Images,
  HelpCircle,
  Users,
  Building2,
  BookOpen,
  UserCheck,
  MapPin,
  Laptop,
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Code2,
  Blocks,
  ExternalLink,
  X,
  AlertCircle,
  FileText,
  Megaphone,
  Link2,
  Newspaper,
  Table2,
  Upload,
  Loader2,
  Video,
  Clock,
  FolderKanban,
  Phone,
  Minus,
  Paintbrush,
  LayoutPanelLeft,
  Undo2,
  Redo2,
  GripVertical,
  Monitor,
  Tablet,
  Smartphone,
  Trophy,
} from 'lucide-react';
import { uploadMedia } from '../../api';
import {
  broadcastPreviewUpdate,
  createPreviewChannelId,
  subscribePreviewChannel,
} from '../../utils/livePreview';
import BlockRenderer, { BLOCK_COMPONENTS, getBlockWrapperProps } from '../BlockRenderer';
import AdminImagePickerField from './AdminImagePickerField';
import VisualContentEditor from './VisualContentEditor';
import MediaLibraryPickerModal from './inline/MediaLibraryPickerModal';
import ColorPicker from './ui/ColorPicker';
import {
  PILLAR_ICON_OPTIONS,
  buildDefaultEmblems,
  buildDefaultIdentityRows,
  normalizeColorSwatches,
  parseSchoolProfile,
  splitSchoolBasicInfoBlock,
  splitSchoolHistoryBlock,
} from '../blocks/schoolProfileUtils';

export const BLOCK_DEFS = [
  {
    type: 'hero_banner',
    group: 'เลย์เอาต์และเนื้อหา',
    label: 'แบนเนอร์หัวข้อใหญ่',
    description: 'ส่วนหัวหน้าขนาดใหญ่ พร้อมปุ่ม CTA และรูปภาพ',
    icon: Sparkles,
    defaultProps: {
      variant: 'split',
      badge: 'แนะนำ',
      heading: 'หัวข้อหลักของหน้า',
      subheading: 'คำอธิบายสั้นๆ เกี่ยวกับหน้านี้',
      ctaText: 'ดูรายละเอียดเพิ่มเติม',
      ctaUrl: '#',
      imageUrl: '',
    },
  },
  {
    type: 'rich_text',
    group: 'เลย์เอาต์และเนื้อหา',
    label: 'เนื้อหาบทความ',
    description: 'หัวข้อและเนื้อหาข้อความยาว',
    icon: Type,
    defaultProps: {
      heading: 'หัวข้อเนื้อหา',
      content: 'เขียนรายละเอียดเนื้อหาที่นี่...',
      container: 'normal',
    },
  },
  {
    type: 'two_columns',
    group: 'เลย์เอาต์และเนื้อหา',
    label: '2 คอลัมน์ (ข้อความคู่รูป)',
    description: 'แบ่ง 2 คอลัมน์ ข้อความคู่กับรูปภาพ',
    icon: Columns2,
    defaultProps: {
      badge: '',
      heading: 'หัวข้อสองคอลัมน์',
      content: 'รายละเอียดเนื้อหาประกอบภาพ...',
      imageUrl: '',
      imagePosition: 'right',
    },
  },
  {
    type: 'stats_bar',
    group: 'เลย์เอาต์และเนื้อหา',
    label: 'แถบตัวเลขสถิติ',
    description: 'แถบตัวเลขสถิติสำคัญ',
    icon: BarChart3,
    defaultProps: {
      title: 'ตัวเลขสำคัญ',
      items: [
        { value: '100+', label: 'นักเรียน' },
        { value: '30+', label: 'บุคลากร' },
      ],
    },
  },
  {
    type: 'feature_grid',
    group: 'เลย์เอาต์และเนื้อหา',
    label: 'การ์ดจุดเด่น',
    description: 'การ์ดจุดเด่น / หัวข้อเป็นตาราง',
    icon: LayoutGrid,
    defaultProps: {
      title: 'จุดเด่นของเรา',
      subtitle: '',
      columns: 3,
      items: [
        { icon: 'Sparkles', title: 'จุดเด่นที่ 1', description: 'คำอธิบายสั้นๆ' },
        { icon: 'Rocket', title: 'จุดเด่นที่ 2', description: 'คำอธิบายสั้นๆ' },
        { icon: 'Trophy', title: 'จุดเด่นที่ 3', description: 'คำอธิบายสั้นๆ' },
      ],
    },
  },
  {
    type: 'image_gallery',
    group: 'สื่อและบุคลากร',
    label: 'แกลเลอรีรูปภาพ',
    description: 'แกลเลอรีรูปภาพหลายรูปพร้อมคำบรรยาย',
    icon: Images,
    defaultProps: {
      title: 'ภาพกิจกรรม',
      subtitle: '',
      columns: 3,
      images: [{ url: '', caption: '' }],
    },
  },
  {
    type: 'accordion_faq',
    group: 'สื่อและบุคลากร',
    label: 'คำถามที่พบบ่อย (FAQ)',
    description: 'รายการคำถาม-คำตอบแบบกดเปิดปิดได้',
    icon: HelpCircle,
    defaultProps: {
      title: 'คำถามที่พบบ่อย',
      subtitle: '',
      items: [{ question: 'คำถามตัวอย่าง?', answer: 'คำตอบสำหรับคำถามนี้...' }],
    },
  },
  {
    type: 'person_cards',
    group: 'สื่อและบุคลากร',
    label: 'การ์ดบุคคล',
    description: 'การ์ดแนะนำบุคคล ทีมงาน หรือผู้เชี่ยวชาญ',
    icon: Users,
    defaultProps: {
      title: 'คณะทำงาน',
      subtitle: '',
      members: [{ name: 'ชื่อ-สกุล', role: 'ตำแหน่ง', position: '', photo: '' }],
    },
  },
  {
    type: 'school_identity_header',
    group: 'ข้อมูลโรงเรียนอัตโนมัติ',
    label: 'หัวข้อข้อมูลสถานศึกษา',
    description: 'ส่วนหัวหน้า ป้ายกำกับ ชื่อหัวข้อ และคำอธิบายรอง',
    icon: Type,
    defaultProps: {
      badge: 'ข้อมูลสถานศึกษา',
      title: 'ข้อมูลพื้นฐานโรงเรียน',
      subtitle: '',
      align: 'center',
    },
  },
  {
    type: 'school_emblems',
    group: 'ข้อมูลโรงเรียนอัตโนมัติ',
    label: 'ตราสัญลักษณ์โรงเรียน',
    description: 'แกลเลอรีตราโรงเรียน เพิ่ม/ลบ/สลับลำดับและแก้คำบรรยายได้',
    icon: Images,
    defaultProps: {
      title: 'ตราสัญลักษณ์โรงเรียน',
      subtitle: '',
    },
  },
  {
    type: 'school_identity_table',
    group: 'ข้อมูลโรงเรียนอัตโนมัติ',
    label: 'ตารางเอกลักษณ์สถานศึกษา',
    description: 'ตารางยืดหยุ่น เลือกแถบสีประจำโรงเรียน แก้คำขวัญ เพิ่ม/สลับแถวได้',
    icon: Table2,
    defaultProps: {
      title: 'ข้อมูลพื้นฐานและเอกลักษณ์สถานศึกษา',
    },
  },
  {
    type: 'school_service_area',
    group: 'ข้อมูลโรงเรียนอัตโนมัติ',
    label: 'โรงเรียนในเขตพื้นที่บริการ',
    description: 'รายชื่อโรงเรียนเครือข่าย เพิ่ม/ลบ/แก้ไขได้อิสระ',
    icon: Building2,
    defaultProps: {
      title: 'โรงเรียนในเขตพื้นที่บริการ',
      subtitle: '',
      showCount: true,
    },
  },
  {
    type: 'school_basic_info',
    group: 'ข้อมูลโรงเรียนอัตโนมัติ',
    label: 'ข้อมูลพื้นฐานโรงเรียน (รวมชุดเดิม)',
    description: 'ดึงข้อมูลทั้งหมดรวมก้อนเดียว (แนะนำให้แยกเป็นบล็อกย่อย)',
    icon: Building2,
    defaultProps: {},
  },
  {
    type: 'school_history_story',
    group: 'ข้อมูลโรงเรียนอัตโนมัติ',
    label: 'ประวัติการก่อตั้ง & ไทม์ไลน์',
    description: 'ย่อหน้าประวัติ หมุดหมายสำคัญ และป้ายสรุป แก้ไขได้ทีละส่วน',
    icon: BookOpen,
    defaultProps: {},
  },
  {
    type: 'school_vision_mission',
    group: 'ข้อมูลโรงเรียนอัตโนมัติ',
    label: 'วิสัยทัศน์ พันธกิจ และคำขวัญ',
    description: 'วิสัยทัศน์ พันธกิจ คำขวัญ ปรัชญา และโมเดลการบริหาร',
    icon: Sparkles,
    defaultProps: {},
  },
  {
    type: 'school_history',
    group: 'ข้อมูลโรงเรียนอัตโนมัติ',
    label: 'ประวัติโรงเรียน (รวมชุดเดิม)',
    description: 'แสดงประวัติความเป็นมารวมก้อนเดียว (แนะนำให้แยกเป็นบล็อกย่อย)',
    icon: BookOpen,
    defaultProps: {},
  },
  {
    type: 'school_personnel',
    group: 'ข้อมูลโรงเรียนอัตโนมัติ',
    label: 'ทำเนียบบุคลากร',
    description: 'แสดงโครงสร้างบริหารและครูจากข้อมูลโรงเรียนอัตโนมัติ',
    icon: UserCheck,
    defaultProps: {},
  },
  {
    type: 'school_map',
    group: 'ข้อมูลโรงเรียนอัตโนมัติ',
    label: 'แผนผังอาคารเรียน (2D/3D)',
    description: 'แสดงแผนผังโรงเรียนแบบอินเทอร์แอกทีฟ',
    icon: MapPin,
    defaultProps: {},
  },
  {
    type: 'e_services_grid',
    group: 'ข้อมูลโรงเรียนอัตโนมัติ',
    label: 'ระบบสารสนเทศ (E-Service)',
    description: 'การ์ดบริการออนไลน์พร้อมตัวกรองหมวดหมู่ ช่องค้นหา และคู่มือ ซิงก์จากข้อมูลโรงเรียนอัตโนมัติ',
    icon: Laptop,
    defaultProps: {
      badge: 'ระบบสารสนเทศออนไลน์',
      title: 'ระบบสารสนเทศและบริการอิเล็กทรอนิกส์ (E-Service)',
      subtitle: 'ศูนย์รวมระบบสารสนเทศ การประเมินผลการเรียน และบริการออนไลน์สำหรับนักเรียน ครู ผู้ปกครอง และชุมชน',
      columns: 3,
      showFilter: true,
      showSearch: true,
      showImages: true,
    },
  },
  {
    type: 'callout_banner',
    group: 'เลย์เอาต์และเนื้อหา',
    label: 'ประกาศด่วน / CTA',
    description: 'แถบข้อความไฮไลต์พร้อมสี ไอคอน และปุ่มลิงก์',
    icon: Megaphone,
    defaultProps: {
      badge: 'ประกาศ',
      heading: 'เปิดรับสมัครนักเรียนใหม่ ประจำปีการศึกษา',
      description: 'สามารถตรวจสอบรายละเอียดและกรอกใบสมัครออนไลน์ได้ตั้งแต่วันนี้',
      tone: 'emerald',
      icon: 'Megaphone',
      ctaText: 'ดูรายละเอียด',
      ctaUrl: '#',
    },
  },
  {
    type: 'document_list',
    group: 'สื่อและบุคลากร',
    label: 'รายการเอกสาร / PDF',
    description: 'รวมประกาศ คำสั่ง ระเบียบการ พร้อมปุ่มเปิดดูและดาวน์โหลด',
    icon: FileText,
    defaultProps: {
      title: 'เอกสารดาวน์โหลด',
      subtitle: 'รวบรวมประกาศ ระเบียบการ และแบบฟอร์มที่สำคัญ',
      layout: 'list',
      items: [{ title: 'ตัวอย่างประกาศ.pdf', description: '', category: 'ทั่วไป', date: '', url: '' }],
    },
  },
  {
    type: 'quick_links_grid',
    group: 'เลย์เอาต์และเนื้อหา',
    label: 'ปุ่มลัดบริการ / ลิงก์',
    description: 'การ์ดไอคอนพร้อมลิงก์ไปยังระบบหรือหน่วยงานต่างๆ',
    icon: Link2,
    defaultProps: {
      title: 'บริการและลิงก์ที่เกี่ยวข้อง',
      subtitle: '',
      columns: 3,
      items: [
        { icon: 'Globe', color: 'emerald', title: 'ระบบบริการออนไลน์', description: 'เข้าสู่ระบบบริการสำหรับนักเรียนและครู', url: '#' },
      ],
    },
  },
  {
    type: 'news_feed',
    group: 'สื่อและบุคลากร',
    label: 'ข่าวสารล่าสุดอัตโนมัติ',
    description: 'ดึงข่าวล่าสุดจากระบบมาแสดงตามหมวดหมู่และจำนวน',
    icon: Newspaper,
    defaultProps: {
      title: 'ข่าวสารและประชาสัมพันธ์ล่าสุด',
      subtitle: '',
      category: '',
      limit: 6,
      layout: 'grid',
      viewAllText: 'ดูข่าวทั้งหมด',
      viewAllUrl: '/news',
    },
  },
  {
    type: 'announcement_ticker',
    group: 'เลย์เอาต์และเนื้อหา',
    label: 'แถบประกาศด่วนวิ่ง',
    description: 'แถบข้อความประกาศสำคัญพร้อมป้ายแจ้งเตือนและลิงก์',
    icon: Megaphone,
    defaultProps: {
      badge: 'ประกาศด่วน',
      text: 'ยินดีต้อนรับสู่เว็บไซต์สถานศึกษา',
      linkText: 'ดูประกาศทั้งหมด',
      linkUrl: '/news',
      tone: 'emerald',
    },
  },
  {
    type: 'director_message',
    group: 'ข้อมูลโรงเรียนอัตโนมัติ',
    label: 'สารจากผู้บริหาร',
    description: 'การ์ดรูปผู้บริหารพร้อมคำขวัญหรือข้อความต้อนรับ ดึงจากข้อมูลโรงเรียนได้อัตโนมัติ',
    icon: UserCheck,
    defaultProps: {
      badge: '',
      quote: '',
      name: '',
      role: '',
      photo: '',
      ctaText: 'โครงสร้างและบุคลากร',
      ctaUrl: '/pages/personnel',
      syncFromSettings: true,
    },
  },
  {
    type: 'pride_showcase',
    group: 'ข้อมูลโรงเรียนอัตโนมัติ',
    label: 'ผลงานและความภาคภูมิใจ',
    description: 'ดึงข่าวผลงาน รางวัล และเกียรติบัตรมาแสดงแบบเด่นพร้อมการ์ดรองพื้นหลังเข้ม',
    icon: Trophy,
    defaultProps: {
      badge: 'Pride & Awards',
      title: 'ผลงานและความภาคภูมิใจ',
      category: '',
      limit: 4,
      viewAllText: 'ทั้งหมด',
      viewAllUrl: '/news',
    },
  },
  {
    type: 'contact_info_bar',
    group: 'ข้อมูลโรงเรียนอัตโนมัติ',
    label: 'แถบข้อมูลติดต่อและเวลาทำการ',
    description: 'แถบเบอร์โทร อีเมล และเวลาทำการ จัดวางและเปิด/ปิดแต่ละรายการได้เอง',
    icon: Phone,
    defaultProps: {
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
  {
    type: 'data_table',
    group: 'เลย์เอาต์และเนื้อหา',
    label: 'ตารางข้อมูล',
    description: 'สร้างตารางกำหนดการ แผนการเรียน หรือข้อมูลเปรียบเทียบ',
    icon: Table2,
    defaultProps: {
      title: 'ตารางข้อมูล',
      subtitle: '',
      striped: true,
      caption: '',
      headers: ['หัวข้อ', 'รายละเอียด', 'หมายเหตุ'],
      rows: [['รายการที่ 1', 'ข้อมูลตัวอย่าง', '-']],
    },
  },
  {
    type: 'video_embed',
    group: 'สื่อและบุคลากร',
    label: 'ฝังวิดีโอ (YouTube/FB)',
    description: 'แสดงวิดีโอแนะนำโรงเรียนหรือคลิปกิจกรรม',
    icon: Video,
    defaultProps: {
      title: '',
      subtitle: '',
      url: '',
      caption: '',
      aspectRatio: '16/9',
    },
  },
  {
    type: 'timeline',
    group: 'เลย์เอาต์และเนื้อหา',
    label: 'ไทม์ไลน์ / กำหนดการ',
    description: 'เรียงลำดับขั้นตอน วันที่ หรือเหตุการณ์สำคัญ',
    icon: Clock,
    defaultProps: {
      title: 'กำหนดการสำคัญ',
      subtitle: '',
      items: [
        { date: 'ระยะที่ 1', title: 'เปิดรับสมัคร', description: 'รายละเอียดขั้นตอนและเอกสารที่ต้องใช้' },
      ],
    },
  },
  {
    type: 'tabs_section',
    group: 'เลย์เอาต์และเนื้อหา',
    label: 'แท็บสลับเนื้อหา',
    description: 'แบ่งเนื้อหาเป็นหลายแท็บช่วยลดความยาวหน้าเว็บ',
    icon: FolderKanban,
    defaultProps: {
      title: '',
      subtitle: '',
      tabs: [
        { label: 'แท็บที่ 1', heading: 'หัวข้อแท็บที่ 1', content: 'รายละเอียดเนื้อหาในแท็บแรก...' },
        { label: 'แท็บที่ 2', heading: 'หัวข้อแท็บที่ 2', content: 'รายละเอียดเนื้อหาในแท็บที่สอง...' },
      ],
    },
  },
  {
    type: 'contact_card',
    group: 'ข้อมูลโรงเรียนอัตโนมัติ',
    label: 'ติดต่อ + แผนที่ Google Maps',
    description: 'ดึงเบอร์โทร อีเมล ที่อยู่โรงเรียน พร้อมฝัง Google Maps',
    icon: Phone,
    defaultProps: {
      title: 'ติดต่อโรงเรียน',
      subtitle: '',
      officeHours: 'จันทร์ – ศุกร์ เวลา 08.00 – 16.30 น.',
      mapEmbedUrl: '',
      externalMapUrl: '',
    },
  },
  {
    type: 'spacer_divider',
    group: 'เลย์เอาต์และเนื้อหา',
    label: 'ระยะห่าง / เส้นคั่น',
    description: 'เพิ่มช่องว่างหรือเส้นแบ่งส่วนเพื่อจัดจังหวะหน้าเว็บ',
    icon: Minus,
    defaultProps: {
      size: 'md',
      style: 'solid',
      label: '',
    },
  },
  {
    type: 'columns',
    group: 'เลย์เอาต์และเนื้อหา',
    label: 'คอลัมน์ซ้อนบล็อก (1–4)',
    description: 'แบ่ง 1–4 คอลัมน์แล้ววางบล็อกย่อยข้างในได้อย่างอิสระ',
    icon: LayoutPanelLeft,
    defaultProps: {
      layout: '2-equal',
      gap: 'md',
      align: 'top',
      columns: [
        [{ type: 'rich_text', props: { heading: 'คอลัมน์ซ้าย', content: 'ใส่เนื้อหาที่นี่...', container: 'normal' } }],
        [{ type: 'rich_text', props: { heading: 'คอลัมน์ขวา', content: 'ใส่เนื้อหาที่นี่...', container: 'normal' } }],
      ],
    },
  },
];

const BLOCK_MAP = Object.fromEntries(BLOCK_DEFS.map((d) => [d.type, d]));
const FEATURE_ICONS = [
  'Sparkles',
  'Brain',
  'Rocket',
  'Trophy',
  'Book',
  'Cpu',
  'Shield',
  'Users',
  'GraduationCap',
  'CheckCircle',
];

function safeParseBlocks(layoutData) {
  if (!layoutData) return [];
  if (Array.isArray(layoutData)) return layoutData;
  if (typeof layoutData === 'string') {
    const trimmed = layoutData.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

/**
 * Generates plain-text searchable fallback content from block array.
 */
export function extractTextFromBlocks(layoutData) {
  const blocks = safeParseBlocks(layoutData);
  const parts = [];
  for (const b of blocks) {
    const p = b?.props || {};
    if (p.heading) parts.push(p.heading);
    if (p.title) parts.push(p.title);
    if (p.subheading) parts.push(p.subheading);
    if (p.subtitle) parts.push(p.subtitle);
    if (p.content) parts.push(p.content);
    if (Array.isArray(p.items)) {
      for (const it of p.items) {
        if (it.title) parts.push(it.title);
        if (it.description) parts.push(it.description);
        if (it.question) parts.push(it.question);
        if (it.answer) parts.push(it.answer);
        if (it.label) parts.push(`${it.value || ''} ${it.label}`.trim());
      }
    }
    if (Array.isArray(p.members)) {
      for (const m of p.members) {
        if (m.name) parts.push(`${m.name} ${m.role || ''}`.trim());
      }
    }
  }
  return parts.filter(Boolean).join('\n');
}

/**
 * Converts legacy Markdown content into unified block JSON array so old Posts & Pages
 * open seamlessly inside VisualBlockEditor without losing any text, images, or PDFs.
 */
export function convertMarkdownToUnifiedBlocks(markdown = '') {
  if (!markdown || typeof markdown !== 'string' || !markdown.trim()) return [];
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let textBuf = [];
  let currentHeading = '';
  let imgBuf = [];
  let docBuf = [];

  const flushText = () => {
    const txt = textBuf.join('\n').trim();
    if (currentHeading || txt) {
      blocks.push({
        type: 'rich_text',
        props: { heading: currentHeading, content: txt, container: 'normal' },
      });
      currentHeading = '';
      textBuf = [];
    }
  };
  const flushImages = () => {
    if (imgBuf.length > 0) {
      blocks.push({
        type: 'image_gallery',
        props: {
          title: '',
          subtitle: '',
          columns: imgBuf.length === 1 ? 2 : imgBuf.length === 2 ? 2 : 3,
          images: [...imgBuf],
        },
      });
      imgBuf = [];
    }
  };
  const flushDocs = () => {
    if (docBuf.length > 0) {
      blocks.push({
        type: 'document_list',
        props: { title: 'เอกสารแนบ', subtitle: '', layout: 'list', items: [...docBuf] },
      });
      docBuf = [];
    }
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    const explicitPdf = trimmed.match(/^[@!]\[pdf(?::(.*?))?\]\((.*?)\)$/i);
    if (explicitPdf) {
      flushText();
      flushImages();
      docBuf.push({
        title: (explicitPdf[1] || 'เอกสารแนบ').trim(),
        description: '',
        category: '',
        date: '',
        url: (explicitPdf[2] || '').trim(),
      });
      continue;
    }
    const standalonePdf =
      trimmed.match(/^\[(.*?)\]\((.*?\.pdf(?:\?[^)]*)?)\)$/i) ||
      trimmed.match(/^\[(.*?\.pdf)\]\((.*?)\)$/i);
    if (standalonePdf) {
      flushText();
      flushImages();
      docBuf.push({
        title: standalonePdf[1].trim(),
        description: '',
        category: '',
        date: '',
        url: standalonePdf[2].trim(),
      });
      continue;
    }
    const imgMatch = trimmed.match(/^!\[(.*?)\]\((.*?)\)$/);
    if (imgMatch) {
      flushText();
      flushDocs();
      imgBuf.push({ url: imgMatch[2] || '', caption: imgMatch[1] || '', alt: imgMatch[1] || '' });
      continue;
    }
    if (trimmed === '---') {
      flushText();
      flushImages();
      flushDocs();
      blocks.push({ type: 'spacer_divider', props: { size: 'md', style: 'solid', label: '' } });
      continue;
    }
    const hMatch = trimmed.match(/^#{1,3}\s+(.*)$/);
    if (hMatch) {
      flushText();
      flushImages();
      flushDocs();
      currentHeading = hMatch[1].trim();
      continue;
    }
    if (trimmed === '') {
      flushImages();
      flushDocs();
      if (textBuf.length > 0) textBuf.push('');
      continue;
    }
    flushImages();
    flushDocs();
    textBuf.push(rawLine);
  }
  flushText();
  flushImages();
  flushDocs();
  return blocks;
}

export function getBlockSummary(block) {
  const p = block?.props || {};
  return p.heading || p.title || p.text || p.quote || p.name || p.officeHours || p.phone || p.email || p.badge || (p.content ? p.content.slice(0, 48) : '') || '';
}

const SCHOOL_DATA_LINKS = {
  school_map: { section: 'map', label: 'แก้ไขแผนที่โรงเรียน' },
  e_services_grid: { section: 'eservices', label: 'จัดการระบบ E-Service กลาง' },
};

export default function VisualBlockEditor({
  value = '[]',
  onChange,
  siteSettings,
  token,
  mediaList = [],
  onMediaUploaded,
  showNotification,
  onNavigateSchoolData,
  linkTargets = [],
  previewTitle = '',
  previewKind = 'page',
  seamless = false,
  studioMode = false,
  fullBleed = false,
  focusRequest = null,
  canvasHeader = null,
  documentSidebar = null,
  documentTabLabel = 'เอกสาร',
  sidebarOpen = true,
  onSidebarOpenChange = null,
}) {
  const [mode, setMode] = useState('visual'); // 'visual' | 'preview' | 'json'
  const [blocks, setBlocks] = useState(() => safeParseBlocks(value));
  const [lastSynced, setLastSynced] = useState(value);
  const [expandedIndex, setExpandedIndex] = useState(studioMode ? -1 : 0);
  const [inspectorTab, setInspectorTab] = useState('doc'); // 'doc' | 'block'
  const [mediaPickerState, setMediaPickerState] = useState({ open: false, onSelect: null });
  const [inserterOpen, setInserterOpen] = useState(false);
  const [insertAtIndex, setInsertAtIndex] = useState(null);
  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);
  const [dragIdx, setDragIdx] = useState(null);
  const [dragOverIdx, setDragOverIdx] = useState(null);
  const [previewDevice, setPreviewDevice] = useState('desktop'); // 'desktop' | 'tablet' | 'mobile'
  const [previewTabConnected, setPreviewTabConnected] = useState(false);
  const previewChannelIdRef = useRef(null);
  if (!previewChannelIdRef.current) {
    previewChannelIdRef.current = createPreviewChannelId();
  }
  const latestPreviewPayloadRef = useRef({
    blocks: [],
    title: previewTitle,
    kind: previewKind,
    fullBleed,
    siteSettings,
  });
  latestPreviewPayloadRef.current = {
    blocks,
    title: previewTitle,
    kind: previewKind,
    fullBleed,
    siteSettings,
  };

  useEffect(() => {
    const channelId = previewChannelIdRef.current;
    return subscribePreviewChannel(channelId, {
      onRequestSnapshot: () => {
        setPreviewTabConnected(true);
        broadcastPreviewUpdate(channelId, latestPreviewPayloadRef.current);
      },
    });
  }, []);

  useEffect(() => {
    if (!previewTabConnected) return;
    broadcastPreviewUpdate(previewChannelIdRef.current, {
      blocks,
      title: previewTitle,
      kind: previewKind,
      fullBleed,
      siteSettings,
    });
  }, [blocks, previewTitle, previewKind, fullBleed, siteSettings, previewTabConnected]);

  const handleOpenLivePreviewTab = () => {
    const channelId = previewChannelIdRef.current;
    broadcastPreviewUpdate(channelId, {
      blocks,
      title: previewTitle,
      kind: previewKind,
      fullBleed,
      siteSettings,
    });
    setPreviewTabConnected(true);
    const url = `/preview/page?channel=${encodeURIComponent(channelId)}`;
    const win = window.open(url, `school_cms_live_preview_${channelId}`);
    if (win) {
      win.focus();
    } else {
      showNotification?.('เบราว์เซอร์บล็อกหน้าต่างใหม่ กรุณาอนุญาตป๊อปอัปสำหรับเว็บไซต์นี้', 'error');
    }
  };
  const [jsonText, setJsonText] = useState(() => {
    const parsed = safeParseBlocks(value);
    return JSON.stringify(parsed, null, 2);
  });
  const [jsonError, setJsonError] = useState('');
  const [uploadingDocKey, setUploadingDocKey] = useState(null);
  const [openStyleIdx, setOpenStyleIdx] = useState(-1);

  if (value !== lastSynced) {
    setLastSynced(value);
    const parsed = safeParseBlocks(value);
    setBlocks(parsed);
    setJsonText(JSON.stringify(parsed, null, 2));
    setJsonError('');
    setPast([]);
    setFuture([]);
  }

  const commit = (nextBlocks) => {
    const prevSerialized = lastSynced || '[]';
    const serialized = JSON.stringify(nextBlocks);
    if (serialized !== prevSerialized) {
      setPast((prev) => [...prev.slice(-39), prevSerialized]);
      setFuture([]);
    }
    setBlocks(nextBlocks);
    setLastSynced(serialized);
    setJsonText(JSON.stringify(nextBlocks, null, 2));
    setJsonError('');
    onChange?.(serialized);
  };

  const handleUndo = () => {
    if (past.length === 0) return;
    const prevSerialized = past[past.length - 1];
    setPast((prev) => prev.slice(0, -1));
    setFuture((prev) => [lastSynced || '[]', ...prev.slice(0, 39)]);
    const parsed = safeParseBlocks(prevSerialized);
    setBlocks(parsed);
    setLastSynced(prevSerialized);
    setJsonText(JSON.stringify(parsed, null, 2));
    setJsonError('');
    onChange?.(prevSerialized);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const nextSerialized = future[0];
    setFuture((prev) => prev.slice(1));
    setPast((prev) => [...prev.slice(-39), lastSynced || '[]']);
    const parsed = safeParseBlocks(nextSerialized);
    setBlocks(parsed);
    setLastSynced(nextSerialized);
    setJsonText(JSON.stringify(parsed, null, 2));
    setJsonError('');
    onChange?.(nextSerialized);
  };

  const addBlock = (type) => {
    const def = BLOCK_MAP[type];
    const newBlock = { type, props: JSON.parse(JSON.stringify(def?.defaultProps || {})) };
    let next;
    let nextExpanded;
    if (insertAtIndex !== null && insertAtIndex >= 0 && insertAtIndex <= blocks.length) {
      next = [...blocks];
      next.splice(insertAtIndex, 0, newBlock);
      nextExpanded = insertAtIndex;
    } else {
      next = [...blocks, newBlock];
      nextExpanded = next.length - 1;
    }
    commit(next);
    setExpandedIndex(nextExpanded);
    if (studioMode) setInspectorTab('block');
    setInsertAtIndex(null);
    setInserterOpen(false);
  };

  const reorderBlock = (fromIdx, toIdx) => {
    if (fromIdx === null || toIdx === null || fromIdx === toIdx) return;
    if (fromIdx < 0 || fromIdx >= blocks.length || toIdx < 0 || toIdx >= blocks.length) return;
    const next = [...blocks];
    const [item] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, item);
    commit(next);
    setExpandedIndex(toIdx);
  };

  const updateBlockProps = (idx, patch) => {
    const next = blocks.map((b, i) =>
      i === idx ? { ...b, props: { ...(b.props || {}), ...patch } } : b
    );
    commit(next);
  };

  const updateBlockStyle = (idx, patch) => {
    const next = blocks.map((b, i) => {
      if (i !== idx) return b;
      const merged = { ...(b.style || {}), ...patch };
      // Clean empty/default keys to keep JSON tidy
      if (!merged.bg || merged.bg === 'none') delete merged.bg;
      if (!merged.width || merged.width === 'default') delete merged.width;
      if (!merged.padding || merged.padding === 'default') delete merged.padding;
      if (!merged.anchorId) delete merged.anchorId;
      if (!merged.hideOnMobile) delete merged.hideOnMobile;
      if (!merged.hideOnDesktop) delete merged.hideOnDesktop;
      const copy = { ...b };
      if (Object.keys(merged).length > 0) {
        copy.style = merged;
      } else {
        delete copy.style;
      }
      return copy;
    });
    commit(next);
  };

  const moveBlock = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    commit(next);
    setExpandedIndex(target);
  };

  const duplicateBlock = (idx) => {
    const copy = JSON.parse(JSON.stringify(blocks[idx]));
    const next = [...blocks];
    next.splice(idx + 1, 0, copy);
    commit(next);
    setExpandedIndex(idx + 1);
  };

  const canvasScrollRef = useRef(null);

  useEffect(() => {
    if (!focusRequest || typeof focusRequest.index !== 'number') return;
    const targetIdx = focusRequest.index;
    setMode('visual');
    setExpandedIndex(targetIdx);
    if (studioMode && focusRequest.openInspector !== false) {
      setInspectorTab('block');
    }
    window.setTimeout(() => {
      const container = canvasScrollRef.current;
      if (!container) return;
      const el = container.querySelector(`[data-block-index="${targetIdx}"]`);
      if (el) {
        const containerRect = container.getBoundingClientRect();
        const elRect = el.getBoundingClientRect();
        const targetTop =
          container.scrollTop + (elRect.top - containerRect.top) - 24;
        container.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
      }
    }, 60);
  }, [focusRequest?.index, focusRequest?.nonce, focusRequest?.openInspector, studioMode]);

  const toggleBlockHidden = (idx) => {
    const next = blocks.map((b, i) => {
      if (i !== idx) return b;
      const copy = { ...b };
      if (copy.hidden) {
        delete copy.hidden;
      } else {
        copy.hidden = true;
      }
      return copy;
    });
    commit(next);
  };

  const deleteBlock = (idx) => {
    const next = blocks.filter((_, i) => i !== idx);
    commit(next);
    setExpandedIndex(next.length > 0 ? Math.min(idx, next.length - 1) : -1);
  };

  const handleJsonChange = (text) => {
    setJsonText(text);
    try {
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) {
        setJsonError('JSON ต้องเป็น Array ของบล็อก เช่น [ { "type": "rich_text", "props": {} } ]');
        return;
      }
      setJsonError('');
      setBlocks(parsed);
      const serialized = JSON.stringify(parsed);
      setLastSynced(serialized);
      onChange?.(serialized);
    } catch (err) {
      setJsonError(`รูปแบบ JSON ไม่ถูกต้อง: ${err.message}`);
    }
  };

  const groups = ['เลย์เอาต์และเนื้อหา', 'สื่อและบุคลากร', 'ข้อมูลโรงเรียนอัตโนมัติ'];

  const renderBlockFields = (block, idx) => {
    const p = block.props || {};
    const update = (patch) => updateBlockProps(idx, patch);
    const pickerProps = { token, mediaList, onMediaUploaded, showNotification };

    const inputCls =
      'w-full py-2 px-3 bg-neutral-50 rounded-lg border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none';
    const labelCls = 'block text-[11px] font-semibold text-neutral-600 mb-1';

    switch (block.type) {
      case 'hero_banner':
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>รูปแบบการแสดงผล</label>
                <select
                  value={p.variant || 'split'}
                  onChange={(e) => update({ variant: e.target.value })}
                  className={inputCls}
                >
                  <option value="fullscreen">ภาพเต็มจอ (Fullscreen)</option>
                  <option value="split">2 คอลัมน์ (ข้อความซ้าย / รูปขวา)</option>
                  <option value="centered">จัดกึ่งกลาง (Centered)</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>ป้ายกำกับด้านบน (Badge)</label>
                <input
                  type="text"
                  value={p.badge || ''}
                  onChange={(e) => update({ badge: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>หัวข้อหลัก (Heading)</label>
              <input
                type="text"
                value={p.heading || ''}
                onChange={(e) => update({ heading: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>คำอธิบายรอง (Subheading)</label>
              <textarea
                rows={2}
                value={p.subheading || ''}
                onChange={(e) => update({ subheading: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>ข้อความปุ่ม (CTA Text)</label>
                <input
                  type="text"
                  value={p.ctaText || ''}
                  onChange={(e) => update({ ctaText: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>ลิงก์ปุ่ม (CTA URL)</label>
                <input
                  type="text"
                  value={p.ctaUrl || ''}
                  onChange={(e) => update({ ctaUrl: e.target.value })}
                  className={`${inputCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelCls}>ข้อความปุ่มรอง (ไม่บังคับ)</label>
                <input
                  type="text"
                  value={p.secondaryCtaText || ''}
                  onChange={(e) => update({ secondaryCtaText: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>ลิงก์ปุ่มรอง (ไม่บังคับ)</label>
                <input
                  type="text"
                  value={p.secondaryCtaUrl || ''}
                  onChange={(e) => update({ secondaryCtaUrl: e.target.value })}
                  className={`${inputCls} font-mono`}
                />
              </div>
            </div>
            {p.variant === 'fullscreen' && (
              <div className="p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-neutral-600">
                  <span>ความเข้มสีทับรูปพื้นหลัง</span>
                  <span className="tabular-nums text-emerald-700">{p.overlayOpacity ?? 70}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={p.overlayOpacity ?? 70}
                  onChange={(e) => update({ overlayOpacity: Number(e.target.value) })}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
              </div>
            )}
            <AdminImagePickerField
              label="รูปภาพประกอบ (Image URL)"
              value={p.imageUrl || ''}
              onChange={(url) => update({ imageUrl: url })}
              previewShape="banner"
              {...pickerProps}
            />
          </div>
        );

      case 'rich_text':
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className={labelCls}>หัวข้อ (Heading)</label>
                <input
                  type="text"
                  value={p.heading || ''}
                  onChange={(e) => update({ heading: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>ความกว้างกล่อง</label>
                <select
                  value={p.container || 'normal'}
                  onChange={(e) => update({ container: e.target.value })}
                  className={inputCls}
                >
                  <option value="normal">ปกติ (Normal)</option>
                  <option value="narrow">แคบอ่านง่าย (Narrow)</option>
                </select>
              </div>
            </div>
            <div>
              <label className={labelCls}>เนื้อหาข้อความ</label>
              <VisualContentEditor
                value={p.content || ''}
                onChange={(nextContent) => update({ content: nextContent })}
                token={token}
                mediaList={mediaList}
                onMediaUploaded={onMediaUploaded}
                showNotification={showNotification}
                linkTargets={linkTargets}
                embedded={true}
                placeholder='เริ่มพิมพ์เนื้อหาหรือกด "เพิ่มย่อหน้า/หัวข้อ" ด้านบน'
              />
            </div>
          </div>
        );

      case 'two_columns':
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>ตำแหน่งรูปภาพ</label>
                <select
                  value={p.imagePosition || 'right'}
                  onChange={(e) => update({ imagePosition: e.target.value })}
                  className={inputCls}
                >
                  <option value="right">รูปอยู่ด้านขวา</option>
                  <option value="left">รูปอยู่ด้านซ้าย</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>ป้ายกำกับ (Badge)</label>
                <input
                  type="text"
                  value={p.badge || ''}
                  onChange={(e) => update({ badge: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>หัวข้อ</label>
              <input
                type="text"
                value={p.heading || ''}
                onChange={(e) => update({ heading: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>เนื้อหา</label>
              <VisualContentEditor
                value={p.content || ''}
                onChange={(nextContent) => update({ content: nextContent })}
                token={token}
                mediaList={mediaList}
                onMediaUploaded={onMediaUploaded}
                showNotification={showNotification}
                linkTargets={linkTargets}
                embedded={true}
                placeholder='เริ่มพิมพ์เนื้อหาหรือกด "เพิ่มย่อหน้า/หัวข้อ" ด้านบน'
              />
            </div>
            <AdminImagePickerField
              label="รูปภาพประกอบ"
              value={p.imageUrl || ''}
              onChange={(url) => update({ imageUrl: url })}
              previewShape="banner"
              {...pickerProps}
            />
          </div>
        );

      case 'stats_bar': {
        const items = Array.isArray(p.items) ? p.items : [];
        return (
          <div className="space-y-3">
            <div>
              <label className={labelCls}>หัวข้อแถบสถิติ (ไม่บังคับ)</label>
              <input
                type="text"
                value={p.title || ''}
                onChange={(e) => update({ title: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="space-y-2">
              <label className={labelCls}>รายการตัวเลข</label>
              {items.map((item, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="ค่า เช่น 500+"
                    value={item.value || ''}
                    onChange={(e) => {
                      const next = items.map((it, j) =>
                        j === i ? { ...it, value: e.target.value } : it
                      );
                      update({ items: next });
                    }}
                    className={`${inputCls} w-28 font-bold`}
                  />
                  <input
                    type="text"
                    placeholder="คำอธิบาย เช่น นักเรียนทั้งหมด"
                    value={item.label || ''}
                    onChange={(e) => {
                      const next = items.map((it, j) =>
                        j === i ? { ...it, label: e.target.value } : it
                      );
                      update({ items: next });
                    }}
                    className={inputCls}
                  />
                  <button
                    type="button"
                    onClick={() => update({ items: items.filter((_, j) => j !== i) })}
                    className="p-1.5 text-neutral-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => update({ items: [...items, { value: '', label: '' }] })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold cursor-pointer"
              >
                <Plus className="w-3 h-3" /> เพิ่มตัวเลขสถิติ
              </button>
            </div>
          </div>
        );
      }

      case 'feature_grid': {
        const items = Array.isArray(p.items) ? p.items : [];
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className={labelCls}>หัวข้อ</label>
                <input
                  type="text"
                  value={p.title || ''}
                  onChange={(e) => update({ title: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>จำนวนคอลัมน์</label>
                <select
                  value={p.columns || 3}
                  onChange={(e) => update({ columns: Number(e.target.value) })}
                  className={inputCls}
                >
                  <option value={2}>2 คอลัมน์</option>
                  <option value={3}>3 คอลัมน์</option>
                  <option value={4}>4 คอลัมน์</option>
                </select>
              </div>
            </div>
            <div>
              <label className={labelCls}>คำอธิบายรอง</label>
              <input
                type="text"
                value={p.subtitle || ''}
                onChange={(e) => update({ subtitle: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="space-y-2">
              <label className={labelCls}>รายการการ์ดจุดเด่น</label>
              {items.map((item, i) => (
                <div
                  key={i}
                  className="p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <select
                      value={item.icon || 'Sparkles'}
                      onChange={(e) => {
                        const next = items.map((it, j) =>
                          j === i ? { ...it, icon: e.target.value } : it
                        );
                        update({ items: next });
                      }}
                      className={`${inputCls} w-36`}
                    >
                      {FEATURE_ICONS.map((ic) => (
                        <option key={ic} value={ic}>
                          {ic}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="ชื่อจุดเด่น"
                      value={item.title || ''}
                      onChange={(e) => {
                        const next = items.map((it, j) =>
                          j === i ? { ...it, title: e.target.value } : it
                        );
                        update({ items: next });
                      }}
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() => update({ items: items.filter((_, j) => j !== i) })}
                      className="p-1.5 text-neutral-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="คำอธิบายสั้นๆ"
                    value={item.description || ''}
                    onChange={(e) => {
                      const next = items.map((it, j) =>
                        j === i ? { ...it, description: e.target.value } : it
                      );
                      update({ items: next });
                    }}
                    className={inputCls}
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  update({
                    items: [...items, { icon: 'Sparkles', title: '', description: '' }],
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold cursor-pointer"
              >
                <Plus className="w-3 h-3" /> เพิ่มการ์ด
              </button>
            </div>
          </div>
        );
      }

      case 'image_gallery': {
        const images = Array.isArray(p.images) ? p.images : [];
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className={labelCls}>หัวข้อแกลเลอรี</label>
                <input
                  type="text"
                  value={p.title || ''}
                  onChange={(e) => update({ title: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>จำนวนคอลัมน์</label>
                <select
                  value={p.columns || 3}
                  onChange={(e) => update({ columns: Number(e.target.value) })}
                  className={inputCls}
                >
                  <option value={2}>2 รูป/แถว</option>
                  <option value={3}>3 รูป/แถว</option>
                  <option value={4}>4 รูป/แถว</option>
                </select>
              </div>
            </div>
            <div className="space-y-2.5">
              {images.map((img, i) => (
                <div
                  key={i}
                  className="p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <AdminImagePickerField
                        label={`รูปภาพที่ ${i + 1}`}
                        value={img.url || ''}
                        onChange={(url) => {
                          const next = images.map((it, j) => (j === i ? { ...it, url } : it));
                          update({ images: next });
                        }}
                        previewShape="banner"
                        {...pickerProps}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => update({ images: images.filter((_, j) => j !== i) })}
                      className="p-1.5 text-neutral-400 hover:text-red-600 cursor-pointer mt-5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="คำบรรยายใต้ภาพ (Caption)"
                    value={img.caption || ''}
                    onChange={(e) => {
                      const next = images.map((it, j) =>
                        j === i ? { ...it, caption: e.target.value } : it
                      );
                      update({ images: next });
                    }}
                    className={inputCls}
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() => update({ images: [...images, { url: '', caption: '' }] })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold cursor-pointer"
              >
                <Plus className="w-3 h-3" /> เพิ่มรูปภาพ
              </button>
            </div>
          </div>
        );
      }

      case 'accordion_faq': {
        const items = Array.isArray(p.items) ? p.items : [];
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>หัวข้อ</label>
                <input
                  type="text"
                  value={p.title || ''}
                  onChange={(e) => update({ title: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>คำอธิบายรอง</label>
                <input
                  type="text"
                  value={p.subtitle || ''}
                  onChange={(e) => update({ subtitle: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="space-y-2">
              {items.map((item, i) => (
                <div
                  key={i}
                  className="p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder={`คำถามที่ ${i + 1}`}
                      value={item.question || ''}
                      onChange={(e) => {
                        const next = items.map((it, j) =>
                          j === i ? { ...it, question: e.target.value } : it
                        );
                        update({ items: next });
                      }}
                      className={`${inputCls} font-semibold`}
                    />
                    <button
                      type="button"
                      onClick={() => update({ items: items.filter((_, j) => j !== i) })}
                      className="p-1.5 text-neutral-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="คำตอบ..."
                    value={item.answer || ''}
                    onChange={(e) => {
                      const next = items.map((it, j) =>
                        j === i ? { ...it, answer: e.target.value } : it
                      );
                      update({ items: next });
                    }}
                    className={inputCls}
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() => update({ items: [...items, { question: '', answer: '' }] })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold cursor-pointer"
              >
                <Plus className="w-3 h-3" /> เพิ่มคำถาม
              </button>
            </div>
          </div>
        );
      }

      case 'person_cards': {
        const members = Array.isArray(p.members) ? p.members : [];
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>หัวข้อ</label>
                <input
                  type="text"
                  value={p.title || ''}
                  onChange={(e) => update({ title: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>คำอธิบายรอง</label>
                <input
                  type="text"
                  value={p.subtitle || ''}
                  onChange={(e) => update({ subtitle: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="space-y-2.5">
              {members.map((m, i) => (
                <div
                  key={i}
                  className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-neutral-500">
                      บุคคลที่ {i + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => update({ members: members.filter((_, j) => j !== i) })}
                      className="p-1 text-neutral-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="ชื่อ-สกุล"
                      value={m.name || ''}
                      onChange={(e) => {
                        const next = members.map((it, j) =>
                          j === i ? { ...it, name: e.target.value } : it
                        );
                        update({ members: next });
                      }}
                      className={inputCls}
                    />
                    <input
                      type="text"
                      placeholder="บทบาท/ตำแหน่ง (เช่น ผู้อำนวยการ)"
                      value={m.role || ''}
                      onChange={(e) => {
                        const next = members.map((it, j) =>
                          j === i ? { ...it, role: e.target.value } : it
                        );
                        update({ members: next });
                      }}
                      className={inputCls}
                    />
                    <input
                      type="text"
                      placeholder="วิทยฐานะ/รายละเอียดเพิ่มเติม"
                      value={m.position || ''}
                      onChange={(e) => {
                        const next = members.map((it, j) =>
                          j === i ? { ...it, position: e.target.value } : it
                        );
                        update({ members: next });
                      }}
                      className={inputCls}
                    />
                    <input
                      type="text"
                      placeholder="กลุ่มงาน/ฝ่าย (เช่น ผู้บริหารสถานศึกษา)"
                      value={m.group || ''}
                      onChange={(e) => {
                        const next = members.map((it, j) =>
                          j === i ? { ...it, group: e.target.value } : it
                        );
                        update({ members: next });
                      }}
                      className={inputCls}
                    />
                  </div>
                  <textarea
                    rows={2}
                    placeholder="คำขวัญ / วิสัยทัศน์ / คำอธิบายสั้นๆ (Quote)"
                    value={m.quote || ''}
                    onChange={(e) => {
                      const next = members.map((it, j) =>
                        j === i ? { ...it, quote: e.target.value } : it
                      );
                      update({ members: next });
                    }}
                    className={inputCls}
                  />
                  <AdminImagePickerField
                    label="รูปถ่าย"
                    value={m.photo || ''}
                    onChange={(photo) => {
                      const next = members.map((it, j) => (j === i ? { ...it, photo } : it));
                      update({ members: next });
                    }}
                    previewShape="portrait"
                    {...pickerProps}
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  update({
                    members: [
                      ...members,
                      { name: '', role: '', position: '', group: '', quote: '', photo: '' },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold cursor-pointer"
              >
                <Plus className="w-3 h-3" /> เพิ่มบุคคล
              </button>
            </div>
          </div>
        );
      }

      case 'school_basic_info': {
        let profile = {};
        try {
          profile = siteSettings?.school_profile_json
            ? JSON.parse(siteSettings.school_profile_json)
            : {};
        } catch {
          profile = {};
        }
        const colorsObj = p.colors || {};
        const paliObj = p.paliMotto || {};
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className={labelCls}>หัวข้อหลัก</label>
                <input
                  type="text"
                  value={p.title || ''}
                  placeholder="ข้อมูลพื้นฐานโรงเรียน"
                  onChange={(e) => update({ title: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>คำอธิบายรอง</label>
                <input
                  type="text"
                  value={p.subtitle || ''}
                  placeholder={profile.subtitle || siteSettings?.school_subtitle || ''}
                  onChange={(e) => update({ subtitle: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className={labelCls}>ชื่อเต็มโรงเรียน</label>
                <input
                  type="text"
                  value={p.schoolFullName || ''}
                  placeholder={profile.schoolFullName || siteSettings?.school_name || ''}
                  onChange={(e) => update({ schoolFullName: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>อักษรย่อ</label>
                <input
                  type="text"
                  value={p.abbreviation ?? ''}
                  placeholder={profile.abbreviation || siteSettings?.school_short_name || ''}
                  onChange={(e) => update({ abbreviation: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="pt-2 border-t border-neutral-100 space-y-2.5">
              <div className="text-[11px] font-bold text-neutral-700">ตราสัญลักษณ์โรงเรียน</div>
              <AdminImagePickerField
                label="ตราโรงเรียน (2D Graphic)"
                value={p.emblem2d || ''}
                placeholder={profile.emblem2d || siteSettings?.logo_url || '/images/placeholder-logo.svg'}
                onChange={(url) => update({ emblem2d: url })}
                previewShape="square"
                {...pickerProps}
              />
              <AdminImagePickerField
                label="ตราโรงเรียน (3D / รูปที่สอง - เว้นว่างได้)"
                value={p.emblem3d || ''}
                placeholder={profile.emblem3d || ''}
                onChange={(url) => update({ emblem3d: url })}
                previewShape="square"
                {...pickerProps}
              />
              <div>
                <label className={labelCls}>ความหมายตราสัญลักษณ์</label>
                <textarea
                  rows={2}
                  value={p.emblemMeaning || ''}
                  placeholder={profile.emblemMeaning || ''}
                  onChange={(e) => update({ emblemMeaning: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="pt-2 border-t border-neutral-100 space-y-2.5">
              <div className="text-[11px] font-bold text-neutral-700">อัตลักษณ์ คำขวัญ และวิสัยทัศน์</div>
              <div>
                <label className={labelCls}>สีประจำโรงเรียน</label>
                <input
                  type="text"
                  value={colorsObj.primary || ''}
                  placeholder={profile.colors?.primary || 'เช่น เขียว - ขาว'}
                  onChange={(e) =>
                    update({ colors: { ...colorsObj, primary: e.target.value } })
                  }
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className={labelCls}>คติพจน์ (บาลี/หลัก)</label>
                  <input
                    type="text"
                    value={paliObj.pali || ''}
                    placeholder={profile.paliMotto?.pali || ''}
                    onChange={(e) =>
                      update({ paliMotto: { ...paliObj, pali: e.target.value } })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>ความหมายคติพจน์</label>
                  <input
                    type="text"
                    value={paliObj.meaning || ''}
                    placeholder={profile.paliMotto?.meaning || ''}
                    onChange={(e) =>
                      update({ paliMotto: { ...paliObj, meaning: e.target.value } })
                    }
                    className={inputCls}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>คำขวัญโรงเรียน</label>
                <input
                  type="text"
                  value={p.motto || ''}
                  placeholder={profile.basicMotto || profile.motto || siteSettings?.school_motto || ''}
                  onChange={(e) => update({ motto: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>วิสัยทัศน์</label>
                <textarea
                  rows={2}
                  value={p.vision || ''}
                  placeholder={profile.vision || siteSettings?.school_vision || ''}
                  onChange={(e) => update({ vision: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>ที่ตั้ง / เขตพื้นที่บริการ</label>
                <input
                  type="text"
                  value={p.serviceLocation || ''}
                  placeholder={profile.serviceLocation || siteSettings?.school_address || ''}
                  onChange={(e) => update({ serviceLocation: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="pt-2 border-t border-neutral-100 rounded-xl bg-amber-50/70 border border-amber-200/70 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="text-[11px] text-amber-900">
                <div className="font-bold">ต้องการปรับแต่งสี แถว หรือจัดลำดับอิสระ?</div>
                <div className="text-amber-800/80">แยกบล็อกรวมนี้เป็นบล็อกย่อย 3–4 บล็อกได้ทันที (กดย้อนกลับได้)</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const splitBlocks = splitSchoolBasicInfoBlock(p, siteSettings);
                  const next = [...blocks];
                  next.splice(idx, 1, ...splitBlocks);
                  commit(next);
                  setExpandedIndex(idx);
                  showNotification?.(`แยกเป็น ${splitBlocks.length} บล็อกย่อยเรียบร้อยแล้ว`, 'success');
                }}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                <Blocks className="w-3.5 h-3.5" />
                <span>แยกเป็นบล็อกย่อยอิสระ</span>
              </button>
            </div>

            {onNavigateSchoolData && (
              <div className="pt-2 border-t border-neutral-100 flex items-center justify-between gap-2 text-[11px] text-neutral-500">
                <span>ค่าที่เว้นว่างจะดึงจาก &ldquo;ข้อมูลโรงเรียน&rdquo; อัตโนมัติ</span>
                <button
                  type="button"
                  onClick={() => onNavigateSchoolData('profile')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold cursor-pointer"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>แก้ไขข้อมูลกลาง</span>
                </button>
              </div>
            )}
          </div>
        );
      }

      case 'school_identity_header': {
        const profile = parseSchoolProfile(siteSettings);
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className={labelCls}>ป้ายกำกับด้านบน (เว้นว่างเพื่อซ่อน)</label>
                <input
                  type="text"
                  value={p.badge !== undefined ? p.badge : 'ข้อมูลสถานศึกษา'}
                  placeholder="เช่น ข้อมูลสถานศึกษา"
                  onChange={(e) => update({ badge: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>การจัดวางข้อความ</label>
                <select
                  value={p.align === 'left' ? 'left' : 'center'}
                  onChange={(e) => update({ align: e.target.value })}
                  className={inputCls}
                >
                  <option value="center">กึ่งกลาง</option>
                  <option value="left">ชิดซ้าย</option>
                </select>
              </div>
            </div>
            <div>
              <label className={labelCls}>หัวข้อหลัก</label>
              <input
                type="text"
                value={p.title ?? 'ข้อมูลพื้นฐานโรงเรียน'}
                placeholder="ข้อมูลพื้นฐานโรงเรียน"
                onChange={(e) => update({ title: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>คำอธิบายรอง</label>
              <input
                type="text"
                value={p.subtitle || ''}
                placeholder={profile.subtitle || siteSettings?.school_subtitle || siteSettings?.school_name || ''}
                onChange={(e) => update({ subtitle: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
        );
      }

      case 'school_emblems': {
        const items = Array.isArray(p.items)
          ? p.items
          : buildDefaultEmblems(p, siteSettings);
        const setItems = (nextItems) => update({ items: nextItems });
        const moveItem = (from, to) => {
          if (to < 0 || to >= items.length) return;
          const next = [...items];
          const [moved] = next.splice(from, 1);
          next.splice(to, 0, moved);
          setItems(next);
        };
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className={labelCls}>หัวข้อส่วน (เว้นว่างเพื่อซ่อน)</label>
                <input
                  type="text"
                  value={p.title !== undefined ? p.title : 'ตราสัญลักษณ์โรงเรียน'}
                  onChange={(e) => update({ title: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>คำอธิบายรอง</label>
                <input
                  type="text"
                  value={p.subtitle ?? ''}
                  placeholder={`เครื่องหมายประจำ${siteSettings?.school_name || 'สถานศึกษา'}`}
                  onChange={(e) => update({ subtitle: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-neutral-100">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-neutral-700">
                  รายการรูปตรา ({items.length} รูป)
                </span>
                <button
                  type="button"
                  onClick={() => setItems(buildDefaultEmblems({}, siteSettings))}
                  className="text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
                >
                  โหลดค่าเริ่มต้นจากข้อมูลโรงเรียน
                </button>
              </div>
              {items.map((item, i) => (
                <div
                  key={i}
                  className="p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-neutral-600">รูปที่ {i + 1}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={i === 0}
                        onClick={() => moveItem(i, i - 1)}
                        className="p-1 rounded hover:bg-neutral-200 text-neutral-600 disabled:opacity-30 cursor-pointer"
                        title="เลื่อนขึ้น"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={i === items.length - 1}
                        onClick={() => moveItem(i, i + 1)}
                        className="p-1 rounded hover:bg-neutral-200 text-neutral-600 disabled:opacity-30 cursor-pointer"
                        title="เลื่อนลง"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setItems(items.filter((_, k) => k !== i))}
                        className="p-1 rounded hover:bg-rose-50 text-rose-600 cursor-pointer"
                        title="ลบรูปนี้"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <AdminImagePickerField
                    label="รูปตราสัญลักษณ์"
                    value={item.url || ''}
                    onChange={(url) => {
                      const next = [...items];
                      next[i] = { ...item, url };
                      setItems(next);
                    }}
                    previewShape="square"
                    {...pickerProps}
                  />
                  <div>
                    <label className={labelCls}>คำบรรยายใต้รูป</label>
                    <input
                      type="text"
                      value={item.caption || ''}
                      placeholder="เช่น ตราสัญลักษณ์รูปแบบดิจิทัล (Graphic)"
                      onChange={(e) => {
                        const next = [...items];
                        next[i] = { ...item, caption: e.target.value };
                        setItems(next);
                      }}
                      className={inputCls}
                    />
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setItems([...items, { url: '', caption: 'ตราสัญลักษณ์เพิ่มเติม' }])
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> เพิ่มรูปตรา
              </button>
            </div>
          </div>
        );
      }

      case 'school_identity_table': {
        const rows = Array.isArray(p.rows)
          ? p.rows
          : buildDefaultIdentityRows(p, siteSettings);
        const setRows = (nextRows) => update({ rows: nextRows });
        const patchRow = (i, patch) => {
          const next = [...rows];
          next[i] = { ...next[i], ...patch };
          setRows(next);
        };
        const moveRow = (from, to) => {
          if (to < 0 || to >= rows.length) return;
          const next = [...rows];
          const [moved] = next.splice(from, 1);
          next.splice(to, 0, moved);
          setRows(next);
        };

        const addRowByType = (type) => {
          const defaults = {
            abbreviation: {
              type: 'abbreviation',
              label: 'ชื่อ อักษรย่อ',
              abbreviation: siteSettings?.school_short_name || '',
              schoolFullName: siteSettings?.school_name || '',
            },
            colors: {
              type: 'colors',
              label: 'สีประจำโรงเรียน',
              value: 'เขียว - ขาว',
              swatches: [siteSettings?.theme_primary_color || '#059669', '#FFFFFF'],
            },
            motto_pali: {
              type: 'motto_pali',
              label: 'คติพจน์',
              pali: '',
              meaning: '',
            },
            motto: {
              type: 'motto',
              label: 'คำขวัญ',
              value: '',
              showPillars: true,
              pillars: [{ title: 'หัวข้อ', desc: 'คำอธิบายสั้นๆ', icon: 'Star' }],
            },
            vision: {
              type: 'vision',
              label: 'วิสัยทัศน์',
              value: '',
            },
            text: {
              type: 'text',
              label: 'หัวข้อใหม่',
              value: '',
            },
          };
          setRows([...rows, defaults[type] || defaults.text]);
        };

        return (
          <div className="space-y-3">
            <div>
              <label className={labelCls}>หัวข้อตาราง (เว้นว่างเพื่อซ่อน)</label>
              <input
                type="text"
                value={
                  p.title !== undefined
                    ? p.title
                    : 'ข้อมูลพื้นฐานและเอกลักษณ์สถานศึกษา'
                }
                onChange={(e) => update({ title: e.target.value })}
                className={inputCls}
              />
            </div>

            <div className="space-y-2.5 pt-2 border-t border-neutral-100">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-bold text-neutral-700">
                  แถวข้อมูล ({rows.length} แถว)
                </span>
                <button
                  type="button"
                  onClick={() => setRows(buildDefaultIdentityRows({}, siteSettings))}
                  className="text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
                >
                  โหลดค่าเริ่มต้นจากข้อมูลโรงเรียน
                </button>
              </div>

              {rows.map((row, i) => {
                const type = row?.type || 'text';
                const swatches =
                  type === 'colors'
                    ? normalizeColorSwatches(row.swatches, siteSettings)
                    : [];
                const pillars = Array.isArray(row.pillars) ? row.pillars : [];

                return (
                  <div
                    key={i}
                    className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span className="text-[11px] font-bold text-neutral-700 truncate">
                          {i + 1}. {row.label || 'แถวข้อมูล'}
                        </span>
                        <select
                          value={type}
                          onChange={(e) => patchRow(i, { type: e.target.value })}
                          className="text-[11px] px-1.5 py-0.5 rounded-md border border-neutral-200 bg-white text-neutral-600 outline-none"
                        >
                          <option value="text">ข้อความทั่วไป</option>
                          <option value="abbreviation">ชื่อ/อักษรย่อ</option>
                          <option value="colors">สีประจำโรงเรียน</option>
                          <option value="motto_pali">คติพจน์</option>
                          <option value="motto">คำขวัญ + การ์ดย่อย</option>
                          <option value="vision">วิสัยทัศน์ (ไฮไลต์)</option>
                        </select>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          disabled={i === 0}
                          onClick={() => moveRow(i, i - 1)}
                          className="p-1 rounded hover:bg-neutral-200 text-neutral-600 disabled:opacity-30 cursor-pointer"
                          title="เลื่อนขึ้น"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={i === rows.length - 1}
                          onClick={() => moveRow(i, i + 1)}
                          className="p-1 rounded hover:bg-neutral-200 text-neutral-600 disabled:opacity-30 cursor-pointer"
                          title="เลื่อนลง"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setRows(rows.filter((_, k) => k !== i))}
                          className="p-1 rounded hover:bg-rose-50 text-rose-600 cursor-pointer"
                          title="ลบแถวนี้"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className={labelCls}>ชื่อหัวข้อแถว</label>
                      <input
                        type="text"
                        value={row.label || ''}
                        onChange={(e) => patchRow(i, { label: e.target.value })}
                        className={inputCls}
                      />
                    </div>

                    {type === 'abbreviation' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <label className={labelCls}>อักษรย่อ</label>
                          <input
                            type="text"
                            value={row.abbreviation || ''}
                            onChange={(e) => patchRow(i, { abbreviation: e.target.value })}
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>ชื่อเต็มโรงเรียน</label>
                          <input
                            type="text"
                            value={row.schoolFullName || ''}
                            onChange={(e) => patchRow(i, { schoolFullName: e.target.value })}
                            className={inputCls}
                          />
                        </div>
                      </div>
                    )}

                    {type === 'colors' && (
                      <div className="space-y-2.5">
                        <div>
                          <label className={labelCls}>ชื่อสีประจำโรงเรียน</label>
                          <input
                            type="text"
                            value={row.value || ''}
                            placeholder="เช่น สีเขียว-ขาว"
                            onChange={(e) => patchRow(i, { value: e.target.value })}
                            className={inputCls}
                          />
                        </div>
                        <div className="space-y-2">
                          <label className={labelCls}>แถบสีตัวอย่าง (เลือกสีได้อิสระ)</label>
                          <div className="space-y-2">
                            {swatches.map((hex, sIdx) => (
                              <div key={sIdx} className="flex items-center gap-2">
                                <div className="flex-1">
                                  <ColorPicker
                                    id={`school-swatch-${idx}-${i}-${sIdx}`}
                                    value={hex}
                                    fallback={sIdx === 0 ? '#059669' : '#FFFFFF'}
                                    onChange={(nextHex) => {
                                      const nextSwatches = [...swatches];
                                      nextSwatches[sIdx] = nextHex;
                                      patchRow(i, { swatches: nextSwatches });
                                    }}
                                  />
                                </div>
                                {swatches.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      patchRow(i, {
                                        swatches: swatches.filter((_, k) => k !== sIdx),
                                      });
                                    }}
                                    className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer"
                                    title="ลบสีนี้"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              patchRow(i, { swatches: [...swatches, '#EAB308'] })
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-neutral-200 hover:border-emerald-400 text-neutral-700 text-[11px] font-semibold cursor-pointer"
                          >
                            <Plus className="w-3 h-3" /> เพิ่มสี
                          </button>
                        </div>
                      </div>
                    )}

                    {type === 'motto_pali' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div>
                          <label className={labelCls}>คติพจน์ (บาลี/หลัก)</label>
                          <input
                            type="text"
                            value={row.pali || ''}
                            onChange={(e) => patchRow(i, { pali: e.target.value })}
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>ความหมาย</label>
                          <input
                            type="text"
                            value={row.meaning || ''}
                            onChange={(e) => patchRow(i, { meaning: e.target.value })}
                            className={inputCls}
                          />
                        </div>
                      </div>
                    )}

                    {type === 'motto' && (
                      <div className="space-y-2.5">
                        <div>
                          <label className={labelCls}>ข้อความคำขวัญ</label>
                          <input
                            type="text"
                            value={row.value || ''}
                            onChange={(e) => patchRow(i, { value: e.target.value })}
                            className={inputCls}
                          />
                        </div>
                        <label className="inline-flex items-center gap-2 text-xs text-neutral-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={row.showPillars !== false}
                            onChange={(e) =>
                              patchRow(i, { showPillars: e.target.checked })
                            }
                            className="rounded border-neutral-300 text-emerald-600 focus:ring-emerald-500"
                          />
                          <span>แสดงการ์ดคำอธิบายย่อยใต้คำขวัญ</span>
                        </label>
                        {row.showPillars !== false && (
                          <div className="space-y-2 pl-2 border-l-2 border-emerald-200">
                            {pillars.map((pillar, pIdx) => (
                              <div
                                key={pIdx}
                                className="p-2 rounded-lg bg-white border border-neutral-200 space-y-1.5"
                              >
                                <div className="flex items-center gap-2">
                                  <select
                                    value={pillar.icon || 'BookOpen'}
                                    onChange={(e) => {
                                      const nextP = [...pillars];
                                      nextP[pIdx] = { ...pillar, icon: e.target.value };
                                      patchRow(i, { pillars: nextP });
                                    }}
                                    className="text-[11px] px-1.5 py-1 rounded border border-neutral-200 bg-neutral-50"
                                  >
                                    {PILLAR_ICON_OPTIONS.map((opt) => (
                                      <option key={opt.key} value={opt.key}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                  <input
                                    type="text"
                                    value={pillar.title || ''}
                                    placeholder="หัวข้อ"
                                    onChange={(e) => {
                                      const nextP = [...pillars];
                                      nextP[pIdx] = { ...pillar, title: e.target.value };
                                      patchRow(i, { pillars: nextP });
                                    }}
                                    className={inputCls}
                                  />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      patchRow(i, {
                                        pillars: pillars.filter((_, k) => k !== pIdx),
                                      })
                                    }
                                    className="p-1 rounded hover:bg-rose-50 text-rose-600 cursor-pointer shrink-0"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                                <input
                                  type="text"
                                  value={pillar.desc || ''}
                                  placeholder="คำอธิบายสั้นๆ"
                                  onChange={(e) => {
                                    const nextP = [...pillars];
                                    nextP[pIdx] = { ...pillar, desc: e.target.value };
                                    patchRow(i, { pillars: nextP });
                                  }}
                                  className={inputCls}
                                />
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() =>
                                patchRow(i, {
                                  pillars: [
                                    ...pillars,
                                    { title: 'หัวข้อใหม่', desc: '', icon: 'Star' },
                                  ],
                                })
                              }
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold cursor-pointer"
                            >
                              <Plus className="w-3 h-3" /> เพิ่มการ์ดย่อย
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {(type === 'text' || type === 'vision') && (
                      <div>
                        <label className={labelCls}>รายละเอียด</label>
                        <textarea
                          rows={2}
                          value={row.value || ''}
                          onChange={(e) => patchRow(i, { value: e.target.value })}
                          className={inputCls}
                        />
                      </div>
                    )}
                  </div>
                );
              })}

              <div className="flex flex-wrap gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => addRowByType('text')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> เพิ่มแถวข้อความ
                </button>
                <button
                  type="button"
                  onClick={() => addRowByType('colors')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> เพิ่มแถวสี
                </button>
                <button
                  type="button"
                  onClick={() => addRowByType('motto')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> เพิ่มแถวคำขวัญ
                </button>
              </div>
            </div>
          </div>
        );
      }

      case 'school_service_area': {
        const profile = parseSchoolProfile(siteSettings);
        const schools = Array.isArray(p.schools)
          ? p.schools
          : Array.isArray(profile.serviceSchools)
          ? profile.serviceSchools
          : [];
        const setSchools = (next) => update({ schools: next });
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className={labelCls}>หัวข้อส่วน</label>
                <input
                  type="text"
                  value={p.title !== undefined ? p.title : 'โรงเรียนในเขตพื้นที่บริการ'}
                  onChange={(e) => update({ title: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>ที่ตั้ง/พื้นที่ (แสดงใต้ชื่อ)</label>
                <input
                  type="text"
                  value={p.location || ''}
                  placeholder={profile.serviceLocation || siteSettings?.school_address || ''}
                  onChange={(e) => update({ location: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>คำอธิบายรอง</label>
              <input
                type="text"
                value={p.subtitle ?? ''}
                placeholder={`โรงเรียนเครือข่ายในเขตพื้นที่บริการของ${siteSettings?.school_name || 'สถานศึกษา'}`}
                onChange={(e) => update({ subtitle: e.target.value })}
                className={inputCls}
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-neutral-700 cursor-pointer">
              <input
                type="checkbox"
                checked={p.showCount !== false}
                onChange={(e) => update({ showCount: e.target.checked })}
                className="rounded border-neutral-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>แสดงป้ายจำนวนโรงเรียน</span>
            </label>
            <div className="space-y-2 pt-2 border-t border-neutral-100">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-neutral-700">
                  รายชื่อโรงเรียน ({schools.length} แห่ง)
                </span>
                {Array.isArray(profile.serviceSchools) && profile.serviceSchools.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSchools([...profile.serviceSchools])}
                    className="text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
                  >
                    โหลดจากข้อมูลโรงเรียน
                  </button>
                )}
              </div>
              {schools.map((entry, i) => {
                const name = typeof entry === 'string' ? entry : entry?.name || '';
                return (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={name}
                      placeholder="ชื่อโรงเรียน"
                      onChange={(e) => {
                        const next = [...schools];
                        next[i] =
                          typeof entry === 'string'
                            ? e.target.value
                            : { ...entry, name: e.target.value };
                        setSchools(next);
                      }}
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() => setSchools(schools.filter((_, k) => k !== i))}
                      className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
              <button
                type="button"
                onClick={() => setSchools([...schools, ''])}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> เพิ่มโรงเรียน
              </button>
            </div>
          </div>
        );
      }

      case 'school_history': {
        let profile = {};
        try {
          profile = siteSettings?.school_profile_json
            ? JSON.parse(siteSettings.school_profile_json)
            : {};
        } catch {
          profile = {};
        }
        const paragraphs = Array.isArray(p.historyParagraphs)
          ? p.historyParagraphs
          : Array.isArray(profile.historyParagraphs)
          ? profile.historyParagraphs
          : [''];
        const missions = Array.isArray(p.missions)
          ? p.missions
          : Array.isArray(profile.missions)
          ? profile.missions
          : [''];
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className={labelCls}>หัวข้อหลัก</label>
                <input
                  type="text"
                  value={p.title || ''}
                  placeholder="ประวัติความเป็นมาและวิสัยทัศน์"
                  onChange={(e) => update({ title: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>ป้ายกำกับด้านบน (Badge)</label>
                <input
                  type="text"
                  value={p.badge || ''}
                  placeholder={profile.badge || ''}
                  onChange={(e) => update({ badge: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>คำอธิบายรอง</label>
              <input
                type="text"
                value={p.subtitle || ''}
                placeholder={profile.historySubtitle || ''}
                onChange={(e) => update({ subtitle: e.target.value })}
                className={inputCls}
              />
            </div>

            <div className="pt-2 border-t border-neutral-100 space-y-2">
              <label className={labelCls}>ย่อหน้าประวัติความเป็นมา</label>
              {paragraphs.map((para, i) => (
                <div key={i} className="flex items-start gap-1.5">
                  <textarea
                    rows={2}
                    value={para}
                    onChange={(e) => {
                      const next = [...paragraphs];
                      next[i] = e.target.value;
                      update({ historyParagraphs: next });
                    }}
                    className={inputCls}
                    placeholder={`ย่อหน้าที่ ${i + 1}`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      update({
                        historyParagraphs: paragraphs.filter((_, j) => j !== i),
                      })
                    }
                    className="p-1.5 text-neutral-400 hover:text-red-600 cursor-pointer mt-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => update({ historyParagraphs: [...paragraphs, ''] })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold cursor-pointer"
              >
                <Plus className="w-3 h-3" /> เพิ่มย่อหน้า
              </button>
            </div>

            <div className="pt-2 border-t border-neutral-100 space-y-2.5">
              <div>
                <label className={labelCls}>วิสัยทัศน์ (Vision)</label>
                <textarea
                  rows={2}
                  value={p.vision || ''}
                  placeholder={profile.vision || siteSettings?.school_vision || ''}
                  onChange={(e) => update({ vision: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>คำขวัญ (Motto)</label>
                <input
                  type="text"
                  value={p.motto || ''}
                  placeholder={profile.motto || siteSettings?.school_motto || ''}
                  onChange={(e) => update({ motto: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="pt-2 border-t border-neutral-100 space-y-2">
              <label className={labelCls}>พันธกิจ (Missions)</label>
              {missions.map((m, i) => (
                <div key={i} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={m}
                    onChange={(e) => {
                      const next = [...missions];
                      next[i] = e.target.value;
                      update({ missions: next });
                    }}
                    className={inputCls}
                    placeholder={`พันธกิจข้อที่ ${i + 1}`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      update({ missions: missions.filter((_, j) => j !== i) })
                    }
                    className="p-1.5 text-neutral-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => update({ missions: [...missions, ''] })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold cursor-pointer"
              >
                <Plus className="w-3 h-3" /> เพิ่มพันธกิจ
              </button>
            </div>

            <div className="pt-2 border-t border-neutral-100 rounded-xl bg-amber-50/70 border border-amber-200/70 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="text-[11px] text-amber-900">
                <div className="font-bold">ต้องการแยกแก้ไขประวัติ วิสัยทัศน์ และจัดลำดับอิสระ?</div>
                <div className="text-amber-800/80">แยกบล็อกรวมนี้เป็นบล็อกย่อย 3 บล็อกได้ทันที (กดย้อนกลับได้)</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const splitBlocks = splitSchoolHistoryBlock(p, siteSettings);
                  const next = [...blocks];
                  next.splice(idx, 1, ...splitBlocks);
                  commit(next);
                  setExpandedIndex(idx);
                  showNotification?.(`แยกเป็น ${splitBlocks.length} บล็อกย่อยเรียบร้อยแล้ว`, 'success');
                }}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                <Blocks className="w-3.5 h-3.5" />
                <span>แยกเป็นบล็อกย่อยอิสระ</span>
              </button>
            </div>

            {onNavigateSchoolData && (
              <div className="pt-2 border-t border-neutral-100 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => onNavigateSchoolData('profile')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold cursor-pointer"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>แก้ไขไทม์ไลน์/ข้อมูลกลางเพิ่มเติม</span>
                </button>
              </div>
            )}
          </div>
        );
      }

      case 'school_history_story':
      case 'school_vision_mission':
        return (
          <div className="space-y-3 text-sm text-neutral-600">
            <p className="text-xs leading-relaxed">
              สามารถคลิกแก้ไขหัวข้อ ย่อหน้า รายการหมุดหมาย วิสัยทัศน์ พันธกิจ คำขวัญ และสลับลำดับรายการได้โดยตรงบนหน้าเว็บ (Inline Edit)
            </p>
            {onNavigateSchoolData && (
              <div className="pt-2 border-t border-neutral-100 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => onNavigateSchoolData('profile')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold cursor-pointer"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>แก้ไขข้อมูลกลางโรงเรียน</span>
                </button>
              </div>
            )}
          </div>
        );

      case 'e_services_grid': {
        const isCustom = Array.isArray(p.items);
        const linkInfo = SCHOOL_DATA_LINKS.e_services_grid;
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>ป้ายกำกับหัวข้อ</label>
                <input
                  type="text"
                  value={p.badge ?? ''}
                  onChange={(e) => update({ badge: e.target.value })}
                  placeholder="ระบบสารสนเทศออนไลน์"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>จำนวนคอลัมน์</label>
                <select
                  value={p.columns || 3}
                  onChange={(e) => update({ columns: Number(e.target.value) })}
                  className={inputCls}
                >
                  <option value={2}>2 คอลัมน์</option>
                  <option value={3}>3 คอลัมน์</option>
                  <option value={4}>4 คอลัมน์</option>
                </select>
              </div>
            </div>
            <div>
              <label className={labelCls}>หัวข้อหลัก</label>
              <input
                type="text"
                value={p.title ?? ''}
                onChange={(e) => update({ title: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>คำอธิบายรอง</label>
              <textarea
                rows={2}
                value={p.subtitle ?? ''}
                onChange={(e) => update({ subtitle: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="flex flex-wrap gap-4 pt-1">
              <label className="inline-flex items-center gap-2 text-sm text-neutral-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={p.showFilter !== false}
                  onChange={(e) => update({ showFilter: e.target.checked })}
                  className="rounded border-neutral-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>แสดงตัวกรองหมวดหมู่</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-neutral-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={p.showSearch !== false}
                  onChange={(e) => update({ showSearch: e.target.checked })}
                  className="rounded border-neutral-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>แสดงช่องค้นหา</span>
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-neutral-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={p.showImages !== false}
                  onChange={(e) => update({ showImages: e.target.checked })}
                  className="rounded border-neutral-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>แสดงรูปภาพประกอบ</span>
              </label>
            </div>
            <div className="rounded-xl bg-emerald-50 border border-emerald-200/80 p-3 text-xs text-emerald-900 space-y-2">
              <p className="font-semibold">
                {isCustom
                  ? `กำลังใช้รายการกำหนดเองเฉพาะหน้านี้ (${p.items.length} ระบบ)`
                  : 'ซิงก์รายการอัตโนมัติจากข้อมูลโรงเรียน > ระบบ E-Service'}
              </p>
              <div className="flex flex-wrap gap-2">
                {isCustom ? (
                  <button
                    type="button"
                    onClick={() => update({ items: null })}
                    className="px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-700 font-semibold hover:bg-emerald-50 transition cursor-pointer"
                  >
                    กลับไปซิงก์อัตโนมัติ
                  </button>
                ) : (
                  onNavigateSchoolData && (
                    <button
                      type="button"
                      onClick={() => onNavigateSchoolData(linkInfo.section)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>{linkInfo.label}</span>
                    </button>
                  )
                )}
              </div>
            </div>
          </div>
        );
      }

      case 'school_personnel':
      case 'school_map': {
        const linkInfo = SCHOOL_DATA_LINKS[block.type];
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>หัวข้อกำหนดเอง</label>
                <input
                  type="text"
                  value={p.title || ''}
                  onChange={(e) => update({ title: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>คำอธิบายรองกำหนดเอง</label>
                <input
                  type="text"
                  value={p.subtitle || ''}
                  onChange={(e) => update({ subtitle: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/70 text-[11px] text-emerald-800 leading-relaxed space-y-2">
              <div>
                รายการบุคลากรและแผนที่โรงเรียน จัดการแบบตารางเฉพาะทางในแท็บ{' '}
                <strong>&ldquo;ข้อมูลโรงเรียน&rdquo;</strong> และแสดงผลสดทางด้านขวา
              </div>
              {onNavigateSchoolData && linkInfo && (
                <button
                  type="button"
                  onClick={() => onNavigateSchoolData(linkInfo.section)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition cursor-pointer shadow-2xs"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{linkInfo.label}</span>
                </button>
              )}
            </div>
          </div>
        );
      }

      case 'callout_banner':
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className={labelCls}>โทนสี</label>
                <select
                  value={p.tone || 'emerald'}
                  onChange={(e) => update({ tone: e.target.value })}
                  className={inputCls}
                >
                  <option value="emerald">เขียวโรงเรียน (Emerald)</option>
                  <option value="amber">เหลืองแจ้งเตือน (Amber)</option>
                  <option value="blue">ฟ้าประชาสัมพันธ์ (Blue)</option>
                  <option value="red">แดงด่วนมาก (Red)</option>
                  <option value="dark">เข้มทันสมัย (Dark)</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>ไอคอน</label>
                <select
                  value={p.icon || 'Megaphone'}
                  onChange={(e) => update({ icon: e.target.value })}
                  className={inputCls}
                >
                  <option value="Megaphone">โทรโข่ง (Megaphone)</option>
                  <option value="AlertTriangle">เตือน (AlertTriangle)</option>
                  <option value="Info">ข้อมูล (Info)</option>
                  <option value="CheckCircle2">สำเร็จ (CheckCircle)</option>
                  <option value="Sparkles">เด่น (Sparkles)</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>ป้ายกำกับ (Badge)</label>
                <input
                  type="text"
                  value={p.badge || ''}
                  onChange={(e) => update({ badge: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>หัวข้อประกาศ</label>
              <input
                type="text"
                value={p.heading || ''}
                onChange={(e) => update({ heading: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>รายละเอียด</label>
              <textarea
                rows={2}
                value={p.description || ''}
                onChange={(e) => update({ description: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className={labelCls}>ข้อความปุ่ม (CTA)</label>
                <input
                  type="text"
                  value={p.ctaText || ''}
                  onChange={(e) => update({ ctaText: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>ลิงก์ปุ่ม (URL)</label>
                <input
                  type="text"
                  value={p.ctaUrl || ''}
                  onChange={(e) => update({ ctaUrl: e.target.value })}
                  className={`${inputCls} font-mono`}
                />
              </div>
            </div>
          </div>
        );

      case 'document_list': {
        const items = Array.isArray(p.items) ? p.items : [];
        const handleUploadDoc = async (file, itemIdx) => {
          if (!file) return;
          const key = `${idx}-${itemIdx}`;
          setUploadingDocKey(key);
          try {
            const fd = new FormData();
            fd.append('file', file);
            const res = await uploadMedia(fd, token);
            if (!res?.url) throw new Error('ไม่ได้รับ URL ไฟล์จากเซิร์ฟเวอร์');
            onMediaUploaded?.(res);
            const cleanName = (file.name || '').replace(/\.pdf$/i, '');
            const next = items.map((it, j) =>
              j === itemIdx
                ? { ...it, url: res.url, title: it.title && !it.title.startsWith('ตัวอย่าง') ? it.title : cleanName }
                : it
            );
            update({ items: next });
            showNotification?.('อัปโหลดเอกสารสำเร็จ');
          } catch (err) {
            showNotification?.(err.message || 'อัปโหลดเอกสารไม่สำเร็จ', 'error');
          } finally {
            setUploadingDocKey(null);
          }
        };
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="sm:col-span-2">
                <label className={labelCls}>หัวข้อ</label>
                <input
                  type="text"
                  value={p.title || ''}
                  onChange={(e) => update({ title: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>รูปแบบการแสดงผล</label>
                <select
                  value={p.layout || 'list'}
                  onChange={(e) => update({ layout: e.target.value })}
                  className={inputCls}
                >
                  <option value="list">รายการแถว (List)</option>
                  <option value="grid">การ์ด 2 คอลัมน์ (Grid)</option>
                </select>
              </div>
            </div>
            <div>
              <label className={labelCls}>คำอธิบายรอง</label>
              <input
                type="text"
                value={p.subtitle || ''}
                onChange={(e) => update({ subtitle: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="space-y-2.5">
              {items.map((doc, i) => (
                <div
                  key={i}
                  className="p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-neutral-500">เอกสารที่ {i + 1}</span>
                    <button
                      type="button"
                      onClick={() => update({ items: items.filter((_, j) => j !== i) })}
                      className="p-1 text-neutral-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="ชื่อเอกสาร"
                    value={doc.title || ''}
                    onChange={(e) =>
                      update({
                        items: items.map((it, j) => (j === i ? { ...it, title: e.target.value } : it)),
                      })
                    }
                    className={inputCls}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="หมวดหมู่ (เช่น วิชาการ, ITA)"
                      value={doc.category || ''}
                      onChange={(e) =>
                        update({
                          items: items.map((it, j) => (j === i ? { ...it, category: e.target.value } : it)),
                        })
                      }
                      className={inputCls}
                    />
                    <input
                      type="text"
                      placeholder="วันที่ (เช่น 12 ธ.ค. 2569)"
                      value={doc.date || ''}
                      onChange={(e) =>
                        update({
                          items: items.map((it, j) => (j === i ? { ...it, date: e.target.value } : it)),
                        })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="URL ไฟล์ (/uploads/...pdf)"
                      value={doc.url || ''}
                      onChange={(e) =>
                        update({
                          items: items.map((it, j) => (j === i ? { ...it, url: e.target.value } : it)),
                        })
                      }
                      className={`${inputCls} font-mono`}
                    />
                    <label className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-semibold cursor-pointer shrink-0">
                      {uploadingDocKey === `${idx}-${i}` ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>อัปโหลด</span>
                      <input
                        type="file"
                        accept=".pdf,application/pdf,.doc,.docx,.xls,.xlsx"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          handleUploadDoc(f, i);
                        }}
                      />
                    </label>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  update({
                    items: [...items, { title: '', description: '', category: '', date: '', url: '' }],
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold cursor-pointer"
              >
                <Plus className="w-3 h-3" /> เพิ่มเอกสาร
              </button>
            </div>
          </div>
        );
      }

      case 'quick_links_grid': {
        const items = Array.isArray(p.items) ? p.items : [];
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="sm:col-span-2">
                <label className={labelCls}>หัวข้อ</label>
                <input
                  type="text"
                  value={p.title || ''}
                  onChange={(e) => update({ title: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>จำนวนคอลัมน์</label>
                <select
                  value={p.columns || 3}
                  onChange={(e) => update({ columns: Number(e.target.value) })}
                  className={inputCls}
                >
                  <option value={2}>2 คอลัมน์</option>
                  <option value={3}>3 คอลัมน์</option>
                  <option value={4}>4 คอลัมน์</option>
                </select>
              </div>
            </div>
            <div>
              <label className={labelCls}>คำอธิบายรอง</label>
              <input
                type="text"
                value={p.subtitle || ''}
                onChange={(e) => update({ subtitle: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="space-y-2">
              {items.map((item, i) => (
                <div
                  key={i}
                  className="p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <select
                      value={item.icon || 'Globe'}
                      onChange={(e) =>
                        update({
                          items: items.map((it, j) => (j === i ? { ...it, icon: e.target.value } : it)),
                        })
                      }
                      className={`${inputCls} w-32`}
                    >
                      {['Globe', 'GraduationCap', 'FileText', 'Users', 'BookOpen', 'Shield', 'Calendar', 'Phone', 'Sparkles', 'Award', 'Building2'].map((ic) => (
                        <option key={ic} value={ic}>{ic}</option>
                      ))}
                    </select>
                    <select
                      value={item.color || 'emerald'}
                      onChange={(e) =>
                        update({
                          items: items.map((it, j) => (j === i ? { ...it, color: e.target.value } : it)),
                        })
                      }
                      className={`${inputCls} w-28`}
                    >
                      <option value="emerald">เขียว</option>
                      <option value="blue">ฟ้า</option>
                      <option value="amber">เหลือง</option>
                      <option value="purple">ม่วง</option>
                      <option value="rose">ชมพู/แดง</option>
                      <option value="slate">เทา</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => update({ items: items.filter((_, j) => j !== i) })}
                      className="p-1.5 text-neutral-400 hover:text-red-600 cursor-pointer ml-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="ชื่อปุ่มลัด/บริการ"
                    value={item.title || ''}
                    onChange={(e) =>
                      update({
                        items: items.map((it, j) => (j === i ? { ...it, title: e.target.value } : it)),
                      })
                    }
                    className={inputCls}
                  />
                  <input
                    type="text"
                    placeholder="คำอธิบายสั้นๆ"
                    value={item.description || ''}
                    onChange={(e) =>
                      update({
                        items: items.map((it, j) => (j === i ? { ...it, description: e.target.value } : it)),
                      })
                    }
                    className={inputCls}
                  />
                  <input
                    type="text"
                    placeholder="ลิงก์ปลายทาง (URL)"
                    value={item.url || ''}
                    onChange={(e) =>
                      update({
                        items: items.map((it, j) => (j === i ? { ...it, url: e.target.value } : it)),
                      })
                    }
                    className={`${inputCls} font-mono`}
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  update({
                    items: [...items, { icon: 'Globe', color: 'emerald', title: '', description: '', url: '#' }],
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold cursor-pointer"
              >
                <Plus className="w-3 h-3" /> เพิ่มปุ่มลัด
              </button>
            </div>
          </div>
        );
      }

      case 'news_feed':
        return (
          <div className="space-y-3">
            <div>
              <label className={labelCls}>หัวข้อ</label>
              <input
                type="text"
                value={p.title || ''}
                onChange={(e) => update({ title: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>คำอธิบายรอง</label>
              <input
                type="text"
                value={p.subtitle || ''}
                onChange={(e) => update({ subtitle: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className={labelCls}>กรองหมวดหมู่</label>
                <input
                  type="text"
                  placeholder="เว้นว่าง = ทั้งหมด"
                  value={p.category || ''}
                  onChange={(e) => update({ category: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>จำนวนข่าว</label>
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={p.limit || 6}
                  onChange={(e) => update({ limit: Number(e.target.value) || 6 })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>รูปแบบ</label>
                <select
                  value={p.layout || 'grid'}
                  onChange={(e) => update({ layout: e.target.value })}
                  className={inputCls}
                >
                  <option value="grid">การ์ด (Grid)</option>
                  <option value="list">รายการ (List)</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className={labelCls}>ข้อความปุ่มดูทั้งหมด</label>
                <input
                  type="text"
                  placeholder="เว้นว่างเพื่อซ่อนปุ่ม"
                  value={p.viewAllText ?? 'ดูข่าวทั้งหมด'}
                  onChange={(e) => update({ viewAllText: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>ลิงก์ปุ่มดูทั้งหมด</label>
                <input
                  type="text"
                  value={p.viewAllUrl ?? '/news'}
                  onChange={(e) => update({ viewAllUrl: e.target.value })}
                  className={`${inputCls} font-mono`}
                />
              </div>
            </div>
          </div>
        );

      case 'announcement_ticker':
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className={labelCls}>ป้ายแจ้งเตือน</label>
                <input
                  type="text"
                  value={p.badge ?? 'ประกาศด่วน'}
                  onChange={(e) => update({ badge: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>โทนสี</label>
                <select
                  value={p.tone || 'emerald'}
                  onChange={(e) => update({ tone: e.target.value })}
                  className={inputCls}
                >
                  <option value="emerald">เขียว (ธีมโรงเรียน)</option>
                  <option value="amber">เหลืองอำพัน (แจ้งเตือน)</option>
                  <option value="slate">เข้มสุภาพ</option>
                  <option value="rose">แดงเข้ม (ด่วนมาก)</option>
                </select>
              </div>
            </div>
            <div>
              <label className={labelCls}>ข้อความประกาศวิ่ง</label>
              <textarea
                rows={2}
                placeholder="เว้นว่างเพื่อซ่อนแถบประกาศชั่วคราว"
                value={p.text || ''}
                onChange={(e) => update({ text: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className={labelCls}>ข้อความลิงก์</label>
                <input
                  type="text"
                  value={p.linkText ?? 'ดูประกาศทั้งหมด'}
                  onChange={(e) => update({ linkText: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>ลิงก์ปลายทาง</label>
                <input
                  type="text"
                  value={p.linkUrl ?? '/news'}
                  onChange={(e) => update({ linkUrl: e.target.value })}
                  className={`${inputCls} font-mono`}
                />
              </div>
            </div>
          </div>
        );

      case 'pride_showcase':
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className={labelCls}>ป้ายกำกับด้านบน</label>
                <input
                  type="text"
                  value={p.badge ?? 'Pride & Awards'}
                  onChange={(e) => update({ badge: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>จำนวนรายการ (1–8)</label>
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={p.limit ?? 4}
                  onChange={(e) => update({ limit: Math.max(1, Math.min(8, Number(e.target.value) || 4)) })}
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>หัวข้อส่วน</label>
              <input
                type="text"
                value={p.title ?? 'ผลงานและความภาคภูมิใจ'}
                onChange={(e) => update({ title: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>กรองตามหมวดหมู่ข่าว (เว้นว่างเพื่อดึงคำว่า ผลงาน/รางวัล อัตโนมัติ)</label>
              <input
                type="text"
                placeholder="เช่น ผลงานและรางวัล"
                value={p.category || ''}
                onChange={(e) => update({ category: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className={labelCls}>ข้อความปุ่มทั้งหมด</label>
                <input
                  type="text"
                  value={p.viewAllText ?? 'ทั้งหมด'}
                  onChange={(e) => update({ viewAllText: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>ลิงก์ปุ่มทั้งหมด</label>
                <input
                  type="text"
                  value={p.viewAllUrl ?? '/news'}
                  onChange={(e) => update({ viewAllUrl: e.target.value })}
                  className={`${inputCls} font-mono`}
                />
              </div>
            </div>
          </div>
        );

      case 'director_message':
        return (
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-xs text-neutral-700 cursor-pointer">
              <input
                type="checkbox"
                checked={p.syncFromSettings !== false}
                onChange={(e) => update({ syncFromSettings: e.target.checked })}
                className="rounded text-emerald-600 cursor-pointer"
              />
              <span>ดึงชื่อ/รูปผู้บริหารจากข้อมูลโรงเรียนอัตโนมัติ (เมื่อเว้นว่าง)</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className={labelCls}>ป้ายกำกับ</label>
                <input
                  type="text"
                  value={p.badge ?? 'สารจากผู้บริหาร'}
                  onChange={(e) => update({ badge: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>ตำแหน่ง</label>
                <input
                  type="text"
                  value={p.role ?? 'ผู้อำนวยการสถานศึกษา'}
                  onChange={(e) => update({ role: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>ชื่อ-นามสกุลผู้บริหาร</label>
              <input
                type="text"
                placeholder="เว้นว่างเพื่อดึงอัตโนมัติ"
                value={p.name || ''}
                onChange={(e) => update({ name: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>ข้อความ / สารจากผู้บริหาร</label>
              <textarea
                rows={3}
                placeholder="เว้นว่างเพื่อดึงคำขวัญโรงเรียนอัตโนมัติ"
                value={p.quote || ''}
                onChange={(e) => update({ quote: e.target.value })}
                className={inputCls}
              />
            </div>
            <AdminImagePickerField
              label="รูปภาพผู้บริหาร"
              value={p.photo || ''}
              onChange={(url) => update({ photo: url })}
              previewShape="square"
              {...pickerProps}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className={labelCls}>ข้อความปุ่ม</label>
                <input
                  type="text"
                  value={p.ctaText ?? 'ทำเนียบบุคลากร'}
                  onChange={(e) => update({ ctaText: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>ลิงก์ปุ่ม</label>
                <input
                  type="text"
                  value={p.ctaUrl ?? '/pages/personnel'}
                  onChange={(e) => update({ ctaUrl: e.target.value })}
                  className={`${inputCls} font-mono`}
                />
              </div>
            </div>
          </div>
        );

      case 'contact_info_bar':
        return (
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-xs text-neutral-700 cursor-pointer">
              <input
                type="checkbox"
                checked={p.syncFromSettings !== false}
                onChange={(e) => update({ syncFromSettings: e.target.checked })}
                className="rounded text-emerald-600 cursor-pointer"
              />
              <span>ดึงเบอร์โทร/อีเมล/เวลาทำการจากข้อมูลโรงเรียนอัตโนมัติ (เมื่อเว้นว่าง)</span>
            </label>
            <div>
              <label className={labelCls}>โทนสีแถบ</label>
              <select
                value={p.tone || 'emerald'}
                onChange={(e) => update({ tone: e.target.value })}
                className={inputCls}
              >
                <option value="emerald">เขียวเข้ม (ธีมโรงเรียน)</option>
                <option value="slate">เทาเข้มสุภาพ</option>
                <option value="white">ขาวขอบบาง</option>
                <option value="amber">เหลืองอ่อน</option>
              </select>
            </div>
            <div className="flex flex-wrap gap-3 text-xs text-neutral-700">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={p.showPhone !== false}
                  onChange={(e) => update({ showPhone: e.target.checked })}
                  className="rounded text-emerald-600 cursor-pointer"
                />
                <span>แสดงเบอร์โทร</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={p.showEmail !== false}
                  onChange={(e) => update({ showEmail: e.target.checked })}
                  className="rounded text-emerald-600 cursor-pointer"
                />
                <span>แสดงอีเมล</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={p.showOfficeHours !== false}
                  onChange={(e) => update({ showOfficeHours: e.target.checked })}
                  className="rounded text-emerald-600 cursor-pointer"
                />
                <span>แสดงเวลาทำการ</span>
              </label>
            </div>
            <div>
              <label className={labelCls}>เบอร์โทรศัพท์ (เว้นว่างเพื่อดึงอัตโนมัติ)</label>
              <input
                type="text"
                value={p.phone || ''}
                placeholder={siteSettings?.school_phone || 'เช่น 0-4300-0000'}
                onChange={(e) => update({ phone: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>อีเมลติดต่อ (เว้นว่างเพื่อดึงอัตโนมัติ)</label>
              <input
                type="text"
                value={p.email || ''}
                placeholder={siteSettings?.school_email || 'เช่น info@school.ac.th'}
                onChange={(e) => update({ email: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>เวลาทำการ (เว้นว่างเพื่อดึงอัตโนมัติ)</label>
              <input
                type="text"
                value={p.officeHours || ''}
                placeholder={siteSettings?.school_office_hours || 'เช่น จันทร์ – ศุกร์: 08:30 – 16:30 น.'}
                onChange={(e) => update({ officeHours: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
        );

      case 'data_table': {
        const headers = Array.isArray(p.headers) ? p.headers : [];
        const rows = Array.isArray(p.rows) ? p.rows : [];
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className={labelCls}>หัวข้อตาราง</label>
                <input
                  type="text"
                  value={p.title || ''}
                  onChange={(e) => update({ title: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>หมายเหตุใต้ตาราง (Caption)</label>
                <input
                  type="text"
                  value={p.caption || ''}
                  onChange={(e) => update({ caption: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-neutral-700 cursor-pointer">
              <input
                type="checkbox"
                checked={p.striped !== false}
                onChange={(e) => update({ striped: e.target.checked })}
                className="rounded text-emerald-600"
              />
              <span>สลับสีแถวให้อ่านง่าย (Striped rows)</span>
            </label>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className={labelCls}>หัวคอลัมน์ ({headers.length})</label>
                <button
                  type="button"
                  onClick={() =>
                    update({
                      headers: [...headers, `คอลัมน์ ${headers.length + 1}`],
                      rows: rows.map((r) => [...(Array.isArray(r) ? r : []), '']),
                    })
                  }
                  className="text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
                >
                  + เพิ่มคอลัมน์
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {headers.map((h, cIdx) => (
                  <div key={cIdx} className="flex items-center gap-1 bg-neutral-100 rounded-lg px-2 py-1">
                    <input
                      type="text"
                      value={h}
                      onChange={(e) =>
                        update({
                          headers: headers.map((hv, j) => (j === cIdx ? e.target.value : hv)),
                        })
                      }
                      className="bg-transparent text-xs font-semibold w-24 outline-none"
                    />
                    {headers.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          update({
                            headers: headers.filter((_, j) => j !== cIdx),
                            rows: rows.map((r) => (Array.isArray(r) ? r.filter((_, j) => j !== cIdx) : [])),
                          })
                        }
                        className="text-neutral-400 hover:text-red-600 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className={labelCls}>แถวข้อมูล ({rows.length})</label>
              {rows.map((row, rIdx) => {
                const cells = Array.isArray(row) ? row : [];
                return (
                  <div
                    key={rIdx}
                    className="p-2 rounded-xl bg-neutral-50 border border-neutral-200 flex items-start gap-2"
                  >
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                      {headers.map((h, cIdx) => (
                        <input
                          key={cIdx}
                          type="text"
                          placeholder={h}
                          value={cells[cIdx] ?? ''}
                          onChange={(e) => {
                            const nextRow = headers.map((_, j) => (j === cIdx ? e.target.value : cells[j] ?? ''));
                            update({
                              rows: rows.map((rv, j) => (j === rIdx ? nextRow : rv)),
                            });
                          }}
                          className={inputCls}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => update({ rows: rows.filter((_, j) => j !== rIdx) })}
                      className="p-1.5 text-neutral-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
              <button
                type="button"
                onClick={() => update({ rows: [...rows, headers.map(() => '')] })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold cursor-pointer"
              >
                <Plus className="w-3 h-3" /> เพิ่มแถว
              </button>
            </div>
          </div>
        );
      }

      case 'video_embed':
        return (
          <div className="space-y-3">
            <div>
              <label className={labelCls}>ลิงก์วิดีโอ (YouTube, Facebook, Vimeo หรือไฟล์ .mp4)</label>
              <input
                type="text"
                placeholder="https://www.youtube.com/watch?v=..."
                value={p.url || ''}
                onChange={(e) => update({ url: e.target.value })}
                className={`${inputCls} font-mono`}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="sm:col-span-2">
                <label className={labelCls}>หัวข้อ (ไม่บังคับ)</label>
                <input
                  type="text"
                  value={p.title || ''}
                  onChange={(e) => update({ title: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>อัตราส่วน</label>
                <select
                  value={p.aspectRatio || '16/9'}
                  onChange={(e) => update({ aspectRatio: e.target.value })}
                  className={inputCls}
                >
                  <option value="16/9">16:9 (Widescreen)</option>
                  <option value="4/3">4:3 (Standard)</option>
                </select>
              </div>
            </div>
            <div>
              <label className={labelCls}>คำบรรยายใต้คลิป</label>
              <input
                type="text"
                value={p.caption || ''}
                onChange={(e) => update({ caption: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
        );

      case 'timeline': {
        const items = Array.isArray(p.items) ? p.items : [];
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className={labelCls}>หัวข้อไทม์ไลน์</label>
                <input
                  type="text"
                  value={p.title || ''}
                  onChange={(e) => update({ title: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>คำอธิบายรอง</label>
                <input
                  type="text"
                  value={p.subtitle || ''}
                  onChange={(e) => update({ subtitle: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="space-y-2">
              {items.map((item, i) => (
                <div
                  key={i}
                  className="p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="วันที่/ช่วงเวลา เช่น พ.ศ. 2569"
                      value={item.date || ''}
                      onChange={(e) =>
                        update({
                          items: items.map((it, j) => (j === i ? { ...it, date: e.target.value } : it)),
                        })
                      }
                      className={`${inputCls} w-36 font-semibold`}
                    />
                    <input
                      type="text"
                      placeholder="ชื่อเหตุการณ์"
                      value={item.title || ''}
                      onChange={(e) =>
                        update({
                          items: items.map((it, j) => (j === i ? { ...it, title: e.target.value } : it)),
                        })
                      }
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() => update({ items: items.filter((_, j) => j !== i) })}
                      className="p-1.5 text-neutral-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="รายละเอียด..."
                    value={item.description || ''}
                    onChange={(e) =>
                      update({
                        items: items.map((it, j) => (j === i ? { ...it, description: e.target.value } : it)),
                      })
                    }
                    className={inputCls}
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() => update({ items: [...items, { date: '', title: '', description: '' }] })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold cursor-pointer"
              >
                <Plus className="w-3 h-3" /> เพิ่มรายการ
              </button>
            </div>
          </div>
        );
      }

      case 'tabs_section': {
        const tabs = Array.isArray(p.tabs) ? p.tabs : [];
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className={labelCls}>หัวข้อรวม (ไม่บังคับ)</label>
                <input
                  type="text"
                  value={p.title || ''}
                  onChange={(e) => update({ title: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>คำอธิบายรอง</label>
                <input
                  type="text"
                  value={p.subtitle || ''}
                  onChange={(e) => update({ subtitle: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="space-y-2.5">
              {tabs.map((tab, i) => (
                <div
                  key={i}
                  className="p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="ชื่อปุ่มแท็บ"
                      value={tab.label || ''}
                      onChange={(e) =>
                        update({
                          tabs: tabs.map((t, j) => (j === i ? { ...t, label: e.target.value } : t)),
                        })
                      }
                      className={`${inputCls} w-36 font-bold`}
                    />
                    <input
                      type="text"
                      placeholder="หัวข้อในแท็บ"
                      value={tab.heading || ''}
                      onChange={(e) =>
                        update({
                          tabs: tabs.map((t, j) => (j === i ? { ...t, heading: e.target.value } : t)),
                        })
                      }
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() => update({ tabs: tabs.filter((_, j) => j !== i) })}
                      className="p-1.5 text-neutral-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    placeholder="เนื้อหาภายในแท็บ..."
                    value={tab.content || ''}
                    onChange={(e) =>
                      update({
                        tabs: tabs.map((t, j) => (j === i ? { ...t, content: e.target.value } : t)),
                      })
                    }
                    className={inputCls}
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  update({
                    tabs: [...tabs, { label: `แท็บที่ ${tabs.length + 1}`, heading: '', content: '' }],
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold cursor-pointer"
              >
                <Plus className="w-3 h-3" /> เพิ่มแท็บ
              </button>
            </div>
          </div>
        );
      }

      case 'contact_card':
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className={labelCls}>หัวข้อ</label>
                <input
                  type="text"
                  value={p.title || ''}
                  placeholder="ติดต่อโรงเรียน"
                  onChange={(e) => update({ title: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>เวลาทำการ</label>
                <input
                  type="text"
                  value={p.officeHours || ''}
                  onChange={(e) => update({ officeHours: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>ที่อยู่ (เว้นว่าง = ดึงจากข้อมูลโรงเรียน)</label>
              <textarea
                rows={2}
                value={p.address || ''}
                placeholder={siteSettings?.school_address || ''}
                onChange={(e) => update({ address: e.target.value })}
                className={inputCls}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className={labelCls}>เบอร์โทรศัพท์</label>
                <input
                  type="text"
                  value={p.phone || ''}
                  placeholder={siteSettings?.school_phone || ''}
                  onChange={(e) => update({ phone: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>อีเมล</label>
                <input
                  type="text"
                  value={p.email || ''}
                  placeholder={siteSettings?.school_email || ''}
                  onChange={(e) => update({ email: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>ลิงก์ฝัง Google Maps (URL หรือวาง &lt;iframe&gt;)</label>
              <input
                type="text"
                placeholder="https://www.google.com/maps/embed?..."
                value={p.mapEmbedUrl || ''}
                onChange={(e) => update({ mapEmbedUrl: e.target.value })}
                className={`${inputCls} font-mono`}
              />
            </div>
            <div>
              <label className={labelCls}>ลิงก์เปิดนำทาง Google Maps (ไม่บังคับ)</label>
              <input
                type="text"
                placeholder="https://maps.google.com/..."
                value={p.externalMapUrl || ''}
                onChange={(e) => update({ externalMapUrl: e.target.value })}
                className={`${inputCls} font-mono`}
              />
            </div>
          </div>
        );

      case 'spacer_divider':
        return (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className={labelCls}>ความสูงช่องว่าง</label>
              <select
                value={p.size || 'md'}
                onChange={(e) => update({ size: e.target.value })}
                className={inputCls}
              >
                <option value="sm">เล็ก (SM)</option>
                <option value="md">กลาง (MD)</option>
                <option value="lg">ใหญ่ (LG)</option>
                <option value="xl">ใหญ่มาก (XL)</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>สไตล์เส้นคั่น</label>
              <select
                value={p.style || 'solid'}
                onChange={(e) => update({ style: e.target.value })}
                className={inputCls}
              >
                <option value="solid">เส้นทึบ (Solid)</option>
                <option value="dashed">เส้นประ (Dashed)</option>
                <option value="emerald">เส้นสีเขียว (Emerald)</option>
                <option value="none">ช่องว่างเปล่า (None)</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>ข้อความกลางเส้น (ไม่บังคับ)</label>
              <input
                type="text"
                value={p.label || ''}
                onChange={(e) => update({ label: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
        );

      case 'columns': {
        const colCounts = {
          '1': 1,
          '2-equal': 2,
          '2-left-wide': 2,
          '2-right-wide': 2,
          '3-equal': 3,
          '4-equal': 4,
        };
        const layoutVal = p.layout || '2-equal';
        const colCount = colCounts[layoutVal] || 2;
        const currentCols = Array.isArray(p.columns) ? p.columns : [];
        const normalizedCols = Array.from({ length: colCount }, (_, cIdx) =>
          Array.isArray(currentCols[cIdx]) ? currentCols[cIdx] : []
        );
        const childOptions = BLOCK_DEFS.filter((d) => d.type !== 'columns');

        const setColBlocks = (colIdx, nextChildList) => {
          const nextCols = normalizedCols.map((arr, i) => (i === colIdx ? nextChildList : arr));
          update({ columns: nextCols });
        };

        return (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label className={labelCls}>รูปแบบคอลัมน์</label>
                <select
                  value={layoutVal}
                  onChange={(e) => {
                    const nextLayout = e.target.value;
                    const nextCount = colCounts[nextLayout] || 2;
                    const nextCols = Array.from({ length: nextCount }, (_, cIdx) =>
                      Array.isArray(currentCols[cIdx]) ? currentCols[cIdx] : []
                    );
                    update({ layout: nextLayout, columns: nextCols });
                  }}
                  className={inputCls}
                >
                  <option value="1">1 คอลัมน์</option>
                  <option value="2-equal">2 คอลัมน์ (เท่ากัน 50/50)</option>
                  <option value="2-left-wide">2 คอลัมน์ (ซ้ายกว้าง 66/33)</option>
                  <option value="2-right-wide">2 คอลัมน์ (ขวากว้าง 33/66)</option>
                  <option value="3-equal">3 คอลัมน์ (เท่ากัน)</option>
                  <option value="4-equal">4 คอลัมน์ (เท่ากัน)</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>ช่องว่างระหว่างคอลัมน์</label>
                <select
                  value={p.gap || 'md'}
                  onChange={(e) => update({ gap: e.target.value })}
                  className={inputCls}
                >
                  <option value="sm">แคบ (SM)</option>
                  <option value="md">กลาง (MD)</option>
                  <option value="lg">กว้าง (LG)</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>การจัดแนวตั้ง</label>
                <select
                  value={p.align || 'top'}
                  onChange={(e) => update({ align: e.target.value })}
                  className={inputCls}
                >
                  <option value="top">ชิดบน (Top)</option>
                  <option value="center">กึ่งกลาง (Center)</option>
                  <option value="stretch">ยืดเต็มความสูง (Stretch)</option>
                </select>
              </div>
            </div>

            <div className="space-y-2.5">
              {normalizedCols.map((childList, colIdx) => (
                <div
                  key={colIdx}
                  className="p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-neutral-700">
                      คอลัมน์ที่ {colIdx + 1} ({childList.length} บล็อกย่อย)
                    </span>
                    <select
                      value=""
                      onChange={(e) => {
                        const childType = e.target.value;
                        if (!childType) return;
                        const def = BLOCK_MAP[childType];
                        setColBlocks(colIdx, [
                          ...childList,
                          { type: childType, props: JSON.parse(JSON.stringify(def?.defaultProps || {})) },
                        ]);
                      }}
                      className="py-1 px-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold outline-none cursor-pointer"
                    >
                      <option value="">+ เพิ่มบล็อกย่อย...</option>
                      {childOptions.map((opt) => (
                        <option key={opt.type} value={opt.type}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {childList.length === 0 ? (
                    <div className="text-[11px] text-neutral-400 text-center py-3 border border-dashed border-neutral-200 rounded-lg bg-white">
                      ยังไม่มีบล็อกในคอลัมน์นี้ — เลือกจากปุ่ม &ldquo;+ เพิ่มบล็อกย่อย&rdquo; ด้านขวาบน
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {childList.map((child, cBlockIdx) => {
                        const childDef = BLOCK_MAP[child.type];
                        return (
                          <div
                            key={cBlockIdx}
                            className="bg-white rounded-lg border border-neutral-200 overflow-hidden"
                          >
                            <div className="flex items-center justify-between gap-1 px-2.5 py-1.5 bg-neutral-100/70 border-b border-neutral-100">
                              <span className="text-[11px] font-bold text-neutral-700 truncate">
                                {childDef?.label || child.type}
                              </span>
                              <div className="flex items-center gap-0.5">
                                <button
                                  type="button"
                                  disabled={cBlockIdx === 0}
                                  onClick={() => {
                                    const next = [...childList];
                                    const [m] = next.splice(cBlockIdx, 1);
                                    next.splice(cBlockIdx - 1, 0, m);
                                    setColBlocks(colIdx, next);
                                  }}
                                  className="p-0.5 text-neutral-500 disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={cBlockIdx === childList.length - 1}
                                  onClick={() => {
                                    const next = [...childList];
                                    const [m] = next.splice(cBlockIdx, 1);
                                    next.splice(cBlockIdx + 1, 0, m);
                                    setColBlocks(colIdx, next);
                                  }}
                                  className="p-0.5 text-neutral-500 disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setColBlocks(
                                      colIdx,
                                      childList.filter((_, j) => j !== cBlockIdx)
                                    )
                                  }
                                  className="p-0.5 text-neutral-400 hover:text-red-600 cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                            <div className="p-2.5">
                              {child.type === 'rich_text' ? (
                                <div className="space-y-1.5">
                                  <input
                                    type="text"
                                    placeholder="หัวข้อ"
                                    value={child.props?.heading || ''}
                                    onChange={(e) =>
                                      setColBlocks(
                                        colIdx,
                                        childList.map((it, j) =>
                                          j === cBlockIdx
                                            ? { ...it, props: { ...(it.props || {}), heading: e.target.value } }
                                            : it
                                        )
                                      )
                                    }
                                    className={inputCls}
                                  />
                                  <VisualContentEditor
                                    value={child.props?.content || ''}
                                    onChange={(nextContent) =>
                                      setColBlocks(
                                        colIdx,
                                        childList.map((it, j) =>
                                          j === cBlockIdx
                                            ? { ...it, props: { ...(it.props || {}), content: nextContent } }
                                            : it
                                        )
                                      )
                                    }
                                    token={token}
                                    mediaList={mediaList}
                                    onMediaUploaded={onMediaUploaded}
                                    showNotification={showNotification}
                                    linkTargets={linkTargets}
                                    embedded={true}
                                    placeholder='เริ่มพิมพ์เนื้อหาหรือกด "เพิ่มย่อหน้า/หัวข้อ"'
                                  />
                                </div>
                              ) : (
                                <textarea
                                  rows={3}
                                  defaultValue={JSON.stringify(child.props || {}, null, 2)}
                                  onBlur={(e) => {
                                    try {
                                      const parsed = JSON.parse(e.target.value);
                                      setColBlocks(
                                        colIdx,
                                        childList.map((it, j) =>
                                          j === cBlockIdx ? { ...it, props: parsed } : it
                                        )
                                      );
                                    } catch {
                                      showNotification?.('JSON ของบล็อกย่อยไม่ถูกต้อง', 'error');
                                    }
                                  }}
                                  className={`${inputCls} font-mono text-[10px]`}
                                  spellCheck={false}
                                />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      }

      default:
        return (
          <div className="space-y-2">
            <div className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-2">
              บล็อกประเภท <code>{block.type}</code> ยังไม่มีฟอร์ม GUI เฉพาะ สามารถแก้ไขผ่านแท็บ JSON ได้
            </div>
          </div>
        );
    }
  };

  const renderBlockList = () => (
    <div
      className={
        seamless
          ? 'py-3 space-y-3 min-h-[260px]'
          : 'p-3 space-y-2.5 min-h-[260px] max-h-[62vh] overflow-y-auto'
      }
    >
      {blocks.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center bg-white rounded-xl border border-dashed border-neutral-300 px-4">
          <Blocks className="w-9 h-9 text-neutral-300 mb-2" />
          <p className="text-xs font-semibold text-neutral-700 mb-1">
            หน้าเพจนี้ยังไม่มีบล็อกเนื้อหา
          </p>
          <p className="text-[11px] text-neutral-400 mb-4 max-w-md">
            กดปุ่ม &ldquo;เพิ่มบล็อก&rdquo; เพื่อประกอบหน้าเพจแบบ WordPress Gutenberg หรือให้ AI Agent
            สร้างผ่าน MCP ได้ทันที
          </p>
          <button
            type="button"
            onClick={() => setInserterOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" /> เลือกบล็อกแรก
          </button>
        </div>
      ) : (
        blocks.map((block, idx) => {
          const def = BLOCK_MAP[block.type];
          const Icon = def?.icon || Blocks;
          const isExpanded = expandedIndex === idx;
          const summary = getBlockSummary(block);
          return (
            <React.Fragment key={idx}>
            <div
              onDragOver={(e) => {
                if (dragIdx !== null && dragIdx !== idx) {
                  e.preventDefault();
                  setDragOverIdx(idx);
                }
              }}
              onDragLeave={() => {
                if (dragOverIdx === idx) setDragOverIdx(null);
              }}
              onDrop={(e) => {
                if (dragIdx !== null) {
                  e.preventDefault();
                  reorderBlock(dragIdx, idx);
                }
                setDragIdx(null);
                setDragOverIdx(null);
              }}
              className={`bg-white rounded-xl border transition overflow-hidden ${
                dragOverIdx === idx
                  ? 'border-emerald-500 ring-2 ring-emerald-300'
                  : isExpanded
                  ? 'border-emerald-400 shadow-sm ring-1 ring-emerald-200/70'
                  : 'border-neutral-200 hover:border-emerald-300'
              } ${dragIdx === idx ? 'opacity-60' : ''}`}
            >
              {/* Header */}
              <div className="flex items-center justify-between gap-2 px-3 py-2 bg-neutral-50/90 border-b border-neutral-100">
                <div className="flex items-center gap-1 min-w-0 flex-1">
                  <span
                    draggable
                    onDragStart={(e) => {
                      setDragIdx(idx);
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', String(idx));
                    }}
                    onDragEnd={() => {
                      setDragIdx(null);
                      setDragOverIdx(null);
                    }}
                    title="ลากเพื่อจัดลำดับบล็อก"
                    className="p-0.5 text-neutral-300 hover:text-neutral-600 cursor-grab active:cursor-grabbing shrink-0"
                  >
                    <GripVertical className="w-3.5 h-3.5" />
                  </span>
                  <button
                    type="button"
                    onClick={() => setExpandedIndex(isExpanded ? -1 : idx)}
                    className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                  >
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4 text-neutral-400 shrink-0" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
                  )}
                  <span className="w-6 h-6 rounded-md bg-emerald-50 border border-emerald-200/70 flex items-center justify-center shrink-0">
                    <Icon className="w-3.5 h-3.5 text-emerald-600" />
                  </span>
                  <span className="text-xs font-bold text-neutral-800 shrink-0">
                    {def?.label || block.type}
                  </span>
                  {block.hidden && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-semibold shrink-0">
                      ซ่อนอยู่
                    </span>
                  )}
                  {summary && (
                    <span className="text-[11px] text-neutral-400 truncate">
                      — {summary}
                    </span>
                  )}
                  </button>
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleBlockHidden(idx)}
                    title={block.hidden ? 'แสดงบล็อกนี้' : 'ซ่อนบล็อกนี้ชั่วคราว'}
                    className={`p-1 rounded hover:bg-neutral-200/70 cursor-pointer ${
                      block.hidden ? 'text-amber-600' : 'text-neutral-500'
                    }`}
                  >
                    {block.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveBlock(idx, -1)}
                    title="เลื่อนขึ้น"
                    className="p-1 rounded hover:bg-neutral-200/70 text-neutral-500 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === blocks.length - 1}
                    onClick={() => moveBlock(idx, 1)}
                    title="เลื่อนลง"
                    className="p-1 rounded hover:bg-neutral-200/70 text-neutral-500 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateBlock(idx)}
                    title="ทำซ้ำบล็อกนี้"
                    className="p-1 rounded hover:bg-neutral-200/70 text-neutral-500 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteBlock(idx)}
                    title="ลบบล็อกนี้"
                    className="p-1 rounded hover:bg-red-50 text-neutral-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Fields + Global Style Panel */}
              {isExpanded && (
                <div className="p-3.5 space-y-3">
                  {renderBlockFields(block, idx)}

                  <div className="pt-2.5 border-t border-neutral-100">
                    <button
                      type="button"
                      onClick={() => setOpenStyleIdx(openStyleIdx === idx ? -1 : idx)}
                      className="w-full flex items-center justify-between text-[11px] font-semibold text-neutral-600 hover:text-emerald-700 py-1 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Paintbrush className="w-3.5 h-3.5 text-emerald-600" />
                        <span>ตั้งค่าสไตล์ / การแสดงผล (Style)</span>
                        {block.style && Object.keys(block.style).length > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px]">
                            กำหนดเองแล้ว
                          </span>
                        )}
                      </span>
                      {openStyleIdx === idx ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                    </button>

                    {openStyleIdx === idx && (() => {
                      const st = block.style || {};
                      const selCls =
                        'w-full py-1.5 px-2.5 bg-neutral-50 rounded-lg border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none';
                      return (
                        <div className="mt-2 p-3 rounded-xl bg-neutral-50/90 border border-neutral-200/80 space-y-2.5">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <div>
                              <label className="block text-[10px] font-bold text-neutral-500 mb-1">
                                พื้นหลัง
                              </label>
                              <select
                                value={st.bg || 'none'}
                                onChange={(e) => updateBlockStyle(idx, { bg: e.target.value })}
                                className={selCls}
                              >
                                <option value="none">ปกติ (None)</option>
                                <option value="white">ขาวมีกรอบ (White)</option>
                                <option value="soft">เทาอ่อน (Soft)</option>
                                <option value="emerald">เขียวอ่อน (Emerald)</option>
                                <option value="gradient">ไล่สีเขียว (Gradient)</option>
                                <option value="dark">เข้ม (Dark)</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-neutral-500 mb-1">
                                ความกว้าง
                              </label>
                              <select
                                value={st.width || 'default'}
                                onChange={(e) => updateBlockStyle(idx, { width: e.target.value })}
                                className={selCls}
                              >
                                <option value="default">ค่าเริ่มต้น</option>
                                <option value="narrow">แคบอ่านง่าย (Narrow)</option>
                                <option value="normal">ปกติ (Normal)</option>
                                <option value="wide">กว้าง (Wide)</option>
                                <option value="full">เต็มจอ (Full)</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-neutral-500 mb-1">
                                ระยะห่างบน–ล่าง
                              </label>
                              <select
                                value={st.padding || 'default'}
                                onChange={(e) => updateBlockStyle(idx, { padding: e.target.value })}
                                className={selCls}
                              >
                                <option value="default">ค่าเริ่มต้น</option>
                                <option value="none">ไม่มี (None)</option>
                                <option value="sm">เล็ก (SM)</option>
                                <option value="md">กลาง (MD)</option>
                                <option value="lg">ใหญ่ (LG)</option>
                                <option value="xl">ใหญ่มาก (XL)</option>
                              </select>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
                            <div>
                              <label className="block text-[10px] font-bold text-neutral-500 mb-1">
                                Anchor ID (ลิงก์กระโดด #id)
                              </label>
                              <input
                                type="text"
                                placeholder="เช่น admission"
                                value={st.anchorId || ''}
                                onChange={(e) =>
                                  updateBlockStyle(idx, { anchorId: e.target.value })
                                }
                                className={`${selCls} font-mono`}
                              />
                            </div>
                            <div className="flex flex-wrap gap-3 pt-3 sm:pt-4 text-[11px] text-neutral-700">
                              <label className="flex items-center gap-1.5 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={Boolean(st.hideOnMobile)}
                                  onChange={(e) =>
                                    updateBlockStyle(idx, { hideOnMobile: e.target.checked })
                                  }
                                  className="rounded text-emerald-600"
                                />
                                <span>ซ่อนบนมือถือ</span>
                              </label>
                              <label className="flex items-center gap-1.5 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={Boolean(st.hideOnDesktop)}
                                  onChange={(e) =>
                                    updateBlockStyle(idx, { hideOnDesktop: e.target.checked })
                                  }
                                  className="rounded text-emerald-600"
                                />
                                <span>ซ่อนบนเดสก์ท็อป</span>
                              </label>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>
            {/* Insert Between Divider */}
            <div className="group/insert flex items-center justify-center py-0.5">
              <button
                type="button"
                onClick={() => {
                  setInsertAtIndex(idx + 1);
                  setInserterOpen(true);
                }}
                title="แทรกบล็อกตรงนี้"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold text-neutral-400 hover:text-emerald-700 hover:bg-emerald-50 border border-transparent hover:border-emerald-200 opacity-60 hover:opacity-100 transition cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>แทรกบล็อกตรงนี้</span>
              </button>
            </div>
            </React.Fragment>
          );
        })
      )}
    </div>
  );

  const renderLivePreview = () => {
    const deviceWidthCls =
      previewDevice === 'mobile'
        ? 'max-w-[390px] mx-auto border border-neutral-200 rounded-2xl shadow-md overflow-hidden bg-white'
        : previewDevice === 'tablet'
        ? 'max-w-[768px] mx-auto border border-neutral-200 rounded-2xl shadow-md overflow-hidden bg-white'
        : 'w-full';

    return (
      <div
        className={
          seamless
            ? 'bg-neutral-50/40 rounded-2xl border border-neutral-200/70 min-h-[360px] p-4 sm:p-6'
            : 'bg-neutral-50/40 overflow-y-auto min-h-[360px] max-h-[68vh] p-4 sm:p-6'
        }
      >
        <div className={deviceWidthCls}>
          {blocks.length === 0 ? (
            <div className="text-center py-16 text-xs text-neutral-400 bg-white">
              ยังไม่มีบล็อกสำหรับแสดงตัวอย่าง
            </div>
          ) : (
            <div className="space-y-4 bg-white">
              {blocks.map((block, idx) => (
                <div key={idx} className="relative rounded-2xl">
                  <BlockRenderer blocks={[block]} siteSettings={siteSettings} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  const openMediaPicker = (callback) => {
    setMediaPickerState({ open: true, onSelect: callback });
  };

  const renderStudioCanvas = () => {
    const deviceWidthCls =
      previewDevice === 'mobile'
        ? 'max-w-[390px] mx-auto rounded-3xl shadow-lg border border-neutral-200/90'
        : previewDevice === 'tablet'
        ? 'max-w-[768px] mx-auto rounded-3xl shadow-md border border-neutral-200/90'
        : fullBleed
        ? 'max-w-none mx-auto rounded-2xl shadow-xs border border-neutral-200/80'
        : 'max-w-[1360px] mx-auto rounded-2xl shadow-xs border border-neutral-200/80';

    const editorContext = {
      editable: true,
      token,
      mediaList,
      onMediaUploaded,
      showNotification,
      linkTargets,
      openMediaPicker,
      onPatchBlockProps: (blockIdx, patch) => updateBlockProps(blockIdx, patch),
    };

    const makeNestedRenderer = () => {
      const renderNestedBlocks = (nestedBlocks, depth = 1, nestedOpts = null) => {
        if (depth > 3 || !Array.isArray(nestedBlocks)) return null;
        return nestedBlocks.map((child, childIdx) => {
          const ChildComp = BLOCK_COMPONENTS[child?.type];
          if (!ChildComp) return null;
          const childWrapper = getBlockWrapperProps(child?.style);
          const childOnPatch = nestedOpts?.onPatchChild
            ? (patch) => nestedOpts.onPatchChild(childIdx, patch)
            : undefined;
          const childEl = (
            <ChildComp
              key={childIdx}
              siteSettings={siteSettings}
              editable={true}
              onPatchProps={childOnPatch}
              editorContext={editorContext}
              renderNestedBlocks={(nb, nextOpts) =>
                renderNestedBlocks(nb, depth + 1, nextOpts || nestedOpts)
              }
              {...(child.props || {})}
            />
          );
          if (!childWrapper) return childEl;
          return (
            <div key={childIdx} id={childWrapper.id} className={childWrapper.className}>
              {childEl}
            </div>
          );
        });
      };
      return renderNestedBlocks;
    };

    return (
      <div
        ref={canvasScrollRef}
        className={`flex-1 min-w-0 overflow-y-auto bg-neutral-100/80 ${
          fullBleed && previewDevice === 'desktop'
            ? 'px-2 sm:px-4 py-3 sm:py-4'
            : 'px-3 sm:px-6 lg:px-8 py-4 sm:py-6'
        }`}
        onClick={() => {
          setExpandedIndex(-1);
          setInspectorTab('doc');
        }}
      >
        <div
          className={`w-full bg-white min-h-[calc(100vh-140px)] transition-all duration-200 ${
            fullBleed && previewDevice === 'desktop'
              ? 'px-0 py-0 overflow-hidden'
              : fullBleed
              ? 'px-0 py-0 overflow-hidden'
              : 'px-4 sm:px-8 lg:px-10 py-6 sm:py-8'
          } ${deviceWidthCls}`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Optional Document Hero Header (Title / Cover Image) */}
          {canvasHeader && (
            <div
              className="mb-4"
              onClick={() => {
                setExpandedIndex(-1);
                setInspectorTab('doc');
              }}
            >
              {typeof canvasHeader === 'function' ? canvasHeader({ openMediaPicker }) : canvasHeader}
            </div>
          )}

          {/* Top Insert Between Trigger */}
          {blocks.length > 0 && (
            <div className={`group/insert flex items-center justify-center relative z-20 ${fullBleed ? 'h-0 my-0' : 'h-4 -my-1'}`}>
              <div className="absolute inset-x-0 top-1/2 h-px bg-emerald-400/0 group-hover/insert:bg-emerald-400/70 transition-colors" />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setInsertAtIndex(0);
                  setInserterOpen(true);
                }}
                className={`${fullBleed ? 'absolute top-0 -translate-y-1/2' : 'relative'} inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white text-emerald-700 border border-emerald-300 shadow-2xs opacity-0 group-hover/insert:opacity-100 transition cursor-pointer`}
              >
                <Plus className="w-3 h-3" /> แทรกบล็อกตรงนี้
              </button>
            </div>
          )}

          {blocks.length === 0 ? (
            <div className="py-16 px-6 text-center border-2 border-dashed border-neutral-200 rounded-3xl bg-neutral-50/50 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <Blocks className="w-6 h-6" />
              </div>
              <div>
                <p className="text-base font-bold text-neutral-800">เริ่มสร้างเนื้อหาบนหน้านี้</p>
                <p className="text-sm text-neutral-500 mt-1">
                  คลิกปุ่มด้านล่างเพื่อเพิ่มบล็อก แล้วคลิกแก้ไขข้อความและรูปภาพได้ทันทีบนหน้าจอจริง
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setInsertAtIndex(0);
                    addBlock('rich_text');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-xs cursor-pointer transition"
                >
                  <Type className="w-4 h-4" /> เพิ่มเนื้อหาบทความ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInsertAtIndex(0);
                    addBlock('hero_banner');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 text-sm font-semibold cursor-pointer transition"
                >
                  <Sparkles className="w-4 h-4" /> เพิ่มแบนเนอร์หัวข้อ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInsertAtIndex(null);
                    setInserterOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-sm font-semibold cursor-pointer transition"
                >
                  <Plus className="w-4 h-4" /> เลือกบล็อกทั้งหมด
                </button>
              </div>
            </div>
          ) : (
            <div className={fullBleed ? 'space-y-0' : 'space-y-2'}>
              {blocks.map((block, idx) => {
                const Comp = BLOCK_COMPONENTS[block.type];
                const def = BLOCK_MAP[block.type];
                const isSelected = expandedIndex === idx;
                const isHidden = Boolean(block.hidden);
                const wrapper = getBlockWrapperProps(block.style, { fullBleed });
                const BlockIcon = def?.icon || Blocks;

                const renderedBlock = Comp ? (
                  <Comp
                    siteSettings={siteSettings}
                    editable={true}
                    fullBleed={fullBleed}
                    onPatchProps={(patch) => updateBlockProps(idx, patch)}
                    editorContext={editorContext}
                    renderNestedBlocks={makeNestedRenderer()}
                    {...(block.props || {})}
                  />
                ) : (
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                    ไม่พบคอมโพเนนต์สำหรับบล็อกประเภท <code>{block.type}</code>
                  </div>
                );

                return (
                  <React.Fragment key={idx}>
                    <div
                      data-block-index={idx}
                      onClick={(e) => {
                        e.stopPropagation();
                        setExpandedIndex(idx);
                        setInspectorTab('block');
                      }}
                      onDragOver={(e) => {
                        if (dragIdx !== null && dragIdx !== idx) {
                          e.preventDefault();
                          setDragOverIdx(idx);
                        }
                      }}
                      onDragLeave={() => {
                        if (dragOverIdx === idx) setDragOverIdx(null);
                      }}
                      onDrop={(e) => {
                        if (dragIdx !== null) {
                          e.preventDefault();
                          e.stopPropagation();
                          reorderBlock(dragIdx, idx);
                        }
                        setDragIdx(null);
                        setDragOverIdx(null);
                      }}
                      className={`relative group/block transition-all ${
                        fullBleed ? '' : 'rounded-2xl'
                      } ${
                        dragOverIdx === idx
                          ? 'ring-2 ring-emerald-500 ring-inset bg-emerald-50/20'
                          : isSelected
                          ? 'ring-2 ring-emerald-500/90 ring-inset'
                          : 'hover:ring-1 hover:ring-dashed hover:ring-emerald-400/90 hover:ring-inset'
                      } ${dragIdx === idx || isHidden ? 'opacity-50' : ''}`}
                    >
                      {/* Floating Label & Drag Handle (Top-Left) */}
                      <div
                        className={`absolute ${fullBleed ? 'top-2' : '-top-3.5'} left-3 z-30 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold shadow-sm border transition-opacity ${
                          isHidden
                            ? 'bg-amber-100 text-amber-900 border-amber-300 opacity-100'
                            : isSelected
                            ? 'bg-emerald-600 text-white border-emerald-600 opacity-100'
                            : 'bg-white text-neutral-700 border-neutral-200 opacity-0 group-hover/block:opacity-100'
                        }`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span
                          draggable
                          onDragStart={(e) => {
                            e.stopPropagation();
                            setDragIdx(idx);
                            e.dataTransfer.effectAllowed = 'move';
                            e.dataTransfer.setData('text/plain', String(idx));
                          }}
                          onDragEnd={() => {
                            setDragIdx(null);
                            setDragOverIdx(null);
                          }}
                          title="ลากเพื่อย้ายลำดับบล็อก"
                          className="cursor-grab active:cursor-grabbing"
                        >
                          <GripVertical className="w-3 h-3" />
                        </span>
                        <BlockIcon className="w-3 h-3 shrink-0" />
                        <span>{def?.label || block.type}</span>
                        {isHidden && <span className="ml-0.5 text-[10px]">(ซ่อนอยู่)</span>}
                      </div>

                      {/* Floating Block Action Toolbar (Top-Right) */}
                      <div
                        className={`absolute ${fullBleed ? 'top-2' : '-top-3.5'} right-3 z-30 inline-flex items-center gap-0.5 px-1 py-0.5 rounded-full bg-white border border-neutral-200 shadow-sm transition-opacity ${
                          isSelected || isHidden
                            ? 'opacity-100'
                            : 'opacity-0 group-hover/block:opacity-100 focus-within:opacity-100'
                        }`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => toggleBlockHidden(idx)}
                          title={isHidden ? 'แสดงบล็อกนี้' : 'ซ่อนบล็อกนี้ชั่วคราว'}
                          aria-label={isHidden ? 'แสดงบล็อกนี้' : 'ซ่อนบล็อกนี้ชั่วคราว'}
                          className={`p-1 rounded-full hover:bg-neutral-100 cursor-pointer ${
                            isHidden ? 'text-amber-600' : 'text-neutral-600'
                          }`}
                        >
                          {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveBlock(idx, -1)}
                          title="เลื่อนบล็อกขึ้น"
                          className="p-1 rounded-full text-neutral-600 hover:bg-neutral-100 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === blocks.length - 1}
                          onClick={() => moveBlock(idx, 1)}
                          title="เลื่อนบล็อกลง"
                          className="p-1 rounded-full text-neutral-600 hover:bg-neutral-100 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateBlock(idx)}
                          title="ทำซ้ำบล็อก"
                          className="p-1 rounded-full text-neutral-600 hover:bg-neutral-100 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setExpandedIndex(idx);
                            setInspectorTab('block');
                            onSidebarOpenChange?.(true);
                          }}
                          title="ตั้งค่าบล็อก"
                          className="p-1 rounded-full text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                        >
                          <Paintbrush className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteBlock(idx)}
                          title="ลบบล็อก"
                          className="p-1 rounded-full text-neutral-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Actual Block Output */}
                      <div className={wrapper ? wrapper.className : undefined} id={wrapper?.id}>
                        {renderedBlock}
                      </div>
                    </div>

                    {/* Insert Between Divider */}
                    <div className={`group/insert flex items-center justify-center relative z-20 ${fullBleed ? 'h-0 my-0' : 'h-4 -my-1'}`}>
                      <div className="absolute inset-x-0 top-1/2 h-px bg-emerald-400/0 group-hover/insert:bg-emerald-400/70 transition-colors" />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setInsertAtIndex(idx + 1);
                          setInserterOpen(true);
                        }}
                        className={`${fullBleed ? 'absolute top-0 -translate-y-1/2' : 'relative'} inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white text-emerald-700 border border-emerald-300 shadow-2xs opacity-0 group-hover/insert:opacity-100 transition cursor-pointer`}
                      >
                        <Plus className="w-3 h-3" /> แทรกบล็อกตรงนี้
                      </button>
                    </div>
                  </React.Fragment>
                );
              })}

              {/* Bottom Add Block CTA */}
              <div className={fullBleed ? 'py-6 flex justify-center bg-neutral-50/60 border-t border-dashed border-neutral-200' : 'pt-4 flex justify-center'}>
                <button
                  type="button"
                  onClick={() => {
                    setInsertAtIndex(null);
                    setInserterOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border-2 border-dashed border-neutral-300 hover:border-emerald-400 hover:bg-emerald-50/50 text-neutral-500 hover:text-emerald-700 text-sm font-semibold transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>เพิ่มบล็อกใหม่</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderStudioInspector = () => {
    const selectedBlock =
      expandedIndex >= 0 && expandedIndex < blocks.length ? blocks[expandedIndex] : null;
    const selectedDef = selectedBlock ? BLOCK_MAP[selectedBlock.type] : null;
    const st = selectedBlock?.style || {};
    const selCls =
      'w-full py-1.5 px-2.5 bg-white rounded-lg border border-neutral-200 text-xs focus:border-emerald-500 outline-none';

    return (
      <aside className="fixed lg:static right-0 top-16 bottom-16 lg:bottom-0 z-30 w-[320px] sm:w-[340px] lg:w-[340px] xl:w-[380px] shrink-0 bg-neutral-50 border-l border-neutral-200 flex flex-col overflow-hidden shadow-xl lg:shadow-none">
        {/* 2-Tab Inspector Header */}
        <div className="flex items-center border-b border-neutral-200 bg-white px-2 pt-2 shrink-0">
          <button
            type="button"
            onClick={() => setInspectorTab('doc')}
            className={`flex-1 pb-2.5 px-2 text-xs font-bold border-b-2 transition cursor-pointer ${
              inspectorTab === 'doc'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-neutral-500 hover:text-neutral-800'
            }`}
          >
            {documentTabLabel}
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('block')}
            className={`flex-1 pb-2.5 px-2 text-xs font-bold border-b-2 transition cursor-pointer flex items-center justify-center gap-1.5 ${
              inspectorTab === 'block'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent text-neutral-500 hover:text-neutral-800'
            }`}
          >
            <span>บล็อก</span>
            {selectedBlock && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            )}
          </button>
          {onSidebarOpenChange && (
            <button
              type="button"
              onClick={() => onSidebarOpenChange(false)}
              title="ซ่อนแถบตั้งค่า"
              className="lg:hidden p-1.5 mb-1.5 rounded-lg hover:bg-neutral-100 text-neutral-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden">
          {inspectorTab === 'doc' ? (
            documentSidebar
          ) : !selectedBlock ? (
            <div className="p-8 text-center space-y-2 text-neutral-400">
              <Paintbrush className="w-8 h-8 mx-auto opacity-40" />
              <p className="text-sm font-semibold text-neutral-600">ยังไม่ได้เลือกบล็อก</p>
              <p className="text-xs leading-relaxed">
                คลิกที่บล็อกใดก็ได้บนหน้าจอเพื่อปรับตั้งค่ารายละเอียด สี พื้นหลัง หรือระยะห่าง
              </p>
            </div>
          ) : (
            <div className="divide-y divide-neutral-200/80">
              <div className="p-4 bg-white flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-neutral-900 truncate">
                    {selectedDef?.label || selectedBlock.type}
                  </p>
                  <p className="text-[11px] text-neutral-400 truncate">
                    บล็อกลำดับที่ {expandedIndex + 1}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleBlockHidden(expandedIndex)}
                    title={selectedBlock.hidden ? 'แสดงบล็อกนี้' : 'ซ่อนบล็อกนี้ชั่วคราว'}
                    className={`p-1.5 rounded-lg cursor-pointer ${
                      selectedBlock.hidden
                        ? 'bg-amber-100 hover:bg-amber-200 text-amber-800'
                        : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-600'
                    }`}
                  >
                    {selectedBlock.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateBlock(expandedIndex)}
                    title="ทำซ้ำ"
                    className="p-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-600 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteBlock(expandedIndex)}
                    title="ลบบล็อก"
                    className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="p-4 space-y-3 bg-white">
                <h4 className="text-[11px] font-bold text-neutral-500 uppercase tracking-wide">
                  การตั้งค่าบล็อก
                </h4>
                {renderBlockFields(selectedBlock, expandedIndex)}
              </div>

              <div className="p-4 space-y-3 bg-neutral-50">
                <h4 className="text-[11px] font-bold text-neutral-500 uppercase tracking-wide">
                  รูปแบบและระยะห่าง
                </h4>
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-neutral-600 mb-1">พื้นหลัง</label>
                    <select
                      value={st.bg || 'none'}
                      onChange={(e) => updateBlockStyle(expandedIndex, { bg: e.target.value })}
                      className={selCls}
                    >
                      <option value="none">ปกติ (None)</option>
                      <option value="white">ขาวมีกรอบ (White)</option>
                      <option value="soft">เทาอ่อน (Soft)</option>
                      <option value="emerald">เขียวอ่อน (Emerald)</option>
                      <option value="gradient">ไล่สีเขียว (Gradient)</option>
                      <option value="dark">เข้ม (Dark)</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-medium text-neutral-600 mb-1">ความกว้าง</label>
                      <select
                        value={st.width || 'default'}
                        onChange={(e) => updateBlockStyle(expandedIndex, { width: e.target.value })}
                        className={selCls}
                      >
                        <option value="default">ค่าเริ่มต้น</option>
                        <option value="narrow">แคบอ่านง่าย</option>
                        <option value="normal">ปกติ</option>
                        <option value="wide">กว้าง</option>
                        <option value="full">เต็มจอ</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-neutral-600 mb-1">ระยะบน–ล่าง</label>
                      <select
                        value={st.padding || 'default'}
                        onChange={(e) => updateBlockStyle(expandedIndex, { padding: e.target.value })}
                        className={selCls}
                      >
                        <option value="default">ค่าเริ่มต้น</option>
                        <option value="none">ไม่มี</option>
                        <option value="sm">เล็ก</option>
                        <option value="md">กลาง</option>
                        <option value="lg">ใหญ่</option>
                        <option value="xl">ใหญ่มาก</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-neutral-600 mb-1">Anchor ID (#id)</label>
                    <input
                      type="text"
                      placeholder="เช่น admission"
                      value={st.anchorId || ''}
                      onChange={(e) => updateBlockStyle(expandedIndex, { anchorId: e.target.value })}
                      className={`${selCls} font-mono`}
                    />
                  </div>
                  <div className="flex flex-wrap gap-3 pt-1 text-xs text-neutral-700">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(st.hideOnMobile)}
                        onChange={(e) =>
                          updateBlockStyle(expandedIndex, { hideOnMobile: e.target.checked })
                        }
                        className="rounded text-emerald-600"
                      />
                      <span>ซ่อนบนมือถือ</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(st.hideOnDesktop)}
                        onChange={(e) =>
                          updateBlockStyle(expandedIndex, { hideOnDesktop: e.target.checked })
                        }
                        className="rounded text-emerald-600"
                      />
                      <span>ซ่อนบนเดสก์ท็อป</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>
    );
  };

  if (studioMode) {
    return (
      <div className="flex flex-col flex-1 min-h-0 h-full overflow-hidden">
        {/* Studio Top Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-2 bg-white border-b border-neutral-200 shrink-0 z-20">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (mode !== 'visual') setMode('visual');
                setInsertAtIndex(null);
                setInserterOpen((prev) => !prev);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition cursor-pointer shadow-2xs"
            >
              <Plus className="w-4 h-4" />
              <span>เพิ่มบล็อก</span>
            </button>

            <button
              type="button"
              disabled={past.length === 0}
              onClick={handleUndo}
              title="ย้อนกลับ (Undo)"
              className="inline-flex items-center justify-center p-2 rounded-lg text-neutral-600 hover:bg-neutral-100 border border-neutral-200/80 transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={future.length === 0}
              onClick={handleRedo}
              title="ทำซ้ำ (Redo)"
              className="inline-flex items-center justify-center p-2 rounded-lg text-neutral-600 hover:bg-neutral-100 border border-neutral-200/80 transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            >
              <Redo2 className="w-4 h-4" />
            </button>

            <div className="hidden sm:flex items-center bg-neutral-100 p-0.5 rounded-lg border border-neutral-200 ml-1">
              {[
                { key: 'desktop', icon: Monitor, title: 'คอมพิวเตอร์ (Desktop)' },
                { key: 'tablet', icon: Tablet, title: 'แท็บเล็ต (Tablet)' },
                { key: 'mobile', icon: Smartphone, title: 'มือถือ (Mobile)' },
              ].map((d) => {
                const DevIcon = d.icon;
                return (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => setPreviewDevice(d.key)}
                    title={d.title}
                    className={`p-1.5 rounded-md transition cursor-pointer ${
                      previewDevice === d.key
                        ? 'bg-white text-emerald-700 shadow-2xs'
                        : 'text-neutral-500 hover:text-neutral-900'
                    }`}
                  >
                    <DevIcon className="w-3.5 h-3.5" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-neutral-100 p-0.5 rounded-lg border border-neutral-200 text-xs">
              <button
                type="button"
                onClick={() => setMode('visual')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                  mode === 'visual'
                    ? 'bg-white text-neutral-900 shadow-2xs font-semibold'
                    : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                <Paintbrush className="w-3.5 h-3.5" />
                <span>แก้ไขหน้าเว็บ</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('json')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                  mode === 'json'
                    ? 'bg-white text-indigo-700 shadow-2xs font-semibold'
                    : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>ขั้นสูง (โค้ด)</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleOpenLivePreviewTab}
              title="เปิดหน้าตัวอย่างในแท็บใหม่ และอัปเดตทันทีเมื่อแก้ไข"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition cursor-pointer"
            >
              {previewTabConnected && (
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
              )}
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden md:inline">เปิดตัวอย่างแท็บใหม่</span>
            </button>
          </div>
        </div>

        {/* Block Inserter Drawer */}
        {mode === 'visual' && inserterOpen && (
          <div className="p-4 bg-white border-b border-neutral-200 space-y-3 max-h-[45vh] overflow-y-auto shadow-md z-20 shrink-0">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-neutral-800">
                {insertAtIndex !== null
                  ? `เลือกบล็อกที่จะแทรกตำแหน่งที่ ${insertAtIndex + 1}`
                  : 'เลือกบล็อกที่ต้องการวางบนหน้าเว็บ'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setInsertAtIndex(null);
                  setInserterOpen(false);
                }}
                className="p-1 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {groups.map((grp) => (
              <div key={grp}>
                <div className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider mb-1.5">
                  {grp}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {BLOCK_DEFS.filter((d) => d.group === grp).map((def) => {
                    const Icon = def.icon;
                    return (
                      <button
                        key={def.type}
                        type="button"
                        onClick={() => addBlock(def.type)}
                        className="flex items-start gap-2.5 p-2.5 rounded-xl border border-neutral-200 bg-neutral-50 hover:bg-emerald-50 hover:border-emerald-300 text-left transition cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-lg bg-white border border-neutral-200 flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4 text-emerald-600" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-neutral-800 truncate">
                            {def.label}
                          </div>
                          <div className="text-[10px] text-neutral-500 leading-snug line-clamp-2">
                            {def.description}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Main 2-Column Studio Body */}
        <div className="relative flex flex-1 min-h-0 overflow-hidden">
          {mode === 'visual' ? (
            renderStudioCanvas()
          ) : (
            <div className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-6 bg-white space-y-2">
              {jsonError && (
                <div className="flex items-start gap-2 p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{jsonError}</span>
                </div>
              )}
              <textarea
                rows={24}
                value={jsonText}
                onChange={(e) => handleJsonChange(e.target.value)}
                className="w-full py-3 px-4 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-indigo-500 outline-none leading-relaxed font-mono"
                spellCheck={false}
              />
              <p className="text-[11px] text-neutral-400">
                ข้อมูลนี้ใช้โครงสร้างเดียวกับ MCP tool <code>create_or_update_page</code> (ฟิลด์{' '}
                <code>layout_data</code>) โดยตรง
              </p>
            </div>
          )}

          {/* Mobile backdrop for sidebar */}
          {sidebarOpen && onSidebarOpenChange && (
            <button
              type="button"
              aria-label="ปิดแถบตั้งค่า"
              onClick={() => onSidebarOpenChange(false)}
              className="lg:hidden fixed inset-0 top-16 z-20 bg-black/30 cursor-pointer"
            />
          )}

          {sidebarOpen && renderStudioInspector()}
        </div>

        {/* Shared Media Library Picker Modal (above fullscreen editor z-50) */}
        <MediaLibraryPickerModal
          open={mediaPickerState.open}
          onClose={() => setMediaPickerState({ open: false, onSelect: null })}
          mediaList={mediaList}
          onSelect={(url) => mediaPickerState.onSelect?.(url)}
        />
      </div>
    );
  }

  return (
    <div
      className={
        seamless
          ? 'bg-transparent'
          : 'border border-neutral-200 rounded-2xl bg-neutral-50/60 overflow-hidden'
      }
    >
      {/* Top Bar */}
      <div
        className={
          seamless
            ? 'sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 px-1 py-2 bg-white/95 backdrop-blur-xs border-b border-neutral-200/80'
            : 'flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-white border-b border-neutral-200'
        }
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (mode !== 'visual') setMode('visual');
              setInsertAtIndex(null);
              setInserterOpen((prev) => !prev);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition cursor-pointer shadow-2xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>เพิ่มบล็อก</span>
          </button>

          <button
            type="button"
            disabled={past.length === 0}
            onClick={handleUndo}
            title="ย้อนกลับบล็อก (Undo)"
            className="inline-flex items-center justify-center p-1.5 rounded-lg text-neutral-600 hover:bg-neutral-100 border border-neutral-200/80 transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={future.length === 0}
            onClick={handleRedo}
            title="ทำซ้ำบล็อก (Redo)"
            className="inline-flex items-center justify-center p-1.5 rounded-lg text-neutral-600 hover:bg-neutral-100 border border-neutral-200/80 transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          {mode === 'preview' && (
            <div className="flex items-center bg-neutral-100 p-0.5 rounded-lg border border-neutral-200 ml-1">
              {[
                { key: 'desktop', icon: Monitor, title: 'คอมพิวเตอร์ (Desktop)' },
                { key: 'tablet', icon: Tablet, title: 'แท็บเล็ต (Tablet)' },
                { key: 'mobile', icon: Smartphone, title: 'มือถือ (Mobile)' },
              ].map((d) => {
                const DevIcon = d.icon;
                return (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => setPreviewDevice(d.key)}
                    title={d.title}
                    className={`p-1 rounded-md transition cursor-pointer ${
                      previewDevice === d.key
                        ? 'bg-white text-emerald-700 shadow-2xs'
                        : 'text-neutral-500 hover:text-neutral-900'
                    }`}
                  >
                    <DevIcon className="w-3.5 h-3.5" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Mode Switcher + Live Preview Tab Button */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center bg-neutral-100 p-0.5 rounded-lg border border-neutral-200 text-xs">
            <button
              type="button"
              onClick={() => setMode('visual')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                mode === 'visual'
                  ? 'bg-white text-neutral-900 shadow-2xs font-semibold'
                  : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              <Blocks className="w-3.5 h-3.5" />
              <span>แก้ไข</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('preview')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                mode === 'preview'
                  ? 'bg-white text-emerald-700 shadow-2xs font-semibold'
                  : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>ดูตัวอย่าง</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('json')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
                mode === 'json'
                  ? 'bg-white text-indigo-700 shadow-2xs font-semibold'
                  : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>ขั้นสูง (โค้ด)</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleOpenLivePreviewTab}
            title="เปิดหน้าตัวอย่างในแท็บใหม่ และอัปเดตทันทีเมื่อแก้ไข"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition cursor-pointer"
          >
            {previewTabConnected && (
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
            )}
            <ExternalLink className="w-3.5 h-3.5" />
            <span>เปิดตัวอย่างแท็บใหม่</span>
          </button>
        </div>
      </div>

      {/* Block Inserter Panel */}
      {mode === 'visual' && inserterOpen && (
        <div className="p-3 bg-white border-b border-neutral-200 space-y-3 animate-in fade-in duration-100">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-neutral-800">
              {insertAtIndex !== null
                ? `เลือกบล็อกที่จะแทรกหลังลำดับที่ ${insertAtIndex}`
                : 'เลือกบล็อกที่ต้องการวางบนหน้าเพจ'}
            </span>
            <button
              type="button"
              onClick={() => {
                setInsertAtIndex(null);
                setInserterOpen(false);
              }}
              className="text-neutral-400 hover:text-neutral-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {groups.map((grp) => (
            <div key={grp}>
              <div className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1.5">
                {grp}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {BLOCK_DEFS.filter((d) => d.group === grp).map((def) => {
                  const Icon = def.icon;
                  return (
                    <button
                      key={def.type}
                      type="button"
                      onClick={() => addBlock(def.type)}
                      className="flex items-start gap-2.5 p-2.5 rounded-xl border border-neutral-200 bg-neutral-50 hover:bg-emerald-50 hover:border-emerald-300 text-left transition cursor-pointer"
                    >
                      <div className="w-8 h-8 rounded-lg bg-white border border-neutral-200 flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4 text-emerald-600" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-neutral-800 truncate">
                          {def.label}
                        </div>
                        <div className="text-[10px] text-neutral-500 leading-snug line-clamp-2">
                          {def.description}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Visual Blocks List Only */}
      {mode === 'visual' && renderBlockList()}

      {/* Full Live Preview */}
      {mode === 'preview' && renderLivePreview()}

      {/* JSON Mode */}
      {mode === 'json' && (
        <div className="p-3 bg-white space-y-2">
          {jsonError && (
            <div className="flex items-start gap-2 p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{jsonError}</span>
            </div>
          )}
          <textarea
            rows={14}
            value={jsonText}
            onChange={(e) => handleJsonChange(e.target.value)}
            className="w-full py-2.5 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-indigo-500 outline-none leading-relaxed font-mono"
            spellCheck={false}
          />
          <p className="text-[11px] text-neutral-400">
            ข้อมูลนี้ใช้โครงสร้างเดียวกับ MCP tool <code>create_or_update_page</code> (ฟิลด์{' '}
            <code>layout_data</code>) โดยตรง
          </p>
        </div>
      )}

      {/* Footer */}
      {!seamless && (
        <div className="px-3 py-1.5 bg-neutral-100/70 border-t border-neutral-200 flex items-center justify-between text-[11px] text-neutral-500">
          <span>{blocks.length} บล็อก • รองรับการแก้ไขร่วมกันระหว่าง GUI และ AI Agent (MCP)</span>
          <span className="font-mono">layout_type: blocks</span>
        </div>
      )}
    </div>
  );
}
