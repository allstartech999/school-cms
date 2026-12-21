import { useEffect, useRef, useState } from 'react';
import { Sparkles, Compass, Cpu, Sprout, Award, ArrowRight } from 'lucide-react';

const STORY_CHAPTERS = [
  {
    id: 'smart-management',
    step: '01',
    badge: 'Smart Management',
    title: 'บริหารจัดการด้วยนวัตกรรมและระบบคุณภาพ',
    desc: 'ขับเคลื่อนสถานศึกษาด้วยระบบสารสนเทศอัจฉริยะ โปร่งใส ตรวจสอบได้ตามมาตรฐาน ITA และยกระดับคุณภาพผู้เรียนอย่างเป็นระบบ',
    metric: '100%',
    metricLabel: 'ความโปร่งใส & ระบบดิจิทัล',
    accent: 'from-emerald-500 to-teal-500',
    pillBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    glow: 'from-emerald-400/25 via-teal-400/15 to-transparent',
    icon: Cpu,
    highlights: ['ระบบสารสนเทศ E-Service ครบวงจร', 'บริหารงาน 4 ฝ่ายอย่างคล่องตัว', 'มาตรฐานคุณภาพสถานศึกษา'],
  },
  {
    id: 'active-learning',
    step: '02',
    badge: 'Active Learning & ICT',
    title: 'เรียนรู้เชิงรุก สร้างสรรค์ทักษะศตวรรษที่ 21',
    desc: 'เปลี่ยนห้องเรียนให้เป็นพื้นที่แห่งการลงมือทำ ใช้สื่อนวัตกรรม เทคโนโลยีดิจิทัล และโครงงานบูรณาการ เพื่อจุดประกายศักยภาพนักเรียนทุกคน',
    metric: '21st',
    metricLabel: 'ทักษะศตวรรษที่ 21',
    accent: 'from-sky-500 to-indigo-500',
    pillBg: 'bg-sky-50 text-sky-700 border-sky-200',
    glow: 'from-sky-400/25 via-indigo-400/15 to-transparent',
    icon: Sparkles,
    highlights: ['ห้องปฏิบัติการคอมพิวเตอร์และสื่อทันสมัย', 'โครงงานวิทยาศาสตร์และเทคโนโลยี', 'พัฒนาทักษะการคิดวิเคราะห์'],
  },
  {
    id: 'sufficiency',
    step: '03',
    badge: 'คุณธรรม & ชุมชน',
    title: 'คู่คุณธรรม นำชุมชน สืบสานเศรษฐกิจพอเพียง',
    desc: 'ปลูกฝังความซื่อสัตย์สุจริต จิตอาสา และภูมิปัญญาท้องถิ่น ควบคู่กับการเรียนรู้การอยู่ร่วมกับชุมชนอย่างยั่งยืน',
    metric: 'ESG',
    metricLabel: 'พื้นที่สีเขียวแห่งการเรียนรู้',
    accent: 'from-amber-500 to-orange-500',
    pillBg: 'bg-amber-50 text-amber-700 border-amber-200',
    glow: 'from-amber-400/25 via-orange-400/15 to-transparent',
    icon: Sprout,
    highlights: ['หลักสูตรต้านทุจริตศึกษา', 'ศูนย์เรียนรู้เศรษฐกิจพอเพียง', 'เครือข่ายความร่วมมือชุมชน'],
  },
  {
    id: 'excellence',
    step: '04',
    badge: 'สู่ความเป็นเลิศ',
    title: 'ต่อยอดอนาคต ก้าวสู่รั้วอุดมศึกษาอย่างมั่นใจ',
    desc: 'ดูแลแนะแนวนักเรียนเป็นรายบุคคล ทั้งสายวิชาการและสายอาชีพ พร้อมส่งเสริมกีฬา ดนตรี และศิลปวัฒนธรรมให้โดดเด่นรอบด้าน',
    metric: '100%',
    metricLabel: 'เป้าหมายศึกษาต่อ & มีงานทำ',
    accent: 'from-rose-500 to-pink-500',
    pillBg: 'bg-rose-50 text-rose-700 border-rose-200',
    glow: 'from-rose-400/25 via-pink-400/15 to-transparent',
    icon: Award,
    highlights: ['ระบบดูแลช่วยเหลือนักเรียนเข้มแข็ง', 'แนะแนวการศึกษาต่อและทุนการศึกษา', 'กิจกรรมพัฒนาผู้เรียนหลากหลาย'],
  },
];

/**
 * Scroll-Driven Spatial Storytelling Section.
 * On desktop, the left visual stage stays sticky and smoothly morphs
 * as the user scrolls through each chapter on the right.
 */
