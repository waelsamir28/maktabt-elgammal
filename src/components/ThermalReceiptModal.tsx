import { useEffect } from 'react';
import { Printer, X, CheckCircle2 } from 'lucide-react';
import type { InvoiceTemplate, SaleRecord } from '../types/erp';
import { formatMoney } from '../lib/erpService';
import { DEFAULT_INVOICE_TEMPLATES } from '../lib/defaultSettings';

interface ThermalReceiptModalProps {
  sales: SaleRecord[];
  title?: string;
  template?: InvoiceTemplate;
  isPreview?: boolean;
  onConfirmInvoice?: () => void;
  onClose: () => void;
}

export function ReceiptPaper({
  sales,
  template,
  isPreview = false,
}: {
  sales: SaleRecord[];
  template: InvoiceTemplate;
  isPreview?: boolean;
}) {
  const uniqueInvoices = new Set(
    sales.map((s) => s.invoiceNo).filter(Boolean)
  );
  const isSingleInvoice = sales.length > 0 && uniqueInvoices.size <= 1;
  const firstSale = sales[0];

  const netTotal = sales.reduce((acc, s) => acc + s.totalPrice, 0);
  const grossTotal = sales.reduce((acc, s) => {
    if (typeof s.lineGrossTotal === 'number') return acc + s.lineGrossTotal;
    const raw = s.unitPrice * s.qty;
    return acc + (s.isReturn ? -raw : raw);
  }, 0);
  const discountAmount = Math.max(0, Number((grossTotal - netTotal).toFixed(2)));
  const hasAnyReturn = sales.some((s) => s.isReturn);
  const paidAmount =
    isSingleInvoice && typeof firstSale?.paidAmount === 'number'
      ? firstSale.paidAmount
      : undefined;
  const changeAmount =
    isSingleInvoice && typeof firstSale?.changeAmount === 'number'
      ? firstSale.changeAmount
      : paidAmount !== undefined
      ? Math.max(0, Number((paidAmount - netTotal).toFixed(2)))
      : undefined;

  const nowStr = new Date().toLocaleTimeString('ar-EG', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const sizeClass =
    template.fontSize === 'base'
      ? 'text-sm'
      : template.fontSize === 'sm'
      ? 'text-[13px]'
      : 'text-xs';

  const weightClass = template.isBold ? 'font-bold' : 'font-medium';
  const accent = template.accentColor || '#0E345A';
  const isA4 = template.layout === 'invoice_a4';
  const isTable = template.layout === 'table' || isA4;
  const isBoxed = template.layout === 'boxed';
  const isTicket = template.layout === 'ticket';

  const wrapperClass = isA4
    ? 'w-full max-w-[420px] border-2 rounded-md p-4'
    : template.layout === 'table'
    ? 'w-[310px] border-2 rounded-sm p-3.5'
    : template.layout === 'boxed'
    ? 'w-[310px] border-2 rounded-lg overflow-hidden p-0'
    : template.layout === 'ticket'
    ? 'w-[300px] border-2 border-dashed rounded-xl p-3.5'
    : template.layout === 'modern'
    ? 'w-[300px] border-2 rounded-md p-4'
    : template.layout === 'elegant'
    ? 'w-[305px] border-4 border-double p-4'
    : template.layout === 'compact'
    ? 'w-[285px] border border-solid p-2.5'
    : 'w-[300px] border border-dashed p-4';

  const invoiceLabel = isPreview
    ? 'معاينة مؤقتة'
    : isSingleInvoice
    ? firstSale?.invoiceNo || '#INV-1'
    : `يومية ${firstSale?.saleDate || ''}`;

  return (
    <div
      className={`receipt-print-area shrink-0 h-fit bg-white text-slate-900 shadow-xs space-y-2.5 ${wrapperClass} ${sizeClass} ${weightClass}`}
      style={{
        borderColor:
          template.layout === 'classic' ? '#cbd5e1' : accent,
        backgroundColor: '#ffffff',
        color: '#0f172a',
      }}
    >
      {/* Header */}
      {isBoxed ? (
        <div
          className="px-4 py-3 text-center text-white"
          style={{ backgroundColor: accent, color: '#ffffff' }}
        >
          {template.showLogo && (
            <div className="w-9 h-9 mx-auto mb-1.5 rounded-full bg-white/20 flex items-center justify-center text-sm font-extrabold">
              ج
            </div>
          )}
          <div className="text-base font-extrabold">{template.storeTitle || 'مكتبة الجمال'}</div>
          {template.storeSubtitle && (
            <div className="text-[10px] opacity-90 mt-0.5">{template.storeSubtitle}</div>
          )}
        </div>
      ) : isA4 ? (
        <div
          className="flex items-center justify-between gap-3 pb-3 border-b-2"
          style={{ borderColor: accent }}
        >
          <div className="flex items-center gap-2.5">
            {template.showLogo && (
              <div
                className="w-11 h-11 rounded-md flex items-center justify-center text-white text-base font-extrabold shrink-0"
                style={{ backgroundColor: accent, color: '#ffffff' }}
              >
                ج
              </div>
            )}
            <div>
              <div className="text-base font-extrabold" style={{ color: accent }}>
                {template.storeTitle || 'مكتبة الجمال'}
              </div>
              {template.storeSubtitle && (
                <div className="text-[10px] text-slate-600">{template.storeSubtitle}</div>
              )}
            </div>
          </div>
          <div className="text-center border rounded px-2.5 py-1" style={{ borderColor: accent }}>
            <div className="text-[10px] text-slate-500">فاتورة مبيعات</div>
            <div className="text-xs font-extrabold font-num" style={{ color: accent }}>
              {invoiceLabel}
            </div>
          </div>
        </div>
      ) : (
        <div
          className={`text-center pb-2.5 ${
            template.layout === 'modern' || template.layout === 'table'
              ? 'border-b-2'
              : template.layout === 'elegant'
              ? 'border-b-4 border-double'
              : 'border-b border-dashed'
          }`}
          style={{
            borderColor: template.layout === 'classic' ? '#94a3b8' : accent,
          }}
        >
          {template.showLogo && (
            <div
              className="w-10 h-10 mx-auto mb-1.5 rounded-md flex items-center justify-center text-white text-sm font-extrabold"
              style={{ backgroundColor: accent, color: '#ffffff' }}
            >
              ج
            </div>
          )}
          <div className="text-base font-extrabold" style={{ color: accent }}>
            {template.storeTitle || 'مكتبة الجمال'}
          </div>
          {template.storeSubtitle && (
            <div className="text-[11px] text-slate-600 mt-0.5">
              {template.storeSubtitle}
            </div>
          )}
          {hasAnyReturn && (
            <div className="mt-1 text-[11px] font-extrabold text-rose-700">
              *** إيصال مرتجع / تسوية ***
            </div>
          )}
        </div>
      )}

      <div className={isBoxed ? 'px-3.5 pb-3.5 space-y-2.5' : 'space-y-2.5'}>
        {/* Meta section */}
        {(template.showInvoiceNo ||
          template.showDate ||
          template.showCashier ||
          (template.showItemCount && isSingleInvoice)) && (
          <div
            className={`${
              isTable || isBoxed
                ? 'grid grid-cols-2 gap-1.5 p-2 rounded border text-[10px]'
                : 'space-y-1 text-[11px] pb-2 border-b border-dashed border-slate-300'
            }`}
            style={
              isTable || isBoxed
                ? { borderColor: '#cbd5e1', backgroundColor: '#f8fafc' }
                : undefined
            }
          >
            {template.showInvoiceNo && !isA4 && (
              <div className={isTable || isBoxed ? 'text-center' : 'flex justify-between'}>
                <span className="text-slate-500">رقم الفاتورة: </span>
                <span className="font-bold font-num text-slate-900">{invoiceLabel}</span>
              </div>
            )}
            {template.showDate && (
              <div className={isTable || isBoxed ? 'text-center' : 'flex justify-between'}>
                <span className="text-slate-500">التاريخ: </span>
                <span className="font-num text-slate-900">
                  {firstSale?.saleDate || ''} {nowStr}
                </span>
              </div>
            )}
            {template.showCashier && (
              <div className={isTable || isBoxed ? 'text-center' : 'flex justify-between'}>
                <span className="text-slate-500">الكاشير: </span>
                <span className="text-slate-900">{firstSale?.cashierName || 'مدير النظام'}</span>
              </div>
            )}
            {template.showItemCount && isSingleInvoice && (
              <div className={isTable || isBoxed ? 'text-center' : 'flex justify-between'}>
                <span className="text-slate-500">عدد الأصناف: </span>
                <span className="font-num font-bold text-slate-900">{sales.length}</span>
              </div>
            )}
          </div>
        )}

        {/* Line Items Section — Distinct Layout per Template */}
        {isBoxed ? (
          <div className="space-y-1.5">
            {sales.map((s) => {
              const rowGross =
                typeof s.lineGrossTotal === 'number'
                  ? s.lineGrossTotal
                  : s.isReturn
                  ? -(s.unitPrice * s.qty)
                  : s.unitPrice * s.qty;
              return (
                <div
                  key={s.id}
                  className="border rounded p-2 flex items-center justify-between gap-2 text-[11px]"
                  style={{ borderColor: '#cbd5e1', backgroundColor: '#f8fafc' }}
                >
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate">
                      {s.isReturn ? `مرتجع: ${s.itemName}` : s.itemName}
                    </div>
                    <div className="text-[10px] text-slate-500 font-num">
                      {s.qty} × {formatMoney(s.unitPrice)} ج.م
                    </div>
                  </div>
                  <div
                    className={`font-extrabold font-num whitespace-nowrap px-2 py-0.5 rounded ${
                      rowGross < 0 ? 'text-rose-700' : ''
                    }`}
                    style={{
                      color: rowGross < 0 ? '#be123c' : accent,
                      backgroundColor: '#e2e8f0',
                    }}
                  >
                    {formatMoney(rowGross)}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <table
            className={`receipt-table w-full text-[11px] border-collapse ${
              isTable ? 'border' : ''
            }`}
            style={isTable ? { borderColor: accent } : undefined}
          >
            <thead>
              <tr
                style={
                  isTable
                    ? { backgroundColor: accent, color: '#ffffff' }
                    : {
                        borderBottom: `1.5px solid ${
                          template.layout === 'classic' ? '#64748b' : accent
                        }`,
                        color: '#334155',
                      }
                }
              >
                <th className={`py-1.5 px-1.5 text-center ${isTable ? 'border-l border-white/30' : ''}`}>
                  الصنف
                </th>
                <th className={`py-1.5 px-1 text-center w-9 ${isTable ? 'border-l border-white/30' : ''}`}>
                  ك
                </th>
                <th className={`py-1.5 px-1 text-center w-14 ${isTable ? 'border-l border-white/30' : ''}`}>
                  السعر
                </th>
                <th className="py-1.5 px-1 text-center w-16">الإجمالي</th>
              </tr>
            </thead>
            <tbody>
              {sales.map((s, idx) => {
                const rowGross =
                  typeof s.lineGrossTotal === 'number'
                    ? s.lineGrossTotal
                    : s.isReturn
                    ? -(s.unitPrice * s.qty)
                    : s.unitPrice * s.qty;
                return (
                  <tr
                    key={s.id}
                    className={
                      isTable
                        ? 'border-b'
                        : 'border-b border-dotted border-slate-200'
                    }
                    style={{
                      borderColor: isTable ? '#94a3b8' : undefined,
                      backgroundColor:
                        isTable && idx % 2 === 1 ? '#f1f5f9' : '#ffffff',
                    }}
                  >
                    <td
                      className={`py-1.5 px-1.5 text-center font-semibold text-slate-900 ${
                        isTable ? 'border-l border-slate-300' : ''
                      }`}
                    >
                      {s.isReturn ? `مرتجع: ${s.itemName}` : s.itemName}
                    </td>
                    <td
                      className={`py-1.5 px-1 text-center font-num text-slate-800 ${
                        isTable ? 'border-l border-slate-300' : ''
                      }`}
                    >
                      {s.qty}
                    </td>
                    <td
                      className={`py-1.5 px-1 text-center font-num text-slate-800 ${
                        isTable ? 'border-l border-slate-300' : ''
                      }`}
                    >
                      {formatMoney(s.unitPrice)}
                    </td>
                    <td
                      className={`py-1.5 px-1 text-center font-bold font-num ${
                        rowGross < 0 ? 'text-rose-700' : 'text-slate-900'
                      }`}
                    >
                      {formatMoney(rowGross)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        {/* Totals */}
        <div
          className={`pt-2 space-y-1 ${
            template.layout === 'modern' || isTable
              ? 'border-t-2'
              : template.layout === 'elegant'
              ? 'border-t-4 border-double'
              : 'border-t border-dashed'
          }`}
          style={{
            borderColor: template.layout === 'classic' ? '#94a3b8' : accent,
          }}
        >
          {template.showDiscountBreakdown && discountAmount > 0 && (
            <>
              <div className="flex justify-between text-[11px] text-slate-600">
                <span>الإجمالي قبل الخصم:</span>
                <span className="font-num">{formatMoney(grossTotal)} ج.م</span>
              </div>
              <div className="flex justify-between text-[11px] text-rose-700 font-semibold">
                <span>خصم الفاتورة:</span>
                <span className="font-num">-{formatMoney(discountAmount)} ج.م</span>
              </div>
            </>
          )}

          <div
            className={`flex justify-between items-center text-sm font-extrabold ${
              isBoxed || isTicket || isTable
                ? 'px-2.5 py-2 rounded text-white'
                : template.layout === 'modern'
                ? 'p-1.5 rounded border'
                : ''
            }`}
            style={
              isBoxed || isTicket || isTable
                ? { backgroundColor: accent, color: '#ffffff' }
                : {
                    color: accent,
                    borderColor:
                      template.layout === 'modern' ? accent : undefined,
                  }
            }
          >
            <span>{netTotal < 0 ? 'صافي المرتجع' : 'الصافي المستحق'}</span>
            <span className="font-num">{formatMoney(netTotal)} ج.م</span>
          </div>

          {template.showPaymentType && isSingleInvoice && firstSale && (
            <div className="flex justify-between text-[11px] text-slate-600 pt-0.5">
              <span>طريقة الدفع:</span>
              <span>
                {firstSale.paymentType === 'آجل'
                  ? `آجل (${firstSale.customerName || 'عميل'})`
                  : 'نقداً (كاش)'}
              </span>
            </div>
          )}

          {template.showPaidAndChange &&
            paidAmount !== undefined &&
            paidAmount > 0 && (
              <>
                <div className="flex justify-between text-[11px] text-slate-700">
                  <span>المدفوع من العميل:</span>
                  <span className="font-num font-bold">
                    {formatMoney(paidAmount)} ج.م
                  </span>
                </div>
                <div className="flex justify-between text-[11px] text-emerald-700 font-bold">
                  <span>الباقي للعميل:</span>
                  <span className="font-num">
                    {formatMoney(changeAmount ?? 0)} ج.م
                  </span>
                </div>
              </>
            )}
        </div>

        {isA4 && (
          <div className="grid grid-cols-2 gap-4 pt-3 text-[10px] text-center text-slate-500">
            <div className="border-t border-slate-300 pt-1">توقيع المستلم</div>
            <div className="border-t border-slate-300 pt-1">توقيع المحاسب / الكاشير</div>
          </div>
        )}

        {template.footerText && (
          <div className="text-center text-[10px] text-slate-500 pt-2 border-t border-dashed border-slate-300">
            {template.footerText}
          </div>
        )}
      </div>
    </div>
  );
}

export function ThermalReceiptModal({
  sales,
  title = 'إيصال مبيعات كاشير (80mm)',
  template,
  isPreview = false,
  onConfirmInvoice,
  onClose,
}: ThermalReceiptModalProps) {
  const activeTemplate = template || DEFAULT_INVOICE_TEMPLATES[0];

  useEffect(() => {
    const cleanup = () => document.body.classList.remove('printing-receipt');
    window.addEventListener('afterprint', cleanup);
    return () => {
      window.removeEventListener('afterprint', cleanup);
      cleanup();
    };
  }, []);

  function handlePrintReceipt() {
    document.body.classList.add('printing-receipt');
    window.print();
    setTimeout(() => {
      document.body.classList.remove('printing-receipt');
    }, 600);
  }

  return (
    <div
      className="receipt-modal-backdrop fixed inset-0 z-50 bg-[#0E345A]/50 backdrop-blur-[1px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className={`receipt-modal-dialog bg-white rounded-lg border border-[#CBD9E6] shadow-2xl overflow-hidden w-full ${
          activeTemplate.layout === 'invoice_a4' ? 'max-w-lg' : 'max-w-sm'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="erp-window-bar text-white px-4 py-2.5 flex items-center justify-between no-print">
          <span className="text-xs font-bold">{title}</span>
          <button
            type="button"
            onClick={onClose}
            className="btn-plain p-1 rounded hover:bg-white/15 cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isPreview && (
          <div className="bg-amber-50 border-b border-amber-200 px-3 py-1.5 text-[11px] font-bold text-amber-800 text-center no-print">
            معاينة الفاتورة قبل الحفظ النهائي — يمكنك الاعتماد أو التعديل
          </div>
        )}

        <div className="receipt-scroll-wrap p-4 bg-slate-100 flex flex-col items-center overflow-y-auto max-h-[75vh]">
          <ReceiptPaper
            sales={sales}
            template={activeTemplate}
            isPreview={isPreview}
          />
        </div>

        <div className="px-4 py-3 bg-[#F8FAFC] border-t border-[#CBD9E6] flex items-center justify-between gap-2 no-print">
          {isPreview && onConfirmInvoice ? (
            <button
              type="button"
              onClick={onConfirmInvoice}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>اعتماد وحفظ الفاتورة</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handlePrintReceipt}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#123B63] hover:bg-[#0E345A] text-white text-xs font-bold rounded cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة الفاتورة</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 border border-[#CBD9E6] bg-white text-slate-700 text-xs font-bold rounded cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
}
