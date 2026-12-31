import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Plus,
  Save,
  Trash2,
  Edit3,
  RotateCcw,
  Search,
  Printer,
  ChevronRight,
  ChevronLeft,
  ChevronsRight,
  ChevronsLeft,
  Calendar,
  Package,
  Barcode,
  Receipt,
  FileSpreadsheet,
  Zap,
  ShoppingBag,
  Layers,
  Minus,
  Undo2,
  Eye,
  Calculator,
  PauseCircle,
} from 'lucide-react';
import type {
  SaleRecord,
  CustomerRecord,
  PaymentType,
  CatalogItem,
  UserRole,
  CashierMode,
  CartItem,
  InvoiceTemplate,
} from '../../types/erp';
import { todayISO, formatMoney } from '../../lib/erpService';
import { exportRowsToCsv } from '../../lib/csvExport';
import { ThermalReceiptModal } from '../ThermalReceiptModal';
import { QuickCatalogModal } from '../QuickCatalogModal';

interface SalesPageProps {
  sales: SaleRecord[];
  customers: CustomerRecord[];
  catalogItems: CatalogItem[];
  role: UserRole;
  cashierName: string;
  cashierMode: CashierMode;
  onChangeCashierMode: (mode: CashierMode) => void;
  cartItems: CartItem[];
  onSetCartItems: React.Dispatch<React.SetStateAction<CartItem[]>>;
  onCreateSale: (payload: {
    itemName: string;
    category?: string;
    qty: number;
    unitPrice: number;
    estCost: number;
    paymentType: PaymentType;
    customerName: string;
    notes: string;
    saleDate: string;
    isReturn?: boolean;
  }) => SaleRecord | void;
  onCreateInvoice: (payload: {
    items: CartItem[];
    paymentType: PaymentType;
    customerName: string;
    saleDate: string;
    discountAmount: number;
    paidAmount?: number;
    changeAmount?: number;
  }) => SaleRecord[];
  onUpdateSale: (
    saleId: string,
    updates: {
      itemName: string;
      qty: number;
      unitPrice: number;
      estCost: number;
      notes: string;
      saleDate: string;
    }
  ) => void;
  onDeleteSale: (saleId: string) => void;
  onOpenItemsScreen: () => void;
  onOpenCalculator: () => void;
  invoiceTemplate?: InvoiceTemplate;
  showQuickPickBtn?: boolean;
  showItemsBtn?: boolean;
  showCalculatorBtn?: boolean;
  showBarcodeField?: boolean;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onOpenSearch: () => void;
}

