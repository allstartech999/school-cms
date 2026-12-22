import React, { useState } from 'react';
import { Bot, Check, Copy, Edit, Eye, EyeOff, Plus, Power, Shield, Trash2 } from 'lucide-react';
import { Skeleton } from '../../skeleton';

function maskApiKey(key) {
  if (!key || typeof key !== 'string') return '';
  if (key.length <= 16) return '••••••••••••';
  return `${key.slice(0, 12)}••••••••••••${key.slice(-4)}`;
}

export default function AgentKeysTab({
  loading,
  agentKeys,
  onCopyToClipboard,
  onCreateKey,
  onEditKey,
  onToggleKey,
  onDeleteKey,
}) {
  const [copiedId, setCopiedId] = useState(null);
  const [revealedIds, setRevealedIds] = useState(() => new Set());

  const toggleReveal = (id) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleCopy = (keyObj) => {
    onCopyToClipboard(keyObj.key);
    setCopiedId(keyObj.id);
    setTimeout(() => setCopiedId((prev) => (prev === keyObj.id ? null : prev)), 2000);
  };
  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header Toolbar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-neutral-200/80 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <p className="text-sm text-neutral-500">
          สำหรับผู้ดูแลระบบเทคนิค ใช้สร้างและเพิกถอนรหัสเชื่อมต่อ (API Key) กับผู้ช่วย AI หรือโปรแกรมภายนอก
        </p>

        <button
          onClick={onCreateKey}
          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition shadow-sm cursor-pointer shrink-0 focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:outline-none"
        >
          <Plus className="w-4 h-4" />
          <span>สร้าง API Key ใหม่</span>
        </button>
      </div>

      {/* Connection Instructions Card */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-emerald-950 via-neutral-900 to-neutral-900 text-white border border-neutral-800 shadow-sm space-y-2">
        <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
          <Shield className="w-4 h-4 shrink-0" />
          <span>การเชื่อมต่อ AI Agent (Authentication)</span>
        </div>
        <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
          ส่งคำขอผ่าน HTTP Header <code className="text-emerald-300 font-mono bg-black/40 px-1.5 py-0.5 rounded">X-Agent-Key: &lt;API_KEY&gt;</code> หรือ Bearer Token โดยใช้ API Key ที่สร้างขึ้นจากระบบนี้ เพื่อยืนยันตัวตนสำหรับ AI Agent และบอทภายนอก
        </p>
        <div className="pt-2 flex flex-wrap gap-4 text-xs text-neutral-400 border-t border-neutral-800/80">
          <span>• รองรับ MCP Endpoint: <code className="text-emerald-400 font-mono">/mcp/sse</code></span>
          <span>• Header: <code className="text-emerald-400 font-mono">X-Agent-Key</code></span>
          <span>• Format: <code className="text-emerald-400 font-mono">school_agent_xxxxxxxx...</code></span>
        </div>
      </div>

      {/* API Keys List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-2xl p-4 sm:p-5 border border-neutral-200/80 shadow-xs space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex items-center gap-2.5">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-4 w-24 rounded-full" />
                  </div>
                  <Skeleton className="h-3 w-48" />
                </div>
                <div className="flex items-center gap-2">
                  <Skeleton className="h-8 w-24 rounded-xl" />
                  <Skeleton className="h-8 w-20 rounded-xl" />
                </div>
              </div>
              <Skeleton className="h-10 w-full rounded-xl" />
              <div className="flex justify-between pt-2 border-t border-neutral-100">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-3 w-32" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {agentKeys.map((k) => (
            <div
              key={k.id}
              className={`bg-white rounded-2xl p-4 sm:p-5 border transition shadow-xs ${
                k.is_active ? 'border-neutral-200/80' : 'border-neutral-200/50 bg-neutral-50/50 opacity-75'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h4 className="font-bold text-sm text-neutral-900">{k.name}</h4>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        k.is_active
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : 'bg-neutral-100 text-neutral-600 border border-neutral-200'
                      }`}
                    >
                      {k.is_active ? 'พร้อมใช้งาน' : 'ปิดใช้งานชั่วคราว'}
                    </span>
                  </div>
                  {k.description && (
                    <p className="text-xs text-neutral-500">{k.description}</p>
                  )}
                  {k.author_name && (
                    <p className="text-xs text-emerald-700 font-medium">
                      ชื่อผู้เขียนเริ่มต้น: <span className="font-semibold">{k.author_name}</span>
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto flex-wrap">
                  <button
                    onClick={() => onEditKey(k)}
                    className="px-3 py-1.5 rounded-xl text-xs font-medium bg-neutral-50 text-neutral-700 border border-neutral-200 hover:bg-neutral-100 flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    <span>แก้ไข</span>
                  </button>

                  <button
                    onClick={() => onToggleKey(k)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium border flex items-center gap-1.5 cursor-pointer transition ${
                      k.is_active
                        ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>{k.is_active ? 'ระงับชั่วคราว' : 'เปิดใช้งาน'}</span>
                  </button>

                  <button
                    onClick={() => onDeleteKey(k)}
                    className="px-3 py-1.5 rounded-xl text-xs font-medium bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>ลบ/เพิกถอน</span>
                  </button>
                </div>
              </div>

              {/* Key Box */}
              {(() => {
                const isRevealed = revealedIds.has(k.id);
                return (
                  <div className="mt-3.5 p-3 rounded-xl bg-neutral-900 text-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono">
                    <div className={`break-all text-emerald-300 ${isRevealed ? 'select-all' : 'tracking-wider'}`}>
                      {isRevealed ? k.key : maskApiKey(k.key)}
                    </div>
                    <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleReveal(k.id)}
                        aria-label={isRevealed ? 'ซ่อน API Key' : 'แสดง API Key'}
                        title={isRevealed ? 'ซ่อนรหัส' : 'แสดงรหัสเต็ม'}
                        className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center gap-1.5 cursor-pointer transition text-xs font-sans"
                      >
                        {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        <span>{isRevealed ? 'ซ่อน' : 'แสดง'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(k)}
                        className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center gap-1.5 cursor-pointer transition text-xs font-sans"
                      >
                        {copiedId === k.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedId === k.id ? 'คัดลอกแล้ว' : 'คัดลอก'}</span>
                      </button>
                    </div>
                  </div>
                );
              })()}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 pt-2 border-t border-neutral-100">
                <span>
                  สร้างเมื่อ:{' '}
                  <strong className="text-neutral-700">
                    {k.created_at ? new Date(k.created_at).toLocaleString('th-TH') : '-'}
                  </strong>
                </span>
                <span>
                  ใช้งานล่าสุด:{' '}
                  <strong className={k.last_used_at ? 'text-emerald-700 font-semibold' : 'text-neutral-500'}>
                    {k.last_used_at ? new Date(k.last_used_at).toLocaleString('th-TH') : 'ยังไม่เคยใช้งาน'}
                  </strong>
                </span>
              </div>
            </div>
          ))}

          {agentKeys.length === 0 && (
            <div className="bg-white rounded-2xl p-8 border border-neutral-200/80 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <Bot className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-sm text-neutral-800">ยังไม่มี API Key สำหรับ AI Agent</h4>
              <p className="text-xs sm:text-sm text-neutral-500 max-w-sm mx-auto">
                คลิกปุ่มด้านล่างเพื่อสร้าง API Key สำหรับบอท หรือเครื่องมือ AI Agent ให้สามารถเข้ามาเขียนข่าวสารได้
              </p>
              <button
                onClick={onCreateKey}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>สร้าง API Key แรกของคุณ</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
