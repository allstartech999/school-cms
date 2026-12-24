import React, { useEffect, useState } from 'react';
import { Check, Copy, Globe, RefreshCw, Trash2 } from 'lucide-react';

export default function AdminCustomDomainCard({ token, showNotification, confirm }) {
  const [info, setInfo] = useState(null);
  const [domainInput, setDomainInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [verifyResult, setVerifyResult] = useState(null);

  const authHeaders = () => ({
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  });

  const loadStatus = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/admin/custom-domain', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showNotification?.(data.error || 'โหลดข้อมูลโดเมนไม่สำเร็จ', 'error');
        return;
      }
      setInfo(data);
      setDomainInput(data.pending_custom_domain || data.custom_domain || '');
    } catch {
      showNotification?.('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) loadStatus();
  }, [token]);

  const copyValue = async (text, label) => {
    try {
      await navigator.clipboard.writeText(String(text || ''));
      showNotification?.(`คัดลอก${label}แล้ว`, 'success');
    } catch {
      showNotification?.('ไม่สามารถคัดลอกอัตโนมัติได้ กรุณาคัดลอกเอง', 'error');
    }
  };

  const handleRequest = async (e) => {
    e.preventDefault();
    const cleaned = domainInput.trim();
    if (!cleaned) return;
    setBusy(true);
    setVerifyResult(null);
    try {
      const res = await fetch('/api/v1/admin/custom-domain/request', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ custom_domain: cleaned }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showNotification?.(data.error || 'ส่งคำขอเชื่อมต่อโดเมนไม่สำเร็จ', 'error');
        return;
      }
      setInfo(data);
      showNotification?.('สร้างรหัสยืนยัน DNS แล้ว กรุณาตั้งค่าตามรายการด้านล่าง', 'success');
    } finally {
      setBusy(false);
    }
  };

  const handleVerify = async () => {
    setBusy(true);
    try {
      const res = await fetch('/api/v1/admin/custom-domain/verify', {
        method: 'POST',
        headers: authHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      setVerifyResult(data);
      if (data.custom_domain) {
        setInfo((prev) => ({ ...(prev || {}), ...data.custom_domain, available: true, managed: true }));
      }
      if (!res.ok) {
        showNotification?.(data.message || data.error || 'ยังไม่ผ่านการตรวจสอบ DNS', 'error');
        return;
      }
      showNotification?.(data.message || 'ยืนยันและเปิดใช้งานโดเมนเรียบร้อยแล้ว', 'success');
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async () => {
    const ok = await confirm?.({
      title: 'ลบโดเมนของโรงเรียน',
      message: 'ต้องการยกเลิกหรือลบโดเมนที่เชื่อมต่อไว้หรือไม่? เว็บไซต์จะยังเข้าใช้งานผ่านโดเมนเดิมได้ตามปกติ',
      confirmLabel: 'ลบโดเมน',
      cancelLabel: 'ยกเลิก',
      tone: 'danger',
    });
    if (!ok) return;
    setBusy(true);
    setVerifyResult(null);
    try {
      const res = await fetch('/api/v1/admin/custom-domain', {
        method: 'DELETE',
        headers: authHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showNotification?.(data.error || 'ลบโดเมนไม่สำเร็จ', 'error');
        return;
      }
      setInfo(data.custom_domain || { available: true, managed: true, status: 'none' });
      setDomainInput('');
      showNotification?.('ลบโดเมนเรียบร้อยแล้ว', 'success');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl p-6 border border-neutral-200/80 shadow-xs text-sm text-neutral-500">
        กำลังโหลดข้อมูลโดเมนเว็บไซต์...
      </div>
    );
  }

  if (info && info.available === false) {
    return (
      <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs space-y-2 text-sm">
        <p className="font-semibold text-neutral-800 flex items-center gap-2">
          <Globe className="w-4 h-4 text-emerald-600" />
          <span>การเชื่อมต่อโดเมนโรงเรียน</span>
        </p>
        <p className="text-neutral-600">
          {info.message || 'การติดตั้งแบบนี้ให้ตั้งค่าโดเมนที่ผู้ดูแลเซิร์ฟเวอร์โดยตรง'}
        </p>
      </div>
    );
  }

  const statusBadge =
    info?.status === 'verified'
      ? { cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', text: 'ใช้งานอยู่' }
      : info?.status === 'pending'
        ? { cls: 'bg-amber-50 text-amber-800 border-amber-200', text: 'รอตรวจสอบ DNS' }
        : { cls: 'bg-neutral-100 text-neutral-600 border-neutral-200', text: 'ยังไม่เชื่อมต่อ' };

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs space-y-5 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-neutral-600">
          โดเมนหลักของระบบ: <span className="font-semibold text-neutral-800">{info?.primary_domain || '-'}</span>
        </p>
        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${statusBadge.cls}`}>
          {statusBadge.text}
        </span>
      </div>

      <form onSubmit={handleRequest} className="space-y-2">
        <label htmlFor="schoolCustomDomainInput" className="block font-semibold text-neutral-700">
          ชื่อโดเมนของโรงเรียน (แนะนำ subdomain เช่น www.school.ac.th)
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            id="schoolCustomDomainInput"
            type="text"
            value={domainInput}
            onChange={(e) => setDomainInput(e.target.value)}
            placeholder="www.school.ac.th"
            className="flex-1 px-3.5 py-2 border border-neutral-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
          />
          <button
            type="submit"
            disabled={busy || !domainInput.trim()}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold transition cursor-pointer disabled:opacity-50"
          >
            {info?.pending_custom_domain ? 'อัปเดตคำขอ' : 'ขอเชื่อมต่อโดเมน'}
          </button>
        </div>
        <p className="text-xs text-neutral-500">
          รองรับการเชื่อมต่อผ่าน CNAME โดยไม่ต้องใช้ IP คงที่
        </p>
      </form>

      {info?.cname_record && (
        <div className="border border-neutral-200 rounded-xl p-4 space-y-3 bg-neutral-50/60">
          <p className="font-semibold text-neutral-800">ค่าที่ต้องตั้งในผู้ให้บริการโดเมนของโรงเรียน</p>

          <div className="space-y-1">
            <div className="text-xs font-medium text-neutral-500">1) CNAME Record</div>
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-neutral-200 rounded-lg px-3 py-2">
              <code className="text-xs sm:text-sm break-all text-neutral-800">
                {info.cname_record.name} → {info.cname_record.target}
              </code>
              <button
                type="button"
                onClick={() => copyValue(info.cname_record.target, 'ค่า CNAME')}
                className="px-2.5 py-1.5 bg-neutral-100 hover:bg-neutral-200 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>คัดลอก</span>
              </button>
            </div>
          </div>

          {info?.txt_record && (
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-neutral-500">2) TXT Record (ยืนยันความเป็นเจ้าของโดเมน)</div>
              <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-neutral-200 rounded-lg px-3 py-2">
                <code className="text-xs sm:text-sm break-all text-neutral-800">{info.txt_record.name}</code>
                <button
                  type="button"
                  onClick={() => copyValue(info.txt_record.name, 'ชื่อ TXT')}
                  className="px-2.5 py-1.5 bg-neutral-100 hover:bg-neutral-200 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>คัดลอก Name</span>
                </button>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-neutral-200 rounded-lg px-3 py-2">
                <code className="text-xs sm:text-sm break-all text-neutral-800">{info.txt_record.value}</code>
                <button
                  type="button"
                  onClick={() => copyValue(info.txt_record.value, 'ค่า TXT')}
                  className="px-2.5 py-1.5 bg-neutral-100 hover:bg-neutral-200 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>คัดลอก Value</span>
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {info?.status === 'pending' && (
              <button
                type="button"
                onClick={handleVerify}
                disabled={busy}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                <span>ตรวจสอบ DNS และเปิดใช้งาน</span>
              </button>
            )}
            <button
              type="button"
              onClick={loadStatus}
              disabled={busy}
              className="px-3.5 py-2 bg-white hover:bg-neutral-100 border border-neutral-300 text-neutral-700 rounded-xl font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>รีเฟรช</span>
            </button>
            {(info?.custom_domain || info?.pending_custom_domain) && (
              <button
                type="button"
                onClick={handleRemove}
                disabled={busy}
                className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 rounded-xl font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>ลบโดเมน</span>
              </button>
            )}
          </div>
        </div>
      )}

      {verifyResult && (
        <div className="border border-neutral-200 rounded-xl p-3.5 space-y-1.5 text-sm bg-white">
          <div className="flex items-center gap-2">
            <span className="font-medium text-neutral-700">TXT:</span>
            <span className={verifyResult.txt_verified ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
              {verifyResult.txt_verified ? 'ผ่านแล้ว' : 'ยังไม่พบค่าที่ถูกต้อง'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-neutral-700">CNAME:</span>
            <span className={verifyResult.cname_verified ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
              {verifyResult.cname_verified ? 'ผ่านแล้ว' : 'ยังไม่ชี้มาที่เป้าหมาย'}
            </span>
            {verifyResult.found_cname && !verifyResult.cname_verified && (
              <span className="text-xs text-neutral-500">(พบ: {verifyResult.found_cname})</span>
            )}
          </div>
          {verifyResult.message && <p className="text-xs text-neutral-600">{verifyResult.message}</p>}
        </div>
      )}
    </div>
  );
}
