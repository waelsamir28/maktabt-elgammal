import { useState } from 'react';
import { MessageCircle, Copy, Check, ExternalLink, X } from 'lucide-react';
import { formatMoney } from '../lib/erpService';

interface WhatsAppModalProps {
  customerName: string;
  phone: string;
  remainingBalance: number;
  onClose: () => void;
}

export function WhatsAppModal({
  customerName,
  phone,
  remainingBalance,
  onClose,
}: WhatsAppModalProps) {
  const [copied, setCopied] = useState(false);

  const message = `السلام عليكم أ/ ${customerName}،\nتحية طيبة من *مكتبة الجمال*.\nنحيطكم علماً بأن الرصيد المتبقي في حسابكم حالياً هو: *${formatMoney(
    remainingBalance
  )} ج.م*.\nشكراً لتعاملكم الدائم معنا.`;

  const cleanDigits = phone.replace(/\D/g, '');
  const waPhone = cleanDigits.startsWith('01')
    ? `2${cleanDigits}`
    : cleanDigits;
  const waUrl = waPhone
    ? `https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`
    : `https://wa.me/?text=${encodeURIComponent(message)}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard blocked fallback ignored
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0E345A]/45 backdrop-blur-[1px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white rounded-lg border border-[#CBD9E6] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#2B629B] text-white px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold">
            <MessageCircle className="w-4 h-4" />
            <span>إرسال تذكير واتساب — {customerName}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-white/15 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <div className="text-xs text-slate-600">
            رقم الهاتف المسجل:{' '}
            <span className="font-bold font-num text-[#123B63]">
              {phone || 'غير مسجل (سيتم فتح واتساب لاختيار جهة الاتصال)'}
            </span>
          </div>

          <textarea
            readOnly
            rows={5}
            value={message}
            className="w-full bg-[#EAF1F8] border border-[#CBD9E6] rounded p-3 text-xs text-slate-800 leading-relaxed outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-[#123B63] text-xs font-bold cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>تم النسخ</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>نسخ الرسالة</span>
                </>
              )}
            </button>

            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>فتح واتساب للإرسال</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
