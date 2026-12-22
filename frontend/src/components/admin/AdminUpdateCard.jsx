import React, { useEffect, useState } from 'react';
import {
  RefreshCw,
  Download,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  Copy,
  Check,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  checkSystemUpdate,
  applySystemUpdate,
  fetchSystemUpdateStatus,
} from '../../api';

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

function formatDateTH(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('th-TH', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

export default function AdminUpdateCard({
  token,
  showNotification,
  updateInfo: initialUpdateInfo,
  onUpdateInfoChange,
  confirm,
}) {
  const [info, setInfo] = useState(initialUpdateInfo || null);
  const [checking, setChecking] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [showTechDetails, setShowTechDetails] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (initialUpdateInfo) {
      setInfo(initialUpdateInfo);
    } else {
      handleCheck(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCheck = async (force = true) => {
    setChecking(true);
    setErrorMsg('');
    try {
      const data = await checkSystemUpdate(token, force);
      setInfo(data);
      onUpdateInfoChange?.(data);
      if (force) {
        if (data?.error) {
          showNotification?.(data.error, 'error');
        } else if (data?.has_update) {
          showNotification?.(`พบเวอร์ชันใหม่ ${data.latest_version} พร้อมให้อัปเดต`);
        } else {
          showNotification?.('ระบบเป็นเวอร์ชันล่าสุดแล้ว');
        }
      }
    } catch (err) {
      setErrorMsg(err.message || 'ตรวจสอบอัปเดตไม่สำเร็จ');
      if (force) showNotification?.(err.message || 'ตรวจสอบอัปเดตไม่สำเร็จ', 'error');
    } finally {
      setChecking(false);
    }
  };

  const pollUntilBackOnline = () => {
    let attempts = 0;
    const maxAttempts = 40;
    const timer = setInterval(async () => {
      attempts++;
      try {
        const res = await fetch('/api/v1/setup/status', { cache: 'no-store' });
        if (res.ok) {
          clearInterval(timer);
          setStatusMsg('ระบบกลับมาทำงานแล้ว กำลังโหลดหน้าเว็บใหม่...');
          setTimeout(() => {
            window.location.reload();
          }, 800);
          return;
        }
      } catch {
        // Expected while server restarts
      }
      if (attempts >= maxAttempts) {
        clearInterval(timer);
        setRestarting(false);
        setUpdating(false);
        setStatusMsg(
          'ระบบยังไม่กลับมาทำงาน กรุณารอสักครู่แล้วรีเฟรชหน้าเว็บ หรือแจ้งผู้ดูแลระบบของโรงเรียน'
        );
      }
    }, 1500);
  };

  const handleApplyUpdate = async () => {
    if (!info?.can_self_update) return;
    const isWatchtower = info?.update_strategy === 'watchtower';
    const message = isWatchtower
      ? `ต้องการอัปเดตระบบเป็นเวอร์ชัน ${info.latest_version} ตอนนี้หรือไม่?\n\n` +
        'ระบบจะสำรองข้อมูลให้อัตโนมัติ จากนั้นจะอัปเดตและเริ่มทำงานใหม่ (อาจใช้เวลา 30-90 วินาที แล้วหน้าเว็บจะโหลดใหม่ให้เอง)'
      : `ต้องการอัปเดตระบบจาก ${info.current_version} เป็น ${info.latest_version} ตอนนี้หรือไม่?\n\n` +
        'ระบบจะสำรองข้อมูลให้อัตโนมัติ จากนั้นจะอัปเดตและเริ่มทำงานใหม่';
    const ok = confirm
      ? await confirm({
          title: 'ยืนยันการอัปเดตระบบ',
          message,
          confirmLabel: 'อัปเดตตอนนี้',
          cancelLabel: 'ยกเลิก',
        })
      : window.confirm(message);
    if (!ok) return;

    setUpdating(true);
    setErrorMsg('');
    setStatusMsg('กำลังเตรียมสำรองข้อมูลและดาวน์โหลดอัปเดต...');

    const pollTimer = setInterval(async () => {
      try {
        const st = await fetchSystemUpdateStatus(token);
        if (st?.message) setStatusMsg(st.message);
      } catch {
        // Server may already be restarting
      }
    }, 1000);

    try {
      const res = await applySystemUpdate(token);
      clearInterval(pollTimer);
      setStatusMsg(res?.message || `อัปเดตเป็น ${info.latest_version} สำเร็จ กำลังรีสตาร์ต...`);
      setRestarting(true);
      showNotification?.(`อัปเดตเป็น ${info.latest_version} สำเร็จ กำลังรีสตาร์ตระบบ`);
      setTimeout(pollUntilBackOnline, 2000);
    } catch (err) {
      clearInterval(pollTimer);
      setUpdating(false);
      setRestarting(false);
      setErrorMsg(err.message || 'อัปเดตระบบไม่สำเร็จ');
      showNotification?.(err.message || 'อัปเดตระบบไม่สำเร็จ', 'error');
    }
  };

  const handleCopyCommand = async (cmd) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(true);
      showNotification?.('คัดลอกคำสั่งอัปเดตแล้ว');
      setTimeout(() => setCopiedCmd(false), 2000);
    } catch {
      showNotification?.('ไม่สามารถคัดลอกได้ กรุณาคัดลอกด้วยตนเอง', 'error');
    }
  };

  const isDocker = info?.deploy_mode === 'docker';
  const hasUpdate = Boolean(info?.has_update);

  if (info?.managed) {
    return (
      <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs space-y-3 text-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-neutral-900">อัปเดตระบบ</h3>
            <p className="text-xs text-neutral-500">เวอร์ชันปัจจุบัน: {info.current_version}</p>
          </div>
        </div>
        <p className="text-neutral-600">
          ระบบนี้ได้รับการดูแลและอัปเดตโดยผู้ให้บริการโดยอัตโนมัติ ไม่ต้องดำเนินการใดๆ
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-6 border border-neutral-200/80 shadow-xs space-y-4 text-sm">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-neutral-900">อัปเดตระบบ</h3>
            <p className="text-xs sm:text-sm text-neutral-500">
              ตรวจสอบและอัปเดตระบบให้เป็นเวอร์ชันล่าสุด
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleCheck(true)}
          disabled={checking || updating || restarting}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-semibold transition cursor-pointer disabled:opacity-60"
        >
          {checking ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" />
          )}
          ตรวจสอบอีกครั้ง
        </button>
      </div>

      {/* Version badge (architecture & deploy mode are auto-detected by backend) */}
      {info && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-neutral-100 text-neutral-800 font-mono font-semibold border border-neutral-200">
            เวอร์ชันปัจจุบัน: {info.current_version}
          </span>
          {info.checked_at && (
            <span className="text-[11px] text-neutral-400">
              ตรวจล่าสุด: {formatDateTH(info.checked_at)}
            </span>
          )}
        </div>
      )}

      {/* Error State */}
      {(errorMsg || info?.error) && (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-semibold">ไม่สามารถตรวจสอบเวอร์ชันล่าสุดได้</p>
            <p className="text-[11px] opacity-90">{errorMsg || info?.error}</p>
          </div>
        </div>
      )}

      {/* Status / Progress during update */}
      {(updating || restarting || statusMsg) && (
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900">
          {(updating || restarting) && (
            <Loader2 className="w-4 h-4 animate-spin shrink-0 mt-0.5 text-blue-600" />
          )}
          <div className="space-y-1">
            <p className="font-semibold">
              {restarting ? 'กำลังรีสตาร์ตระบบ...' : 'กำลังดำเนินการอัปเดต'}
            </p>
            <p className="text-[11px]">{statusMsg}</p>
          </div>
        </div>
      )}

      {/* Up-to-date State */}
      {info && !info.error && !hasUpdate && !info.is_dev && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>
            ระบบเป็นเวอร์ชันล่าสุดแล้ว ({info.latest_version || info.current_version})
          </span>
        </div>
      )}

      {/* Dev build note */}
      {info?.is_dev && !info.error && (
        <div className="flex items-start gap-2 p-3 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-700">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-neutral-500" />
          <div className="space-y-1">
            <p className="font-semibold">
              กำลังใช้งานในโหมดทดสอบ
              {info.latest_version ? ` — เวอร์ชันล่าสุดคือ ${info.latest_version}` : ''}
            </p>
            <p className="text-xs text-neutral-500">
              ระบบจะไม่อัปเดตอัตโนมัติขณะใช้งานในโหมดทดสอบ
            </p>
          </div>
        </div>
      )}

      {/* Update Available */}
      {info && hasUpdate && (
        <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-950 font-bold text-[11px]">
                  มีเวอร์ชันใหม่!
                </span>
                <span className="font-bold text-neutral-900 font-mono text-sm">
                  {info.latest_version}
                </span>
                {info.asset_size > 0 && (
                  <span className="text-[11px] text-neutral-500">
                    ({formatBytes(info.asset_size)})
                  </span>
                )}
              </div>
              {info.published_at && (
                <p className="text-[11px] text-neutral-600 mt-0.5">
                  เผยแพร่เมื่อ: {formatDateTH(info.published_at)}
                </p>
              )}
            </div>

            {info.release_url && (
              <a
                href={info.release_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-blue-700 hover:underline font-semibold"
              >
                ดูรายละเอียดเวอร์ชัน
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>

          {/* Release Notes */}
          {info.release_notes && (
            <div>
              <button
                type="button"
                onClick={() => setShowNotes((v) => !v)}
                className="text-[11px] font-semibold text-neutral-700 hover:text-neutral-900 underline cursor-pointer"
              >
                {showNotes ? 'ซ่อนรายการปรับปรุงในเวอร์ชันนี้' : 'ดูรายการปรับปรุงในเวอร์ชันนี้'}
              </button>
              {showNotes && (
                <pre className="mt-2 p-3 rounded-xl bg-white border border-amber-200/80 text-[11px] text-neutral-700 whitespace-pre-wrap font-sans max-h-56 overflow-y-auto">
                  {info.release_notes}
                </pre>
              )}
            </div>
          )}

          {/* Action area based on deploy mode */}
          {info.can_self_update ? (
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleApplyUpdate}
                disabled={updating || restarting}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition shadow-xs cursor-pointer disabled:opacity-60"
              >
                {updating || restarting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                อัปเดตเป็น {info.latest_version} ตอนนี้
              </button>
              <p className="text-[11px] text-neutral-600">
                ระบบจะสำรองข้อมูลให้อัตโนมัติก่อนอัปเดต และรีสตาร์ตระบบเมื่อเสร็จสิ้น
              </p>
            </div>
          ) : isDocker ? (
            <div className="space-y-2 pt-1">
              <p className="text-xs text-neutral-700 font-medium">
                {info.cannot_update_note || 'กรุณาแจ้งผู้ดูแลระบบของโรงเรียนให้ดำเนินการอัปเดตเวอร์ชันใหม่'}
              </p>
              <button
                type="button"
                onClick={() => setShowTechDetails((v) => !v)}
                className="text-xs font-semibold text-neutral-600 hover:text-neutral-900 underline cursor-pointer"
              >
                {showTechDetails ? 'ซ่อนข้อมูลสำหรับผู้ดูแลเซิร์ฟเวอร์' : 'ดูขั้นตอนสำหรับผู้ดูแลเซิร์ฟเวอร์'}
              </button>
              {showTechDetails && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-neutral-900 text-neutral-100 font-mono text-xs overflow-x-auto">
                    <code className="flex-1 whitespace-nowrap">{info.docker_update_cmd}</code>
                    <button
                      type="button"
                      onClick={() => handleCopyCommand(info.docker_update_cmd)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-neutral-700 hover:bg-neutral-600 text-white font-sans shrink-0 cursor-pointer"
                    >
                      {copiedCmd ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedCmd ? 'คัดลอกแล้ว' : 'คัดลอก'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            info.cannot_update_note && (
              <p className="text-[11px] text-amber-900 bg-white/80 p-2.5 rounded-xl border border-amber-200">
                {info.cannot_update_note}
              </p>
            )
          )}
        </div>
      )}
    </div>
  );
}
