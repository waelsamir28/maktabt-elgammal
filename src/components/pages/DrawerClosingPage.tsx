import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  Calendar,
  Printer,
  FileSpreadsheet,
  Trash2,
} from 'lucide-react';
import type {
  SaleRecord,
  CustomerTransaction,
  ExpenseRecord,
  DrawerClosingRecord,
  UserRole,
} from '../../types/erp';
import { todayISO, formatMoney } from '../../lib/erpService';
import { exportRowsToCsv } from '../../lib/csvExport';

interface DrawerClosingPageProps {
  sales: SaleRecord[];
  customerTransactions: CustomerTransaction[];
  expenses: ExpenseRecord[];
  closings: DrawerClosingRecord[];
  cashierName: string;
  role: UserRole;
  onSaveClosing: (record: Omit<DrawerClosingRecord, 'id' | 'createdAtIso'>) => void;
  onDeleteClosing: (id: string) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function DrawerClosingPage({
  sales,
  customerTransactions,
  expenses,
  closings,
  cashierName,
  role,
  onSaveClosing,
  onDeleteClosing,
  onNotify,
}: DrawerClosingPageProps) {
  const [closeDate, setCloseDate] = useState(todayISO());
  const [actualCashInput, setActualCashInput] = useState('');
  const [notes, setNotes] = useState('');

  const dayNumbers = useMemo(() => {
    const cashSales = sales
      .filter((s) => s.saleDate === closeDate && s.paymentType === 'نقداً')
      .reduce((acc, s) => acc + s.totalPrice, 0);

    const customerCollections = customerTransactions
      .filter((tx) => tx.transType === 'payment' && tx.transDate === closeDate)
      .reduce((acc, tx) => acc + tx.amount, 0);

    const expensesTotal = expenses
      .filter((e) => e.expenseDate === closeDate)
      .reduce((acc, e) => acc + e.amount, 0);

    const expectedCash = cashSales + customerCollections - expensesTotal;

    return {
      cashSales,
      customerCollections,
      expensesTotal,
      expectedCash,
    };
  }, [sales, customerTransactions, expenses, closeDate]);

  const parsedActual = Number(actualCashInput);
  const hasActual = actualCashInput !== '' && Number.isFinite(parsedActual);
  const diff = hasActual ? parsedActual - dayNumbers.expectedCash : 0;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!hasActual || parsedActual < 0) {
      onNotify('يرجى إدخال المبلغ الفعلي المعدود في الدرج.', 'error');
      return;
    }

