import { useState, useMemo } from 'react';
import {
  X,
  Search,
  ShoppingBag,
  Plus,
  Star,
  CheckCircle2,
  Zap,
} from 'lucide-react';
import type { CatalogItem, CartItem } from '../types/erp';
import { formatMoney } from '../lib/erpService';

interface QuickCatalogModalProps {
  open: boolean;
  items: CatalogItem[];
  cartItems: CartItem[];
  onAddItemToCart: (item: CatalogItem) => void;
  onPreviewCartReceipt: () => void;
  onClose: () => void;
}

export function QuickCatalogModal({
  open,
  items,
  cartItems,
  onAddItemToCart,
  onPreviewCartReceipt,
  onClose,
}: QuickCatalogModalProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('الكل');
  const [searchText, setSearchText] = useState('');
  const [onlyStarred, setOnlyStarred] = useState(false);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const it of items) {
      if (it.category) set.add(it.category);
    }
    return Array.from(set);
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return items.filter((it) => {
      if (onlyStarred && !it.isQuickShortcut) return false;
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
  }, [items, selectedCategory, searchText, onlyStarred]);

  const cartQtyByName = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of cartItems) {
      const k = c.itemName.trim().toLowerCase();
      map[k] = (map[k] || 0) + c.qty;
    }
    return map;
  }, [cartItems]);

  const cartTotal = useMemo(
    () => cartItems.reduce((acc, c) => acc + c.qty * c.unitPrice, 0),
    [cartItems]
  );

  const totalCartUnits = useMemo(
    () => cartItems.reduce((acc, c) => acc + c.qty, 0),
    [cartItems]
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0E345A]/55 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5 no-print"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg border border-[#CBD9E6] shadow-2xl w-full max-w-5xl max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Royal Blue Floating Window Title Bar */}
        <div className="bg-[#2B629B] text-white px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Zap className="w-4 h-4 text-amber-300" />
            <span>نافذة الاختيار السريع — جميع الأصناف ({items.length})</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#DCEBFA] font-num hidden sm:inline">
              في السلة: {cartItems.length} صنف ({formatMoney(cartTotal)} ج.م)
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded hover:bg-white/15 cursor-pointer"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search & Category Filter Strip */}
        <div className="p-3 bg-[#F8FAFC] border-b border-[#CBD9E6] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="ابحث باسم الصنف أو الباركود أو المجموعة..."
                className="w-full bg-white border border-[#CBD9E6] focus:border-[#2B629B] rounded pr-8 pl-3 py-1.5 text-xs outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setOnlyStarred((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-bold whitespace-nowrap cursor-pointer ${
                onlyStarred
                  ? 'bg-amber-50 border-amber-300 text-amber-800'
                  : 'bg-white border-[#CBD9E6] text-slate-700 hover:bg-[#EAF1F8]'
              }`}
            >
              <Star
                className={`w-3.5 h-3.5 ${
                  onlyStarred ? 'fill-amber-400 text-amber-500' : 'text-slate-400'
                }`}
              />
              <span>المفضلة فقط</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {['الكل', ...categories].map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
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

        {/* All Items Grid */}
        <div className="flex-1 overflow-y-auto p-3 bg-[#F4F7FA]">
          {filteredItems.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              لا توجد أصناف مطابقة لخيارات البحث الحالية.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
              {filteredItems.map((it) => {
                const inCartQty =
                  cartQtyByName[it.name.trim().toLowerCase()] || 0;
                return (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => onAddItemToCart(it)}
                    className={`group text-center bg-white rounded-md border p-2.5 transition-all flex flex-col justify-between gap-2 cursor-pointer ${
                      inCartQty > 0
                        ? 'border-[#2B629B] ring-2 ring-[#2B629B]/40 bg-[#F4F9FF]'
                        : 'border-[#CBD9E6] hover:border-[#2B629B] hover:shadow-md'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-500">
                        <span className="font-num">{it.barcode}</span>
                        {it.isQuickShortcut && (
                          <Star className="w-3 h-3 fill-amber-400 text-amber-500 shrink-0" />
                        )}
                      </div>
                      <div className="text-xs font-bold text-slate-900 leading-snug line-clamp-2">
                        {it.name}
                      </div>
                      <div className="text-[10px] text-slate-500 truncate">
                        {it.category}
                      </div>
                    </div>

                    <div className="pt-1.5 border-t border-[#EEF3F8] flex flex-col items-center gap-1.5">
                      <div className="flex items-center justify-center gap-1">
                        <span className="text-sm font-extrabold font-num text-[#123B63]">
                          {formatMoney(it.salePrice)}
                        </span>
                        <span className="text-[10px] font-bold text-[#2B629B]">ج.م</span>
                      </div>
                      <span
                        className={`w-full inline-flex items-center justify-center gap-1 px-2 py-1 rounded text-[10px] font-bold ${
                          inCartQty > 0
                            ? 'bg-[#2B629B] text-white'
                            : 'bg-[#EAF1F8] text-[#123B63] group-hover:bg-[#123B63] group-hover:text-white'
                        }`}
                      >
                        <Plus className="w-3 h-3" />
                        <span className="font-num">
                          {inCartQty > 0 ? `في السلة (${inCartQty})` : 'إضافة للسلة'}
                        </span>
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Cart Bar inside Floating Catalog Window */}
        <div className="px-4 py-2.5 bg-white border-t border-[#CBD9E6] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#0E345A]">
              <ShoppingBag className="w-4 h-4 text-[#2B629B]" />
              <span>السلة الحالية:</span>
              <span className="font-num text-[#2B629B]">
                {cartItems.length} أصناف ({totalCartUnits} قطعة)
              </span>
            </span>
            <span className="text-slate-300">|</span>
            <span className="font-bold text-slate-700">
              الإجمالي:{' '}
              <span className="font-num text-[#123B63]">
                {formatMoney(cartTotal)} ج.م
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            {cartItems.length > 0 && (
              <button
                type="button"
                onClick={onPreviewCartReceipt}
                className="px-3 py-1.5 rounded border border-[#CBD9E6] bg-[#EAF1F8] hover:bg-[#DCEBFA] text-[#123B63] text-xs font-bold cursor-pointer"
              >
                معاينة الفاتورة
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded bg-[#123B63] hover:bg-[#0E345A] text-white text-xs font-bold cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>إغلاق والرجوع للسلة</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
