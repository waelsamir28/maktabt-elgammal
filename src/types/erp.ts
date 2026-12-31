export type ErpTab =
  | 'sales'
  | 'items'
  | 'customers'
  | 'suppliers'
  | 'shortages'
  | 'expenses'
  | 'drawer'
  | 'analytics'
  | 'users'
  | 'settings';

export type PaymentType = 'نقداً' | 'آجل';

export type UserRole = 'manager' | 'cashier';

export interface SystemUser {
  id: string;
  username: string;
  password: string;
  displayName: string;
  role: UserRole;
  active: boolean;
}

export interface CatalogItem {
  id: string;
  barcode: string;
  name: string;
  category: string;
  salePrice: number;
  estCost: number;
  isQuickShortcut: boolean;
  stock?: number;
  minStock?: number;
}

export type CashierMode = 'cart' | 'single';

export interface CartItem {
  id: string;
  barcode?: string;
  itemName: string;
  category?: string;
  qty: number;
  unitPrice: number;
  estCost: number;
  notes?: string;
}

export interface SaleRecord {
  id: string;
  invoiceNo: string;
  ownerId: string;
  itemName: string;
  category?: string;
  qty: number;
  unitPrice: number;
  estCost: number;
  totalPrice: number;
  lineGrossTotal?: number;
  discountAmount?: number;
  paidAmount?: number;
  changeAmount?: number;
  isReturn?: boolean;
  paymentType: PaymentType;
  customerId?: string;
  customerName?: string;
  notes?: string;
  saleDate: string;
  cashierName?: string;
  createdAt?: unknown;
}

export interface AutoBackupSnapshot {
  id: string;
  snapshotDate: string;
  createdAtIso: string;
  salesCount: number;
  customersCount: number;
  itemsCount: number;
  payload: BackupPayload;
}

export interface CustomerRecord {
  id: string;
  ownerId: string;
  name: string;
  phone: string;
  createdAt?: unknown;
}

export interface CustomerTransaction {
  id: string;
  ownerId: string;
  customerId: string;
  transType: 'sale' | 'payment';
  description: string;
  amount: number;
  transDate: string;
  saleId?: string;
  createdAt?: unknown;
}

export interface SupplierRecord {
  id: string;
  ownerId: string;
  name: string;
  category: string;
  phone: string;
  createdAt?: unknown;
}

export interface SupplierTransaction {
  id: string;
  ownerId: string;
  supplierId: string;
  transType: 'invoice' | 'payment';
  description: string;
  amount: number;
  transDate: string;
  createdAt?: unknown;
}

export interface ShortageRecord {
  id: string;
  ownerId: string;
  itemName: string;
  supplierGroup?: string;
  notes: string;
  addedDate: string;
  createdAt?: unknown;
}

export interface ExpenseRecord {
  id: string;
  ownerId: string;
  reason: string;
  amount: number;
  expenseDate: string;
  createdAt?: unknown;
}

export interface DrawerClosingRecord {
  id: string;
  closeDate: string;
  cashSales: number;
  customerCollections: number;
  expensesTotal: number;
  expectedCash: number;
  actualCash: number;
  difference: number;
  cashierName: string;
  notes: string;
  createdAtIso: string;
}

export interface AuditLogEntry {
  id: string;
  timestampIso: string;
  username: string;
  displayName: string;
  role: UserRole;
  action: string;
  details: string;
}

export interface LocalStoreData {
  sales: SaleRecord[];
  customers: CustomerRecord[];
  customerTransactions: CustomerTransaction[];
  suppliers: SupplierRecord[];
  supplierTransactions: SupplierTransaction[];
  shortages: ShortageRecord[];
  expenses: ExpenseRecord[];
  catalogItems: CatalogItem[];
  customGroups?: string[];
  drawerClosings: DrawerClosingRecord[];
  systemUsers: SystemUser[];
  auditLogs: AuditLogEntry[];
}

export interface BackupPayload extends LocalStoreData {
  version: string;
  exportedAt: string;
  storeName: string;
  settings?: AppSettings;
}

export type ThemeMode = 'light' | 'dark';