    onSaveClosing({
      closeDate,
      cashSales: dayNumbers.cashSales,
      customerCollections: dayNumbers.customerCollections,
      expensesTotal: dayNumbers.expensesTotal,
      expectedCash: dayNumbers.expectedCash,
      actualCash: parsedActual,
      difference: Number(diff.toFixed(2)),
      cashierName,
      notes: notes.trim(),
    });
    setActualCashInput('');
    setNotes('');
    onNotify(`تم حفظ تقفيل الدرج ليوم ${closeDate} بنجاح.`);
  }

  function handleExportCsv() {
    exportRowsToCsv(
      `تقفيل_الدرج_${todayISO()}`,
      [
        'التاريخ',
        'مبيعات الكاش',
        'تحصيلات الأقساط',
        'المصروفات',
        'المتوقع بالدرج',
        'الفعلي المعدود',
        'الفرق',
        'المسؤول',
        'ملاحظات',
      ],
      closings.map((c) => [
        c.closeDate,
        c.cashSales,
        c.customerCollections,
        c.expensesTotal,
        c.expectedCash,
        c.actualCash,
        c.difference,
        c.cashierName,
        c.notes || '-',
      ])
    );
    onNotify('تم تصدير سجل تقفيلات الدرج إلى Excel CSV.');
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Date Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E3EDF6]">
        <div className="flex items-center gap-2">
          <label className="text-xs font-bold text-[#1E3A5F]">
            تاريخ الوردية المراد تقفيلها:
          </label>
          <div className="relative flex items-center">
            <Calendar className="w-3.5 h-3.5 text-[#2B629B] absolute right-2.5 pointer-events-none" />
            <input
              type="date"
              value={closeDate}
              onChange={(e) => setCloseDate(e.target.value)}
              className="bg-[#EAF1F8] border border-[#CBD9E6] rounded pr-8 pl-2.5 py-1 text-xs font-num font-bold text-[#0E345A] outline-none"
            />
          </div>
        </div>
        <span className="text-xs text-slate-600">
          القائم بالجرد: <strong className="text-[#123B63]">{cashierName}</strong>
        </span>
      </div>

      {/* System Expected Breakdown */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="bg-[#EAF1F8] border border-[#CBD9E6] rounded px-3 py-2 text-center">
          <div className="text-[11px] text-slate-600 mb-1">مبيعات الكاش</div>
          <div className="bg-white border border-[#CBD9E6] rounded px-2 py-1 text-sm font-extrabold font-num text-[#123B63]">
            {formatMoney(dayNumbers.cashSales)} ج.م
          </div>
        </div>
        <div className="bg-[#EAF1F8] border border-[#CBD9E6] rounded px-3 py-2 text-center">
          <div className="text-[11px] text-slate-600 mb-1">تحصيلات الأقساط</div>
          <div className="bg-white border border-[#CBD9E6] rounded px-2 py-1 text-sm font-extrabold font-num text-emerald-700">
            + {formatMoney(dayNumbers.customerCollections)} ج.م
          </div>
        </div>
        <div className="bg-[#EAF1F8] border border-[#CBD9E6] rounded px-3 py-2 text-center">
          <div className="text-[11px] text-slate-600 mb-1">المصروفات اليومية</div>
          <div className="bg-white border border-[#CBD9E6] rounded px-2 py-1 text-sm font-extrabold font-num text-rose-700">
            - {formatMoney(dayNumbers.expensesTotal)} ج.م
          </div>
        </div>
        <div className="bg-[#0E345A] text-white rounded px-3 py-2">
          <div className="text-[11px] text-[#B7D2EB]">
            المتوقع وجوده في الدرج
          </div>
          <div className="text-base font-bold font-num">
            {formatMoney(dayNumbers.expectedCash)} ج.م
          </div>
        </div>
      </div>

      {/* Actual Count Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-[#F8FAFC] border border-[#E3EDF6] rounded p-3 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end"
      >
        <div className="md:col-span-3">
          <label className="block text-[11px] font-bold text-[#1E3A5F] mb-1">
            المبلغ الفعلي المعدود بالدرج (ج.م)
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={actualCashInput}
            onChange={(e) => setActualCashInput(e.target.value)}
            placeholder={formatMoney(dayNumbers.expectedCash)}
            className="w-full bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2.5 py-1.5 text-xs font-num font-bold text-[#123B63] outline-none"
          />
        </div>

        <div className="md:col-span-3">
          <div className="text-[11px] font-bold text-[#1E3A5F] mb-1">
            الفرق (العجز / الزيادة)
          </div>
          <div className="bg-white border border-[#CBD9E6] rounded px-2.5 py-1.5 text-xs font-num font-bold flex items-center justify-between">
            {!hasActual ? (
              <span className="text-slate-400">أدخل الجرد الفعلي</span>
            ) : diff === 0 ? (
              <span className="text-emerald-700">0.00 ج.م (متطابق)</span>
            ) : diff < 0 ? (
              <span className="text-rose-700">
                {formatMoney(diff)} ج.م (عجز)
              </span>
            ) : (
              <span className="text-[#2B629B]">
                +{formatMoney(diff)} ج.م (زيادة)
              </span>
            )}
          </div>
        </div>

        <div className="md:col-span-4">
          <label className="block text-[11px] font-bold text-[#1E3A5F] mb-1">
            ملاحظات الوردية
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="ملاحظة عن الجرد أو تسليم الوردية..."
            className="w-full bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2.5 py-1.5 text-xs outline-none"
          />
        </div>

        <div className="md:col-span-2">
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-[#123B63] hover:bg-[#0E345A] text-white text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>اعتماد وتقفيل</span>
          </button>
        </div>
      </form>

      {/* Closings History Table */}
      <div className="border border-[#CBD9E6] rounded overflow-x-auto bg-white">
        <table className="w-full text-xs border-collapse min-w-[760px]">
          <thead>
            <tr className="bg-[#E3EDF6] text-[#123B63] border-b-2 border-[#B9CEE3]">
              <th className="py-2 px-2.5 text-center font-bold border-l border-[#CBD9E6]">
                التاريخ
              </th>
              <th className="py-2 px-2.5 text-left font-bold border-l border-[#CBD9E6]">
                المتوقع
              </th>
              <th className="py-2 px-2.5 text-left font-bold border-l border-[#CBD9E6]">
                الفعلي
              </th>
              <th className="py-2 px-2.5 text-left font-bold border-l border-[#CBD9E6]">
                الفرق (الحالة)
              </th>
              <th className="py-2 px-3 text-right font-bold border-l border-[#CBD9E6]">
                المسؤول
              </th>
              <th className="py-2 px-3 text-right font-bold border-l border-[#CBD9E6]">
                ملاحظات
              </th>
              {role === 'manager' && (
                <th className="py-2 px-2 text-center font-bold w-16">حذف</th>
              )}
            </tr>
          </thead>
          <tbody>
            {closings.length === 0 ? (
              <tr>
                <td
                  colSpan={role === 'manager' ? 7 : 6}
                  className="py-10 text-center text-slate-500 text-xs"
                >
                  لم يتم تسجيل أي تقفيل درج حتى الآن.
                </td>
              </tr>
            ) : (
              closings.map((c, idx) => (
                <tr
                  key={c.id}
                  className={`border-b border-[#E6EEF6] ${
                    idx % 2 === 1 ? 'bg-[#F8FAFC]' : 'bg-white'
                  }`}
                >
                  <td className="py-2 px-2.5 text-center font-num font-bold text-[#123B63] border-l border-[#E6EEF6]">
                    {c.closeDate}
                  </td>
                  <td className="py-2 px-2.5 text-left font-num border-l border-[#E6EEF6]">
                    {formatMoney(c.expectedCash)}
                  </td>
                  <td className="py-2 px-2.5 text-left font-bold font-num border-l border-[#E6EEF6]">
                    {formatMoney(c.actualCash)}
                  </td>
                  <td className="py-2 px-2.5 text-left font-bold font-num border-l border-[#E6EEF6]">
                    {c.difference === 0 ? (
                      <span className="text-emerald-700">0.00 (متطابق)</span>
                    ) : c.difference < 0 ? (
                      <span className="text-rose-700">
                        {formatMoney(c.difference)} (عجز)
                      </span>
                    ) : (
                      <span className="text-[#2B629B]">
                        +{formatMoney(c.difference)} (زيادة)
                      </span>
                    )}
                  </td>
                  <td className="py-2 px-3 border-l border-[#E6EEF6]">
                    {c.cashierName}
                  </td>
                  <td className="py-2 px-3 text-slate-600 border-l border-[#E6EEF6]">
                    {c.notes || '-'}
                  </td>
                  {role === 'manager' && (
                    <td className="py-1.5 px-2 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteClosing(c.id);
                          onNotify('تم حذف سجل التقفيل.');
                        }}
                        className="p-1 rounded text-rose-700 hover:bg-rose-50 cursor-pointer"
                        title="حذف السجل"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Bottom Actions */}
      <div className="pt-2 border-t border-[#CBD9E6] flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-[#123B63] text-xs font-bold cursor-pointer"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
          <span>تصدير Excel</span>
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded bg-[#123B63] hover:bg-[#0E345A] text-white text-xs font-bold cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>طباعة سجل التقفيلات</span>
        </button>
      </div>
    </div>
  );
}
