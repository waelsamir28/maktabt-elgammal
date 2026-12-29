import { X, Printer, FileText } from 'lucide-react';
import { formatMoney } from '../lib/erpService';

export interface StatementRow {
  id: string;
  date: string;
  typeLabel: string;
  isDebit: boolean;
  description: string;
  amount: number;
}

interface StatementModalProps {
  title: string;
  subtitle?: string;
  rows: StatementRow[];
  totalDebit: number;
  totalCredit: number;
  balance: number;
  onClose: () => void;
}

export function StatementModal({
  title,
  subtitle,
  rows,
  totalDebit,
  totalCredit,
  balance,
  onClose,
}: StatementModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-[#0E345A]/45 backdrop-blur-[1px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-white rounded-lg border border-[#CBD9E6] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#2B629B] text-white px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-sm">
            <FileText className="w-4 h-4" />
            <span>{title}</span>
          </div>
          <div className="flex items-center gap-3">
            {subtitle && (
              <span className="text-xs text-[#DCEBFA]">{subtitle}</span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded hover:bg-white/15 transition-colors cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 flex-1 overflow-auto space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-[#EAF1F8] border border-[#CBD9E6] rounded px-3 py-2">
              <div className="text-xs text-slate-600">إجمالي المستحق</div>
              <div className="text-base font-bold text-[#123B63] font-num">
                {formatMoney(totalDebit)} ج.م
              </div>
            </div>
            <div className="bg-[#EAF1F8] border border-[#CBD9E6] rounded px-3 py-2">
              <div className="text-xs text-slate-600">إجمالي السداد</div>
              <div className="text-base font-bold text-emerald-700 font-num">
                {formatMoney(totalCredit)} ج.م
              </div>
            </div>
            <div className="bg-[#0E345A] text-white rounded px-3 py-2">
              <div className="text-xs text-[#B7D2EB]">الرصيد المتبقي</div>
              <div className="text-base font-bold font-num">
                {formatMoney(balance)} ج.م
              </div>
            </div>
          </div>

          <div className="border border-[#CBD9E6] rounded overflow-hidden">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-[#E3EDF6] text-[#123B63] border-b border-[#CBD9E6]">
                  <th className="py-2 px-3 text-right font-bold border-l border-[#CBD9E6]">
                    التاريخ
                  </th>
                  <th className="py-2 px-3 text-right font-bold border-l border-[#CBD9E6]">
                    نوع الحركة
                  </th>
                  <th className="py-2 px-3 text-right font-bold border-l border-[#CBD9E6]">
                    البيان / التفاصيل
                  </th>
                  <th className="py-2 px-3 text-left font-bold">المبلغ</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-8 text-center text-slate-500 text-sm"
                    >
                      لا توجد حركات مسجلة لهذا الحساب حتى الآن.
                    </td>
                  </tr>
                ) : (
                  rows.map((r, i) => (
                    <tr
                      key={r.id}
                      className={`border-b border-[#E6EEF6] ${
                        i % 2 === 1 ? 'bg-[#F8FAFC]' : 'bg-white'
                      }`}
                    >
                      <td className="py-2 px-3 font-num text-xs text-slate-700 border-l border-[#E6EEF6]">
                        {r.date}
                      </td>
                      <td className="py-2 px-3 font-semibold border-l border-[#E6EEF6]">
                        <span
                          className={
                            r.isDebit ? 'text-rose-700' : 'text-emerald-700'
                          }
                        >
                          {r.typeLabel}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-slate-700 border-l border-[#E6EEF6]">
                        {r.description || '-'}
                      </td>
                      <td
                        className={`py-2 px-3 text-left font-bold font-num ${
                          r.isDebit ? 'text-rose-700' : 'text-emerald-700'
                        }`}
                      >
                        {formatMoney(r.amount)} ج.م
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="px-4 py-3 bg-[#F8FAFC] border-t border-[#CBD9E6] flex items-center justify-between">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#CBD9E6] hover:border-[#2B629B] text-[#123B63] text-xs font-bold rounded transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>طباعة الكشف</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-[#123B63] hover:bg-[#0E345A] text-white text-xs font-bold rounded transition-colors cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
}
