import React from 'react';
import { AlertTriangle, Bot, Check, Copy, Loader2, X } from 'lucide-react';

export default function AgentKeyModal({
  keyModalOpen,
  setKeyModalOpen,
  editingKey,
  keyFormData,
  setKeyFormData,
  newlyCreatedKey,
  setNewlyCreatedKey,
  copiedKey,
  copyToClipboard,
  submittingKey,
  handleSaveKey,
}) {
  if (!keyModalOpen) return null;
  return (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
        >
          <div
            className="bg-white rounded-2xl sm:rounded-3xl max-w-lg w-full shadow-2xl border border-neutral-200 relative my-auto animate-in fade-in zoom-in-95 duration-150 p-5 sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            {newlyCreatedKey ? (
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <Check className="w-6 h-6" />
                </div>
                <div className="text-center">
                  <h3 className="text-base font-bold text-neutral-900">สร้าง API Key สำเร็จแล้ว!</h3>
                  <p className="text-xs text-neutral-500 mt-1">
                    API Key สำหรับ <strong className="text-emerald-700">{newlyCreatedKey.name}</strong> พร้อมใช้งานแล้ว
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-neutral-900 text-white space-y-2">
                  <div className="text-xs text-neutral-400 flex items-center justify-between">
                    <span>API KEY (X-Agent-Key):</span>
                    <button
                      onClick={() => copyToClipboard(newlyCreatedKey.key)}
                      className="text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer font-mono"
                    >
                      {copiedKey ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedKey ? 'คัดลอกสำเร็จ' : 'คัดลอกคีย์'}</span>
                    </button>
                  </div>
                  <div className="font-mono text-xs text-emerald-300 break-all select-all py-1">
                    {newlyCreatedKey.key}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] leading-relaxed flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                  <span>
                    <strong>คำเตือน:</strong> โปรดคัดลอก API Key นี้เก็บไว้ทันที ท่านสามารถนำไปใส่ใน Header <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">X-Agent-Key</code> ของ AI Agent (เช่น Claude, Cursor, Gemini หรือ Python Agent)
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setNewlyCreatedKey(null);
                    setKeyModalOpen(false);
                  }}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold cursor-pointer shadow-sm transition"
                >
                  เสร็จสิ้น / ปิดหน้าต่าง
                </button>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between pb-3 sm:pb-4 border-b border-neutral-100 mb-4 sm:mb-5">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-bold text-neutral-900">
                        {editingKey ? 'แก้ไขข้อมูล API Key สำหรับ AI Agent' : 'สร้าง API Key สำหรับ AI Agent'}
                      </h3>
                      <p className="text-[11px] sm:text-xs text-neutral-500">
                        {editingKey
                          ? 'ปรับปรุงชื่อเรียก คำอธิบาย และชื่อผู้เขียนเริ่มต้นของ API Key'
                          : 'ออกรหัสยืนยันตัวตนสำหรับ AI Agent หรือบอทภายนอก'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setKeyModalOpen(false)}
                    className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-600 flex items-center justify-center transition cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleSaveKey} className="space-y-3.5 text-xs">
                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">
                      ชื่อเรียกของ API Key *
                    </label>
                    <input
                      type="text"
                      required
                      value={keyFormData.name}
                      onChange={(e) => setKeyFormData({ ...keyFormData, name: e.target.value })}
                      placeholder="เช่น Claude Desktop, Cursor Agent, Gemini Bot"
                      className="w-full py-2.5 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">
                      คำอธิบายการใช้งาน (ทางเลือก)
                    </label>
                    <input
                      type="text"
                      value={keyFormData.description}
                      onChange={(e) => setKeyFormData({ ...keyFormData, description: e.target.value })}
                      placeholder="เช่น บอทสำหรับเขียนข่าวสารกิจกรรมวิชาการประจำสัปดาห์"
                      className="w-full py-2.5 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-neutral-700 mb-1">
                      ชื่อผู้เขียนเริ่มต้น (Author Name) (ทางเลือก)
                    </label>
                    <input
                      type="text"
                      value={keyFormData.author_name}
                      onChange={(e) => setKeyFormData({ ...keyFormData, author_name: e.target.value })}
                      placeholder="เช่น งานประชาสัมพันธ์, ครูกิตติยศ, AI Reporter"
                      className="w-full py-2.5 px-3 bg-neutral-50 rounded-xl border border-neutral-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                    />
                    <p className="text-[11px] text-neutral-400 mt-1">
                      ใช้เป็นชื่อผู้เขียนอัตโนมัติเมื่อ AI Agent หรือ MCP สร้างข่าวด้วยคีย์นี้โดยไม่ได้ระบุ author
                    </p>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-100 mt-5">
                    <button
                      type="button"
                      onClick={() => setKeyModalOpen(false)}
                      className="px-4 py-2 rounded-xl text-neutral-600 hover:bg-neutral-100 font-semibold cursor-pointer"
                    >
                      ยกเลิก
                    </button>
                    <button
                      type="submit"
                      disabled={submittingKey}
                      className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shadow-sm"
                    >
                      {submittingKey && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>{editingKey ? 'บันทึกการแก้ไข' : 'สร้างและออกคีย์ (Generate Key)'}</span>
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
  );
}
