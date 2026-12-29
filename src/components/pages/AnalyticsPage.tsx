import { useState, useMemo } from 'react';
import {
  BarChart3,
  TrendingUp,
  Award,
  PieChart,
  FileSpreadsheet,
  UserCheck,
  Calendar,
} from 'lucide-react';
import type { SaleRecord, ExpenseRecord, UserRole } from '../../types/erp';
import { todayISO, formatMoney } from '../../lib/erpService';
import { exportRowsToCsv } from '../../lib/csvExport';

interface AnalyticsPageProps {
  sales: SaleRecord[];
  expenses: ExpenseRecord[];
  role: UserRole;
  onNotify?: (msg: string, type?: 'success' | 'error') => void;
}

export function AnalyticsPage({
  sales,
  expenses,
  role,
  onNotify,
}: AnalyticsPageProps) {
  const [filterMode, setFilterMode] = useState<'month' | 'range'>('month');
  const [monthFilter, setMonthFilter] = useState(todayISO().slice(0, 7));
  const [fromDate, setFromDate] = useState(`${todayISO().slice(0, 7)}-01`);
  const [toDate, setToDate] = useState(todayISO());

  const analytics = useMemo(() => {
    const matchDate = (dt: string) =>
      filterMode === 'month'
        ? dt.startsWith(monthFilter)
        : dt >= fromDate && dt <= toDate;

    const periodSales = sales.filter((s) => matchDate(s.saleDate));
    const periodExpenses = expenses.filter((e) => matchDate(e.expenseDate));

    let totalSales = 0;
    let grossPositiveSales = 0;
    let returnsTotal = 0;
    let cashTotal = 0;
    let creditTotal = 0;
    let costTotal = 0;
    let totalDiscounts = 0;
    const seenInvoiceDiscounts = new Set<string>();
    const invoiceTotalsMap: Record<string, number> = {};

    const dailyMap: Record<string, { sales: number; expenses: number }> = {};
    const topItemsMap: Record<
      string,
      { name: string; qty: number; revenue: number }
    > = {};
    const catMap: Record<string, number> = {};
    const cashierMap: Record<
      string,
      { name: string; invoices: Set<string>; lines: number; total: number }
    > = {};

    for (const s of periodSales) {
      totalSales += s.totalPrice;
      if (s.isReturn || s.totalPrice < 0) {
        returnsTotal += Math.abs(s.totalPrice);
      } else {
        grossPositiveSales += s.totalPrice;
      }

      if (s.paymentType === 'نقداً') cashTotal += s.totalPrice;
      else creditTotal += s.totalPrice;

      costTotal += (s.isReturn ? -1 : 1) * s.estCost * s.qty;

      const invKey = s.invoiceNo || s.id;
      if (!s.isReturn && s.totalPrice > 0) {
        invoiceTotalsMap[invKey] = (invoiceTotalsMap[invKey] || 0) + s.totalPrice;
      }
      if (s.discountAmount && !seenInvoiceDiscounts.has(invKey)) {
        seenInvoiceDiscounts.add(invKey);
        totalDiscounts += s.discountAmount;
      }

      if (!dailyMap[s.saleDate]) {
        dailyMap[s.saleDate] = { sales: 0, expenses: 0 };
      }
      dailyMap[s.saleDate].sales += s.totalPrice;

      if (!s.isReturn) {
        const itemKey = s.itemName.trim();
        if (!topItemsMap[itemKey]) {
          topItemsMap[itemKey] = { name: itemKey, qty: 0, revenue: 0 };
        }
        topItemsMap[itemKey].qty += s.qty;
        topItemsMap[itemKey].revenue += s.totalPrice;

        const cat = s.category || 'مبيعات حرة / أخرى';
        catMap[cat] = (catMap[cat] || 0) + s.totalPrice;
      }

      const cashier = s.cashierName || 'مدير النظام';
      if (!cashierMap[cashier]) {
        cashierMap[cashier] = {
          name: cashier,
          invoices: new Set(),
          lines: 0,
          total: 0,
        };
      }
      cashierMap[cashier].invoices.add(invKey);
      cashierMap[cashier].lines += 1;
      cashierMap[cashier].total += s.totalPrice;
    }

    let totalExpenses = 0;
    for (const e of periodExpenses) {
      totalExpenses += e.amount;
      if (!dailyMap[e.expenseDate]) {
        dailyMap[e.expenseDate] = { sales: 0, expenses: 0 };
      }
      dailyMap[e.expenseDate].expenses += e.amount;
    }

    const dailySeries = Object.entries(dailyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([date, val]) => ({
        date: date.slice(5),
        sales: Math.max(0, val.sales),
        expenses: val.expenses,
      }));

    const maxDailyVal = Math.max(
      1,
      ...dailySeries.map((d) => Math.max(d.sales, d.expenses))
    );

    const topItems = Object.values(topItemsMap)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 8);

    const categories = Object.entries(catMap)
      .filter(([, rev]) => rev > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([name, revenue]) => ({
        name,
        revenue,
        pct:
          grossPositiveSales > 0
            ? Math.round((revenue / grossPositiveSales) * 100)
            : 0,
      }));

    const cashiers = Object.values(cashierMap)
      .map((c) => ({
        name: c.name,
        invoiceCount: c.invoices.size,
        linesCount: c.lines,
        total: c.total,
      }))
      .sort((a, b) => b.total - a.total);

    const invoiceCount = Object.keys(invoiceTotalsMap).length;
    const avgInvoice =
      invoiceCount > 0 ? grossPositiveSales / invoiceCount : 0;
    const netProfit = totalSales - costTotal - totalExpenses;
    const profitMarginPct =
      totalSales > 0 ? Math.round((netProfit / totalSales) * 100) : 0;
    const cashPct =
      totalSales > 0
        ? Math.max(0, Math.min(100, Math.round((cashTotal / totalSales) * 100)))
        : 0;

    return {
      totalSales,
      grossPositiveSales,
      returnsTotal,
      totalDiscounts,
      cashTotal,
      creditTotal,
      totalExpenses,
      netProfit,
      profitMarginPct,
      cashPct,
      dailySeries,
      maxDailyVal,
      topItems,
      categories,
      cashiers,
      invoiceCount,
      avgInvoice,
      txCount: periodSales.length,
    };
  }, [sales, expenses, filterMode, monthFilter, fromDate, toDate]);

  function handleExportReport() {
    const label =
      filterMode === 'month' ? monthFilter : `${fromDate}_إلى_${toDate}`;
    exportRowsToCsv(
      `التقرير_المالي_${label}`,
      ['البند', 'القيمة'],
      [
        ['صافي المبيعات', analytics.totalSales],
        ['إجمالي المرتجعات', analytics.returnsTotal],
        ['إجمالي الخصومات', analytics.totalDiscounts],
        ['مبيعات الكاش', analytics.cashTotal],
        ['مبيعات الآجل', analytics.creditTotal],
        ['المصروفات', analytics.totalExpenses],
        ...(role === 'manager'
          ? [
              ['صافي الربح', analytics.netProfit],
              ['هامش الربح %', `${analytics.profitMarginPct}%`],
            ]
          : []),
        ['عدد الفواتير', analytics.invoiceCount],
        ['متوسط قيمة الفاتورة', Number(analytics.avgInvoice.toFixed(2))],
      ]
    );
    onNotify?.('تم تصدير التقرير المالي إلى Excel CSV.');
  }

  return (
    <div className="flex flex-col gap-3.5">
      {/* Filter Mode & Period Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E3EDF6]">
        <div className="flex flex-wrap items-center gap-2">
          <BarChart3 className="w-4 h-4 text-[#2B629B]" />
          <div className="inline-flex rounded border border-[#CBD9E6] bg-[#F1F5F9] p-0.5">
            <button
              type="button"
              onClick={() => setFilterMode('month')}
              className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                filterMode === 'month'
                  ? 'bg-[#2B629B] text-white'
                  : 'text-slate-700'
              }`}
            >
              تقرير شهري
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('range')}
              className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                filterMode === 'range'
                  ? 'bg-[#2B629B] text-white'
                  : 'text-slate-700'
              }`}
            >
              فترة مخصصة
            </button>
          </div>

          {filterMode === 'month' ? (
            <input
              type="month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="bg-[#EAF1F8] border border-[#CBD9E6] rounded px-2.5 py-1 text-xs font-num font-bold text-[#0E345A] outline-none"
            />
          ) : (
            <div className="flex items-center gap-1.5 text-xs">
              <Calendar className="w-3.5 h-3.5 text-[#2B629B]" />
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="bg-[#EAF1F8] border border-[#CBD9E6] rounded px-2 py-1 text-xs font-num font-bold text-[#0E345A] outline-none"
              />
              <span className="text-slate-500">إلى</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="bg-[#EAF1F8] border border-[#CBD9E6] rounded px-2 py-1 text-xs font-num font-bold text-[#0E345A] outline-none"
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-600 font-num">
            الفواتير: <strong>{analytics.invoiceCount}</strong> · المتوسط:{' '}
            <strong>{formatMoney(analytics.avgInvoice)} ج.م</strong>
          </span>
          <button
            type="button"
            onClick={handleExportReport}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-[#123B63] text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
            <span>تصدير التقرير</span>
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="bg-[#EAF1F8] border border-[#CBD9E6] rounded px-3 py-2">
          <div className="text-[11px] text-slate-600">صافي المبيعات</div>
          <div className="text-base font-bold text-[#123B63] font-num">
            {formatMoney(analytics.totalSales)} ج.م
          </div>
          <div className="text-[10px] text-slate-500 font-num mt-0.5">
            {analytics.cashPct}% كاش · {100 - analytics.cashPct}% آجل
          </div>
        </div>
        <div className="bg-[#EAF1F8] border border-[#CBD9E6] rounded px-3 py-2">
          <div className="text-[11px] text-slate-600">المرتجعات والخصومات</div>
          <div className="text-sm font-bold text-amber-700 font-num">
            مرتجع: {formatMoney(analytics.returnsTotal)} · خصم:{' '}
            {formatMoney(analytics.totalDiscounts)}
          </div>
          <div className="text-[10px] text-slate-500 font-num mt-0.5">
            إجمالي البنود: {analytics.txCount}
          </div>
        </div>
        <div className="bg-[#EAF1F8] border border-[#CBD9E6] rounded px-3 py-2">
          <div className="text-[11px] text-slate-600">مصروفات الفترة</div>
          <div className="text-base font-bold text-rose-700 font-num">
            {formatMoney(analytics.totalExpenses)} ج.م
          </div>
        </div>
        <div className="bg-[#0E345A] text-white rounded px-3 py-2">
          <div className="text-[11px] text-[#B7D2EB]">
            صافي الربح (هامش الربح)
          </div>
          <div className="text-base font-bold font-num">
            {role === 'manager'
              ? `${formatMoney(analytics.netProfit)} ج.م (${analytics.profitMarginPct}%)`
              : 'مقيد للمدير'}
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-7 bg-[#F8FAFC] border border-[#CBD9E6] rounded p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#123B63]">
              <TrendingUp className="w-4 h-4 text-[#2B629B]" />
              <span>حركة المبيعات والمصروفات اليومية (آخر 14 يوم بالفترة)</span>
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 bg-[#2B629B] rounded-xs inline-block" />
                <span>مبيعات</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 bg-rose-500 rounded-xs inline-block" />
                <span>مصروفات</span>
              </span>
            </div>
          </div>

          {analytics.dailySeries.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-xs text-slate-500">
              لا توجد بيانات مبيعات أو مصروفات مسجلة في هذه الفترة بعد.
            </div>
          ) : (
            <div className="h-52 flex items-end gap-2 pt-4 border-b border-[#CBD9E6] pb-1 overflow-x-auto">
              {analytics.dailySeries.map((d) => {
                const salesH = Math.max(
                  4,
                  Math.round((d.sales / analytics.maxDailyVal) * 145)
                );
                const expH =
                  d.expenses > 0
                    ? Math.max(
                        4,
                        Math.round((d.expenses / analytics.maxDailyVal) * 145)
                      )
                    : 0;
                return (
                  <div
                    key={d.date}
                    className="flex-1 min-w-[34px] flex flex-col items-center gap-1"
                    title={`${d.date}: مبيعات ${formatMoney(
                      d.sales
                    )} | مصروفات ${formatMoney(d.expenses)}`}
                  >
                    <div className="w-full flex items-end justify-center gap-1 h-40">
                      <div
                        style={{ height: `${salesH}px` }}
                        className="w-3.5 bg-[#2B629B] rounded-t-xs transition-all"
                      />
                      {expH > 0 && (
                        <div
                          style={{ height: `${expH}px` }}
                          className="w-2.5 bg-rose-500 rounded-t-xs transition-all"
                        />
                      )}
                    </div>
                    <span className="text-[10px] font-num text-slate-600">
                      {d.date}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-[#F8FAFC] border border-[#CBD9E6] rounded p-3.5 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#123B63]">
            <PieChart className="w-4 h-4 text-[#2B629B]" />
            <span>توزيع المبيعات حسب المجموعة</span>
          </div>

          {analytics.categories.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              ستظهر نسب المجموعات بمجرد تسجيل مبيعات في هذه الفترة.
            </div>
          ) : (
            <div className="space-y-2.5">
              {analytics.categories.map((cat) => (
                <div key={cat.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">{cat.name}</span>
                    <span className="font-num text-[#123B63] font-bold">
                      {formatMoney(cat.revenue)} ج.م ({cat.pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-[#E3EDF6] rounded-full overflow-hidden">
                    <div
                      style={{ width: `${Math.max(4, cat.pct)}%` }}
                      className="h-full bg-[#2B629B] rounded-full"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Leaderboards: Top Items + Cashier Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-7 border border-[#CBD9E6] rounded overflow-hidden bg-white">
          <div className="bg-[#E3EDF6] text-[#123B63] px-3 py-2 text-xs font-bold flex items-center gap-1.5 border-b border-[#CBD9E6]">
            <Award className="w-4 h-4 text-amber-600" />
            <span>الأصناف الأكثر مبيعاً</span>
          </div>
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] text-slate-700 border-b border-[#E3EDF6]">
                <th className="py-1.5 px-3 text-center w-10 border-l border-[#E6EEF6]">
                  #
                </th>
                <th className="py-1.5 px-3 text-right border-l border-[#E6EEF6]">
                  الصنف / الخدمة
                </th>
                <th className="py-1.5 px-3 text-center w-24 border-l border-[#E6EEF6]">
                  الكمية
                </th>
                <th className="py-1.5 px-3 text-left w-32">الإيراد</th>
              </tr>
            </thead>
            <tbody>
              {analytics.topItems.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-slate-500">
                    لا توجد مبيعات في هذه الفترة.
                  </td>
                </tr>
              ) : (
                analytics.topItems.map((it, idx) => (
                  <tr
                    key={it.name}
                    className="border-b border-[#E6EEF6] hover:bg-[#EEF5FC]"
                  >
                    <td className="py-1.5 px-3 text-center font-num font-bold text-[#2B629B] border-l border-[#E6EEF6]">
                      {idx + 1}
                    </td>
                    <td className="py-1.5 px-3 font-bold text-slate-900 border-l border-[#E6EEF6]">
                      {it.name}
                    </td>
                    <td className="py-1.5 px-3 text-center font-num border-l border-[#E6EEF6]">
                      {it.qty}
                    </td>
                    <td className="py-1.5 px-3 text-left font-bold font-num text-[#123B63]">
                      {formatMoney(it.revenue)} ج.م
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-5 border border-[#CBD9E6] rounded overflow-hidden bg-white">
          <div className="bg-[#E3EDF6] text-[#123B63] px-3 py-2 text-xs font-bold flex items-center gap-1.5 border-b border-[#CBD9E6]">
            <UserCheck className="w-4 h-4 text-[#2B629B]" />
            <span>أداء الكاشيرين والمستخدمين</span>
          </div>
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] text-slate-700 border-b border-[#E3EDF6]">
                <th className="py-1.5 px-3 text-right border-l border-[#E6EEF6]">
                  الموظف
                </th>
                <th className="py-1.5 px-2.5 text-center w-20 border-l border-[#E6EEF6]">
                  الفواتير
                </th>
                <th className="py-1.5 px-3 text-left w-28">الصافي</th>
              </tr>
            </thead>
            <tbody>
              {analytics.cashiers.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-6 text-center text-slate-500">
                    لا توجد بيانات كاشيرين لهذه الفترة.
                  </td>
                </tr>
              ) : (
                analytics.cashiers.map((c) => (
                  <tr
                    key={c.name}
                    className="border-b border-[#E6EEF6] hover:bg-[#EEF5FC]"
                  >
                    <td className="py-1.5 px-3 font-bold text-slate-900 border-l border-[#E6EEF6]">
                      {c.name}
                    </td>
                    <td className="py-1.5 px-2.5 text-center font-num border-l border-[#E6EEF6]">
                      {c.invoiceCount}
                    </td>
                    <td className="py-1.5 px-3 text-left font-bold font-num text-[#123B63]">
                      {formatMoney(c.total)} ج.م
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
