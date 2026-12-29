import React, { useState, useMemo, useRef } from 'react';
import {
  Plus,
  Check,
  Trash2,
  Printer,
  Edit3,
  Save,
  RotateCcw,
  Search,
  Sparkles,
  FileSpreadsheet,
} from 'lucide-react';
import type { ShortageRecord, SaleRecord, SupplierRecord } from '../../types/erp';
import { todayISO } from '../../lib/erpService';
import { exportRowsToCsv } from '../../lib/csvExport';

interface ShortagesPageProps {
  shortages: ShortageRecord[];
  sales: SaleRecord[];
  suppliers: SupplierRecord[];
  onCreateShortage: (
    itemName: string,
    notes: string,
    supplierGroup: string,
    addedDate: string
  ) => void;
  onUpdateShortage: (
    id: string,
    itemName: string,
    notes: string,
    supplierGroup: string,
    addedDate: string
  ) => void;
  onDeleteShortage: (id: string) => void;
  onClearAllShortages: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onOpenSearch: () => void;
}

export function ShortagesPage({
  shortages,
  sales,
  suppliers,
  onCreateShortage,
  onUpdateShortage,
  onDeleteShortage,
  onClearAllShortages,
  onNotify,
  onOpenSearch,
}: ShortagesPageProps) {
  const [itemName, setItemName] = useState('');
  const [notes, setNotes] = useState('');
  const [supplierGroup, setSupplierGroup] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterText, setFilterText] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const itemRef = useRef<HTMLInputElement>(null);

  const rows = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return shortages.filter(
      (s) =>
        !q ||
        s.itemName.toLowerCase().includes(q) ||
        s.notes.toLowerCase().includes(q) ||
        (s.supplierGroup || '').toLowerCase().includes(q)
    );
  }, [shortages, filterText]);

  // Suggestion #10: Smart shortages derived from frequently sold items not yet in shortages
  const smartSuggestions = useMemo(() => {
    const existingSet = new Set(
      shortages.map((s) => s.itemName.trim().toLowerCase())
    );
    const freqMap: Record<string, { name: string; count: number; category?: string }> = {};
    for (const s of sales) {
      const key = s.itemName.trim().toLowerCase();
      if (!key || existingSet.has(key)) continue;
      if (!freqMap[key]) {
        freqMap[key] = { name: s.itemName.trim(), count: 0, category: s.category };
      }
      freqMap[key].count += s.qty;
    }
    return Object.values(freqMap)
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [sales, shortages]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const name = itemName.trim();
    if (!name) {
      onNotify('يرجى كتابة اسم الصنف الناقص أولاً.', 'error');
      itemRef.current?.focus();
      return;
    }

    if (editingId) {
      onUpdateShortage(editingId, name, notes, supplierGroup, todayISO());
      onNotify('تم تعديل الصنف في كشف النواقص.');
      setEditingId(null);
    } else {
      onCreateShortage(name, notes, supplierGroup, todayISO());
      onNotify('تمت إضافة الصنف إلى كشف النواقص.');
    }
    setItemName('');
    setNotes('');
    setSupplierGroup('');
    itemRef.current?.focus();
  }

  function handleStartEdit() {
    if (!selectedId) {
      onNotify('حدد سطراً من الجدول لتعديله.', 'error');
      return;
    }
    const row = rows.find((r) => r.id === selectedId);
    if (!row) return;
    setEditingId(row.id);
    setItemName(row.itemName);
    setNotes(row.notes);
    setSupplierGroup(row.supplierGroup || '');
    itemRef.current?.focus();
  }

  function handleDeleteSelected() {
    if (!selectedId) {
      onNotify('حدد سطراً من الجدول لحذفه.', 'error');
      return;
    }
    onDeleteShortage(selectedId);
    if (editingId === selectedId) {
      setEditingId(null);
      setItemName('');
      setNotes('');
      setSupplierGroup('');
    }
    setSelectedId(null);
    onNotify('تم تسجيل شراء الصنف وحذفه من كشف النواقص.');
  }

  function handleClearAll() {
    if (shortages.length === 0) return;
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    onClearAllShortages();
    setConfirmClear(false);
    setSelectedId(null);
    onNotify('تم مسح جميع النواقص من الكشف.');
  }

  function handleExportCsv() {
    exportRowsToCsv(
      `كشف_النواقص_${todayISO()}`,
      ['رقم السطر', 'اسم الصنف المطلوب', 'المورد / المجموعة', 'الكمية / ملاحظات', 'تاريخ الإضافة'],
      rows.map((r, i) => [
        i + 1,
        r.itemName,
        r.supplierGroup || '-',
        r.notes || '-',
        r.addedDate,
      ])
    );
    onNotify('تم تصدير كشف النواقص إلى Excel CSV.');
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Smart Shortages Suggestions */}
      {smartSuggestions.length > 0 && (
        <div className="bg-[#F8FAFC] border border-[#CBD9E6] rounded px-3 py-2 flex flex-wrap items-center gap-1.5 no-print">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#123B63] ml-1">
            <Sparkles className="w-3.5 h-3.5 text-[#2B629B]" />
            <span>اقتراحات ذكية (الأكثر مبيعاً):</span>
          </span>
          {smartSuggestions.map((sg) => (
            <button
              key={sg.name}
              type="button"
              onClick={() => {
                onCreateShortage(
                  sg.name,
                  `مباع ${sg.count} مرة`,
                  sg.category || '',
                  todayISO()
                );
                onNotify(`تم نقل "${sg.name}" إلى كشف النواقص.`);
              }}
              className="px-2.5 py-1 rounded border border-[#CBD9E6] bg-white hover:bg-[#2B629B] hover:text-white text-[#123B63] text-[11px] font-bold transition-colors cursor-pointer"
            >
              + {sg.name} ({sg.count})
            </button>
          ))}
        </div>
      )}

      {/* Quick Entry Row */}
      <form
        onSubmit={handleSubmit}
        className="bg-[#F8FAFC] border border-[#E3EDF6] rounded p-3 flex flex-wrap items-center gap-2 no-print"
      >
        <label className="text-xs font-bold text-[#123B63] whitespace-nowrap">
          {editingId ? 'تعديل الصنف:' : 'الصنف الناقص:'}
        </label>
        <input
          ref={itemRef}
          type="text"
          value={itemName}
          onChange={(e) => setItemName(e.target.value)}
          placeholder="اكتب اسم الصنف الناقص واضغط Enter..."
          className="flex-[2] min-w-[200px] bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2.5 py-1.5 text-xs outline-none"
        />
        <input
          type="text"
          list="shortage-suppliers-list"
          value={supplierGroup}
          onChange={(e) => setSupplierGroup(e.target.value)}
          placeholder="المورد أو المجموعة (اختياري)"
          className="w-44 bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2.5 py-1.5 text-xs outline-none"
        />
        <datalist id="shortage-suppliers-list">
          {suppliers.map((s) => (
            <option key={s.id} value={s.name} />
          ))}
        </datalist>
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="الكمية المطلوبة أو ملاحظات..."
          className="flex-1 min-w-[150px] bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2.5 py-1.5 text-xs outline-none"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded bg-[#123B63] hover:bg-[#0E345A] text-white text-xs font-bold whitespace-nowrap cursor-pointer"
        >
          {editingId ? (
            <>
              <Save className="w-3.5 h-3.5" />
              <span>حفظ التعديل</span>
            </>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة للكشف</span>
            </>
          )}
        </button>
      </form>

      {/* Search Bar */}
      <div className="flex items-center justify-between gap-3 no-print">
        <div className="relative w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="تصفية أصناف النواقص أو المورد..."
            className="w-full bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded pr-8 pl-2.5 py-1.5 text-xs outline-none"
          />
        </div>
        <span className="text-xs font-bold text-[#123B63] font-num">
          عدد الأصناف في الكشف: {rows.length} صنف
        </span>
      </div>

      {/* Print-Only Header */}
      <div className="hidden print-only text-center border-b-2 border-[#123B63] pb-3 mb-3">
        <h1 className="text-xl font-bold text-[#123B63]">مكتبة الجمال</h1>
        <h2 className="text-sm font-bold text-[#2B629B] mt-1">
          كشف نواقص وطلبات البضاعة
        </h2>
        <p className="text-xs text-slate-600 mt-1 font-num">
          تاريخ الطباعة: {todayISO()}
        </p>
      </div>

      {/* Shortages Table */}
      <div className="border border-[#CBD9E6] rounded overflow-x-auto bg-white">
        <table className="w-full text-xs border-collapse min-w-[660px]">
          <thead>
            <tr className="bg-[#E3EDF6] text-[#123B63] border-b-2 border-[#B9CEE3]">
              <th className="py-2 px-2.5 text-center font-bold border-l border-[#CBD9E6] w-16">
                رقم السطر
              </th>
              <th className="py-2 px-3 text-right font-bold border-l border-[#CBD9E6]">
                اسم الصنف المطلوب
              </th>
              <th className="py-2 px-3 text-right font-bold border-l border-[#CBD9E6] w-36">
                المورد / المجموعة
              </th>
              <th className="py-2 px-3 text-right font-bold border-l border-[#CBD9E6]">
                الكمية / ملاحظات
              </th>
              <th className="py-2 px-3 text-center font-bold border-l border-[#CBD9E6] w-28 no-print">
                تاريخ الإضافة
              </th>
              <th className="py-2 px-3 text-center font-bold w-20">
                تم الشراء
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
                  كشف النواقص فارغ حالياً. اكتب اسم الصنف الناقص أعلاه أو اختر من
                  الاقتراحات الذكية.
                </td>
              </tr>
            ) : (
              rows.map((r, idx) => {
                const isSelected = selectedId === r.id;
                return (
                  <tr
                    key={r.id}
                    onClick={() => setSelectedId(isSelected ? null : r.id)}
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
                      {r.itemName}
                    </td>
                    <td className="py-2 px-3 text-slate-600 border-l border-[#E6EEF6]">
                      {r.supplierGroup || '-'}
                    </td>
                    <td className="py-2 px-3 text-slate-700 border-l border-[#E6EEF6]">
                      {r.notes || '-'}
                    </td>
                    <td className="py-2 px-3 text-center font-num text-slate-600 border-l border-[#E6EEF6] no-print">
                      {r.addedDate}
                    </td>
                    <td className="py-2 px-3 text-center">
                      <span className="inline-block w-4 h-4 border border-slate-400 rounded-xs align-middle" />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Bottom Action Bar */}
      <div className="pt-2 border-t border-[#CBD9E6] flex flex-wrap items-center justify-between gap-2 no-print">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleStartEdit}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-[#123B63] text-xs font-bold cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>تعديل</span>
          </button>
          <button
            type="button"
            onClick={handleDeleteSelected}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>تم الشراء (حذف المحدد)</span>
          </button>
          <button
            type="button"
            onClick={handleClearAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>
              {confirmClear ? 'تأكيد مسح الكشف؟' : 'مسح الكشف بالكامل'}
            </span>
          </button>
          {confirmClear && (
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#CBD9E6] bg-white text-slate-600 text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إلغاء</span>
            </button>
          )}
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
              if (rows.length === 0) {
                onNotify('الكشف فارغ حالياً، أضف نواقص أولاً للطباعة.', 'error');
                return;
              }
              window.print();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded bg-[#123B63] hover:bg-[#0E345A] text-white text-xs font-bold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>طباعة كشف النواقص (A4)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
