import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ShoppingCart,
  Package,
  Users,
  Truck,
  ClipboardList,
  BarChart3,
  PieChart,
  Calculator,
  Shield,
  Search,
  Download,
  Upload,
  LogOut,
  Printer,
  Zap,
  CheckCircle2,
  AlertCircle,
  History,
  Settings,
  Sun,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { todayISO, formatMoney } from './lib/erpService';
import { getThemeById } from './lib/themes';
import {
  generateId,
  loadLocalStore,
  saveLocalStore,
  loadSavedSessionUserId,
  saveSessionUserId,
  loadAutoBackups,
  saveAutoSnapshot,
  loadLastExportIso,
  saveLastExportIso,
  loadCashierMode,
  saveCashierMode,
  loadAppSettings,
  saveAppSettings,
} from './lib/localStore';
import type {
  ErpTab,
  LocalStoreData,
  SystemUser,
  PaymentType,
  CatalogItem,
  DrawerClosingRecord,
  BackupPayload,
  CashierMode,
  CartItem,
  SaleRecord,
  AutoBackupSnapshot,
  AppSettings,
} from './types/erp';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthGate } from './components/AuthGate';
import { ErpLogo } from './components/ErpLogo';
import { SearchModal } from './components/SearchModal';
import { CalculatorModal } from './components/CalculatorModal';
import { SalesPage } from './components/pages/SalesPage';
import { ItemsPage } from './components/pages/ItemsPage';
import { CustomersPage } from './components/pages/CustomersPage';
import { SuppliersPage } from './components/pages/SuppliersPage';
import { ShortagesPage } from './components/pages/ShortagesPage';
import { ExpensesPage } from './components/pages/ExpensesPage';
import { DrawerClosingPage } from './components/pages/DrawerClosingPage';
import { AnalyticsPage } from './components/pages/AnalyticsPage';
import { UsersAndAuditPage } from './components/pages/UsersAndAuditPage';
import { SettingsPage } from './components/pages/SettingsPage';

declare global {
  interface Window {
    electronAPI?: {
      isElectron?: boolean;
      setTitleBarOverlay?: (options: {
        color: string;
        symbolColor: string;
      }) => void;
      saveBackupToDisk?: (jsonString: string) => Promise<boolean>;
    };
  }
}

interface NavConfig {
  id: ErpTab;
  label: string;
  windowTitle: string;
  icon: React.ComponentType<{ className?: string }>;
  topBar?: boolean;
  managerOnly?: boolean;
}

const ALL_MODULES: NavConfig[] = [
  {
    id: 'sales',
    label: 'المبيعات والكاشير',
    windowTitle: 'فاتورة المبيعات اليومية والكاشير السريع',
    icon: ShoppingCart,
    topBar: true,
  },
  {
    id: 'items',
    label: 'الأصناف والمجموعات',
    windowTitle: 'دليل الأصناف والمجموعات والإضافة السريعة للكاشير',
    icon: Package,
    topBar: true,
  },
  {
    id: 'customers',
    label: 'العملاء والأقساط',
    windowTitle: 'إدارة حسابات العملاء والأقساط المفتوحة',
    icon: Users,
    topBar: true,
  },
  {
    id: 'suppliers',
    label: 'حسابات الموردين',
    windowTitle: 'حسابات الموردين والتجار (فواتير بضاعة وسداد)',
    icon: Truck,
    topBar: true,
  },
  {
    id: 'shortages',
    label: 'كشف النواقص',
    windowTitle: 'كشف نواقص وطلبات مكتبة الجمال (جاهز للطباعة A4)',
    icon: ClipboardList,
    topBar: true,
  },
  {
    id: 'expenses',
    label: 'المصروفات والأرباح',
    windowTitle: 'المصروفات اليومية والملخص المالي',
    icon: BarChart3,
    topBar: false,
  },
  {
    id: 'drawer',
    label: 'تقفيل الدرج',
    windowTitle: 'تقفيل الدرج اليومي وجرد الوردية',
    icon: Calculator,
    topBar: false,
  },
  {
    id: 'analytics',
    label: 'التحليل البياني',
    windowTitle: 'التحليل البياني والمؤشرات الشهرية',
    icon: PieChart,
    topBar: false,
  },
  {
    id: 'users',
    label: 'الصلاحيات وسجل الحركات',
    windowTitle: 'إدارة حسابات الكاشير والمدير وسجل الحركات',
    icon: Shield,
    topBar: false,
    managerOnly: true,
  },
  {
    id: 'settings',
    label: 'إعدادات البرنامج',
    windowTitle: 'إعدادات البرنامج والمظهر والخطوط وأشكال الفاتورة',
    icon: Settings,
    topBar: false,
  },
];

/** Updates tracked catalog stock and auto-adds low-stock items to shortages. */
function applyStockDelta(
  catalogItems: LocalStoreData['catalogItems'],
  shortages: LocalStoreData['shortages'],
  deltas: { itemName: string; delta: number }[],
  ownerId: string,
  dateISO: string
): {
  nextCatalog: LocalStoreData['catalogItems'];
  nextShortages: LocalStoreData['shortages'];
} {
  const deltaMap: Record<string, number> = {};
  for (const d of deltas) {
    const key = d.itemName.trim().toLowerCase();
    if (!key) continue;
    deltaMap[key] = (deltaMap[key] || 0) + d.delta;
  }
  const existingShortageKeys = new Set(
    shortages.map((s) => s.itemName.trim().toLowerCase())
  );
  const addedShortages: LocalStoreData['shortages'] = [];

  const nextCatalog = catalogItems.map((it) => {
    if (it.stock === undefined) return it;
    const key = it.name.trim().toLowerCase();
    const change = deltaMap[key];
    if (!change) return it;
    const nextStock = Math.max(0, Number((it.stock + change).toFixed(2)));
    const minLimit = it.minStock ?? 0;
    if (nextStock <= minLimit && !existingShortageKeys.has(key)) {
      existingShortageKeys.add(key);
      addedShortages.push({
        id: generateId('shrt'),
        ownerId,
        itemName: it.name,
        notes: `رصيد منخفض تلقائياً (المتبقي: ${nextStock})`,
        supplierGroup: it.category || '',
        addedDate: dateISO,
      });
    }
    return { ...it, stock: nextStock };
  });

  return {
    nextCatalog,
    nextShortages:
      addedShortages.length > 0 ? [...addedShortages, ...shortages] : shortages,
  };
}