function shiftDate(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function SalesPage({
  sales,
  customers,
  catalogItems,
  role,
  cashierName,
  cashierMode,
  onChangeCashierMode,
  cartItems,
  onSetCartItems,
  onCreateSale,
  onCreateInvoice,
  onUpdateSale,
  onDeleteSale,
  onOpenItemsScreen,
  onOpenCalculator,
  invoiceTemplate,
  showQuickPickBtn = true,
  showItemsBtn = true,
  showCalculatorBtn = true,
  showBarcodeField = true,
  onNotify,
  onOpenSearch,
}: SalesPageProps) {
  const [saleDate, setSaleDate] = useState(todayISO());
  const [paymentMode, setPaymentMode] = useState<PaymentType>('نقداً');
  const [customerName, setCustomerName] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [autoSubmitBarcode, setAutoSubmitBarcode] = useState(true);
  const [itemName, setItemName] = useState('');
  const [itemCategory, setItemCategory] = useState('');
  const [qty, setQty] = useState<string>('1');
  const [unitPrice, setUnitPrice] = useState<string>('');
  const [estCost, setEstCost] = useState<string>('');
  const [isReturnEntry, setIsReturnEntry] = useState(false);

  // Cart settlement states
  const [discountType, setDiscountType] = useState<'fixed' | 'percent'>('fixed');
  const [discountInput, setDiscountInput] = useState<string>('');
  const [paidInput, setPaidInput] = useState<string>('');

  // Table selection / edit / return confirmation / floating modal states
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmReturnRow, setConfirmReturnRow] = useState<SaleRecord | null>(null);
  const [tableFilter, setTableFilter] = useState('');
  const [receiptSales, setReceiptSales] = useState<SaleRecord[] | null>(null);
  const [receiptIsPreview, setReceiptIsPreview] = useState(false);
  const [quickCatalogOpen, setQuickCatalogOpen] = useState(false);
  const [heldInvoices, setHeldInvoices] = useState<
    {
      id: string;
      label: string;
      items: CartItem[];
      customerName: string;
      paymentMode: PaymentType;
      createdAt: string;
    }[]
  >([]);

  const itemInputRef = useRef<HTMLInputElement>(null);
  const barcodeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleHotkeys(e: KeyboardEvent) {
      if (e.key === 'F2') {
        e.preventDefault();
        onOpenSearch();
      } else if (e.key === 'F4') {
        e.preventDefault();
        setQuickCatalogOpen((prev) => !prev);
      } else if (e.key === 'F9' && cashierMode === 'cart' && cartItems.length > 0) {
        e.preventDefault();
        handleCheckoutCart(true);
      }
    }
    window.addEventListener('keydown', handleHotkeys);
    return () => window.removeEventListener('keydown', handleHotkeys);
  });

  function handleHoldInvoice() {
    if (cartItems.length === 0) return;
    const label = customerName.trim() || `فاتورة معلّقة #${heldInvoices.length + 1}`;
    const timeLabel = new Date().toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setHeldInvoices((prev) => [
      ...prev,
      {
        id: `hold_${Date.now()}`,
        label,
        items: cartItems,
        customerName,
        paymentMode,
        createdAt: timeLabel,
      },
    ]);
    onSetCartItems([]);
    setDiscountInput('');
    setPaidInput('');
    onNotify(`تم تعليق "${label}" مؤقتاً.`);
  }

  function handleRestoreHeldInvoice(holdId: string) {
    const target = heldInvoices.find((h) => h.id === holdId);
    if (!target) return;
    if (cartItems.length > 0) {
      onNotify('يرجى حفظ أو تعليق السلة الحالية قبل استرجاع فاتورة معلقة.', 'error');
      return;
    }
    onSetCartItems(target.items);
    setCustomerName(target.customerName);
    setPaymentMode(target.paymentMode);
    setHeldInvoices((prev) => prev.filter((h) => h.id !== holdId));
    onNotify(`تم استرجاع "${target.label}".`);
  }

  const daySales = useMemo(() => {
    const q = tableFilter.trim().toLowerCase();
    return sales
      .filter((s) => s.saleDate === saleDate)
      .filter(
        (s) =>
          !q ||
          s.itemName.toLowerCase().includes(q) ||
          (s.invoiceNo || '').toLowerCase().includes(q) ||
          (s.customerName || '').toLowerCase().includes(q) ||
          (s.notes || '').toLowerCase().includes(q)
      );
  }, [sales, saleDate, tableFilter]);

  const stats = useMemo(() => {
    let cashSum = 0;
    let creditSum = 0;
    let costSum = 0;
    let returnsSum = 0;
    for (const s of daySales) {
      if (s.paymentType === 'نقداً') {
        cashSum += s.totalPrice;
      } else {
        creditSum += s.totalPrice;
      }
      if (s.isReturn || s.totalPrice < 0) {
        returnsSum += Math.abs(s.totalPrice);
      }
      costSum += (s.isReturn ? -1 : 1) * s.estCost * s.qty;
    }
    const grandTotal = cashSum + creditSum;
    const profit = grandTotal - costSum;
    return { cashSum, creditSum, profit, grandTotal, returnsSum };
  }, [daySales]);

  // Cart totals calculation
  const cartSummary = useMemo(() => {
    const gross = cartItems.reduce(
      (acc, it) => acc + Number((it.qty * it.unitPrice).toFixed(2)),
      0
    );
    const rawDisc = Math.max(0, Number(discountInput || '0'));
    const discountAmount =
      discountType === 'percent'
        ? Math.min(gross, Number(((gross * Math.min(rawDisc, 100)) / 100).toFixed(2)))
        : Math.min(gross, Number(rawDisc.toFixed(2)));
    const netTotal = Math.max(0, Number((gross - discountAmount).toFixed(2)));
    const hasPaid = paidInput.trim() !== '' && Number.isFinite(Number(paidInput));
    const paidAmount = hasPaid ? Math.max(0, Number(paidInput)) : netTotal;
    const changeAmount = hasPaid
      ? Number((paidAmount - netTotal).toFixed(2))
      : 0;
    return { gross, discountAmount, netTotal, paidAmount, changeAmount, hasPaid };
  }, [cartItems, discountType, discountInput, paidInput]);

  function addItemToCart(item: Omit<CartItem, 'id'>) {
    onSetCartItems((prev) => {
      const existingIdx = prev.findIndex(
        (c) =>
          c.itemName.trim().toLowerCase() === item.itemName.trim().toLowerCase() &&
          c.unitPrice === item.unitPrice &&
          (c.notes || '') === (item.notes || '')
      );
      if (existingIdx >= 0) {
        return prev.map((c, idx) =>
          idx === existingIdx
            ? { ...c, qty: Number((c.qty + item.qty).toFixed(2)) }
            : c
        );
      }
      return [
        ...prev,
        {
          id: `cart_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          ...item,
        },
      ];
    });
  }

  function resetForm() {
    setItemName('');
    setItemCategory('');
    setBarcodeInput('');
    setQty('1');
    setUnitPrice('');
    setEstCost('');
    setEditingId(null);
    setIsReturnEntry(false);
    itemInputRef.current?.focus();
  }

  function resetCart() {
    onSetCartItems([]);
    setDiscountInput('');
    setPaidInput('');
  }

  function handleBarcodeScan(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const code = barcodeInput.trim().toLowerCase();
    if (!code) return;
    const found = catalogItems.find(
      (it) => it.barcode.toLowerCase() === code || it.name.toLowerCase() === code
    );
    if (!found) {
      onNotify(`لم يتم العثور على صنف بالباركود "${barcodeInput}".`, 'error');
      return;
    }

    if (cashierMode === 'cart' && !editingId) {
      if (autoSubmitBarcode) {
        addItemToCart({
          barcode: found.barcode,
          itemName: found.name,
          category: found.category,
          qty: 1,
          unitPrice: found.salePrice,
          estCost: found.estCost,
        });
        setBarcodeInput('');
        onNotify(`أضيف "${found.name}" إلى سلة الفاتورة.`);
      } else {
        setItemName(found.name);
        setItemCategory(found.category);
        setUnitPrice(String(found.salePrice));
        setEstCost(String(found.estCost));
        setBarcodeInput('');
        itemInputRef.current?.focus();
      }
      return;
    }

    if (autoSubmitBarcode && paymentMode === 'نقداً' && !editingId) {
      onCreateSale({
        itemName: found.name,
        category: found.category,
        qty: 1,
        unitPrice: found.salePrice,
        estCost: found.estCost,
        paymentType: 'نقداً',
        customerName: '',
        notes: `باركود ${found.barcode}`,
        saleDate,
        isReturn: isReturnEntry,
      });
      setBarcodeInput('');
      onNotify(
        isReturnEntry
          ? `تم تسجيل مرتجع "${found.name}" بالباركود.`
          : `تم تسجيل "${found.name}" (${formatMoney(found.salePrice)} ج.م) بالباركود.`
      );
    } else {
      setItemName(found.name);
      setItemCategory(found.category);
      setUnitPrice(String(found.salePrice));
      setEstCost(String(found.estCost));
      setBarcodeInput('');
      itemInputRef.current?.focus();
    }
  }

  function handleSubmit(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const trimmedItem = itemName.trim();
    if (!trimmedItem) {
      onNotify('يرجى كتابة اسم الصنف أو الخدمة أولاً.', 'error');
      itemInputRef.current?.focus();
      return;
    }
    const numQty = Number(qty);
    const numPrice = Number(unitPrice);
    const numCost = Number(estCost || '0');

    if (!Number.isFinite(numQty) || numQty <= 0) {
      onNotify('يرجى إدخال كمية صحيحة أكبر من صفر.', 'error');
      return;
    }
    if (!Number.isFinite(numPrice) || numPrice <= 0) {
      onNotify('يرجى إدخال سعر البيع.', 'error');
      return;
    }
    if (!Number.isFinite(numCost) || numCost < 0) {
      onNotify('التكلفة التقديرية غير صالحة.', 'error');
      return;
    }

    if (editingId) {
      onUpdateSale(editingId, {
        itemName: trimmedItem,
        qty: numQty,
        unitPrice: numPrice,
        estCost: numCost,
        notes: '',
        saleDate,
      });
      onNotify('تم تحديث بيانات البيع بنجاح.');
      resetForm();
      return;
    }

    if (cashierMode === 'cart') {
      addItemToCart({
        itemName: trimmedItem,
        category: itemCategory || undefined,
        qty: numQty,
        unitPrice: numPrice,
        estCost: numCost,
      });
      onNotify(`أضيف "${trimmedItem}" إلى سلة الفاتورة.`);
      resetForm();
      return;
    }

    if (paymentMode === 'آجل' && !customerName.trim()) {
      onNotify('يرجى اختيار أو كتابة اسم العميل للبيع الآجل.', 'error');
      return;
    }

    onCreateSale({
      itemName: trimmedItem,
      category: itemCategory || undefined,
      qty: numQty,
      unitPrice: numPrice,
      estCost: numCost,
      paymentType: paymentMode,
      customerName: customerName.trim(),
      notes: '',
      saleDate,
      isReturn: isReturnEntry,
    });
    onNotify(
      isReturnEntry ? 'تم تسجيل المرتجع بنجاح.' : 'تم تسجيل عملية البيع بنجاح.'
    );
    resetForm();
  }

  function handleCheckoutCart(andPrintReceipt: boolean) {
    if (cartItems.length === 0) {
      onNotify('سلة الفاتورة فارغة. أضف صنفاً واحداً على الأقل.', 'error');
      return;
    }
    if (paymentMode === 'آجل' && !customerName.trim()) {
      onNotify('يرجى اختيار أو كتابة اسم العميل للفاتورة الآجلة.', 'error');
      return;
    }
    if (
      paymentMode === 'نقداً' &&
      cartSummary.hasPaid &&
      cartSummary.paidAmount < cartSummary.netTotal
    ) {
      onNotify('المبلغ المدفوع أقل من صافي الفاتورة المطلوب.', 'error');
      return;
    }

    const createdLines = onCreateInvoice({
      items: cartItems,
      paymentType: paymentMode,
      customerName: customerName.trim(),
      saleDate,
      discountAmount: cartSummary.discountAmount,
      paidAmount:
        paymentMode === 'نقداً' && cartSummary.hasPaid
          ? cartSummary.paidAmount
          : undefined,
      changeAmount:
        paymentMode === 'نقداً' && cartSummary.hasPaid
          ? cartSummary.changeAmount
          : undefined,
    });

    resetCart();
    setCustomerName('');
    onNotify(
      `تم اعتماد الفاتورة ${createdLines[0]?.invoiceNo || ''} (${createdLines.length} أصناف) بصافي ${formatMoney(cartSummary.netTotal)} ج.م.`
    );

    if (andPrintReceipt && createdLines.length > 0) {
      setReceiptIsPreview(false);
      setReceiptSales(createdLines);
    }
  }

  function handleQuickPickFromModal(item: CatalogItem) {
    if (cashierMode !== 'cart') {
      onChangeCashierMode('cart');
    }
    addItemToCart({
      barcode: item.barcode,
      itemName: item.name,
      category: item.category,
      qty: 1,
      unitPrice: item.salePrice,
      estCost: item.estCost,
    });
    onNotify(`تم إدراج "${item.name}" (${formatMoney(item.salePrice)} ج.م) في السلة.`);
  }

  function handlePreviewCartReceipt() {
    if (cartItems.length === 0) {
      onNotify('سلة الفاتورة فارغة للمعاينة.', 'error');
      return;
    }
    const grossTotal = cartSummary.gross;
    const discount = cartSummary.discountAmount;
    let remainingDiscount = discount;
    const previewLines: SaleRecord[] = cartItems.map((it, idx) => {
      const lineGross = Number((it.qty * it.unitPrice).toFixed(2));
      let lineDisc = 0;
      if (discount > 0 && grossTotal > 0) {
        if (idx === cartItems.length - 1) {
          lineDisc = Number(remainingDiscount.toFixed(2));
        } else {
          lineDisc = Number(((lineGross / grossTotal) * discount).toFixed(2));
          remainingDiscount = Number((remainingDiscount - lineDisc).toFixed(2));
        }
      }
      return {
        id: it.id,
        invoiceNo: 'معاينة',
        ownerId: 'preview',
        itemName: it.itemName,
        category: it.category,
        qty: it.qty,
        unitPrice: it.unitPrice,
        estCost: it.estCost,
        totalPrice: Number((lineGross - lineDisc).toFixed(2)),
        lineGrossTotal: lineGross,
        discountAmount: discount > 0 ? discount : undefined,
        paidAmount:
          paymentMode === 'نقداً' && cartSummary.hasPaid
            ? cartSummary.paidAmount
            : undefined,
        changeAmount:
          paymentMode === 'نقداً' && cartSummary.hasPaid
            ? cartSummary.changeAmount
            : undefined,
        paymentType: paymentMode,
        customerName: customerName.trim() || undefined,
        notes: it.notes,
        saleDate,
        cashierName,
      };
    });
    setReceiptIsPreview(true);
    setReceiptSales(previewLines);
  }

  function handleStartEdit() {
    if (!selectedId) {
      onNotify('حدد سطراً من الجدول لتعديله.', 'error');
      return;
    }
    const row = daySales.find((s) => s.id === selectedId);
    if (!row) return;
    if (row.isReturn) {
      onNotify('لا يمكن تعديل سطر مرتجع، يمكنك حذفه وإعادة تسجيله.', 'error');
      return;
    }
    setEditingId(row.id);
    setItemName(row.itemName);
    setQty(String(row.qty));
    setUnitPrice(String(row.unitPrice));
    setEstCost(String(row.estCost));
    setPaymentMode(row.paymentType);
    setCustomerName(row.customerName || '');
    itemInputRef.current?.focus();
  }

  function handleDelete() {
    if (role !== 'manager') {
      onNotify('حذف المبيعات مقيد بصلاحية مدير النظام فقط.', 'error');
      return;
    }
    if (!selectedId) {
      onNotify('حدد سطراً من الجدول لحذفه.', 'error');
      return;
    }
    onDeleteSale(selectedId);
    if (editingId === selectedId) resetForm();
    setSelectedId(null);
    setConfirmReturnRow(null);
    onNotify('تم حذف عملية البيع.');
  }

  function handleRequestReturn() {
    if (!selectedId) {
      onNotify('حدد سطراً من الجدول لتسجيل مرتجع له.', 'error');
      return;
    }
    const row = daySales.find((s) => s.id === selectedId);
    if (!row) return;
    if (row.isReturn || row.totalPrice < 0) {
      onNotify('هذا السطر مسجل كمرتجع بالفعل.', 'error');
      return;
    }
    setConfirmReturnRow(row);
  }

  function handleConfirmReturn() {
    if (!confirmReturnRow) return;
    onCreateSale({
      itemName: confirmReturnRow.itemName,
      category: confirmReturnRow.category,
      qty: confirmReturnRow.qty,
      unitPrice: confirmReturnRow.unitPrice,
      estCost: confirmReturnRow.estCost,
      paymentType: confirmReturnRow.paymentType,
      customerName: confirmReturnRow.customerName || '',
      notes: `مرتجع فاتورة ${confirmReturnRow.invoiceNo}`,
      saleDate: todayISO(),
      isReturn: true,
    });
    onNotify(
      `تم تسجيل مرتجع "${confirmReturnRow.itemName}" بقيمة ${formatMoney(Math.abs(confirmReturnRow.totalPrice))} ج.م.`
    );
    setConfirmReturnRow(null);
  }

  function handleOpenReceipt() {
    if (selectedId) {
      const found = daySales.find((s) => s.id === selectedId);
      if (found) {
        // Collect all rows of the same invoice if invoiceNo exists
        const invoiceGroup = found.invoiceNo
          ? sales.filter((s) => s.invoiceNo === found.invoiceNo)
          : [found];
        setReceiptIsPreview(false);
        setReceiptSales(invoiceGroup.length > 0 ? invoiceGroup : [found]);
        return;
      }
    }
    if (cashierMode === 'cart' && cartItems.length > 0) {
      handlePreviewCartReceipt();
      return;
    }
    if (daySales.length === 0) {
      onNotify('لا توجد مبيعات في هذا اليوم لطباعة البون.', 'error');
      return;
    }
    setReceiptIsPreview(false);
    setReceiptSales(daySales);
  }

  function handleExportCsv() {
    exportRowsToCsv(
      `مبيعات_${saleDate}`,
      [
        'رقم الفاتورة',
        'النوع',
        'الصنف / الخدمة',
        'الكمية',
        'سعر البيع',
        'الإجمالي',
        ...(role === 'manager' ? ['التكلفة التقديرية'] : []),
        'طريقة الدفع',
        'العميل',
        'ملاحظات',
      ],
      daySales.map((s) => [
        s.invoiceNo || '-',
        s.isReturn ? 'مرتجع' : 'بيع',
        s.itemName,
        s.qty,
        s.unitPrice,
        s.totalPrice,
        ...(role === 'manager' ? [s.estCost] : []),
        s.paymentType,
        s.customerName || '-',
        s.notes || '-',
      ])
    );
    onNotify('تم تصدير مبيعات اليوم إلى Excel CSV.');
  }

  const linePreviewTotal =
    (Number(qty) > 0 ? Number(qty) : 0) *
    (Number(unitPrice) > 0 ? Number(unitPrice) : 0);

  return (
    <div className="flex flex-col gap-3">
      {/* Top Bar: Quick Catalog Modal + Items Shortcut + Calculator Icon + Dual Mode Switch + Date Nav */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2 border-b border-[#E3EDF6]">
        <div className="flex flex-wrap items-center gap-2">
          {showQuickPickBtn && (
            <button
              type="button"
              onClick={() => setQuickCatalogOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#0E345A] hover:bg-[#123B63] text-white text-xs font-bold shadow-xs transition-colors whitespace-nowrap cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 text-amber-300" />
              <span>الاختيار السريع ({catalogItems.length})</span>
            </button>
          )}

          {showItemsBtn && (
            <button
              type="button"
              onClick={onOpenItemsScreen}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#2B629B] hover:bg-[#1E4F82] text-white text-xs font-bold shadow-xs transition-colors whitespace-nowrap cursor-pointer"
            >
              <Package className="w-3.5 h-3.5" />
              <span>شاشة الأصناف</span>
            </button>
          )}

          {showCalculatorBtn && (
            <button
              type="button"
              onClick={onOpenCalculator}
              title="الآلة الحاسبة"
              aria-label="الآلة الحاسبة"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-[#123B63] text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              <Calculator className="w-3.5 h-3.5 text-[#2B629B]" />
              <span>حاسبة</span>
            </button>
          )}

          {/* Dual Mode Switcher */}
          <div className="inline-flex items-center rounded border border-[#CBD9E6] bg-[#F1F5F9] p-0.5">
            <button
              type="button"
              onClick={() => onChangeCashierMode('cart')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                cashierMode === 'cart'
                  ? 'bg-[#0E345A] text-white shadow-xs'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              <ShoppingBag className="w-3 h-3" />
              <span>فاتورة مجمعة ({cartItems.length})</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeCashierMode('single')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                cashierMode === 'single'
                  ? 'bg-[#0E345A] text-white shadow-xs'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              <Layers className="w-3 h-3" />
              <span>سطر سريع</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setSaleDate(shiftDate(saleDate, -7))}
            title="أسبوع سابق"
            className="w-7 h-7 flex items-center justify-center rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-[#123B63] cursor-pointer"
          >
            <ChevronsRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setSaleDate(shiftDate(saleDate, -1))}
            title="اليوم السابق"
            className="w-7 h-7 flex items-center justify-center rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-[#123B63] cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <div className="px-3 h-7 flex items-center rounded border border-[#CBD9E6] bg-[#F8FAFC] text-xs font-bold text-[#123B63] font-num">
            {daySales.length} / {sales.length}
          </div>
          <button
            type="button"
            onClick={() => setSaleDate(shiftDate(saleDate, 1))}
            title="اليوم التالي"
            className="w-7 h-7 flex items-center justify-center rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-[#123B63] cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setSaleDate(todayISO())}
            title="اليوم الحالي"
            className="px-2.5 h-7 flex items-center gap-1 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-[#123B63] text-xs font-bold cursor-pointer"
          >
            <ChevronsLeft className="w-3.5 h-3.5" />
            <span>اليوم</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-bold text-[#1E3A5F]">تاريخ اليومية:</label>
          <div className="relative flex items-center">
            <Calendar className="w-3.5 h-3.5 text-[#2B629B] absolute right-2.5 pointer-events-none" />
            <input
              type="date"
              value={saleDate}
              onChange={(e) => setSaleDate(e.target.value)}
              className="bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded pr-8 pl-2.5 py-1 text-xs font-bold font-num text-[#0E345A] outline-none"
            />
          </div>
        </div>
      </div>

      {/* Form Fields Card + Barcode Scanner */}
      <form onSubmit={handleSubmit} className="space-y-2">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 items-center">
          <div className="lg:col-span-4 flex items-center gap-2">
            <span className="text-xs font-bold text-[#1E3A5F] whitespace-nowrap">
              الدفع:
            </span>
            <div className="flex items-center gap-1 flex-1">
              <button
                type="button"
                disabled={Boolean(editingId)}
                onClick={() => setPaymentMode('نقداً')}
                className={`flex-1 py-1.5 px-2 text-xs font-bold rounded border transition-colors whitespace-nowrap cursor-pointer ${
                  paymentMode === 'نقداً'
                    ? 'bg-[#2B629B] text-white border-[#2B629B]'
                    : 'bg-[#F1F5F9] text-[#334155] border-[#CBD9E6] hover:bg-[#E3EDF6]'
                } disabled:opacity-60`}
              >
                نقداً (كاش)
              </button>
              <button
                type="button"
                disabled={Boolean(editingId)}
                onClick={() => setPaymentMode('آجل')}
                className={`flex-1 py-1.5 px-2 text-xs font-bold rounded border transition-colors whitespace-nowrap cursor-pointer ${
                  paymentMode === 'آجل'
                    ? 'bg-[#2B629B] text-white border-[#2B629B]'
                    : 'bg-[#F1F5F9] text-[#334155] border-[#CBD9E6] hover:bg-[#E3EDF6]'
                } disabled:opacity-60`}
              >
                آجل / قسط
              </button>
            </div>
          </div>

          <div className="lg:col-span-3 flex items-center gap-1.5">
            <label className="text-xs font-bold text-[#1E3A5F] whitespace-nowrap">
              العميل:
            </label>
            <input
              type="text"
              list="erp-customers-list"
              disabled={paymentMode !== 'آجل' || Boolean(editingId)}
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder={
                paymentMode === 'آجل' ? 'اختر أو اكتب عميل...' : 'للآجل فقط'
              }
              className="flex-1 bg-[#EAF1F8] disabled:bg-slate-100 disabled:text-slate-400 border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2.5 py-1.5 text-xs text-slate-900 outline-none"
            />
            <datalist id="erp-customers-list">
              {customers.map((c) => (
                <option key={c.id} value={c.name} />
              ))}
            </datalist>
          </div>

          {showBarcodeField && (
            <div className="lg:col-span-3 flex items-center gap-1.5">
              <div className="relative flex-1 flex items-center">
                <Barcode className="w-3.5 h-3.5 text-[#2B629B] absolute right-2 pointer-events-none" />
                <input
                  ref={barcodeRef}
                  type="text"
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  onKeyDown={handleBarcodeScan}
                  placeholder="امسح الباركود (1001..1030) + Enter"
                  className="w-full bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded pr-7 pl-2 py-1.5 text-xs font-num outline-none"
                />
              </div>
              <label className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 whitespace-nowrap cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoSubmitBarcode}
                  onChange={(e) => setAutoSubmitBarcode(e.target.checked)}
                />
                <span>{cashierMode === 'cart' ? 'إضافة تلقائية' : 'بيع تلقائي'}</span>
              </label>
            </div>
          )}

          <div className="lg:col-span-2">
            {cashierMode === 'single' && !editingId ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setIsReturnEntry(false)}
                  className={`flex-1 py-1.5 px-2 text-[11px] font-bold rounded border cursor-pointer ${
                    !isReturnEntry
                      ? 'bg-[#123B63] text-white border-[#123B63]'
                      : 'bg-white text-slate-700 border-[#CBD9E6]'
                  }`}
                >
                  بيع
                </button>
                <button
                  type="button"
                  onClick={() => setIsReturnEntry(true)}
                  className={`flex-1 py-1.5 px-2 text-[11px] font-bold rounded border cursor-pointer ${
                    isReturnEntry
                      ? 'bg-rose-700 text-white border-rose-700'
                      : 'bg-white text-rose-700 border-rose-200'
                  }`}
                >
                  مرتجع
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setQuickCatalogOpen(true)}
                className="w-full py-1.5 px-2 rounded border border-[#CBD9E6] bg-[#EAF1F8] hover:bg-[#DCEBFA] text-[#123B63] text-[11px] font-bold whitespace-nowrap cursor-pointer"
              >
                فتح كروت الأصناف
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end bg-[#F8FAFC] p-3 rounded-md border border-[#E3EDF6]">
          <div className="md:col-span-5">
            <label className="block text-center text-[11px] font-bold text-[#1E3A5F] mb-1">
              الصنف أو الخدمة (اضغط لاختيار من الكروت)
            </label>
            <div className="relative flex items-center">
              <Package className="w-3.5 h-3.5 text-[#2B629B] absolute right-2.5 pointer-events-none" />
              <input
                ref={itemInputRef}
                type="text"
                value={itemName}
                onClick={() => setQuickCatalogOpen(true)}
                onChange={(e) => {
                  const v = e.target.value;
                  setItemName(v);
                  const match = catalogItems.find((it) => it.name === v);
                  if (match) {
                    setItemCategory(match.category);
                    setUnitPrice(String(match.salePrice));
                    setEstCost(String(match.estCost));
                  }
                }}
                placeholder="اضغط هنا لفتح كروت الأصناف وإضافتها..."
                className="w-full h-9 bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded pr-8 pl-2.5 text-xs text-slate-900 outline-none cursor-pointer text-center"
              />
            </div>
          </div>

          <div className="md:col-span-1">
            <label className="block text-center text-[11px] font-bold text-[#1E3A5F] mb-1">
              الكمية
            </label>
            <input
              type="number"
              step="0.1"
              min="0.1"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className="w-full h-9 bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2 text-xs font-num text-slate-900 outline-none text-center"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-center text-[11px] font-bold text-[#1E3A5F] mb-1">
              سعر الوحدة (ج.م)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
              placeholder="0.00"
              className="w-full h-9 bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2.5 text-xs font-num font-bold text-[#123B63] outline-none text-center"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-center text-[11px] font-bold text-[#1E3A5F] mb-1">
              التكلفة (ج.م)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              disabled={role !== 'manager'}
              value={role === 'manager' ? estCost : ''}
              onChange={(e) => setEstCost(e.target.value)}
              placeholder={role === 'manager' ? '0.00' : 'مقيد'}
              className="w-full h-9 bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] disabled:opacity-60 rounded px-2.5 text-xs font-num font-bold text-slate-700 outline-none text-center"
            />
          </div>

          <div className="md:col-span-2 flex items-center justify-end">
            <button
              type="submit"
              className={`w-full h-9 text-white text-xs font-bold px-3 rounded transition-colors whitespace-nowrap cursor-pointer inline-flex items-center justify-center gap-1 ${
                isReturnEntry && !editingId
                  ? 'bg-rose-700 hover:bg-rose-800'
                  : 'bg-[#123B63] hover:bg-[#0E345A]'
              }`}
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>
                {editingId
                  ? 'تحديث السطر'
                  : cashierMode === 'cart'
                  ? 'إضافة للسلة'
                  : isReturnEntry
                  ? 'تسجيل مرتجع'
                  : 'تسجيل البيع'}
              </span>
            </button>
          </div>
        </div>

        {linePreviewTotal > 0 && (
          <div className="flex items-center justify-end gap-2 text-xs text-[#123B63]">
            <span>إجمالي السطر الحالي:</span>
            <span className="font-bold font-num">
              {formatMoney(linePreviewTotal)} ج.م
            </span>
          </div>
        )}
      </form>

      {/* Active Multi-Item Invoice Cart Panel */}
      {cashierMode === 'cart' && !editingId && (
        <div className="border-2 border-[#2B629B] rounded-md bg-white overflow-hidden shadow-xs">
          <div className="bg-[#EAF1F8] border-b border-[#CBD9E6] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0E345A]">
              <ShoppingBag className="w-4 h-4 text-[#2B629B]" />
              <span>سلة الفاتورة المجمعة</span>
              <span className="font-num text-[#2B629B]">
                ({cartItems.length} صنف)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={tableFilter}
                onChange={(e) => setTableFilter(e.target.value)}
                placeholder="تصفية جدول اليوم..."
                className="bg-white border border-[#CBD9E6] rounded px-2 py-1 text-[11px] w-36 outline-none"
              />
              {cartItems.length > 0 && (
                <button
                  type="button"
                  onClick={resetCart}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>تفريغ السلة</span>
                </button>
              )}
            </div>
          </div>

          {cartItems.length === 0 ? (
            <div className="py-5 px-3 text-center text-xs text-slate-500 bg-[#F8FAFC]">
              السلة جاهزة: امسح الباركود أو اختر من الاختصارات السريعة أو أضف من شاشة الأصناف لتجميع فاتورة واحدة بخصم وحساب الباقي.
            </div>
          ) : (
            <div className="divide-y divide-[#E3EDF6]">
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#F8FAFC] text-[#123B63] border-b border-[#CBD9E6]">
                      <th className="py-1.5 px-2.5 text-center w-10">م</th>
                      <th className="py-1.5 px-3 text-right">الصنف / الخدمة</th>
                      <th className="py-1.5 px-2 text-center w-32">الكمية</th>
                      <th className="py-1.5 px-2.5 text-left w-28">سعر الوحدة</th>
                      <th className="py-1.5 px-2.5 text-left w-28">الإجمالي</th>
                      <th className="py-1.5 px-2 text-center w-14">حذف</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cartItems.map((it, idx) => (
                      <tr key={it.id} className="border-b border-[#EEF3F8]">
                        <td className="py-1.5 px-2.5 text-center font-num text-slate-500">
                          {idx + 1}
                        </td>
                        <td className="py-1.5 px-3 font-bold text-slate-900">
                          {it.itemName}
                        </td>
                        <td className="py-1.5 px-2">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                onSetCartItems((prev) =>
                                  prev
                                    .map((c) =>
                                      c.id === it.id
                                        ? {
                                            ...c,
                                            qty: Math.max(
                                              0.5,
                                              Number((c.qty - 1).toFixed(2))
                                            ),
                                          }
                                        : c
                                    )
                                )
                              }
                              className="w-6 h-6 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] flex items-center justify-center text-[#123B63] cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <input
                              type="number"
                              step="0.1"
                              min="0.1"
                              value={it.qty}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                if (!Number.isFinite(val) || val <= 0) return;
                                onSetCartItems((prev) =>
                                  prev.map((c) =>
                                    c.id === it.id ? { ...c, qty: val } : c
                                  )
                                );
                              }}
                              className="w-12 text-center bg-[#EAF1F8] border border-[#CBD9E6] rounded py-0.5 text-xs font-num font-bold outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                onSetCartItems((prev) =>
                                  prev.map((c) =>
                                    c.id === it.id
                                      ? {
                                          ...c,
                                          qty: Number((c.qty + 1).toFixed(2)),
                                        }
                                      : c
                                  )
                                )
                              }
                              className="w-6 h-6 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] flex items-center justify-center text-[#123B63] cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                        <td className="py-1.5 px-2.5 text-left">
                          <input
                            type="number"
                            step="0.01"
                            min="0.1"
                            value={it.unitPrice}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              if (!Number.isFinite(val) || val < 0) return;
                              onSetCartItems((prev) =>
                                prev.map((c) =>
                                  c.id === it.id ? { ...c, unitPrice: val } : c
                                )
                              );
                            }}
                            className="w-24 bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-1.5 py-1 text-xs font-num font-bold text-[#123B63] text-center outline-none"
                          />
                        </td>
                        <td className="py-1.5 px-2.5 text-center font-extrabold font-num text-[#123B63] whitespace-nowrap">
                          {formatMoney(it.qty * it.unitPrice)} ج.م
                        </td>
                        <td className="py-1.5 px-2 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              onSetCartItems((prev) =>
                                prev.filter((c) => c.id !== it.id)
                              )
                            }
                            className="p-1 rounded text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="إزالة من السلة"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Settlement Bar: Discount, Net, Paid, Change & Checkout */}
              <div className="bg-[#F8FAFC] p-3 grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-end">
                <div className="lg:col-span-2 text-center">
                  <div className="text-[11px] font-bold text-slate-600 mb-1">
                    الإجمالي قبل الخصم
                  </div>
                  <div className="h-9 bg-white border border-[#CBD9E6] rounded px-2 flex items-center justify-center gap-1 text-xs font-extrabold font-num text-[#123B63]">
                    <span>{formatMoney(cartSummary.gross)}</span>
                    <span className="text-[10px] text-[#2B629B]">ج.م</span>
                  </div>
                </div>

                <div className="lg:col-span-3 text-center">
                  <label className="block text-[11px] font-bold text-[#1E3A5F] mb-1">
                    خصم الفاتورة
                  </label>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={discountInput}
                      onChange={(e) => setDiscountInput(e.target.value)}
                      placeholder="0.00"
                      className="flex-1 h-9 bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] rounded px-2 text-xs font-num font-bold text-[#123B63] text-center outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDiscountType((prev) =>
                          prev === 'fixed' ? 'percent' : 'fixed'
                        )
                      }
                      className="h-9 px-2.5 rounded border border-[#CBD9E6] bg-[#EAF1F8] text-[#123B63] text-[11px] font-bold cursor-pointer"
                    >
                      {discountType === 'fixed' ? 'ج.م' : '%'}
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-2 text-center">
                  <div className="text-[11px] font-bold text-slate-600 mb-1">الصافي المطلوب</div>
                  <div className="h-9 bg-[#123B63] border border-[#0E345A] rounded px-2 flex items-center justify-center gap-1 text-xs font-extrabold font-num text-white">
                    <span>{formatMoney(cartSummary.netTotal)}</span>
                    <span className="text-[10px] text-[#BAE6FD]">ج.م</span>
                  </div>
                </div>

                <div className="lg:col-span-2 text-center">
                  <label className="block text-[11px] font-bold text-[#1E3A5F] mb-1">
                    المدفوع (لحساب الباقي)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    disabled={paymentMode === 'آجل'}
                    value={paymentMode === 'آجل' ? '' : paidInput}
                    onChange={(e) => setPaidInput(e.target.value)}
                    placeholder={
                      paymentMode === 'آجل'
                        ? 'آجل'
                        : formatMoney(cartSummary.netTotal)
                    }
                    className="w-full h-9 bg-[#EAF1F8] border border-[#CBD9E6] focus:bg-white focus:border-[#2B629B] disabled:opacity-60 rounded px-2 text-xs font-num font-bold text-[#123B63] text-center outline-none"
                  />
                </div>

                <div className="lg:col-span-3 flex flex-wrap items-center justify-between gap-2">
                  {cartSummary.hasPaid && paymentMode === 'نقداً' && (
                    <div className="text-xs">
                      <span className="text-slate-600">الباقي: </span>
                      <span
                        className={`font-extrabold font-num ${
                          cartSummary.changeAmount >= 0
                            ? 'text-emerald-700'
                            : 'text-rose-700'
                        }`}
                      >
                        {formatMoney(cartSummary.changeAmount)} ج.م
                      </span>
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-1.5 mr-auto">
                    <button
                      type="button"
                      onClick={handleHoldInvoice}
                      title="تعليق الفاتورة مؤقتاً لخدمة عميل آخر"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold whitespace-nowrap cursor-pointer"
                    >
                      <PauseCircle className="w-3.5 h-3.5" />
                      <span>تعليق</span>
                    </button>
                    <button
                      type="button"
                      onClick={handlePreviewCartReceipt}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#CBD9E6] bg-[#EAF1F8] hover:bg-[#DCEBFA] text-[#123B63] text-xs font-bold whitespace-nowrap cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>معاينة البون</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCheckoutCart(false)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-[#123B63] bg-white hover:bg-[#EAF1F8] text-[#123B63] text-xs font-bold whitespace-nowrap cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>حفظ الفاتورة</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCheckoutCart(true)}
                      title="اختصار F9"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#123B63] hover:bg-[#0E345A] text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      <span>اعتماد + بون 80mm (F9)</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {heldInvoices.length > 0 && (
            <div className="bg-amber-50/70 border border-amber-200 rounded px-3 py-2 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-900">
                <PauseCircle className="w-3.5 h-3.5" />
                <span>فواتير معلّقة ({heldInvoices.length}):</span>
              </span>
              {heldInvoices.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => handleRestoreHeldInvoice(h.id)}
                  className="px-2.5 py-1 rounded border border-amber-300 bg-white hover:bg-amber-100 text-amber-900 text-[11px] font-bold cursor-pointer"
                >
                  {h.label} ({h.items.length} أصناف · {h.createdAt})
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Inline Return Confirmation Strip */}
      {confirmReturnRow && (
        <div className="bg-rose-50 border border-rose-200 rounded px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="font-bold text-rose-900">
            تأكيد تسجيل مرتجع للصنف "{confirmReturnRow.itemName}" (الكمية:{' '}
            <span className="font-num">{confirmReturnRow.qty}</span> · المبلغ:{' '}
            <span className="font-num">
              {formatMoney(Math.abs(confirmReturnRow.totalPrice))} ج.م
            </span>
            )؟
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleConfirmReturn}
              className="px-3 py-1 rounded bg-rose-700 hover:bg-rose-800 text-white font-bold cursor-pointer"
            >
              نعم، تسجيل المرتجع
            </button>
            <button
              type="button"
              onClick={() => setConfirmReturnRow(null)}
              className="px-3 py-1 rounded border border-rose-300 bg-white text-rose-800 font-bold cursor-pointer"
            >
              إلغاء
            </button>
          </div>
        </div>
      )}

      {/* ERP Data Grid Table */}
      <div className="border border-[#CBD9E6] rounded overflow-x-auto bg-white">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="border-b-2">
              <th className="py-2 px-2 text-center font-bold border-l w-10">
                م
              </th>
              <th className="py-2 px-2 text-center font-bold border-l w-24">
                رقم الفاتورة
              </th>
              <th className="py-2 px-3 text-center font-bold border-l">
                الصنف / الخدمة
              </th>
              <th className="py-2 px-2 text-center font-bold border-l w-16">
                الكمية
              </th>
              <th className="py-2 px-2 text-center font-bold border-l w-24">
                سعر البيع
              </th>
              <th className="py-2 px-2 text-center font-bold border-l w-24">
                الإجمالي
              </th>
              {role === 'manager' && (
                <th className="py-2 px-2 text-center font-bold border-l w-24">
                  التكلفة
                </th>
              )}
              <th className="py-2 px-2 text-center font-bold w-32">
                طريقة الدفع
              </th>
            </tr>
          </thead>
          <tbody>
            {daySales.length === 0 ? (
              <tr>
                <td
                  colSpan={role === 'manager' ? 8 : 7}
                  className="py-10 text-center text-slate-500 text-xs"
                >
                  لا توجد مبيعات مسجلة في تاريخ{' '}
                  <span className="font-num font-bold">{saleDate}</span>. اضغط على خانة الصنف لاختيار الأصناف من الكروت.
                </td>
              </tr>
            ) : (
              daySales.map((s, idx) => {
                const isSelected = selectedId === s.id;
                const isRet = Boolean(s.isReturn || s.totalPrice < 0);
                return (
                  <tr
                    key={s.id}
                    onClick={() => setSelectedId(isSelected ? null : s.id)}
                    className={`border-b cursor-pointer transition-colors ${
                      isSelected ? 'ring-2 ring-inset ring-[#2B629B]' : ''
                    }`}
                  >
                    <td className="py-2 px-2 text-center font-num border-l">
                      {idx + 1}
                    </td>
                    <td className="py-2 px-2 text-center font-num text-[11px] font-semibold border-l">
                      {s.invoiceNo || '-'}
                    </td>
                    <td className="py-2 px-3 text-center font-bold border-l">
                      {isRet && (
                        <span className="text-rose-700 ml-1">[مرتجع]</span>
                      )}
                      {s.itemName}
                    </td>
                    <td className="py-2 px-2 text-center font-num border-l">
                      {s.qty}
                    </td>
                    <td className="py-2 px-2 text-center font-num border-l">
                      {formatMoney(s.unitPrice)}
                    </td>
                    <td
                      className={`py-2 px-2 text-center font-bold font-num border-l ${
                        isRet ? 'text-rose-700' : ''
                      }`}
                    >
                      {formatMoney(s.totalPrice)}
                    </td>
                    {role === 'manager' && (
                      <td className="py-2 px-2 text-center font-num border-l">
                        {formatMoney(s.estCost)}
                      </td>
                    )}
                    <td className="py-2 px-2 text-center">
                      {s.paymentType === 'نقداً' ? (
                        <span className="text-emerald-700 font-semibold">
                          نقداً
                        </span>
                      ) : (
                        <span className="text-rose-700 font-bold">
                          آجل ({s.customerName || 'عميل'})
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* 4 Independent Summary Cards — Each card has its own customizable colors & font sizes */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="sum-card-cash rounded-md px-3 py-2 text-center flex flex-col justify-between gap-1">
          <span className="sum-card-label text-[11px] font-bold">
            صافي مبيعات الكاش (نقداً)
          </span>
          <div className="sum-card-body">
            <span className="sum-card-num">{formatMoney(stats.cashSum)}</span>
            <span className="sum-card-cur">ج.م</span>
          </div>
        </div>
        <div className="sum-card-credit rounded-md px-3 py-2 text-center flex flex-col justify-between gap-1">
          <span className="sum-card-label text-[11px] font-bold">
            مبيعات الآجل · المرتجعات
          </span>
          <div className="sum-card-body">
            <span className="sum-card-num">{formatMoney(stats.creditSum)}</span>
            <span className="sum-card-cur">·</span>
            <span className="sum-card-num">{formatMoney(stats.returnsSum)}</span>
          </div>
        </div>
        <div className="sum-card-profit rounded-md px-3 py-2 text-center flex flex-col justify-between gap-1">
          <span className="sum-card-label text-[11px] font-bold">
            صافي ربح المبيعات
          </span>
          <div className="sum-card-body">
            {role === 'manager' ? (
              <>
                <span className="sum-card-num">{formatMoney(stats.profit)}</span>
                <span className="sum-card-cur">ج.م</span>
              </>
            ) : (
              <span className="sum-card-cur">مقيد للمدير</span>
            )}
          </div>
        </div>
        <div className="sum-card-today rounded-md px-3 py-2 text-center flex flex-col justify-between gap-1">
          <span className="sum-card-label text-[11px] font-bold">
            صافي مبيعات اليوم
          </span>
          <div className="sum-card-body">
            <span className="sum-card-num">{formatMoney(stats.grandTotal)}</span>
            <span className="sum-card-cur">ج.م</span>
          </div>
        </div>
      </div>

      {/* Unified Bottom Action Bar */}
      <div className="pt-2 border-t border-[#CBD9E6] flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={resetForm}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-[#123B63] text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>إضافة</span>
          </button>
          <button
            type="button"
            onClick={handleStartEdit}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-[#123B63] text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>تعديل</span>
          </button>
          <button
            type="button"
            onClick={handleRequestReturn}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>مرتجع</span>
          </button>
          {role === 'manager' && (
            <button
              type="button"
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>حذف</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => handleSubmit()}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded bg-[#123B63] hover:bg-[#0E345A] text-white text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>
              {editingId
                ? 'حفظ التعديل'
                : cashierMode === 'cart'
                ? 'إضافة للسلة'
                : 'حفظ البيع'}
            </span>
          </button>
          <button
            type="button"
            onClick={resetForm}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-slate-700 text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>تراجع</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenSearch}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-[#123B63] text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <span>بحث</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-[#123B63] text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
            <span>Excel</span>
          </button>
          <button
            type="button"
            onClick={handleOpenReceipt}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-[#123B63] text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>بون كاشير 80mm</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-[#123B63] text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>طباعة</span>
          </button>
        </div>
      </div>

      <QuickCatalogModal
        open={quickCatalogOpen}
        items={catalogItems}
        cartItems={cartItems}
        onAddItemToCart={handleQuickPickFromModal}
        onPreviewCartReceipt={() => {
          setQuickCatalogOpen(false);
          handlePreviewCartReceipt();
        }}
        onClose={() => setQuickCatalogOpen(false)}
      />

      {receiptSales && (
        <ThermalReceiptModal
          sales={receiptSales}
          template={invoiceTemplate}
          title={
            receiptIsPreview
              ? 'معاينة الفاتورة الحالية (80mm)'
              : 'إيصال مبيعات كاشير (80mm)'
          }
          isPreview={receiptIsPreview}
          onConfirmInvoice={
            receiptIsPreview
              ? () => {
                  setReceiptSales(null);
                  setReceiptIsPreview(false);
                  handleCheckoutCart(true);
                }
              : undefined
          }
          onClose={() => {
            setReceiptSales(null);
            setReceiptIsPreview(false);
          }}
        />
      )}
    </div>
  );
}
