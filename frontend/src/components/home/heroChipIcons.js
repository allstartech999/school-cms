import {
  Award,
  BookOpen,
  Cpu,
  FlaskConical,
  Globe,
  GraduationCap,
  Heart,
  Laptop,
  Leaf,
  Music,
  Palette,
  School,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';

export const HERO_CHIP_ICON_OPTIONS = [
  { key: 'school', label: 'โรงเรียน', Icon: School },
  { key: 'book', label: 'การเรียนรู้ / หนังสือ', Icon: BookOpen },
  { key: 'flask', label: 'วิทยาศาสตร์ / STEM', Icon: FlaskConical },
  { key: 'laptop', label: 'ดิจิทัล / คอมพิวเตอร์', Icon: Laptop },
  { key: 'grad', label: 'บัณฑิต / ทักษะ', Icon: GraduationCap },
  { key: 'leaf', label: 'สิ่งแวดล้อม / พื้นที่สีเขียว', Icon: Leaf },
  { key: 'trophy', label: 'รางวัล / ความสำเร็จ', Icon: Trophy },
  { key: 'award', label: 'คุณภาพ / เกียรติบัตร', Icon: Award },
  { key: 'cpu', label: 'เทคโนโลยี / นวัตกรรม', Icon: Cpu },
  { key: 'globe', label: 'สากล / โลก', Icon: Globe },
  { key: 'users', label: 'ชุมชน / นักเรียน', Icon: Users },
  { key: 'shield', label: 'ปลอดภัย / มาตรฐาน', Icon: ShieldCheck },
  { key: 'palette', label: 'ศิลปะ / สร้างสรรค์', Icon: Palette },
  { key: 'music', label: 'ดนตรี / กิจกรรม', Icon: Music },
  { key: 'heart', label: 'ดูแลใส่ใจ', Icon: Heart },
  { key: 'sparkles', label: 'ไฮไลท์ / โดดเด่น', Icon: Sparkles },
];

const ICON_MAP = Object.fromEntries(
  HERO_CHIP_ICON_OPTIONS.map((item) => [item.key, item.Icon])
);

// Map legacy saved emoji strings to crisp Lucide icons so existing sites show zero emojis.
const LEGACY_EMOJI_TO_KEY = {
  '🏫': 'school',
  '📚': 'book',
  '📖': 'book',
  '🔬': 'flask',
  '🧪': 'flask',
  '💻': 'laptop',
  '🎓': 'grad',
  '🌿': 'leaf',
  '🌱': 'leaf',
  '🏆': 'trophy',
  '🥇': 'trophy',
  '🏅': 'award',
  '⭐': 'sparkles',
  '✨': 'sparkles',
  '🌍': 'globe',
  '🌐': 'globe',
  '👥': 'users',
  '🛡️': 'shield',
  '🎨': 'palette',
  '🎵': 'music',
  '❤️': 'heart',
};

export function resolveHeroChipIconKey(rawValue, fallbackKey = 'sparkles') {
  const key = String(rawValue || '').trim();
  if (!key) return fallbackKey;
  if (ICON_MAP[key]) return key;
  if (LEGACY_EMOJI_TO_KEY[key]) return LEGACY_EMOJI_TO_KEY[key];
  return fallbackKey;
}

export function getHeroChipIcon(rawValue, fallbackKey = 'sparkles') {
  const resolvedKey = resolveHeroChipIconKey(rawValue, fallbackKey);
  return ICON_MAP[resolvedKey] || Sparkles;
}
