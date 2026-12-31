import React, { useState, useMemo, useRef } from 'react';
import {
  Plus,
  Save,
  Edit3,
  Trash2,
  ShoppingCart,
  Star,
  Search,
  FileSpreadsheet,
  RotateCcw,
  ArrowLeft,
  FolderCog,
  Check,
  X,
} from 'lucide-react';
import type { CatalogItem, UserRole } from '../../types/erp';
import { formatMoney } from '../../lib/erpService';
import { exportRowsToCsv } from '../../lib/csvExport';

interface ItemsPageProps {
  items: CatalogItem[];
  customGroups?: string[];
  role: UserRole;
  onAddItem: (item: Omit<CatalogItem, 'id'>) => void;
  onUpdateItem: (item: CatalogItem) => void;
  onDeleteItem: (id: string) => void;
  onAddGroup: (groupName: string) => void;
  onRenameGroup: (oldName: string, newName: string) => void;
  onDeleteGroup: (groupName: string, moveToGroup: string) => void;
  onAddToCashier: (item: CatalogItem) => void;
  onGoToCashier: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function ItemsPage({
  items,
  customGroups = [],
  role,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onAddGroup,
  onRenameGroup,
  onDeleteGroup,
  onAddToCashier,
  onGoToCashier,
  onNotify,
}: ItemsPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('الكل');
  const [searchText, setSearchText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('الأدوات المدرسية والقرطاسية');
  const [customCategory, setCustomCategory] = useState('');
  const [barcode, setBarcode] = useState('');
  const [salePrice, setSalePrice] = useState('');
  const [estCost, setEstCost] = useState('');
  const [stock, setStock] = useState('');
  const [minStock, setMinStock] = useState('');
  const [isQuickShortcut, setIsQuickShortcut] = useState(false);

  // Group management panel state
  const [groupManagerOpen, setGroupManagerOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [renamingGroup, setRenamingGroup] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deletingGroup, setDeletingGroup] = useState<string | null>(null);
  const [reassignTarget, setReassignTarget] = useState<string>('');

  const nameRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const g of customGroups) {
      if (g && g.trim()) set.add(g.trim());
    }
    for (const it of items) {
      if (it.category && it.category.trim()) set.add(it.category.trim());
    }
    return Array.from(set);
  }, [items, customGroups]);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = { الكل: items.length };
    for (const it of items) {
      map[it.category] = (map[it.category] || 0) + 1;
    }
    return map;
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return items.filter((it) => {
      if (selectedCategory !== 'الكل' && it.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        it.name.toLowerCase().includes(q) ||
        it.barcode.toLowerCase().includes(q) ||
        it.category.toLowerCase().includes(q)
      );
    });
  }, [items, selectedCategory, searchText]);

  function resetForm() {
    setEditingId(null);
    setName('');
    setCustomCategory('');
    setBarcode('');
    setSalePrice('');
    setEstCost('');
    setStock('');
    setMinStock('');
    setIsQuickShortcut(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();
    const finalCat = customCategory.trim() || category.trim() || 'عام';
    const numPrice = Number(salePrice);
    const numCost = Number(estCost || '0');

    if (!trimmedName) {
      onNotify('يرجى إدخال اسم الصنف.', 'error');
      nameRef.current?.focus();
      return;
    }
    if (!Number.isFinite(numPrice) || numPrice <= 0) {
      onNotify('يرجى إدخال سعر بيع صحيح.', 'error');
      return;
    }
    if (!Number.isFinite(numCost) || numCost < 0) {
      onNotify('التكلفة التقديرية غير صالحة.', 'error');
      return;
    }

    const finalBarcode =
      barcode.trim() || String(1001 + items.length + Math.floor(Math.random() * 90));

    if (customCategory.trim() && !categories.includes(finalCat)) {
      onAddGroup(finalCat);
    }

    const numStock = stock.trim() === '' ? undefined : Number(stock);
    const numMinStock = minStock.trim() === '' ? undefined : Number(minStock);

    if (editingId) {
      onUpdateItem({
        id: editingId,
        name: trimmedName,
        category: finalCat,
        barcode: finalBarcode,
        salePrice: numPrice,
        estCost: numCost,
        isQuickShortcut,
        stock: Number.isFinite(numStock) ? numStock : undefined,
        minStock: Number.isFinite(numMinStock) ? numMinStock : undefined,
      });
      onNotify(`تم تحديث بيانات الصنف "${trimmedName}".`);
    } else {
      onAddItem({
        name: trimmedName,
        category: finalCat,
        barcode: finalBarcode,
        salePrice: numPrice,
        estCost: numCost,
        isQuickShortcut,
        stock: Number.isFinite(numStock) ? numStock : undefined,
        minStock: Number.isFinite(numMinStock) ? numMinStock : undefined,
      });
      onNotify(`تمت إضافة الصنف "${trimmedName}" إلى مجموعة "${finalCat}".`);
    }
    setCategory(finalCat);
    resetForm();
  }

  function handleStartEdit(item: CatalogItem) {
    setEditingId(item.id);
    setName(item.name);
    setCategory(item.category);
    setCustomCategory('');
    setBarcode(item.barcode);
    setSalePrice(String(item.salePrice));
    setEstCost(String(item.estCost));
    setStock(item.stock !== undefined ? String(item.stock) : '');
    setMinStock(item.minStock !== undefined ? String(item.minStock) : '');
    setIsQuickShortcut(item.isQuickShortcut);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    setTimeout(() => nameRef.current?.focus(), 120);
  }

  function handleCreateGroup(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newGroupName.trim();
    if (!trimmed) {
      onNotify('يرجى كتابة اسم المجموعة الجديدة.', 'error');
      return;
    }
    if (categories.includes(trimmed)) {
      onNotify('هذه المجموعة موجودة بالفعل.', 'error');
      return;
    }
    onAddGroup(trimmed);
    setCategory(trimmed);
    setNewGroupName('');
    onNotify(`تمت إضافة المجموعة "${trimmed}".`);
  }

  function handleConfirmRename(oldName: string) {
    const trimmed = renameValue.trim();
    if (!trimmed) {
      onNotify('اسم المجموعة لا يمكن أن يكون فارغاً.', 'error');
      return;
    }
    if (trimmed === oldName) {
      setRenamingGroup(null);
      return;
    }
    onRenameGroup(oldName, trimmed);
    if (selectedCategory === oldName) setSelectedCategory(trimmed);
    if (category === oldName) setCategory(trimmed);
    setRenamingGroup(null);
    setRenameValue('');
    onNotify(`تم تغيير اسم المجموعة إلى "${trimmed}".`);
  }

  function handleStartDeleteGroup(groupName: string) {
    const fallback = categories.find((c) => c !== groupName) || 'عام';
    setDeletingGroup(groupName);
    setReassignTarget(fallback);
  }

  function handleConfirmDeleteGroup(groupName: string) {
    const target = reassignTarget.trim() || 'عام';
    onDeleteGroup(groupName, target);
    if (selectedCategory === groupName) setSelectedCategory('الكل');
    if (category === groupName) setCategory(target);
    setDeletingGroup(null);
    onNotify(`تم حذف المجموعة "${groupName}" ونقل أصنافها إلى "${target}".`);
  }

  function handleExportCsv() {
    exportRowsToCsv(
      'قائمة_الأصناف_مكتبة_الجمال',
      ['الباركود', 'اسم الصنف', 'المجموعة', 'سعر البيع', 'التكلفة التقديرية', 'اختصار سريع'],
      filteredItems.map((it) => [
        it.barcode,
        it.name,
        it.category,
        it.salePrice,
        it.estCost,
        it.isQuickShortcut ? 'نعم' : 'لا',
      ])
    );
    onNotify('تم تصدير جدول الأصناف إلى ملف Excel CSV.');
  }

  return (
    <div className="flex flex-col gap-3 min-w-0">
      {/* Top Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E3EDF6]">
        <div className="text-xs text-slate-600">
          إجمالي الأصناف المسجلة:{' '}
          <strong className="text-[#123B63] font-num">{items.length}</strong> صنف في{' '}
          <strong className="text-[#123B63] font-num">{categories.length}</strong>{' '}
          مجموعات
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setGroupManagerOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-bold cursor-pointer ${
              groupManagerOpen
                ? 'bg-[#0E345A] text-white border-[#0E345A]'
                : 'bg-[#EAF1F8] hover:bg-[#DCEBFA] text-[#123B63] border-[#CBD9E6]'
            }`}
          >
            <FolderCog className="w-3.5 h-3.5" />
            <span>إدارة وتعديل المجموعات</span>
          </button>
          <button
            type="button"
            onClick={onGoToCashier}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#2B629B] hover:bg-[#1E4F82] text-white text-xs font-bold cursor-pointer"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>العودة للكاشير</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Collapsible Group Management Panel */}
      {groupManagerOpen && (
        <div className="bg-[#F8FAFC] border border-[#2B629B]/40 rounded-md p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-extrabold text-[#123B63] inline-flex items-center gap-1.5">
              <FolderCog className="w-4 h-4 text-[#2B629B]" />
              <span>إدارة وتعديل أسماء المجموعات (يتم التحديث تلقائياً على جميع الأصناف)</span>
            </div>
            <button
              type="button"
              onClick={() => setGroupManagerOpen(false)}
              className="btn-plain text-slate-500 hover:text-slate-800 p-1 rounded cursor-pointer"
              title="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleCreateGroup} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              placeholder="اكتب اسم مجموعة جديدة لإضافتها..."
              className="flex-1 min-w-[200px] bg-white border border-[#CBD9E6] focus:border-[#2B629B] rounded px-2.5 py-1.5 text-xs outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 bg-[#123B63] hover:bg-[#0E345A] text-white text-xs font-bold px-3 py-1.5 rounded cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة مجموعة</span>
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {categories.map((cat) => {
              const count = categoryCounts[cat] || 0;
              const isRenaming = renamingGroup === cat;
              const isDeleting = deletingGroup === cat;

              return (
                <div
                  key={cat}
                  className="bg-white border border-[#CBD9E6] rounded p-2 flex flex-col gap-1.5"
                >
                  {isRenaming ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleConfirmRename(cat);
                          if (e.key === 'Escape') setRenamingGroup(null);
                        }}
                        className="flex-1 min-w-0 bg-[#EAF1F8] border border-[#2B629B] rounded px-2 py-1 text-xs outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleConfirmRename(cat)}
                        className="p-1 bg-emerald-600 text-white rounded cursor-pointer"
                        title="حفظ الاسم الجديد"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setRenamingGroup(null)}
                        className="p-1 bg-slate-200 text-slate-700 rounded cursor-pointer"
                        title="إلغاء"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#0E345A] truncate" title={cat}>
                          {cat}
                        </div>
                        <div className="text-[10px] text-slate-500 font-num">
                          {count} صنف
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingGroup(cat);
                            setRenameValue(cat);
                            setDeletingGroup(null);
                          }}
                          title="تعديل اسم المجموعة"
                          className="p-1 rounded border border-[#CBD9E6] bg-[#EAF1F8] hover:bg-[#DCEBFA] text-[#2B629B] cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        {categories.length > 1 && role === 'manager' && (
                          <button
                            type="button"
                            onClick={() => handleStartDeleteGroup(cat)}
                            title="حذف المجموعة"
                            className="p-1 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {isDeleting && (
                    <div className="bg-rose-50 border border-rose-200 rounded p-2 space-y-1.5 text-[11px]">
                      <div className="text-rose-800 font-bold">
                        نقل ({count}) أصناف إلى:
                      </div>
                      <select
                        value={reassignTarget}
                        onChange={(e) => setReassignTarget(e.target.value)}
                        className="w-full bg-white border border-rose-200 rounded px-2 py-1 text-[11px] outline-none"
                      >
                        {categories
                          .filter((c) => c !== cat)
                          .map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                      </select>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleConfirmDeleteGroup(cat)}
                          className="flex-1 bg-rose-600 text-white py-1 rounded font-bold cursor-pointer"
                        >
                          حذف ونقل
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingGroup(null)}
                          className="flex-1 bg-white border border-[#CBD9E6] text-slate-700 py-1 rounded font-bold cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Balanced 2-Row Add / Edit Item Form (No Clipping!) */}
      <form
        ref={formRef}
        onSubmit={handleSubmit}
        className={`border rounded-md p-3 space-y-2.5 ${
          editingId
            ? 'bg-amber-50 border-amber-300'
            : 'bg-[#F8FAFC] border-[#E3EDF6]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-[#123B63]">
            {editingId
              ? 'تعديل بيانات الصنف المحدد'
              : 'إضافة صنف جديد داخل مجموعة'}
          </span>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs text-slate-700 hover:text-[#123B63] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>إلغاء التعديل</span>
            </button>
          )}
        </div>

        {/* Row 1: Item Name, Group, Barcode */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-5 min-w-0">
            <label className="block text-[11px] font-bold text-[#1E3A5F] mb-1">
              اسم الصنف
            </label>
            <input
              ref={nameRef}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: قلم جاف أزرق فرنساوي..."
              className="w-full bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2.5 py-1.5 text-xs outline-none"
            />
          </div>

          <div className="sm:col-span-4 min-w-0">
            <label className="block text-[11px] font-bold text-[#1E3A5F] mb-1">
              المجموعة
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2.5 py-1.5 text-xs outline-none"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3 min-w-0">
            <label className="block text-[11px] font-bold text-[#1E3A5F] mb-1">
              الباركود (اختياري)
            </label>
            <input
              type="text"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              placeholder="تلقائي عند الترك فارغاً"
              className="w-full bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2.5 py-1.5 text-xs font-num outline-none"
            />
          </div>
        </div>

        {/* Row 2: New Group, Sale Price, Cost, Quick Shortcut, Submit */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
          <div className="sm:col-span-4 min-w-0">
            <label className="block text-[11px] font-bold text-[#1E3A5F] mb-1">
              أو إنشاء مجموعة جديدة
            </label>
            <input
              type="text"
              value={customCategory}
              onChange={(e) => setCustomCategory(e.target.value)}
              placeholder="اسم مجموعة جديدة..."
              className="w-full bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2.5 py-1.5 text-xs outline-none"
            />
          </div>

          <div className="sm:col-span-2 min-w-0">
            <label className="block text-[11px] font-bold text-[#1E3A5F] mb-1">
              سعر البيع
            </label>
            <input
              type="number"
              step="0.01"
              min="0.1"
              value={salePrice}
              onChange={(e) => setSalePrice(e.target.value)}
              placeholder="0.00"
              className="w-full bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2 py-1.5 text-xs font-num font-bold text-[#123B63] outline-none"
            />
          </div>

          <div className="sm:col-span-2 min-w-0">
            <label className="block text-[11px] font-bold text-[#1E3A5F] mb-1">
              التكلفة
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={estCost}
              onChange={(e) => setEstCost(e.target.value)}
              placeholder="0.00"
              className="w-full bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2 py-1.5 text-xs font-num font-bold text-slate-700 outline-none"
            />
          </div>

          <div className="sm:col-span-2 min-w-0">
            <label className="block text-[11px] font-bold text-[#1E3A5F] mb-1">
              الرصيد (اختياري)
            </label>
            <input
              type="number"
              step="1"
              min="0"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              placeholder="الكمية"
              className="w-full bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2 py-1.5 text-xs font-num font-bold text-[#123B63] outline-none"
            />
          </div>

          <div className="sm:col-span-2 min-w-0">
            <label className="block text-[11px] font-bold text-[#1E3A5F] mb-1">
              حد النواقص
            </label>
            <input
              type="number"
              step="1"
              min="0"
              value={minStock}
              onChange={(e) => setMinStock(e.target.value)}
              placeholder="مثال: 3"
              className="w-full bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2 py-1.5 text-xs font-num font-bold text-slate-700 outline-none"
            />
          </div>

          <div className="sm:col-span-12 flex flex-wrap items-center justify-between sm:justify-end gap-2.5">
            <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={isQuickShortcut}
                onChange={(e) => setIsQuickShortcut(e.target.checked)}
                className="w-4 h-4 rounded border-[#CBD9E6] accent-[#2B629B]"
              />
              <span>اختصار سريع</span>
            </label>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 bg-[#123B63] hover:bg-[#0E345A] text-white text-xs font-bold py-1.5 px-4 rounded whitespace-nowrap cursor-pointer min-w-[120px]"
            >
              {editingId ? (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>حفظ التعديل</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  <span>إضافة صنف</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Toolbar: Search + Export + Category Chips */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="relative flex-1 min-w-[210px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="بحث باسم الصنف أو الباركود أو المجموعة..."
              className="w-full bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded pr-8 pl-2.5 py-1.5 text-xs outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-500 whitespace-nowrap">
              النتائج: <strong className="font-num text-[#123B63]">{filteredItems.length}</strong>
            </span>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-[#123B63] text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
              <span>تصدير Excel</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-[#F1F5F9] p-1 rounded border border-[#CBD9E6]">
          {['الكل', ...categories].map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-2 py-1 text-[11px] font-bold rounded whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#2B629B] text-white shadow-xs'
                    : 'text-slate-700 hover:bg-white'
                }`}
              >
                {cat} ({categoryCounts[cat] || 0})
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Full-Fit Items Grid (NO Horizontal Scrollbar!) */}
      <div className="border border-[#CBD9E6] rounded bg-white overflow-hidden">
        <table className="w-full text-[11px] border-collapse">
          <thead>
            <tr className="bg-[#E3EDF6] text-[#123B63] border-b-2 border-[#B9CEE3]">
              <th className="py-2 px-1 text-center font-bold border-l border-[#CBD9E6] w-7">
                م
              </th>
              <th className="py-2 px-1.5 text-center font-bold border-l border-[#CBD9E6] w-14">
                كود
              </th>
              <th className="py-2 px-2 text-right font-bold border-l border-[#CBD9E6]">
                اسم الصنف
              </th>
              <th className="py-2 px-1.5 text-right font-bold border-l border-[#CBD9E6] hidden md:table-cell">
                المجموعة
              </th>
              <th className="py-2 px-1.5 text-center font-bold border-l border-[#CBD9E6] w-20">
                السعر
              </th>
              {role === 'manager' && (
                <th className="py-2 px-1.5 text-center font-bold border-l border-[#CBD9E6] w-20 hidden sm:table-cell">
                  التكلفة
                </th>
              )}
              <th className="py-2 px-1.5 text-center font-bold border-l border-[#CBD9E6] w-16">
                الرصيد
              </th>
              <th className="py-2 px-1 text-center font-bold border-l border-[#CBD9E6] w-8">
                ★
              </th>
              <th className="py-2 px-1.5 text-center font-bold w-[132px]">
                إجراءات
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredItems.length === 0 ? (
              <tr>
                <td
                  colSpan={role === 'manager' ? 9 : 8}
                  className="py-10 text-center text-slate-500 text-xs"
                >
                  لا توجد أصناف مطابقة للبحث في هذه المجموعة.
                </td>
              </tr>
            ) : (
              filteredItems.map((it, idx) => (
                <tr
                  key={it.id}
                  className={`border-b border-[#E6EEF6] transition-colors ${
                    editingId === it.id
                      ? 'bg-amber-50'
                      : idx % 2 === 1
                      ? 'bg-[#F8FAFC] hover:bg-[#EEF5FC]'
                      : 'bg-white hover:bg-[#EEF5FC]'
                  }`}
                >
                  <td className="py-1.5 px-1 text-center font-num text-slate-500 border-l border-[#E6EEF6]">
                    {idx + 1}
                  </td>
                  <td className="py-1.5 px-1.5 text-center font-num text-slate-700 border-l border-[#E6EEF6]">
                    {it.barcode}
                  </td>
                  <td className="py-1.5 px-2 font-bold text-slate-900 border-l border-[#E6EEF6] leading-snug">
                    {it.name}
                  </td>
                  <td className="py-1.5 px-1.5 text-slate-600 border-l border-[#E6EEF6] hidden md:table-cell leading-snug">
                    {it.category}
                  </td>
                  <td className="py-1.5 px-1.5 text-center font-num font-extrabold text-[#123B63] border-l border-[#E6EEF6] whitespace-nowrap">
                    {formatMoney(it.salePrice)}
                  </td>
                  {role === 'manager' && (
                    <td className="py-1.5 px-1.5 text-center font-num text-slate-600 border-l border-[#E6EEF6] whitespace-nowrap hidden sm:table-cell">
                      {formatMoney(it.estCost)}
                    </td>
                  )}
                  <td className="py-1.5 px-1.5 text-center font-num border-l border-[#E6EEF6] whitespace-nowrap">
                    {it.stock === undefined ? (
                      <span className="text-slate-400">-</span>
                    ) : (
                      <span
                        className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          it.stock <= (it.minStock ?? 0)
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {it.stock}
                      </span>
                    )}
                  </td>
                  <td className="py-1 px-1 text-center border-l border-[#E6EEF6]">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateItem({
                          ...it,
                          isQuickShortcut: !it.isQuickShortcut,
                        })
                      }
                      title="تبديل الظهور في اختصارات الكاشير"
                      className="btn-plain p-0.5 rounded hover:bg-[#DCEBFA] cursor-pointer"
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${
                          it.isQuickShortcut
                            ? 'fill-amber-400 text-amber-500'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  </td>
                  <td className="py-1 px-1.5">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => onAddToCashier(it)}
                        title="إضافة للكاشير"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#123B63] hover:bg-[#0E345A] text-white text-[10px] font-bold whitespace-nowrap cursor-pointer"
                      >
                        <ShoppingCart className="w-3 h-3 shrink-0" />
                        <span>إضافة</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStartEdit(it)}
                        title="تعديل الصنف"
                        aria-label={`تعديل ${it.name}`}
                        className="p-1 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-[#2B629B] cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (role !== 'manager') {
                            onNotify(
                              'حذف الأصناف متاح لمدير النظام فقط.',
                              'error'
                            );
                            return;
                          }
                          onDeleteItem(it.id);
                        }}
                        title="حذف الصنف"
                        aria-label={`حذف ${it.name}`}
                        className="p-1 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
