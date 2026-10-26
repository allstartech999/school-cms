import React, { useState } from 'react';
import { 
  Building2, 
  Compass, 
  GraduationCap, 
  Sparkles, 
  UserCheck, 
  Users, 
  CheckCircle2, 
  ChevronRight 
} from 'lucide-react';

export default function SchoolPersonnelBlock({
  title = 'โครงสร้างการบริหารและทำเนียบบุคลากร',
  subtitle = 'โรงเรียนโพนงามพิทยานุกูล อำเภอโกสุมพิสัย จังหวัดมหาสารคาม',
  badge = 'แผนผังโครงสร้างสายการบริหาร • สพม.มหาสารคาม',
  director = {
    name: 'นายวัชรินทร์ ติดวงษา',
    role: 'ผู้อำนวยการโรงเรียนโพนงามพิทยานุกูล',
    position: 'วิทยฐานะ: ผู้อำนวยการชำนาญการพิเศษ',
    photo: '/uploads/2026/10/1792823594077728192-ai.jfif',
    quote: 'มุ่งมั่นบริหารจัดการสถานศึกษาด้วยหลักธรรมาภิบาล สานต่อศาสตร์พระราชา และพัฒนาศักยภาพผู้เรียนสู่สากล',
    badges: ['ประธาน กก.สถานศึกษา', 'ITA ระดับผ่านดีเยี่ยม']
  },
  administrators = [
    {
      group: 'กลุ่มบริหารงานวิชาการ',
      name: 'นายดนุพล คำชมภู',
      role: 'หัวหน้ากลุ่มบริหารงานวิชาการ',
      position: 'ครูชำนาญการพิเศษ (วิชาเอกฟิสิกส์)',
      photo: '/uploads/2026/10/1792825707114914547-ai.jfif',
      duties: [
        'การพัฒนาหลักสูตรสถานศึกษาฐานสมรรถนะ',
        'การจัดการเรียนรู้เชิงรุก (Active Learning)',
        'งานวัดผล ประเมินผล และเทียบโอนผลการเรียน',
        'การยกระดับผลสัมฤทธิ์ทางการเรียนและ O-NET'
      ]
    },
    {
      group: 'กลุ่มบริหารงานบุคคล',
      name: 'นายปรมินทร์ อัตตะเนย์',
      role: 'หัวหน้ากลุ่มบริหารงานบุคคล',
      position: 'ครูชำนาญการ (วิชาเอกคอมพิวเตอร์)',
      photo: '/uploads/2026/10/1792825720471807597-ai.jfif',
      duties: [
        'ระบบดูแลช่วยเหลือนักเรียนและงานแนะแนว',
        'งานส่งเสริมวินัย คุณธรรม และจริยธรรมนักเรียน',
        'งานสภานักเรียนและกิจกรรมประชาธิปไตย',
        'งานบุคลากรและวิทยฐานะครู'
      ]
    },
    {
      group: 'กลุ่มบริหารงบประมาณ',
      name: 'นายโยธิน อสุริยิน',
      role: 'หัวหน้ากลุ่มบริหารงบประมาณ',
      position: 'ครูชำนาญการพิเศษ (วิชาเอกชีววิทยา)',
      photo: '/uploads/2026/10/1792825720240762293-ai.jfif',
      duties: [
        'การจัดทำแผนปฏิบัติการประจำปี (Action Plan)',
        'การบริหารงบประมาณและการเงินสถานศึกษา',
        'งานพัสดุ สินทรัพย์ และทะเบียนคุม',
        'การตรวจสอบภายในและความโปร่งใส (ITA)'
      ]
    },
    {
      group: 'กลุ่มบริหารงานทั่วไป',
      name: 'นางสาวรัตนาภรณ์ พลกำแหง',
      role: 'หัวหน้ากลุ่มบริหารทั่วไป',
      position: 'ครูชำนาญการ (วิชาเอกเคมี)',
      photo: '/uploads/2026/10/1792825718445051488-ai.jfif',
      duties: [
        'งานอาคารสถานที่และสิ่งแวดล้อม 32 ไร่',
        'งานสารบรรณและธุรการสถานศึกษา',
        'การสร้างความสัมพันธ์กับชุมชนตำบลโพนงาม',
        'ระบบสารสนเทศและการสื่อสารสถานศึกษา'
      ]
    }
  ],
  teachers = [
    { 
      name: 'นายดนุพล คำชมภู', 
      position: 'ครูชำนาญการพิเศษ', 
      department: 'กลุ่มสาระการเรียนรู้วิทยาศาสตร์และเทคโนโลยี', 
      subject: 'กลุ่มสาระวิทยาศาสตร์ฯ (ฟิสิกส์)',
      category: 'teacher',
      photo: '/uploads/2026/10/1792825707114914547-ai.jfif' 
    },
    { 
      name: 'นายโยธิน อสุริยิน', 
      position: 'ครูชำนาญการพิเศษ', 
      department: 'กลุ่มสาระการเรียนรู้วิทยาศาสตร์และเทคโนโลยี', 
      subject: 'กลุ่มสาระวิทยาศาสตร์ฯ (ชีววิทยา)',
      category: 'teacher',
      photo: '/uploads/2026/10/1792825720240762293-ai.jfif' 
    },
    { 
      name: 'นางสาวรัตนาภรณ์ พลกำแหง', 
      position: 'ครูชำนาญการ', 
      department: 'กลุ่มสาระการเรียนรู้วิทยาศาสตร์และเทคโนโลยี', 
      subject: 'กลุ่มสาระวิทยาศาสตร์ฯ (เคมี)',
      category: 'teacher',
      photo: '/uploads/2026/10/1792825718445051488-ai.jfif' 
    },
    { 
      name: 'นายปรมินทร์ อัตตะเนย์', 
      position: 'ครูชำนาญการ', 
      department: 'กลุ่มสาระการเรียนรู้วิทยาศาสตร์และเทคโนโลยี', 
      subject: 'กลุ่มสาระวิทยาศาสตร์ฯ (คอมพิวเตอร์)',
      category: 'teacher',
      photo: '/uploads/2026/10/1792825720471807597-ai.jfif' 
    },
    { 
      name: 'นายพงษ์ธนิต โถทอง', 
      position: 'ครูชำนาญการ', 
      department: 'กลุ่มสาระการเรียนรู้คณิตศาสตร์', 
      subject: 'กลุ่มสาระคณิตศาสตร์',
      category: 'teacher',
      photo: '/uploads/2026/10/1792825719806958850-ai.jfif' 
    },
    { 
      name: 'นางปริญญาพร อัตตะเนย์', 
      position: 'ครู ค.ศ.1', 
      department: 'กลุ่มสาระการเรียนรู้ภาษาไทย', 
      subject: 'กลุ่มสาระภาษาไทย',
      category: 'teacher',
      photo: '/uploads/2026/10/1792825721062810425-ai.jfif' 
    },
    { 
      name: 'นายเกียรติยศ ชมเชย', 
      position: 'ครูผู้ช่วย', 
      department: 'กลุ่มสาระการเรียนรู้สุขศึกษาและพลศึกษา', 
      subject: 'กลุ่มสาระสุขศึกษาและพลศึกษา',
      category: 'teacher',
      photo: '/uploads/2026/10/1792825721246164453-ai.jfif' 
    },
    { 
      name: 'นายณัฏฐ์วัฒน์ นิลพุฒวรกุล', 
      position: 'พนักงานราชการ', 
      department: 'กลุ่มสาระการเรียนรู้ศิลปะ', 
      subject: 'กลุ่มสาระศิลปะ (ดนตรีศึกษา)',
      category: 'teacher',
      photo: '/uploads/2026/10/1792825721472141397-ai.jfif' 
    },
    { 
      name: 'นางสาวอโนทัย พึ่งเปี่ยม', 
      position: 'ครูอัตราจ้าง', 
      department: 'กลุ่มสาระการเรียนรู้สังคมศึกษาฯ', 
      subject: 'กลุ่มสาระสังคมศึกษาฯ',
      category: 'teacher',
      photo: '/uploads/2026/10/1792825721663740263-ai.jfif' 
    },
    { 
      name: 'นางสาวพิมพิไล ดวงคำรัตน์', 
      position: 'ครูธุรการ', 
      department: 'ฝ่ายสนับสนุนการศึกษา', 
      subject: 'เจ้าหน้าที่งานธุรการและสารบรรณ',
      category: 'staff',
      photo: '/uploads/2026/10/1792825722421379109-ai.jfif' 
    },
    { 
      name: 'นายบุญเรือง ดวงสุฤทธิ์', 
      position: 'นักการภารโรง', 
      department: 'ฝ่ายสนับสนุนการศึกษา', 
      subject: 'งานบริการอาคารสถานที่และยานพาหนะ',
      category: 'staff',
      photo: '/uploads/2026/10/1792825722180058778-ai.jfif' 
    }
  ]
}) {
  const [facultyCategoryFilter, setFacultyCategoryFilter] = useState('all');

  const navigateTo = (path) => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (window.history && window.history.pushState) {
      window.history.pushState(null, '', path);
      window.dispatchEvent(new PopStateEvent('popstate'));
    } else {
      window.location.href = path;
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 animate-in fade-in duration-200">
      
      {/* Header Title */}
      <div className="text-center max-w-3xl mx-auto mb-12">
        <span className="inline-block px-3.5 py-1 rounded-full text-xs font-bold bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0] uppercase tracking-wider mb-2.5 shadow-2xs">
          {badge}
        </span>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold site-emerald tracking-tight">
          {title}
        </h1>
        <p className="text-xs sm:text-sm text-[#64748B] mt-2.5 font-medium max-w-xl mx-auto">
          {subtitle}
        </p>
        
        {/* Fast Anchor Navigation Bar */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 mt-6">
          <button
            onClick={() => navigateTo('/pages/history')}
            className="px-4 py-1.5 rounded-full text-xs font-bold bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#065F46] border border-[#A7F3D0] transition shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-[#059669]" />
            <span>ประวัติ & วิสัยทัศน์</span>
          </button>
          <button
            onClick={() => navigateTo('/pages/basic-info')}
            className="px-4 py-1.5 rounded-full text-xs font-bold bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#065F46] border border-[#A7F3D0] transition shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#059669]" />
            <span>ข้อมูลพื้นฐานโรงเรียน (ตรา/คำขวัญ)</span>
          </button>
          <a
            href="#director"
            className="px-4 py-1.5 rounded-full text-xs font-bold bg-white hover:bg-[#ECFDF5] text-[#0F172A] hover:text-[#059669] border border-[#E2E8F0] hover:border-[#10B981] transition shadow-xs flex items-center gap-1.5"
          >
            <UserCheck className="w-3.5 h-3.5 text-[#059669]" />
            <span>ผู้บริหารสถานศึกษา</span>
          </a>
          <a
            href="#departments"
            className="px-4 py-1.5 rounded-full text-xs font-bold bg-white hover:bg-[#ECFDF5] text-[#0F172A] hover:text-[#059669] border border-[#E2E8F0] hover:border-[#10B981] transition shadow-xs flex items-center gap-1.5"
          >
            <Building2 className="w-3.5 h-3.5 text-[#059669]" />
            <span>4 กลุ่มบริหารงานหลัก</span>
          </a>
          <a
            href="#faculty"
            className="px-4 py-1.5 rounded-full text-xs font-bold bg-white hover:bg-[#ECFDF5] text-[#0F172A] hover:text-[#059669] border border-[#E2E8F0] hover:border-[#10B981] transition shadow-xs flex items-center gap-1.5"
          >
            <GraduationCap className="w-3.5 h-3.5 text-[#059669]" />
            <span>คณะครูและบุคลากร</span>
          </a>
        </div>
      </div>

      {/* ======================================================== */}
      {/* LEVEL 1: ผู้บริหารสถานศึกษา (EXECUTIVE LEADERSHIP)        */}
      {/* ======================================================== */}
      <div id="director" className="scroll-mt-24">
        <div className="max-w-2xl mx-auto akat-card p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6 sm:gap-8 text-center sm:text-left relative z-10 shadow-lg border-2 border-[#D1FAE5]">
          <div className="w-36 h-48 sm:w-44 sm:h-56 rounded-2xl overflow-hidden bg-[#F0FDF4] border-2 border-[#10B981]/40 shadow-md shrink-0">
            <img 
              src={director.photo} 
              alt={`${director.name} ${director.role}`} 
              className="w-full h-full object-cover object-top"
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = '/uploads/2026/10/1792825601083477305-ai.png';
              }}
            />
          </div>
          <div className="flex-1 space-y-2.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]">
              <Sparkles className="w-3.5 h-3.5 text-[#10B981]" />
              <span>ผู้บริหารสูงสุดของสถานศึกษา (School Director)</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
              {director.name}
            </h2>
            <p className="text-sm font-bold text-[#059669]">
              {director.role}
            </p>
            <p className="text-xs text-[#64748B] font-medium">
              {director.position}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-[#64748B]">
              {director.badges && director.badges.map((b, i) => (
                <span key={i} className="bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-0.5 rounded-md font-bold text-[#047857]">
                  {b}
                </span>
              ))}
            </div>
            {director.quote && (
              <p className="text-xs text-[#475569] italic pt-2 border-t border-[#F1F5F9] leading-relaxed">
                "{director.quote}"
              </p>
            )}
          </div>
        </div>

        {/* Tree Connector: Downward Line from Director */}
        <div className="flex flex-col items-center my-6">
          <div className="w-0.5 h-10 bg-gradient-to-b from-[#10B981] to-[#059669]"></div>
          <div className="px-4 py-1.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-xs font-bold shadow-xs flex items-center gap-1.5 z-10">
            <Building2 className="w-3.5 h-3.5 text-[#059669]" />
            <span>โครงสร้างการบริหาร 4 กลุ่มงานหลักสถานศึกษา</span>
          </div>
          <div className="w-0.5 h-6 bg-[#059669]"></div>
        </div>

        {/* Tree Horizontal Branch (Desktop) */}
        <div className="hidden lg:block relative max-w-5xl mx-auto -mt-6 mb-8">
          <div className="h-0.5 bg-[#A7F3D0] w-3/4 mx-auto"></div>
          <div className="grid grid-cols-4 w-3/4 mx-auto">
            <div className="flex justify-center"><div className="w-0.5 h-6 bg-[#A7F3D0]"></div></div>
            <div className="flex justify-center"><div className="w-0.5 h-6 bg-[#A7F3D0]"></div></div>
            <div className="flex justify-center"><div className="w-0.5 h-6 bg-[#A7F3D0]"></div></div>
            <div className="flex justify-center"><div className="w-0.5 h-6 bg-[#A7F3D0]"></div></div>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* LEVEL 2: 4 เสาหลักกลุ่มบริหารงาน (4 DEPARTMENTS GRID)      */}
      {/* ======================================================== */}
      <div id="departments" className="scroll-mt-24">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {administrators.map((admin, idx) => (
            <div 
              key={idx} 
              className="akat-card p-6 flex flex-col justify-between text-center relative hover:shadow-xl transition-all"
            >
              <div>
                {/* Group Pill Header */}
                <div className="mb-4">
                  <span className="inline-block px-3 py-1 rounded-xl text-xs font-bold bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0] shadow-2xs">
                    {admin.group}
                  </span>
                </div>

                {/* Head Portrait */}
                <div className="w-28 h-36 rounded-2xl overflow-hidden bg-[#F0FDF4] border border-[#D1FAE5] shadow-xs mx-auto mb-4">
                  <img 
                    src={admin.photo} 
                    alt={admin.name} 
                    className="w-full h-full object-cover object-top"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = '/uploads/2026/10/1792825601083477305-ai.png';
                    }}
                  />
                </div>

                {/* Name & Titles */}
                <h3 className="font-bold text-sm sm:text-base text-[#0F172A] leading-tight">
                  {admin.name}
                </h3>
                <p className="text-xs text-[#059669] font-bold mt-1">
                  {admin.role}
                </p>
                <p className="text-[11px] text-[#64748B] mt-0.5">
                  {admin.position}
                </p>
              </div>

              {/* Duties List */}
              <div className="mt-5 pt-4 border-t border-[#E2E8F0] text-left">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8] block mb-2">
                  ภาระหน้าที่หลัก
                </span>
                <ul className="space-y-1.5 text-xs text-[#475569]">
                  {admin.duties && admin.duties.map((duty, dIdx) => (
                    <li key={dIdx} className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5" />
                      <span className="leading-tight text-[11px]">{duty}</span>
                    </li>
                  ))}
                </ul>
              </div>

            </div>
          ))}
        </div>
      </div>

      {/* Tree Connector: Downward Line to Faculty */}
      <div className="flex flex-col items-center my-10">
        <div className="w-0.5 h-10 bg-gradient-to-b from-[#059669] to-[#10B981]"></div>
        <div className="px-4 py-1.5 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-xs font-bold shadow-xs flex items-center gap-1.5 z-10">
          <GraduationCap className="w-4 h-4 text-[#059669]" />
          <span>คณะครูผู้สอนและบุคลากรทางการศึกษาประจำสถานศึกษา</span>
        </div>
        <div className="w-0.5 h-6 bg-[#10B981]"></div>
      </div>

      {/* ======================================================== */}
      {/* LEVEL 3: ทำเนียบคณะครูและบุคลากร (FACULTY DIRECTORY)     */}
      {/* ======================================================== */}
      <div id="faculty" className="scroll-mt-24">
        
        {/* Section Subhead & Filter */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8 pb-4 border-b border-[#E2E8F0]">
          <div>
            <h3 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
              ทำเนียบคณะครูและบุคลากรทางการศึกษา
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              บุคลากรผู้ปฏิบัติหน้าที่จัดการเรียนการสอนและสนับสนุนการศึกษา ({teachers.length} ท่าน)
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 bg-white p-1 rounded-full border border-[#E2E8F0] shadow-xs">
            <button
              onClick={() => setFacultyCategoryFilter('all')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                facultyCategoryFilter === 'all'
                  ? 'bg-[#059669] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
              }`}
            >
              ทั้งหมด ({teachers.length})
            </button>
            <button
              onClick={() => setFacultyCategoryFilter('teacher')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                facultyCategoryFilter === 'teacher'
                  ? 'bg-[#059669] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
              }`}
            >
              กลุ่มสาระการเรียนรู้ ({teachers.filter(t => t.category === 'teacher').length})
            </button>
            <button
              onClick={() => setFacultyCategoryFilter('staff')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                facultyCategoryFilter === 'staff'
                  ? 'bg-[#059669] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
              }`}
            >
              ฝ่ายสนับสนุน ({teachers.filter(t => t.category === 'staff').length})
            </button>
          </div>
        </div>

        {/* Faculty 8-Card Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
          {teachers
            .filter(t => facultyCategoryFilter === 'all' || t.category === facultyCategoryFilter)
            .map((t, idx) => (
              <div 
                key={idx} 
                className="akat-card p-5 text-center flex flex-col items-center justify-between hover:shadow-lg transition-all group"
              >
                <div className="flex flex-col items-center w-full">
                  <div className="w-24 h-32 rounded-2xl overflow-hidden bg-[#F0FDF4] border border-[#D1FAE5] shadow-xs mb-3.5 group-hover:scale-105 transition-transform duration-300">
                    <img 
                      src={t.photo} 
                      alt={t.name} 
                      className="w-full h-full object-cover object-top"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = '/uploads/2026/10/1792825601083477305-ai.png';
                      }}
                    />
                  </div>
                  <h4 className="font-bold text-xs sm:text-sm text-[#0F172A] leading-tight group-hover:text-[#059669] transition line-clamp-1">
                    {t.name}
                  </h4>
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0] mt-1.5">
                    {t.position}
                  </span>
                </div>

                <div className="mt-3.5 pt-2.5 border-t border-[#E2E8F0] w-full">
                  <p className="text-[11px] font-semibold text-[#334155] line-clamp-1">
                    {t.subject || t.department}
                  </p>
                  <p className="text-[10px] text-[#94A3B8] mt-0.5">
                    {t.category === 'staff' ? 'ฝ่ายสนับสนุนการศึกษา' : 'ผู้ปฏิบัติหน้าที่การสอน'}
                  </p>
                </div>
              </div>
            ))}
        </div>

      </div>

      {/* Bottom Quick Navigation Cards */}
      <div className="mt-12 pt-8 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          onClick={() => navigateTo('/pages/history')}
          className="p-5 rounded-2xl bg-white hover:bg-emerald-50/50 border border-[#E2E8F0] hover:border-emerald-300 text-left transition shadow-xs group cursor-pointer flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Compass className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="font-bold text-sm text-[#0F172A] group-hover:text-emerald-700 transition">
                ประวัติความเป็นมาและวิสัยทัศน์
              </p>
              <p className="text-xs text-[#64748B]">
                จุดเริ่มต้น พันธกิจ และทิศทางสถานศึกษา
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-[#94A3B8] group-hover:text-emerald-600 group-hover:translate-x-0.5 transition" />
        </button>

        <button
          onClick={() => navigateTo('/pages/basic-info')}
          className="p-5 rounded-2xl bg-white hover:bg-emerald-50/50 border border-[#E2E8F0] hover:border-emerald-300 text-left transition shadow-xs group cursor-pointer flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="font-bold text-sm text-[#0F172A] group-hover:text-emerald-700 transition">
                ข้อมูลพื้นฐานโรงเรียน
              </p>
              <p className="text-xs text-[#64748B]">
                ตราสัญลักษณ์ สีประจำโรงเรียน และคำขวัญ
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-[#94A3B8] group-hover:text-emerald-600 group-hover:translate-x-0.5 transition" />
        </button>
      </div>

    </div>
  );
}
