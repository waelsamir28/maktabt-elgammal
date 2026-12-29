import { useState, useMemo, useEffect, useRef } from 'react';
import { Search, X, ArrowLeft } from 'lucide-react';
import type {
  ErpTab,
  SaleRecord,
  CustomerRecord,
  SupplierRecord,
  ShortageRecord,
  CatalogItem,
} from '../types/erp';
import { formatMoney } from '../lib/erpService';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (tab: ErpTab) => void;
  sales: SaleRecord[];
  customers: CustomerRecord[];
  suppliers: SupplierRecord[];
  shortages: ShortageRecord[];
  catalogItems: CatalogItem[];
}

export function SearchModal({
  open,
  onClose,
  onNavigate,
  sales,
  customers,
  suppliers,
  shortages,
  catalogItems,
}: SearchModalProps) {
  const [queryText, setQueryText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQueryText('');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const results = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const list: {
      id: string;
      tab: ErpTab;
      section: string;
      title: string;
      meta: string;
    }[] = [];

    const screens: { tab: ErpTab; title: string; meta: string }[] = [
      { tab: 'sales', title: 'شاشة المبيعات والكاشير اليومي', meta: 'تسجيل البيع بالباركود أو الاختصارات' },
      { tab: 'items', title: 'شاشة الأصناف والمجموعات', meta: 'عرض وإدارة الأصناف وإضافتها للكاشير' },
      { tab: 'customers', title: 'حسابات العملاء والأقساط المفتوحة', meta: 'كشف حساب العملاء ورسائل واتساب' },
      { tab: 'suppliers', title: 'حسابات الموردين والتجار', meta: 'فواتير البضاعة ودفعات التجار' },
      { tab: 'shortages', title: 'كشف النواقص والطلبات', meta: 'اقتراح النواقص الذكي والطباعة A4' },
      { tab: 'expenses', title: 'المصروفات اليومية والملخص المالي', meta: 'المصروفات وصافي الربح' },
      { tab: 'drawer', title: 'شاشة تقفيل الدرج اليومي', meta: 'جرد الوردية ومطابقة النقدية' },
      { tab: 'analytics', title: 'التحليل البياني والمؤشرات', meta: 'رسوم بيانية شهرية والأكثر مبيعاً' },
      { tab: 'users', title: 'الصلاحيات وسجل الحركات', meta: 'إدارة حسابات الكاشير والمدير' },
    ];

    for (const s of screens) {
      if (!q || s.title.toLowerCase().includes(q) || s.meta.toLowerCase().includes(q)) {
        list.push({ id: `scr-${s.tab}`, tab: s.tab, section: 'الشاشات', title: s.title, meta: s.meta });
      }
    }

    if (q) {
      for (const it of catalogItems) {
        if (
          it.name.toLowerCase().includes(q) ||
          it.barcode.toLowerCase().includes(q) ||
          it.category.toLowerCase().includes(q)
        ) {
          list.push({
            id: `itm-${it.id}`,
            tab: 'items',
            section: 'الأصناف',
            title: it.name,
            meta: `${it.category} · باركود ${it.barcode} · ${formatMoney(it.salePrice)} ج.م`,
          });
        }
      }
      for (const c of customers) {
        if (c.name.toLowerCase().includes(q) || c.phone.includes(q)) {
          list.push({
            id: `c-${c.id}`,
            tab: 'customers',
            section: 'العملاء',
            title: c.name,
            meta: c.phone || 'عميل مسجل',
          });
        }
      }
      for (const sup of suppliers) {
        if (sup.name.toLowerCase().includes(q) || sup.category.toLowerCase().includes(q)) {
          list.push({
            id: `sup-${sup.id}`,
            tab: 'suppliers',
            section: 'الموردون',
            title: sup.name,
            meta: sup.category || 'مورد',
          });
        }
      }
      for (const sh of shortages) {
        if (sh.itemName.toLowerCase().includes(q)) {
          list.push({
            id: `sh-${sh.id}`,
            tab: 'shortages',
            section: 'النواقص',
            title: sh.itemName,
            meta: sh.notes || sh.addedDate,
          });
        }
      }
      for (const sale of sales.slice(0, 80)) {
        if (sale.itemName.toLowerCase().includes(q)) {
          list.push({
            id: `sale-${sale.id}`,
            tab: 'sales',
            section: 'المبيعات',
            title: sale.itemName,
            meta: `${sale.saleDate} · ${formatMoney(sale.totalPrice)} ج.م (${sale.paymentType})`,
          });
        }
      }
    }

    return list.slice(0, 16);
  }, [queryText, catalogItems, customers, suppliers, shortages, sales]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0E345A]/45 backdrop-blur-[1px] flex items-start justify-center pt-20 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white rounded-lg border border-[#CBD9E6] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#2B629B] text-white px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Search className="w-4 h-4" />
            <span>البحث السريع في النظام</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-white/15 cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 border-b border-[#CBD9E6] bg-[#F8FAFC]">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
            <input
              ref={inputRef}
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="اكتب اسم شاشة، صنف، باركود، عميل، مورد، أو مبيعات..."
              className="w-full bg-white border border-[#CBD9E6] focus:border-[#2B629B] rounded pr-9 pl-3 py-2 text-sm outline-none"
            />
          </div>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-[#EEF3F8]">
          {results.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              لا توجد نتائج مطابقة للبحث.
            </div>
          ) : (
            results.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  onNavigate(r.tab);
                  onClose();
                }}
                className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-[#EAF1F8] transition-colors text-right cursor-pointer"
              >
                <div>
                  <div className="text-sm font-bold text-[#123B63]">
                    {r.title}
                  </div>
                  <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                    <span>{r.section}</span>
                    <span>·</span>
                    <span>{r.meta}</span>
                  </div>
                </div>
                <ArrowLeft className="w-4 h-4 text-[#2B629B] shrink-0" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
