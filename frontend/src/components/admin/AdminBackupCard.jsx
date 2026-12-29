import React, { useRef, useState } from 'react';
import { Download, Upload, Database, Loader2, X, CheckCircle2, AlertTriangle } from 'lucide-react';
import { exportSchoolBackup, importSchoolBackup } from '../../api';
import { applySchoolTheme } from '../../utils/theme';
import { applySiteTemplate } from '../../utils/templates';

export default function AdminBackupCard({ token, showNotification, onBackupImported, confirm }) {
  const fileRef = useRef(null);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [mode, setMode] = useState('merge'); // merge | replace
  const [selectedFileName, setSelectedFileName] = useState('');
  const [parsedBundle, setParsedBundle] = useState(null);
  const [parseError, setParseError] = useState('');

  const handleExport = async () => {
    setExporting(true);
    try {
      const data = await exportSchoolBackup(token);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `school-cms-backup-${stamp}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showNotification?.('ดาวน์โหลดไฟล์สำรองข้อมูลเรียบร้อยแล้ว');
    } catch (err) {
      console.error('Export failed:', err);
      showNotification?.(err.message || 'ส่งออกไฟล์สำรองข้อมูลไม่สำเร็จ', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setParseError('');
    setParsedBundle(null);
    setSelectedFileName('');
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const obj = JSON.parse(String(reader.result || ''));
        if (!obj || obj.schema_version !== '1.0') {
          throw new Error('ไฟล์สำรองนี้ไม่รองรับหรือมาจากเวอร์ชันที่เก่าเกินไป');
        }
        setParsedBundle(obj);
        setSelectedFileName(file.name);
      } catch (err) {
        setParseError(err.message || 'ไม่สามารถอ่านไฟล์สำรองได้ กรุณาเลือกไฟล์ที่ดาวน์โหลดจากระบบนี้');
      }
    };
    reader.onerror = () => {
      setParseError('เกิดข้อผิดพลาดในการอ่านไฟล์');
    };
    reader.readAsText(file, 'utf-8');
  };

  const clearSelection = () => {
    setParsedBundle(null);
    setSelectedFileName('');
    setParseError('');
  };

  const handleImport = async () => {
    if (!parsedBundle) return;
    if (mode === 'replace') {
      const msg = 'การแทนที่ทั้งหมดจะลบข่าวสารและหน้าเพจเดิมทั้งหมดแล้วนำข้อมูลจากไฟล์สำรองมาแทนที่ (บัญชีผู้ใช้จะยังอยู่) ต้องการดำเนินการต่อหรือไม่?';
      const ok = confirm
        ? await confirm({
            title: 'ยืนยันการแทนที่ข้อมูลเดิมทั้งหมด',
            message: msg,
            confirmLabel: 'แทนที่ข้อมูลทั้งหมด',
            cancelLabel: 'ยกเลิก',
            tone: 'danger',
          })
        : window.confirm(msg);
      if (!ok) return;
    }

    setImporting(true);
    try {
      const res = await importSchoolBackup(parsedBundle, mode, token);
      const savedSettings = res?.settings;
      if (savedSettings) {
        applySiteTemplate(savedSettings.site_template || 'modern-glass');
        applySchoolTheme({
          preset: savedSettings.theme_preset || 'emerald',
          primaryColor: savedSettings.theme_primary_color || '#059669',
          secondaryColor: savedSettings.theme_secondary_color || '#0D9488',
        });
      }
      const c = res?.imported || {};
      showNotification?.(
        `นำเข้าสำเร็จ: การตั้งค่า ${c.settings || 0}, หมวดหมู่ ${c.categories || 0}, หน้าเพจ ${c.pages || 0}, ข่าว ${c.posts || 0}`
      );
      clearSelection();
      onBackupImported?.(savedSettings);
    } catch (err) {
      console.error('Import failed:', err);
      showNotification?.(err.message || 'นำเข้าข้อมูลสำรองไม่สำเร็จ', 'error');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs space-y-4 text-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
            <Database className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-neutral-900">สำรองและนำเข้าข้อมูลโรงเรียน</h3>
            <p className="text-xs sm:text-sm text-neutral-500">
              ย้ายเครื่องหรือสำรองการตั้งค่า ธีมสี บุคลากร E-Service หน้าเพจ และข่าวสาร (ไม่รวมรหัสผ่านและรหัสเชื่อมต่อระบบ)
            </p>
          </div>
        </div>
      </div>

      {/* Export Button */}
      <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs sm:text-sm text-neutral-600">
          ส่งออกข้อมูลทั้งหมดเป็นไฟล์สำรองอย่างปลอดภัย
        </div>
        <button
          type="button"
          onClick={handleExport}
          disabled={exporting}
          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0 disabled:opacity-50"
        >
          {exporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
          <span>{exporting ? 'กำลังเตรียมไฟล์...' : 'ดาวน์โหลดไฟล์สำรอง'}</span>
        </button>
      </div>

      {/* Import Section */}
      <div className="pt-2 border-t border-neutral-100 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-neutral-800">นำเข้าข้อมูลจากไฟล์สำรอง</span>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="px-3 py-1.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-800 border border-neutral-200 font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>เลือกไฟล์สำรอง</span>
          </button>
        </div>

        {parseError && (
          <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[11px] flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>{parseError}</span>
          </div>
        )}

        {parsedBundle && (
          <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <div className="font-bold text-emerald-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="truncate">{selectedFileName}</span>
                </div>
                <div className="text-[11px] text-emerald-800/80">
                  โรงเรียน: {parsedBundle.school_name || '-'} • ส่งออกเมื่อ:{' '}
                  {parsedBundle.exported_at ? new Date(parsedBundle.exported_at).toLocaleString('th-TH') : '-'}
                </div>
              </div>
              <button
                type="button"
                onClick={clearSelection}
                className="p-1 rounded-lg text-emerald-700 hover:bg-emerald-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              {[
                { label: 'การตั้งค่า', count: Object.keys(parsedBundle.settings || {}).length },
                { label: 'หมวดหมู่', count: (parsedBundle.categories || []).length },
                { label: 'หน้าเพจ', count: (parsedBundle.pages || []).length },
                { label: 'ข่าวสาร', count: (parsedBundle.posts || []).length },
              ].map((stat) => (
                <div key={stat.label} className="bg-white rounded-lg p-2 border border-emerald-100">
                  <div className="text-sm font-bold text-neutral-900">{stat.count}</div>
                  <div className="text-[10px] text-neutral-500">{stat.label}</div>
                </div>
              ))}
            </div>

            <div className="space-y-2 text-xs sm:text-sm">
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="backup-mode"
                  checked={mode === 'merge'}
                  onChange={() => setMode('merge')}
                  className="mt-1"
                />
                <span>
                  <strong className="text-neutral-800">รวมเข้ากับข้อมูลเดิม (แนะนำ)</strong> — อัปเดตการตั้งค่าและเพิ่มรายการใหม่ โดยไม่ลบข้อมูลเดิมที่มีอยู่
                </span>
              </label>
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="backup-mode"
                  checked={mode === 'replace'}
                  onChange={() => setMode('replace')}
                  className="mt-1"
                />
                <span>
                  <strong className="text-red-700">แทนที่ข้อมูลเดิมทั้งหมด</strong> — ลบข่าวสารและหน้าเพจเดิมทั้งหมดแล้วแทนที่ด้วยข้อมูลจากไฟล์สำรอง (คงบัญชีผู้ใช้ไว้)
                </span>
              </label>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={importing}
                onClick={handleImport}
                className={`px-4 py-2 rounded-xl text-white font-semibold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50 ${
                  mode === 'replace' ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {importing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                <span>{importing ? 'กำลังนำเข้า...' : 'นำเข้าข้อมูลสำรอง'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
