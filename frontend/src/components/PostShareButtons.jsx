import { useState } from 'react';
import { Share2, Check } from 'lucide-react';

export default function PostShareButtons({ post }) {
  const [copied, setCopied] = useState(false);

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/posts/${post?.id || post?.slug || ''}`
      : '';
  const encodedUrl = encodeURIComponent(shareUrl);

  const handleCopy = () => {
    if (!shareUrl || !navigator.clipboard) return;
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="px-3.5 py-2 rounded-full bg-[#1877F2]/10 hover:bg-[#1877F2] text-[#1877F2] hover:text-white text-xs font-semibold transition inline-flex items-center gap-1.5"
        title="แชร์ไปยัง Facebook"
      >
        <span className="font-bold">f</span>
        <span>Facebook</span>
      </a>

      <a
        href={`https://social-plugins.line.me/lineit/share?url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="px-3.5 py-2 rounded-full bg-[#06C755]/10 hover:bg-[#06C755] text-[#049940] hover:text-white text-xs font-semibold transition inline-flex items-center gap-1.5"
        title="แชร์ไปยัง LINE"
      >
        <span className="font-extrabold text-[10px]">LINE</span>
        <span>แชร์</span>
      </a>

      <button
        type="button"
        onClick={handleCopy}
        className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-full font-semibold transition cursor-pointer text-xs inline-flex items-center gap-1.5"
        title="คัดลอกลิงก์"
      >
        {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5 text-emerald-600" />}
        <span>{copied ? 'คัดลอกแล้ว!' : 'คัดลอกลิงก์'}</span>
      </button>
    </div>
  );
}
