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
  Package,
  X,
  CheckCircle2,
} from 'lucide-react';
import type {
  ShortageRecord,
  SaleRecord,
  SupplierRecord,
  CatalogItem,
} from '../../types/erp';
import { todayISO } from '../../lib/erpService';
import { exportRowsToCsv } from '../../lib/csvExport';

interface ShortagesPageProps {
  shortages: ShortageRecord[];
  sales: SaleRecord[];
  suppliers: SupplierRecord[];
  catalogItems: CatalogItem[];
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
  catalogItems,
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
  const [catalogModalOpen, setCatalogModalOpen] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState<string>('الكل');

  const itemRef = useRef<HTMLInputElement>(null);
  const skipNextInputClickRef = useRef(false);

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

  const existingShortageNames = useMemo(() => {
    return new Set(shortages.map((s) => s.itemName.trim().toLowerCase()));
  }, [shortages]);

  const catalogCategories = useMemo(() => {
    const set = new Set<string>();
    for (const it of catalogItems) {
      if (it.category) set.add(it.category);
    }
    return Array.from(set);
  }, [catalogItems]);

  const filteredCatalogItems = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return catalogItems.filter((it) => {
      if (catalogCategory !== 'الكل' && it.category !== catalogCategory) {
        return false;
      }
      if (!q) return true;
      return (
        it.name.toLowerCase().includes(q) ||
        it.barcode.toLowerCase().includes(q) ||
        it.category.toLowerCase().includes(q)
      );
    });
  }, [catalogItems, catalogCategory, catalogSearch]);

  function handleQuickPickCatalogItem(it: CatalogItem) {
    if (editingId) {
      setItemName(it.name);
      if (!supplierGroup && it.category) {
        setSupplierGroup(it.category);
      }
      setCatalogModalOpen(false);
      itemRef.current?.focus();
      return;
    }

    const key = it.name.trim().toLowerCase();
    if (existingShortageNames.has(key)) {
      onNotify(`الصنف "${it.name}" موجود بالفعل في كشف النواقص.`, 'error');
      return;
    }

    onCreateShortage(it.name, '', it.category || '', todayISO());
    onNotify(`تمت إضافة "${it.name}" إلى كشف النواقص.`);
  }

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
          onClick={() => {
            if (skipNextInputClickRef.current) {
              skipNextInputClickRef.current = false;
              return;
            }
            if (!editingId) {
              setCatalogModalOpen(true);
            }
          }}
          onChange={(e) => setItemName(e.target.value)}
          placeholder="اضغط لاختيار صنف أو اكتب اسم الصنف الناقص..."
          className="flex-[2] min-w-[200px] bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2.5 py-1.5 text-xs outline-none cursor-pointer focus:cursor-text"
        />
        <button
          type="button"
          onClick={() => setCatalogModalOpen(true)}
          title="عرض كل الأصناف للاختيار السريع"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-[#123B63] text-xs font-bold whitespace-nowrap cursor-pointer"
        >
          <Package className="w-3.5 h-3.5 text-[#2B629B]" />
          <span>كل الأصناف ({catalogItems.length})</span>
        </button>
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

      {/* Quick Catalog Picker Modal for Shortages */}
      {catalogModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0E345A]/55 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5 no-print"
          onClick={() => setCatalogModalOpen(false)}
        >
          <div
            className="bg-white rounded-lg border border-[#CBD9E6] shadow-2xl w-full max-w-5xl max-h-[88vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#2B629B] text-white px-4 py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Package className="w-4 h-4 text-amber-300" />
                <span>
                  إضافة سريعة للنواقص — جميع الأصناف ({catalogItems.length})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#DCEBFA] font-num hidden sm:inline">
                  في كشف النواقص: {shortages.length} صنف
                </span>
                <button
                  type="button"
                  onClick={() => setCatalogModalOpen(false)}
                  className="p-1 rounded hover:bg-white/15 cursor-pointer"
                  aria-label="إغلاق"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-3 bg-[#F8FAFC] border-b border-[#CBD9E6] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    autoFocus
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="ابحث باسم الصنف أو الباركود أو المجموعة..."
                    className="w-full bg-white border border-[#CBD9E6] focus:border-[#2B629B] rounded pr-8 pl-3 py-1.5 text-xs outline-none"
                  />
                </div>

                {catalogSearch.trim() && !editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      const customName = catalogSearch.trim();
                      if (existingShortageNames.has(customName.toLowerCase())) {
                        onNotify(
                          `الصنف "${customName}" موجود بالفعل في كشف النواقص.`,
                          'error'
                        );
                        return;
                      }
                      onCreateShortage(customName, '', '', todayISO());
                      onNotify(`تمت إضافة "${customName}" إلى كشف النواقص.`);
                      setCatalogSearch('');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#123B63] hover:bg-[#0E345A] text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة «{catalogSearch.trim()}» يدوياً</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1">
                {['الكل', ...catalogCategories].map((cat) => {
                  const active = catalogCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCatalogCategory(cat)}
                      className={`px-2.5 py-1 rounded text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0E345A] text-white'
                          : 'bg-white border border-[#CBD9E6] text-slate-700 hover:bg-[#EAF1F8]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 bg-[#F4F7FA]">
              {filteredCatalogItems.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  لا توجد أصناف مطابقة لخيارات البحث الحالية.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
                  {filteredCatalogItems.map((it) => {
                    const alreadyAdded = existingShortageNames.has(
                      it.name.trim().toLowerCase()
                    );
                    return (
                      <button
                        key={it.id}
                        type="button"
                        onClick={() => handleQuickPickCatalogItem(it)}
                        className={`group text-center bg-white rounded-md border p-2.5 transition-all flex flex-col justify-between gap-2 cursor-pointer ${
                          alreadyAdded
                            ? 'border-emerald-400 ring-2 ring-emerald-400/30 bg-emerald-50/40'
                            : 'border-[#CBD9E6] hover:border-[#2B629B] hover:shadow-md'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="text-[10px] text-slate-500 font-num">
                            {it.barcode || '-'}
                          </div>
                          <div className="text-xs font-bold text-slate-900 leading-snug line-clamp-2">
                            {it.name}
                          </div>
                          <div className="text-[10px] text-slate-500 truncate">
                            {it.category || 'بدون مجموعة'}
                          </div>
                        </div>

                        <div className="pt-1.5 border-t border-[#EEF3F8]">
                          <span
                            className={`w-full inline-flex items-center justify-center gap-1 px-2 py-1 rounded text-[10px] font-bold ${
                              alreadyAdded
                                ? 'bg-emerald-600 text-white'
                                : 'bg-[#EAF1F8] text-[#123B63] group-hover:bg-[#123B63] group-hover:text-white'
                            }`}
                          >
                            {alreadyAdded ? (
                              <>
                                <Check className="w-3 h-3" />
                                <span>في النواقص</span>
                              </>
                            ) : (
                              <>
                                <Plus className="w-3 h-3" />
                                <span>إضافة للنواقص</span>
                              </>
                            )}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="px-4 py-2.5 bg-white border-t border-[#CBD9E6] flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  skipNextInputClickRef.current = true;
                  setCatalogModalOpen(false);
                  setTimeout(() => itemRef.current?.focus(), 0);
                }}
                className="px-3 py-1.5 rounded border border-[#CBD9E6] bg-[#EAF1F8] hover:bg-[#DCEBFA] text-[#123B63] text-xs font-bold cursor-pointer"
              >
                كتابة صنف يدوياً في الخانة
              </button>
              <button
                type="button"
                onClick={() => setCatalogModalOpen(false)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded bg-[#123B63] hover:bg-[#0E345A] text-white text-xs font-bold cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>تم والإغلاق</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
