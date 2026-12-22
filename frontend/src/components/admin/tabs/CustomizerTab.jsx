import React from 'react';
import { RotateCcw, Save } from 'lucide-react';

export default function CustomizerTab({
  homepageConfig,
  setHomepageConfigState,
  siteSettings,
  pages = [],
  savingHomepage,
  handleSaveHomepageConfig,
  isDirty = false,
  onReset,
}) {
  const quickLinkOptions = [
    { label: 'เลือกปลายทางด่วน...', value: '' },
    { label: 'บริการออนไลน์ (E-Service)', value: 'eservice' },
    { label: 'ข่าวสารและกิจกรรม', value: 'news' },
    { label: 'เลื่อนไปที่โซนข่าวสารหน้าแรก', value: '#news-section' },
    { label: 'เลื่อนไปที่โซนเอกสาร/ประกาศ', value: '#docs-section' },
    { label: 'หน้าติดต่อเรา', value: 'contact' },
    ...pages
      .filter((pg) => pg && pg.slug)
      .map((pg) => ({
        label: `หน้าเพจ: ${pg.title || pg.slug}`,
        value: `/pages/${pg.slug}`,
      })),
  ];

  return (
          <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs max-w-3xl w-full">
            <p className="text-sm text-neutral-500 mb-5">แก้ไขหัวข้อหลัก ข้อความแนะนำ ปุ่มทางลัด และเลือกเปิด/ปิดแต่ละส่วนของหน้าแรก</p>

            {homepageConfig ? (
              <form onSubmit={handleSaveHomepageConfig} className="space-y-4 sm:space-y-5 text-sm">
                {/* Hero Settings */}
                <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200/80 space-y-3.5">
                  <h4 className="font-bold text-neutral-900 text-sm">ส่วนแบนเนอร์หลักด้านบน</h4>
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">ข้อความป้ายสั้นๆ ด้านบนหัวข้อ</label>
                    <input
                      type="text"
                      value={homepageConfig.hero?.badge || ''}
                      onChange={(e) =>
                        setHomepageConfigState({
                          ...homepageConfig,
                          hero: { ...homepageConfig.hero, badge: e.target.value }
                        })
                      }
                      className="w-full py-2.5 px-3.5 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">หัวข้อหลัก</label>
                    <input
                      type="text"
                      value={homepageConfig.hero?.heading || ''}
                      onChange={(e) =>
                        setHomepageConfigState({
                          ...homepageConfig,
                          hero: { ...homepageConfig.hero, heading: e.target.value }
                        })
                      }
                      className="w-full py-2.5 px-3.5 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">คำขวัญ / คำบรรยายใต้หัวข้อ</label>
                    <textarea
                      rows="3"
                      value={homepageConfig.hero?.subheading || ''}
                      onChange={(e) =>
                        setHomepageConfigState({
                          ...homepageConfig,
                          hero: { ...homepageConfig.hero, subheading: e.target.value }
                        })
                      }
                      className="w-full py-2.5 px-3.5 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                    />
                  </div>

                  {/* Hero CTA Buttons */}
                  <div className="pt-3 border-t border-neutral-200/70 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block font-semibold text-neutral-700 mb-1">ข้อความปุ่มหลัก</label>
                      <input
                        type="text"
                        placeholder="เข้าสู่ระบบ E-Service"
                        value={homepageConfig.hero?.primary_cta || ''}
                        onChange={(e) =>
                          setHomepageConfigState({
                            ...homepageConfig,
                            hero: { ...homepageConfig.hero, primary_cta: e.target.value }
                          })
                        }
                        className="w-full py-2.5 px-3.5 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-neutral-700 mb-1">ลิงก์ปลายทางของปุ่มหลัก</label>
                      <div className="space-y-1.5">
                        <select
                          aria-label="เลือกปลายทางด่วนสำหรับปุ่มหลัก"
                          value={
                            quickLinkOptions.some((o) => o.value && o.value === homepageConfig.hero?.primary_url)
                              ? homepageConfig.hero?.primary_url
                              : ''
                          }
                          onChange={(e) => {
                            if (!e.target.value) return;
                            setHomepageConfigState({
                              ...homepageConfig,
                              hero: { ...homepageConfig.hero, primary_url: e.target.value }
                            });
                          }}
                          className="w-full py-2 px-3 bg-neutral-100 rounded-xl border border-neutral-200 text-xs text-neutral-700 focus:bg-white focus:border-emerald-500 outline-none cursor-pointer"
                        >
                          {quickLinkOptions.map((opt) => (
                            <option key={`p-${opt.value}`} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          placeholder="หรือวางลิงก์เอง เช่น https://..."
                          value={homepageConfig.hero?.primary_url || ''}
                          onChange={(e) =>
                            setHomepageConfigState({
                              ...homepageConfig,
                              hero: { ...homepageConfig.hero, primary_url: e.target.value }
                            })
                          }
                          className="w-full py-2.5 px-3.5 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-semibold text-neutral-700 mb-1">ข้อความปุ่มรอง</label>
                      <input
                        type="text"
                        placeholder="ข่าวและประกาศล่าสุด"
                        value={homepageConfig.hero?.secondary_cta || ''}
                        onChange={(e) =>
                          setHomepageConfigState({
                            ...homepageConfig,
                            hero: { ...homepageConfig.hero, secondary_cta: e.target.value }
                          })
                        }
                        className="w-full py-2.5 px-3.5 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-neutral-700 mb-1">ลิงก์ปลายทางของปุ่มรอง</label>
                      <div className="space-y-1.5">
                        <select
                          aria-label="เลือกปลายทางด่วนสำหรับปุ่มรอง"
                          value={
                            quickLinkOptions.some((o) => o.value && o.value === homepageConfig.hero?.secondary_url)
                              ? homepageConfig.hero?.secondary_url
                              : ''
                          }
                          onChange={(e) => {
                            if (!e.target.value) return;
                            setHomepageConfigState({
                              ...homepageConfig,
                              hero: { ...homepageConfig.hero, secondary_url: e.target.value }
                            });
                          }}
                          className="w-full py-2 px-3 bg-neutral-100 rounded-xl border border-neutral-200 text-xs text-neutral-700 focus:bg-white focus:border-emerald-500 outline-none cursor-pointer"
                        >
                          {quickLinkOptions.map((opt) => (
                            <option key={`s-${opt.value}`} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          placeholder="หรือวางลิงก์เอง เช่น https://..."
                          value={homepageConfig.hero?.secondary_url || ''}
                          onChange={(e) =>
                            setHomepageConfigState({
                              ...homepageConfig,
                              hero: { ...homepageConfig.hero, secondary_url: e.target.value }
                            })
                          }
                          className="w-full py-2.5 px-3.5 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Hero Education Effects & Floating Chips */}
                  <div className="pt-3 border-t border-neutral-200/70 space-y-2.5">
                    <label className="flex items-center gap-2.5 cursor-pointer py-0.5">
                      <input
                        type="checkbox"
                        checked={homepageConfig.hero?.show_edu_effects !== false}
                        onChange={(e) =>
                          setHomepageConfigState({
                            ...homepageConfig,
                            hero: { ...homepageConfig.hero, show_edu_effects: e.target.checked }
                          })
                        }
                        className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                      />
                      <span className="text-neutral-700 font-medium">แสดงลายพื้นหลังสูตรและไอคอนการเรียนรู้ในแบนเนอร์หลัก</span>
                    </label>
                    <label className="flex items-center gap-2.5 cursor-pointer py-0.5">
                      <input
                        type="checkbox"
                        checked={homepageConfig.hero?.show_chips !== false}
                        onChange={(e) =>
                          setHomepageConfigState({
                            ...homepageConfig,
                            hero: { ...homepageConfig.hero, show_chips: e.target.checked }
                          })
                        }
                        className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                      />
                      <span className="text-neutral-700 font-medium">แสดงป้ายข้อความลอยรอบภาพด้านบน</span>
                    </label>

                    {homepageConfig.hero?.show_chips !== false && (() => {
                      const defaultChips = [
                        { emoji: '🏫', label: siteSettings?.school_short_name || 'สถานศึกษาคุณภาพ', color: 'emerald' },
                        { emoji: '📚', label: 'Active Learning', color: 'amber' },
                        { emoji: '🔬', label: 'STEM & นวัตกรรม', color: 'violet' },
                        { emoji: '💻', label: 'ห้องเรียนดิจิทัล', color: 'rose' },
                        { emoji: '🎓', label: 'ทักษะศตวรรษที่ 21', color: 'emerald' },
                        { emoji: '🌿', label: siteSettings?.school_campus_label || 'พื้นที่แห่งการเรียนรู้', color: 'sky' },
                      ];
                      const currentChips = Array.isArray(homepageConfig.hero?.chips) && homepageConfig.hero.chips.length > 0
                        ? homepageConfig.hero.chips
                        : defaultChips;
                      const updateChip = (idx, patch) => {
                        const next = Array.from({ length: 6 }, (_, i) => ({
                          ...(currentChips[i] || defaultChips[i]),
                        }));
                        next[idx] = { ...next[idx], ...patch };
                        setHomepageConfigState({
                          ...homepageConfig,
                          hero: { ...homepageConfig.hero, chips: next }
                        });
                      };
                      return (
                        <div className="pt-2 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-neutral-600">
                              ปรับแต่งป้ายลอย (สูงสุด 6 ป้าย — 3 ซ้าย / 3 ขวา)
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setHomepageConfigState({
                                  ...homepageConfig,
                                  hero: { ...homepageConfig.hero, chips: [] }
                                })
                              }
                              className="text-xs text-emerald-700 hover:underline font-medium cursor-pointer"
                            >
                              รีเซ็ตค่าเริ่มต้น
                            </button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {Array.from({ length: 6 }, (_, idx) => {
                              const chip = currentChips[idx] || defaultChips[idx];
                              return (
                                <div key={idx} className="flex items-center gap-1.5 bg-white p-1.5 rounded-xl border border-neutral-200">
                                  <input
                                    type="text"
                                    value={chip.emoji || ''}
                                    onChange={(e) => updateChip(idx, { emoji: e.target.value })}
                                    className="w-10 py-1.5 px-1 text-center rounded-lg border border-neutral-200 text-sm outline-none focus:border-emerald-500"
                                    placeholder="🏫"
                                    aria-label={`ไอคอนป้าย ${idx + 1}`}
                                  />
                                  <input
                                    type="text"
                                    value={chip.label || ''}
                                    onChange={(e) => updateChip(idx, { label: e.target.value })}
                                    className="flex-1 min-w-0 py-1.5 px-2.5 rounded-lg border border-neutral-200 text-sm outline-none focus:border-emerald-500"
                                    placeholder={`ป้ายที่ ${idx + 1}`}
                                  />
                                  <select
                                    value={chip.color || 'emerald'}
                                    onChange={(e) => updateChip(idx, { color: e.target.value })}
                                    className="py-1.5 px-2 rounded-lg border border-neutral-200 text-xs bg-neutral-50 outline-none focus:border-emerald-500 cursor-pointer"
                                    aria-label={`สีป้าย ${idx + 1}`}
                                  >
                                    <option value="emerald">เขียว</option>
                                    <option value="amber">ส้ม</option>
                                    <option value="violet">ม่วง</option>
                                    <option value="rose">ชมพู</option>
                                    <option value="sky">ฟ้า</option>
                                  </select>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* Announcement Ticker */}
                <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200/80 space-y-3">
                  <h4 className="font-bold text-neutral-900 text-sm">แถบประกาศด่วน</h4>
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">ข้อความประกาศวิ่ง</label>
                    <input
                      type="text"
                      value={homepageConfig.announcement || ''}
                      onChange={(e) =>
                        setHomepageConfigState({
                          ...homepageConfig,
                          announcement: e.target.value
                        })
                      }
                      className="w-full py-2.5 px-3.5 bg-white rounded-xl border border-neutral-200 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                    />
                  </div>
                </div>

                {/* Section Visibility Toggles */}
                <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200/80 space-y-2.5">
                  <h4 className="font-bold text-neutral-900 text-sm mb-2">เปิด/ปิด ส่วนประกอบหน้าแรก</h4>
                  {[
                    { key: 'show_ticker', label: 'แสดงแถบประกาศด่วน' },
                    { key: 'show_slider', label: 'แสดงแบนเนอร์สไลด์ภาพกิจกรรม' },
                    { key: 'show_eservices', label: 'แสดงระบบบริการออนไลน์' },
                    { key: 'show_recent_news', label: 'แสดงข่าวสารและกิจกรรมล่าสุด' },
                    { key: 'show_documents', label: 'แสดงโซนเอกสารและประกาศ / คำสั่งราชการ', defaultTrue: true },
                    { key: 'show_pride', label: 'แสดงโซนผลงานและความภาคภูมิใจ', defaultTrue: true },
                    { key: 'show_gallery', label: 'แสดงโซนภาพกิจกรรม', defaultTrue: true },
                    { key: 'show_learning_areas', label: 'แสดงทางลัด 8 กลุ่มสาระการเรียนรู้', defaultTrue: true },
                    { key: 'show_director', label: 'แสดงส่วนแนะนำผู้บริหารหน้าแรก', defaultTrue: true },
                    { key: 'show_campus_explorer', label: 'แสดงแผนที่สำรวจพื้นที่โรงเรียน', defaultTrue: false },
                    { key: 'show_trending', label: 'แสดงข่าวยอดนิยม' }
                  ].map((item) => (
                    <label key={item.key} className="flex items-center gap-2.5 cursor-pointer py-0.5">
                      <input
                        type="checkbox"
                        checked={item.defaultTrue ? homepageConfig[item.key] !== false : !!homepageConfig[item.key]}
                        onChange={(e) =>
                          setHomepageConfigState({
                            ...homepageConfig,
                            [item.key]: e.target.checked
                          })
                        }
                        className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                      />
                      <span className="text-neutral-700 font-medium">{item.label}</span>
                    </label>
                  ))}
                </div>

                <div
                  className={`sticky bottom-3 z-20 -mx-1 px-3.5 py-3 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-all ${
                    isDirty
                      ? 'bg-amber-50/95 backdrop-blur-sm border-amber-300 shadow-lg'
                      : 'bg-white/95 backdrop-blur-sm border-neutral-200/80 shadow-xs'
                  }`}
                >
                  <span className={`text-xs sm:text-sm font-medium ${isDirty ? 'text-amber-900' : 'text-neutral-500'}`}>
                    {isDirty ? 'มีการเปลี่ยนแปลงที่ยังไม่บันทึก' : 'ข้อมูลหน้าแรกเป็นปัจจุบันแล้ว'}
                  </span>
                  <div className="flex items-center gap-2 justify-end">
                    {isDirty && onReset && (
                      <button
                        type="button"
                        onClick={onReset}
                        disabled={savingHomepage}
                        className="px-3.5 py-2 bg-white hover:bg-neutral-100 text-neutral-700 border border-neutral-300 rounded-xl text-sm font-medium flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>ยกเลิก</span>
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={savingHomepage}
                      className="flex-1 sm:flex-none px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition shadow-sm cursor-pointer disabled:opacity-50"
                    >
                      <Save className="w-4 h-4" />
                      <span>{savingHomepage ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่าหน้าแรก'}</span>
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              <div className="text-center py-10 text-sm text-neutral-400">กำลังโหลดการตั้งค่า...</div>
            )}
          </div>
  );
}
