import type {
  AppSettings,
  AutoBackupSnapshot,
  BackupPayload,
  CashierMode,
  LocalStoreData,
} from '../types/erp';
import { DEFAULT_CATALOG_ITEMS, DEFAULT_SYSTEM_USERS } from './defaultSeed';
import { DEFAULT_APP_SETTINGS } from './defaultSettings';

const STORAGE_KEY = 'maktabat_elgamal_erp_v2';
const SESSION_KEY = 'maktabat_elgamal_session_v2';
const AUTO_BACKUPS_KEY = 'maktabat_elgamal_auto_backups_v2';
const LAST_EXPORT_KEY = 'maktabat_elgamal_last_export_v2';
const CASHIER_MODE_KEY = 'maktabat_elgamal_cashier_mode_v2';
const SETTINGS_KEY = 'maktabat_elgamal_settings_v2';
const MEMO_SEED_KEY = 'maktabat_elgamal_memo_seed_v1';

function localTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function generateId(prefix = 'rec'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function createInitialStore(): LocalStoreData {
  return {
    sales: [],
    customers: [],
    customerTransactions: [],
    suppliers: [],
    supplierTransactions: [],
    shortages: [],
    expenses: [],
    catalogItems: [...DEFAULT_CATALOG_ITEMS],
    drawerClosings: [],
    systemUsers: [...DEFAULT_SYSTEM_USERS],
    auditLogs: [],
  };
}

export function loadLocalStore(): LocalStoreData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createInitialStore();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<LocalStoreData>;
    const merged: LocalStoreData = {
      sales: Array.isArray(parsed.sales) ? parsed.sales : [],
      customers: Array.isArray(parsed.customers) ? parsed.customers : [],
      customerTransactions: Array.isArray(parsed.customerTransactions)
        ? parsed.customerTransactions
        : [],
      suppliers: Array.isArray(parsed.suppliers) ? parsed.suppliers : [],
      supplierTransactions: Array.isArray(parsed.supplierTransactions)
        ? parsed.supplierTransactions
        : [],
      shortages: Array.isArray(parsed.shortages) ? parsed.shortages : [],
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      catalogItems:
        Array.isArray(parsed.catalogItems) && parsed.catalogItems.length > 0
          ? parsed.catalogItems
          : [...DEFAULT_CATALOG_ITEMS],
      customGroups: Array.isArray(parsed.customGroups)
        ? parsed.customGroups
        : [],
      drawerClosings: Array.isArray(parsed.drawerClosings)
        ? parsed.drawerClosings
        : [],
      systemUsers:
        Array.isArray(parsed.systemUsers) && parsed.systemUsers.length > 0
          ? parsed.systemUsers
          : [...DEFAULT_SYSTEM_USERS],
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
    };
    if (!localStorage.getItem(MEMO_SEED_KEY)) {
      const existingIds = new Set(merged.catalogItems.map((it) => it.id));
      const existingNames = new Set(
        merged.catalogItems.map((it) => it.name.trim())
      );
      const memoItems = DEFAULT_CATALOG_ITEMS.filter(
        (it) =>
          it.id.startsWith('itm_memo_') &&
          !existingIds.has(it.id) &&
          !existingNames.has(it.name.trim())
      );
      if (memoItems.length > 0) {
        merged.catalogItems = [...merged.catalogItems, ...memoItems];
      }
      if (!merged.customGroups?.includes('المذكرات')) {
        merged.customGroups = [...(merged.customGroups || []), 'المذكرات'];
      }
      localStorage.setItem(MEMO_SEED_KEY, '1');
    }
    return merged;
  } catch {
    return createInitialStore();
  }
}

export function saveLocalStore(data: LocalStoreData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Failed to persist store locally:', err);
  }
}

