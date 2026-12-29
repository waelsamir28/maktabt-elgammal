import { useState, useMemo, useEffect } from 'react';
import { Printer, X, FileSpreadsheet } from 'lucide-react';
import type { CustomerRecord, CustomerTransaction } from '../types/erp';
import { todayISO, formatMoney } from '../lib/erpService';
import { exportRowsToCsv } from '../lib/csvExport';

interface CustomersReportModalProps {
  customers: CustomerRecord[];
  transactions: CustomerTransaction[];
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onClose: () => void;
}

type ReportScope = 'all' | 'open_only';
type ReportSort = 'debt_desc' | 'name_asc';

export function CustomersReportModal({
  customers,
  transactions,
  onNotify,
  onClose,
}: CustomersReportModalProps) {
  const [scope, setScope] = useState<ReportScope>('open_only');
  const [sortBy, setSortBy] = useState<ReportSort>('debt_desc');
  const [includeDetails, setIncludeDetails] = useState(true);

  useEffect(() => {
    const cleanup = () => document.body.classList.remove('printing-report');
    window.addEventListener('afterprint', cleanup);
    return () => {
      window.removeEventListener('afterprint', cleanup);
      cleanup();
    };
  }, []);

  const reportRows = useMemo(() => {
    const list = customers.map((c) => {
      const custTxs = transactions
        .filter((tx) => tx.customerId === c.id)
        .sort((a, b) => (a.transDate < b.transDate ? 1 : -1));

      let totalSales = 0;
      let totalPaid = 0;
      let lastTxDate = '';

      for (const tx of custTxs) {
        if (tx.transType === 'sale') totalSales += tx.amount;
        else totalPaid += tx.amount;
        if (!lastTxDate || tx.transDate > lastTxDate) {
          lastTxDate = tx.transDate;
        }
      }

      const remaining = Number((totalSales - totalPaid).toFixed(2));
      return {
        ...c,
        totalSales,
        totalPaid,
        remaining,
        lastTxDate,
        txCount: custTxs.length,
        txs: custTxs,
      };
    });

    const filtered =
      scope === 'open_only' ? list.filter((r) => r.remaining > 0.009) : list;

    return filtered.sort((a, b) => {
      if (sortBy === 'debt_desc') {
        if (b.remaining !== a.remaining) return b.remaining - a.remaining;
      }
      return a.name.localeCompare(b.name, 'ar');
    });
  }, [customers, transactions, scope, sortBy]);

  const totals = useMemo(() => {
    return reportRows.reduce(
      (acc, r) => ({
        sales: acc.sales + r.totalSales,
        paid: acc.paid + r.totalPaid,
        remaining: acc.remaining + r.remaining,
        openCount: acc.openCount + (r.remaining > 0.009 ? 1 : 0),
        txCount: acc.txCount + r.txCount,
      }),
      { sales: 0, paid: 0, remaining: 0, openCount: 0, txCount: 0 }
    );
  }, [reportRows]);

  const printDate = todayISO();
  const printTime = new Date().toLocaleTimeString('ar-EG', {
    hour: '2-digit',
    minute: '2-digit',
  });

  function handlePrint() {
    document.body.classList.add('printing-report');
    window.print();
    setTimeout(() => {
      document.body.classList.remove('printing-report');
    }, 600);
  }

  function handleExportCsv() {
    exportRowsToCsv(
      `تقرير_حسابات_العملاء_والأقساط_${printDate}`,
      [
        'م',
        'اسم العميل',
        'رقم الهاتف',
        'عدد الحركات',
        'آخر حركة',
        'إجمالي الآجل',
        'إجمالي السداد',
        'الرصيد المتبقي',
        'الحالة',
      ],
      reportRows.map((r, i) => [
        i + 1,
        r.name,
        r.phone || '-',
        r.txCount,
        r.lastTxDate || '-',
        r.totalSales,
        r.totalPaid,
        r.remaining,
        r.remaining > 0.009 ? 'قسط مفتوح' : 'مسدد بالكامل',
      ])
    );
    onNotify('تم تصدير التقرير الشامل إلى Excel CSV.');
  }

  return (
    <div
      className="report-modal-backdrop fixed inset-0 z-50 bg-[#0E345A]/55 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="report-modal-dialog bg-white rounded-lg border border-[#CBD9E6] shadow-2xl w-full max-w-5xl flex flex-col max-h-[92vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Window Title Bar */}
        <div className="erp-window-bar text-white px-4 py-2.5 flex items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Printer className="w-4 h-4" />
            <span>معاينة التقرير الشامل لحسابات العملاء والأقساط المفتوحة</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-plain p-1 rounded hover:bg-white/15 cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Report Options Strip (hidden when printing) */}
        <div className="bg-[#F8FAFC] border-b border-[#CBD9E6] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs no-print">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-[#123B63]">نطاق التقرير:</span>
            <button
              type="button"
              onClick={() => setScope('open_only')}
              className={`px-3 py-1 rounded border font-bold cursor-pointer ${
                scope === 'open_only'
                  ? 'bg-[#0E345A] text-white border-[#0E345A]'
                  : 'bg-white text-slate-700 border-[#CBD9E6] hover:bg-[#EAF1F8]'
              }`}
            >
              الأقساط المفتوحة فقط
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`px-3 py-1 rounded border font-bold cursor-pointer ${
                scope === 'all'
                  ? 'bg-[#0E345A] text-white border-[#0E345A]'
                  : 'bg-white text-slate-700 border-[#CBD9E6] hover:bg-[#EAF1F8]'
              }`}
            >
              جميع العملاء ({customers.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-slate-600">الترتيب:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as ReportSort)}
                className="bg-white border border-[#CBD9E6] rounded px-2 py-1 text-xs font-bold text-[#123B63] outline-none cursor-pointer"
              >
                <option value="debt_desc">الأعلى مديونية</option>
                <option value="name_asc">الترتيب الأبجدي</option>
              </select>
            </div>

            <label className="inline-flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={includeDetails}
                onChange={(e) => setIncludeDetails(e.target.checked)}
                className="w-4 h-4 accent-[#2B629B]"
              />
              <span>تضمين تفاصيل الحركات لكل عميل</span>
            </label>
          </div>
        </div>

        {/* Scrollable Printable Report Preview */}
        <div className="report-scroll-wrap flex-1 overflow-y-auto bg-slate-200 p-4 flex flex-col items-center">
          <div className="customers-report-print-area shrink-0 h-fit w-full max-w-[210mm] bg-white border border-slate-300 shadow-md p-6 space-y-5 text-slate-900">
            {/* Official A4 Report Header */}
            <div className="border-b-2 border-[#0E345A] pb-3 flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded bg-[#0E345A] text-white flex items-center justify-center text-base font-extrabold shrink-0">
                    ج
                  </div>
                  <div>
                    <h1 className="text-lg font-extrabold text-[#0E345A] leading-tight">
                      مكتبة الجمال — التقرير الشامل لحسابات العملاء والأقساط
                    </h1>
                    <p className="text-xs text-slate-600">
                      {scope === 'open_only'
                        ? 'بيان بالأقساط والحسابات المفتوحة المستحقة للتحصيل'
                        : 'بيان شامل بجميع حسابات العملاء (المفتوحة والمسددة)'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="border border-[#CBD9E6] rounded px-3 py-1.5 bg-slate-50 text-[11px] space-y-0.5 text-center">
                <div>
                  <span className="text-slate-500">تاريخ الطباعة: </span>
                  <span className="font-num font-bold text-slate-900">{printDate}</span>
                </div>
                <div>
                  <span className="text-slate-500">الوقت: </span>
                  <span className="font-num font-bold text-slate-900">{printTime}</span>
                </div>
              </div>
            </div>

            {/* Executive Summary KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="border border-slate-300 rounded px-3 py-2 text-center bg-slate-50">
                <div className="text-[11px] text-slate-600 font-bold">
                  عدد العملاء بالتقرير
                </div>
                <div className="text-base font-extrabold text-[#0E345A] font-num">
                  {reportRows.length}
                </div>
                <div className="text-[10px] text-slate-500 font-num">
                  مفتوح: {totals.openCount} · حركات: {totals.txCount}
                </div>
              </div>

              <div className="border border-slate-300 rounded px-3 py-2 text-center bg-slate-50">
                <div className="text-[11px] text-slate-600 font-bold">
                  إجمالي المشتريات الآجلة
                </div>
                <div className="text-base font-extrabold text-[#0E345A] font-num">
                  {formatMoney(totals.sales)} ج.م
                </div>
              </div>

              <div className="border border-emerald-300 rounded px-3 py-2 text-center bg-emerald-50">
                <div className="text-[11px] text-emerald-800 font-bold">
                  إجمالي التحصيلات المسددة
                </div>
                <div className="text-base font-extrabold text-emerald-700 font-num">
                  {formatMoney(totals.paid)} ج.م
                </div>
              </div>

              <div className="border border-[#0E345A] rounded px-3 py-2 text-center bg-[#0E345A] text-white">
                <div className="text-[11px] text-sky-200 font-bold">
                  إجمالي المتبقي المستحق
                </div>
                <div className="text-base font-extrabold font-num text-white">
                  {formatMoney(totals.remaining)} ج.م
                </div>
              </div>
            </div>

            {/* Summary Table */}
            <div className="space-y-1.5">
              <div className="text-xs font-extrabold text-[#0E345A] border-r-4 border-[#0E345A] pr-2">
                ملخص أرصدة العملاء ({reportRows.length} عميل)
              </div>
              <table className="receipt-table w-full text-[11px] border-collapse border border-slate-400">
                <thead>
                  <tr className="bg-[#0E345A] text-white">
                    <th className="py-1.5 px-1.5 border border-slate-400 w-8 text-center">م</th>
                    <th className="py-1.5 px-2 border border-slate-400 text-center">اسم العميل</th>
                    <th className="py-1.5 px-2 border border-slate-400 w-24 text-center">الهاتف</th>
                    <th className="py-1.5 px-1.5 border border-slate-400 w-20 text-center">آخر حركة</th>
                    <th className="py-1.5 px-2 border border-slate-400 w-24 text-center">إجمالي الآجل</th>
                    <th className="py-1.5 px-2 border border-slate-400 w-24 text-center">إجمالي السداد</th>
                    <th className="py-1.5 px-2 border border-slate-400 w-24 text-center">المتبقي</th>
                    <th className="py-1.5 px-2 border border-slate-400 w-20 text-center">الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  {reportRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-8 text-center text-slate-500 text-xs"
                      >
                        لا توجد حسابات عملاء مطابقة لنطاق التقرير المحدد.
                      </td>
                    </tr>
                  ) : (
                    reportRows.map((c, idx) => {
                      const isOpen = c.remaining > 0.009;
                      return (
                        <tr
                          key={c.id}
                          className={idx % 2 === 1 ? 'bg-slate-50' : 'bg-white'}
                        >
                          <td className="py-1.5 px-1.5 border border-slate-300 text-center font-num">
                            {idx + 1}
                          </td>
                          <td className="py-1.5 px-2 border border-slate-300 text-center font-bold text-slate-900">
                            {c.name}
                          </td>
                          <td className="py-1.5 px-2 border border-slate-300 text-center font-num text-slate-700">
                            {c.phone || '-'}
                          </td>
                          <td className="py-1.5 px-1.5 border border-slate-300 text-center font-num text-slate-600">
                            {c.lastTxDate || '-'}
                          </td>
                          <td className="py-1.5 px-2 border border-slate-300 text-center font-num text-slate-900">
                            {formatMoney(c.totalSales)}
                          </td>
                          <td className="py-1.5 px-2 border border-slate-300 text-center font-num text-emerald-700 font-bold">
                            {formatMoney(c.totalPaid)}
                          </td>
                          <td
                            className={`py-1.5 px-2 border border-slate-300 text-center font-num font-extrabold ${
                              isOpen ? 'text-rose-700' : 'text-emerald-700'
                            }`}
                          >
                            {formatMoney(c.remaining)}
                          </td>
                          <td className="py-1.5 px-2 border border-slate-300 text-center font-bold">
                            <span
                              className={
                                isOpen ? 'text-rose-700' : 'text-emerald-700'
                              }
                            >
                              {isOpen ? 'قسط مفتوح' : 'مسدد'}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
                {reportRows.length > 0 && (
                  <tfoot>
                    <tr className="bg-slate-100 font-extrabold text-slate-900">
                      <td
                        colSpan={4}
                        className="py-2 px-2 border border-slate-400 text-center"
                      >
                        الإجمالي الكلي ({reportRows.length} عميل)
                      </td>
                      <td className="py-2 px-2 border border-slate-400 text-center font-num">
                        {formatMoney(totals.sales)}
                      </td>
                      <td className="py-2 px-2 border border-slate-400 text-center font-num text-emerald-700">
                        {formatMoney(totals.paid)}
                      </td>
                      <td className="py-2 px-2 border border-slate-400 text-center font-num text-rose-700">
                        {formatMoney(totals.remaining)}
                      </td>
                      <td className="py-2 px-2 border border-slate-400 text-center">
                        ج.م
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>

            {/* Optional Itemized Ledger Details per Customer */}
            {includeDetails && reportRows.some((r) => r.txs.length > 0) && (
              <div className="space-y-3 pt-2 border-t-2 border-dashed border-slate-300">
                <div className="text-xs font-extrabold text-[#0E345A] border-r-4 border-[#0E345A] pr-2">
                  تفاصيل الحركات والأقساط لكل عميل
                </div>

                {reportRows
                  .filter((r) => r.txs.length > 0)
                  .map((c) => (
                    <div
                      key={`det_${c.id}`}
                      className="report-customer-block border border-slate-300 rounded overflow-hidden"
                    >
                      <div className="bg-slate-100 border-b border-slate-300 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-[#0E345A]">
                            {c.name}
                          </span>
                          {c.phone && (
                            <span className="font-num text-slate-600">
                              ({c.phone})
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 font-num">
                          <span className="text-slate-600">
                            آجل: <strong>{formatMoney(c.totalSales)}</strong>
                          </span>
                          <span className="text-emerald-700">
                            مدفوع: <strong>{formatMoney(c.totalPaid)}</strong>
                          </span>
                          <span
                            className={`font-extrabold ${
                              c.remaining > 0.009
                                ? 'text-rose-700'
                                : 'text-emerald-700'
                            }`}
                          >
                            متبقي: {formatMoney(c.remaining)} ج.م
                          </span>
                        </div>
                      </div>

                      <table className="receipt-table w-full text-[10px] border-collapse">
                        <thead>
                          <tr className="bg-slate-50 text-slate-700 border-b border-slate-300">
                            <th className="py-1 px-2 border-l border-slate-200 w-24 text-center">
                              التاريخ
                            </th>
                            <th className="py-1 px-2 border-l border-slate-200 w-24 text-center">
                              نوع الحركة
                            </th>
                            <th className="py-1 px-2 border-l border-slate-200 text-center">
                              البيان / التفاصيل
                            </th>
                            <th className="py-1 px-2 w-24 text-center">المبلغ (ج.م)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {c.txs.map((tx, tidx) => {
                            const isSale = tx.transType === 'sale';
                            return (
                              <tr
                                key={tx.id}
                                className={`border-b border-slate-200 ${
                                  tidx % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'
                                }`}
                              >
                                <td className="py-1 px-2 border-l border-slate-200 text-center font-num">
                                  {tx.transDate}
                                </td>
                                <td
                                  className={`py-1 px-2 border-l border-slate-200 text-center font-bold ${
                                    isSale ? 'text-rose-700' : 'text-emerald-700'
                                  }`}
                                >
                                  {isSale ? 'مشتريات آجلة' : 'دفعة سداد'}
                                </td>
                                <td className="py-1 px-2 border-l border-slate-200 text-center text-slate-700">
                                  {tx.description || '-'}
                                </td>
                                <td
                                  className={`py-1 px-2 text-center font-num font-bold ${
                                    isSale ? 'text-rose-700' : 'text-emerald-700'
                                  }`}
                                >
                                  {formatMoney(tx.amount)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ))}
              </div>
            )}

            {/* Official Signature Footer */}
            <div className="pt-4 border-t border-slate-300 space-y-3 report-signatures">
              <div className="grid grid-cols-2 gap-12 text-center text-xs text-slate-700 pt-2">
                <div className="space-y-6">
                  <div className="font-bold">توقيع المسؤول / المحاسب</div>
                  <div className="border-t border-slate-400 mx-8" />
                </div>
                <div className="space-y-6">
                  <div className="font-bold">اعتماد إدارة المكتبة</div>
                  <div className="border-t border-slate-400 mx-8" />
                </div>
              </div>
              <div className="text-center text-[10px] text-slate-500">
                تم إعداد هذا التقرير آلياً من نظام مكتبة الجمال لإدارة المبيعات والحسابات
              </div>
            </div>
          </div>
        </div>

        {/* Footer Action Bar */}
        <div className="px-4 py-3 bg-[#F8FAFC] border-t border-[#CBD9E6] flex flex-wrap items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#123B63] hover:bg-[#0E345A] text-white text-xs font-bold rounded cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة التقرير الشامل (A4)</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#CBD9E6] hover:bg-[#EAF1F8] text-[#123B63] text-xs font-bold rounded cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
              <span>تصدير Excel</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 border border-[#CBD9E6] bg-white text-slate-700 text-xs font-bold rounded cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
}
