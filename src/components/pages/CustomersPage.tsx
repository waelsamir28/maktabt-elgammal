import React, { useState, useMemo } from 'react';
import {
  UserPlus,
  CheckCircle2,
  FileText,
  Edit3,
  Save,
  RotateCcw,
  Search,
  MessageCircle,
  FileSpreadsheet,
  Printer,
} from 'lucide-react';
import type { CustomerRecord, CustomerTransaction } from '../../types/erp';
import { todayISO, formatMoney } from '../../lib/erpService';
import { exportRowsToCsv } from '../../lib/csvExport';
import { StatementModal, type StatementRow } from '../StatementModal';
import { WhatsAppModal } from '../WhatsAppModal';
import { CustomersReportModal } from '../CustomersReportModal';

interface CustomersPageProps {
  customers: CustomerRecord[];
  transactions: CustomerTransaction[];
  onCreateCustomer: (name: string, phone: string) => void;
  onUpdateCustomer: (id: string, name: string, phone: string) => void;
  onAddPayment: (
    customerId: string,
    amount: number,
    note: string,
    date: string
  ) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onOpenSearch: () => void;
}

export function CustomersPage({
  customers,
  transactions,
  onCreateCustomer,
  onUpdateCustomer,
  onAddPayment,
  onNotify,
  onOpenSearch,
}: CustomersPageProps) {
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [editingCustomerId, setEditingCustomerId] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payNote, setPayNote] = useState('');
  const [payDate, setPayDate] = useState(todayISO());
  const [searchText, setSearchText] = useState('');

  const [statementCustomerId, setStatementCustomerId] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [whatsappTarget, setWhatsappTarget] = useState<{
    name: string;
    phone: string;
    remaining: number;
  } | null>(null);

  const rows = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return customers
      .map((c) => {
        let totalSales = 0;
        let totalPaid = 0;
        for (const tx of transactions) {
          if (tx.customerId === c.id) {
            if (tx.transType === 'sale') totalSales += tx.amount;
            else totalPaid += tx.amount;
          }
        }
        return {
          ...c,
          totalSales,
          totalPaid,
          remaining: totalSales - totalPaid,
        };
      })
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q)
      )
      .sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  }, [customers, transactions, searchText]);

  const totals = useMemo(() => {
    return rows.reduce(
      (acc, r) => ({
        sales: acc.sales + r.totalSales,
        paid: acc.paid + r.totalPaid,
        remaining: acc.remaining + r.remaining,
      }),
      { sales: 0, paid: 0, remaining: 0 }
    );
  }, [rows]);

  const selectedCustomer = useMemo(
    () => rows.find((r) => r.id === selectedId) || null,
    [rows, selectedId]
  );

  const statementData = useMemo(() => {
    if (!statementCustomerId) return null;
    const cust = rows.find((r) => r.id === statementCustomerId);
    if (!cust) return null;
    const txs: StatementRow[] = transactions
      .filter((t) => t.customerId === statementCustomerId)
      .sort((a, b) => (a.transDate < b.transDate ? 1 : -1))
      .map((t) => ({
        id: t.id,
        date: t.transDate,
        typeLabel: t.transType === 'sale' ? 'مشتريات آجلة' : 'دفعة سداد',
        isDebit: t.transType === 'sale',
        description: t.description,
        amount: t.amount,
      }));
    return { cust, txs };
  }, [statementCustomerId, rows, transactions]);

  function handleSaveCustomer(e: React.FormEvent) {
    e.preventDefault();
    const name = custName.trim();
    if (!name) {
      onNotify('يرجى إدخال اسم العميل.', 'error');
      return;
    }

    const duplicate = customers.find(
      (c) =>
        c.name.trim().toLowerCase() === name.toLowerCase() &&
        c.id !== editingCustomerId
    );
    if (duplicate) {
      onNotify('هذا العميل مسجل بالفعل.', 'error');
      return;
    }

    if (editingCustomerId) {
      onUpdateCustomer(editingCustomerId, name, custPhone);
      onNotify('تم تعديل بيانات العميل.');
      setEditingCustomerId(null);
    } else {
      onCreateCustomer(name, custPhone);
      onNotify('تمت إضافة العميل بنجاح.');
    }
    setCustName('');
    setCustPhone('');
  }

  function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCustomer) {
      onNotify('يرجى تحديد العميل من الجدول أولاً.', 'error');
      return;
    }
    const amt = Number(payAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      onNotify('يرجى إدخال مبلغ سداد صحيح.', 'error');
      return;
    }

    onAddPayment(
      selectedCustomer.id,
      amt,
      payNote || 'دفعة سداد قسط',
      payDate
    );
    setPayAmount('');
    setPayNote('');
    onNotify(`تم تسجيل دفعة سداد للعميل (${selectedCustomer.name}).`);
  }

  function handleStartEdit() {
    if (!selectedCustomer) {
      onNotify('حدد عميلاً من الجدول لتعديل بياناته.', 'error');
      return;
    }
    setEditingCustomerId(selectedCustomer.id);
    setCustName(selectedCustomer.name);
    setCustPhone(selectedCustomer.phone);
  }

  function handleExportCsv() {
    exportRowsToCsv(
      `حسابات_العملاء_${todayISO()}`,
      ['اسم العميل', 'الهاتف', 'إجمالي الآجل', 'إجمالي السداد', 'المتبقي'],
      rows.map((r) => [
        r.name,
        r.phone || '-',
        r.totalSales,
        r.totalPaid,
        r.remaining,
      ])
    );
    onNotify('تم تصدير حسابات العملاء إلى Excel CSV.');
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <form
          onSubmit={handleSaveCustomer}
          className="bg-[#F8FAFC] border border-[#E3EDF6] rounded p-3 space-y-2"
        >
          <div className="text-xs font-bold text-[#123B63]">
            {editingCustomerId ? 'تعديل بيانات العميل المحدد' : 'إضافة عميل جديد'}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={custName}
              onChange={(e) => setCustName(e.target.value)}
              placeholder="اسم العميل..."
              className="flex-1 min-w-[140px] bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2.5 py-1.5 text-xs outline-none"
            />
            <input
              type="text"
              value={custPhone}
              onChange={(e) => setCustPhone(e.target.value)}
              placeholder="رقم الهاتف (اختياري)"
              className="w-36 bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2.5 py-1.5 text-xs font-num outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-[#123B63] text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              {editingCustomerId ? (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>حفظ</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>إضافة عميل</span>
                </>
              )}
            </button>
          </div>
        </form>

        <form
          onSubmit={handleRecordPayment}
          className="bg-[#F8FAFC] border border-[#E3EDF6] rounded p-3 space-y-2"
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#123B63]">
              تسجيل دفعة سداد للعميل المحدد
            </span>
            <span className="text-slate-600">
              {selectedCustomer
                ? `المحدد: ${selectedCustomer.name}`
                : 'اختر عميلاً من الجدول'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              placeholder="المبلغ (ج.م)"
              className="w-28 bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2.5 py-1.5 text-xs font-num outline-none"
            />
            <input
              type="text"
              value={payNote}
              onChange={(e) => setPayNote(e.target.value)}
              placeholder="ملاحظة السداد..."
              className="flex-1 min-w-[120px] bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2.5 py-1.5 text-xs outline-none"
            />
            <input
              type="date"
              value={payDate}
              onChange={(e) => setPayDate(e.target.value)}
              className="bg-[#EAF1F8] border border-[#CBD9E6] rounded px-2 py-1.5 text-xs font-num outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#123B63] hover:bg-[#0E345A] text-white text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>تسجيل سداد</span>
            </button>
          </div>
        </form>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="بحث باسم العميل أو رقم الهاتف..."
            className="w-full bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded pr-8 pl-2.5 py-1.5 text-xs outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500 hidden sm:inline">
            اضغط مرتين على أي عميل لكشف الحساب
          </span>
          <button
            type="button"
            onClick={() => setReportOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#123B63] hover:bg-[#0E345A] text-white text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>طباعة تقرير شامل</span>
          </button>
        </div>
      </div>

      {/* Customers Data Grid */}
      <div className="border border-[#CBD9E6] rounded overflow-x-auto bg-white">
        <table className="w-full text-xs border-collapse min-w-[740px]">
          <thead>
            <tr className="bg-[#E3EDF6] text-[#123B63] border-b-2 border-[#B9CEE3]">
              <th className="py-2 px-2.5 text-center font-bold border-l border-[#CBD9E6] w-10">
                م
              </th>
              <th className="py-2 px-3 text-right font-bold border-l border-[#CBD9E6]">
                اسم العميل
              </th>
              <th className="py-2 px-3 text-right font-bold border-l border-[#CBD9E6] w-32">
                رقم الهاتف
              </th>
              <th className="py-2 px-3 text-left font-bold border-l border-[#CBD9E6] w-28">
                إجمالي الآجل
              </th>
              <th className="py-2 px-3 text-left font-bold border-l border-[#CBD9E6] w-28">
                إجمالي السداد
              </th>
              <th className="py-2 px-3 text-left font-bold border-l border-[#CBD9E6] w-32">
                المتبقي عليه
              </th>
              <th className="py-2 px-3 text-center font-bold w-28">
                تذكير واتساب
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="py-10 text-center text-slate-500 text-xs"
                >
                  لا يوجد عملاء مسجلون حالياً.
                </td>
              </tr>
            ) : (
              rows.map((c, idx) => {
                const isSelected = selectedId === c.id;
                return (
                  <tr
                    key={c.id}
                    onClick={() => setSelectedId(c.id)}
                    onDoubleClick={() => setStatementCustomerId(c.id)}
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
                      {c.name}
                    </td>
                    <td className="py-2 px-3 font-num text-slate-600 border-l border-[#E6EEF6]">
                      {c.phone || '-'}
                    </td>
                    <td className="py-2 px-3 text-left font-num border-l border-[#E6EEF6]">
                      {formatMoney(c.totalSales)}
                    </td>
                    <td className="py-2 px-3 text-left font-num text-emerald-700 border-l border-[#E6EEF6]">
                      {formatMoney(c.totalPaid)}
                    </td>
                    <td
                      className={`py-2 px-3 text-left font-bold font-num border-l border-[#E6EEF6] ${
                        c.remaining > 0 ? 'text-rose-700' : 'text-emerald-700'
                      }`}
                    >
                      {formatMoney(c.remaining)} ج.م
                    </td>
                    <td className="py-1.5 px-2 text-center">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setWhatsappTarget({
                            name: c.name,
                            phone: c.phone,
                            remaining: c.remaining,
                          });
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        <MessageCircle className="w-3 h-3" />
                        <span>واتساب</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="bg-[#EAF1F8] border border-[#CBD9E6] rounded px-3 py-2">
          <div className="text-[11px] text-slate-600">عدد العملاء</div>
          <div className="text-base font-bold text-[#123B63] font-num">
            {rows.length} عميل
          </div>
        </div>
        <div className="bg-[#EAF1F8] border border-[#CBD9E6] rounded px-3 py-2">
          <div className="text-[11px] text-slate-600">إجمالي المشتريات الآجلة</div>
          <div className="text-base font-bold text-[#123B63] font-num">
            {formatMoney(totals.sales)} ج.م
          </div>
        </div>
        <div className="bg-[#EAF1F8] border border-[#CBD9E6] rounded px-3 py-2">
          <div className="text-[11px] text-slate-600">إجمالي التحصيلات</div>
          <div className="text-base font-bold text-emerald-700 font-num">
            {formatMoney(totals.paid)} ج.م
          </div>
        </div>
        <div className="bg-[#0E345A] text-white rounded px-3 py-2">
          <div className="text-[11px] text-[#B7D2EB]">
            إجمالي الأقساط المستحقة
          </div>
          <div className="text-base font-bold font-num">
            {formatMoney(totals.remaining)} ج.م
          </div>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="pt-2 border-t border-[#CBD9E6] flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleStartEdit}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-[#123B63] text-xs font-bold cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>تعديل العميل</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingCustomerId(null);
              setCustName('');
              setCustPhone('');
              setPayAmount('');
              setPayNote('');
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
            onClick={() => setReportOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#123B63] bg-white hover:bg-[#EAF1F8] text-[#123B63] text-xs font-bold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>طباعة تقرير العملاء والأقساط</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (!selectedCustomer) {
                onNotify('حدد عميلاً من الجدول لعرض كشف حسابه.', 'error');
                return;
              }
              setStatementCustomerId(selectedCustomer.id);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded bg-[#123B63] hover:bg-[#0E345A] text-white text-xs font-bold cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>كشف حساب العميل المحدد</span>
          </button>
        </div>
      </div>

      {reportOpen && (
        <CustomersReportModal
          customers={customers}
          transactions={transactions}
          onNotify={onNotify}
          onClose={() => setReportOpen(false)}
        />
      )}

      {statementData && (
        <StatementModal
          title={`كشف حساب العميل: ${statementData.cust.name}`}
          subtitle={statementData.cust.phone || 'حساب قسط مفتوح'}
          rows={statementData.txs}
          totalDebit={statementData.cust.totalSales}
          totalCredit={statementData.cust.totalPaid}
          balance={statementData.cust.remaining}
          onClose={() => setStatementCustomerId(null)}
        />
      )}

      {whatsappTarget && (
        <WhatsAppModal
          customerName={whatsappTarget.name}
          phone={whatsappTarget.phone}
          remainingBalance={whatsappTarget.remaining}
          onClose={() => setWhatsappTarget(null)}
        />
      )}
    </div>
  );
}
