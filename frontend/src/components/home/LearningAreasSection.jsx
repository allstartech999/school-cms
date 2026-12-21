import {
  BookOpen,
  Calculator,
  Atom,
  Globe2,
  HeartPulse,
  Palette,
  Briefcase,
  Languages,
  GraduationCap,
} from 'lucide-react';

const LEARNING_AREAS = [
  { name: 'ภาษาไทย', desc: 'ทักษะการสื่อสารและวรรณคดี', icon: BookOpen, color: 'bg-rose-50 text-rose-700 border-rose-200 hover:border-rose-400' },
  { name: 'คณิตศาสตร์', desc: 'การคิดวิเคราะห์และตรรกะ', icon: Calculator, color: 'bg-sky-50 text-sky-700 border-sky-200 hover:border-sky-400' },
  { name: 'วิทยาศาสตร์และเทคโนโลยี', desc: 'การทดลอง นวัตกรรม & AI', icon: Atom, color: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:border-emerald-400' },
  { name: 'สังคมศึกษา ศาสนา และวัฒนธรรม', desc: 'พลเมืองดีและประวัติศาสตร์', icon: Globe2, color: 'bg-amber-50 text-amber-700 border-amber-200 hover:border-amber-400' },
  { name: 'สุขศึกษาและพลศึกษา', desc: 'สุขภาพกายใจและกีฬา', icon: HeartPulse, color: 'bg-teal-50 text-teal-700 border-teal-200 hover:border-teal-400' },
  { name: 'ศิลปะ', desc: 'ทัศนศิลป์ ดนตรี และนาฏศิลป์', icon: Palette, color: 'bg-purple-50 text-purple-700 border-purple-200 hover:border-purple-400' },
  { name: 'การงานอาชีพ', desc: 'ทักษะชีวิตและอาชีพสู่อนาคต', icon: Briefcase, color: 'bg-orange-50 text-orange-700 border-orange-200 hover:border-orange-400' },
  { name: 'ภาษาต่างประเทศ', desc: 'การสื่อสารระดับสากล', icon: Languages, color: 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:border-indigo-400' },
];

export default function LearningAreasSection({ onNavigate }) {
  return (
    <section className="py-16 bg-gradient-to-br from-emerald-50/60 via-white to-sky-50/60 border-t border-slate-200/70">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="inline-flex items-center gap-1.5 text-[#059669] text-xs font-bold uppercase tracking-wider bg-emerald-50 border border-emerald-200 px-3.5 py-1 rounded-full">
            <GraduationCap className="w-3.5 h-3.5" />
            <span>8 Learning Areas</span>
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0F172A] mt-2">
            กลุ่มสาระการเรียนรู้
          </h2>
          <p className="text-xs sm:text-sm text-[#64748B] mt-1">
            คลิกเพื่อเข้าชมโครงสร้างบุคลากรและครูผู้สอนประจำกลุ่มสาระทั้ง 8 กลุ่ม
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {LEARNING_AREAS.map((area) => {
            const Icon = area.icon;
            return (
              <button
                key={area.name}
                type="button"
                onClick={() => onNavigate('about')}
                className={`p-5 rounded-2xl border transition text-left bg-white hover:-translate-y-1 hover:shadow-md cursor-pointer group ${area.color}`}
              >
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-3 bg-white shadow-xs border border-current/15`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug group-hover:text-emerald-700 transition">
                  {area.name}
                </h3>
                <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{area.desc}</p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