export type AppThemeId =
  | 'classic'
  | 'windows11'
  | 'vista'
  | 'glass'
  | 'dark_night'
  | 'emerald_office'
  | 'royal_purple'
  | 'warm_sand'
  | 'ruby_store'
  | 'midnight_gold';

export type FontFamilyOption =
  | 'Cairo'
  | 'IBM Plex Sans Arabic'
  | 'Tajawal'
  | 'Almarai'
  | 'Readex Pro'
  | 'Changa';

export type FontWeightOption = '600' | '700' | '800' | '500';

export type FontSizeOption = 'sm' | 'md' | 'lg';

export type MoneyAlignOption = 'right' | 'center' | 'left';

export interface MoneyFieldStyle {
  bgColor: string;
  textColor: string;
  borderColor: string;
  fontSizePx: number;
  currencyColor: string;
  currencyFontSizePx: number;
  boxHeightPx: number;
  align: MoneyAlignOption;
  isBold: boolean;
}

export interface NetSalesBoxStyle {
  bgColor: string;
  textColor: string;
  labelColor: string;
  borderColor: string;
  currencyColor: string;
  fontSizePx: number;
  currencyFontSizePx: number;
}

export interface SummaryBoxesSettings {
  heightPx: number;
  cashSales: NetSalesBoxStyle;
  creditReturns: NetSalesBoxStyle;
  profit: NetSalesBoxStyle;
  todaySales: NetSalesBoxStyle;
}

export interface TableColorSettings {
  headerBg: string;
  headerText: string;
  rowBg: string;
  rowAltBg: string;
  rowHoverBg: string;
  rowText: string;
  borderColor: string;
}

export type ButtonShapeOption = 'sharp' | 'classic' | 'rounded' | 'pill';

export type ButtonDepthOption = 'flat' | 'bordered' | 'elevated' | 'gradient';

export type ButtonAnimationOption = 'none' | 'lift' | 'scale' | 'glow' | 'bounce';

export interface ButtonStyleSettings {
  shape: ButtonShapeOption;
  depth: ButtonDepthOption;
  animation: ButtonAnimationOption;
}

export type InvoiceLayoutStyle =
  | 'classic'
  | 'modern'
  | 'table'
  | 'boxed'
  | 'compact'
  | 'elegant'
  | 'ticket'
  | 'invoice_a4';

export interface InvoiceTemplate {
  id: string;
  name: string;
  layout: InvoiceLayoutStyle;
  accentColor: string;
  storeTitle: string;
  storeSubtitle: string;
  footerText: string;
  showLogo: boolean;
  showInvoiceNo: boolean;
  showDate: boolean;
  showCashier: boolean;
  showItemCount: boolean;
  showPaymentType: boolean;
  showDiscountBreakdown: boolean;
  showPaidAndChange: boolean;
  fontSize: 'xs' | 'sm' | 'base';
  isBold: boolean;
  isBuiltIn?: boolean;
}

export interface UiVisibilitySettings {
  showInfoStrip: boolean;
  showTopNav: boolean;
  showSearchButton: boolean;
  showCalculatorButton: boolean;
  showRightSidebar: boolean;
  showLogoCard: boolean;
  showQuickAccessMenu: boolean;
  showLeftSidebar: boolean;
  showClockCard: boolean;
  showKpiCard: boolean;
  showBackupCard: boolean;
  showFooter: boolean;
  showSalesQuickPickBtn: boolean;
  showSalesItemsBtn: boolean;
  showSalesBarcode: boolean;
  hiddenModules: ErpTab[];
}

export interface AppSettings {
  theme: ThemeMode;
  themeId: AppThemeId;
  fontFamily: FontFamilyOption;
  fontWeight: FontWeightOption;
  fontSize: FontSizeOption;
  moneyStyle: MoneyFieldStyle;
  netSalesStyle: NetSalesBoxStyle;
  summaryBoxes: SummaryBoxesSettings;
  tableColors: TableColorSettings;
  buttonStyle: ButtonStyleSettings;
  leftSidebarCollapsed?: boolean;
  visibility: UiVisibilitySettings;
  activeInvoiceTemplateId: string;
  invoiceTemplates: InvoiceTemplate[];
}