function ErpWorkspace() {
  const [store, setStore] = useState<LocalStoreData>(() => loadLocalStore());
  const [currentUserId, setCurrentUserId] = useState<string | null>(() =>
    loadSavedSessionUserId()
  );
  const [activeTab, setActiveTab] = useState<ErpTab>('sales');
  const [cashierMode, setCashierMode] = useState<CashierMode>(() =>
    loadCashierMode()
  );
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [autoBackups, setAutoBackups] = useState<AutoBackupSnapshot[]>(() =>
    loadAutoBackups()
  );
  const [lastExportIso, setLastExportIso] = useState<string | null>(() =>
    loadLastExportIso()
  );
  const [confirmAutoRestore, setConfirmAutoRestore] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [calculatorOpen, setCalculatorOpen] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(() => loadAppSettings());
  const [now, setNow] = useState(() => new Date());
  const [toast, setToast] = useState<{
    text: string;
    type: 'success' | 'error';
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentUser = useMemo(
    () => store.systemUsers.find((u) => u.id === currentUserId) || null,
    [store.systemUsers, currentUserId]
  );

  useEffect(() => {
    saveLocalStore(store);
    if (!window.electronAPI?.saveBackupToDisk) return;
    const timer = window.setTimeout(() => {
      window.electronAPI?.saveBackupToDisk?.(JSON.stringify(store));
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [store]);

  useEffect(() => {
    saveAppSettings(settings);
    const root = document.documentElement;
    const activeTheme = getThemeById(settings.themeId);

    if (activeTheme.mode === 'dark') {
      root.classList.add('theme-dark');
    } else {
      root.classList.remove('theme-dark');
    }

    if (activeTheme.isAero) {
      root.setAttribute('data-theme-effect', 'aero');
    } else if (activeTheme.isGlass) {
      root.setAttribute('data-theme-effect', 'glass');
    } else {
      root.removeAttribute('data-theme-effect');
    }

    const c = activeTheme.colors;
    root.style.setProperty('--theme-canvas', c.canvas);
    root.style.setProperty('--theme-canvas-bg', c.canvasGradient || c.canvas);
    root.style.setProperty('--theme-surface', c.surface);
    root.style.setProperty('--theme-surface-alt', c.surfaceAlt);
    root.style.setProperty('--theme-surface-soft', c.surfaceSoft);
    root.style.setProperty('--theme-topbar-bg', c.topBarBg);
    root.style.setProperty('--theme-topbar-border', c.topBarBorder);
    root.style.setProperty('--theme-topbar-text', c.topBarText);
    root.style.setProperty('--theme-info-bg', c.infoStripBg);
    root.style.setProperty('--theme-info-text', c.infoStripText);
    root.style.setProperty('--theme-windowbar-bg', c.windowBarBg);
    root.style.setProperty('--theme-windowbar-text', c.windowBarText);
    root.style.setProperty('--theme-primary-btn', c.primaryBtn);
    root.style.setProperty('--theme-primary-btn-hover', c.primaryBtnHover);
    root.style.setProperty('--theme-accent', c.accent);
    root.style.setProperty('--theme-border', c.border);
    root.style.setProperty('--theme-border-soft', c.borderSoft);
    root.style.setProperty('--theme-input-bg', c.inputBg);
    root.style.setProperty('--theme-text-primary', c.textPrimary);
    root.style.setProperty('--theme-text-secondary', c.textSecondary);
    root.style.setProperty('--theme-text-muted', c.textMuted);
    root.style.setProperty('--theme-text-accent', c.textAccent);

    if (window.electronAPI?.setTitleBarOverlay) {
      window.electronAPI.setTitleBarOverlay({
        color: c.topBarBg,
        symbolColor: c.topBarText,
      });
    }

    root.style.setProperty(
      '--app-font-family',
      `'${settings.fontFamily}', 'IBM Plex Sans Arabic', system-ui, sans-serif`
    );
    root.style.setProperty('--app-font-weight', settings.fontWeight);
    const scale =
      settings.fontSize === 'sm'
        ? '0.92'
        : settings.fontSize === 'lg'
        ? '1.08'
        : '1';
    root.style.setProperty('--app-font-scale', scale);

    if (settings.moneyStyle) {
      root.style.setProperty('--money-bg', settings.moneyStyle.bgColor);
      root.style.setProperty('--money-text', settings.moneyStyle.textColor);
      root.style.setProperty('--money-border', settings.moneyStyle.borderColor);
      root.style.setProperty('--money-size', `${settings.moneyStyle.fontSizePx}px`);
      root.style.setProperty(
        '--money-currency-color',
        settings.moneyStyle.currencyColor || '#2b629b'
      );
      root.style.setProperty(
        '--money-currency-size',
        `${settings.moneyStyle.currencyFontSizePx || 11}px`
      );
      root.style.setProperty(
        '--money-height',
        `${settings.moneyStyle.boxHeightPx || 34}px`
      );
      root.style.setProperty('--money-align', settings.moneyStyle.align);
      root.style.setProperty(
        '--money-weight',
        settings.moneyStyle.isBold ? '800' : '600'
      );
    }

    if (settings.summaryBoxes) {
      const sb = settings.summaryBoxes;
      root.style.setProperty('--sum-height', `${sb.heightPx || 36}px`);

      const applyCard = (prefix: string, card: typeof sb.cashSales) => {
        root.style.setProperty(`--sum-${prefix}-bg`, card.bgColor);
        root.style.setProperty(`--sum-${prefix}-border`, card.borderColor);
        root.style.setProperty(`--sum-${prefix}-label`, card.labelColor);
        root.style.setProperty(`--sum-${prefix}-text`, card.textColor);
        root.style.setProperty(`--sum-${prefix}-size`, `${card.fontSizePx}px`);
        root.style.setProperty(`--sum-${prefix}-cur-color`, card.currencyColor);
        root.style.setProperty(
          `--sum-${prefix}-cur-size`,
          `${card.currencyFontSizePx}px`
        );
      };

      applyCard('cash', sb.cashSales);
      applyCard('credit', sb.creditReturns);
      applyCard('profit', sb.profit);
      applyCard('today', sb.todaySales);
    }

    if (settings.tableColors) {
      root.style.setProperty('--tbl-header-bg', settings.tableColors.headerBg);
      root.style.setProperty('--tbl-header-text', settings.tableColors.headerText);
      root.style.setProperty('--tbl-row-bg', settings.tableColors.rowBg);
      root.style.setProperty('--tbl-row-alt', settings.tableColors.rowAltBg);
      root.style.setProperty('--tbl-hover-bg', settings.tableColors.rowHoverBg);
      root.style.setProperty('--tbl-row-text', settings.tableColors.rowText);
      root.style.setProperty('--tbl-border', settings.tableColors.borderColor);
    }

    if (settings.buttonStyle) {
      root.setAttribute('data-btn-shape', settings.buttonStyle.shape);
      root.setAttribute('data-btn-depth', settings.buttonStyle.depth);
      root.setAttribute('data-btn-anim', settings.buttonStyle.animation);
    }
  }, [settings]);

  useEffect(() => {
    if (store.sales.length > 0 || store.customers.length > 0) {
      setAutoBackups(saveAutoSnapshot(store));
    }
  }, [store.sales.length, store.customers.length, store.expenses.length]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  function notify(text: string, type: 'success' | 'error' = 'success') {
    setToast({ text, type });
    setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
    }, 3600);
  }

  function appendLog(
    prev: LocalStoreData,
    user: SystemUser,
    action: string,
    details: string
  ) {
    return [
      {
        id: generateId('log'),
        timestampIso: new Date().toISOString(),
        username: user.username,
        displayName: user.displayName,
        role: user.role,
        action,
        details,
      },
      ...prev.auditLogs,
    ].slice(0, 300);
  }

  function handleLoginSuccess(user: SystemUser) {
    saveSessionUserId(user.id);
    setCurrentUserId(user.id);
    setActiveTab('sales');
    setStore((prev) => ({
      ...prev,
      auditLogs: appendLog(prev, user, 'تسجيل دخول', `دخول المستخدم ${user.displayName}`),
    }));
  }

  function handleLogout() {
    if (currentUser) {
      setStore((prev) => ({
        ...prev,
        auditLogs: appendLog(prev, currentUser, 'تسجيل خروج', `خروج المستخدم ${currentUser.displayName}`),
      }));
    }
    saveSessionUserId(null);
    setCurrentUserId(null);
  }

  const todaySummary = useMemo(() => {
    const t = todayISO();
    const todaySales = store.sales.filter((s) => s.saleDate === t);
    const totalSales = todaySales.reduce((acc, s) => acc + s.totalPrice, 0);
    const cashSales = todaySales
      .filter((s) => s.paymentType === 'نقداً')
      .reduce((acc, s) => acc + s.totalPrice, 0);
    const todayExp = store.expenses
      .filter((e) => e.expenseDate === t)
      .reduce((acc, e) => acc + e.amount, 0);
    const todayPayments = store.customerTransactions
      .filter((tx) => tx.transType === 'payment' && tx.transDate === t)
      .reduce((acc, tx) => acc + tx.amount, 0);

    let totalCustomerDebt = 0;
    for (const tx of store.customerTransactions) {
      totalCustomerDebt += tx.transType === 'sale' ? tx.amount : -tx.amount;
    }

    return {
      totalSales,
      drawerCash: cashSales + todayPayments - todayExp,
      totalCustomerDebt,
      shortagesCount: store.shortages.length,
    };
  }, [store]);

  if (!currentUser) {
    return (
      <AuthGate
        users={store.systemUsers}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  const activeUser: SystemUser = currentUser;

  const allowedModules = ALL_MODULES.filter(
    (m) => !m.managerOnly || activeUser.role === 'manager'
  );
  const visibleModules = allowedModules.filter(
    (m) => m.id === 'settings' || !settings.visibility.hiddenModules.includes(m.id)
  );
  const topBarModules = visibleModules.filter((m) => m.topBar);
  const activeNav =
    visibleModules.find((m) => m.id === activeTab) ||
    allowedModules.find((m) => m.id === activeTab) ||
    visibleModules[0];
  const ActiveIcon = activeNav.icon;
  const activeInvoiceTemplate =
    settings.invoiceTemplates.find(
      (t) => t.id === settings.activeInvoiceTemplateId
    ) || settings.invoiceTemplates[0];
  const vis = settings.visibility;

  function toggleTheme() {
    setSettings((prev) => {
      const nextThemeId = prev.theme === 'dark' ? 'classic' : 'dark_night';
      const target = getThemeById(nextThemeId);
      const isDark = target.mode === 'dark';
      return {
        ...prev,
        theme: target.mode,
        themeId: target.id,
        tableColors: { ...target.tableColors },
        moneyStyle: { ...prev.moneyStyle, ...target.moneyPreset },
        netSalesStyle: { ...prev.netSalesStyle, ...target.netSalesPreset },
        summaryBoxes: {
          ...prev.summaryBoxes,
          cashSales: {
            ...prev.summaryBoxes.cashSales,
            bgColor: target.moneyPreset.bgColor,
            textColor: target.moneyPreset.textColor,
            borderColor: target.moneyPreset.borderColor,
            currencyColor: target.moneyPreset.currencyColor,
            labelColor: isDark ? '#cbd5e1' : '#334155',
          },
          creditReturns: {
            ...prev.summaryBoxes.creditReturns,
            bgColor: isDark ? '#2d1520' : '#FFF1F2',
            borderColor: isDark ? '#9f1239' : '#FECDD3',
            labelColor: isDark ? '#fecdd3' : '#881337',
            textColor: isDark ? '#fda4af' : '#9F1239',
            currencyColor: isDark ? '#fb7185' : '#BE123C',
          },
          profit: {
            ...prev.summaryBoxes.profit,
            bgColor: isDark ? '#0f2f24' : '#ECFDF5',
            borderColor: isDark ? '#059669' : '#A7F3D0',
            labelColor: isDark ? '#a7f3d0' : '#047857',
            textColor: isDark ? '#6ee7b7' : '#065F46',
            currencyColor: isDark ? '#34d399' : '#059669',
          },
          todaySales: {
            ...prev.summaryBoxes.todaySales,
            ...target.netSalesPreset,
          },
        },
      };
    });
  }

  const leftSidebarVisible = vis.showLeftSidebar && !settings.leftSidebarCollapsed;

  function toggleLeftSidebar() {
    setSettings((prev) => ({
      ...prev,
      leftSidebarCollapsed: !prev.leftSidebarCollapsed,
    }));
  }

  const workspaceGridClass =
    vis.showRightSidebar && leftSidebarVisible
      ? 'xl:grid-cols-[200px_1fr_190px]'
      : vis.showRightSidebar
      ? 'xl:grid-cols-[200px_1fr]'
      : leftSidebarVisible
      ? 'xl:grid-cols-[1fr_190px]'
      : 'xl:grid-cols-1';

  function nextInvoiceNumber(existingSales: SaleRecord[]): string {
    let maxNum = 1000;
    for (const s of existingSales) {
      const m = /^INV-(\d+)$/.exec(s.invoiceNo || '');
      if (m) {
        const n = Number(m[1]);
        if (n > maxNum) maxNum = n;
      }
    }
    return `INV-${maxNum + 1}`;
  }

  function handleChangeCashierMode(mode: CashierMode) {
    setCashierMode(mode);
    saveCashierMode(mode);
  }

  // Store mutation handlers
  function handleCreateSale(payload: {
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
  }): SaleRecord {
    const saleId = generateId('sale');
    const invoiceNo = nextInvoiceNumber(store.sales);
    const gross = Number((payload.qty * payload.unitPrice).toFixed(2));
    const isReturn = Boolean(payload.isReturn);
    const totalPrice = isReturn ? -gross : gross;

    const previewRecord: SaleRecord = {
      id: saleId,
      invoiceNo,
      ownerId: activeUser.id,
      itemName: payload.itemName,
      category: payload.category,
      qty: payload.qty,
      unitPrice: payload.unitPrice,
      estCost: payload.estCost,
      totalPrice,
      lineGrossTotal: totalPrice,
      isReturn,
      paymentType: payload.paymentType,
      customerName: payload.customerName.trim() || undefined,
      notes: payload.notes,
      saleDate: payload.saleDate,
      cashierName: activeUser.displayName,
    };

    setStore((prev) => {
      let nextCustomers = prev.customers;
      let nextCustTxs = prev.customerTransactions;
      let customerId = '';
      let customerName = payload.customerName.trim();

      if (payload.paymentType === 'آجل' && customerName) {
        const found = prev.customers.find(
          (c) => c.name.trim().toLowerCase() === customerName.toLowerCase()
        );
        if (found) {
          customerId = found.id;
          customerName = found.name;
        } else {
          customerId = generateId('cust');
          nextCustomers = [
            ...prev.customers,
            {
              id: customerId,
              ownerId: activeUser.id,
              name: customerName,
              phone: '',
            },
          ];
        }

        nextCustTxs = [
          {
            id: generateId('ctx'),
            ownerId: activeUser.id,
            customerId,
            transType: isReturn ? 'payment' : 'sale',
            description: isReturn
              ? `مرتجع: ${payload.itemName} (الكمية: ${payload.qty})`
              : `${payload.itemName} (الكمية: ${payload.qty})`,
            amount: gross,
            transDate: payload.saleDate,
            saleId,
          },
          ...prev.customerTransactions,
        ];
      }

      const finalRecord: SaleRecord = {
        ...previewRecord,
        customerId: customerId || undefined,
        customerName: customerName || undefined,
      };

      const { nextCatalog, nextShortages } = applyStockDelta(
        prev.catalogItems,
        prev.shortages,
        [{ itemName: payload.itemName, delta: isReturn ? payload.qty : -payload.qty }],
        activeUser.id,
        payload.saleDate
      );

      return {
        ...prev,
        sales: [finalRecord, ...prev.sales],
        customers: nextCustomers,
        customerTransactions: nextCustTxs,
        catalogItems: nextCatalog,
        shortages: nextShortages,
        auditLogs: appendLog(
          prev,
          activeUser,
          isReturn ? 'مرتجع مبيعات' : 'تسجيل بيع',
          `${invoiceNo}: ${payload.itemName} (${formatMoney(totalPrice)} ج.م - ${payload.paymentType})`
        ),
      };
    });

    return previewRecord;
  }

  function handleCreateInvoice(payload: {
    items: CartItem[];
    paymentType: PaymentType;
    customerName: string;
    saleDate: string;
    discountAmount: number;
    paidAmount?: number;
    changeAmount?: number;
  }): SaleRecord[] {
    const invoiceNo = nextInvoiceNumber(store.sales);
    const grossTotal = payload.items.reduce(
      (acc, it) => acc + Number((it.qty * it.unitPrice).toFixed(2)),
      0
    );
    const discount = Math.min(grossTotal, Math.max(0, payload.discountAmount));
    const netTotal = Math.max(0, Number((grossTotal - discount).toFixed(2)));
    const firstSaleId = generateId('sale');

    let remainingDiscount = discount;
    const createdLines: SaleRecord[] = payload.items.map((it, idx) => {
      const lineGross = Number((it.qty * it.unitPrice).toFixed(2));
      let lineDisc = 0;
      if (discount > 0 && grossTotal > 0) {
        if (idx === payload.items.length - 1) {
          lineDisc = Number(remainingDiscount.toFixed(2));
        } else {
          lineDisc = Number(((lineGross / grossTotal) * discount).toFixed(2));
          remainingDiscount = Number((remainingDiscount - lineDisc).toFixed(2));
        }
      }
      const lineNet = Number((lineGross - lineDisc).toFixed(2));
      return {
        id: idx === 0 ? firstSaleId : generateId('sale'),
        invoiceNo,
        ownerId: activeUser.id,
        itemName: it.itemName,
        category: it.category,
        qty: it.qty,
        unitPrice: it.unitPrice,
        estCost: it.estCost,
        totalPrice: lineNet,
        lineGrossTotal: lineGross,
        discountAmount: discount > 0 ? discount : undefined,
        paidAmount: payload.paidAmount,
        changeAmount: payload.changeAmount,
        paymentType: payload.paymentType,
        customerName: payload.customerName.trim() || undefined,
        notes: it.notes,
        saleDate: payload.saleDate,
        cashierName: activeUser.displayName,
      };
    });

    setStore((prev) => {
      let nextCustomers = prev.customers;
      let nextCustTxs = prev.customerTransactions;
      let customerId = '';
      let customerName = payload.customerName.trim();

      if (payload.paymentType === 'آجل' && customerName) {
        const found = prev.customers.find(
          (c) => c.name.trim().toLowerCase() === customerName.toLowerCase()
        );
        if (found) {
          customerId = found.id;
          customerName = found.name;
        } else {
          customerId = generateId('cust');
          nextCustomers = [
            ...prev.customers,
            {
              id: customerId,
              ownerId: activeUser.id,
              name: customerName,
              phone: '',
            },
          ];
        }

        nextCustTxs = [
          {
            id: generateId('ctx'),
            ownerId: activeUser.id,
            customerId,
            transType: 'sale',
            description: `فاتورة ${invoiceNo} (${payload.items.length} أصناف)`,
            amount: netTotal,
            transDate: payload.saleDate,
            saleId: firstSaleId,
          },
          ...prev.customerTransactions,
        ];
      }

      const linesWithCustomer = createdLines.map((ln) => ({
        ...ln,
        customerId: customerId || undefined,
        customerName: customerName || undefined,
      }));

      const { nextCatalog, nextShortages } = applyStockDelta(
        prev.catalogItems,
        prev.shortages,
        payload.items.map((it) => ({ itemName: it.itemName, delta: -it.qty })),
        activeUser.id,
        payload.saleDate
      );

      return {
        ...prev,
        sales: [...linesWithCustomer.reverse(), ...prev.sales],
        customers: nextCustomers,
        customerTransactions: nextCustTxs,
        catalogItems: nextCatalog,
        shortages: nextShortages,
        auditLogs: appendLog(
          prev,
          activeUser,
          'اعتماد فاتورة',
          `${invoiceNo}: ${payload.items.length} أصناف (صافي ${formatMoney(netTotal)} ج.م - ${payload.paymentType})`
        ),
      };
    });

    return createdLines;
  }

  function handleUpdateSale(
    saleId: string,
    updates: {
      itemName: string;
      qty: number;
      unitPrice: number;
      estCost: number;
      notes: string;
      saleDate: string;
    }
  ) {
    setStore((prev) => {
      const totalPrice = Number((updates.qty * updates.unitPrice).toFixed(2));
      return {
        ...prev,
        sales: prev.sales.map((s) =>
          s.id === saleId
            ? {
                ...s,
                itemName: updates.itemName,
                qty: updates.qty,
                unitPrice: updates.unitPrice,
                estCost: updates.estCost,
                totalPrice,
                notes: updates.notes,
                saleDate: updates.saleDate,
              }
            : s
        ),
        auditLogs: appendLog(
          prev,
          activeUser,
          'تعديل بيع',
          `تعديل ${updates.itemName} (${formatMoney(totalPrice)} ج.م)`
        ),
      };
    });
  }

  function handleDeleteSale(saleId: string) {
    setStore((prev) => {
      const target = prev.sales.find((s) => s.id === saleId);
      return {
        ...prev,
        sales: prev.sales.filter((s) => s.id !== saleId),
        customerTransactions: prev.customerTransactions.filter(
          (tx) => tx.saleId !== saleId
        ),
        auditLogs: appendLog(
          prev,
          activeUser,
          'حذف بيع',
          target ? `${target.itemName} (${formatMoney(target.totalPrice)} ج.م)` : saleId
        ),
      };
    });
  }

  function handleAddToCashierFromItems(item: CatalogItem) {
    if (cashierMode === 'cart') {
      setCartItems((prev) => {
        const idx = prev.findIndex(
          (c) =>
            c.itemName.trim().toLowerCase() === item.name.trim().toLowerCase() &&
            c.unitPrice === item.salePrice
        );
        if (idx >= 0) {
          return prev.map((c, i) =>
            i === idx ? { ...c, qty: Number((c.qty + 1).toFixed(2)) } : c
          );
        }
        return [
          ...prev,
          {
            id: `cart_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            barcode: item.barcode,
            itemName: item.name,
            category: item.category,
            qty: 1,
            unitPrice: item.salePrice,
            estCost: item.estCost,
          },
        ];
      });
      notify(`تمت إضافة "${item.name}" (${formatMoney(item.salePrice)} ج.م) إلى سلة الفاتورة.`);
      return;
    }

    handleCreateSale({
      itemName: item.name,
      category: item.category,
      qty: 1,
      unitPrice: item.salePrice,
      estCost: item.estCost,
      paymentType: 'نقداً',
      customerName: '',
      notes: `من شاشة الأصناف (${item.barcode})`,
      saleDate: todayISO(),
    });
    notify(`تمت إضافة "${item.name}" (${formatMoney(item.salePrice)} ج.م) إلى الكاشير بنجاح.`);
  }

  function handleExportBackup() {
    const nowIso = new Date().toISOString();
    const payload: BackupPayload = {
      version: '2.2',
      exportedAt: nowIso,
      storeName: 'مكتبة الجمال',
      ...store,
      settings,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `نسخة_مكتبة_الجمال_${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    saveLastExportIso(nowIso);
    setLastExportIso(nowIso);
    setAutoBackups(saveAutoSnapshot(store, { force: true }));
    notify('تم حفظ وتصدير النسخة الاحتياطية بنجاح.');
  }

  function handleRestoreLatestAutoBackup() {
    const latest = autoBackups[0];
    if (!latest) {
      notify('لا توجد نسخة تلقائية محفوظة بعد.', 'error');
      return;
    }
    const parsed = latest.payload;
    setStore((prev) => ({
      sales: Array.isArray(parsed.sales) ? parsed.sales : prev.sales,
      customers: Array.isArray(parsed.customers) ? parsed.customers : prev.customers,
      customerTransactions: Array.isArray(parsed.customerTransactions)
        ? parsed.customerTransactions
        : prev.customerTransactions,
      suppliers: Array.isArray(parsed.suppliers) ? parsed.suppliers : prev.suppliers,
      supplierTransactions: Array.isArray(parsed.supplierTransactions)
        ? parsed.supplierTransactions
        : prev.supplierTransactions,
      shortages: Array.isArray(parsed.shortages) ? parsed.shortages : prev.shortages,
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : prev.expenses,
      catalogItems:
        Array.isArray(parsed.catalogItems) && parsed.catalogItems.length > 0
          ? parsed.catalogItems
          : prev.catalogItems,
      drawerClosings: Array.isArray(parsed.drawerClosings)
        ? parsed.drawerClosings
        : prev.drawerClosings,
      systemUsers:
        Array.isArray(parsed.systemUsers) && parsed.systemUsers.length > 0
          ? parsed.systemUsers
          : prev.systemUsers,
      auditLogs: appendLog(
        prev,
        activeUser,
        'استعادة نسخة تلقائية',
        `استعادة النسخة التلقائية بتاريخ ${latest.snapshotDate}`
      ),
    }));
    setConfirmAutoRestore(false);
    notify(`تمت استعادة النسخة التلقائية (${latest.snapshotDate}) بنجاح.`);
  }

  async function handleImportBackup(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<BackupPayload>;
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.sales)) {
        notify('ملف النسخة الاحتياطية غير صالح.', 'error');
        return;
      }
      setStore((prev) => ({
        sales: Array.isArray(parsed.sales) ? parsed.sales : prev.sales,
        customers: Array.isArray(parsed.customers) ? parsed.customers : prev.customers,
        customerTransactions: Array.isArray(parsed.customerTransactions)
          ? parsed.customerTransactions
          : prev.customerTransactions,
        suppliers: Array.isArray(parsed.suppliers) ? parsed.suppliers : prev.suppliers,
        supplierTransactions: Array.isArray(parsed.supplierTransactions)
          ? parsed.supplierTransactions
          : prev.supplierTransactions,
        shortages: Array.isArray(parsed.shortages) ? parsed.shortages : prev.shortages,
        expenses: Array.isArray(parsed.expenses) ? parsed.expenses : prev.expenses,
        catalogItems:
          Array.isArray(parsed.catalogItems) && parsed.catalogItems.length > 0
            ? parsed.catalogItems
            : prev.catalogItems,
        drawerClosings: Array.isArray(parsed.drawerClosings)
          ? parsed.drawerClosings
          : prev.drawerClosings,
        systemUsers:
          Array.isArray(parsed.systemUsers) && parsed.systemUsers.length > 0
            ? parsed.systemUsers
            : prev.systemUsers,
        auditLogs: appendLog(
          prev,
          activeUser,
          'استعادة نسخة',
          `استعادة بيانات من ملف ${file.name}`
        ),
      }));
      if (parsed.settings && typeof parsed.settings === 'object') {
        setSettings((prev) => ({ ...prev, ...parsed.settings }));
      }
      notify('تمت استعادة بيانات النسخة الاحتياطية بنجاح.');
    } catch {
      notify('تعذر قراءة ملف النسخة الاحتياطية.', 'error');
    }
  }

  const formattedTime = now.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const formattedArabicDate = now.toLocaleDateString('ar-EG', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const isElectronApp = Boolean(window.electronAPI?.isElectron);

  return (
    <div className="erp-canvas min-h-screen flex flex-col">
      {/* Custom Colored Electron Title Bar */}
      {isElectronApp && (
        <div
          className="h-8 px-36 flex items-center justify-center text-[11px] font-bold select-none no-print shrink-0"
          style={
            {
              backgroundColor: 'var(--theme-topbar-bg)',
              color: 'var(--theme-topbar-text)',
              WebkitAppRegion: 'drag',
            } as React.CSSProperties
          }
        >
          <span className="truncate">مكتبة الجمال - نظام المبيعات والحسابات</span>
        </div>
      )}

      {/* Slim Top System Info Strip */}
      {vis.showInfoStrip && (
        <div className="erp-info-strip border-b px-4 py-1 text-[11px] flex flex-wrap items-center justify-between gap-2 no-print">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              الشركة: <strong>مكتبة الجمال</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              الفرع: <strong>الفرع الرئيسي</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              المستخدم: <strong>{activeUser.displayName}</strong> (
              {activeUser.role === 'manager' ? 'مدير النظام' : 'كاشير'})
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className="btn-plain inline-flex items-center gap-1 hover:opacity-80 font-bold cursor-pointer"
            >
              <Settings className="w-3 h-3" />
              <span>الإعدادات</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="btn-plain inline-flex items-center gap-1 hover:text-rose-600 font-bold cursor-pointer"
            >
              <LogOut className="w-3 h-3" />
              <span>تسجيل الخروج</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Dark Top Bar */}
      <header className="erp-topbar border-b-2 px-4 h-12 flex items-center justify-between gap-6 no-print">
        <div className="flex items-center gap-1 overflow-x-auto">
          <span className="text-base font-extrabold text-white whitespace-nowrap shrink-0 pl-4 ml-2 border-l border-[#235280]">
            مكتبة الجمال
          </span>
          {vis.showTopNav && (
            <nav className="flex items-center">
              {topBarModules.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`inline-flex items-center gap-1.5 px-3 h-12 text-xs font-bold whitespace-nowrap shrink-0 transition-colors border-b-2 cursor-pointer ${
                      isActive
                        ? 'bg-[#1D4E7E] text-white border-[#63B3ED]'
                        : 'text-[#DCE8F5] border-transparent hover:bg-[#16426D] hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            title={settings.theme === 'dark' ? 'التحويل إلى وضع النهار' : 'التحويل إلى وضع الليل'}
            aria-label={settings.theme === 'dark' ? 'وضع النهار' : 'وضع الليل'}
            className="inline-flex items-center justify-center w-8 h-8 bg-[#184673] hover:bg-[#1F5488] border border-[#2C6194] rounded-full text-amber-300 transition-colors cursor-pointer"
          >
            {settings.theme === 'dark' ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4 text-[#DCE8F5]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            title="إعدادات البرنامج"
            aria-label="إعدادات البرنامج"
            className="inline-flex items-center justify-center w-8 h-8 bg-[#184673] hover:bg-[#1F5488] border border-[#2C6194] rounded-full text-[#DCE8F5] hover:text-white transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>

          {vis.showCalculatorButton && (
            <button
              type="button"
              onClick={() => setCalculatorOpen(true)}
              title="الآلة الحاسبة السريعة"
              aria-label="الآلة الحاسبة السريعة"
              className="inline-flex items-center gap-1.5 bg-[#184673] hover:bg-[#1F5488] border border-[#2C6194] rounded-full px-3 py-1.5 text-xs font-bold text-[#DCE8F5] hover:text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Calculator className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden sm:inline">آلة حاسبة</span>
            </button>
          )}

          {vis.showSearchButton && (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden md:flex items-center justify-between gap-6 bg-[#184673] hover:bg-[#1F5488] border border-[#2C6194] rounded-full px-3.5 py-1.5 text-xs text-[#C7DDF2] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Search className="w-3.5 h-3.5" />
                <span>ابحث في النظام...</span>
              </span>
              <kbd className="text-[10px] font-num bg-[#0E345A] px-1.5 py-0.5 rounded text-[#9AC0E4]">
                Ctrl+K
              </kbd>
            </button>
          )}
        </div>
      </header>

      {/* Dynamic ERP Desktop Workspace Canvas */}
      <div
        className={`flex-1 p-3 lg:p-4 grid grid-cols-1 ${workspaceGridClass} gap-4 items-start max-w-[1600px] w-full mx-auto`}
      >
        {/* Right Sidebar (RTL Start): Brand Monogram & Centered Quick-Access Vertical Menu */}
        {vis.showRightSidebar && (
          <aside className="space-y-3 no-print order-2 xl:order-1">
            {vis.showLogoCard && (
              <div className="erp-card-surface bg-white border border-[#CBD9E6] rounded-lg p-3.5 flex justify-center">
                <ErpLogo />
              </div>
            )}

            {vis.showQuickAccessMenu && (
              <div className="erp-card-surface bg-white border border-[#CBD9E6] rounded-lg overflow-hidden shadow-xs">
                <div className="erp-topbar px-3 py-2.5 flex items-center justify-center gap-2 text-xs font-bold text-center">
                  <Zap className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>الوصول السريع</span>
                </div>
                <div className="divide-y divide-[#EEF3F8]">
                  {visibleModules.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveTab(item.id)}
                        className={`btn-plain w-full px-3 py-2.5 flex items-center justify-center gap-2 text-xs font-bold transition-colors text-center cursor-pointer ${
                          isActive
                            ? 'bg-[#EAF1F8] text-[#0E345A] border-r-4 border-[#2B629B]'
                            : 'text-slate-700 hover:bg-[#F8FAFC] hover:text-[#123B63]'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-[#2B629B]' : 'text-slate-500'
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </aside>
        )}

        {/* Center Column: Floating ERP Window Frame */}
        <main className="order-1 xl:order-2 min-w-0">
          <div className="erp-card-surface bg-white rounded-lg border border-[#CBD9E6] shadow-[0_12px_32px_rgba(14,52,90,0.08)] overflow-hidden">
            {/* Window Title Bar */}
            <div className="erp-window-bar text-white px-4 py-2.5 flex items-center justify-between gap-4 no-print">
              <div className="flex items-center gap-2 text-sm font-bold truncate">
                <ActiveIcon className="w-4 h-4 shrink-0" />
                <span className="truncate">{activeNav.windowTitle}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {vis.showLeftSidebar && (
                  <button
                    type="button"
                    onClick={toggleLeftSidebar}
                    title={
                      settings.leftSidebarCollapsed
                        ? 'إظهار قائمة النسخ الاحتياطي والمؤشرات'
                        : 'طي قائمة النسخ الاحتياطي والمؤشرات'
                    }
                    className="btn-plain inline-flex items-center gap-1 px-2 py-1 rounded bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold transition-colors cursor-pointer"
                  >
                    {settings.leftSidebarCollapsed ? (
                      <>
                        <PanelLeftOpen className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">إظهار النسخ والمؤشرات</span>
                      </>
                    ) : (
                      <>
                        <PanelLeftClose className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">طي القائمة</span>
                      </>
                    )}
                  </button>
                )}
                <span className="text-xs text-[#DCEBFA] hidden md:inline">
                  الفرع الرئيسي
                </span>
                <button
                  type="button"
                  onClick={() => window.print()}
                  title="طباعة الشاشة الحالية"
                  className="btn-plain p-1 rounded hover:bg-white/15 transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Toast Notification inside Window */}
            {toast && (
              <div
                className={`px-4 py-2 text-xs font-bold flex items-center gap-2 border-b no-print ${
                  toast.type === 'error'
                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                }`}
              >
                {toast.type === 'error' ? (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                )}
                <span>{toast.text}</span>
              </div>
            )}

            {/* Window Body */}
            <div className="p-3.5 lg:p-4">
              {activeTab === 'sales' && (
                <SalesPage
                  sales={store.sales}
                  customers={store.customers}
                  catalogItems={store.catalogItems}
                  role={activeUser.role}
                  cashierName={activeUser.displayName}
                  cashierMode={cashierMode}
                  onChangeCashierMode={handleChangeCashierMode}
                  cartItems={cartItems}
                  onSetCartItems={setCartItems}
                  onCreateSale={handleCreateSale}
                  onCreateInvoice={handleCreateInvoice}
                  onUpdateSale={handleUpdateSale}
                  onDeleteSale={handleDeleteSale}
                  onOpenItemsScreen={() => setActiveTab('items')}
                  onOpenCalculator={() => setCalculatorOpen(true)}
                  invoiceTemplate={activeInvoiceTemplate}
                  showQuickPickBtn={vis.showSalesQuickPickBtn}
                  showItemsBtn={vis.showSalesItemsBtn}
                  showCalculatorBtn={vis.showCalculatorButton}
                  showBarcodeField={vis.showSalesBarcode}
                  onNotify={notify}
                  onOpenSearch={() => setSearchOpen(true)}
                />
              )}
              {activeTab === 'items' && (
                <ItemsPage
                  items={store.catalogItems}
                  customGroups={store.customGroups}
                  role={currentUser.role}
                  onAddItem={(item) =>
                    setStore((prev) => ({
                      ...prev,
                      catalogItems: [
                        ...prev.catalogItems,
                        { id: generateId('itm'), ...item },
                      ],
                      auditLogs: appendLog(
                        prev,
                        currentUser,
                        'إضافة صنف',
                        `${item.name} (${item.category})`
                      ),
                    }))
                  }
                  onUpdateItem={(updated) =>
                    setStore((prev) => ({
                      ...prev,
                      catalogItems: prev.catalogItems.map((it) =>
                        it.id === updated.id ? updated : it
                      ),
                      auditLogs: appendLog(
                        prev,
                        currentUser,
                        'تعديل صنف',
                        updated.name
                      ),
                    }))
                  }
                  onDeleteItem={(id) =>
                    setStore((prev) => {
                      const target = prev.catalogItems.find((it) => it.id === id);
                      return {
                        ...prev,
                        catalogItems: prev.catalogItems.filter((it) => it.id !== id),
                        auditLogs: appendLog(
                          prev,
                          currentUser,
                          'حذف صنف',
                          target ? target.name : id
                        ),
                      };
                    })
                  }
                  onAddGroup={(groupName) =>
                    setStore((prev) => {
                      const existing = prev.customGroups || [];
                      if (existing.includes(groupName)) return prev;
                      return {
                        ...prev,
                        customGroups: [...existing, groupName],
                        auditLogs: appendLog(
                          prev,
                          currentUser,
                          'إضافة مجموعة',
                          groupName
                        ),
                      };
                    })
                  }
                  onRenameGroup={(oldName, newName) =>
                    setStore((prev) => {
                      const nextCustom = (prev.customGroups || []).map((g) =>
                        g === oldName ? newName : g
                      );
                      if (!nextCustom.includes(newName)) {
                        nextCustom.push(newName);
                      }
                      return {
                        ...prev,
                        catalogItems: prev.catalogItems.map((it) =>
                          it.category === oldName
                            ? { ...it, category: newName }
                            : it
                        ),
                        customGroups: nextCustom,
                        auditLogs: appendLog(
                          prev,
                          currentUser,
                          'تعديل اسم مجموعة',
                          `${oldName} ← ${newName}`
                        ),
                      };
                    })
                  }
                  onDeleteGroup={(groupName, moveToGroup) =>
                    setStore((prev) => ({
                      ...prev,
                      catalogItems: prev.catalogItems.map((it) =>
                        it.category === groupName
                          ? { ...it, category: moveToGroup }
                          : it
                      ),
                      customGroups: (prev.customGroups || []).filter(
                        (g) => g !== groupName
                      ),
                      auditLogs: appendLog(
                        prev,
                        currentUser,
                        'حذف مجموعة',
                        `حذف ${groupName} ونقل الأصناف إلى ${moveToGroup}`
                      ),
                    }))
                  }
                  onAddToCashier={handleAddToCashierFromItems}
                  onGoToCashier={() => setActiveTab('sales')}
                  onNotify={notify}
                />
              )}
              {activeTab === 'customers' && (
                <CustomersPage
                  customers={store.customers}
                  transactions={store.customerTransactions}
                  onCreateCustomer={(name, phone) =>
                    setStore((prev) => ({
                      ...prev,
                      customers: [
                        ...prev.customers,
                        { id: generateId('cust'), ownerId: currentUser.id, name, phone },
                      ],
                      auditLogs: appendLog(prev, currentUser, 'إضافة عميل', name),
                    }))
                  }
                  onUpdateCustomer={(id, name, phone) =>
                    setStore((prev) => ({
                      ...prev,
                      customers: prev.customers.map((c) =>
                        c.id === id ? { ...c, name, phone } : c
                      ),
                      auditLogs: appendLog(prev, currentUser, 'تعديل عميل', name),
                    }))
                  }
                  onAddPayment={(customerId, amount, description, transDate) =>
                    setStore((prev) => {
                      const cust = prev.customers.find((c) => c.id === customerId);
                      return {
                        ...prev,
                        customerTransactions: [
                          {
                            id: generateId('ctx'),
                            ownerId: currentUser.id,
                            customerId,
                            transType: 'payment',
                            description,
                            amount,
                            transDate,
                          },
                          ...prev.customerTransactions,
                        ],
                        auditLogs: appendLog(
                          prev,
                          currentUser,
                          'تحصيل قسط',
                          `${cust?.name || 'عميل'}: ${formatMoney(amount)} ج.م`
                        ),
                      };
                    })
                  }
                  onNotify={notify}
                  onOpenSearch={() => setSearchOpen(true)}
                />
              )}
              {activeTab === 'suppliers' && (
                <SuppliersPage
                  suppliers={store.suppliers}
                  transactions={store.supplierTransactions}
                  onCreateSupplier={(name, category, phone) =>
                    setStore((prev) => ({
                      ...prev,
                      suppliers: [
                        ...prev.suppliers,
                        {
                          id: generateId('sup'),
                          ownerId: currentUser.id,
                          name,
                          category,
                          phone,
                        },
                      ],
                      auditLogs: appendLog(prev, currentUser, 'إضافة مورد', name),
                    }))
                  }
                  onUpdateSupplier={(id, name, category, phone) =>
                    setStore((prev) => ({
                      ...prev,
                      suppliers: prev.suppliers.map((s) =>
                        s.id === id ? { ...s, name, category, phone } : s
                      ),
                      auditLogs: appendLog(prev, currentUser, 'تعديل مورد', name),
                    }))
                  }
                  onAddSupplierTx={(supplierId, transType, amount, description, transDate) =>
                    setStore((prev) => {
                      const sup = prev.suppliers.find((s) => s.id === supplierId);
                      return {
                        ...prev,
                        supplierTransactions: [
                          {
                            id: generateId('stx'),
                            ownerId: currentUser.id,
                            supplierId,
                            transType,
                            description:
                              description ||
                              (transType === 'invoice' ? 'فاتورة بضاعة' : 'دفعة سداد نقدية'),
                            amount,
                            transDate,
                          },
                          ...prev.supplierTransactions,
                        ],
                        auditLogs: appendLog(
                          prev,
                          currentUser,
                          transType === 'invoice' ? 'فاتورة مورد' : 'سداد مورد',
                          `${sup?.name || 'مورد'}: ${formatMoney(amount)} ج.م`
                        ),
                      };
                    })
                  }
                  onNotify={notify}
                  onOpenSearch={() => setSearchOpen(true)}
                />
              )}
              {activeTab === 'shortages' && (
                <ShortagesPage
                  shortages={store.shortages}
                  sales={store.sales}
                  suppliers={store.suppliers}
                  catalogItems={store.catalogItems}
                  onCreateShortage={(itemName, notes, supplierGroup, addedDate) =>
                    setStore((prev) => ({
                      ...prev,
                      shortages: [
                        ...prev.shortages,
                        {
                          id: generateId('shrt'),
                          ownerId: currentUser.id,
                          itemName,
                          notes,
                          supplierGroup,
                          addedDate,
                        },
                      ],
                      auditLogs: appendLog(prev, currentUser, 'إضافة ناقص', itemName),
                    }))
                  }
                  onUpdateShortage={(id, itemName, notes, supplierGroup, addedDate) =>
                    setStore((prev) => ({
                      ...prev,
                      shortages: prev.shortages.map((sh) =>
                        sh.id === id
                          ? { ...sh, itemName, notes, supplierGroup, addedDate }
                          : sh
                      ),
                    }))
                  }
                  onDeleteShortage={(id) =>
                    setStore((prev) => ({
                      ...prev,
                      shortages: prev.shortages.filter((sh) => sh.id !== id),
                    }))
                  }
                  onClearAllShortages={() =>
                    setStore((prev) => ({
                      ...prev,
                      shortages: [],
                      auditLogs: appendLog(prev, currentUser, 'مسح النواقص', 'مسح كشف النواقص بالكامل'),
                    }))
                  }
                  onNotify={notify}
                  onOpenSearch={() => setSearchOpen(true)}
                />
              )}
              {activeTab === 'expenses' && (
                <ExpensesPage
                  sales={store.sales}
                  customerTransactions={store.customerTransactions}
                  expenses={store.expenses}
                  role={currentUser.role}
                  onCreateExpense={(reason, amount, expenseDate) =>
                    setStore((prev) => ({
                      ...prev,
                      expenses: [
                        {
                          id: generateId('exp'),
                          ownerId: currentUser.id,
                          reason,
                          amount,
                          expenseDate,
                        },
                        ...prev.expenses,
                      ],
                      auditLogs: appendLog(
                        prev,
                        currentUser,
                        'تسجيل مصروف',
                        `${reason} (${formatMoney(amount)} ج.م)`
                      ),
                    }))
                  }
                  onDeleteExpense={(id) =>
                    setStore((prev) => ({
                      ...prev,
                      expenses: prev.expenses.filter((ex) => ex.id !== id),
                    }))
                  }
                  onNotify={notify}
                  onOpenSearch={() => setSearchOpen(true)}
                />
              )}
              {activeTab === 'drawer' && (
                <DrawerClosingPage
                  sales={store.sales}
                  customerTransactions={store.customerTransactions}
                  expenses={store.expenses}
                  closings={store.drawerClosings}
                  cashierName={currentUser.displayName}
                  role={currentUser.role}
                  onSaveClosing={(rec: Omit<DrawerClosingRecord, 'id' | 'createdAtIso'>) =>
                    setStore((prev) => ({
                      ...prev,
                      drawerClosings: [
                        {
                          id: generateId('drw'),
                          createdAtIso: new Date().toISOString(),
                          ...rec,
                        },
                        ...prev.drawerClosings,
                      ],
                      auditLogs: appendLog(
                        prev,
                        currentUser,
                        'تقفيل الدرج',
                        `وردية ${rec.closeDate}: فعلي ${formatMoney(rec.actualCash)} / متوقع ${formatMoney(rec.expectedCash)}`
                      ),
                    }))
                  }
                  onDeleteClosing={(id) =>
                    setStore((prev) => ({
                      ...prev,
                      drawerClosings: prev.drawerClosings.filter((d) => d.id !== id),
                    }))
                  }
                  onNotify={notify}
                />
              )}
              {activeTab === 'analytics' && (
                <AnalyticsPage
                  sales={store.sales}
                  expenses={store.expenses}
                  role={activeUser.role}
                  onNotify={notify}
                />
              )}
              {activeTab === 'users' && currentUser.role === 'manager' && (
                <UsersAndAuditPage
                  users={store.systemUsers}
                  auditLogs={store.auditLogs}
                  currentUserId={currentUser.id}
                  onAddUser={(u) =>
                    setStore((prev) => ({
                      ...prev,
                      systemUsers: [
                        ...prev.systemUsers,
                        { id: generateId('usr'), ...u },
                      ],
                      auditLogs: appendLog(
                        prev,
                        currentUser,
                        'إضافة مستخدم',
                        `${u.displayName} (${u.role})`
                      ),
                    }))
                  }
                  onToggleUserActive={(id) =>
                    setStore((prev) => ({
                      ...prev,
                      systemUsers: prev.systemUsers.map((u) =>
                        u.id === id ? { ...u, active: !u.active } : u
                      ),
                    }))
                  }
                  onDeleteUser={(id) =>
                    setStore((prev) => ({
                      ...prev,
                      systemUsers: prev.systemUsers.filter((u) => u.id !== id),
                    }))
                  }
                  onNotify={notify}
                />
              )}
              {activeTab === 'settings' && (
                <SettingsPage
                  settings={settings}
                  modules={allowedModules.map((m) => ({
                    id: m.id,
                    label: m.label,
                  }))}
                  onChangeSettings={setSettings}
                  onNotify={notify}
                />
              )}
            </div>
          </div>
        </main>

        {/* Left Sidebar (RTL End): Collapsible Live Clock Card + Daily Snapshot + Backup/Restore */}
        {leftSidebarVisible && (
          <aside className="space-y-3 no-print order-3">
            <button
              type="button"
              onClick={toggleLeftSidebar}
              className="w-full inline-flex items-center justify-center gap-1.5 bg-white hover:bg-[#EAF1F8] border border-[#CBD9E6] text-[#123B63] text-[11px] font-bold py-1.5 px-2.5 rounded-lg shadow-xs cursor-pointer"
            >
              <PanelLeftClose className="w-3.5 h-3.5" />
              <span>طي القائمة الجانبية</span>
            </button>

            {(vis.showClockCard || vis.showKpiCard) && (
              <div className="bg-white border border-[#CBD9E6] rounded-lg overflow-hidden shadow-xs">
                {vis.showClockCard && (
                  <div className="bg-[#163C63] text-white px-3 py-3 text-center">
                    <div className="text-2xl font-bold font-num tracking-wider">
                      {formattedTime}
                    </div>
                    <div className="text-[11px] text-[#DCEBFA] mt-1">
                      {formattedArabicDate}
                    </div>
                  </div>
                )}
                {vis.showKpiCard && (
                  <>
                    <div className="erp-topbar px-3 py-1.5 text-center text-[11px] font-bold border-t">
                      مؤشرات اليوم المباشرة
                    </div>
                    <div className="p-2.5 space-y-2 text-xs text-center">
                      <div className="flex flex-col gap-1 border-b border-[#EEF3F8] pb-1.5">
                        <span className="text-slate-600 text-[11px]">مبيعات اليوم</span>
                        <div className="bg-[#EAF1F8] border border-[#CBD9E6] rounded px-2 py-1 flex items-center justify-center gap-1">
                          <span className="text-sm font-extrabold font-num text-[#123B63]">
                            {formatMoney(todaySummary.totalSales)}
                          </span>
                          <span className="text-[10px] font-bold text-[#2B629B]">ج.م</span>
                        </div>
                      </div>
                      <div className="flex flex-col gap-1 border-b border-[#EEF3F8] pb-1.5">
                        <span className="text-slate-600 text-[11px]">نقدية الدرج</span>
                        <div className="bg-[#EAF1F8] border border-[#CBD9E6] rounded px-2 py-1 flex items-center justify-center gap-1">
                          <span className="text-sm font-extrabold font-num text-emerald-700">
                            {formatMoney(todaySummary.drawerCash)}
                          </span>
                          <span className="text-[10px] font-bold text-emerald-600">ج.م</span>
                        </div>
                      </div>
                      <div className="flex flex-col gap-1 border-b border-[#EEF3F8] pb-1.5">
                        <span className="text-slate-600 text-[11px]">ديون العملاء</span>
                        <div className="bg-[#EAF1F8] border border-[#CBD9E6] rounded px-2 py-1 flex items-center justify-center gap-1">
                          <span className="text-sm font-extrabold font-num text-rose-700">
                            {formatMoney(todaySummary.totalCustomerDebt)}
                          </span>
                          <span className="text-[10px] font-bold text-rose-600">ج.م</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-center gap-2 pt-0.5">
                        <span className="text-slate-600 text-[11px]">النواقص:</span>
                        <span className="font-bold font-num text-[#123B63]">
                          {todaySummary.shortagesCount} صنف
                        </span>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {activeUser.role === 'manager' && vis.showBackupCard && (
              <div className="bg-white border border-[#CBD9E6] rounded-lg p-3 space-y-2 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0E345A]">
                    النسخ الاحتياطي التلقائي
                  </span>
                  <span className="text-[10px] font-num font-bold text-[#2B629B]">
                    {autoBackups.length}/7
                  </span>
                </div>
                {autoBackups[0] && (
                  <div className="bg-[#F8FAFC] border border-[#E3EDF6] rounded px-2 py-1.5 text-[10px] text-slate-600 space-y-0.5">
                    <div>
                      آخر حفظ تلقائي:{' '}
                      <strong className="font-num text-[#123B63]">
                        {autoBackups[0].snapshotDate}
                      </strong>
                    </div>
                    <div className="font-num">
                      المبيعات: {autoBackups[0].salesCount} · العملاء:{' '}
                      {autoBackups[0].customersCount}
                    </div>
                  </div>
                )}
                {(!lastExportIso || !lastExportIso.startsWith(todayISO())) && (
                  <div className="text-[10px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1">
                    تذكير: يفضل تنزيل نسخة ملف JSON يومياً للحفظ الخارجي.
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="w-full inline-flex items-center justify-center gap-1.5 bg-[#2B629B] hover:bg-[#1E4F82] text-white text-xs font-bold py-2 px-3 rounded transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تصدير نسخة JSON الآن</span>
                </button>
                {autoBackups.length > 0 && !confirmAutoRestore && (
                  <button
                    type="button"
                    onClick={() => setConfirmAutoRestore(true)}
                    className="w-full inline-flex items-center justify-center gap-1.5 bg-[#EAF1F8] hover:bg-[#DCEBFA] border border-[#CBD9E6] text-[#123B63] text-[11px] font-bold py-1.5 px-2.5 rounded transition-colors cursor-pointer"
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>استعادة آخر نسخة تلقائية</span>
                  </button>
                )}
                {confirmAutoRestore && (
                  <div className="bg-amber-50 border border-amber-200 rounded p-2 space-y-1.5 text-[11px]">
                    <div className="font-bold text-amber-900">
                      استعادة نسخة {autoBackups[0]?.snapshotDate}؟
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={handleRestoreLatestAutoBackup}
                        className="flex-1 bg-[#123B63] text-white font-bold py-1 rounded cursor-pointer"
                      >
                        تأكيد
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmAutoRestore(false)}
                        className="flex-1 bg-white border border-[#CBD9E6] text-slate-700 font-bold py-1 rounded cursor-pointer"
                      >
                        إلغاء
                      </button>
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full inline-flex items-center justify-center gap-1.5 bg-white hover:bg-[#EAF1F8] border border-[#CBD9E6] text-[#123B63] text-xs font-bold py-2 px-3 rounded transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>استعادة من ملف JSON</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportBackup}
                  className="hidden"
                />
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Quiet ERP Footer */}
      {vis.showFooter && (
        <footer className="px-6 py-2 text-[11px] text-slate-500 border-t border-[#DCE5EE] bg-white flex flex-wrap items-center justify-between gap-2 no-print">
          <span>مكتبة الجمال — نظام إدارة المبيعات والحسابات</span>
          <span>جميع التغييرات محفوظة ومؤمنة</span>
        </footer>
      )}

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={setActiveTab}
        sales={store.sales}
        customers={store.customers}
        suppliers={store.suppliers}
        shortages={store.shortages}
        catalogItems={store.catalogItems}
      />

      <CalculatorModal
        open={calculatorOpen}
        onClose={() => setCalculatorOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ErpWorkspace />
    </ErrorBoundary>
  );
}
