import React from 'react';
import { 
  Building2, 
  Compass, 
  Calendar, 
  MapPin, 
  Award, 
  CheckCircle2, 
  ChevronRight, 
  Sparkles, 
  Users 
} from 'lucide-react';

export default function SchoolHistoryBlock({
  title = 'ประวัติความเป็นมาและวิสัยทัศน์',
  subtitle = 'รากฐานการศึกษา ภารกิจ อัตลักษณ์ และทิศทางการพัฒนาโรงเรียนโพนงามพิทยานุกูล',
  badge = 'ข้อมูลสถานศึกษา • โรงเรียนโพนงามพิทยานุกูล',
}) {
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
      <div className="text-center max-w-3xl mx-auto mb-10">
        <span className="inline-block px-3.5 py-1 rounded-full text-xs font-bold bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0] uppercase tracking-wider mb-2.5 shadow-2xs">
          {badge}
        </span>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold site-emerald tracking-tight">
          {title}
        </h1>
        <p className="text-xs sm:text-sm text-[#64748B] mt-2.5 font-medium max-w-xl mx-auto">
          {subtitle}
        </p>

        {/* Sub Navigation Bar to related school info */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 mt-6">
          <span className="px-4 py-1.5 rounded-full text-xs font-bold bg-[#059669] text-white shadow-xs flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-white" />
            <span>ประวัติ & วิสัยทัศน์</span>
          </span>
          <button
            onClick={() => navigateTo('/pages/basic-info')}
            className="px-4 py-1.5 rounded-full text-xs font-bold bg-white hover:bg-[#ECFDF5] text-[#0F172A] hover:text-[#059669] border border-[#E2E8F0] hover:border-[#10B981] transition shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#059669]" />
            <span>ข้อมูลพื้นฐานโรงเรียน (ตรา/คำขวัญ)</span>
          </button>
          <button
            onClick={() => navigateTo('/pages/personnel')}
            className="px-4 py-1.5 rounded-full text-xs font-bold bg-white hover:bg-[#ECFDF5] text-[#0F172A] hover:text-[#059669] border border-[#E2E8F0] hover:border-[#10B981] transition shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 text-[#059669]" />
            <span>โครงสร้างและบุคลากร</span>
          </button>
        </div>
      </div>

      {/* Main Content Grid: 2 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        
        {/* 1. History Section */}
        <div className="akat-card p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-[#E2E8F0]">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Building2 className="w-5 h-5 text-[#059669]" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#0F172A]">
                ประวัติการก่อตั้งสถานศึกษา
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                จุดเริ่มต้นและวิวัฒนาการของโรงเรียนโพนงามพิทยานุกูล
              </p>
            </div>
          </div>

          <div className="space-y-4 text-sm text-[#334155] leading-relaxed">
            <p>
              โรงเรียนโพนงามพิทยานุกูล อำเภอโกสุมพิสัย จังหวัดมหาสารคาม สังกัดสำนักงานเขตพื้นที่การศึกษามัธยมศึกษาจังหวัดมหาสารคาม (สพม.มหาสารคาม) เดิมมีฐานะเป็น <strong className="text-[#0F172A]">"สาขาโรงเรียนโกสุมวิทยาสรรค์"</strong>
            </p>
            <p>
              ก่อตั้งขึ้นเมื่อปี <strong className="text-[#0F172A]">พ.ศ. 2534</strong> โดย <strong className="text-[#0F172A]">นายณรงค์ จันทชุม</strong> ผู้อำนวยการโรงเรียนโกสุมวิทยาสรรค์ในขณะนั้น ได้ร่วมกับผู้นำชุมชน นำโดย <strong className="text-[#0F172A]">นายวินัย สมศรีลัย</strong> กำนันตำบลโพนงาม พร้อมด้วยผู้ใหญ่บ้านทุกหมู่บ้าน มีมติเห็นชอบร่วมกันในการใช้พื้นที่ดินสาธารณประโยชน์ <strong className="text-[#059669]">"โคกหนองเรือ"</strong> เนื้อที่ 32 ไร่ 3 งาน 72 ตารางวา เป็นสถานที่ตั้งโรงเรียนสาขา
            </p>
            <p>
              ต่อมาได้รับอนุมัติจากกรมสามัญศึกษาให้ยกฐานะเป็นโรงเรียนเอกเทศอย่างเป็นทางการ เมื่อวันที่ <strong className="text-[#0F172A]">3 กุมภาพันธ์ พ.ศ. 2538</strong> (คำสั่งกรมสามัญศึกษาที่ 391/2538) และใช้ชื่อว่า <strong className="text-[#065F46]">"โรงเรียนโพนงามพิทยานุกูล"</strong> โดยมีอักษรย่อว่า <strong className="text-[#059669]">"พ.พ.ก."</strong>
            </p>
          </div>

          {/* Founding Timeline Highlights */}
          <div className="pt-2 border-t border-[#F1F5F9] space-y-3">
            <h3 className="text-xs font-bold text-[#64748B] uppercase tracking-wider">
              หมุดหมายสำคัญ (Milestones)
            </h3>
            <div className="space-y-2.5">
              <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold text-xs shrink-0 mt-0.5">
                  2534
                </span>
                <div className="text-xs text-[#334155]">
                  <strong className="text-[#0F172A] block font-semibold">จัดตั้งสาขาโรงเรียนโกสุมวิทยาสรรค์</strong>
                  <span>ริเริ่มโดยผู้นำชุมชนกำนันตำบลโพนงามและผู้ใหญ่บ้าน ใช้พื้นที่โคกหนองเรือ 32 ไร่ 3 งาน 72 ตร.ว.</span>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-emerald-50/60 border border-emerald-200/70">
                <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white font-bold text-xs shrink-0 mt-0.5">
                  2538
                </span>
                <div className="text-xs text-[#334155]">
                  <strong className="text-[#065F46] block font-semibold">ยกฐานะเป็นโรงเรียนเอกเทศ (3 ก.พ. 2538)</strong>
                  <span>คำสั่งกรมสามัญศึกษาที่ 391/2538 นามโรงเรียนโพนงามพิทยานุกูล อักษรย่อ พ.พ.ก.</span>
                </div>
              </div>
            </div>
          </div>

          {/* Summary Badges */}
          <div className="pt-2 flex flex-wrap gap-2 text-xs">
            <span className="px-3 py-1.5 bg-[#F1F5F9] rounded-xl font-semibold text-slate-700 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-600" />
              <span>ที่ดินโคกหนองเรือ 32 ไร่</span>
            </span>
            <span className="px-3 py-1.5 bg-[#F1F5F9] rounded-xl font-semibold text-slate-700 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-emerald-600" />
              <span>ยกฐานะ 3 ก.พ. 2538</span>
            </span>
            <span className="px-3 py-1.5 bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0] rounded-xl font-bold flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-emerald-600" />
              <span>อักษรย่อ: พ.พ.ก.</span>
            </span>
          </div>
        </div>

        {/* 2. Vision, Mission & Motto Section */}
        <div className="akat-card p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-[#E2E8F0]">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5 text-[#059669]" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#0F172A]">
                วิสัยทัศน์ พันธกิจ และคำขวัญ
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                ทิศทาง กลยุทธ์ และเป้าหมายการพัฒนาคุณภาพการศึกษา
              </p>
            </div>
          </div>

          {/* Vision Box */}
          <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50 via-teal-50/50 to-white border border-[#D1FAE5] space-y-2">
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800">
              วิสัยทัศน์ (Vision)
            </span>
            <h3 className="text-lg font-bold text-[#065F46] leading-snug">
              “เป็นองค์กรคุณภาพ สืบสานศาสตร์พระราชา จัดการศึกษาสู่ความเป็นเลิศ”
            </h3>
            <p className="text-xs text-[#047857] leading-relaxed">
              มุ่งเน้นการพัฒนาผู้เรียนให้มีสมรรถนะตามมาตรฐานสากล มีทักษะในศตวรรษที่ 21 ควบคู่คุณธรรมจริยธรรม และน้อมนำหลักปรัชญาของเศรษฐกิจพอเพียงมาปรับใช้
            </p>
          </div>

          {/* Mission Box */}
          <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] space-y-3">
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700">
              พันธกิจหลัก (Mission)
            </span>
            <ul className="space-y-2 text-xs text-[#334155]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                <span>จัดการศึกษาเพื่อพัฒนาผู้เรียนให้มีคุณภาพตามมาตรฐานการศึกษาขั้นพื้นฐานและทักษะแห่งอนาคต</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                <span>น้อมนำศาสตร์พระราชาและหลักปรัชญาของเศรษฐกิจพอเพียงมาบูรณาการในการจัดการเรียนรู้</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                <span>ส่งเสริมคุณธรรม จริยธรรม ธรรมาภิบาล และการป้องกันการทุจริตในสถานศึกษา</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                <span>พัฒนาระบบการบริหารจัดการด้วยนวัตกรรม PPK SMART Model และเทคโนโลยีดิจิทัล</span>
              </li>
            </ul>
          </div>

          {/* Motto Box */}
          <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] space-y-1.5">
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200/60">
              คำขวัญโรงเรียน (Motto)
            </span>
            <h3 className="text-base font-bold text-[#0F172A] leading-snug">
              “ส่องความรู้คู่คุณธรรมนำชุมชน พัฒนาคนให้รู้คิดจิตสร้างสรรค์”
            </h3>
          </div>

          {/* Pali Motto Box */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] block">
              พุทธศาสนสุภาษิต / ปรัชญาโรงเรียน
            </span>
            <p className="text-sm font-bold text-emerald-800">
              “ปญฺญา นรานํ รตนํ”
            </p>
            <p className="text-xs text-[#64748B]">
              (ปัญญา คือ ดวงประทีปแก้วของนรชน)
            </p>
          </div>

          {/* Management Model */}
          <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200 text-xs text-[#334155] flex items-center justify-between">
            <div>
              <strong className="block text-[#065F46] font-bold">รูปแบบการบริหารจัดการสถานศึกษา</strong>
              <span>PPK SMART Model (4 ด้าน 12 ตัวชี้วัด)</span>
            </div>
            <span className="px-2.5 py-1 rounded-md bg-[#059669] text-white font-bold text-[10px] shadow-2xs">
              SMART
            </span>
          </div>

        </div>

      </div>

      {/* Bottom Quick Navigation Cards */}
      <div className="mt-12 pt-8 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                ตราสัญลักษณ์ สีประจำโรงเรียน และข้อมูลทั่วไป
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-[#94A3B8] group-hover:text-emerald-600 group-hover:translate-x-0.5 transition" />
        </button>

        <button
          onClick={() => navigateTo('/pages/personnel')}
          className="p-5 rounded-2xl bg-white hover:bg-emerald-50/50 border border-[#E2E8F0] hover:border-emerald-300 text-left transition shadow-xs group cursor-pointer flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Users className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="font-bold text-sm text-[#0F172A] group-hover:text-emerald-700 transition">
                โครงสร้างและทำเนียบบุคลากร
              </p>
              <p className="text-xs text-[#64748B]">
                ผู้บริหาร 4 กลุ่มงาน และคณะครูอาจารย์
              </p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-[#94A3B8] group-hover:text-emerald-600 group-hover:translate-x-0.5 transition" />
        </button>
      </div>

    </div>
  );
}
