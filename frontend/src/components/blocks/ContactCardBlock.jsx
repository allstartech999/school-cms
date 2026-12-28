import React, { useState } from 'react';
import { MapPin, Phone, Mail, Clock, ExternalLink, Map, Pencil, Trash2, Check, X } from 'lucide-react';
import InlineText from '../admin/inline/InlineText';

function sanitizeEmbedUrl(raw = '') {
  const trimmed = String(raw).trim();
  if (!trimmed) return '';
  // Allow extracting src if user pasted a full <iframe> snippet
  const srcMatch = trimmed.match(/src=["']([^"']+)["']/i);
  const url = srcMatch ? srcMatch[1] : trimmed;
  return /^https:\/\//i.test(url) ? url : '';
}

function buildMapsEmbedFromQuery(query = '') {
  const q = String(query).trim();
  if (!q) return '';
  return `https://maps.google.com/maps?q=${encodeURIComponent(q)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
}

export default function ContactCardBlock({
  title = 'ติดต่อโรงเรียน',
  subtitle = '',
  address = '',
  phone = '',
  email = '',
  officeHours = '',
  mapEmbedUrl = '',
  externalMapUrl = '',
  siteSettings,
  editable = false,
  onPatchProps,
}) {
  const [editingMap, setEditingMap] = useState(false);
  const [draftEmbed, setDraftEmbed] = useState('');
  const [draftExternal, setDraftExternal] = useState('');

  const displayAddress = address || siteSettings?.school_address || '';
  const displayPhone = phone || siteSettings?.school_phone || '';
  const displayEmail = email || siteSettings?.school_email || '';
  const defaultMapQuery = (siteSettings?.school_map_query || displayAddress || '').trim();
  const safeEmbed = sanitizeEmbedUrl(mapEmbedUrl);
  const safeExternal = /^https?:\/\//i.test(String(externalMapUrl).trim())
    ? String(externalMapUrl).trim()
    : '';
  const showMapColumn = Boolean(safeEmbed || editable);

  const openMapEditor = (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    setDraftEmbed(mapEmbedUrl || '');
    setDraftExternal(externalMapUrl || '');
    setEditingMap(true);
  };

  const handleSaveMap = (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    const rawEmbed = draftEmbed.trim();
    const nextEmbed = rawEmbed
      ? sanitizeEmbedUrl(rawEmbed) || buildMapsEmbedFromQuery(rawEmbed)
      : '';
    onPatchProps?.({
      mapEmbedUrl: nextEmbed,
      externalMapUrl: draftExternal.trim(),
    });
    setEditingMap(false);
  };

  const handleUseSchoolLocation = (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    if (!defaultMapQuery) return;
    const embedUrl = buildMapsEmbedFromQuery(defaultMapQuery);
    const navUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(defaultMapQuery)}`;
    setDraftEmbed(embedUrl);
    if (!draftExternal.trim()) setDraftExternal(navUrl);
    onPatchProps?.({
      mapEmbedUrl: embedUrl,
      ...(externalMapUrl ? {} : { externalMapUrl: navUrl }),
    });
    setEditingMap(false);
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {(title || subtitle || editable) && (
        <div className="mb-6">
          {(title || editable) && (
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
              <span className="w-2 h-7 bg-emerald-600 rounded-full inline-block shrink-0" />
              <InlineText
                editable={editable}
                value={title}
                onChange={(val) => onPatchProps?.({ title: val })}
                placeholder="ติดต่อโรงเรียน"
              />
            </h2>
          )}
          {(subtitle || editable) && (
            <p className="mt-2 text-sm sm:text-base text-slate-600">
              <InlineText
                editable={editable}
                value={subtitle}
                onChange={(val) => onPatchProps?.({ subtitle: val })}
                placeholder="คำอธิบายสั้นๆ (ไม่บังคับ)"
              />
            </p>
          )}
        </div>
      )}

      <div className={`grid grid-cols-1 ${showMapColumn ? 'lg:grid-cols-12' : ''} gap-6`}>
        <div
          className={`${
            showMapColumn ? 'lg:col-span-5' : ''
          } bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 space-y-5`}
        >
          {(displayAddress || editable) && (
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                  ที่อยู่
                </div>
                <div className="text-sm text-slate-800 leading-relaxed whitespace-pre-line mt-0.5">
                  <InlineText
                    editable={editable}
                    value={address || displayAddress}
                    onChange={(val) => onPatchProps?.({ address: val })}
                    placeholder="กรอกที่อยู่โรงเรียน..."
                    multiline={true}
                    className="block"
                  />
                </div>
              </div>
            </div>
          )}

          {(displayPhone || editable) && (
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                  โทรศัพท์
                </div>
                {editable ? (
                  <InlineText
                    editable={true}
                    value={phone || displayPhone}
                    onChange={(val) => onPatchProps?.({ phone: val })}
                    placeholder="เช่น 02-123-4567"
                    className="text-sm font-semibold text-slate-800 mt-0.5 inline-block"
                  />
                ) : (
                  <a
                    href={`tel:${displayPhone.replace(/[^\d+]/g, '')}`}
                    className="text-sm font-semibold text-slate-800 hover:text-emerald-700 mt-0.5 inline-block"
                  >
                    {displayPhone}
                  </a>
                )}
              </div>
            </div>
          )}

          {(displayEmail || editable) && (
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                  อีเมล
                </div>
                {editable ? (
                  <InlineText
                    editable={true}
                    value={email || displayEmail}
                    onChange={(val) => onPatchProps?.({ email: val })}
                    placeholder="info@school.ac.th"
                    className="text-sm font-semibold text-slate-800 mt-0.5 inline-block break-all"
                  />
                ) : (
                  <a
                    href={`mailto:${displayEmail}`}
                    className="text-sm font-semibold text-slate-800 hover:text-emerald-700 mt-0.5 inline-block break-all"
                  >
                    {displayEmail}
                  </a>
                )}
              </div>
            </div>
          )}

          {(officeHours || editable) && (
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                  เวลาทำการ
                </div>
                <div className="text-sm text-slate-800 mt-0.5 whitespace-pre-line">
                  <InlineText
                    editable={editable}
                    value={officeHours}
                    onChange={(val) => onPatchProps?.({ officeHours: val })}
                    placeholder="เช่น จันทร์–ศุกร์ 08:30–16:30 น."
                    multiline={true}
                    className="block"
                  />
                </div>
              </div>
            </div>
          )}

          {(safeExternal || editable) && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {safeExternal ? (
                <a
                  href={safeExternal}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={editable ? openMapEditor : undefined}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-2xs"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>เปิดนำทางด้วย Google Maps</span>
                </a>
              ) : (
                editable && (
                  <button
                    type="button"
                    onClick={openMapEditor}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-dashed border-emerald-400 bg-emerald-50/50 hover:bg-emerald-50 text-emerald-700 text-xs font-semibold transition cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>เพิ่มลิงก์นำทาง Google Maps</span>
                  </button>
                )
              )}
            </div>
          )}
        </div>

        {showMapColumn && (
          <div className="lg:col-span-7 relative bg-slate-100 rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden min-h-[300px] flex flex-col">
            {editable && editingMap ? (
              <div
                onClick={(e) => e.stopPropagation()}
                className="flex-1 flex flex-col justify-center gap-3.5 p-6 bg-white"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                    <Map className="w-4 h-4 text-emerald-600" />
                    <span>ตั้งค่าตำแหน่ง / แผนที่ Google Maps</span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingMap(false);
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                    title="ปิด"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    ชื่อสถานที่ / พิกัด / ลิงก์ฝัง Google Maps (หรือโค้ด &lt;iframe&gt;)
                  </label>
                  <input
                    type="text"
                    value={draftEmbed}
                    onChange={(e) => setDraftEmbed(e.target.value)}
                    placeholder="เช่น โรงเรียนตัวอย่าง หรือ 13.7563,100.5018 หรือ https://www.google.com/maps/embed?..."
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    ลิงก์ปุ่มเปิดนำทาง Google Maps (ไม่บังคับ)
                  </label>
                  <input
                    type="text"
                    value={draftExternal}
                    onChange={(e) => setDraftExternal(e.target.value)}
                    placeholder="https://maps.google.com/..."
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none font-mono"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleSaveMap}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>ใช้แผนที่นี้</span>
                  </button>
                  {defaultMapQuery && (
                    <button
                      type="button"
                      onClick={handleUseSchoolLocation}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium transition cursor-pointer"
                    >
                      <MapPin className="w-4 h-4" />
                      <span>ดึงพิกัดจากข้อมูลโรงเรียน</span>
                    </button>
                  )}
                  {safeEmbed && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPatchProps?.({ mapEmbedUrl: '' });
                        setDraftEmbed('');
                        setEditingMap(false);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-red-600 hover:bg-red-50 text-sm font-medium transition cursor-pointer ml-auto"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>ซ่อนแผนที่</span>
                    </button>
                  )}
                </div>
              </div>
            ) : safeEmbed ? (
              <>
                <iframe
                  src={safeEmbed}
                  title={title || 'Google Maps'}
                  className={`w-full h-full min-h-[300px] border-0 ${editable ? 'pointer-events-none' : ''}`}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
                {editable && (
                  <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={openMapEditor}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 hover:bg-emerald-50 text-slate-800 hover:text-emerald-700 border border-slate-200 shadow-sm text-xs font-semibold transition cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>แก้ไขแผนที่ / ลิงก์</span>
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div
                onClick={openMapEditor}
                className="flex-1 min-h-[300px] flex flex-col items-center justify-center gap-3 p-6 text-center bg-slate-50 border-2 border-dashed border-slate-300 rounded-3xl cursor-pointer hover:border-emerald-400 hover:bg-emerald-50/30 transition"
              >
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Map className="w-6 h-6" />
                </div>
                <div className="space-y-1 max-w-sm">
                  <p className="text-sm font-semibold text-slate-800">
                    ยังไม่ได้กำหนดแผนที่ Google Maps
                  </p>
                  <p className="text-xs text-slate-500">
                    คลิกเพื่อใส่ชื่อสถานที่ พิกัด ลิงก์ฝัง หรือโค้ด &lt;iframe&gt; จาก Google Maps
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={openMapEditor}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer shadow-2xs"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>ตั้งค่าแผนที่ Google Maps</span>
                  </button>
                  {defaultMapQuery && (
                    <button
                      type="button"
                      onClick={handleUseSchoolLocation}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold transition cursor-pointer"
                    >
                      <span>ดึงพิกัดจากข้อมูลโรงเรียน</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
