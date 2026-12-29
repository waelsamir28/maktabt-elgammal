import React, { useState, useMemo } from 'react';
import {
  Plus,
  Trash2,
  Printer,
  Calendar,
  Search,
  RotateCcw,
  FileSpreadsheet,
} from 'lucide-react';
import type {
  SaleRecord,
  CustomerTransaction,
  ExpenseRecord,
  UserRole,
} from '../../types/erp';
import { todayISO, formatMoney } from '../../lib/erpService';
import { exportRowsToCsv } from '../../lib/csvExport';

interface ExpensesPageProps {
  sales: SaleRecord[];
  customerTransactions: CustomerTransaction[];
  expenses: ExpenseRecord[];
  role: UserRole;
  onCreateExpense: (reason: string, amount: number, expenseDate: string) => void;
  onDeleteExpense: (expenseId: string) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onOpenSearch: () => void;
}

export function ExpensesPage({
  sales,
  customerTransactions,
  expenses,
  role,
  onCreateExpense,
  onDeleteExpense,
  onNotify,
  onOpenSearch,
}: ExpensesPageProps) {
  const [fromDate, setFromDate] = useState(todayISO());
  const [toDate, setToDate] = useState(todayISO());
  const [reason, setReason] = useState('');
  const [amount, setAmount] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filteredExpenses = useMemo(() => {
    return expenses
      .filter((e) => e.expenseDate >= fromDate && e.expenseDate <= toDate)
      .sort((a, b) => (a.expenseDate < b.expenseDate ? 1 : -1));
  }, [expenses, fromDate, toDate]);

  const financialSummary = useMemo(() => {
    const totalExpenses = filteredExpenses.reduce((acc, e) => acc + e.amount, 0);

    let totalSales = 0;
    let cashSales = 0;
    let totalCost = 0;
    for (const s of sales) {
      if (s.saleDate >= fromDate && s.saleDate <= toDate) {
        totalSales += s.totalPrice;
        if (s.paymentType === 'نقداً') {
          cashSales += s.totalPrice;
        }
        totalCost += (s.isReturn ? -1 : 1) * s.estCost * s.qty;
      }
    }

    let customerPayments = 0;
    for (const tx of customerTransactions) {
      if (
        tx.transType === 'payment' &&
        tx.transDate >= fromDate &&
        tx.transDate <= toDate
      ) {
        customerPayments += tx.amount;
      }
    }

    const cashInDrawer = cashSales + customerPayments - totalExpenses;
    const netProfit = totalSales - totalCost - totalExpenses;

    return {
      totalSales,
      cashInDrawer,
      totalExpenses,
      netProfit,
      customerPayments,
    };
  }, [filteredExpenses, sales, customerTransactions, fromDate, toDate]);

  function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    const trimmedReason = reason.trim();
    const amt = Number(amount);
    if (!trimmedReason) {
      onNotify('يرجى كتابة بيان المصروف.', 'error');
      return;
    }
    if (!Number.isFinite(amt) || amt <= 0) {
      onNotify('يرجى إدخال مبلغ مصروف صحيح.', 'error');
      return;
    }

    onCreateExpense(trimmedReason, amt, toDate);
    setReason('');
    setAmount('');
    onNotify('تم تسجيل المصروف بنجاح.');
  }

  function handleDeleteExpense() {
    if (role !== 'manager') {
      onNotify('حذف المصروفات مقيد بصلاحية مدير النظام فقط.', 'error');
      return;
    }
    if (!selectedId) {
      onNotify('حدد مصروفاً من الجدول لحذفه.', 'error');
      return;
    }
    onDeleteExpense(selectedId);
    setSelectedId(null);
    onNotify('تم حذف المصروف المحدد.');
  }

  function handleExportCsv() {
    exportRowsToCsv(
      `المصروفات_${fromDate}_إلى_${toDate}`,
      ['م', 'بيان المصروف', 'المبلغ', 'التاريخ'],
      filteredExpenses.map((e, i) => [i + 1, e.reason, e.amount, e.expenseDate])
    );
    onNotify('تم تصدير جدول المصروفات إلى Excel CSV.');
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Date Range Filter Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-[#E3EDF6]">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <label className="text-xs font-bold text-[#1E3A5F]">من:</label>
            <div className="relative flex items-center">
              <Calendar className="w-3.5 h-3.5 text-[#2B629B] absolute right-2 pointer-events-none" />
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="bg-[#EAF1F8] border border-[#CBD9E6] rounded pr-7 pl-2 py-1 text-xs font-num font-bold text-[#0E345A] outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <label className="text-xs font-bold text-[#1E3A5F]">إلى:</label>
            <div className="relative flex items-center">
              <Calendar className="w-3.5 h-3.5 text-[#2B629B] absolute right-2 pointer-events-none" />
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="bg-[#EAF1F8] border border-[#CBD9E6] rounded pr-7 pl-2 py-1 text-xs font-num font-bold text-[#0E345A] outline-none"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              const t = todayISO();
              setFromDate(t);
              setToDate(t);
            }}
            className="px-2.5 py-1 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-[#123B63] text-xs font-bold cursor-pointer"
          >
            اليوم فقط
          </button>
          <button
            type="button"
            onClick={() => {
              const now = new Date();
              const start = `${now.getFullYear()}-${String(
                now.getMonth() + 1
              ).padStart(2, '0')}-01`;
              setFromDate(start);
              setToDate(todayISO());
            }}
            className="px-2.5 py-1 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-[#123B63] text-xs font-bold cursor-pointer"
          >
            هذا الشهر
          </button>
        </div>

        <div className="text-xs text-slate-600">
          تحصيلات أقساط الفترة:{' '}
          <span className="font-bold font-num text-emerald-700">
            {formatMoney(financialSummary.customerPayments)} ج.م
          </span>
        </div>
      </div>

      {/* Add Expense Form */}
      <form
        onSubmit={handleAddExpense}
        className="bg-[#F8FAFC] border border-[#E3EDF6] rounded p-3 flex flex-wrap items-center gap-2"
      >
        <label className="text-xs font-bold text-[#123B63] whitespace-nowrap">
          تسجيل مصروف من الدرج:
        </label>
        <input
          type="text"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="بيان المصروف (كهرباء، أكياس، مشروبات، مواصلات...)"
          className="flex-1 min-w-[200px] bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2.5 py-1.5 text-xs outline-none"
        />
        <input
          type="number"
          step="0.5"
          min="0.5"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="المبلغ (ج.م)"
          className="w-36 bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2.5 py-1.5 text-xs font-num font-bold text-[#123B63] outline-none"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded bg-[#123B63] hover:bg-[#0E345A] text-white text-xs font-bold whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>تسجيل مصروف</span>
        </button>
      </form>

      {/* Expenses Table */}
      <div className="border border-[#CBD9E6] rounded overflow-x-auto bg-white">
        <table className="w-full text-xs border-collapse min-w-[540px]">
          <thead>
            <tr className="bg-[#E3EDF6] text-[#123B63] border-b-2 border-[#B9CEE3]">
              <th className="py-2 px-2.5 text-center font-bold border-l border-[#CBD9E6] w-12">
                م
              </th>
              <th className="py-2 px-3 text-right font-bold border-l border-[#CBD9E6]">
                بيان المصروف
              </th>
              <th className="py-2 px-3 text-left font-bold border-l border-[#CBD9E6] w-36">
                المبلغ
              </th>
              <th className="py-2 px-3 text-center font-bold w-32">التاريخ</th>
            </tr>
          </thead>
          <tbody>
            {filteredExpenses.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="py-10 text-center text-slate-500 text-xs"
                >
                  لا توجد مصروفات مسجلة في الفترة من{' '}
                  <span className="font-num font-bold">{fromDate}</span> إلى{' '}
                  <span className="font-num font-bold">{toDate}</span>.
                </td>
              </tr>
            ) : (
              filteredExpenses.map((e, idx) => {
                const isSelected = selectedId === e.id;
                return (
                  <tr
                    key={e.id}
                    onClick={() => setSelectedId(isSelected ? null : e.id)}
                    className={`border-b border-[#E6EEF6] cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#DCEBFA] text-[#0E345A]'
                        : idx % 2 === 1
                        ? 'bg-[#F8FAFC] hover:bg-[#EEF5FC]'
                        : 'bg-white hover:bg-[#EEF5FC]'
                    }`}
                  >
                    <td className="py-2 px-2.5 text-center font-num text-slate-600 border-l border-[#E6EEF6]">
                      {idx + 1}
                    </td>
                    <td className="py-2 px-3 font-bold text-slate-900 border-l border-[#E6EEF6]">
                      {e.reason}
                    </td>
                    <td className="py-2 px-3 text-left font-bold font-num text-rose-700 border-l border-[#E6EEF6]">
                      {formatMoney(e.amount)} ج.م
                    </td>
                    <td className="py-2 px-3 text-center font-num text-slate-600">
                      {e.expenseDate}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Financial Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="bg-[#EAF1F8] border border-[#CBD9E6] rounded px-3 py-2">
          <div className="text-[11px] text-slate-600">
            إجمالي المبيعات (كاش + آجل)
          </div>
          <div className="text-base font-bold text-[#123B63] font-num">
            {formatMoney(financialSummary.totalSales)} ج.م
          </div>
        </div>
        <div className="bg-[#EAF1F8] border border-[#CBD9E6] rounded px-3 py-2">
          <div className="text-[11px] text-slate-600">
            المقبوضات النقدية في الدرج
          </div>
          <div className="text-base font-bold text-[#123B63] font-num">
            {formatMoney(financialSummary.cashInDrawer)} ج.م
          </div>
        </div>
        <div className="bg-[#EAF1F8] border border-[#CBD9E6] rounded px-3 py-2">
          <div className="text-[11px] text-slate-600">إجمالي المصروفات</div>
          <div className="text-base font-bold text-rose-700 font-num">
            {formatMoney(financialSummary.totalExpenses)} ج.م
          </div>
        </div>
        <div className="bg-[#0E345A] text-white rounded px-3 py-2">
          <div className="text-[11px] text-[#B7D2EB]">صافي الربح الفعلي</div>
          <div className="text-base font-bold font-num">
            {role === 'manager'
              ? `${formatMoney(financialSummary.netProfit)} ج.م`
              : 'مقيد لصلاحية المدير'}
          </div>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="pt-2 border-t border-[#CBD9E6] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {role === 'manager' && (
            <button
              type="button"
              onClick={handleDeleteExpense}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>حذف المصروف المحدد</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setReason('');
              setAmount('');
              setSelectedId(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-slate-700 text-xs font-bold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>تراجع</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenSearch}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-[#123B63] text-xs font-bold cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <span>بحث</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-[#123B63] text-xs font-bold cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
            <span>Excel</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded bg-[#123B63] hover:bg-[#0E345A] text-white text-xs font-bold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>طباعة التقرير المالي</span>
          </button>
        </div>
      </div>
    </div>
  );
}