export default function SpatialStorySection({
  onNavigate,
  badgeLabel = 'Spatial Story',
  chapters = STORY_CHAPTERS,
}) {
  const activeChapters = Array.isArray(chapters) && chapters.length > 0 ? chapters : STORY_CHAPTERS;
  const [activeIdx, setActiveIdx] = useState(0);
  const itemRefs = useRef([]);

  useEffect(() => {
    const observers = [];
    itemRefs.current.forEach((el, idx) => {
      if (!el) return;
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setActiveIdx(idx);
            }
          });
        },
        { rootMargin: '-35% 0px -45% 0px', threshold: 0.1 }
      );
      obs.observe(el);
      observers.push(obs);
    });
    return () => observers.forEach((o) => o.disconnect());
  }, []);

  const current = activeChapters[activeIdx] || activeChapters[0];
  const ActiveIcon = current.icon;

  return (
    <section className="py-20 sm:py-28 bg-gradient-to-b from-white via-[#F4FAF6] to-white border-y border-emerald-100/80 relative">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12 lg:mb-16">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-3.5 py-1 rounded-full">
              <Compass className="w-3.5 h-3.5" />
              <span>{badgeLabel}</span>
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold site-emerald mt-3">
              เส้นทางการเรียนรู้ที่ออกแบบเพื่ออนาคต
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate?.('history')}
            className="self-start sm:self-auto px-5 py-2.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-xs transition inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>อ่านวิสัยทัศน์และประวัติโรงเรียน</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Sticky Visual Stage (Desktop) */}
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            <div className="relative rounded-[28px] bg-white border border-slate-200/80 shadow-xl overflow-hidden p-7 sm:p-9 transition-all duration-500">
              {/* Animated ambient background glow */}
              <div
                className={`absolute -top-20 -right-20 w-72 h-72 rounded-full bg-gradient-to-br ${current.glow} blur-2xl transition-all duration-700 pointer-events-none`}
              />

              {/* Top Progress Dots */}
              <div className="flex items-center justify-between mb-6 relative z-10">
                <span className={`text-[11px] font-bold px-3 py-1 rounded-full border ${current.pillBg}`}>
                  {current.badge}
                </span>
                <div className="flex items-center gap-1.5">
                  {activeChapters.map((ch, i) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        setActiveIdx(i);
                        itemRefs.current[i]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }}
                      aria-label={`ไปยังขั้นตอน ${ch.step}`}
                      className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                        i === activeIdx ? `w-7 bg-gradient-to-r ${current.accent}` : 'w-2 bg-slate-200 hover:bg-slate-300'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Dynamic Icon & Metric */}
              <div className="relative z-10 flex items-center gap-5 mb-6">
                <div
                  className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${current.accent} text-white flex items-center justify-center shadow-lg transition-all duration-500`}
                >
                  <ActiveIcon className="w-8 h-8" />
                </div>
                <div>
                  <div className="text-3xl sm:text-4xl font-extrabold text-[#0F172A] tracking-tight">
                    {current.metric}
                  </div>
                  <div className="text-xs font-semibold text-[#64748B] mt-0.5">{current.metricLabel}</div>
                </div>
              </div>

              <h3 className="relative z-10 text-xl font-bold text-[#0F172A] leading-snug mb-3 transition-all duration-300">
                {current.title}
              </h3>

              <ul className="relative z-10 space-y-2.5 mt-5 pt-5 border-t border-slate-100">
                {current.highlights.map((item) => (
                  <li key={item} className="flex items-center gap-2.5 text-xs sm:text-sm text-[#475569] font-medium">
                    <span className={`w-2 h-2 rounded-full bg-gradient-to-r ${current.accent} shrink-0`} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Scrollable Story Chapters */}
          <div className="lg:col-span-7 space-y-5 lg:space-y-8">
            {activeChapters.map((ch, idx) => {
              const isActive = idx === activeIdx;
              const Icon = ch.icon;
              return (
                <div
                  key={ch.id}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  onClick={() => setActiveIdx(idx)}
                  className={`rounded-3xl p-6 sm:p-8 border transition-all duration-500 cursor-pointer ${
                    isActive
                      ? 'bg-white border-emerald-300 shadow-lg shadow-emerald-500/10 scale-[1.01]'
                      : 'bg-white/60 border-slate-200/70 opacity-75 hover:opacity-100 hover:bg-white'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-sm shrink-0 transition-all duration-300 ${
                        isActive
                          ? `bg-gradient-to-br ${ch.accent} text-white shadow-md`
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {ch.step}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md border ${ch.pillBg}`}>
                          {ch.badge}
                        </span>
                        <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
                      </div>
                      <h4 className="text-lg font-bold text-[#0F172A] leading-snug">{ch.title}</h4>
                      <p className="text-xs sm:text-sm text-[#64748B] mt-2 leading-relaxed">{ch.desc}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