export function loadAutoBackups(): AutoBackupSnapshot[] {
  try {
    const raw = localStorage.getItem(AUTO_BACKUPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAutoSnapshot(
  data: LocalStoreData,
  options?: { force?: boolean }
): AutoBackupSnapshot[] {
  try {
    const existing = loadAutoBackups();
    const today = localTodayISO();
    const hasToday = existing.some((snap) => snap.snapshotDate === today);

    if (!options?.force && hasToday) {
      return existing;
    }

    const payload: BackupPayload = {
      version: '2.1',
      exportedAt: new Date().toISOString(),
      storeName: 'مكتبة الجمال',
      ...data,
    };

    const newSnap: AutoBackupSnapshot = {
      id: `snap_${Date.now()}`,
      snapshotDate: today,
      createdAtIso: payload.exportedAt,
      salesCount: data.sales.length,
      customersCount: data.customers.length,
      itemsCount: data.catalogItems.length,
      payload,
    };

    // Keep latest for today (if forced) + up to 7 recent days
    const filtered = options?.force
      ? existing
      : existing.filter((s) => s.snapshotDate !== today);

    const updated = [newSnap, ...filtered].slice(0, 7);
    localStorage.setItem(AUTO_BACKUPS_KEY, JSON.stringify(updated));
    return updated;
  } catch (err) {
    console.error('Failed to save auto-backup snapshot:', err);
    return loadAutoBackups();
  }
}

export function loadLastExportIso(): string | null {
  try {
    return localStorage.getItem(LAST_EXPORT_KEY);
  } catch {
    return null;
  }
}

export function saveLastExportIso(iso: string) {
  try {
    localStorage.setItem(LAST_EXPORT_KEY, iso);
  } catch {
    // ignore storage errors
  }
}

export function loadCashierMode(): CashierMode {
  try {
    const val = localStorage.getItem(CASHIER_MODE_KEY);
    return val === 'single' ? 'single' : 'cart';
  } catch {
    return 'cart';
  }
}

export function saveCashierMode(mode: CashierMode) {
  try {
    localStorage.setItem(CASHIER_MODE_KEY, mode);
  } catch {
    // ignore storage errors
  }
}

export function loadSavedSessionUserId(): string | null {
  try {
    return sessionStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function saveSessionUserId(userId: string | null) {
  try {
    if (userId) {
      sessionStorage.setItem(SESSION_KEY, userId);
    } else {
      sessionStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function loadAppSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_APP_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      themeId: parsed.themeId || (parsed.theme === 'dark' ? 'dark_night' : 'classic'),
      fontFamily: parsed.fontFamily || DEFAULT_APP_SETTINGS.fontFamily,
      fontWeight: parsed.fontWeight || DEFAULT_APP_SETTINGS.fontWeight,
      fontSize: parsed.fontSize || DEFAULT_APP_SETTINGS.fontSize,
      moneyStyle: {
        ...DEFAULT_APP_SETTINGS.moneyStyle,
        ...(parsed.moneyStyle || {}),
      },
      netSalesStyle: {
        ...DEFAULT_APP_SETTINGS.netSalesStyle,
        ...(parsed.netSalesStyle || {}),
      },
      summaryBoxes: {
        heightPx:
          typeof parsed.summaryBoxes?.heightPx === 'number'
            ? parsed.summaryBoxes.heightPx
            : DEFAULT_APP_SETTINGS.summaryBoxes.heightPx,
        cashSales: {
          ...DEFAULT_APP_SETTINGS.summaryBoxes.cashSales,
          ...(parsed.summaryBoxes?.cashSales || {}),
        },
        creditReturns: {
          ...DEFAULT_APP_SETTINGS.summaryBoxes.creditReturns,
          ...(parsed.summaryBoxes?.creditReturns || {}),
        },
        profit: {
          ...DEFAULT_APP_SETTINGS.summaryBoxes.profit,
          ...(parsed.summaryBoxes?.profit || {}),
        },
        todaySales: {
          ...DEFAULT_APP_SETTINGS.summaryBoxes.todaySales,
          ...(parsed.summaryBoxes?.todaySales || parsed.netSalesStyle || {}),
        },
      },
      tableColors: {
        ...DEFAULT_APP_SETTINGS.tableColors,
        ...(parsed.tableColors || {}),
      },
      buttonStyle: {
        ...DEFAULT_APP_SETTINGS.buttonStyle,
        ...(parsed.buttonStyle || {}),
      },
      leftSidebarCollapsed: Boolean(parsed.leftSidebarCollapsed),
      visibility: {
        ...DEFAULT_APP_SETTINGS.visibility,
        ...(parsed.visibility || {}),
        hiddenModules: Array.isArray(parsed.visibility?.hiddenModules)
          ? parsed.visibility!.hiddenModules
          : [],
      },
      activeInvoiceTemplateId:
        parsed.activeInvoiceTemplateId ||
        DEFAULT_APP_SETTINGS.activeInvoiceTemplateId,
      invoiceTemplates:
        Array.isArray(parsed.invoiceTemplates) &&
        parsed.invoiceTemplates.length > 0
          ? [
              ...DEFAULT_APP_SETTINGS.invoiceTemplates.filter(
                (def) => !parsed.invoiceTemplates!.some((p) => p.id === def.id)
              ),
              ...parsed.invoiceTemplates,
            ]
          : DEFAULT_APP_SETTINGS.invoiceTemplates,
    };
  } catch {
    return DEFAULT_APP_SETTINGS;
  }
}

export function saveAppSettings(settings: AppSettings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (err) {
    console.error('Failed to save settings locally:', err);
  }
}
