import React, { useState, useMemo } from 'react';
import {
  Plus,
  CheckCircle2,
  FileText,
  Edit3,
  Save,
  RotateCcw,
  Search,
  FileSpreadsheet,
} from 'lucide-react';
import type { SupplierRecord, SupplierTransaction } from '../../types/erp';
import { todayISO, formatMoney } from '../../lib/erpService';
import { exportRowsToCsv } from '../../lib/csvExport';
import { StatementModal, type StatementRow } from '../StatementModal';

interface SuppliersPageProps {
  suppliers: SupplierRecord[];
  transactions: SupplierTransaction[];
  onCreateSupplier: (name: string, category: string, phone: string) => void;
  onUpdateSupplier: (
    id: string,
    name: string,
    category: string,
    phone: string
  ) => void;
  onAddSupplierTx: (
    supplierId: string,
    transType: 'invoice' | 'payment',
    amount: number,
    desc: string,
    date: string
  ) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onOpenSearch: () => void;
}

export function SuppliersPage({
  suppliers,
  transactions,
  onCreateSupplier,
  onUpdateSupplier,
  onAddSupplierTx,
  onNotify,
  onOpenSearch,
}: SuppliersPageProps) {
  const [supName, setSupName] = useState('');
  const [supCategory, setSupCategory] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [editingSupId, setEditingSupId] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [transType, setTransType] = useState<'invoice' | 'payment'>('invoice');
  const [txAmount, setTxAmount] = useState('');
  const [txDesc, setTxDesc] = useState('');
  const [txDate, setTxDate] = useState(todayISO());
  const [searchText, setSearchText] = useState('');

  const [statementSupplierId, setStatementSupplierId] = useState<string | null>(null);

  const rows = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return suppliers
      .map((s) => {
        let totalInvoices = 0;
        let totalPaid = 0;
        for (const tx of transactions) {
          if (tx.supplierId === s.id) {
            if (tx.transType === 'invoice') totalInvoices += tx.amount;
            else totalPaid += tx.amount;
          }
        }
        return {
          ...s,
          totalInvoices,
          totalPaid,
          remaining: totalInvoices - totalPaid,
        };
      })
      .filter(
        (s) =>
          !q ||
          s.name.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q)
      )
      .sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  }, [suppliers, transactions, searchText]);

  const totals = useMemo(() => {
    return rows.reduce(
      (acc, r) => ({
        invoices: acc.invoices + r.totalInvoices,
        paid: acc.paid + r.totalPaid,
        remaining: acc.remaining + r.remaining,
      }),
      { invoices: 0, paid: 0, remaining: 0 }
    );
  }, [rows]);

  const selectedSupplier = useMemo(
    () => rows.find((r) => r.id === selectedId) || null,
    [rows, selectedId]
  );

  const statementData = useMemo(() => {
    if (!statementSupplierId) return null;
    const sup = rows.find((r) => r.id === statementSupplierId);
    if (!sup) return null;
    const txs: StatementRow[] = transactions
      .filter((t) => t.supplierId === statementSupplierId)
      .sort((a, b) => (a.transDate < b.transDate ? 1 : -1))
      .map((t) => ({
        id: t.id,
        date: t.transDate,
        typeLabel: t.transType === 'invoice' ? 'فاتورة بضاعة' : 'دفعة سداد',
        isDebit: t.transType === 'invoice',
        description: t.description,
        amount: t.amount,
      }));
    return { sup, txs };
  }, [statementSupplierId, rows, transactions]);

  function handleSaveSupplier(e: React.FormEvent) {
    e.preventDefault();
    const name = supName.trim();
    if (!name) {
      onNotify('يرجى إدخال اسم المورد أو التاجر.', 'error');
      return;
    }

    const dup = suppliers.find(
      (s) =>
        s.name.trim().toLowerCase() === name.toLowerCase() &&
        s.id !== editingSupId
    );
    if (dup) {
      onNotify('هذا المورد مسجل بالفعل.', 'error');
      return;
    }

    if (editingSupId) {
      onUpdateSupplier(editingSupId, name, supCategory, supPhone);
      onNotify('تم تحديث بيانات المورد.');
      setEditingSupId(null);
    } else {
      onCreateSupplier(name, supCategory, supPhone);
      onNotify('تمت إضافة المورد بنجاح.');
    }
    setSupName('');
    setSupCategory('');
    setSupPhone('');
  }

  function handleSaveTransaction(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSupplier) {
      onNotify('يرجى تحديد المورد من الجدول أولاً.', 'error');
      return;
    }
    const amt = Number(txAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      onNotify('يرجى إدخال مبلغ صحيح.', 'error');
      return;
    }

    onAddSupplierTx(selectedSupplier.id, transType, amt, txDesc, txDate);
    setTxAmount('');
    setTxDesc('');
    onNotify(`تم تسجيل الحركة في حساب المورد (${selectedSupplier.name}).`);
  }

  function handleStartEdit() {
    if (!selectedSupplier) {
      onNotify('حدد مورداً من الجدول لتعديل بياناته.', 'error');
      return;
    }
    setEditingSupId(selectedSupplier.id);
    setSupName(selectedSupplier.name);
    setSupCategory(selectedSupplier.category);
    setSupPhone(selectedSupplier.phone);
  }

  function handleExportCsv() {
    exportRowsToCsv(
      `حسابات_الموردين_${todayISO()}`,
      ['اسم المورد', 'التخصص', 'إجمالي البضاعة المستلمة', 'إجمالي المسدد', 'المتبقي للمورد'],
      rows.map((r) => [
        r.name,
        r.category || '-',
        r.totalInvoices,
        r.totalPaid,
        r.remaining,
      ])
    );
    onNotify('تم تصدير حسابات الموردين إلى Excel CSV.');
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="space-y-2.5">
        <form
          onSubmit={handleSaveSupplier}
          className="bg-[#F8FAFC] border border-[#E3EDF6] rounded p-3 flex flex-wrap items-center gap-2"
        >
          <span className="text-xs font-bold text-[#123B63] whitespace-nowrap">
            {editingSupId ? 'تعديل المورد:' : 'مورد جديد:'}
          </span>
          <input
            type="text"
            value={supName}
            onChange={(e) => setSupName(e.target.value)}
            placeholder="اسم المورد / التاجر..."
            className="flex-1 min-w-[160px] bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2.5 py-1.5 text-xs outline-none"
          />
          <input
            type="text"
            value={supCategory}
            onChange={(e) => setSupCategory(e.target.value)}
            placeholder="التخصص (مثال: ملابس داخلية، أدوات مدرسية...)"
            className="flex-1 min-w-[180px] bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2.5 py-1.5 text-xs outline-none"
          />
          <input
            type="text"
            value={supPhone}
            onChange={(e) => setSupPhone(e.target.value)}
            placeholder="الهاتف (اختياري)"
            className="w-32 bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2.5 py-1.5 text-xs font-num outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-[#123B63] text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            {editingSupId ? (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>حفظ</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة مورد</span>
              </>
            )}
          </button>
        </form>

        <form
          onSubmit={handleSaveTransaction}
          className="bg-[#F8FAFC] border border-[#E3EDF6] rounded p-3 flex flex-wrap items-center gap-2"
        >
          <span className="text-xs font-bold text-[#123B63] whitespace-nowrap">
            حركة للمورد {selectedSupplier ? `(${selectedSupplier.name})` : '(اختر من الجدول)'}:
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setTransType('invoice')}
              className={`px-2.5 py-1.5 text-xs font-bold rounded border transition-colors whitespace-nowrap cursor-pointer ${
                transType === 'invoice'
                  ? 'bg-[#2B629B] text-white border-[#2B629B]'
                  : 'bg-white text-slate-700 border-[#CBD9E6]'
              }`}
            >
              فاتورة بضاعة مستلمة
            </button>
            <button
              type="button"
              onClick={() => setTransType('payment')}
              className={`px-2.5 py-1.5 text-xs font-bold rounded border transition-colors whitespace-nowrap cursor-pointer ${
                transType === 'payment'
                  ? 'bg-[#2B629B] text-white border-[#2B629B]'
                  : 'bg-white text-slate-700 border-[#CBD9E6]'
              }`}
            >
              دفعة سداد للمورد
            </button>
          </div>
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={txAmount}
            onChange={(e) => setTxAmount(e.target.value)}
            placeholder="المبلغ (ج.م)"
            className="w-28 bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2.5 py-1.5 text-xs font-num outline-none"
          />
          <input
            type="text"
            value={txDesc}
            onChange={(e) => setTxDesc(e.target.value)}
            placeholder="البيان / رقم الفاتورة..."
            className="flex-1 min-w-[140px] bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2.5 py-1.5 text-xs outline-none"
          />
          <input
            type="date"
            value={txDate}
            onChange={(e) => setTxDate(e.target.value)}
            className="bg-[#EAF1F8] border border-[#CBD9E6] rounded px-2 py-1.5 text-xs font-num outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded bg-[#123B63] hover:bg-[#0E345A] text-white text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>حفظ الحركة</span>
          </button>
        </form>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="بحث باسم المورد أو التخصص..."
            className="w-full bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded pr-8 pl-2.5 py-1.5 text-xs outline-none"
          />
        </div>
        <span className="text-xs text-slate-500">
          اضغط مرتين على المورد لعرض كشف الحساب التفصيلي
        </span>
      </div>

      {/* Suppliers Table */}
      <div className="border border-[#CBD9E6] rounded overflow-x-auto bg-white">
        <table className="w-full text-xs border-collapse min-w-[700px]">
          <thead>
            <tr className="bg-[#E3EDF6] text-[#123B63] border-b-2 border-[#B9CEE3]">
              <th className="py-2 px-2.5 text-center font-bold border-l border-[#CBD9E6] w-10">
                م
              </th>
              <th className="py-2 px-3 text-right font-bold border-l border-[#CBD9E6]">
                اسم المورد
              </th>
              <th className="py-2 px-3 text-right font-bold border-l border-[#CBD9E6] w-44">
                التخصص
              </th>
              <th className="py-2 px-3 text-left font-bold border-l border-[#CBD9E6] w-36">
                إجمالي البضاعة المستلمة
              </th>
              <th className="py-2 px-3 text-left font-bold border-l border-[#CBD9E6] w-32">
                إجمالي المسدد له
              </th>
              <th className="py-2 px-3 text-left font-bold w-36">
                المتبقي للمورد
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="py-10 text-center text-slate-500 text-xs"
                >
                  لا يوجد موردون مسجلون حالياً.
                </td>
              </tr>
            ) : (
              rows.map((s, idx) => {
                const isSelected = selectedId === s.id;
                return (
                  <tr
                    key={s.id}
                    onClick={() => setSelectedId(s.id)}
                    onDoubleClick={() => setStatementSupplierId(s.id)}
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
                      {s.name}
                    </td>
                    <td className="py-2 px-3 text-slate-600 border-l border-[#E6EEF6]">
                      {s.category || '-'}
                    </td>
                    <td className="py-2 px-3 text-left font-num border-l border-[#E6EEF6]">
                      {formatMoney(s.totalInvoices)}
                    </td>
                    <td className="py-2 px-3 text-left font-num text-emerald-700 border-l border-[#E6EEF6]">
                      {formatMoney(s.totalPaid)}
                    </td>
                    <td
                      className={`py-2 px-3 text-left font-bold font-num ${
                        s.remaining > 0 ? 'text-rose-700' : 'text-emerald-700'
                      }`}
                    >
                      {formatMoney(s.remaining)} ج.م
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
          <div className="text-[11px] text-slate-600">عدد الموردين</div>
          <div className="text-base font-bold text-[#123B63] font-num">
            {rows.length} مورد
          </div>
        </div>
        <div className="bg-[#EAF1F8] border border-[#CBD9E6] rounded px-3 py-2">
          <div className="text-[11px] text-slate-600">إجمالي البضاعة المستلمة</div>
          <div className="text-base font-bold text-[#123B63] font-num">
            {formatMoney(totals.invoices)} ج.م
          </div>
        </div>
        <div className="bg-[#EAF1F8] border border-[#CBD9E6] rounded px-3 py-2">
          <div className="text-[11px] text-slate-600">إجمالي المدفوع للموردين</div>
          <div className="text-base font-bold text-emerald-700 font-num">
            {formatMoney(totals.paid)} ج.م
          </div>
        </div>
        <div className="bg-[#0E345A] text-white rounded px-3 py-2">
          <div className="text-[11px] text-[#B7D2EB]">
            إجمالي المبالغ المستحقة للموردين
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
            <span>تعديل المورد</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingSupId(null);
              setSupName('');
              setSupCategory('');
              setSupPhone('');
              setTxAmount('');
              setTxDesc('');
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
            onClick={() => {
              if (!selectedSupplier) {
                onNotify('حدد مورداً من الجدول لعرض كشف حسابه.', 'error');
                return;
              }
              setStatementSupplierId(selectedSupplier.id);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded bg-[#123B63] hover:bg-[#0E345A] text-white text-xs font-bold cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>كشف حساب المورد المحدد</span>
          </button>
        </div>
      </div>

      {statementData && (
        <StatementModal
          title={`كشف حساب المورد: ${statementData.sup.name}`}
          subtitle={statementData.sup.category || 'حساب مورد'}
          rows={statementData.txs}
          totalDebit={statementData.sup.totalInvoices}
          totalCredit={statementData.sup.totalPaid}
          balance={statementData.sup.remaining}
          onClose={() => setStatementSupplierId(null)}
        />
      )}
    </div>
  );
}
