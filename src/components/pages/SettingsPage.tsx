import { useState } from 'react';
import {
  Type,
  EyeOff,
  Receipt,
  Plus,
  Trash2,
  CheckCircle2,
  RotateCcw,
  Palette,
  Sparkles,
  Layers,
  Table2,
} from 'lucide-react';
import type {
  AppSettings,
  AppThemeId,
  ButtonAnimationOption,
  ButtonDepthOption,
  ButtonShapeOption,
  ErpTab,
  FontSizeOption,
  FontWeightOption,
  InvoiceLayoutStyle,
  InvoiceTemplate,
  NetSalesBoxStyle,
  SaleRecord,
  SummaryBoxesSettings,
  TableColorSettings,
  UiVisibilitySettings,
} from '../../types/erp';
import {
  DEFAULT_APP_SETTINGS,
  FONT_FAMILY_OPTIONS,
} from '../../lib/defaultSettings';
import { APP_THEMES, type AppThemeDefinition } from '../../lib/themes';
import { todayISO } from '../../lib/erpService';
import { ReceiptPaper } from '../ThermalReceiptModal';

interface SettingsPageProps {
  settings: AppSettings;
  modules: { id: ErpTab; label: string }[];
  onChangeSettings: (next: AppSettings) => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

const SAMPLE_RECEIPT_SALES: SaleRecord[] = [
  {
    id: 'smp_1',
    invoiceNo: 'INV-1025',
    ownerId: 'demo',
    itemName: 'كشكول سلك 100 ورقة',
    qty: 2,
    unitPrice: 35,
    estCost: 22,
    totalPrice: 70,
    lineGrossTotal: 70,
    paymentType: 'نقداً',
    saleDate: todayISO(),
    cashierName: 'مدير النظام',
    paidAmount: 100,
    changeAmount: 15,
  },
  {
    id: 'smp_2',
    invoiceNo: 'INV-1025',
    ownerId: 'demo',
    itemName: 'طقم أقلام جاف أزرق',
    qty: 1,
    unitPrice: 20,
    estCost: 12,
    totalPrice: 15,
    lineGrossTotal: 20,
    discountAmount: 5,
    paymentType: 'نقداً',
    saleDate: todayISO(),
    cashierName: 'مدير النظام',
    paidAmount: 100,
    changeAmount: 15,
  },
];

const VISIBILITY_LABELS: {
  key: keyof Omit<UiVisibilitySettings, 'hiddenModules'>;
  label: string;
}[] = [
  { key: 'showInfoStrip', label: 'الشريط العلوي الرفيع (اسم الشركة والفرع والمستخدم)' },
  { key: 'showTopNav', label: 'قائمة التنقل الرئيسية في الشريط العلوي' },
  { key: 'showSearchButton', label: 'زر البحث الشامل (Ctrl+K)' },
  { key: 'showCalculatorButton', label: 'أيقونة الآلة الحاسبة في الشريط العلوي والكاشير' },
  { key: 'showRightSidebar', label: 'الشريط الجانبي الأيمن بالكامل (الشعار + الوصول السريع)' },
  { key: 'showLogoCard', label: 'مربع شعار مكتبة الجمال' },
  { key: 'showQuickAccessMenu', label: 'قائمة الوصول السريع الجانبية' },
  { key: 'showLeftSidebar', label: 'الشريط الجانبي الأيسر بالكامل (الساعة + المؤشرات + النسخ)' },
  { key: 'showClockCard', label: 'بطاقة الساعة والتاريخ المباشر' },
  { key: 'showKpiCard', label: 'بطاقة مؤشرات اليوم المباشرة' },
  { key: 'showBackupCard', label: 'بطاقة النسخ الاحتياطي التلقائي' },
  { key: 'showFooter', label: 'التذييل السفلي للصفحة (Footer)' },
  { key: 'showSalesQuickPickBtn', label: 'زر الاختيار السريع داخل شاشة الكاشير' },
  { key: 'showSalesItemsBtn', label: 'زر شاشة الأصناف داخل الكاشير' },
  { key: 'showSalesBarcode', label: 'خانة الباركود داخل شاشة الكاشير' },
];

const LAYOUT_OPTIONS: { value: InvoiceLayoutStyle; label: string }[] = [
  { value: 'table', label: 'جدول محاسبي منظم بحدود' },
  { value: 'classic', label: 'كلاسيك حراري متقطع' },
  { value: 'boxed', label: 'بطاقات مربعة حديثة' },
  { value: 'modern', label: 'مودرن بإطار ملون' },
  { value: 'ticket', label: 'تذكرة كاشير منقطة' },
  { value: 'compact', label: 'مضغوط سريع توفير ورق' },
  { value: 'elegant', label: 'رسمي مزدوج الإطار' },
  { value: 'invoice_a4', label: 'فاتورة عريضة (A4 رسمية)' },
];

const ACCENT_PRESETS = ['#0E345A', '#2B629B', '#065F46', '#7C2D12', '#1E293B', '#581C87', '#881337'];

const SUMMARY_CARD_META: {
  key: 'cashSales' | 'creditReturns' | 'profit' | 'todaySales';
  cssClass: string;
  title: string;
  sampleValue: string;
  sampleCur: string;
  sampleExtra?: string;
}[] = [
  {
    key: 'cashSales',
    cssClass: 'sum-card-cash',
    title: 'صافي مبيعات الكاش (نقداً)',
    sampleValue: '3,250.00',
    sampleCur: 'ج.م',
  },
  {
    key: 'creditReturns',
    cssClass: 'sum-card-credit',
    title: 'مبيعات الآجل · المرتجعات',
    sampleValue: '850.00',
    sampleCur: '·',
    sampleExtra: '120.00',
  },
  {
    key: 'profit',
    cssClass: 'sum-card-profit',
    title: 'صافي ربح المبيعات',
    sampleValue: '980.00',
    sampleCur: 'ج.م',
  },
  {
    key: 'todaySales',
    cssClass: 'sum-card-today',
    title: 'صافي مبيعات اليوم',
    sampleValue: '4,100.00',
    sampleCur: 'ج.م',
  },
];

const SUMMARY_PRESETS: {
  label: string;
  bgColor: string;
  textColor: string;
  labelColor: string;
  borderColor: string;
  currencyColor: string;
}[] = [
  {
    label: 'أزرق رسمي',
    bgColor: '#EAF1F8',
    textColor: '#123B63',
    labelColor: '#334155',
    borderColor: '#CBD9E6',
    currencyColor: '#2B629B',
  },
  {
    label: 'كحلي بارز',
    bgColor: '#0E345A',
    textColor: '#FFFFFF',
    labelColor: '#B7D2EB',
    borderColor: '#0E345A',
    currencyColor: '#7DD3FC',
  },
  {
    label: 'أخضر ربحي',
    bgColor: '#ECFDF5',
    textColor: '#065F46',
    labelColor: '#047857',
    borderColor: '#A7F3D0',
    currencyColor: '#059669',
  },
  {
    label: 'عنابي تنبيهي',
    bgColor: '#FFF1F2',
    textColor: '#9F1239',
    labelColor: '#881337',
    borderColor: '#FECDD3',
    currencyColor: '#BE123C',
  },
  {
    label: 'ذهبي واضح',
    bgColor: '#FEF3C7',
    textColor: '#78350F',
    labelColor: '#92400E',
    borderColor: '#F59E0B',
    currencyColor: '#B45309',
  },
  {
    label: 'كحلي نيون',
    bgColor: '#091B33',
    textColor: '#4ADE80',
    labelColor: '#CBD5E1',
    borderColor: '#1E4E8C',
    currencyColor: '#FDE047',
  },
];

const BTN_SHAPE_OPTIONS: { value: ButtonShapeOption; label: string; radius: string }[] = [
  { value: 'sharp', label: 'مربع حاد', radius: '2px' },
  { value: 'classic', label: 'كلاسيك', radius: '6px' },
  { value: 'rounded', label: 'دائري ناعم', radius: '12px' },
  { value: 'pill', label: 'كبسولة', radius: '9999px' },
];

const BTN_DEPTH_OPTIONS: { value: ButtonDepthOption; label: string }[] = [
  { value: 'flat', label: 'مسطح عصري' },
  { value: 'bordered', label: 'بإطار داخلي' },
  { value: 'elevated', label: 'بارز 3D' },
  { value: 'gradient', label: 'متدرج لامع' },
];

const BTN_ANIM_OPTIONS: { value: ButtonAnimationOption; label: string }[] = [
  { value: 'none', label: 'بدون حركة' },
  { value: 'lift', label: 'رفع للأعلى' },
  { value: 'scale', label: 'تكبير ناعم' },
  { value: 'glow', label: 'توهج مضيء' },
  { value: 'bounce', label: 'ارتداد مرح' },
];

const TABLE_PRESETS: { label: string; colors: TableColorSettings }[] = [
  {
    label: 'أزرق رسمي',
    colors: {
      headerBg: '#E3EDF6',
      headerText: '#123B63',
      rowBg: '#FFFFFF',
      rowAltBg: '#F8FAFC',
      rowHoverBg: '#EEF5FC',
      rowText: '#0F172A',
      borderColor: '#CBD9E6',
    },
  },
  {
    label: 'كحلي عالي التباين',
    colors: {
      headerBg: '#0E345A',
      headerText: '#FFFFFF',
      rowBg: '#FFFFFF',
      rowAltBg: '#F1F5F9',
      rowHoverBg: '#E0F2FE',
      rowText: '#0F172A',
      borderColor: '#94A3B8',
    },
  },
  {
    label: 'زمردي هادئ',
    colors: {
      headerBg: '#065F46',
      headerText: '#FFFFFF',
      rowBg: '#FFFFFF',
      rowAltBg: '#ECFDF5',
      rowHoverBg: '#D1FAE5',
      rowText: '#064E3B',
      borderColor: '#A7F3D0',
    },
  },
  {
    label: 'ليلي داكن',
    colors: {
      headerBg: '#1E3A5F',
      headerText: '#E0F2FE',
      rowBg: '#111D2C',
      rowAltBg: '#16263A',
      rowHoverBg: '#1F3652',
      rowText: '#F1F5F9',
      borderColor: '#2E4966',
    },
  },
];

export function SettingsPage({
  settings,
  modules,
  onChangeSettings,
  onNotify,
}: SettingsPageProps) {
  const [subTab, setSubTab] = useState<
    'themes' | 'fonts' | 'styles' | 'visibility' | 'invoice'
  >('themes');
  const [newTplName, setNewTplName] = useState('');

  const activeTemplate =
    settings.invoiceTemplates.find(
      (t) => t.id === settings.activeInvoiceTemplateId
    ) || settings.invoiceTemplates[0];

  function applyTheme(t: AppThemeDefinition) {
    const isDark = t.mode === 'dark';
    onChangeSettings({
      ...settings,
      theme: t.mode,
      themeId: t.id as AppThemeId,
      tableColors: { ...t.tableColors },
      moneyStyle: {
        ...settings.moneyStyle,
        ...t.moneyPreset,
      },
      netSalesStyle: {
        ...settings.netSalesStyle,
        ...t.netSalesPreset,
      },
      summaryBoxes: {
        ...settings.summaryBoxes,
        cashSales: {
          ...settings.summaryBoxes.cashSales,
          bgColor: t.moneyPreset.bgColor,
          textColor: t.moneyPreset.textColor,
          borderColor: t.moneyPreset.borderColor,
          currencyColor: t.moneyPreset.currencyColor,
          labelColor: isDark ? '#cbd5e1' : '#334155',
        },
        creditReturns: {
          ...settings.summaryBoxes.creditReturns,
          bgColor: isDark ? '#2d1520' : '#FFF1F2',
          borderColor: isDark ? '#9f1239' : '#FECDD3',
          labelColor: isDark ? '#fecdd3' : '#881337',
          textColor: isDark ? '#fda4af' : '#9F1239',
          currencyColor: isDark ? '#fb7185' : '#BE123C',
        },
        profit: {
          ...settings.summaryBoxes.profit,
          bgColor: isDark ? '#0f2f24' : '#ECFDF5',
          borderColor: isDark ? '#059669' : '#A7F3D0',
          labelColor: isDark ? '#a7f3d0' : '#047857',
          textColor: isDark ? '#6ee7b7' : '#065F46',
          currencyColor: isDark ? '#34d399' : '#059669',
        },
        todaySales: {
          ...settings.summaryBoxes.todaySales,
          ...t.netSalesPreset,
        },
      },
    });
    onNotify(`تم تطبيق ثيم "${t.name}" وتنسيق ألوان الكلام والأزرار والجداول والملخصات.`);
  }

  function updateSummaryCard(
    key: Exclude<keyof SummaryBoxesSettings, 'heightPx'>,
    patch: Partial<NetSalesBoxStyle>
  ) {
    onChangeSettings({
      ...settings,
      summaryBoxes: {
        ...settings.summaryBoxes,
        [key]: {
          ...settings.summaryBoxes[key],
          ...patch,
        },
      },
    });
  }

  function updateSummaryHeight(heightPx: number) {
    onChangeSettings({
      ...settings,
      summaryBoxes: {
        ...settings.summaryBoxes,
        heightPx,
      },
    });
  }

  function applyPresetToAllSummaryCards(
    preset: (typeof SUMMARY_PRESETS)[number]
  ) {
    const patch = {
      bgColor: preset.bgColor,
      textColor: preset.textColor,
      labelColor: preset.labelColor,
      borderColor: preset.borderColor,
      currencyColor: preset.currencyColor,
    };
    onChangeSettings({
      ...settings,
      summaryBoxes: {
        ...settings.summaryBoxes,
        cashSales: { ...settings.summaryBoxes.cashSales, ...patch },
        creditReturns: { ...settings.summaryBoxes.creditReturns, ...patch },
        profit: { ...settings.summaryBoxes.profit, ...patch },
        todaySales: { ...settings.summaryBoxes.todaySales, ...patch },
      },
    });
  }

  function updateTableColors(patch: Partial<TableColorSettings>) {
    onChangeSettings({
      ...settings,
      tableColors: {
        ...settings.tableColors,
        ...patch,
      },
    });
  }

  function updateButtonStyle(patch: Partial<AppSettings['buttonStyle']>) {
    onChangeSettings({
      ...settings,
      buttonStyle: {
        ...settings.buttonStyle,
        ...patch,
      },
    });
  }

  function updateVisibilityToggle(
    key: keyof Omit<UiVisibilitySettings, 'hiddenModules'>,
    value: boolean
  ) {
    onChangeSettings({
      ...settings,
      visibility: {
        ...settings.visibility,
        [key]: value,
      },
    });
  }

  function toggleHiddenModule(modId: ErpTab) {
    if (modId === 'settings') return;
    const isHidden = settings.visibility.hiddenModules.includes(modId);
    const nextHidden = isHidden
      ? settings.visibility.hiddenModules.filter((m) => m !== modId)
      : [...settings.visibility.hiddenModules, modId];
    onChangeSettings({
      ...settings,
      visibility: {
        ...settings.visibility,
        hiddenModules: nextHidden,
      },
    });
  }

  function updateActiveTemplate(patch: Partial<InvoiceTemplate>) {
    onChangeSettings({
      ...settings,
      invoiceTemplates: settings.invoiceTemplates.map((t) =>
        t.id === activeTemplate.id ? { ...t, ...patch } : t
      ),
    });
  }

  function handleAddNewTemplate() {
    const label = newTplName.trim();
    if (!label) {
      onNotify('يرجى كتابة اسم شكل الفاتورة الجديد أولاً.', 'error');
      return;
    }
    const newId = `tpl_custom_${Date.now()}`;
    const created: InvoiceTemplate = {
      ...activeTemplate,
      id: newId,
      name: label,
      isBuiltIn: false,
    };
    onChangeSettings({
      ...settings,
      activeInvoiceTemplateId: newId,
      invoiceTemplates: [...settings.invoiceTemplates, created],
    });
    setNewTplName('');
    onNotify(`تم حفظ شكل الفاتورة الجديد "${label}" وتفعيله.`);
  }

  function handleDeleteTemplate(tplId: string) {
    if (settings.invoiceTemplates.length <= 1) return;
    const target = settings.invoiceTemplates.find((t) => t.id === tplId);
    if (!target || target.isBuiltIn) {
      onNotify('لا يمكن حذف الأشكال الأساسية للنظام.', 'error');
      return;
    }
    const nextList = settings.invoiceTemplates.filter((t) => t.id !== tplId);
    onChangeSettings({
      ...settings,
      activeInvoiceTemplateId:
        settings.activeInvoiceTemplateId === tplId
          ? nextList[0].id
          : settings.activeInvoiceTemplateId,
      invoiceTemplates: nextList,
    });
    onNotify(`تم حذف شكل الفاتورة "${target.name}".`);
  }

  function handleResetAll() {
    onChangeSettings(DEFAULT_APP_SETTINGS);
    onNotify('تمت استعادة الإعدادات الافتراضية للبرنامج.');
  }

  return (
    <div className="flex flex-col gap-3.5">
      {/* Sub-tabs Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E3EDF6]">
        <div className="flex flex-wrap items-center gap-1 bg-[#F1F5F9] p-1 rounded border border-[#CBD9E6]">
          {(
            [
              { id: 'themes', label: 'الثيمات (10)', Icon: Layers },
              { id: 'fonts', label: 'الخطوط', Icon: Type },
              { id: 'styles', label: 'المبالغ والجداول والأزرار', Icon: Palette },
              { id: 'visibility', label: 'إخفاء وإظهار', Icon: EyeOff },
              { id: 'invoice', label: 'أشكال الفاتورة (8)', Icon: Receipt },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-bold whitespace-nowrap cursor-pointer ${
                subTab === id
                  ? 'bg-[#2B629B] text-white'
                  : 'text-slate-700 hover:bg-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleResetAll}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#CBD9E6] bg-white hover:bg-[#EAF1F8] text-[#123B63] text-xs font-bold cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>استعادة الافتراضي</span>
        </button>
      </div>

      {/* TAB 1: 10 COORDINATED THEMES */}
      {subTab === 'themes' && (
        <div className="space-y-3">
          <div className="text-center text-xs text-slate-600">
            اختر أي ثيم من الثيمات الـ 10 التالية — يتم تلقائياً تنسيق ألوان الخلفية، النصوص، الأزرار، الجداول، وخانات المبالغ لتبقى واضحة تماماً:
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
            {APP_THEMES.map((t) => {
              const active = settings.themeId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => applyTheme(t)}
                  className={`btn-plain rounded-lg border-2 p-2.5 text-center transition-all flex flex-col gap-2 cursor-pointer ${
                    active
                      ? 'border-[#2B629B] ring-2 ring-[#2B629B]/40 scale-[1.02]'
                      : 'border-[#CBD9E6] hover:border-[#2B629B]'
                  }`}
                  style={{
                    background: t.colors.canvasGradient || t.colors.canvas,
                  }}
                >
                  {/* Mini App Mockup Preview */}
                  <div
                    className="w-full rounded overflow-hidden border"
                    style={{
                      borderColor: t.colors.border,
                      backgroundColor: t.colors.surface,
                    }}
                  >
                    <div
                      className="h-3.5 px-1.5 flex items-center justify-between"
                      style={{ backgroundColor: t.colors.topBarBg }}
                    >
                      <span
                        className="w-6 h-1 rounded-full"
                        style={{ backgroundColor: t.colors.topBarText, opacity: 0.9 }}
                      />
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: t.colors.accent }}
                      />
                    </div>
                    <div
                      className="h-3 px-1.5 flex items-center"
                      style={{ backgroundColor: t.colors.windowBarBg }}
                    >
                      <span className="w-10 h-1 rounded-full bg-white/80" />
                    </div>
                    <div className="p-2 flex flex-col gap-1.5">
                      <div className="flex gap-1 justify-center">
                        <span
                          className="h-3.5 flex-1 rounded border"
                          style={{
                            backgroundColor: t.moneyPreset.bgColor,
                            borderColor: t.moneyPreset.borderColor,
                          }}
                        />
                        <span
                          className="h-3.5 w-8 rounded"
                          style={{ backgroundColor: t.colors.primaryBtn }}
                        />
                      </div>
                      <div
                        className="h-3 rounded"
                        style={{ backgroundColor: t.tableColors.headerBg }}
                      />
                    </div>
                  </div>

                  <div className="space-y-0.5">
                    <div
                      className="text-xs font-extrabold flex items-center justify-center gap-1"
                      style={{ color: t.colors.textPrimary }}
                    >
                      <span>{t.name}</span>
                      {active && (
                        <CheckCircle2
                          className="w-3.5 h-3.5 shrink-0"
                          style={{ color: t.colors.accent }}
                        />
                      )}
                    </div>
                    <div
                      className="text-[10px] leading-snug"
                      style={{ color: t.colors.textSecondary }}
                    >
                      {t.description}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: FONTS */}
      {subTab === 'fonts' && (
        <div className="space-y-4">
          <div className="bg-[#F8FAFC] border border-[#CBD9E6] rounded-md p-3.5 space-y-2.5">
            <div className="text-xs font-extrabold text-[#123B63] text-center">
              اختيار نوع الخط العربي
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {FONT_FAMILY_OPTIONS.map((opt) => {
                const active = settings.fontFamily === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      onChangeSettings({ ...settings, fontFamily: opt.value })
                    }
                    className={`p-3 rounded-md border text-center cursor-pointer transition-colors ${
                      active
                        ? 'border-[#2B629B] bg-[#EAF1F8] ring-2 ring-[#2B629B]/30'
                        : 'border-[#CBD9E6] bg-white hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <span className="text-[11px] font-bold text-[#123B63]">
                        {opt.label}
                      </span>
                      {active && (
                        <CheckCircle2 className="w-4 h-4 text-[#2B629B] shrink-0" />
                      )}
                    </div>
                    <div
                      className="text-base mt-1.5 text-slate-900"
                      style={{
                        fontFamily: `'${opt.value}', sans-serif`,
                        fontWeight: Number(settings.fontWeight),
                      }}
                    >
                      {opt.sample}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="bg-[#F8FAFC] border border-[#CBD9E6] rounded-md p-3.5 space-y-2">
              <div className="text-xs font-extrabold text-[#123B63] text-center">
                سُمك الخط (Bold)
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { value: '500', label: 'متوسط (500)' },
                    { value: '600', label: 'شبه عريض (600)' },
                    { value: '700', label: 'بولد عريض (700)' },
                    { value: '800', label: 'عريض جداً (800)' },
                  ] as { value: FontWeightOption; label: string }[]
                ).map((w) => (
                  <button
                    key={w.value}
                    type="button"
                    onClick={() =>
                      onChangeSettings({ ...settings, fontWeight: w.value })
                    }
                    className={`py-2 px-3 rounded border text-xs cursor-pointer ${
                      settings.fontWeight === w.value
                        ? 'bg-[#0E345A] text-white border-[#0E345A]'
                        : 'bg-white text-slate-800 border-[#CBD9E6] hover:bg-[#EAF1F8]'
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-[#F8FAFC] border border-[#CBD9E6] rounded-md p-3.5 space-y-2">
              <div className="text-xs font-extrabold text-[#123B63] text-center">
                حجم الخط العام
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { value: 'sm', label: 'صغير' },
                    { value: 'md', label: 'متوسط (افتراضي)' },
                    { value: 'lg', label: 'كبير وواضح' },
                  ] as { value: FontSizeOption; label: string }[]
                ).map((sz) => (
                  <button
                    key={sz.value}
                    type="button"
                    onClick={() =>
                      onChangeSettings({ ...settings, fontSize: sz.value })
                    }
                    className={`py-2 px-2 rounded border text-xs cursor-pointer ${
                      settings.fontSize === sz.value
                        ? 'bg-[#0E345A] text-white border-[#0E345A]'
                        : 'bg-white text-slate-800 border-[#CBD9E6] hover:bg-[#EAF1F8]'
                    }`}
                  >
                    {sz.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: 4 INDEPENDENT SUMMARY CARDS + TABLE COLORS + BUTTONS */}
      {subTab === 'styles' && (
        <div className="space-y-4">
          {/* 1. Independent Per-Card Controls for the 4 Sales Summary Boxes */}
          <div className="bg-[#F8FAFC] border border-[#CBD9E6] rounded-md p-3.5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <div className="text-xs font-extrabold text-[#123B63] inline-flex items-center gap-1.5">
                  <Palette className="w-4 h-4 text-[#2B629B]" />
                  <span>تحكم مستقل في لون وحجم كل خانة من خانات المبالغ الأربعة</span>
                </div>
                <div className="text-[11px] font-bold text-emerald-700">
                  هذا التحكم خاص فقط ببطاقات: صافي مبيعات الكاش · مبيعات الآجل - المرتجعات · صافي الربح · صافي مبيعات اليوم — ولا يؤثر نهائياً على السعر أو التكلفة داخل الجداول.
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChangeSettings({
                    ...settings,
                    summaryBoxes: DEFAULT_APP_SETTINGS.summaryBoxes,
                  })
                }
                className="text-[11px] font-bold text-[#2B629B] hover:underline cursor-pointer whitespace-nowrap"
              >
                إرجاع ألوان البطاقات للافتراضي
              </button>
            </div>

            {/* Shared Height + Quick Apply-All Presets */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center bg-white border border-[#CBD9E6] rounded-md p-2.5">
              <div className="lg:col-span-4 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700">ارتفاع البطاقات الأربع (موحد)</span>
                  <span className="font-num font-extrabold text-[#2B629B]">
                    {settings.summaryBoxes.heightPx}px
                  </span>
                </div>
                <input
                  type="range"
                  min={28}
                  max={60}
                  value={settings.summaryBoxes.heightPx}
                  onChange={(e) => updateSummaryHeight(Number(e.target.value))}
                  className="w-full accent-[#2B629B] cursor-pointer"
                />
              </div>

              <div className="lg:col-span-8 flex flex-wrap items-center justify-center lg:justify-end gap-1.5">
                <span className="text-[11px] font-bold text-slate-600 ml-1">تطبيق سريع على الكل:</span>
                {SUMMARY_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => applyPresetToAllSummaryCards(p)}
                    style={{
                      backgroundColor: p.bgColor,
                      color: p.textColor,
                      borderColor: p.borderColor,
                    }}
                    className="btn-plain px-2 py-1 rounded border text-[10px] font-bold cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 4 Independent Card Editors */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
              {SUMMARY_CARD_META.map((meta) => {
                const card = settings.summaryBoxes[meta.key];
                return (
                  <div
                    key={meta.key}
                    className="bg-white border border-[#CBD9E6] rounded-md p-3 space-y-2.5 shadow-xs"
                  >
                    {/* Header + Live Preview of this specific card */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                      <div className="sm:col-span-6 space-y-0.5 text-center sm:text-right">
                        <div className="text-xs font-extrabold text-[#123B63]">
                          {meta.title}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            updateSummaryCard(
                              meta.key,
                              DEFAULT_APP_SETTINGS.summaryBoxes[meta.key]
                            )
                          }
                          className="btn-plain text-[10px] font-bold text-[#2B629B] hover:underline cursor-pointer"
                        >
                          إرجاع افتراضي هذه الخانة فقط
                        </button>
                      </div>
                      <div className="sm:col-span-6">
                        <div
                          className={`${meta.cssClass} rounded-md px-2.5 py-1.5 text-center flex flex-col justify-between gap-0.5`}
                        >
                          <span className="sum-card-label text-[10px] font-bold truncate">
                            {meta.title}
                          </span>
                          <div className="sum-card-body">
                            <span className="sum-card-num">{meta.sampleValue}</span>
                            <span className="sum-card-cur">{meta.sampleCur}</span>
                            {meta.sampleExtra && (
                              <span className="sum-card-num">{meta.sampleExtra}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 5 Independent Color Pickers for this card */}
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                      {(
                        [
                          ['bgColor', 'الخلفية'],
                          ['borderColor', 'الإطار'],
                          ['labelColor', 'العنوان'],
                          ['textColor', 'الرقم'],
                          ['currencyColor', meta.sampleExtra ? 'الفاصل' : 'ج.م'],
                        ] as [keyof NetSalesBoxStyle, string][]
                      ).map(([field, label]) => (
                        <label
                          key={field}
                          className="bg-[#F8FAFC] border border-[#CBD9E6] rounded p-1.5 flex flex-col items-center gap-1 text-[10px] font-bold cursor-pointer"
                        >
                          <span className="text-slate-700">{label}</span>
                          <input
                            type="color"
                            value={String(card[field])}
                            onChange={(e) =>
                              updateSummaryCard(meta.key, {
                                [field]: e.target.value,
                              })
                            }
                            className="w-8 h-6 rounded border border-[#CBD9E6] cursor-pointer"
                          />
                        </label>
                      ))}
                    </div>

                    {/* 2 Independent Font Size Sliders for this card */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-[#F8FAFC] border border-[#CBD9E6] rounded p-2 space-y-1">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-bold text-slate-700">حجم الرقم</span>
                          <span className="font-num font-extrabold text-[#2B629B]">
                            {card.fontSizePx}px
                          </span>
                        </div>
                        <input
                          type="range"
                          min={11}
                          max={26}
                          value={card.fontSizePx}
                          onChange={(e) =>
                            updateSummaryCard(meta.key, {
                              fontSizePx: Number(e.target.value),
                            })
                          }
                          className="w-full accent-[#2B629B] cursor-pointer"
                        />
                      </div>

                      <div className="bg-[#F8FAFC] border border-[#CBD9E6] rounded p-2 space-y-1">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-bold text-slate-700">
                            {meta.sampleExtra ? 'حجم الفاصل' : 'حجم (ج.م)'}
                          </span>
                          <span className="font-num font-extrabold text-[#2B629B]">
                            {card.currencyFontSizePx}px
                          </span>
                        </div>
                        <input
                          type="range"
                          min={9}
                          max={18}
                          value={card.currencyFontSizePx}
                          onChange={(e) =>
                            updateSummaryCard(meta.key, {
                              currencyFontSizePx: Number(e.target.value),
                            })
                          }
                          className="w-full accent-[#2B629B] cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. Table Colors Control */}
          <div className="bg-[#F8FAFC] border border-[#CBD9E6] rounded-md p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-extrabold text-[#123B63] inline-flex items-center gap-1.5">
                <Table2 className="w-4 h-4 text-[#2B629B]" />
                <span>ألوان الجداول (الرأس والصفوف والحدود والتمرير)</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {TABLE_PRESETS.map((tp) => (
                  <button
                    key={tp.label}
                    type="button"
                    onClick={() => updateTableColors(tp.colors)}
                    className="btn-plain px-2 py-1 rounded border text-[10px] font-bold cursor-pointer"
                    style={{
                      backgroundColor: tp.colors.headerBg,
                      color: tp.colors.headerText,
                      borderColor: tp.colors.borderColor,
                    }}
                  >
                    {tp.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {(
                [
                  ['headerBg', 'خلفية الرأس'],
                  ['headerText', 'نص الرأس'],
                  ['rowBg', 'صف فردي'],
                  ['rowAltBg', 'صف زوجي'],
                  ['rowHoverBg', 'عند التمرير'],
                  ['rowText', 'لون النص'],
                  ['borderColor', 'لون الحدود'],
                ] as [keyof TableColorSettings, string][]
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="bg-white border border-[#CBD9E6] rounded p-2 flex flex-col items-center gap-1 text-[10px] font-bold cursor-pointer"
                >
                  <span>{label}</span>
                  <input
                    type="color"
                    value={settings.tableColors[key]}
                    onChange={(e) => updateTableColors({ [key]: e.target.value })}
                    className="w-8 h-6 rounded border cursor-pointer"
                  />
                </label>
              ))}
            </div>

            {/* Live Table Preview */}
            <div className="border rounded overflow-hidden">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b">
                    <th className="py-1.5 px-2 border-l">م</th>
                    <th className="py-1.5 px-2 border-l">اسم الصنف</th>
                    <th className="py-1.5 px-2">السعر</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b">
                    <td className="py-1.5 px-2 text-center border-l">1</td>
                    <td className="py-1.5 px-2 text-center border-l">كشكول سلك 100 ورقة</td>
                    <td className="py-1.5 px-2 text-center font-num">35.00</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-2 text-center border-l">2</td>
                    <td className="py-1.5 px-2 text-center border-l">قلم جاف أزرق</td>
                    <td className="py-1.5 px-2 text-center font-num">7.00</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* 4. Button Shapes, Depth & Animation */}
          <div className="bg-[#F8FAFC] border border-[#CBD9E6] rounded-md p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-extrabold text-[#123B63] inline-flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#2B629B]" />
                <span>أشكال الأزرار وتأثيرات الحركة (Animation)</span>
              </div>
              <button
                type="button"
                onClick={() => updateButtonStyle(DEFAULT_APP_SETTINGS.buttonStyle)}
                className="text-[11px] font-bold text-[#2B629B] hover:underline cursor-pointer"
              >
                إرجاع الافتراضي
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="bg-white border border-[#CBD9E6] rounded p-3 space-y-2">
                <div className="text-xs font-bold text-slate-700 text-center">
                  شكل الحواف
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {BTN_SHAPE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updateButtonStyle({ shape: opt.value })}
                      style={{ borderRadius: opt.radius }}
                      className={`btn-plain py-2 px-2 border text-[11px] font-bold cursor-pointer ${
                        settings.buttonStyle.shape === opt.value
                          ? 'bg-[#0E345A] text-white border-[#0E345A]'
                          : 'bg-[#F8FAFC] text-slate-800 border-[#CBD9E6]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#CBD9E6] rounded p-3 space-y-2">
                <div className="text-xs font-bold text-slate-700 text-center">
                  أسلوب الزر
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {BTN_DEPTH_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updateButtonStyle({ depth: opt.value })}
                      className={`py-2 px-2 border text-[11px] font-bold cursor-pointer ${
                        settings.buttonStyle.depth === opt.value
                          ? 'bg-[#2B629B] text-white border-[#2B629B]'
                          : 'bg-[#F8FAFC] text-slate-800 border-[#CBD9E6]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#CBD9E6] rounded p-3 space-y-2">
                <div className="text-xs font-bold text-slate-700 text-center">
                  حركة التمرير
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {BTN_ANIM_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updateButtonStyle({ animation: opt.value })}
                      className={`btn-demo py-1.5 px-2 border text-[11px] font-bold cursor-pointer ${
                        opt.value !== 'none' ? `btn-anim-${opt.value}` : ''
                      } ${
                        settings.buttonStyle.animation === opt.value
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-[#F8FAFC] text-slate-800 border-[#CBD9E6]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: HIDE / SHOW */}
      {subTab === 'visibility' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          <div className="lg:col-span-7 bg-[#F8FAFC] border border-[#CBD9E6] rounded-md p-3.5 space-y-2.5">
            <div className="text-xs font-extrabold text-[#123B63] text-center">
              إظهار أو إخفاء عناصر الواجهة والأشرطة
            </div>
            <div className="divide-y divide-[#E3EDF6] bg-white border border-[#CBD9E6] rounded">
              {VISIBILITY_LABELS.map((item) => {
                const checked = settings.visibility[item.key];
                return (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-3 px-3 py-2 text-xs hover:bg-[#EAF1F8] cursor-pointer"
                  >
                    <span className="text-slate-800">{item.label}</span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        updateVisibilityToggle(item.key, e.target.checked)
                      }
                      className="w-4 h-4 accent-[#2B629B] cursor-pointer"
                    />
                  </label>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#F8FAFC] border border-[#CBD9E6] rounded-md p-3.5 space-y-2.5">
            <div className="text-xs font-extrabold text-[#123B63] text-center">
              إظهار أو إخفاء شاشات البرنامج
            </div>
            <div className="divide-y divide-[#E3EDF6] bg-white border border-[#CBD9E6] rounded">
              {modules.map((mod) => {
                const isSettings = mod.id === 'settings';
                const visible =
                  isSettings ||
                  !settings.visibility.hiddenModules.includes(mod.id);
                return (
                  <label
                    key={mod.id}
                    className={`flex items-center justify-between gap-3 px-3 py-2 text-xs ${
                      isSettings
                        ? 'opacity-60 cursor-not-allowed'
                        : 'hover:bg-[#EAF1F8] cursor-pointer'
                    }`}
                  >
                    <span className="text-slate-800">
                      {mod.label} {isSettings ? '(دائماً ظاهر)' : ''}
                    </span>
                    <input
                      type="checkbox"
                      disabled={isSettings}
                      checked={visible}
                      onChange={() => toggleHiddenModule(mod.id)}
                      className="w-4 h-4 accent-[#2B629B] cursor-pointer"
                    />
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: INVOICE TEMPLATES (8 distinct styles including Table, Boxed, Ticket, A4) */}
      {subTab === 'invoice' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-7 space-y-3">
            <div className="bg-[#F8FAFC] border border-[#CBD9E6] rounded-md p-3.5 space-y-2.5">
              <div className="text-xs font-extrabold text-[#123B63] text-center">
                أشكال وقوالب الفاتورة ({settings.invoiceTemplates.length} قالب)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {settings.invoiceTemplates.map((tpl) => {
                  const active = tpl.id === activeTemplate.id;
                  return (
                    <div
                      key={tpl.id}
                      onClick={() =>
                        onChangeSettings({
                          ...settings,
                          activeInvoiceTemplateId: tpl.id,
                        })
                      }
                      className={`p-2.5 rounded border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        active
                          ? 'border-[#2B629B] bg-[#EAF1F8] ring-2 ring-[#2B629B]/30'
                          : 'border-[#CBD9E6] bg-white hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0 border border-white shadow-xs"
                          style={{ backgroundColor: tpl.accentColor }}
                        />
                        <span className="text-xs font-bold truncate text-slate-900">
                          {tpl.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {active && (
                          <CheckCircle2 className="w-4 h-4 text-[#2B629B]" />
                        )}
                        {!tpl.isBuiltIn && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteTemplate(tpl.id);
                            }}
                            title="حذف هذا الشكل"
                            className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-[#E3EDF6]">
                <input
                  type="text"
                  value={newTplName}
                  onChange={(e) => setNewTplName(e.target.value)}
                  placeholder="اسم قالب فاتورة جديد..."
                  className="flex-1 bg-white border border-[#CBD9E6] focus:border-[#2B629B] rounded px-2.5 py-1.5 text-xs outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddNewTemplate}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#123B63] hover:bg-[#0E345A] text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>إضافة قالب</span>
                </button>
              </div>
            </div>

            <div className="bg-[#F8FAFC] border border-[#CBD9E6] rounded-md p-3.5 space-y-3">
              <div className="text-xs font-extrabold text-[#123B63] text-center">
                تعديل القالب المحدد: {activeTemplate.name}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-[#1E3A5F] mb-1 text-center">
                    نمط التصميم والجدول
                  </label>
                  <select
                    value={activeTemplate.layout}
                    onChange={(e) =>
                      updateActiveTemplate({
                        layout: e.target.value as InvoiceLayoutStyle,
                      })
                    }
                    className="w-full bg-white border border-[#CBD9E6] rounded px-2.5 py-1.5 text-xs outline-none"
                  >
                    {LAYOUT_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#1E3A5F] mb-1 text-center">
                    اللون المميز للفاتورة
                  </label>
                  <div className="flex items-center justify-center gap-1.5">
                    {ACCENT_PRESETS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => updateActiveTemplate({ accentColor: c })}
                        style={{ backgroundColor: c }}
                        className={`btn-plain w-6 h-6 rounded-full cursor-pointer border-2 ${
                          activeTemplate.accentColor === c
                            ? 'border-amber-400 scale-110'
                            : 'border-white'
                        }`}
                      />
                    ))}
                    <input
                      type="color"
                      value={activeTemplate.accentColor}
                      onChange={(e) =>
                        updateActiveTemplate({ accentColor: e.target.value })
                      }
                      className="w-7 h-7 rounded border border-[#CBD9E6] cursor-pointer"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#1E3A5F] mb-1 text-center">
                    عنوان الفاتورة
                  </label>
                  <input
                    type="text"
                    value={activeTemplate.storeTitle}
                    onChange={(e) =>
                      updateActiveTemplate({ storeTitle: e.target.value })
                    }
                    className="w-full bg-white border border-[#CBD9E6] rounded px-2.5 py-1.5 text-xs outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#1E3A5F] mb-1 text-center">
                    حجم خط البون
                  </label>
                  <select
                    value={activeTemplate.fontSize}
                    onChange={(e) =>
                      updateActiveTemplate({
                        fontSize: e.target.value as 'xs' | 'sm' | 'base',
                      })
                    }
                    className="w-full bg-white border border-[#CBD9E6] rounded px-2.5 py-1.5 text-xs outline-none"
                  >
                    <option value="xs">صغير مضغوط</option>
                    <option value="sm">متوسط واضح</option>
                    <option value="base">كبير</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-[#1E3A5F] mb-1 text-center">
                    الوصف أسفل العنوان
                  </label>
                  <input
                    type="text"
                    value={activeTemplate.storeSubtitle}
                    onChange={(e) =>
                      updateActiveTemplate({ storeSubtitle: e.target.value })
                    }
                    className="w-full bg-white border border-[#CBD9E6] rounded px-2.5 py-1.5 text-xs outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-[#1E3A5F] mb-1 text-center">
                    رسالة التذييل
                  </label>
                  <input
                    type="text"
                    value={activeTemplate.footerText}
                    onChange={(e) =>
                      updateActiveTemplate({ footerText: e.target.value })
                    }
                    className="w-full bg-white border border-[#CBD9E6] rounded px-2.5 py-1.5 text-xs outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-[#E3EDF6] text-xs">
                {(
                  [
                    ['showLogo', 'إظهار الشعار'],
                    ['isBold', 'خط عريض (Bold)'],
                    ['showInvoiceNo', 'رقم الفاتورة'],
                    ['showDate', 'التاريخ والوقت'],
                    ['showCashier', 'اسم الكاشير'],
                    ['showItemCount', 'عدد الأصناف'],
                    ['showPaymentType', 'طريقة الدفع'],
                    ['showDiscountBreakdown', 'تفصيل الخصم'],
                    ['showPaidAndChange', 'المدفوع والباقي'],
                  ] as [keyof InvoiceTemplate, string][]
                ).map(([k, label]) => (
                  <label
                    key={k}
                    className="inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(activeTemplate[k])}
                      onChange={(e) =>
                        updateActiveTemplate({ [k]: e.target.checked })
                      }
                      className="accent-[#2B629B]"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-slate-100 border border-[#CBD9E6] rounded-md p-4 flex flex-col items-center gap-2 overflow-x-auto">
            <div className="text-xs font-extrabold text-[#123B63]">
              معاينة مباشرة لشكل الفاتورة
            </div>
            <ReceiptPaper
              sales={SAMPLE_RECEIPT_SALES}
              template={activeTemplate}
            />
          </div>
        </div>
      )}
    </div>
  );
}
