import React from 'react';
import { Save } from 'lucide-react';

export default function CustomizerTab({
  homepageConfig,
  setHomepageConfigState,
  siteSettings,
  savingHomepage,
  handleSaveHomepageConfig,
}) {
  return (
          <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs max-w-3xl w-full">
            <h3 className="text-sm font-bold text-neutral-900 mb-1">ปรับแต่งหน้าแรกเว็บไซต์</h3>
            <p className="text-xs text-neutral-500 mb-5 sm:mb-6">แก้ไขหัวข้อหลัก ข้อความแนะนำ ปุ่มทางลัด และเลือกเปิด/ปิดแต่ละส่วนของหน้าแรก</p>

            {homepageConfig ? (
              <form onSubmit={handleSaveHomepageConfig} className="space-y-4 sm:space-y-5 text-xs">
                {/* Hero Settings */}
                <div className="p-3.5 sm:p-4 rounded-xl bg-neutral-50 border border-neutral-200/80 space-y-3">
                  <h4 className="font-bold text-neutral-800 text-xs">ส่วนแบนเนอร์หลักด้านบน</h4>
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
                      className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-xs focus:border-emerald-500 outline-none"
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
                      className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-xs focus:border-emerald-500 outline-none"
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
                      className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-xs focus:border-emerald-500 outline-none"
                    />
                  </div>

                  {/* Hero CTA Buttons */}
                  <div className="pt-2 border-t border-neutral-200/70 grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                        className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-xs focus:border-emerald-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-neutral-700 mb-1">ลิงก์ปุ่มหลัก (เช่น eservice, #docs-section, https://...)</label>
                      <input
                        type="text"
                        placeholder="eservice"
                        value={homepageConfig.hero?.primary_url || ''}
                        onChange={(e) =>
                          setHomepageConfigState({
                            ...homepageConfig,
                            hero: { ...homepageConfig.hero, primary_url: e.target.value }
                          })
                        }
                        className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-xs focus:border-emerald-500 outline-none"
                      />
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
                        className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-xs focus:border-emerald-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-neutral-700 mb-1">ลิงก์ปุ่มรอง (เช่น #news-section, news, https://...)</label>
                      <input
                        type="text"
                        placeholder="#news-section"
                        value={homepageConfig.hero?.secondary_url || ''}
                        onChange={(e) =>
                          setHomepageConfigState({
                            ...homepageConfig,
                            hero: { ...homepageConfig.hero, secondary_url: e.target.value }
                          })
                        }
                        className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-xs focus:border-emerald-500 outline-none"
                      />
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
                      <span className="text-neutral-700 font-medium">แสดงเอฟเฟกต์สูตรและไอคอนการเรียนรู้ในพื้นหลัง Hero</span>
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
                            <span className="text-[11px] font-semibold text-neutral-600">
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
                              className="text-[11px] text-emerald-700 hover:underline font-medium cursor-pointer"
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
                                    className="w-9 py-1.5 px-1 text-center rounded-lg border border-neutral-200 text-xs outline-none focus:border-emerald-500"
                                    placeholder="🏫"
                                    aria-label={`Emoji ป้าย ${idx + 1}`}
                                  />
                                  <input
                                    type="text"
                                    value={chip.label || ''}
                                    onChange={(e) => updateChip(idx, { label: e.target.value })}
                                    className="flex-1 min-w-0 py-1.5 px-2 rounded-lg border border-neutral-200 text-xs outline-none focus:border-emerald-500"
                                    placeholder={`ป้ายที่ ${idx + 1}`}
                                  />
                                  <select
                                    value={chip.color || 'emerald'}
                                    onChange={(e) => updateChip(idx, { color: e.target.value })}
                                    className="py-1.5 px-1.5 rounded-lg border border-neutral-200 text-[11px] bg-neutral-50 outline-none focus:border-emerald-500 cursor-pointer"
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
                <div className="p-3.5 sm:p-4 rounded-xl bg-neutral-50 border border-neutral-200/80 space-y-3">
                  <h4 className="font-bold text-neutral-800 text-xs">แถบประกาศด่วน</h4>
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
                      className="w-full py-2 px-3 bg-white rounded-xl border border-neutral-200 text-xs focus:border-emerald-500 outline-none"
                    />
                  </div>
                </div>

                {/* Section Visibility Toggles */}
                <div className="p-3.5 sm:p-4 rounded-xl bg-neutral-50 border border-neutral-200/80 space-y-2.5">
                  <h4 className="font-bold text-neutral-800 text-xs mb-2">เปิด/ปิด ส่วนประกอบหน้าแรก</h4>
                  {[
                    { key: 'show_ticker', label: 'แสดงแถบประกาศด่วน (Announcement Ticker)' },
                    { key: 'show_slider', label: 'แสดงแบนเนอร์สไลด์ภาพกิจกรรม (Hero Slider)' },
                    { key: 'show_eservices', label: 'แสดงระบบบริการออนไลน์ (E-Services Portal)' },
                    { key: 'show_recent_news', label: 'แสดงข่าวสารและกิจกรรมล่าสุด (Recent News)' },
                    { key: 'show_documents', label: 'แสดงโซนเอกสารและประกาศ / คำสั่งราชการ (Documents & Orders)', defaultTrue: true },
                    { key: 'show_pride', label: 'แสดงโซนผลงานและความภาคภูมิใจ (Pride & Awards)', defaultTrue: true },
                    { key: 'show_gallery', label: 'แสดงโซนภาพกิจกรรม (Activity Gallery)', defaultTrue: true },
                    { key: 'show_learning_areas', label: 'แสดงทางลัด 8 กลุ่มสาระการเรียนรู้ (Learning Areas)', defaultTrue: true },
                    { key: 'show_director', label: 'แสดงส่วนแนะนำผู้บริหารหน้าแรก (Director Showcase)', defaultTrue: true },
                    { key: 'show_campus_explorer', label: 'แสดงแผนที่สำรวจพื้นที่โรงเรียน (Campus Explorer)', defaultTrue: false },
                    { key: 'show_trending', label: 'แสดงข่าวยอดนิยม (Trending News)' }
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

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={savingHomepage}
                    className="w-full sm:w-auto px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    <span>{savingHomepage ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่าหน้าแรก'}</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="text-center py-10 text-xs text-neutral-400">กำลังโหลดการตั้งค่า...</div>
            )}
          </div>
  );
}
